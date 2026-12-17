import { COMPONENTS, CATEGORIES } from './registry.js';
import { highlight } from './highlight.js';
import { readRootVars, bakeVars, toHex, detectFeatures } from './theme-vars.js';

const gallery = document.getElementById('gallery');
const chipsEl = document.getElementById('xm-chips');
const searchEl = document.getElementById('xm-search');
const countEl = document.getElementById('xm-count');
const motionBtn = document.getElementById('xm-motion');
const copyStatusEl = document.getElementById('xm-copy-status');

const loadedCss = new Set();
const ranScripts = new Set();

/* ==========================================================================
   Render
   ========================================================================== */

function cardMarkup(c) {
  const sourceId = `${c.slug}-source`;
  // Blurbs mention elements by name ("Built on <details>"); show them as code, never parse them.
  const blurb = c.blurb
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/&lt;(\w+)>/g, '<code>&lt;$1&gt;</code>');

  return `
    <article class="card card--offscreen" id="${c.slug}" data-slug="${c.slug}"
             data-category="${c.category}" data-needs-js="${c.needsJs}">
      <div class="stage stage--loading" data-stage>Loading demo…</div>

      <div class="card__body">
        <div class="card__head">
          <h3 class="card__title"><a href="#${c.slug}">${c.name}</a></h3>
          <span class="card__runtime">${c.needsJs ? 'Needs JavaScript' : 'CSS only'}</span>
        </div>
        <p class="card__blurb">${blurb}</p>
        <p class="card__uses" data-uses hidden></p>
        <div class="vars" data-vars hidden></div>
        <div class="card__actions">
          <button class="btn btn--primary" type="button" data-copy="all">Copy snippet</button>
          <button class="btn" type="button" data-code-open aria-haspopup="dialog">View code</button>
        </div>
      </div>

      <dialog class="source" aria-labelledby="${sourceId}-title">
        <div class="source__head">
          <h2 class="source__title" id="${sourceId}-title">${c.name}</h2>
          <button class="btn btn--text" type="button" data-code-close>Close</button>
        </div>
        <div class="code__bar">
          <div role="tablist" aria-label="${c.name} source">
            <button class="code__tab" id="${sourceId}-html-tab" role="tab" data-tab="html" aria-selected="true" aria-controls="${sourceId}-html-panel" tabindex="0">HTML</button>
            <button class="code__tab" id="${sourceId}-css-tab" role="tab" data-tab="css" aria-selected="false" aria-controls="${sourceId}-css-panel" tabindex="-1">CSS</button>
            <button class="code__tab" id="${sourceId}-js-tab" role="tab" data-tab="js" aria-selected="false" aria-controls="${sourceId}-js-panel" tabindex="-1" ${c.needsJs ? '' : 'hidden'}>JS</button>
          </div>
          <div class="code__actions">
            <button class="btn" type="button" data-copy="tab">Copy HTML</button>
            <button class="btn btn--primary" type="button" data-copy="all">Copy snippet</button>
          </div>
        </div>
        <div class="code__panel" id="${sourceId}-html-panel" role="tabpanel" data-panel="html" aria-labelledby="${sourceId}-html-tab" tabindex="0"><pre><code></code></pre></div>
        <div class="code__panel" id="${sourceId}-css-panel" role="tabpanel" data-panel="css" aria-labelledby="${sourceId}-css-tab" tabindex="0" hidden><pre><code></code></pre></div>
        <div class="code__panel" id="${sourceId}-js-panel" role="tabpanel" data-panel="js" aria-labelledby="${sourceId}-js-tab" tabindex="0" hidden><pre><code></code></pre></div>
      </dialog>
    </article>`;
}

