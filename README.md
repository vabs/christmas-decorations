# 🎄 Christmas UI

Ordinary HTML controls, decked out. Snow settles on your buttons, presents tie their own bows,
the fire lights when you flip the switch.

**42 controls. Every one a standalone copy-paste snippet.** No framework, no build step, no
dependencies, and the real native `<input>` is always underneath — so keyboards, forms and
screen readers keep working.

A sibling of [Halloween UI](https://github.com/vabs/halloween-decorations), built to the same
house rules.

## Using a control

1. Open the gallery and find one you like.
2. Recolour it in place with the swatches under the demo, if you want to.
3. Hit **Copy snippet** — you get the HTML, a `<style>` block and (if the control needs one) a
   `<script>` block, carrying whatever colours you just picked. **View code** shows each file
   separately.
4. Paste it into your page. That's it.

Nothing depends on a shared stylesheet or a reset. Each snippet declares its own custom
properties on its own root class, so recolouring later is a two-line override:

```css
.xm-gift-btn {
  --xm-paper:  #1f6f4a;
  --xm-ribbon: #f2c14e;
}
```

### Or take the whole set

```html
<link rel="stylesheet" href="dist/christmas-ui.css">
```

`dist/christmas-ui.css` is every component stylesheet concatenated — one link instead of one
snippet at a time. Rebuild it after any change with `python3 tools/build-bundle.py`.

## What's in it

| Category | Controls |
|---|---|
| Buttons | snowfall, gift, bauble, sleigh bell, string lights |
| Text inputs | frost, tinsel, star search, gingerbread password, toy sack upload, cookie stepper |
| Selection | bauble checkbox, present checkbox, fireplace toggle, Christmas lights toggle, bell rating, snow globe radio |
| Dropdowns & pickers | stocking select, gift tag listbox, advent calendar |
| Ranges | snowfall, cocoa mug, candy cane |
| Text areas | wish list, frosted window |
| Progress & loading | candy cane bar, chimney, snowflake spinner, gingerbread loader |
| Feedback & overlays | mistletoe tooltip, gift toast, snow globe modal |
| Layout & navigation | present accordion, ornament tabs, lights pagination, reindeer track breadcrumb, nice list table |
| Flourishes | festive accents, peppermint selection, garland link, candy cane scrollbar, snowflake cursor |

Eight need JavaScript; the other 34 are CSS only, and the gallery's **CSS-only controls** option filters to exactly those.

## Running it locally

The gallery reads each component's real source files at runtime, so what you see running is
byte-for-byte what you copy. That needs `fetch()`, which does not work over `file://` — serve
the folder:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Browsers cache ES modules aggressively. After editing `assets/js/*.js`, hard reload
(<kbd>Cmd/Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd>) or you will keep running the old one.

`preview.html` is the development harness: it renders every control large, on a dark page and a
light one, with **only** that component's stylesheet loaded — which is how you catch a snippet
that has quietly started depending on the gallery's CSS. `preview.html?c=<slug>` isolates one.

## Accessibility scope

The supplied HTML, CSS and optional JavaScript for each snippet are authored to meet **WCAG 2.2
AA** when used together as shown: native semantics and keyboard operation are preserved,
keyboard focus is visible, motion respects Reduce Motion, and custom checkable states retain a
native fallback in Forced Colors. This is a supplied-snippet guarantee, not a claim about a host
page: surrounding content, colour overrides, page-level interaction, language, placement and
integration remain the host application's responsibility.

Verify the source contracts after changing a component:

```sh
node --test tests/accessibility-contract.test.mjs
```

## Repo layout

```
index.html                  gallery
preview.html                dev harness — dark and light, component CSS only
assets/css/site.css         site chrome only — never part of a snippet
assets/fonts/               site chrome typefaces (OFL) — never part of a snippet
assets/js/registry.js       component metadata (the list the gallery renders)
assets/js/gallery.js        loader, code viewer, copy, filters
assets/js/theme-vars.js     reads custom properties and modern-CSS usage out of a snippet
assets/js/highlight.js      tiny zero-dependency syntax highlighter
components/<slug>/demo.html the markup
components/<slug>/style.css the styles
components/<slug>/script.js optional, only for controls that genuinely need JS
dist/christmas-ui.css       generated bundle
tools/build-bundle.py       rebuilds it
tests/accessibility-contract.test.mjs  static WCAG source contracts
```

## Adding a control

See [CONTRIBUTING.md](CONTRIBUTING.md) for the house rules — they are what keep every snippet
copy-pasteable, and the gallery's colour editor and support notes both depend on them.

## Deploying

Static — GitHub Pages serves it straight from the branch. Settings → Pages → Deploy from
branch → `main` → `/ (root)`. The `.nojekyll` file keeps Jekyll's hands off the asset paths.

## Licence

MIT. Steal freely. 🎄
