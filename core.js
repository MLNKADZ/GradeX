// Helpers shared by editor.html and admin.html (needs catalog.js loaded first)
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const uniq = a => [...new Set(a)];
const LEVELS = { L1: 1, L2: 2, L3: 3, M1: 4, M2: 5 };
const level = y => y > 3 ? `M${y - 3}` : `L${y}`;
// "SNV · L3 · Microbiology · Semester 5"
const place = (p, sem = 'Semester') => [p.faculty, level(p.year), p.field, p.subfield, p.semester ? `${sem} ${p.semester}` : ''].filter(Boolean).join(' · ');
// Use the spelling that already exists ("microbiology" -> "Microbiology")
const canon = (known, value) => known.find(k => k.toLowerCase() === value.toLowerCase()) ?? value;
const facultyKey = name => name.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').replace(/^-|-$/g, '') || 'x';

// ---- language (editor page: English / Arabic) ----
let LANG = 'en', STRINGS = { en: {}, ar: {} };
function t(key, ...args) {
  let s = STRINGS[LANG][key] ?? STRINGS.en[key] ?? key;
  args.forEach((a, i) => s = s.replace('{' + i + '}', a));
  return s;
}
function setStrings(dict) { STRINGS = dict; }
function applyLang(lang) {
  LANG = lang;
  try { localStorage.setItem('gradex-editor-lang', lang); } catch(e) {}
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(n => n.textContent = t(n.dataset.i));
  document.querySelectorAll('[data-ph]').forEach(n => n.placeholder = t(n.dataset.ph));
}
function initialLang() {
  try { const l = localStorage.getItem('gradex-editor-lang'); if(l === 'ar' || l === 'en') return l; } catch(e) {}
  return 'en';
}

// ---- small UI pieces ----
function toast(text, { bad = false, action, onAction, ms = 4500 } = {}) {
  let box = $('toasts');
  if(!box) { box = el('div', { id: 'toasts', role: 'status' }); document.body.append(box); }
  const node = el('div', { className: 'toast' + (bad ? ' bad' : '') }, el('span', { textContent: text }));
  if(action) node.append(el('button', { type: 'button', textContent: action, onclick: () => { node.remove(); onAction?.(); } }));
  box.append(node);
  setTimeout(() => node.remove(), bad ? 9000 : ms);
}

// A text question in a dialog (works on phones, unlike prompt()); resolves to the text or null
function ask({ title, label, value = '', ok = 'OK', cancel = 'Cancel', type = 'text', multiline = false }) {
  return new Promise(resolve => {
    const input = multiline ? el('textarea', { value }) : el('input', { value, type, autocomplete: 'off' });
    const dlg = el('dialog', {}, el('h3', { textContent: title }),
      el('label', { className: 'field' }, el('span', { textContent: label || '' }), input),
      el('div', { className: 'row end' },
        el('button', { type: 'button', className: 'btn', textContent: cancel, onclick: () => dlg.close('') }),
        el('button', { type: 'button', className: 'btn main', textContent: ok, onclick: () => dlg.close('ok') })));
    dlg.onclose = () => { const v = dlg.returnValue === 'ok' ? input.value : null; dlg.remove(); resolve(v); };
    document.body.append(dlg);
    dlg.showModal();
    input.focus();
  });
}

function showDialog(title, body, closeText = 'Close') {
  const dlg = el('dialog', {}, el('h3', { textContent: title }), body,
    el('div', { className: 'row end' }, el('button', { type: 'button', className: 'btn', textContent: closeText, onclick: () => dlg.close() })));
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

// Row of buttons where exactly one is chosen
function pills(box, items, onchange) {
  let value = null;
  const draw = () => {
    box.textContent = '';
    box.className = 'pills';
    box.append(...items().map(([v, label]) => el('button', { type: 'button', className: 'pill' + (v === value ? ' on' : ''), textContent: label,
      onclick: () => { if(v === value) return; value = v; draw(); onchange?.(v); } })));
  };
  draw();
  return { get value() { return value; }, set(v) { value = v; draw(); }, redraw: draw };
}

// Drop-down you can also type in. Picking the last entry ("Other") empties the box so a new name can be typed.
function combo(box, { placeholder = '', options, other, onchange, maxLength = 60 }) {
  const input = el('input', { type: 'text', placeholder, maxLength, autocomplete: 'off', autocapitalize: 'words', spellcheck: false });
  const caret = el('button', { type: 'button', className: 'caret', tabIndex: -1, textContent: '▼', 'aria-label': 'Show choices' });
  const list = el('div', { className: 'list', role: 'listbox', hidden: true });
  box.className = 'combo';
  box.append(input, caret, list);
  let last = '', cur = -1, typed = false;
  const commit = () => { const v = input.value.trim(); input.value = v; if(v !== last) { last = v; onchange?.(v); } };
  const close = () => { list.hidden = true; cur = -1; };
  const draw = () => {
    const q = typed ? input.value.trim().toLowerCase() : '';
    const items = options().filter(o => !q || o.toLowerCase().includes(q));
    list.textContent = '';
    if(!items.length && !other) list.append(el('div', { className: 'none', textContent: '—' }));
    list.append(...items.map(o => el('button', { type: 'button', textContent: o, onclick: () => { input.value = o; typed = false; close(); commit(); } })));
    if(other) list.append(el('button', { type: 'button', className: 'other', textContent: '＋ ' + other,
      onclick: () => { input.value = ''; typed = false; close(); input.focus(); } }));
    list.hidden = false;
  };
  list.addEventListener('pointerdown', e => e.preventDefault()); // keep focus in the box while choosing
  caret.onclick = () => { if(list.hidden) { typed = false; draw(); input.focus(); } else close(); };
  input.onfocus = () => { typed = false; draw(); };
  input.oninput = () => { typed = true; draw(); };
  input.onblur = () => { close(); commit(); };
  input.onkeydown = e => {
    const btns = [...list.querySelectorAll('button')];
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if(list.hidden) draw();
      cur = Math.max(0, Math.min(btns.length - 1, cur + (e.key === 'ArrowDown' ? 1 : -1)));
      btns.forEach((b, i) => b.classList.toggle('cur', i === cur));
      btns[cur]?.scrollIntoView({ block: 'nearest' });
    } else if(e.key === 'Enter') {
      e.preventDefault();
      if(!list.hidden && cur >= 0) btns[cur].click(); else { close(); commit(); }
    } else if(e.key === 'Escape') close();
  };
  return {
    input,
    get value() { return input.value.trim(); },
    set(v) { input.value = v; last = v; },   // set from code: does not call onchange
  };
}