function render() {
  const sections = CATEGORIES.map((cat) => {
    const items = COMPONENTS.filter((c) => c.category === cat.id);
    if (!items.length) return '';
    return `
      <section class="section" data-category="${cat.id}">
        <div class="section__head">
          <h2 class="section__title">${cat.name}</h2>
          <span class="section__count" data-section-count></span>
        </div>
        <div class="grid">${items.map(cardMarkup).join('')}</div>
      </section>`;
  }).join('');

  gallery.innerHTML = sections + `
    <div class="no-results" hidden>
      <p><strong>No controls match.</strong>
      Try a broader word such as “button” or “toggle”, or clear the search and filters.</p>
      <button class="btn" type="button" data-clear-filters>Clear search and filters</button>
    </div>`;

  const chip = (id, name, count, pressed) =>
    `<button class="chip" type="button" data-filter="${id}" aria-pressed="${pressed}">
      <span>${name}</span><span class="chip__count">${count}</span>
    </button>`;

  chipsEl.innerHTML =
    chip('all', 'All controls', COMPONENTS.length, true) +
    CATEGORIES
      .map((cat) => [cat, COMPONENTS.filter((c) => c.category === cat.id).length])
      .filter(([, count]) => count)
      .map(([cat, count]) => chip(cat.id, cat.name, count, false))
      .join('');
}

/* ==========================================================================
   Loading a component's real source files
   ========================================================================== */

async function fetchText(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return (await res.text()).trimEnd();
}

async function loadCard(card) {
  if (card.dataset.loaded) return;
  card.dataset.loaded = 'pending';

  const slug = card.dataset.slug;
  const needsJs = card.dataset.needsJs === 'true';
  const base = `components/${slug}/`;

  try {
    const [html, css, js] = await Promise.all([
      fetchText(base + 'demo.html'),
      fetchText(base + 'style.css'),
      needsJs ? fetchText(base + 'script.js') : Promise.resolve(''),
    ]);

    // 1. Styles — injected once, globally, exactly as the snippet ships them.
    if (!loadedCss.has(slug)) {
      const style = document.createElement('style');
      style.dataset.xm = slug;
      style.textContent = css;
      document.head.append(style);
      loadedCss.add(slug);
    }

    // 2. Markup.
    const stage = card.querySelector('[data-stage]');
    stage.classList.remove('stage--loading');
    stage.innerHTML = html;

    // 3. Behaviour — appended as a real <script>, the same way a consumer would.
    //    Component scripts are self-initialising and guard against double init.
    if (needsJs && !ranScripts.has(slug)) {
      const tag = document.createElement('script');
      tag.dataset.xm = slug;
      tag.textContent = js;
      document.body.append(tag);
      ranScripts.add(slug);
    }

    // 4. The code viewer shows the very bytes we just executed.
    card._source = { html, css, js };
    card._edits = {};
    fillPanel(card, 'html', html);
    fillPanel(card, 'css', css);
    if (needsJs) fillPanel(card, 'js', js);

    buildVarEditor(card, css);
    buildFeatureNotes(card, css, html);

    card.dataset.loaded = 'done';
  } catch (err) {
    card.dataset.loaded = '';
    const stage = card.querySelector('[data-stage]');
    stage.classList.remove('stage--loading');
    stage.innerHTML = `<p class="stage__error">Couldn’t load this demo (${err.message}).
      <span>Serve the folder over http://, because fetch() doesn’t work from file://.</span></p>`;
  }
}

function fillPanel(card, lang, source) {
  const code = card.querySelector(`[data-panel="${lang}"] code`);
  code.innerHTML = highlight(source, lang);
}

const listFormat = new Intl.ListFormat('en', { type: 'conjunction' });

/* Modern CSS the snippet leans on, read out of the snippet itself. */
function buildFeatureNotes(card, css, html) {
  const features = detectFeatures(css, html);
  const panel = card.querySelector('[data-uses]');
  if (!features.length) return;

  const items = features.map((f) => {
    const label = f.label.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // CSS identifiers read as code; plain-language notes stay prose.
    return /[:<()-]/.test(f.label)
      ? `<code title="${f.why}">${label}</code>`
      : `<span title="${f.why}">${label}</span>`;
  });

  panel.innerHTML = `Uses ${listFormat.format(items)}`;
  panel.hidden = false;
}

