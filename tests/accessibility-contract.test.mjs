import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(path, 'utf8');
const COMPONENTS_DIRECTORY = 'components';

/*
 * Static WCAG 2.2 AA source contracts. They read the shipped files, so they
 * catch a snippet that has drifted from the house rules without a browser.
 */

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractFunction(source, name, nextDeclaration) {
  const match = source.match(new RegExp(
    `function ${name}\\([^)]*\\) \\{([\\s\\S]*?)\\n\\}\\n\\n${nextDeclaration}`,
  ));
  assert.ok(match, `could not extract ${name} from gallery source`);
  return Function('c', match[1]);
}

function tags(markup, name) {
  return [...markup.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))]
    .map((match) => match[1]);
}

function attribute(attributes, name) {
  const match = attributes.match(new RegExp(
    `(?:^|\\s)${escapeRegExp(name)}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>]+))`,
    'i',
  ));
  return match && (match[1] ?? match[2] ?? match[3]);
}

function hasBooleanAttribute(attributes, name) {
  return new RegExp(`(?:^|\\s)${escapeRegExp(name)}(?:\\s|=|$)`, 'i').test(attributes);
}

function atRuleBlock(css, condition) {
  const match = condition.exec(css);
  if (!match) return null;

  const start = css.indexOf('{', match.index);
  if (start < 0) return null;

  let depth = 0;
  for (let index = start; index < css.length; index++) {
    if (css[index] === '{') depth++;
    if (css[index] === '}' && --depth === 0) return css.slice(start + 1, index);
  }
  return null;
}

function hasCheckableInput(html) {
  return /<input\b(?=[^>]*\btype\s*=\s*(?:"(?:checkbox|radio)"|'(?:checkbox|radio)'|(?:checkbox|radio)\b))[^>]*>/i.test(html);
}

function hasDecorativeCustomState(html) {
  return /\baria-hidden\s*=\s*(?:"true"|'true'|true\b)/i.test(html);
}

test('gallery uses the concrete GitHub source URL', async () => {
  const html = await read('index.html');

  assert.match(html, /https:\/\/github\.com\/vabs\/christmas-decorations/);
});

test('gallery source tabs link panels and implement roving state changes', async () => {
  const js = await read('assets/js/gallery.js');
  const cardMarkup = extractFunction(js, 'cardMarkup', 'function render');
  const markup = cardMarkup({
    slug: 'contract-card',
    category: 'contract',
    name: 'Contract card',
    blurb: 'Contract-only fixture',
    tags: [],
    needsJs: true,
  });
  const tablist = tags(markup, 'div').find((attrs) => attribute(attrs, 'role') === 'tablist');
  const tabAttributes = tags(markup, 'button').filter((attrs) => attribute(attrs, 'role') === 'tab');
  const panelAttributes = tags(markup, 'div').filter((attrs) => attribute(attrs, 'role') === 'tabpanel');

  assert.ok(tablist, 'tabs must be contained by a tablist');
  assert.equal(tabAttributes.length, 3, 'each source format must expose one tab');
  assert.equal(panelAttributes.length, 3, 'each source format must expose one tabpanel');

  const panelsById = new Map(panelAttributes.map((attrs) => [attribute(attrs, 'id'), attrs]));
  const selectedTabs = tabAttributes.filter((attrs) => attribute(attrs, 'aria-selected') === 'true');
  assert.equal(selectedTabs.length, 1, 'exactly one tab starts selected');

  for (const tab of tabAttributes) {
    const id = attribute(tab, 'id');
    const controls = attribute(tab, 'aria-controls');
    assert.ok(id, 'every tab needs an id');
    assert.ok(controls, 'every tab needs aria-controls');
    const panel = panelsById.get(controls);
    assert.ok(panel, `${id} must control an existing tabpanel`);
    assert.equal(attribute(panel, 'aria-labelledby'), id, `${controls} must be labelled by ${id}`);
  }

  const selectedPanel = panelsById.get(attribute(selectedTabs[0], 'aria-controls'));
  assert.equal(hasBooleanAttribute(selectedPanel, 'hidden'), false, 'the selected panel starts visible');
  for (const tab of tabAttributes.filter((attrs) => attrs !== selectedTabs[0])) {
    assert.equal(hasBooleanAttribute(panelsById.get(attribute(tab, 'aria-controls')), 'hidden'), true, 'unselected panels start hidden');
  }

  assert.match(js, /function activateTab\(card, tab, \{ focus = false \} = \{\}\)/);
  assert.match(js, /candidate\.setAttribute\('aria-selected', String\(selected\)\)/);
  assert.match(js, /candidate\.tabIndex\s*=\s*selected\s*\?\s*0\s*:\s*-1/);
  assert.match(js, /candidate\.getAttribute\('aria-controls'\)/);
  assert.match(js, /\.hidden\s*=\s*!selected/);
  for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End']) {
    assert.match(js, new RegExp(key));
  }
});

