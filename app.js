'use strict';

const el = id => document.getElementById(id);
const LANG_KEY = 'text-cleaner.language';
const STATE_KEY = 'text-cleaner.state';
const SCHEMA_VERSION = 1;

const RULE_CHECKBOX_MAP = [
  ['ruleInvisible', 'invisibleChars'],
  ['ruleTrimLines', 'trimLines'],
  ['ruleCollapseSpaces', 'collapseSpaces'],
  ['ruleCollapseBlanks', 'collapseBlankLines'],
  ['ruleDropBlanks', 'dropAllBlankLines'],
  ['ruleFixPdf', 'fixPdfBreaks'],
  ['ruleStripChat', 'stripChatMeta'],
  ['ruleStripBullets', 'stripBullets'],
  ['ruleCleanUrls', 'cleanUrls'],
  ['ruleDedupe', 'dedupeLines']
];

const PRESET_BUTTONS = ['presetPdf', 'presetLine', 'presetList', 'presetUrl'];

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastMsg = el('toastMsg');
const toastAction = el('toastAction');
const inputText = el('inputText');
const outputText = el('outputText');
const diffView = el('diffView');
const statsBar = el('statsBar');
const rulesPanel = el('rulesPanel');
const errorBanner = el('errorBanner');
const selectWidth = el('selectWidth');
const selectSort = el('selectSort');

let toastTimer = 0;
let toastHandler = null;
let viewMode = 'result'; // 'result' | 'diff'
let lastClearedText = '';
let lastCleanedOutput = '';
let currentPresetId = 'pdf';
let rules = { ...DEFAULT_RULES };

function safeParseJson(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

function loadPreferences() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return;
    const parsed = safeParseJson(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_VERSION) return;
    rules = sanitizeRules(parsed.rules);
    currentPresetId = detectPreset(rules);
  } catch {
    rules = { ...DEFAULT_RULES };
    currentPresetId = 'pdf';
  }
}

function savePreferences() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      rules
    }));
  } catch { /* Ignore quota or private-mode storage restrictions. */ }
}

function activeLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function tMap() {
  return messages[activeLang()] || messages.en;
}