/* ==========================================================================
   Colour editor
   ========================================================================== */

const hexProbe = document.createElement('span');
hexProbe.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
document.body.append(hexProbe);

function buildVarEditor(card, css) {
  const root = readRootVars(css);
  const panel = card.querySelector('[data-vars]');
  if (!root) return;

  const editable = root.vars.filter((v) => v.editable);
  if (!editable.length) return;

  panel.innerHTML =
    `<span class="vars__label">Colours</span>` +
    editable.map((v) => `
      <label class="vars__swatch" title="${v.name}: ${v.value}">
        <input type="color" data-var="${v.name}" value="${toHex(v.value, hexProbe)}">
        <span class="vars__name">${v.name.replace(/^--xm-/, '')}</span>
      </label>`).join('') +
    `<button class="btn btn--text vars__reset" type="button" data-vars-reset hidden>Reset</button>`;

  panel.hidden = false;
  card._rootSelector = root.selector;
}

/* Custom properties are declared on the component's own root class, which
   outranks anything inherited from the stage — so the override has to land on
   those elements themselves. */
function applyVar(card, name, value) {
  card._edits[name] = value;
  for (const el of card.querySelectorAll(`[data-stage] ${card._rootSelector}`)) {
    el.style.setProperty(name, value);
  }
  fillPanel(card, 'css', bakeVars(card._source.css, card._edits));
  card.querySelector('[data-vars-reset]').hidden = false;
}

function resetVars(card) {
  for (const el of card.querySelectorAll(`[data-stage] ${card._rootSelector}`)) {
    for (const name of Object.keys(card._edits)) el.style.removeProperty(name);
  }
  card._edits = {};
  fillPanel(card, 'css', card._source.css);
  card.querySelector('[data-vars-reset]').hidden = true;

  const original = readRootVars(card._source.css);
  for (const input of card.querySelectorAll('[data-var]')) {
    const match = original.vars.find((v) => v.name === input.dataset.var);
    if (match) input.value = toHex(match.value, hexProbe);
  }
}

/* ==========================================================================
   Lazy load + pause off-screen animation
   ========================================================================== */

/* Browsers suspend IntersectionObserver callbacks while a tab is in the
   background, so a gallery opened in a background tab would sit on
   "Loading demo…" indefinitely. This sweep is the belt to that braces. */
function sweepNow() {
  const margin = 300;
  let pending = 0;

  for (const card of document.querySelectorAll('.card')) {
    if (card.dataset.loaded) continue;
    pending++;
    if (card.hidden) continue;
    const box = card.getBoundingClientRect();
    if (box.bottom > -margin && box.top < innerHeight + margin) loadCard(card);
  }

  // Nothing left to load: stop reading layout on every scroll.
  if (!pending) {
    removeEventListener('scroll', sweep);
    removeEventListener('resize', sweep);
    document.removeEventListener('visibilitychange', sweepNow);
  }
}

/* rAF-throttled for scroll and resize. Deliberately *not* used for the boot
   and visibilitychange calls: rAF is suspended in background tabs, which is
   exactly the case this fallback exists to cover. */
let sweepQueued = false;
function sweep() {
  if (sweepQueued) return;
  sweepQueued = true;
  requestAnimationFrame(() => {
    sweepQueued = false;
    sweepNow();
  });
}

const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const card = entry.target;
    if (entry.isIntersecting) {
      card.classList.remove('card--offscreen');
      loadCard(card);
    } else if (card.dataset.loaded === 'done') {
      card.classList.add('card--offscreen');
    }
  }
}, { rootMargin: '300px 0px' });

/* ==========================================================================
   Interactions
   ========================================================================== */

