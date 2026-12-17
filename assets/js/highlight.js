/* Tiny zero-dependency syntax highlighter for html / css / js.
   Scans left to right with sticky regexes, so a token is never re-tokenised
   after it has been wrapped — no nested-span corruption. */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };
const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ESC[c]);

const JS_KEYWORDS =
  /\b(?:const|let|var|function|return|if|else|for|of|in|while|do|switch|case|break|continue|new|class|extends|this|typeof|instanceof|delete|void|try|catch|finally|throw|async|await|yield|import|export|from|default|null|undefined|true|false)\b/y;

/* Each rule: [cssClass, stickyRegex, optionalGuard(state)] */
const RULES = {
  html: [
    ['t-comment', /<!--[\s\S]*?-->/y],
    ['t-tag',     /<!DOCTYPE[^>]*>/iy],
    ['t-string',  /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/y],
    ['t-tag',     /<\/?[a-zA-Z][\w:-]*/y],
    ['t-attr',    /[a-zA-Z_:@][\w:.-]*(?=\s*=)/y],
    ['t-punct',   /\/?>|=/y],
  ],

  css: [
    ['t-comment', /\/\*[\s\S]*?\*\//y],
    ['t-string',  /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/y],
    ['t-atrule',  /@[\w-]+/y],
    ['t-prop',    /(?:--)?[a-zA-Z-]+(?=\s*:)/y, (s) => s.depth > 0],
    ['t-number',  /#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:[a-z%]{1,4})?\b/y],
    ['t-func',    /[a-zA-Z-]+(?=\()/y],
    ['t-sel',     /[.#]?[\w-]+(?::{1,2}[\w-]+(?:\([^)]*\))?)*/y, (s) => s.depth === 0],
    ['t-punct',   /[{}();:,>+~*]/y],
  ],

  js: [
    ['t-comment', /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
    ['t-string',  /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/y],
    ['t-keyword', JS_KEYWORDS],
    ['t-number',  /\b\d*\.?\d+\b/y],
    ['t-func',    /[A-Za-z_$][\w$]*(?=\()/y],
    ['t-punct',   /[{}()[\];,.=+\-*/<>!?&|:]/y],
  ],
};

/**
 * @param {string} source raw code
 * @param {'html'|'css'|'js'} lang
 * @returns {string} HTML string with <span class="t-*"> tokens
 */
export function highlight(source, lang) {
  const rules = RULES[lang];
  if (!rules) return escapeHtml(source);

  const state = { depth: 0 };
  let out = '';
  let plain = '';
  let i = 0;

  const flush = () => {
    if (plain) { out += escapeHtml(plain); plain = ''; }
  };

  while (i < source.length) {
    let matched = false;

    for (const [cls, re, guard] of rules) {
      if (guard && !guard(state)) continue;
      re.lastIndex = i;
      const m = re.exec(source);
      if (!m || m.index !== i || m[0] === '') continue;

      flush();
      out += `<span class="${cls}">${escapeHtml(m[0])}</span>`;
      i += m[0].length;
      matched = true;
      break;
    }

    if (!matched) {
      const ch = source[i];
      if (lang === 'css') {
        if (ch === '{') state.depth++;
        else if (ch === '}') state.depth = Math.max(0, state.depth - 1);
      }
      plain += ch;
      i++;
    } else if (lang === 'css') {
      // Braces can also arrive inside a matched punctuation token.
      const tok = source.slice(i - 1, i);
      if (tok === '{') state.depth++;
      else if (tok === '}') state.depth = Math.max(0, state.depth - 1);
    }
  }

  flush();
  return out;
}
