'use strict';

// Pure local text cleaning engine (zero dependencies, browser + Node compatible).
const TRACKING_PARAMS = new Set([
  'fbclid', 'gclid', 'gclsrc', 'dclid', 'msclkid', 'twclid', 'ttclid', 'yclid',
  'igshid', 'igsh', 'mc_cid', 'mc_eid', 'li_fat_id', 'wickedid', '_hsenc', '_hsmi',
  'mkt_tok', 'oly_enc_id', 'oly_anon_id', 'spm', 'scm', 'ref_src', 'ref_url',
  'vero_conv', 'vero_id', 'rb_clickid', 's_kwcid', 'zanpid', 'openstat', '_ga', '_gl'
]);

const DEFAULT_RULES = Object.freeze({
  invisibleChars: true,
  trimLines: true,
  collapseSpaces: true,
  collapseBlankLines: true,
  dropAllBlankLines: false,
  fixPdfBreaks: true,
  stripChatMeta: false,
  stripBullets: false,
  cleanUrls: true,
  dedupeLines: false,
  widthMode: 'halfAlnum', // 'none' | 'halfAlnum' | 'halfAll' | 'fullPunct'
  sortMode: 'none'        // 'none' | 'asc' | 'desc' | 'length'
});

const PRESETS = Object.freeze({
  pdf: Object.freeze({
    invisibleChars: true,
    trimLines: true,
    collapseSpaces: true,
    collapseBlankLines: true,
    dropAllBlankLines: false,
    fixPdfBreaks: true,
    stripChatMeta: false,
    stripBullets: false,
    cleanUrls: true,
    dedupeLines: false,
    widthMode: 'halfAlnum',
    sortMode: 'none'
  }),
  line: Object.freeze({
    invisibleChars: true,
    trimLines: true,
    collapseSpaces: true,
    collapseBlankLines: true,
    dropAllBlankLines: false,
    fixPdfBreaks: false,
    stripChatMeta: true,
    stripBullets: false,
    cleanUrls: true,
    dedupeLines: false,
    widthMode: 'none',
    sortMode: 'none'
  }),
  list: Object.freeze({
    invisibleChars: true,
    trimLines: true,
    collapseSpaces: true,
    collapseBlankLines: false,
    dropAllBlankLines: true,
    fixPdfBreaks: false,
    stripChatMeta: false,
    stripBullets: true,
    cleanUrls: false,
    dedupeLines: true,
    widthMode: 'halfAlnum',
    sortMode: 'asc'
  }),
  url: Object.freeze({
    invisibleChars: true,
    trimLines: true,
    collapseSpaces: false,
    collapseBlankLines: false,
    dropAllBlankLines: false,
    fixPdfBreaks: false,
    stripChatMeta: false,
    stripBullets: false,
    cleanUrls: true,
    dedupeLines: false,
    widthMode: 'none',
    sortMode: 'none'
  })
});

const BOOL_RULE_KEYS = [
  'invisibleChars', 'trimLines', 'collapseSpaces', 'collapseBlankLines',
  'dropAllBlankLines', 'fixPdfBreaks', 'stripChatMeta', 'stripBullets',
  'cleanUrls', 'dedupeLines'
];
const WIDTH_MODES = new Set(['none', 'halfAlnum', 'halfAll', 'fullPunct']);
const SORT_MODES = new Set(['none', 'asc', 'desc', 'length']);