function activateTab(card, tab, { focus = false } = {}) {
  const tabs = [...card.querySelectorAll('.code__tab:not([hidden])')];
  for (const candidate of tabs) {
    const selected = candidate === tab;
    candidate.setAttribute('aria-selected', String(selected));
    candidate.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(candidate.getAttribute('aria-controls'));
    if (panel) panel.hidden = !selected;
  }

  // The single-file copy button names the file it will copy.
  const copyTab = card.querySelector('[data-copy="tab"]');
  clearTimeout(copyTab._t);
  copyTab.dataset.copied = 'false';
  copyTab.textContent = `Copy ${tab.textContent}`;

  if (focus) tab.focus();
}

function announceCopy(message, error = false) {
  copyStatusEl.textContent = message;
  copyStatusEl.dataset.error = String(error);
  clearTimeout(copyStatusEl._t);
  copyStatusEl._t = setTimeout(() => { copyStatusEl.textContent = ''; }, error ? 4000 : 2400);
}

function copyText(text, btn, label, what) {
  const done = () => {
    const original = label;
    btn.textContent = 'Copied';
    btn.dataset.copied = 'true';
    btn.dataset.copyFailed = 'false';
    announceCopy(`Copied ${what} to the clipboard.`);
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.textContent = original;
      btn.dataset.copied = 'false';
      btn.dataset.copyFailed = 'false';
    }, 1400);
  };

  const failed = () => {
    const original = label;
    btn.textContent = 'Copy failed';
    btn.dataset.copied = 'false';
    btn.dataset.copyFailed = 'true';
    announceCopy('Copy failed. Open the code and select it manually.', true);
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.textContent = original;
      btn.dataset.copyFailed = 'false';
    }, 2200);
  };

  const fallbackCopy = () => (fallback(text) ? done() : failed());

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(done, fallbackCopy);
  } else {
    fallbackCopy();
  }
}

function fallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;opacity:0';
  document.body.append(ta);
  ta.select();
  try {
    return document.execCommand('copy') === true;
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

function bundle(src, name) {
  const parts = [`<!-- ${name} -->`, src.html, '', '<style>', src.css, '</style>'];
  if (src.js) parts.push('', '<script>', src.js, '<\/script>');
  return parts.join('\n');
}

gallery.addEventListener('click', (e) => {
  if (e.target.closest('[data-clear-filters]')) {
    clearFilters();
    return;
  }

  const card = e.target.closest('.card');
  if (!card) return;

  const dialog = card.querySelector('.source');

  if (e.target.closest('[data-code-open]')) {
    // Opening before the source has loaded would show empty panels.
    loadCard(card).then(() => dialog.showModal());
    return;
  }

  // A click that lands on the <dialog> itself, not its content, is the backdrop.
  if (e.target.closest('[data-code-close]') || e.target === dialog) {
    dialog.close();
    return;
  }

  const tab = e.target.closest('.code__tab');
  if (tab) {
    activateTab(card, tab);
    return;
  }

  if (e.target.closest('[data-vars-reset]')) {
    resetVars(card);
    return;
  }

  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn && card._source) {
    const name = card.querySelector('.card__title').textContent.trim();
    // Whatever the swatches were set to is what gets copied.
    const source = { ...card._source, css: bakeVars(card._source.css, card._edits) };

    if (copyBtn.dataset.copy === 'all') {
      copyText(bundle(source, name), copyBtn, 'Copy snippet', `the ${name} snippet`);
    } else {
      const tab = card.querySelector('.code__tab[aria-selected="true"]');
      copyText(source[tab.dataset.tab], copyBtn, `Copy ${tab.textContent}`, `the ${name} ${tab.textContent}`);
    }
  }
});

