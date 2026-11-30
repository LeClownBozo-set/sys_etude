import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import css from 'highlight.js/lib/languages/css';
import go from 'highlight.js/lib/languages/go';
import haskell from 'highlight.js/lib/languages/haskell';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import ocaml from 'highlight.js/lib/languages/ocaml';
import php from 'highlight.js/lib/languages/php';
import plaintext from 'highlight.js/lib/languages/plaintext';
import python from 'highlight.js/lib/languages/python';
import rust from 'highlight.js/lib/languages/rust';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import katex from 'katex';
import { Marked, type Tokens } from 'marked';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('shell', bash);
hljs.registerLanguage('c', c);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('c++', cpp);
hljs.registerLanguage('css', css);
hljs.registerLanguage('go', go);
hljs.registerLanguage('haskell', haskell);
hljs.registerLanguage('java', java);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('json', json);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('md', markdown);
hljs.registerLanguage('ocaml', ocaml);
hljs.registerLanguage('php', php);
hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('text', plaintext);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('rs', rust);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('yml', yaml);

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const PSEUDO_KEYWORDS = new Set([
  'pour',
  'jusqu',
  'faire',
  'fin',
  'si',
  'alors',
  'sinon',
  'tant',
  'que',
  'répéter',
  'repeter',
  'retourner',
  'fonction',
  'procédure',
  'procedure',
  'algorithme',
  'debut',
  'début',
  'var',
  'variables',
  'ou',
  'et',
  'non',
  'dans',
  'de',
  'à',
]);

const PSEUDO_LITERALS = new Set(['vrai', 'faux', 'nil', 'null', 'vide']);

function highlightFrenchPseudocode(code: string): string {
  // Tokenize comments, arrows, words (including accented French chars), numbers, and punctuation
  const lines = code.split('\n');
  return lines
    .map((line) => {
      const commentIdx = line.indexOf('//');
      const body = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
      const comment = commentIdx >= 0 ? line.slice(commentIdx) : '';

      const highlightedBody = body.replace(
        /(<-|<>|<=|>=|->|[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_'°]*|\b\d+(?:\.\d+)?\b|[&<>"])/g,
        (token) => {
          if (token === '<-' || token === '->' || token === '<>' || token === '<=' || token === '>=') {
            return `<span class="hljs-operator">${escapeHtml(token)}</span>`;
          }
          if (token === '&' || token === '<' || token === '>' || token === '"') {
            return escapeHtml(token);
          }
          if (/^\d/.test(token)) {
            return `<span class="hljs-number">${token}</span>`;
          }
          const lower = token.toLowerCase();
          if (lower === "jusqu'à" || lower === "jusqu'a" || PSEUDO_KEYWORDS.has(lower)) {
            return `<span class="hljs-keyword">${escapeHtml(token)}</span>`;
          }
          if (PSEUDO_LITERALS.has(lower)) {
            return `<span class="hljs-literal">${escapeHtml(token)}</span>`;
          }
          return escapeHtml(token);
        },
      );

      const highlightedComment = comment
        ? `<span class="hljs-comment">${escapeHtml(comment)}</span>`
        : '';

      return highlightedBody + highlightedComment;
    })
    .join('\n');
}

function looksLikeFrenchPseudocode(code: string): boolean {
  return /\b(pour|faire|fin\s+pour|si|alors|tant\s+que)\b/i.test(code) || code.includes('<-');
}

function renderCodeBlock(code: string, rawLang?: string): string {
  const lang = (rawLang ?? '').trim().toLowerCase();
  let highlighted: string;
  let displayLang = lang || 'code';

  if (
    (lang === 'text' || lang === 'algo' || lang === 'pseudo' || lang === 'pseudocode' || !lang) &&
    looksLikeFrenchPseudocode(code)
  ) {
    highlighted = highlightFrenchPseudocode(code);
    displayLang = lang === 'text' || !lang ? 'algorithme' : lang;
  } else if (lang && hljs.getLanguage(lang)) {
    highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
  } else if (lang === 'text' || lang === 'plaintext' || lang === 'txt') {
    highlighted = escapeHtml(code);
    displayLang = 'texte';
  } else {
    const auto = hljs.highlightAuto(code);
    highlighted = auto.value;
    if (!lang && auto.language) {
      displayLang = auto.language;
    }
  }

  return `<div class="code-block-wrapper"><div class="code-block-header"><span class="code-block-lang">${escapeHtml(displayLang)}</span></div><pre class="code-block-pre"><code class="hljs">${highlighted}</code></pre></div>`;
}

const markedInstance = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    code(token: Tokens.Code) {
      return renderCodeBlock(token.text, token.lang);
    },
  },
});

interface PlaceholderStore {
  code: string[];
  math: string[];
}