const SAMPLES = {
  'zh-TW': {
    pdf:
      '本季產品\u200B評估報告（２０２６\u3000Ｑ４）\n' +
      '所有核心功能皆已完成本機\n測試，整體運作穩定且零\n錯誤。\n\n' +
      'We are preparing a light-\nweight static release for\n' +
      'everyday users who need clean\ntext without uploading data.\n\n' +
      '• 詳情請見：https://example.org/report?utm_source=pdf&utm_medium=link&fbclid=IwAR123\n' +
      '• 本工具 100% 於瀏覽器端執行。',
    line:
      '2026/12/25（五）\n' +
      '上午09:12 王小明 嗨，大家下週二   早上十點\n開會喔！\n' +
      '已讀\n' +
      '[09:15] 陳美玲：收到，我先整理簡報資料  謝謝\n' +
      '下午02:40 林志豪 會議連結在這裡 https://example.org/meet?id=42&utm_source=line&igsh=abc123\n\n\n\n' +
      '已讀',
    list:
      '-   王小明\n' +
      '• 陳美玲\n' +
      '1. 李大華\n' +
      '2.  王小明\n\n' +
      '* 張雅婷\n' +
      '· 黃俊傑\n' +
      'ＡＢＣ團隊\n' +
      'ABC團隊',
    url:
      '活動頁面：https://example.org/event?utm_source=newsletter&utm_campaign=winter&fbclid=IwAR999&id=2026#schedule\n' +
      '商品介紹（參考）：https://shop.example.org/item/88?gclid=EAIaIQob&color=sage&mc_cid=spring\n' +
      '影片教學：https://youtu.be/dQw4w9WgXcQ?si=shareToken123&t=45\n' +
      '貼文連結：https://www.instagram.com/p/C12345/?igsh=MzRlODBiNWFlZA=='
  },
  en: {
    pdf:
      'Quarterly Usability Summary\u200B (２０２６\u3000Q4)\n' +
      'All core workflows passed lo-\ncal verification with zero\n' +
      'network requests and fast\nstartup.\n\n' +
      '• Details: https://example.org/report?utm_source=pdf&utm_medium=doc&fbclid=IwAR123\n' +
      '• Your pasted text stays strictly in browser memory.',
    line:
      '2026/12/25 (Fri)\n' +
      '[09:12] Alex: Hey team,   Tuesday 10am sync is confirmed.\n' +
      'Read\n' +
      '09:15 Maya: Got it, updating the slides now   thanks!\n' +
      '14:40 Sam: Meeting link https://example.org/meet?id=42&utm_source=chat&igsh=abc123\n\n\n\n' +
      'Read',
    list:
      '-   Banana\n' +
      '• Apple\n' +
      '1. Cherry\n' +
      '2.  Banana\n\n' +
      '* Ａｌｐｈａ\n' +
      '· Alpha\n' +
      '- Date',
    url:
      'Event page: https://example.org/event?utm_source=newsletter&utm_campaign=winter&fbclid=IwAR999&id=2026#schedule\n' +
      'Product (ref): https://shop.example.org/item/88?gclid=EAIaIQob&color=sage&mc_cid=spring\n' +
      'Video guide: https://youtu.be/dQw4w9WgXcQ?si=shareToken123&t=45\n' +
      'Social post: https://www.instagram.com/p/C12345/?igsh=MzRlODBiNWFlZA=='
  }
};

function sanitizeRules(input) {
  const out = { ...DEFAULT_RULES };
  if (!input || typeof input !== 'object') return out;
  for (const key of BOOL_RULE_KEYS) {
    if (typeof input[key] === 'boolean') out[key] = input[key];
  }
  if (WIDTH_MODES.has(input.widthMode)) out.widthMode = input.widthMode;
  if (SORT_MODES.has(input.sortMode)) out.sortMode = input.sortMode;
  return out;
}

function detectPreset(rules) {
  const r = sanitizeRules(rules);
  for (const [id, preset] of Object.entries(PRESETS)) {
    const sameBool = BOOL_RULE_KEYS.every(k => r[k] === preset[k]);
    if (sameBool && r.widthMode === preset.widthMode && r.sortMode === preset.sortMode) return id;
  }
  return 'custom';
}

const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
const LIST_OR_STRUCT_RE = /^(?:[-*+•·▸▹▪▫–—]\s+|\d+[.)、]\s+|[（(]?[一二三四五六七八九十百千\d]+[）)、.)]\s+|#{1,6}\s+|>\s*|```|\|)/;
const TERMINAL_END_RE = /[。！？；：.!?;:][」』”’)"'）\]】]*$/;

