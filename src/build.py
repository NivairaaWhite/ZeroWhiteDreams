"""Builds the site from data.py, style.css and app.js.

  python3 build.py   ->  ../page.html   (content only, for publishing as a hosted page)
                         ../index.html  (complete document, for GitHub Pages or any web host)
Needs: pip install segno
"""
import html
import json
from pathlib import Path

import segno

from data import GROUPS, LINKS, SITE_NAME, TAGLINE

HERE = Path(__file__).parent
esc = html.escape

FONTS = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?'
         'family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;1,6..96,400;1,6..96,500'
         '&family=Jost:wght@300;400;500&display=swap">')

MARK = ('<svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor">'
        '<circle cx="18" cy="18" r="16.5" stroke-width="1"/>'
        '<ellipse cx="18" cy="18" rx="6.5" ry="10" stroke-width="1.6"/>'
        '<path d="M28 4.5c.5 2.6 1.4 3.5 4 4-2.6.5-3.5 1.4-4 4-.5-2.6-1.4-3.5-4-4 2.6-.5 3.5-1.4 4-4z" fill="currentColor" stroke="none"/></svg>')


def qr_rows(url):
    code = segno.make(url, error="m", micro=False)
    return ["".join("1" if cell else "0" for cell in row) for row in code.matrix]


def card(i, link):
    group, mono, name, desc, addr, url = link
    return f'''<li><article class="card" id="link-{i}" style="--gem:var(--{group})">
<div class="card-top"><span class="seal" aria-hidden="true">{esc(mono)}</span><div><h3>{esc(name)}</h3><p>{esc(desc)}</p></div></div>
<div class="card-foot"><span class="addr">{esc(addr)}</span>
<button class="mini" type="button" data-copy="{i}" aria-label="Copy {esc(name)} link">Copy</button>
<button class="mini" type="button" data-qr="{i}" aria-label="Show QR code for {esc(name)}">QR</button>
<a class="open" href="{esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open {esc(name)} (new tab)">Open <span aria-hidden="true">↗</span></a></div>
</article></li>'''


def hall(key, word, title, blurb):
    items = [(i, l) for i, l in enumerate(LINKS) if l[0] == key]
    odd = " odd" if len(items) % 2 else ""
    count = "1 link" if len(items) == 1 else f"{len(items)} links"
    return f'''<section class="hall wrap" id="{key}" style="--gem:var(--{key})" aria-labelledby="h-{key}"><div class="inner">
<div class="hall-head"><span class="dot" aria-hidden="true"></span><h2 id="h-{key}">{esc(title)}</h2><p>{esc(blurb)}</p><p class="count">{count}</p></div>
<ul class="grid{odd}">{"".join(card(i, l) for i, l in items)}</ul>
</div></section>'''


