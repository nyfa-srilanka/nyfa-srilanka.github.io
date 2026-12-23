#!/usr/bin/env python3
"""Publish only images returned by the existing public, approval-scoped gallery API.
No Drive credentials, source filenames, original Drive IDs or EXIF metadata are published.
Build outside public/ until complete; never reuse photos from previous deployments.
"""
import base64
from collections import Counter
import concurrent.futures
import datetime as dt
from difflib import get_close_matches
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from PIL import Image, ImageOps, UnidentifiedImageError

CALLBACK = 'nyfaCallback_GalleryPublish2026'
MAX_BYTES = 20 * 1024 * 1024
MAX_PHOTOS = 400
Image.MAX_IMAGE_PIXELS = 40_000_000
DISTRICTS = ('Ampara Anuradhapura Badulla Batticaloa Colombo Galle Gampaha Hambantota Jaffna '
             'Kalutara Kalmunai Kandy Kegalle Kilinochchi Kurunegala Mannar Matale Matara '
             'Monaragala Mullaitivu Polonnaruwa Puttalam Ratnapura Trincomalee Vavuniya '
             'NIHS CMC').split() + ['Nuwara Eliya']
DISTRICT_MAP = {re.sub(r'[^a-z]', '', d.lower()): d for d in DISTRICTS}
DISTRICT_MAP.update({'rathnapura':'Ratnapura','mulativ':'Mullaitivu','mullativu':'Mullaitivu',
                     'vavunia':'Vavuniya','moneragala':'Monaragala','nuwaraeliya':'Nuwara Eliya'})


def unknown_district_reason(key):
    """Report likely spelling problems using only approved district names, never raw labels."""
    if not key:
        return 'empty district key'
    for suffix in ('district', 'rdhs', 'slsm', 'stjohn'):
        if key.endswith(suffix) and key[:-len(suffix)] in DISTRICT_MAP:
            return 'extra ' + suffix + ' suffix for ' + DISTRICT_MAP[key[:-len(suffix)]]
    # Suggestions in the log cannot assign a photo to a district or approve publication.
    suggestions = get_close_matches(key, DISTRICT_MAP, n=1, cutoff=0.8)
    if suggestions:
        return 'unrecognised district spelling near ' + DISTRICT_MAP[suggestions[0]]
    return 'unrecognised district'


def allowed(url):
    p = urllib.parse.urlsplit(url)
    host = p.hostname or ''
    return (p.scheme == 'https' and not p.username and not p.password and
            p.port in (None, 443) and (host in ('script.google.com', 'drive.google.com',
            'drive.usercontent.google.com') or host.endswith('.googleusercontent.com')))


class GoogleRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            if urllib.parse.urlsplit(newurl).hostname == 'accounts.google.com':
                raise PermissionError('Requires sign-in')
            raise ValueError('Non-approved redirect')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def retrieve(url):
    if not allowed(url):
        raise ValueError('Non-approved URL')
    req = urllib.request.Request(url, headers={'User-Agent':'NYFA-Public-Gallery/1.0','Accept':'*/*'})
    with urllib.request.build_opener(GoogleRedirect()).open(req, timeout=12) as response:
        if not allowed(response.geturl()):
            raise ValueError('Non-approved destination')
        body = response.read(MAX_BYTES + 1)
    if len(body) > MAX_BYTES:
        raise ValueError('Response too large')
    return body


def api(resource, photo_id=None):
    base = os.environ.get('NYFA_PUBLIC_API_URL', '').strip()
    if not re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec', base):
        raise ValueError('Invalid public API URL')
    params = {'nyfa_public':resource, 'cb':CALLBACK, 'fresh':'1'}
    if photo_id is not None:
        params['id'] = photo_id
    body = retrieve(base + '?' + urllib.parse.urlencode(params)).decode('utf-8-sig').strip()
    match = re.fullmatch(re.escape(CALLBACK) + r'\s*\((.*)\)\s*;?\s*', body, re.DOTALL)
    if not match:
        raise ValueError('Unexpected gallery API response')
    result = json.loads(match.group(1))
    if not isinstance(result, dict) or result.get('ok') is not True:
        raise ValueError('Gallery API did not return success')
    return result.get('data')