function cleanInvisibleChars(text) {
  let removed = 0;
  // Strip BOM, zero-width space/joiner (ZWSP, WJ), soft hyphen, and ASCII control chars (keep \t and \n).
  const stripped = text.replace(/[\uFEFF\u200B\u2060\u00AD\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, () => {
    removed++;
    return '';
  });
  // Convert non-breaking and exotic spaces to plain ASCII space (keep \u3000 for width conversion).
  const spaced = stripped.replace(/[\u00A0\u2002-\u200A\u202F\u205F]/g, ' ');
  return { text: spaced, removed };
}

function normalizeScriptWidth(text, mode) {
  if (mode === 'none') return text;
  if (mode === 'halfAlnum') {
    return text
      .replace(/[\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ');
  }
  if (mode === 'halfAll') {
    return text
      .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ')
      .replace(/。/g, '.')
      .replace(/，/g, ',')
      .replace(/、/g, ',')
      .replace(/；/g, ';')
      .replace(/：/g, ':')
      .replace(/！/g, '!')
      .replace(/？/g, '?')
      .replace(/（/g, '(')
      .replace(/）/g, ')');
  }
  if (mode === 'fullPunct') {
    const map = { ',': '，', '.': '。', '!': '！', '?': '？', ':': '：', ';': '；', '(': '（', ')': '）' };
    // Avoid touching URLs (ASCII URL body only; peel trailing prose punctuation right before CJK/space).
    return text.replace(/(https?:\/\/[\x21-\x7E]+?)(?=[,.!?:;)]*(?:[\s\u3000-\u9fff\uf900-\ufaff\uff00-\uffef]|$))|([,.!?:;()])/g, (whole, url, p, idx, src) => {
      if (url) return url;
      const prev = src[idx - 1] || '';
      const next = src[idx + 1] || '';
      if (p === '.' && /\d/.test(prev) && /\d/.test(next)) return p;
      if (p === ':' && /\d/.test(prev) && /\d/.test(next)) return p;
      if (p === ',' && /\d/.test(prev) && /\d/.test(next)) return p;
      if (CJK_RE.test(prev) || CJK_RE.test(next) || ((p === '(' || p === ')') && CJK_RE.test(src.slice(Math.max(0, idx - 6), idx + 7)))) {
        return map[p];
      }
      return p;
    });
  }
  return text;
}

function stripChatMetadata(text) {
  const lines = text.split('\n');
  const out = [];
  for (const raw of lines) {
    let line = raw;
    const trimmed = line.trim();
    // Drop standalone read markers and standalone date divider lines.
    if (/^(?:已讀(?:\s*\d+)?|Read(?:\s+\d+)?)$/i.test(trimmed)) continue;
    if (/^\d{4}[\/.\-]\d{1,2}[\/.\-]\d{1,2}(?:\s*[（(][^)）]{1,4}[)）]|\s+星期[一二三四五六日天]|\s+[A-Za-z]{3,9})?$/.test(trimmed)) continue;
    if (/^\d{4}年\d{1,2}月\d{1,2}日(?:\s*[（(][^)）]{1,4}[)）])?$/.test(trimmed)) continue;
    // Strip leading bracketed timestamps: "[09:15] Alex: " / "[上午09:15] 王小明："
    line = line.replace(/^\[\s*(?:(?:上午|下午|AM|PM)\s*)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?\s*\]\s*/i, '');
    // Strip leading full datetime prefix: "2026/12/25 14:32 Name: "
    line = line.replace(/^\d{4}[\/.\-]\d{1,2}[\/.\-]\d{1,2}\s+(?:(?:上午|下午)\s*)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?\s+/i, '');
    // Strip leading plain time prefix: "上午09:12 王小明 " or "09:15 Maya: "
    line = line.replace(/^(?:(?:上午|下午)\s*)?\d{1,2}:\d{2}(?::\d{2})?(?:\s*(?:AM|PM))?\s+/i, '');
    // Strip short sender label followed by colon when time prefix was present or bracketed.
    if (line !== raw) {
      line = line.replace(/^([^\s:：]{1,24})\s*[:：]\s*/, '');
      // LINE desktop copy format: "上午09:12 王小明 內文" (single space after short CJK/Latin name)
      if (/^[\u4e00-\u9fffA-Za-z0-9_.\-]{1,12}\s+\S/.test(line) && !/^https?:\/\//.test(line)) {
        const afterName = line.replace(/^([\u4e00-\u9fff]{2,5}|[A-Za-z][A-Za-z0-9_.\-]{0,14})\s+/, '');
        if (afterName !== line) line = afterName;
      }
    }
    out.push(line);
  }
  return out.join('\n');
}

