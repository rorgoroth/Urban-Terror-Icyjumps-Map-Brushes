import { groups, getGenerator, generate } from '../src/index.js';

// Replaced at build time. The standalone page used inside sandboxed viewers has no download button.
const ALLOW_DOWNLOAD = __ALLOW_DOWNLOAD__;

const $ = (sel) => document.querySelector(sel);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  kids.forEach((c) => n.append(c));
  return n;
};
const humanize = (name) => {
  const s = name.replace(/([A-Z])/g, ' $1').toLowerCase();
  return s[0].toUpperCase() + s.slice(1);
};

// ---- per-viewer memory of what was typed (optional; page works without it) ----
const STORE_KEY = 'urt-brush-generators:v1';
let store = {};
try { store = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { store = {}; }
const persist = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* ignore */ } };

const valuesFor = (gen) => {
  const saved = store[gen.id] || {};
  const out = {};
  for (const p of gen.params) {
    const v = saved[p.name];
    out[p.name] = (p.type === 'bool' ? typeof v === 'boolean' : typeof v === 'number' && Number.isFinite(v)) ? v : p.default;
  }
  return out;
};

// ---- state ----
let gen = null;
let lastMap = '';
let runTimer = 0;
let statusTimer = 0;

const allGens = groups.flatMap((g) => g.generators);

// ---- shape picker (list on wide screens, select on narrow ones) ----
function buildPicker() {
  const list = $('#shape-list');
  const select = $('#shape-select');
  for (const group of groups) {
    list.append(el('h2', { text: group.title }));
    const ul = el('ul');
    const og = el('optgroup', { label: group.title });
    for (const g of group.generators) {
      const b = el('button', { type: 'button', 'data-id': g.id, text: g.title });
      b.addEventListener('click', () => go(g.id));
      ul.append(el('li', {}, b));
      og.append(el('option', { value: g.id, text: g.title }));
    }
    list.append(ul);
    select.append(og);
  }
  select.addEventListener('change', () => go(select.value));
}

function go(id) {
  if (location.hash.slice(1) === id) setGenerator(id);
  else location.hash = id; // hashchange handler does the rest
}

function setGenerator(id) {
  const g = getGenerator(id) || allGens[0];
  gen = g;
  document.querySelectorAll('#shape-list button').forEach((b) => {
    b.setAttribute('aria-current', String(b.dataset.id === g.id));
  });
  $('#shape-select').value = g.id;
  $('#gen-title').textContent = g.title;
  $('#gen-desc').textContent = g.description;
  const isText = g.kind === 'text';
  $('#out-title').textContent = isText ? 'Result' : 'Output';
  $('#copy-map').textContent = isText ? 'Copy result' : 'Copy map text';
  $('#download').hidden = !ALLOW_DOWNLOAD || isText;
  buildForm(valuesFor(g));
  run();
}

// ---- parameter form ----
function buildForm(values) {
  const form = $('#params');
  form.replaceChildren();
  const fields = el('div', { class: 'fields' });
  const checks = el('div', { class: 'checks' });
  for (const p of gen.params) {
    const id = `f-${p.name}`;
    if (p.type === 'bool') {
      const input = el('input', { type: 'checkbox', id, name: p.name });
      input.checked = values[p.name];
      checks.append(el('label', { class: 'check', for: id }, input, el('span', { text: humanize(p.name) })));
    } else {
      const input = el('input', {
        type: 'number', id, name: p.name, step: p.type === 'int' ? '1' : 'any',
        inputmode: 'decimal', title: p.name,
      });
      input.value = String(values[p.name]);
      fields.append(el('div', { class: 'field' },
        el('label', { for: id, text: humanize(p.name) }), input,
        el('span', { class: 'err', id: `${id}-err`, hidden: true })));
    }
  }
  if (fields.children.length) form.append(fields);
  if (checks.children.length) form.append(checks);
}

// Read the form. Returns { values, ok }; marks bad fields.
function readForm() {
  const values = {};
  let ok = true;
  for (const p of gen.params) {
    const input = $(`#f-${p.name}`);
    if (p.type === 'bool') { values[p.name] = input.checked; continue; }
    const err = $(`#f-${p.name}-err`);
    const n = input.valueAsNumber;
    let msg = '';
    if (!Number.isFinite(n)) msg = 'Enter a number.';
    else if (p.type === 'int' && !Number.isInteger(n)) msg = 'Use a whole number.';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) input.setAttribute('aria-describedby', err.id); else input.removeAttribute('aria-describedby');
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) ok = false; else values[p.name] = n;
  }
  return { values, ok };
}

// ---- generate ----
const cliCommand = (values) =>
  `node cli.js ${gen.id} ${gen.params.map((p) => String(values[p.name])).join(' ')}`;

function run() {
  const { values, ok } = readForm();
  const out = $('#out');
  const notes = $('#notes');
  const stats = $('#stats');
  notes.replaceChildren();
  if (!ok) {
    out.dataset.state = 'error';
    stats.textContent = '';
    notes.append(el('div', { class: 'note error', role: 'alert', text: 'Fix the highlighted fields to generate output.' }));
    lastMap = '';
    return;
  }
  store[gen.id] = values;
  persist();
  try {
    const r = generate(gen.id, values);
    lastMap = r.map;
    out.dataset.state = 'ok';
    out.value = r.map;
    const lines = r.map.split('\n').length - 1;
    stats.textContent = r.kind === 'text' ? '' : `${r.brushCount} brushes · ${lines} lines`;
    for (const w of r.warnings) {
      if (/^Wrote \d+ brushes\.?$/.test(w)) continue;
      notes.append(el('div', { class: 'note warn', text: w.replace(/^WARNING: /, '') }));
    }
  } catch (e) {
    lastMap = '';
    out.dataset.state = 'error';
    stats.textContent = '';
    notes.append(el('div', { class: 'note error', role: 'alert', text: e.message }));
  }
}

function scheduleRun() {
  clearTimeout(runTimer);
  runTimer = setTimeout(run, 200);
}

// ---- actions ----
function say(msg) {
  const s = $('#status');
  s.textContent = msg;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { s.textContent = ''; }, 2200);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    say(okMsg);
    return;
  } catch { /* fall through */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.append(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  if (ok) say(okMsg);
  else {
    const out = $('#out');
    out.focus();
    out.select();
    say('Select the text and copy it with Ctrl+C.');
  }
}

function wireActions() {
  $('#copy-map').addEventListener('click', () => {
    if (!lastMap) { say('Nothing to copy yet.'); return; }
    copyText(lastMap, 'Copied.');
  });
  $('#copy-cmd').addEventListener('click', () => {
    const { values, ok } = readForm();
    if (!ok) { say('Fix the highlighted fields first.'); return; }
    copyText(cliCommand(values), 'Command copied.');
  });
  $('#download').addEventListener('click', () => {
    if (!lastMap) { say('Nothing to download yet.'); return; }
    const url = URL.createObjectURL(new Blob([lastMap], { type: 'text/plain' }));
    const a = el('a', { href: url, download: `${gen.id}.map` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('#reset').addEventListener('click', () => {
    delete store[gen.id];
    persist();
    buildForm(valuesFor(gen));
    run();
  });
  const form = $('#params');
  form.addEventListener('input', scheduleRun);
  form.addEventListener('submit', (e) => e.preventDefault());
}

buildPicker();
wireActions();
window.addEventListener('hashchange', () => setGenerator(location.hash.slice(1)));
setGenerator(location.hash.slice(1) || allGens[0].id);
