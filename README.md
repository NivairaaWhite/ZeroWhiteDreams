# Zero White Dreams

A one-page home for all 21 Zero White Dreams links.

## What is in it
- A rotating star map: 21 stars, one per link, in six constellations
- Six sections of link cards, with Open, Copy and QR buttons
- Search (Ctrl K, Cmd K or /) that tolerates small typos
- Pearl (light) and night (dark) themes
- Works on phones; the sky holds still if the device asks for reduced motion

`index.html` is the whole site. It needs no server code. Fonts load from Google Fonts,
and the page falls back to system fonts if they cannot load.

## Put it online with GitHub Pages (free)
1. On GitHub, create a public repository named `NivairaaWhite.github.io`.
   If you already use that name, pick another, such as `zero-white-dreams`.
2. Upload `index.html` to the top level of the repository and commit.
3. Open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch",
   pick `main` and `/ (root)`, and save.
4. After a few minutes the site is at https://nivairaawhite.github.io/
   (or https://nivairaawhite.github.io/zero-white-dreams/ for the second name).

## Change a link
1. Edit `src/data.py`.
2. Run `pip install segno` once, then `python3 build.py` inside `src/`.
3. Upload the new `index.html`.

The build makes the cards, search, star map and QR codes from `data.py`, so they stay in step.