function stripBulletPrefixes(text) {
  return text.split('\n').map(line =>
    line.replace(/^(\s*)(?:[-*+•·▸▹▪▫–—]\s+|\[\s*[xX ]\s*\]\s+|\d+[.)、]\s+|[（(]\d+[）)]\s*)/, '$1')
  ).join('\n');
}

function fixPdfLineBreaks(text) {
  const lines = text.split('\n');
  const out = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    if (inFence || trimmed === '') {
      out.push(trimmed === '' ? '' : line);
      continue;
    }
    if (out.length === 0 || out[out.length - 1] === '') {
      out.push(line);
      continue;
    }
    const prev = out[out.length - 1];
    const prevTrim = prev.trimEnd();
    if (
      LIST_OR_STRUCT_RE.test(trimmed) ||
      /^```/.test(prevTrim) ||
      TERMINAL_END_RE.test(prevTrim)
    ) {
      out.push(line);
      continue;
    }
    // Rejoin hyphenated Latin word broken across PDF lines: "light-\nweight" -> "lightweight"
    if (/[A-Za-z]-$/.test(prevTrim) && /^[a-z]/.test(trimmed)) {
      out[out.length - 1] = prevTrim.slice(0, -1) + trimmed;
      continue;
    }
    const lastChar = prevTrim[prevTrim.length - 1] || '';
    const firstChar = trimmed[0] || '';
    const needSpace = !(CJK_RE.test(lastChar) && CJK_RE.test(firstChar));
    out[out.length - 1] = prevTrim + (needSpace ? ' ' : '') + trimmed;
  }
  return out.join('\n');
}

function shouldStripParam(key, host) {
  const k = key.toLowerCase();
  if (k.startsWith('utm_')) return true;
  if (TRACKING_PARAMS.has(k)) return true;
  if ((host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host.endsWith('.spotify.com') || host === 'open.spotify.com') && k === 'si') {
    return true;
  }
  if ((host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') && k === 'feature') {
    return true;
  }
  if ((host === 'x.com' || host === 'twitter.com' || host === 'www.twitter.com' || host === 'mobile.twitter.com') && (k === 's' || k === 't')) {
    return true;
  }
  return false;
}

function stripTrackingUrls(text) {
  let strippedCount = 0;
  const cleaned = text.replace(/https?:\/\/[^\s<>"{}|\\^`]+/gi, rawUrl => {
    // Peel trailing prose punctuation outside the URL.
    let urlPart = rawUrl;
    let suffix = '';
    while (urlPart.length > 0 && /[.,;:!?)\]）】」』”’。，；：！？、]$/.test(urlPart)) {
      suffix = urlPart[urlPart.length - 1] + suffix;
      urlPart = urlPart.slice(0, -1);
    }
    let parsed;
    try {
      parsed = new URL(urlPart);
    } catch {
      return rawUrl;
    }
    const host = parsed.hostname.toLowerCase();
    const kept = [];
    let removedHere = 0;
    for (const [k, v] of parsed.searchParams.entries()) {
      if (shouldStripParam(k, host)) {
        removedHere++;
      } else {
        kept.push([k, v]);
      }
    }
    if (!removedHere) return rawUrl;
    strippedCount += removedHere;
    const base = parsed.origin + parsed.pathname;
    const query = kept.length
      ? '?' + kept.map(([k, v]) => encodeURIComponent(k) + (v === '' ? '' : '=' + encodeURIComponent(v))).join('&')
      : '';
    return base + query + parsed.hash + suffix;
  });
  return { text: cleaned, strippedCount };
}