function extractMathAndCode(source: string): { processed: string; store: PlaceholderStore } {
  const store: PlaceholderStore = { code: [], math: [] };

  // 1. Protect fenced code blocks ```...```
  let text = source.replace(/```[\s\S]*?```/g, (match) => {
    const idx = store.code.length;
    store.code.push(match);
    return `CODEFENCEPH${idx}END`;
  });

  // 2. Protect inline code spans `...` (handles single or multi-backtick spans)
  text = text.replace(/(`+)(?!`)([\s\S]*?[^`])\1(?!`)/g, (match) => {
    const idx = store.code.length;
    store.code.push(match);
    return `CODEINLINEPH${idx}END`;
  });

  // 3. Extract display math $$...$$ (supports single newline before $$)
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_match, expr: string) => {
    const idx = store.math.length;
    const html = katex.renderToString(expr.trim(), {
      displayMode: true,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    store.math.push(`<div class="katex-block-wrapper">${html}</div>`);
    return `\n\nMATHBLOCKPH${idx}END\n\n`;
  });

  // 4. Extract \[...\] display math
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_match, expr: string) => {
    const idx = store.math.length;
    const html = katex.renderToString(expr.trim(), {
      displayMode: true,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    store.math.push(`<div class="katex-block-wrapper">${html}</div>`);
    return `\n\nMATHBLOCKPH${idx}END\n\n`;
  });

  // 5. Extract \(...\) inline math
  text = text.replace(/\\\((.+?)\\\)/g, (_match, expr: string) => {
    const idx = store.math.length;
    const html = katex.renderToString(expr.trim(), {
      displayMode: false,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    store.math.push(html);
    return `MATHINLINEPH${idx}END`;
  });

  // 6. Extract inline math $...$ with careful scanner (handles escaped \$, avoids currency false positives)
  let out = '';
  let i = 0;
  const len = text.length;

  while (i < len) {
    if (text[i] === '\\' && text[i + 1] === '$') {
      out += '\\$';
      i += 2;
      continue;
    }

    if (text[i] === '$' && text[i + 1] !== '$') {
      const nextChar = text[i + 1];
      if (nextChar !== undefined && nextChar !== ' ' && nextChar !== '\t' && nextChar !== '\n') {
        // Scan forward for closing unescaped $ within the same paragraph
        let j = i + 1;
        let foundClose = -1;
        while (j < len) {
          if (text[j] === '\\' && j + 1 < len) {
            j += 2;
            continue;
          }
          if (text[j] === '\n' && text[j + 1] === '\n') {
            break;
          }
          if (text[j] === '$') {
            const prevChar = text[j - 1];
            if (prevChar !== ' ' && prevChar !== '\t' && prevChar !== '\n') {
              foundClose = j;
              break;
            }
          }
          j++;
        }

        if (foundClose > i + 1) {
          const expr = text.slice(i + 1, foundClose);
          const idx = store.math.length;
          const html = katex.renderToString(expr, {
            displayMode: false,
            throwOnError: false,
            strict: false,
            trust: false,
          });
          store.math.push(html);
          out += `MATHINLINEPH${idx}END`;
          i = foundClose + 1;
          continue;
        }
      }
    }

    out += text[i];
    i++;
  }

  // 7. Restore code spans and fenced code blocks before Markdown parsing
  out = out.replace(/CODEINLINEPH(\d+)END/g, (_m, n) => store.code[Number(n)] ?? '');
  out = out.replace(/CODEFENCEPH(\d+)END/g, (_m, n) => store.code[Number(n)] ?? '');

  return { processed: out, store };
}

const renderCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 600;

export function renderRichMarkdown(content: string, inline = false): string {
  if (!content) return '';
  const cacheKey = `${inline ? 'i:' : 'b:'}${content}`;
  const cached = renderCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const { processed, store } = extractMathAndCode(content);

  const rawHtml = inline
    ? (markedInstance.parseInline(processed) as string)
    : (markedInstance.parse(processed) as string);

  // Sanitize Markdown HTML first, then restore trusted KaTeX-rendered HTML
  const sanitized = DOMPurify.sanitize(rawHtml, {
    ADD_TAGS: ['div', 'span', 'pre', 'code'],
    ADD_ATTR: ['class'],
  });

  const finalHtml = sanitized
    .replace(/<p>\s*MATHBLOCKPH(\d+)END\s*<\/p>/g, (_m, n) => store.math[Number(n)] ?? '')
    .replace(/MATHBLOCKPH(\d+)END/g, (_m, n) => store.math[Number(n)] ?? '')
    .replace(/MATHINLINEPH(\d+)END/g, (_m, n) => store.math[Number(n)] ?? '');

  if (renderCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = renderCache.keys().next().value;
    if (firstKey !== undefined) {
      renderCache.delete(firstKey);
    }
  }
  renderCache.set(cacheKey, finalHtml);

  return finalHtml;
}