def bytes_from_source(source):
    if not isinstance(source, str) or not source:
        raise ValueError('Missing image source')
    if source.startswith('data:'):
        match = re.fullmatch(r'data:(?:image/(?:jpeg|jpg|png|webp|gif)|application/octet-stream);base64,([A-Za-z0-9+/=\s]+)', source, re.I)
        if not match or len(match.group(1)) > (MAX_BYTES * 4 // 3 + 100):
            raise ValueError('Invalid image data')
        return base64.b64decode(re.sub(r'\s+', '', match.group(1)), validate=True)
    return retrieve(source)


def decode_photo(source):
    raw = bytes_from_source(source)
    if raw.lstrip()[:1] == b'<':
        raise ValueError('HTML instead of image')
    with Image.open(io.BytesIO(raw)) as im:
        if im.width * im.height > 40_000_000 or im.format not in ('JPEG','PNG','WEBP','GIF'):
            raise ValueError('Unsupported or oversized image')
        im = ImageOps.exif_transpose(im)
        im.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
        if 'A' in im.getbands() or 'transparency' in im.info:
            rgba = im.convert('RGBA')
            rgb = Image.new('RGB', rgba.size, 'white')
            rgb.paste(rgba, mask=rgba.getchannel('A'))
        else:
            rgb = im.convert('RGB')
        # A new pixel-only image prevents source metadata from being copied.
        out = Image.new('RGB', rgb.size)
        out.paste(rgb)
        return out


def save_jpeg(im, limit, quality):
    copy = im.copy()
    copy.thumbnail((limit, limit), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    copy.save(buf, 'JPEG', quality=quality, optimize=True, progressive=True)
    return buf.getvalue()


class PhotoUnavailable(Exception):
    """Contains fixed status labels only, never source data."""


def image_failure(error):
    if isinstance(error, urllib.error.HTTPError):
        return 'HTTP %d' % error.code
    if isinstance(error, PermissionError):
        return 'sign-in required'
    if isinstance(error, TimeoutError):
        return 'timed out'
    if isinstance(error, UnidentifiedImageError):
        return 'unreadable image'
    if isinstance(error, ValueError) and str(error) in (
            'Missing image source', 'Invalid image data', 'HTML instead of image',
            'Non-approved redirect', 'Non-approved URL', 'Response too large',
            'Unsupported or oversized image', 'Gallery API did not return success',
            'Unexpected gallery API response'):
        return str(error)
    return type(error).__name__


def load_approved_photo(item):
    # Only IDs from this build's approved feed enter here. Try the published
    # previews and membership-checked API first, using the original size limits.
    photo_id = item['id']
    attempts = []
    denied = False
    for field in ('full', 'thumb', 'api'):
        try:
            source = api('thumbnail', photo_id) if field == 'api' else item.get(field)
            return decode_photo(source)
        except Exception as err:
            reason = image_failure(err)
            attempts.append(field + '=' + reason)
            if reason in ('sign-in required', 'HTTP 401', 'HTTP 403', 'HTTP 429'):
                denied = True

    # A public Drive file can be downloadable even when its preview is unavailable.
    # Never follow a sign-in redirect or request an original after an access denial.
    if not denied:
        query = urllib.parse.urlencode({'id': photo_id, 'export': 'download'})
        try:
            return decode_photo('https://drive.google.com/uc?' + query)
        except Exception as err:
            attempts.append('download=' + image_failure(err))
    raise PhotoUnavailable(', '.join(attempts))


def prepare_photo(item, district, stage):
    photo_id = item['id']
    im = load_approved_photo(item)
    full = save_jpeg(im, 1600, 84)
    thumb = save_jpeg(im, 480, 78)
    public_id = hashlib.sha256(photo_id.encode()).hexdigest()[:24]
    version = hashlib.sha256(full).hexdigest()[:16]
    prefix = public_id + '-' + version
    full_name, thumb_name = prefix + '-full.jpg', prefix + '-thumb.jpg'
    (stage / full_name).write_bytes(full)
    (stage / thumb_name).write_bytes(thumb)
    return {'id': public_id, 'district': district, 'full':'./photo-assets/'+full_name,
            'thumb':'./photo-assets/'+thumb_name}


def homepage_selection(photos, assets):
    """Match the ordered shortlist to this build only, including the reviewed JPEG version.

    To add a highlight, copy the full image basename and district from the approved
    gallery snapshot into homepage-photos/selection.json and describe the scene.
    """
    path = Path(__file__).resolve().parents[1] / 'homepage-photos' / 'selection.json'
    try:
        picks = json.loads(path.read_text(encoding='utf-8'))
        if not isinstance(picks, list):
            raise ValueError('Expected a list')
    except (ValueError, OSError):
        print('Homepage selection unavailable. District albums are unaffected.', file=sys.stderr)
        return []

    approved = {Path(p['full']).name: p for p in photos}
    highlights = []
    for pick in picks:
        if not isinstance(pick, dict) or not isinstance(pick.get('photo'), str):
            continue
        name = pick['photo']
        p = approved.get(name)
        if not p or p['district'] != pick.get('district') or not isinstance(pick.get('alt'), str):
            continue
        # Only read files produced by this build. Never crop a photo to fit the banner.
        try:
            with Image.open(assets / name) as image:
                if image.width < 1024 or image.width * 3 != image.height * 4:
                    continue
        except (OSError, ValueError):
            continue
        highlights.append({'id': p['id'], 'alt': pick['alt'].strip()})
        del approved[name]
    print('Homepage highlights selected: %d of %d' % (len(highlights), len(picks)))
    return highlights


def manifest(available, photos, missing=0):
    return {'generatedAt':dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds'),
            'available':available,'photos':photos,'missing':missing}


def build(public):
    public.mkdir(parents=True, exist_ok=True)
    # The GitHub build uses a clean public directory. Explicitly remove any old outputs.
    shutil.rmtree(public / 'photo-assets', ignore_errors=True)
    (public / 'gallery-snapshot.json').unlink(missing_ok=True)
    try:
        data = api('gallery')
        if not isinstance(data, dict) or not isinstance(data.get('photos'), list):
            raise ValueError('No approved photo list returned')
        items = data['photos']
        if len(items) > MAX_PHOTOS:
            raise ValueError('Gallery exceeds configured safe batch size')
        jobs, seen, skipped = [], set(), Counter()
        for item in items:
            if not isinstance(item, dict):
                skipped['invalid entry'] += 1
                continue
            ident = item.get('id')
            key = re.sub(r'[^a-z]', '', str(item.get('district','')).lower())
            district = DISTRICT_MAP.get(key)
            if not district:
                skipped[unknown_district_reason(key)] += 1
                continue
            if not isinstance(ident, str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,200}', ident):
                skipped['invalid image ID in ' + district] += 1
                continue
            if ident in seen:
                continue
            seen.add(ident)
            jobs.append((item,district))
        with tempfile.TemporaryDirectory(prefix='nyfa-photo-stage-', dir=public.parent) as work:
            stage = Path(work) / 'photo-assets'
            stage.mkdir()
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                def task(job):
                    try:
                        return prepare_photo(job[0], job[1], stage), None
                    except PhotoUnavailable as error:
                        return None, str(error)
                    except Exception as error:
                        return None, image_failure(error)
                results = list(pool.map(task, jobs))
            photos = [p for p, _ in results if p is not None]
            for (_, district), (photo, reason) in zip(jobs, results):
                if photo is None:
                    skipped['image download or conversion failed in %s (%s)' % (district, reason)] += 1
            # Keep only the files that belong to the current approved manifest.
            used = {Path(p[k]).name for p in photos for k in ('full','thumb')}
            for file in stage.iterdir():
                if file.name not in used:
                    file.unlink()
            shutil.move(str(stage), str(public / 'photo-assets'))
        for reason, count in sorted(skipped.items()):
            print('Gallery skipped %d: %s' % (count, reason))
        counts = Counter(p['district'] for p in photos)
        print('Gallery districts:', ', '.join('%s=%d' % pair for pair in sorted(counts.items())))
        result = manifest(bool(photos) or not items, photos, sum(skipped.values()))
        result['homepage'] = homepage_selection(photos, public / 'photo-assets')
    except Exception as error:
        shutil.rmtree(public / 'photo-assets', ignore_errors=True)
        # Do not log URLs, response payloads or filenames. Never republish unconfirmed old photos.
        print('Gallery sync unavailable: '+type(error).__name__, file=sys.stderr)
        result = manifest(False, [])
    (public / 'gallery-snapshot.json').write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('Gallery available=%s; published=%d; skipped=%d' % (result['available'],len(result['photos']),result['missing']))
    return result


if __name__ == '__main__':
    build(Path(sys.argv[1] if len(sys.argv)>1 else 'public'))