function cleanText(input, rawRules) {
  const rules = sanitizeRules(rawRules);
  const original = String(input ?? '').replace(/\r\n?/g, '\n');
  let text = original;
  let invisibleRemoved = 0;
  let trackingRemoved = 0;
  let duplicatesRemoved = 0;

  if (rules.invisibleChars) {
    const res = cleanInvisibleChars(text);
    text = res.text;
    invisibleRemoved = res.removed;
  }
  if (rules.stripChatMeta) {
    text = stripChatMetadata(text);
  }
  if (rules.widthMode !== 'none') {
    text = normalizeScriptWidth(text, rules.widthMode);
  }
  if (rules.fixPdfBreaks) {
    text = fixPdfLineBreaks(text);
  }
  if (rules.stripBullets) {
    text = stripBulletPrefixes(text);
  }
  if (rules.collapseSpaces) {
    text = text.split('\n').map(line => line.replace(/[ \t]{2,}/g, ' ')).join('\n');
  }
  if (rules.trimLines) {
    text = text.split('\n').map(line => line.replace(/^[\t \u3000]+|[\t \u3000]+$/g, '')).join('\n');
  }
  if (rules.cleanUrls) {
    const res = stripTrackingUrls(text);
    text = res.text;
    trackingRemoved = res.strippedCount;
  }
  if (rules.dropAllBlankLines) {
    text = text.split('\n').filter(line => line.trim() !== '').join('\n');
  } else if (rules.collapseBlankLines) {
    text = text.replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
  }
  if (rules.dedupeLines) {
    const seen = new Set();
    const lines = [];
    for (const line of text.split('\n')) {
      if (line.trim() === '') {
        lines.push(line);
        continue;
      }
      const key = line.trim().toLocaleLowerCase();
      if (seen.has(key)) {
        duplicatesRemoved++;
        continue;
      }
      seen.add(key);
      lines.push(line);
    }
    text = lines.join('\n');
  }
  if (rules.sortMode !== 'none') {
    const lines = text.split('\n').filter(line => line.trim() !== '');
    if (rules.sortMode === 'asc') {
      lines.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    } else if (rules.sortMode === 'desc') {
      lines.sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }));
    } else if (rules.sortMode === 'length') {
      lines.sort((a, b) => a.length - b.length || a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
    }
    text = lines.join('\n');
  }

  const inChars = Array.from(original).length;
  const outChars = Array.from(text).length;
  const inLines = original === '' ? 0 : original.split('\n').length;
  const outLines = text === '' ? 0 : text.split('\n').length;

  return {
    output: text,
    stats: {
      inChars,
      outChars,
      charDelta: outChars - inChars,
      inLines,
      outLines,
      lineDelta: outLines - inLines,
      invisibleRemoved,
      trackingRemoved,
      duplicatesRemoved,
      changed: text !== original
    }
  };
}

// Lightweight line diff (LCS-bounded fallback for huge inputs to stay snappy).
function computeLineDiff(beforeText, afterText) {
  const a = beforeText === '' ? [] : String(beforeText).replace(/\r\n?/g, '\n').split('\n');
  const b = afterText === '' ? [] : String(afterText).replace(/\r\n?/g, '\n').split('\n');
  if (a.length === 0 && b.length === 0) return [];
  if (a.length * b.length > 40000) {
    const out = [];
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      if (i < a.length && i < b.length && a[i] === b[i]) {
        out.push({ type: 'same', text: a[i] });
      } else {
        if (i < a.length) out.push({ type: 'del', text: a[i] });
        if (i < b.length) out.push({ type: 'add', text: b[i] });
      }
    }
    return out;
  }
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', text: a[i] });
      i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: a[i] });
      i++;
    } else {
      out.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < n) out.push({ type: 'del', text: a[i++] });
  while (j < m) out.push({ type: 'add', text: b[j++] });
  return out;
}

if (typeof module !== 'undefined') {
  module.exports = {
    DEFAULT_RULES,
    PRESETS,
    BOOL_RULE_KEYS,
    SAMPLES,
    sanitizeRules,
    detectPreset,
    cleanText,
    computeLineDiff
  };
}
