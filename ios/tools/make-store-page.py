#!/usr/bin/env python3
"""Writes store-kit/index.html: all the store text, taken from the two listing.md files, with Copy buttons, and the images.
Run after changing either listing:  python3 ios/tools/make-store-page.py"""
import re, html, glob, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
A, G = open('ios/store/listing.md').read(), open('android/store/listing.md').read()
def block(s, head):
    i = s.index(head); a = s.index('```', i) + 4; return s[a:s.index('```', a)].rstrip('\n')
def cell(s, name): return re.search(r'^\| ' + re.escape(name) + r'[^|]*\| `([^`]+)`', s, re.M).group(1)
apple = [('Name', 'Sunny Barn Farm', 30), ('Subtitle', cell(A, 'Subtitle'), 30), ('Promotional text', block(A, '**Promotional text'), 170), ('Description', block(A, '**Description (4000'), 4000),
  ('Keywords', block(A, '**Keywords'), 100), ('Support URL', cell(A, 'Support URL') if re.search(r'^\| Support URL[^|]*\| `', A, re.M) else 'https://aiapplicationsandsolutions.com', 0),
  ('Marketing URL (optional)', 'https://sunnybarnfarm.io', 0), ('Privacy Policy URL', cell(A, 'Privacy Policy URL'), 0), ('Copyright', cell(A, 'Copyright'), 0), ('Notes for App Review', block(A, '## Notes for App Review'), 4000)]
google = [('App name', 'Sunny Barn Farm', 30), ('Short description', block(G, '**Short description'), 80), ('Full description', block(G, '**Full description'), 4000),
  ('Privacy policy URL', 'https://sunnybarnfarm.io/privacy/', 0), ('Release notes', block(G, '**Release notes**'), 500)]
def fields(fs):
    out = ''
    for n, v, m in fs:
        assert not m or len(v) <= m, (n, len(v), m)
        out += f'<section><div class="h"><h3>{html.escape(n)}</h3><span>{f"{len(v)} of {m} characters" if m else ""}</span><button>Copy</button></div><pre>{html.escape(v)}</pre></section>\n'
    return out
def pics(title, where, d):
    fs = sorted(glob.glob(f'store-kit/{d}/*.jpg'))
    return f'<h3>{title}</h3><p>{where} Folder: <code>store-kit/{d}</code></p><div class="g">' + ''.join(f'<a href="{f[10:]}"><img loading="lazy" src="{f[10:]}" alt="{os.path.basename(f)[2:-4].replace("-", " ")}"></a>' for f in fs) + '</div>\n'
page = f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sunny Barn Farm store kit</title>
<style>@font-face{{font-family:Fredoka;src:url(../fonts/fredoka.woff2);font-weight:400 700}}body{{margin:0;background:#fffaf0;color:#3a2a1c;font:16px/1.55 -apple-system,system-ui,sans-serif}}main{{max-width:980px;margin:auto;padding:28px 20px 80px}}
h1,h2,h3{{font-family:Fredoka,sans-serif;line-height:1.2}}h1{{color:#c0321f;margin:0}}h2{{margin:48px 0 12px;padding-bottom:8px;border-bottom:4px solid #6ab04c}}h3{{margin:0;font-size:18px}}main>h3{{margin-top:28px}}p{{margin:6px 0 12px}}
section{{background:#fff;border:1px solid #ecdcbc;border-radius:14px;padding:14px 16px;margin:12px 0}}.h{{display:flex;align-items:center;gap:12px}}.h span{{color:#7b6a58;font-size:13px;margin-left:auto}}
button{{font:600 15px Fredoka,sans-serif;background:#2f8f46;color:#fff;border:0;border-radius:10px;padding:8px 16px;cursor:pointer;min-width:84px}}button:focus-visible{{outline:3px solid #ffb300}}pre{{white-space:pre-wrap;font:inherit;margin:10px 0 0;max-height:300px;overflow:auto}}
.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:10px}}.g img,.one{{width:100%;border-radius:10px;display:block}}code{{background:#f4e8cf;padding:1px 6px;border-radius:5px}}</style>
<main><h1>Sunny Barn Farm store kit</h1><p>Press Copy and paste into the matching box. Drag the images in, in number order.</p>
<h2>App Store</h2>{fields(apple)}<h3>Header</h3><p>3840 x 1646. The wide picture at the top of your App Store page. File: <code>store-kit/apple/header-3840x1646.png</code></p><img class="one" src="apple/header-3840x1646.png" alt="Farm animals in front of the red barn">
<h3>Search Results</h3><p>3840 x 2560. The picture people see when they search. File: <code>store-kit/apple/search-results-3840x2560.png</code></p><img class="one" src="apple/search-results-3840x2560.png" alt="Farm animals under the words Learn on the farm!">
{pics("iPhone screenshots, 6.9 inch", "2868 x 1320.", "apple/iphone-6.9")}{pics("iPhone screenshots, 6.3 inch", "2556 x 1179. Only if App Store Connect offers this size.", "apple/iphone-6.3")}{pics("iPad screenshots, 13 inch", "2752 x 2064.", "apple/ipad-13")}
<h2>Google Play</h2>{fields(google)}<h3>Feature graphic</h3><p>1024 x 500. File: <code>store-kit/google/feature-graphic.jpg</code></p><img class="one" src="google/feature-graphic.jpg" alt="Sunny Barn Farm feature graphic">
<h3>App icon</h3><p>512 x 512. File: <code>store-kit/google/app-icon-512.png</code></p><img src="google/app-icon-512.png" width="140" alt="App icon">
{pics("Phone screenshots", "1920 x 1080.", "google/phone")}{pics("7-inch tablet screenshots", "1920 x 1200.", "google/tablet-7")}{pics("10-inch tablet screenshots", "2560 x 1600.", "google/tablet-10")}</main>
<script>document.querySelectorAll('button').forEach(b=>b.onclick=async()=>{{const p=b.closest('section').querySelector('pre');try{{await navigator.clipboard.writeText(p.textContent)}}catch(e){{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy');s.removeAllRanges()}}b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)}})</script></html>'''
open('store-kit/index.html', 'w').write(page); print('store-kit/index.html', len(page))
