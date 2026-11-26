#!/usr/bin/env python3
"""Builds the app's credits page (Settings > Barn Farm > Credits and licences) from CREDITS.md.

The Creative Commons recordings must be credited wherever the game is distributed, so the
app carries the same list the repository does. Run this again whenever CREDITS.md changes:

    python3 ios/tools/make-credits.py
"""
import plistlib, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BUNDLE = ROOT / 'ios' / 'SunnyBarnFarm' / 'Settings.bundle'
PER_GROUP = 12     # entries per block, so no single footer is enormous


def plain(text):
    text = re.sub(r'\[([^\]]+)\]\((https?://[^)]+)\)', r'\1 (\2)', text)   # [label](url) -> label (url)
    text = text.replace('`', '')
    return re.sub(r'\s+', ' ', text).strip()


def sections(md):
    out, title, body = [], None, []
    for line in md.splitlines():
        if line.startswith('## '):
            if title: out.append((title, body))
            title, body = line[3:].strip(), []
        elif title is not None:
            body.append(line)
    if title: out.append((title, body))
    return out


def group(title=None, footer=None):
    g = {'Type': 'PSGroupSpecifier'}
    if title: g['Title'] = title
    if footer: g['FooterText'] = footer
    return g


specs = []
for title, body in sections((ROOT / 'CREDITS.md').read_text(encoding='utf-8')):
    items = [plain(l[2:]) for l in body if l.startswith('- ')]
    prose = plain(' '.join(l for l in body if l.strip() and not l.startswith('- ')))
    if title == 'Sound effects':
        prose = ('Every sound effect is cut from a recording on Freesound (freesound.org), used under the licence shown. '
                 'CC0 is a public domain dedication. CC BY is the Creative Commons Attribution 4.0 licence '
                 '(creativecommons.org/licenses/by/4.0). The recordings were trimmed, levelled and re-encoded for the game; '
                 'the edited clips keep the same licence as their source.')
    if not items:
        specs.append(group(title, prose))
        continue
    specs.append(group(title, prose))
    for i in range(0, len(items), PER_GROUP):
        specs.append(group(None, '\n'.join(items[i:i + PER_GROUP])))

BUNDLE.mkdir(parents=True, exist_ok=True)
with open(BUNDLE / 'Credits.plist', 'wb') as f:
    plistlib.dump({'Title': 'Credits and licences', 'PreferenceSpecifiers': specs}, f)
with open(BUNDLE / 'Root.plist', 'wb') as f:
    plistlib.dump({'PreferenceSpecifiers': [
        group('Sunny Barn Farm', 'Sunny Barn Farm collects no information, shows no adverts and needs no internet connection. '
                                 'The stars your child earns are saved on this device only.'),
        {'Type': 'PSChildPaneSpecifier', 'Title': 'Credits and licences', 'File': 'Credits'},
    ]}, f)
n = sum(s.get('FooterText', '').count('\n') + 1 for s in specs if 'Title' not in s)
print(f'Settings.bundle written: {len(specs)} blocks, {n} credited recordings')
