# Adding a control

1. Make `components/<slug>/` with `demo.html` and `style.css` — plus `script.js` only if CSS
   truly cannot do it.
2. Add an entry to `assets/js/registry.js`.
3. Check it in `preview.html?c=<slug>`, on both the dark and the light panel.
4. Rebuild the bundle: `python3 tools/build-bundle.py`.

Nothing else is wired by hand. The gallery reads the component's real files at runtime, and
both the colour swatches and the "uses `:has()`" style notes are parsed out of the stylesheet
itself — which is why the rules below are not merely stylistic.

## House rules

**WCAG 2.2 AA applies to the supplied snippet, not an unknown host page.** Preserve native
semantics and keyboard operation, visible focus, reduced-motion behaviour and Forced Colors
fallbacks in the markup, stylesheet and optional script you ship. The consuming page remains
responsible for its own content, colour overrides, surrounding interactions and context.

**One namespaced root class.** Prefixed `xm-`, everything else a BEM-ish child of it. Two
copies of a snippet on one page must not collide.

**Custom properties on that root class, never `:root`.** This is what makes a snippet
recolourable, and the gallery's editor finds swatches by reading that block. Colour values
(`#hex`, `rgb()`, `hsl()`, `color-mix()`) become swatches automatically; anything else is left
alone.

**Keep the native control.** Visually hide or restyle `<input>` / `<select>` / `<details>` /
`<dialog>`; never rebuild one out of `<div>`s. Keyboard behaviour, form submission, validation
and screen reader semantics are not worth re-implementing, and you will get them wrong.

**A visible `:focus-visible` state**, distinct from hover.

**A `prefers-reduced-motion` block** that kills the falling, swinging and twinkling but keeps
the state change legible.

**A `forced-colors: active` block** for anything that draws its own state. Windows High
Contrast discards backgrounds, gradients and shadows, so a control that signals "checked" with
a gradient signals nothing at all. Put the native input back and hide the decoration.

**Never assume a dark page.** Labels use `color: inherit`; incidental surfaces come from
`color-mix(in srgb, currentColor …)`. Signal states with weight or the component's own accent,
not a hardcoded near-white. A black silhouette needs a rim light or it disappears — see the
sleigh bells and the snow globe.

**Set `box-sizing: border-box` on the component's own subtree.** Snippets land on pages with no
reset, and a padded field sized in `content-box` overflows small screens.

**Animate `transform` and `opacity` only** in anything that loops.

**Decoration is `aria-hidden="true"` and `pointer-events: none`.**

**No element ids, no `<defs>`, no external fonts, no shared utility classes.** Where an id is
unavoidable (a `<label for>`, `aria-describedby`), say so in a comment at the top of the demo.
Radio-driven controls need the same note about `name=`.

**Scripts are self-initialising IIFEs** that guard against running twice, and the control must
still be usable without them.

## Checking your work

```sh
node --test tests/accessibility-contract.test.mjs
python3 -m http.server 8000
```

- `preview.html?c=<slug>` — both themes, component CSS only. If it looks wrong here but right
  in the gallery, the snippet is depending on `site.css`.
- Tab to it. Operate it with the keyboard alone.
- Turn on Reduce Motion in your OS and reload.
- Turn on Windows High Contrast / Forced Colors and check custom visual states still expose their
  native control.
- Paste the copied snippet into an empty `.html` file with nothing else in it. That is the
  actual product.
