#!/usr/bin/env python3
"""Fresh, anonymous Chromium/Firefox/WebKit smoke tests. Google Apps Script is blocked."""
import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import threading
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

class QuietServer(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass


def smoke(browser, name, base, mobile=False, unavailable=False):
    context=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1365,'height':850},
        locale='en-GB',timezone_id='Asia/Colombo', reduced_motion='reduce')
    page=context.new_page(); forbidden=[]; errors=[]
    def route(request_route):
        host=urlsplit(request_route.request.url).hostname or ''
        if host in ('script.google.com','script.googleusercontent.com'):
            forbidden.append(host); request_route.abort()
        else: request_route.continue_()
    context.route('**/*',route)
    page.on('pageerror',lambda error: errors.append(type(error).__name__))
    try:
        page.goto(base,wait_until='domcontentloaded',timeout=45000)
        page.wait_for_function("""() => {
            const state = document.getElementById('syncState');
            return ['recent','live','cached'].includes(state?.dataset.mode);
        }""", timeout=25000)
        stamp = page.locator('#syncState')
        if not stamp.is_visible() or not stamp.inner_text().startswith('As of '):
            raise AssertionError('Missing programme reporting time')
        if page.locator('#modeTag').count() or page.locator('#healthBanner').is_visible():
            raise AssertionError('Unexpected status badge or notice on the programme dashboard')
        # Verify the four homepage measures and the separate presentation count.
        home = page.locator('#sec-overview .home-kpis')
        ids = home.locator('.metric-num').evaluate_all('nodes => nodes.map(node => node.id)')
        if ids != ['kTargetYouth', 'kYouthTrained', 'kCompleted', 'kCoverage']:
            raise AssertionError(f'Unexpected homepage measures: {ids}')
        if not all(home.locator('#'+element).is_visible() for element in ids):
            raise AssertionError('Missing visible homepage measure')
        expected=page.evaluate("""async () => { const r=await fetch('./dashboard-snapshot.json',{cache:'no-store'}); return (await r.json()).data.dashboard.metrics; }""")
        for element,metric in [('kTargetYouth','targetYouth'),('kYouthTrained','youthTrained'),('kCompleted','completedSessions'),('kScheduled','scheduledSessions')]:
            value=expected[metric]['display']
            if str(value).strip() in ('','—','None'): raise AssertionError('Published KPI display missing')
            # Only the plain integer counts on the homepage get thousands separators.
            label = str(value)
            if (element in ('kTargetYouth', 'kYouthTrained', 'kCompleted')
                    and label.isascii() and label.isdigit() and not label.startswith('0')):
                value = format(int(label), ',')
            page.wait_for_function("([id,v])=>document.getElementById(id)?.textContent.trim()===String(v).trim()",arg=[element,value],timeout=15000)
        if not mobile:
            with page.expect_response(lambda r: 'dashboard-snapshot.json' in r.url and r.status==200,timeout=20000):
                page.locator('#refreshBtn').click(timeout=15000)
            page.wait_for_function("!document.getElementById('refreshBtn').disabled",timeout=20000)
        # Exercise statistics and comparison dialogs without requiring any particular reporting values.
        if home.locator('.ui-metric-open').count()!=4:
            raise AssertionError('Every homepage measure needs a breakdown')
        home.locator('.ui-metric-open').first.click(timeout=15000)
        page.locator('#area-dialog[open] #area-find').wait_for(timeout=8000)
        page.locator('#area-dialog button[aria-label="Close"]').click(timeout=8000)
        for tab in (['locations','districts','gallery','calendar','resources','overview'] if mobile else ['sessions','locations','districts','calendar','resources','overview']):
            selector=('.mobile-tab' if mobile else '.navbtn')+'[data-section="'+tab+'"]'
            page.locator(selector).first.click(timeout=15000)
            page.wait_for_function("id=>document.getElementById('sec-'+id)?.classList.contains('active')",arg=tab,timeout=10000)
            if tab=='sessions':
                page.locator('#recent-title').wait_for(state='visible',timeout=5000)
                def recent_dates():
                    return page.locator('#recent-list time').evaluate_all('nodes => nodes.map(n => n.dateTime)')
                dates=recent_dates()
                if len(dates)>4 or dates!=sorted(dates,reverse=True):
                    raise AssertionError('Recent training reports must open newest first with at most four rows')
                if page.locator('#recent-more').is_visible():
                    page.locator('#recent-more').click(timeout=5000)
                    expanded=recent_dates()
                    if not (4<len(expanded)<=10 and expanded[:4]==dates and expanded==sorted(expanded,reverse=True)):
                        raise AssertionError('Expanding recent reports changed the order or number of rows')
                    page.locator('#recent-more').click(timeout=5000)
                match=page.locator('#recent-list button[data-detail]').first
                if match.is_visible():
                    match.click(timeout=5000)
                    page.locator('#overlay.on #modalBody').get_by_text('Reported participants',exact=True).wait_for(timeout=5000)
                    page.locator('#modalClose').click(timeout=5000)
                explorer=page.locator('#session-explorer')
                if explorer.locator('#explorer-content').is_visible():
                    if not page.locator('#recent-title').evaluate('(n) => n.getBoundingClientRect().top < document.getElementById("session-explorer").getBoundingClientRect().top'):
                        raise AssertionError('Recent reports should appear above the explorer')
                    count=explorer.locator('#rows tr').count()
                    if not count: raise AssertionError('No initial session explorer rows')
                    if not explorer.locator('#low').is_disabled():
                        for key in ('low','high'):
                            explorer.locator('#'+key).click(timeout=6000)
                            edge=explorer.locator('#'+key+' b').inner_text()
                            if explorer.locator('#rows tr .numbers b').first.inner_text()!=edge:
                                raise AssertionError('Attendance sort disagrees with the summary')
                    if count>1:
                        explorer.locator('#compare').click(timeout=6000)
                        explorer.locator('#detail[open] #compared').wait_for(timeout=6000)
                        if explorer.locator('#first').input_value()==explorer.locator('#second').input_value():
                            raise AssertionError('Session comparison selected the same record twice')
                        explorer.locator('#close').click(timeout=6000)
                    if explorer.locator('#next').is_enabled():
                        explorer.locator('#next').click(timeout=6000)
                        if not explorer.locator('#pages').inner_text().startswith('Page 2 '):
                            raise AssertionError('Session explorer pagination did not advance')
                        explorer.locator('#prev').click(timeout=6000)
                    print('PASS: Individual session explorer, attendance sorting and comparison')
                else:
                    explorer.locator('#no-register').wait_for(state='visible',timeout=6000)
                page.locator('#session-plans > summary').click(timeout=6000)
                page.locator('#table-sessions').wait_for(state='visible',timeout=6000)
            if tab=='sessions' and page.locator('#session-next').is_enabled():
                page.locator('#session-next').click(timeout=8000)
                if not page.locator('#session-page').inner_text().startswith('Page 2 '):
                    raise AssertionError('Session pagination did not advance')
                page.locator('#session-prev').click(timeout=8000)
            if tab=='sessions':
                page.locator('#session-plans > summary').click(timeout=6000)
            if tab=='locations':
                page.locator('#map-toggle').click(timeout=8000)
                page.locator('#map-advanced').wait_for(state='visible',timeout=5000)
                page.locator('#map-toggle').click(timeout=8000)
            if tab=='districts':
                if page.locator('#dpKAverage').inner_text()!=page.locator('#dex-average').inner_text():
                    raise AssertionError('Attendance differs between district profile and summary')
                page.locator('#dp-sort-jump').click(timeout=8000)
                page.locator('#dpSort').select_option('average',timeout=8000)
                for order in ('asc','desc'):
                    page.locator('#dpOrder').select_option(order,timeout=8000)
                    values=page.locator('#dpRows .dp-avg').all_text_contents()
                    reported=[float(x) for x in values if x!='—']
                    if not values or values[len(reported):].count('—')!=len(values)-len(reported):
                        raise AssertionError('District attendance missing or unreported values sorted incorrectly')
                    if reported!=sorted(reported,reverse=(order=='desc')):
                        raise AssertionError('Average attendance was not sorted numerically')
                page.locator('#dpSort').select_option('coverage',timeout=8000)
                page.locator('#dp-compare').click(timeout=8000)
                page.locator('#compare-body table').wait_for(state='visible',timeout=8000)
                if page.locator('#compare-1').input_value()==page.locator('#compare-2').input_value():
                    raise AssertionError('Comparison requires two distinct areas')
                page.locator('#area-dialog button[aria-label="Close"]').click(timeout=8000)
            if tab=='calendar':
                page.locator('[data-period="next"]').click(timeout=8000)
                page.locator('[data-period="next"][aria-pressed="true"]').wait_for(timeout=5000)
            if tab=='resources' and not page.locator('#edu-preview').is_visible():
                raise AssertionError('Handbook preview control missing')
        if page.locator('#nyfa-presentation .nyfa-pres-slide').count()!=6:
            raise AssertionError('Presentation slide missing')
        print(f'PASS: {name} dashboard details, session navigation, map, district comparison, calendar, resources and slide structure')
        if not unavailable:
            gallery=page.evaluate("""async () => {const r=await fetch('./gallery-snapshot.json',{cache:'no-store'}); return await r.json()}""")
            if gallery.get('available') is not True: raise AssertionError('Gallery unavailable')
            banner = page.locator('#nyfa-photo-banner')
            if gallery.get('homepage'):
                selected = {item['id'] for item in gallery['homepage']}
                approved = {p['full']: p['district'] for p in gallery['photos'] if p['id'] in selected}
                if len(approved) != len(gallery['homepage']):
                    raise AssertionError('Unapproved or duplicate homepage photo')
                valid_slide = """photos => {
                    const image = document.querySelector('#nyfa-photo-banner .npb-photo.active');
                    const label = document.querySelector('#nyfa-photo-banner .npb-district');
                    return image && label && photos[image.getAttribute('src')] === label.textContent
                        && image.naturalWidth >= 1024 && image.naturalWidth * 3 === image.naturalHeight * 4
                        && getComputedStyle(image).objectFit === 'contain';
                }"""
                page.wait_for_function(valid_slide, arg=approved, timeout=25000)
                if not banner.is_visible() or banner.locator('.npb-backdrop').count():
                    raise AssertionError('Expected a visible, margin-free homepage photo')
                if name == 'chromium' and not mobile and len(approved) > 1:
                    first = banner.locator('.npb-photo.active').get_attribute('src')
                    others = {url: d for url, d in approved.items() if d != approved[first]}
                    if not others:
                        others = {url: d for url, d in approved.items() if url != first}
                    page.emulate_media(reduced_motion='no-preference')
                    page.wait_for_function(valid_slide, arg=others, timeout=25000)
                    page.emulate_media(reduced_motion='reduce')
                    print('PASS: Homepage advanced to a different eligible photo with matching district')
            elif banner.is_visible():
                raise AssertionError('Homepage should be hidden without approved highlights')
            if not mobile and gallery.get('photos'):
                page.locator('.navbtn[data-section="gallery"]').first.click(timeout=15000)
                page.locator('#na-grid .na-card').first.click(timeout=20000)
                page.locator('#na-grid .na-card').first.click(timeout=20000)
                page.wait_for_function("document.querySelector('#na-large')?.naturalWidth>0",timeout=20000)
                page.locator('#na-close').click(timeout=10000)
        if forbidden: raise AssertionError('Browser attempted direct Google Apps Script access')
        if errors: raise AssertionError(f'{len(errors)} unhandled JavaScript errors')
        print(f'PASS: {name} {"mobile viewport" if mobile else "desktop"}; anonymous dashboard and navigation; direct Apps Script blocked')
    finally: context.close()


