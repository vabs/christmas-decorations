/* Reads a component's own custom properties straight out of its stylesheet,
   so the gallery's colour editor needs no per-component configuration: a new
   control gets swatches the moment it declares --xm-* on its root class. */

/* The root block is the one whose selector is exactly the root class. The
   box-sizing rule that precedes it lists descendants too, so it is skipped. */
const BLOCK = /([^{}]+)\{([^{}]*)\}/g;
const ROOT_SELECTOR = /^\.xm-[\w-]+$/;
const COLOUR = /^(#[0-9a-f]{3,8}|rgba?\(|hsla?\(|color-mix\()/i;

/**
 * @returns {{selector: string, start: number, end: number, vars: Array<{name,value,editable}>}|null}
 */
export function readRootVars(css) {
  BLOCK.lastIndex = 0;
  let match;

  while ((match = BLOCK.exec(css))) {
    const selector = match[1].trim();
    const body = match[2];
    if (!ROOT_SELECTOR.test(selector) || !body.includes('--xm-')) continue;

    const vars = [];
    for (const decl of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      const value = decl[2].trim();
      vars.push({ name: decl[1], value, editable: COLOUR.test(value) });
    }

    return { selector, start: match.index, end: match.index + match[0].length, vars };
  }

  return null;
}

/**
 * Rewrites the root block so the copied snippet carries the edited values
 * rather than the shipped defaults. Untouched properties keep their comments
 * and spacing.
 */
export function bakeVars(css, edits) {
  const root = readRootVars(css);
  if (!root || !edits || !Object.keys(edits).length) return css;

  const block = css.slice(root.start, root.end);

  const rewritten = block.replace(/(--[\w-]+)(\s*:\s*)([^;]+);/g, (whole, name, gap, value) => {
    if (!(name in edits)) return whole;
    // Keep the original column alignment: pad to the width of the old value.
    const pad = ' '.repeat(Math.max(0, value.trimEnd().length - edits[name].length));
    return `${name}${gap}${edits[name]}${pad};`;
  });

  return css.slice(0, root.start) + rewritten + css.slice(root.end);
}

/* Modern features worth warning about, detected in the snippet itself rather
   than recorded by hand — a note nobody has to remember to update. */
const FEATURES = [
  { label: 'container queries', test: /@container\b/, why: 'Adjusts the layout to the space available to the control.' },
  { label: ':has()',        test: /:has\(/,                     why: 'Parent selector. Chrome 105, Safari 15.4, Firefox 121.' },
  { label: 'color-mix()',   test: /color-mix\(/,                why: 'Colour blending. Chrome 111, Safari 16.2, Firefox 113.' },
  { label: ':user-invalid', test: /:user-invalid/,              why: 'Validity after interaction. Chrome 119, Safari 16.5, Firefox 88.' },
  { label: '<dialog>',      test: /<dialog|::backdrop/,         why: 'Native modal. Chrome 37, Safari 15.4, Firefox 98.' },
  { label: 'vertical range', test: /writing-mode:\s*vertical/,  why: 'Upright range input. Chrome 121, Safari 17.4, Firefox 129.' },
  { label: 'accent-color',  test: /accent-color/,               why: 'Recolours native controls. Chrome 93, Safari 15.4, Firefox 92.' },
  { label: 'forced colours', test: /forced-colors/,             why: 'Has a Windows High Contrast fallback.' },
];

/** @returns {Array<{label: string, why: string}>} */
export function detectFeatures(css, html) {
  const source = css + '\n' + (html || '');
  return FEATURES
    .filter((f) => f.test.test(source))
    .map(({ label, why }) => ({ label, why }));
}

/** Turn any CSS colour into the #rrggbb an <input type="color"> demands. */
export function toHex(value, probe) {
  probe.style.color = '';
  probe.style.color = value;
  const computed = getComputedStyle(probe).color;
  const parts = computed.match(/[\d.]+/g);
  if (!parts) return '#000000';
  return '#' + parts.slice(0, 3)
    .map((n) => Math.round(Number(n)).toString(16).padStart(2, '0'))
    .join('');
}