def build():
    nav = "".join(f'<a href="#{k}">{w}</a>' for k, w, _, _ in GROUPS)
    legend = "".join(
        f'<button type="button" data-go="{k}" aria-pressed="{str(n == 0).lower()}" style="--gem:var(--{k})">'
        f'<span class="dot" aria-hidden="true"></span>{w}</button>'
        for n, (k, w, _, _) in enumerate(GROUPS))
    first = LINKS[0]
    data = {
        "groups": [{"key": k, "word": w, "title": t} for k, w, t, _ in GROUPS],
        "links": [{"group": g, "mono": m, "name": n, "desc": d, "url": u, "qr": qr_rows(u)}
                  for g, m, n, d, _, u in LINKS],
    }
    channels = sum(l[0] == "watch" for l in LINKS)

    body = f'''<div class="ambient" aria-hidden="true"></div>
<header class="wrap"><div class="inner bar">
<a class="brand" href="#top" aria-label="{SITE_NAME}, back to top">{MARK}<span>{SITE_NAME}</span></a>
<nav aria-label="Sections">{nav}</nav>
<div class="tools">
<button class="tool" type="button" data-search aria-label="Search all links"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><kbd>Ctrl K</kbd></button>
<button class="tool" type="button" id="themeBtn" aria-label="Switch between pearl and night"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg></button>
</div></div></header>

<main id="top">
<section class="hero wrap" aria-label="Introduction"><div class="inner">
<div>
<h1><span>Zero White</span><em>Dreams</em></h1>
<p class="lede">{esc(TAGLINE)}</p>
<div class="cta">
<a class="btn solid" href="{first[5]}" target="_blank" rel="noopener noreferrer">Start with the main channel <span aria-hidden="true">↗</span></a>
<button class="btn" type="button" data-search>Find a link</button>
</div>
<p class="tally"><b>{len(LINKS)}</b> places to find the studio, including <b>{channels}</b> video channels. Each link is a star in this sky.</p>
</div>
<div class="sky">
<div class="stage"><canvas id="sky" tabindex="0" role="img" aria-label="Interactive star map of all {len(LINKS)} links in six constellations. Use arrow keys to turn it. Every link is also listed below."></canvas></div>
<div class="legend" role="group" aria-label="Turn the sky to a constellation">{legend}</div>
<div class="chosen" id="chosen" style="--gem:var(--watch)" aria-live="polite">
<span class="seal" id="cSeal" aria-hidden="true">{first[1]}</span>
<span class="text"><strong id="cName">{esc(first[2])}</strong><small id="cDesc">{esc(first[3])}</small></span>
<span class="acts">
<a class="btn solid" id="cOpen" href="{first[5]}" target="_blank" rel="noopener noreferrer">Open <span aria-hidden="true">↗</span></a>
<button class="btn" type="button" id="cCopy" data-copy="0">Copy</button>
<button class="btn" type="button" id="cQr" data-qr="0">QR</button>
<button class="btn" type="button" id="next" aria-label="Go to the next star">Next</button>
</span></div>
<p class="hint">Drag to turn the sky. Tap a star to choose it.</p>
</div>
</div></section>
{"".join(hall(*g) for g in GROUPS)}
</main>

<footer class="wrap"><div class="inner">
<p class="mark">{SITE_NAME}</p>
<p>{esc(TAGLINE)}</p>
<div class="cta"><button class="btn solid" type="button" id="copyAll">Copy all {len(LINKS)} links</button><a class="btn" href="#top">Back to the sky</a></div>
</div></footer>

<dialog id="palette" aria-label="Search all links">
<div class="search-row"><label class="sr" for="q">Search all links</label>
<input id="q" type="text" placeholder="Search: games, code, chat…" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="results">
<button class="mini" type="button" data-close>Close</button></div>
<ul class="results" id="results" role="listbox" aria-label="Results"></ul>
</dialog>

<dialog id="qr" aria-labelledby="qrTitle"><div class="qr-body">
<h2 id="qrTitle">Link</h2><p>Scan with a phone camera to open it.</p>
<div class="qr-box" id="qrBox"></div>
<label class="sr" for="qrUrl">Link address</label><input class="url" id="qrUrl" readonly>
<div class="row"><a class="btn solid" id="qrOpen" href="#top" target="_blank" rel="noopener noreferrer">Open ↗</a><button class="btn" type="button" id="qrCopy">Copy link</button><button class="btn" type="button" data-close autofocus>Close</button></div>
</div></dialog>

<dialog id="all" aria-label="All links as text"><div class="qr-body">
<label class="sr" for="alltext">All links as text</label><textarea id="alltext" readonly></textarea>
<div class="row"><button class="btn" type="button" data-close>Close</button></div>
</div></dialog>

<div class="toast" id="toast" role="status"></div>
'''

    css = (HERE / "style.css").read_text()
    js = (HERE / "app.js").read_text()
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    head = (f'<title>{SITE_NAME}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
            f'{FONTS}\n<style>\n{css}</style>\n')
    scripts = f'<script>window.ZWD={payload};</script>\n<script>\n{js}</script>\n'

    (HERE.parent / "page.html").write_text(head + body + scripts)
    (HERE.parent / "index.html").write_text(
        '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        f'<meta name="description" content="{esc(TAGLINE)}">\n'
        f'<meta property="og:title" content="{SITE_NAME}">\n'
        f'<meta property="og:description" content="{esc(TAGLINE)}">\n'
        f'<style>[hidden]{{display:none!important}}img{{max-width:100%}}</style>\n{head}</head>\n<body>\n{body}{scripts}</body>\n</html>\n')
    print(f"Built {len(LINKS)} links")


if __name__ == "__main__":
    build()