def main():
    p=argparse.ArgumentParser(); p.add_argument('--root',default='public'); p.add_argument('--url'); p.add_argument('--chromium-path'); a=p.parse_args()
    server=None; unavailable=False
    if a.url:
        base=a.url
    else:
        root=Path(a.root).resolve()
        gallery=json.loads((root/'gallery-snapshot.json').read_text())
        unavailable=gallery.get('available') is not True
        handler=functools.partial(QuietServer,directory=str(root))
        server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{server.server_port}/'
    failed=[]
    try:
        with sync_playwright() as pw:
            names=['chromium'] if a.chromium_path else ['chromium','firefox','webkit']
            for name in names:
                browser=None
                try:
                    kw={'executable_path':a.chromium_path,'args':['--no-sandbox']} if a.chromium_path else {}
                    browser=getattr(pw,name).launch(**kw)
                    smoke(browser,name,base,unavailable=unavailable)
                    if name in ('chromium','webkit'):smoke(browser,name,base,mobile=True,unavailable=unavailable)
                except Exception as e:
                    # Playwright logs may include URLs and page content. Report only a bounded diagnostic.
                    msg=str(e).splitlines()[0][:200]
                    print(f'FAIL: {name}: {type(e).__name__}: {msg}')
                    failed.append(name)
                finally:
                    if browser: browser.close()
    finally:
        if server:server.shutdown()
    if unavailable: print('WARNING: Photo browser checks skipped; publisher explicitly marked gallery unavailable (dashboard tests still ran).')
    if failed: raise SystemExit(1)
if __name__=='__main__':main()