test('gallery reports copy failures and treats storage as optional', async () => {
  const [html, js] = await Promise.all([
    read('index.html'),
    read('assets/js/gallery.js'),
  ]);

  assert.match(html, /id="xm-copy-status"[^>]*aria-live="polite"/);
  assert.match(js, /function announceCopy\(message/);
  assert.match(js, /Copy failed/);
  assert.match(js, /document\.execCommand\('copy'\)\s*===\s*true/);
  assert.match(js, /try \{[\s\S]*localStorage\.getItem\('xm-motion'\)/);
  assert.match(js, /try \{[\s\S]*localStorage\.setItem\('xm-motion'/);
});

test('preview rewrites every document-global identifier per instance', async () => {
  const preview = await read('preview.html');

  assert.match(preview, /function rewriteDemoInstance\(html, suffix\)/);
  assert.match(preview, /const template = document\.createElement\('template'\)/);
  assert.match(preview, /const ids = new Map\(\)/);
  assert.match(preview, /template\.content\.querySelectorAll\('\[id\]'\)/);
  assert.match(preview, /const next = `\$\{el\.id\}--\$\{suffix\}`/);
  assert.match(preview, /ids\.set\(el\.id, next\)/);
  assert.match(preview, /el\.id = next/);
  assert.match(preview, /querySelectorAll\('\[for\], \[aria-labelledby\], \[aria-describedby\]'\)/);
  assert.match(preview, /for \(const attr of \['for', 'aria-labelledby', 'aria-describedby'\]\)/);
  assert.match(preview, /\.split\(\/\\s\+\/\)\.map\(\(id\) => ids\.get\(id\) \|\| id\)\.join\(' '\)/);
  assert.match(preview, /querySelectorAll\('input\[type="radio"\]\[name\]'\)/);
  assert.match(preview, /el\.name \+= `--\$\{suffix\}`/);
  assert.match(preview, /return template\.innerHTML/);
  assert.match(preview, /holder\.innerHTML = rewriteDemoInstance\(html, `\$\{c\.slug\}-\$\{theme\}`\)/);
});

test('component demos do not ship document-global fixed IDs', async () => {
  for (const slug of await readdir(COMPONENTS_DIRECTORY)) {
    const html = await read(`${COMPONENTS_DIRECTORY}/${slug}/demo.html`);
    assert.doesNotMatch(
      html,
      /<[^>]*\sid\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+)/i,
      `${slug} has a fixed id`,
    );
  }
});

test('animated component styles use a meaningful reduced-motion fallback', async () => {
  for (const slug of await readdir(COMPONENTS_DIRECTORY)) {
    const css = await read(`${COMPONENTS_DIRECTORY}/${slug}/style.css`);
    if (!/\b(?:animation|transition)(?:-[\w-]+)?\s*:|@(?:-[\w-]+-)?keyframes\b/i.test(css)) continue;

    const reduced = atRuleBlock(css, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i);
    assert.ok(reduced, `${slug} animates without a reduced-motion media block`);
    assert.match(
      reduced,
      /\b(?:animation|transition)(?:-[\w-]+)?\s*:\s*none\b|\b(?:animation|transition)-duration\s*:\s*(?:0|1)ms\b|\btransform\s*:\s*none\b|\bscroll-behavior\s*:\s*auto\b/i,
      `${slug} reduced-motion block does not neutralize its motion`,
    );
  }
});

test('custom checkable controls preserve state within forced-colors blocks', async () => {
  for (const slug of await readdir(COMPONENTS_DIRECTORY)) {
    const [html, css] = await Promise.all([
      read(`${COMPONENTS_DIRECTORY}/${slug}/demo.html`),
      read(`${COMPONENTS_DIRECTORY}/${slug}/style.css`),
    ]);
    if (!hasCheckableInput(html) || !hasDecorativeCustomState(html)) continue;

    const forcedColors = atRuleBlock(css, /@media\s*\(\s*forced-colors\s*:\s*active\s*\)/i);
    assert.ok(forcedColors, `${slug} has custom checkable state without a forced-colors block`);
    assert.match(
      forcedColors,
      /\bposition\s*:\s*static\b|:checked\b|\[aria-checked(?:\s*=|\])/i,
      `${slug} forced-colors block does not expose a native or selected state`,
    );
  }
});

test('every registered component ships its files, and every folder is registered', async () => {
  const registry = await read('assets/js/registry.js');
  const entries = [...registry.matchAll(/slug: '([^']+)',[\s\S]*?needsJs: (true|false),/g)]
    .map(([, slug, needsJs]) => ({ slug, needsJs: needsJs === 'true' }));
  const folders = (await readdir(COMPONENTS_DIRECTORY)).sort();

  assert.deepEqual(entries.map((e) => e.slug).sort(), folders, 'registry and components/ disagree');

  for (const { slug, needsJs } of entries) {
    const files = await readdir(`${COMPONENTS_DIRECTORY}/${slug}`);
    assert.ok(files.includes('demo.html'), `${slug} is missing demo.html`);
    assert.ok(files.includes('style.css'), `${slug} is missing style.css`);
    assert.equal(files.includes('script.js'), needsJs, `${slug} needsJs does not match script.js`);
  }
});

test('every stylesheet scopes its custom properties to one xm- root class', async () => {
  for (const slug of await readdir(COMPONENTS_DIRECTORY)) {
    const css = await read(`${COMPONENTS_DIRECTORY}/${slug}/style.css`);
    assert.doesNotMatch(css, /:root\b/, `${slug} declares on :root`);
    assert.doesNotMatch(css, /--hw-/, `${slug} still uses the hw- prefix`);
    assert.match(css, /\n\.xm-[\w-]+ \{\n\s+--xm-[\w-]+\s*:/, `${slug} needs a root block that declares --xm-* properties`);
  }
});

test('component scripts are guarded, self-initialising IIFEs', async () => {
  for (const slug of await readdir(COMPONENTS_DIRECTORY)) {
    const js = await read(`${COMPONENTS_DIRECTORY}/${slug}/script.js`).catch(() => null);
    if (js === null) continue;
    assert.match(js, /\(function \(\) \{[\s\S]*\}\)\(\);\s*$/, `${slug} script must be an IIFE`);
    assert.match(js, /dataset\.xm\w*Init/, `${slug} script must guard against running twice`);
  }
});

test('repeatable component demos use local accessible relationships instead of fixed IDs', async () => {
  const [modal, toast, toastCss, password, tooltip, stepper] = await Promise.all([
    read('components/snow-globe-modal/demo.html'),
    read('components/gift-toast/demo.html'),
    read('components/gift-toast/style.css'),
    read('components/gingerbread-password/demo.html'),
    read('components/mistletoe-tooltip/demo.html'),
    read('components/cookie-stepper/demo.html'),
  ]);

  assert.match(modal, /<dialog\b[^>]*\baria-label\s*=\s*["'][^"']+["']/i, 'the dialog needs a name without aria-labelledby');
  assert.doesNotMatch(modal, /\baria-labelledby\s*=/i);
  assert.match(toast, /<label\b[^>]*class\s*=\s*["'][^"']*xm-gift-toast[^"']*["'][^>]*>[\s\S]*<input\b[^>]*class\s*=\s*["'][^"']*xm-gift-toast__switch[^"']*["'][^>]*type\s*=\s*["']checkbox["']/i, 'the toast trigger must wrap its checkbox');
  assert.match(toast, /<span\b[^>]*class\s*=\s*["'][^"']*xm-gift-toast__close[^"']*["'][^>]*\baria-hidden\s*=\s*["']true["']/i, 'the close glyph must remain part of the wrapped checkbox label');
  assert.match(toastCss, /\.xm-gift-toast__switch:checked ~ \.xm-gift-toast__toast/);
  assert.match(toastCss, /\.xm-gift-toast__switch:focus-visible \+ \.xm-gift-toast__summon/);
  assert.doesNotMatch(toastCss, /:has\(/);
  assert.match(password, /<input\b[^>]*class\s*=\s*["'][^"']*xm-gingerbread-pass__input[^"']*["'][^>]*\baria-label\s*=/i);
  assert.match(tooltip, /<button\b[^>]*class\s*=\s*["'][^"']*xm-mistletoe-tip__trigger[^"']*["'][^>]*\baria-label\s*=/i);
  assert.match(stepper, /<input\b[^>]*class\s*=\s*["'][^"']*xm-cookie-step__input[^"']*["'][^>]*\baria-label\s*=/i);
});

test('ornament tabs assign an isolated native radio group to each instance', async () => {
  const [html, css, js, registry] = await Promise.all([
    read('components/ornament-tabs/demo.html'),
    read('components/ornament-tabs/style.css'),
    read('components/ornament-tabs/script.js').catch(() => ''),
    read('assets/js/registry.js'),
  ]);

  assert.doesNotMatch(html, /<form\b/i, 'components must remain valid inside a host form');
  assert.match(html, /<fieldset\b[^>]*class\s*=\s*["'][^"']*xm-ornament-tabs__row/i);
  assert.match(html, /<legend\b[^>]*>\s*Choose an ornament\s*<\/legend>/i);
  assert.match(html, /change the radio name when\s+scripts are deliberately omitted across multiple instances/i);
  assert.equal((html.match(/<input\b[^>]*type\s*=\s*["']radio["'][^>]*name\s*=\s*["']xm-ornament-tabs-group["']/gi) || []).length, 3, 'one no-script copy needs a native radio group');
  assert.match(js, /document\.querySelectorAll\('\.xm-ornament-tabs'\)\.forEach\(function \(root, index\)/);
  assert.match(js, /if \(root\.dataset\.xmOrnamentTabsInit\) return;/);
  assert.match(js, /var groupName = 'xm-ornament-tabs-' \+ \(index \+ 1\);/);
  assert.match(js, /input\.name = groupName;/);
  assert.match(registry, /slug:\s*'ornament-tabs',[\s\S]*?needsJs:\s*true,/);
  assert.match(css, /\.xm-ornament-tabs__panel:first-child\s*\{\s*display:\s*block;/);

  const hasSupport = atRuleBlock(css, /@supports\s+selector\(\s*:has\(\*\)\s*\)/i);
  assert.ok(hasSupport, 'enhanced tab switching must be guarded by :has support');
  assert.match(hasSupport, /\.xm-ornament-tabs:has\(\.xm-ornament-tabs__input:checked\) \.xm-ornament-tabs__panel \{\s*display: none;/);
  for (const n of [1, 2, 3]) {
    assert.match(hasSupport, new RegExp(`\\.xm-ornament-tabs__tab:nth-of-type\\(${n}\\)`));
  }
  const cssBeforeHasSupport = css.slice(0, css.indexOf('@supports selector(:has(*))'))
    .replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(cssBeforeHasSupport, /:has\(/);
});

test('text fields expose a 3px keyboard focus indicator', async () => {
  for (const slug of ['frost-input', 'tinsel-input', 'star-search', 'wish-list-textarea', 'frosted-window-textarea']) {
    const css = await read(`${COMPONENTS_DIRECTORY}/${slug}/style.css`);
    assert.match(css, /__input:focus-visible\s*\{[\s\S]*?outline:\s*3px solid/i, `${slug} needs a visible keyboard focus indicator`);
  }
});

test('progress bars have programmatic names', async () => {
  const [cane, chimney] = await Promise.all([
    read('components/candy-cane-progress/demo.html'),
    read('components/chimney-progress/demo.html'),
  ]);

  assert.match(cane, /<progress\b[^>]*\bclass="xm-cane-progress__bar"[^>]*\baria-label="Wrapping progress"/i);
  assert.match(chimney, /<progress\b[^>]*\bclass="xm-chimney__bar"[^>]*\baria-label="Delivery progress"/i);
});

test('breadcrumb links meet the 24px minimum target size', async () => {
  const css = await read('components/reindeer-breadcrumb/style.css');

  assert.match(css, /\.xm-tracks__crumb a\s*\{[\s\S]*?display:\s*inline-grid;[\s\S]*?min-width:\s*24px;[\s\S]*?min-height:\s*24px;/i);
});

test('snowflake spinner is still when reduced motion is requested', async () => {
  const css = await read('components/snowflake-spinner/style.css');
  const reduced = atRuleBlock(css, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i);

  assert.ok(reduced, 'snowflake spinner needs a reduced-motion block');
  assert.match(reduced, /\.xm-snowflake__flake\s*\{[\s\S]*?animation:\s*none;/i);
});