// ---- files ----
function saveFile(name, text, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 10000);
}
const csvText = rows => '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');

function parseCsv(text) {
  text = text.replace(/^\ufeff/, '');
  const first = text.split(/\r?\n/, 1)[0];
  const sep = first.includes(';') && !first.includes(',') ? ';' : ','; // Excel in some regions saves with semicolons
  const rows = []; let row = [], cell = '', quoted = false;
  for(let i = 0; i < text.length; i++) {
    const c = text[i];
    if(quoted) {
      if(c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if(c === '"') quoted = false;
      else cell += c;
    } else if(c === '"') quoted = true;
    else if(c === sep) { row.push(cell); cell = ''; }
    else if(c === '\n' || c === '\r') {
      if(c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if(row.some(x => x.trim())) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if(row.some(x => x.trim())) rows.push(row);
  return rows;
}

function randomPassword() {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...crypto.getRandomValues(new Uint8Array(14))].map(b => chars[b % chars.length]).join('');
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch(e) {
    const ta = el('textarea', { value: text }); // older phones / insecure pages
    ta.style.cssText = 'position:fixed;opacity:0;top:0';
    document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch(_) {}
    ta.remove();
    return ok;
  }
}

function ago(ms, lang = 'en') {
  if(!ms) return '';
  const mins = Math.round((Date.now() - ms) / 60000), f = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  if(mins < 60) return f.format(-Math.max(mins, 0), 'minute');
  if(mins < 1440) return f.format(-Math.round(mins / 60), 'hour');
  return f.format(-Math.round(mins / 1440), 'day');
}
const millis = x => x?.toMillis?.() ?? (typeof x === 'number' ? x : 0);

// ---- Firebase ----
async function connect() {
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${FIREBASE_SDK}firebase-${n}.js`)));
  const instance = app.initializeApp(window.GRADEX_FIREBASE);
  return { fb: { ...a, ...f }, app, auth: a.getAuth(instance), db: f.getFirestore(instance) };
}
const readDoc = async (fb, db, ...path) => { const d = await fb.getDoc(fb.doc(db, ...path)); return d.exists() ? d.data() : null; };
const readList = async (fb, db, ...path) => (await fb.getDocs(fb.collection(db, ...path))).docs.map(d => ({ id: d.id, ...d.data() }));

// Everything the faculty list is built from: faculties with modules (what students see) + the registry of added names
function facultyNames(catalog, registry) {
  return uniq([...Object.values(catalog).map(p => p.faculty), ...registry.map(r => r.name)].filter(Boolean))
    .sort((a, b) => (a === 'SNV' ? -1 : b === 'SNV' ? 1 : a.localeCompare(b)));
}

// A line of modules typed or pasted as text: "Name | Arabic name, coeff, type" (type: td, both or exam)
function parseModuleLines(text) {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).slice(0, 20).map(line => {
    let en, rest;
    if(line.includes('|')) { const i = line.indexOf('|'); en = line.slice(0, i); rest = line.slice(i + 1).split(','); }
    else { const parts = line.split(','); en = parts.shift(); rest = ['', ...parts]; }
    const [ar = '', coeff = '', kind = ''] = rest.map(s => s.trim());
    const k = kind.toLowerCase();
    return { labelEn: en.trim(), labelAr: ar, coeff: parseInt(coeff, 10) || 2,
      type: /exam|only/.test(k) ? 'exam' : /both|td ?\+ ?tp/.test(k) ? 'both' : 'td' };
  }).filter(m => m.labelEn);
}

// Publish a program: keeps the version it replaces in published/{id}/history, so the owner can restore it.
// Returns the batch so the caller can add more writes (like deleting the submission) before committing.
function publishBatch(fb, db, id, program, meta, existing) {
  const batch = fb.writeBatch(db);
  if(existing) { const { id: _drop, ...old } = existing; batch.set(fb.doc(db, 'published', id, 'history', String(Date.now())), { ...old, savedAt: Date.now() }); }
  batch.set(fb.doc(db, 'published', id), { ...program, ...meta, approvedAt: fb.serverTimestamp() });
  return batch;
}

// Add a faculty name to the shared list unless it is already known. Never blocks the caller.
async function rememberFaculty(fb, db, name, uid, known) {
  if(!name || known.some(k => k.toLowerCase() === name.toLowerCase())) return false;
  try { await fb.setDoc(fb.doc(db, 'faculties', facultyKey(name)), { name, createdBy: uid, createdAt: fb.serverTimestamp() }); return true; }
  catch(e) { console.warn('faculty not saved', e); return false; }
}