gallery.addEventListener('keydown', (e) => {
  const tab = e.target.closest('.code__tab');
  if (!tab) return;

  const card = tab.closest('.card');
  const tabs = [...card.querySelectorAll('.code__tab:not([hidden])')];
  const index = tabs.indexOf(tab);
  let next = null;

  if (e.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
  if (e.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
  if (e.key === 'Home') next = tabs[0];
  if (e.key === 'End') next = tabs.at(-1);
  if (!next) return;

  e.preventDefault();
  activateTab(card, next, { focus: true });
});

gallery.addEventListener('input', (e) => {
  const swatch = e.target.closest('[data-var]');
  if (!swatch) return;
  applyVar(e.target.closest('.card'), swatch.dataset.var, swatch.value);
});

/* Filtering -------------------------------------------------------------- */

let activeFilter = 'all';
let cssOnly = false;

function applyFilters() {
  const q = searchEl.value.trim().toLowerCase();
  let visible = 0;

  for (const c of COMPONENTS) {
    const card = document.getElementById(c.slug);
    if (!card) continue;
    const haystack = `${c.name} ${c.slug} ${c.blurb} ${c.tags.join(' ')} ${c.category}`.toLowerCase();
    const show = (activeFilter === 'all' || c.category === activeFilter)
      && (!cssOnly || !c.needsJs)
      && (!q || haystack.includes(q));
    card.hidden = !show;
    if (show) visible++;
  }

  gallery.querySelectorAll('.section').forEach((section) => {
    const total = section.querySelectorAll('.card').length;
    const shown = section.querySelectorAll('.card:not([hidden])').length;
    section.hidden = !shown;
    section.querySelector('[data-section-count]').textContent =
      shown === total ? plural(total) : `${shown} of ${plural(total)}`;
  });

  gallery.querySelector('.no-results').hidden = visible > 0;
  countEl.textContent = visible === COMPONENTS.length
    ? `Showing all ${plural(visible)}`
    : `Showing ${visible} of ${plural(COMPONENTS.length)}`;
}

const plural = (n) => `${n} ${n === 1 ? 'control' : 'controls'}`;

const cssOnlyBtn = document.getElementById('xm-css-only');

function setCategory(id) {
  activeFilter = id;
  chipsEl.querySelectorAll('.chip').forEach((c) => {
    c.setAttribute('aria-pressed', String(c.dataset.filter === id));
  });
}

function clearFilters() {
  searchEl.value = '';
  cssOnly = false;
  cssOnlyBtn.setAttribute('aria-pressed', 'false');
  setCategory('all');
  applyFilters();
  searchEl.focus();
}

cssOnlyBtn.addEventListener('click', () => {
  cssOnly = !cssOnly;
  cssOnlyBtn.setAttribute('aria-pressed', String(cssOnly));
  applyFilters();
});

chipsEl.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  setCategory(chip.dataset.filter);
  applyFilters();
});

searchEl.addEventListener('input', applyFilters);

/* Motion toggle ---------------------------------------------------------- */

function setMotion(off) {
  document.documentElement.dataset.motion = off ? 'off' : 'on';
  motionBtn.setAttribute('aria-pressed', String(off));
  try {
    localStorage.setItem('xm-motion', off ? 'off' : 'on');
  } catch {
    // Storage may be disabled; the current session still honours the choice.
  }
}

motionBtn.addEventListener('click', () => {
  setMotion(document.documentElement.dataset.motion !== 'off');
});

/* ==========================================================================
   Boot
   ========================================================================== */

render();
document.querySelectorAll('.card').forEach((card) => observer.observe(card));
applyFilters();

addEventListener('scroll', sweep, { passive: true });
addEventListener('resize', sweep, { passive: true });
document.addEventListener('visibilitychange', sweepNow);
sweepNow();

let storedMotion = null;
try {
  storedMotion = localStorage.getItem('xm-motion');
} catch {
  // Storage may be disabled; use the system preference instead.
}
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
setMotion(storedMotion ? storedMotion === 'off' : prefersReduced);

/* Deep link: load the targeted card straight away, then scroll to it. */
if (location.hash.length > 1) {
  const target = document.getElementById(location.hash.slice(1));
  if (target?.classList.contains('card')) {
    loadCard(target).then(() => target.scrollIntoView({ block: 'center' }));
  }
}
