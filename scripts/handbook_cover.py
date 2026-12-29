"""Cache the actual cover of the publicly linked Tamil trainee handbook."""
import io
from pathlib import Path
from PIL import Image
from build_gallery import retrieve

DOCUMENT = '1XTZqPKAZSjrp-3NcG1L-3iLyvIm9jYEl'

if __name__ == '__main__':
    # Never publish a Drive login page or a generic icon as a cover.
    for url in ('https://drive.google.com/thumbnail?id='+DOCUMENT+'&sz=w600',
                'https://lh3.googleusercontent.com/d/'+DOCUMENT+'=w600'):
        try:
            raw = retrieve(url)
            with Image.open(io.BytesIO(raw)) as cover:
                if cover.format not in ('JPEG', 'PNG', 'WEBP') or cover.width < 220 or cover.height <= cover.width:
                    continue
                ext = {'JPEG': 'jpg', 'PNG': 'png', 'WEBP': 'webp'}[cover.format]
                cover.verify()
            filename = 'handbook-ta.'+ext
            Path('public', filename).write_bytes(raw)
            if ext != 'jpg':
                page = Path('public/index.html')
                page.write_text(page.read_text(encoding='utf-8').replace('handbook-ta.jpg', filename), encoding='utf-8')
            print('Tamil handbook cover available')
            break
        except Exception as exc:
            print('Cover preview unavailable:', type(exc).__name__)
    else:
        print('Tamil handbook will use the public Drive preview')