function showToast(message, options = {}) {
  if (!toast || !toastMsg) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastMsg.textContent = String(message ?? '');
  if (options.actionLabel && typeof options.onAction === 'function') {
    toastAction.textContent = options.actionLabel;
    toastAction.hidden = false;
    toastHandler = options.onAction;
  } else {
    toastAction.hidden = true;
    toastHandler = null;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.classList.remove('show');
  toastHandler = null;
  if (toastAction) toastAction.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

if (toastAction) {
  toastAction.onclick = () => {
    const fn = toastHandler;
    hideToast();
    if (fn) fn();
  };
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function translate() {
  const code = activeLang();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  inputText.placeholder = t.inputPlaceholder;
  outputText.placeholder = t.outputPlaceholder;
  diffView.setAttribute('aria-label', t.viewDiff);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'text-cleaner', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderAll();
}

function syncRuleControls() {
  for (const [id, key] of RULE_CHECKBOX_MAP) {
    el(id).checked = Boolean(rules[key]);
  }
  selectWidth.value = rules.widthMode;
  selectSort.value = rules.sortMode;
  currentPresetId = detectPreset(rules);
  for (const id of PRESET_BUTTONS) {
    const btn = el(id);
    btn.setAttribute('aria-pressed', btn.dataset.preset === currentPresetId ? 'true' : 'false');
  }
  const t = tMap();
  const presetLabelMap = {
    pdf: t.presetPdf,
    line: t.presetLine,
    list: t.presetList,
    url: t.presetUrl,
    custom: t.presetCustom
  };
  el('presetBadge').textContent = presetLabelMap[currentPresetId] || t.presetCustom;
  let activeCount = 0;
  for (const [, key] of RULE_CHECKBOX_MAP) {
    if (rules[key]) activeCount++;
  }
  if (rules.widthMode !== 'none') activeCount++;
  if (rules.sortMode !== 'none') activeCount++;
  el('activeRulesCount').textContent = activeCount + ' ' + t.rulesActiveSuffix;
}

function appendStatChip(parent, label, mainText, deltaText) {
  const chip = document.createElement('span');
  chip.className = 'stat-chip';
  const lbl = document.createTextNode(label + ' ');
  chip.appendChild(lbl);
  const strong = document.createElement('strong');
  strong.textContent = mainText;
  chip.appendChild(strong);
  if (deltaText) {
    const delta = document.createElement('span');
    delta.className = 'stat-delta';
    delta.textContent = ' ' + deltaText;
    chip.appendChild(delta);
  }
  parent.appendChild(chip);
}

function formatSigned(n) {
  if (n > 0) return '(+' + n + ')';
  if (n < 0) return '(' + n + ')';
  return '';
}

function renderStats(stats, hasInput) {
  const t = tMap();
  statsBar.replaceChildren();
  if (!hasInput) {
    const idle = document.createElement('span');
    idle.textContent = t.statsEmpty;
    statsBar.appendChild(idle);
    return;
  }
  appendStatChip(statsBar, t.statsChars, stats.inChars + ' → ' + stats.outChars, formatSigned(stats.charDelta));
  appendStatChip(statsBar, t.statsLines, stats.inLines + ' → ' + stats.outLines, formatSigned(stats.lineDelta));
  if (stats.trackingRemoved > 0) {
    appendStatChip(statsBar, t.statsTracking, '−' + stats.trackingRemoved);
  }
  if (stats.duplicatesRemoved > 0) {
    appendStatChip(statsBar, t.statsDupes, '−' + stats.duplicatesRemoved);
  }
  if (stats.invisibleRemoved > 0) {
    appendStatChip(statsBar, t.statsInvis, '−' + stats.invisibleRemoved);
  }
  if (!stats.changed) {
    const note = document.createElement('span');
    note.textContent = '· ' + t.statsNoChange;
    statsBar.appendChild(note);
  }
}

function renderDiff(before, after) {
  const t = tMap();
  diffView.replaceChildren();
  if (!before) {
    const empty = document.createElement('div');
    empty.className = 'diff-empty';
    empty.textContent = t.diffEmpty;
    diffView.appendChild(empty);
    return;
  }
  if (before.replace(/\r\n?/g, '\n') === after) {
    const same = document.createElement('div');
    same.className = 'diff-empty';
    same.textContent = t.diffIdentical;
    diffView.appendChild(same);
    return;
  }
  const rows = computeLineDiff(before, after);
  const frag = document.createDocumentFragment();
  for (const row of rows) {
    const line = document.createElement('div');
    line.className = 'diff-line' + (row.type === 'del' ? ' diff-del' : row.type === 'add' ? ' diff-add' : '');
    const mark = document.createElement('span');
    mark.className = 'diff-mark';
    mark.textContent = row.type === 'del' ? '−' : row.type === 'add' ? '+' : ' ';
    const content = document.createElement('span');
    content.textContent = row.text === '' ? ' ' : row.text;
    line.append(mark, content);
    frag.appendChild(line);
  }
  diffView.appendChild(frag);
}

function renderViewSwitch() {
  const isDiff = viewMode === 'diff';
  el('viewResult').setAttribute('aria-pressed', isDiff ? 'false' : 'true');
  el('viewDiff').setAttribute('aria-pressed', isDiff ? 'true' : 'false');
  outputText.hidden = isDiff;
  diffView.hidden = !isDiff;
}

function renderAll() {
  syncRuleControls();
  const raw = inputText.value;
  const { output, stats } = cleanText(raw, rules);
  lastCleanedOutput = output;
  outputText.value = output;
  renderStats(stats, raw.length > 0);
  renderViewSwitch();
  if (viewMode === 'diff') renderDiff(raw, output);
}

function applyPreset(presetId) {
  if (!Object.hasOwn(PRESETS, presetId)) return;
  rules = { ...PRESETS[presetId] };
  currentPresetId = presetId;
  savePreferences();
  renderAll();
}

async function copyString(text) {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    const ok = document.execCommand('copy');
    temp.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

el('help').onclick = () => dialog.showModal();
inputText.oninput = () => renderAll();

for (const id of PRESET_BUTTONS) {
  el(id).onclick = () => applyPreset(el(id).dataset.preset);
}

for (const [id, key] of RULE_CHECKBOX_MAP) {
  el(id).onchange = () => {
    rules[key] = el(id).checked;
    // Keep mutually exclusive blank-line rules intuitive.
    if (key === 'dropAllBlankLines' && rules.dropAllBlankLines) rules.collapseBlankLines = false;
    if (key === 'collapseBlankLines' && rules.collapseBlankLines) rules.dropAllBlankLines = false;
    savePreferences();
    renderAll();
  };
}
selectWidth.onchange = () => {
  rules.widthMode = selectWidth.value;
  savePreferences();
  renderAll();
};
selectSort.onchange = () => {
  rules.sortMode = selectSort.value;
  savePreferences();
  renderAll();
};

el('viewResult').onclick = () => {
  viewMode = 'result';
  renderViewSwitch();
};
el('viewDiff').onclick = () => {
  viewMode = 'diff';
  renderViewSwitch();
  renderDiff(inputText.value, lastCleanedOutput);
};

el('btnSample').onclick = () => {
  const t = tMap();
  const langKey = activeLang() === 'zh-TW' ? 'zh-TW' : 'en';
  const presetKey = Object.hasOwn(SAMPLES[langKey], currentPresetId) ? currentPresetId : 'pdf';
  inputText.value = SAMPLES[langKey][presetKey];
  renderAll();
  showToast(t.sampleLoaded);
};

el('btnPaste').onclick = async () => {
  const t = tMap();
  try {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      throw Error('Clipboard API unavailable');
    }
    const text = await navigator.clipboard.readText();
    inputText.value = text;
    renderAll();
    showToast(t.pasted);
  } catch {
    inputText.focus();
    showToast(t.pasteFailed, { durationMs: 2600 });
  }
};

el('btnClear').onclick = () => {
  const t = tMap();
  if (!inputText.value) return;
  lastClearedText = inputText.value;
  inputText.value = '';
  renderAll();
  showToast(t.cleared, {
    durationMs: 4500,
    actionLabel: t.undoBtn,
    onAction: () => {
      inputText.value = lastClearedText;
      lastClearedText = '';
      renderAll();
      showToast(t.restored);
    }
  });
};

el('btnCopy').onclick = async () => {
  const t = tMap();
  if (!lastCleanedOutput) {
    showToast(t.nothingToCopy);
    return;
  }
  const ok = await copyString(lastCleanedOutput);
  showToast(ok ? t.copied : t.copyFailed, { durationMs: ok ? 1800 : 2800 });
};

el('shareTool').onclick = async () => {
  const t = tMap();
  const baseUrl = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/text-cleaner/'
    : location.origin + location.pathname;
  const sharePayload = {
    title: t.appTitle,
    text: t.shareText,
    url: baseUrl
  };
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share(sharePayload);
      return;
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return;
  }
  const ok = await copyString(t.shareText + '\n' + baseUrl);
  showToast(ok ? t.shareCopied : t.copyFailed, { durationMs: 2200 });
};

el('btnErrorReset').onclick = () => {
  try { localStorage.removeItem(STATE_KEY); } catch {}
  rules = { ...DEFAULT_RULES };
  currentPresetId = 'pdf';
  inputText.value = '';
  errorBanner.hidden = true;
  renderAll();
};

document.addEventListener('keydown', event => {
  const tag = document.activeElement?.tagName;
  const typing = tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT';
  if (!typing && event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey && !dialog.open) {
    event.preventDefault();
    dialog.showModal();
  }
  if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'c' && lastCleanedOutput) {
    event.preventDefault();
    el('btnCopy').click();
  }
});

// Global error escape hatch (never leave users on a dead screen).
window.addEventListener('error', () => {
  if (errorBanner) errorBanner.hidden = false;
});
window.addEventListener('unhandledrejection', () => {
  if (errorBanner) errorBanner.hidden = false;
});

// Initial responsive default: rules open on wide screens, collapsed on phone for clean first screen.
if (rulesPanel && typeof window.matchMedia === 'function') {
  rulesPanel.open = window.matchMedia('(min-width: 860px)').matches;
}

loadPreferences();
translate();
