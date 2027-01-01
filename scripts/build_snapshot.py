#!/usr/bin/env python3
"""Fetch the public NYFA dashboard JSONP API and create a validated, public snapshot.

Runs only in GitHub Actions. Uses Python standard library; no Google credentials.
Never logs the returned payload, which contains publicly approved programme data.
"""
import datetime as dt
import json
import os
import pathlib
import re
import sys
import time
import urllib.parse
import urllib.request

CALLBACK = 'nyfaCallback_Snapshot2026'
RESTRICTED_KEY = re.compile(
    r'(?:^|_)(?:email|e_mail|telephone|phone|mobile|contact|contactnumber|'
    r'contactperson|nysccontactperson|personalname|supervisorname)(?:$|_)',
    re.IGNORECASE,
)


def validate_public_data(data):
    if not isinstance(data, dict) or not isinstance(data.get('sessions'), list):
        raise ValueError('Dashboard response has no valid sessions list')
    if not isinstance(data.get('dashboard'), dict):
        raise ValueError('Dashboard response has no dashboard section')
    reliability = data.get('reliability') or {}
    if reliability.get('mode') not in ('live', 'recent'):
        raise ValueError('Refusing to publish unavailable or unverified summary data')

    def walk(value):
        if isinstance(value, dict):
            for key, child in value.items():
                name = re.sub(r'(?<=[a-z0-9])(?=[A-Z])', '_', str(key)).lower()
                if RESTRICTED_KEY.search(name) or any(
                    word in name.replace('_', '')
                    for word in ('phonenumber', 'contactperson', 'emailaddress', 'supervisorname')
                ):
                    raise ValueError('Possible private field detected; snapshot blocked')
                walk(child)
        elif isinstance(value, list):
            for item in value:
                walk(item)

    walk(data)
    return data


def get_public_dashboard():
    base = os.environ.get('NYFA_PUBLIC_API_URL', '').strip()
    if not base.startswith('https://script.google.com/macros/s/') or not base.endswith('/exec'):
        raise ValueError('NYFA_PUBLIC_API_URL is missing or invalid')
    params = urllib.parse.urlencode({
        'nyfa_public': 'dashboard',
        'cb': CALLBACK,
        '_': str(int(time.time())),
    })
    url = base + '?' + params
    request = urllib.request.Request(
        url, headers={'User-Agent': 'NYFA-GitHub-Pages-Snapshot/1.0', 'Accept': '*/*'}
    )
    with urllib.request.urlopen(request, timeout=35) as response:
        raw = response.read(12 * 1024 * 1024 + 1)
    if len(raw) > 12 * 1024 * 1024:
        raise ValueError('Response exceeds safe size limit')
    body = raw.decode('utf-8-sig').strip()
    match = re.fullmatch(r'\s*' + CALLBACK + r'\s*\((.*)\)\s*;?\s*', body, re.DOTALL)
    if not match:
        raise ValueError('Unexpected response format (expected public JSONP callback)')
    result = json.loads(match.group(1))
    if result.get('ok') is not True:
        raise ValueError('Public API returned an error')
    return validate_public_data(result.get('data'))


# Public Session Register history, not planned dates:
# 53007246573 (31 Dec 2026) recorded PUT-027 at 17th Milepost Hall, Karuwalagaswewa.
# In 53081349756 its details had changed. 53083508474 also reported that
# 30 Dec entry again under PUT-028. Retire this once the register is repaired.
PUT_027_REPORT = dict(date='2026-12-08', district='Puttalam', ds='', cbo='St John',
                      venue='17 කණුව රංග ශාලාව, කරුවලගස්වැව', youth=28)
PUT_028_REPORT = dict(date='2026-12-30', district='Puttalam', ds='', cbo='St John',
                      venue='DS Office - Karuwalagaswewa', youth=27)


def restore_put_027(data):
    """Repair only this exact collision in the publication, never the underlying sheet."""
    dash = data['dashboard']
    rows = dash.get('registerSessions') or []
    pair = [r for r in rows if isinstance(r, dict) and r.get('id') in ('PUT-027', 'PUT-028')]
    if len(pair) != 2 or {r['id'] for r in pair} != {'PUT-027', 'PUT-028'}:
        return False
    if any(r != dict(PUT_028_REPORT, id=r['id']) for r in pair):
        return False

    report = next(r for r in pair if r['id'] == 'PUT-027')
    original, duplicate = PUT_027_REPORT, PUT_028_REPORT
    area = original['district']
    delta = original['youth'] - duplicate['youth']

    # Prepare all edits first. If the reporting totals differ, leave
    # the payload intact and flag it for review instead of adjusting it twice.
    def review():
        print('::warning::Check PUT-027 and PUT-028 against the register before reconciling attendance.')
        return False

    districts = [d for d in dash['districts'] if d['name'] == area]
    if len(districts) != 1:
        return review()
    totals = []
    district_rows = [r for r in rows if r['district'] == area]
    for metrics, records in [(dash['metrics'], rows), (districts[0], district_rows)]:
        trained = sum(r['youth'] or 0 for r in records)
        target = metrics['targetYouth']['value']
        if (metrics['youthTrained']['value'] != trained or not target or
                metrics['completedSessions']['value'] != len(records)):
            return review()
        totals.append((metrics, trained + delta, (trained + delta) / target))

    trend = dash.get('momentum') or {}
    edits = []
    for key in ('days', 'breakdown'):
        records = trend.get(key) or []
        daily = key == 'days'
        buckets = records if daily else [
            x for x in records if x['district'] == area and not x.get('ds')
            and 'stjohn' in re.sub('[^a-z]', '', (x.get('cbo') or '').lower())
        ]
        source = [x for x in buckets if x['date'] == duplicate['date']]
        dest = [x for x in buckets if x['date'] == original['date']]
        if len(source) != 1 or len(dest) > 1:
            return review()
        src = source[0]
        if src['sessions'] < 2 or src['youth'] < 2 * duplicate['youth']:
            return review()
        if daily and (src.get('attendanceReported', 0) < 2 or not dest or 'attendanceReported' not in dest[0]):
            return review()
        edits.append((records, daily, src, dest))

    report.update(original)
    for metrics, trained, coverage in totals:
        metrics['youthTrained'].update(value=trained, display=str(trained))
        metrics['youthCoverage'].update(value=coverage, display=format(coverage, '.1%'))
    for records, daily, src, dest in edits:
        dst = dest[0] if dest else dict(src, date=original['date'], sessions=0, youth=0)
        if not dest:
            records.append(dst)
        src['sessions'] -= 1
        src['youth'] -= duplicate['youth']
        dst['sessions'] += 1
        dst['youth'] += original['youth']
        if daily:
            src['attendanceReported'] -= 1
            dst['attendanceReported'] += 1
    return True


def main():
    output = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'public/dashboard-snapshot.json')
    data = None
    for attempt in range(1, 4):
        try:
            data = get_public_dashboard()
            break
        except Exception as exc:
            print('Attempt %d failed: %s' % (attempt, str(exc)), file=sys.stderr)
            if attempt < 3:
                time.sleep(attempt * 3)
    if data is None:
        raise SystemExit('No valid public snapshot; leaving the last successful Pages deployment untouched.')
    if restore_put_027(data):
        print('Restored the archived PUT-027 report for 8 Dec 2026. PUT-028 retained for 30 Dec.')
    snapshot = {
        'generatedAt': dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z'),
        'data': data,
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(snapshot, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('Public snapshot prepared (%d sessions, %d bytes).' % (
        len(data['sessions']), output.stat().st_size
    ))


if __name__ == '__main__':
    main()
