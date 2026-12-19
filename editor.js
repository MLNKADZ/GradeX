// Sign-up, editing and approval for editor.html
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
const show = (id, on = true) => $(id).hidden = !on;
function say(text, bad = false) { $('msg').textContent = text; $('msg').className = bad ? 'bad' : 'good'; $('msg').hidden = !text; }

const level = y => y > 3 ? `M${y - 3}` : `L${y}`;
const place = p => `${p.faculty} · ${level(p.year)}${p.field ? ' · ' + p.field : ''}${p.subfield ? ' · ' + p.subfield : ''}${p.semester ? ' · Semester ' + p.semester : ''}`;
const uniq = a => [...new Set(a)];
const OTHER = '__other__';
const describe = m => `${m.emoji} ${m.labelEn} / ${m.labelAr}: coeff ${m.coeff}, ` + (m.hasTd
  ? `${m.hasBothTd ? 'TD + TP' : 'TD/TP'} ${Math.round(m.tdWeight * 100)}%` : 'exam only');

let auth, db, fb, user, owner = false, mine = null, catalog = {};
let lastEditors = [], lastLive = [], importPlan = null;
let dirty = false;           // rows below were changed by hand and not sent yet
const sessionCreds = [];     // accounts created in this session, for the credentials file
let credsSaved = true;

// ---- Faculty drop-down: known faculties, then "Other…" which shows a text box ----
function fillFaculty(selId, otherId, value) {
  const sel = $(selId), other = $(otherId);
  const names = uniq([...FACULTIES, ...Object.values(catalog).map(p => p.faculty), value].filter(Boolean));
  sel.textContent = '';
  sel.append(...names.map(n => el('option', { value: n, textContent: n })), el('option', { value: OTHER, textContent: 'Other…' }));
  sel.value = names.includes(value) ? value : names[0];
  other.hidden = sel.value !== OTHER;
}
const facultyValue = (selId, otherId) => $(selId).value === OTHER ? $(otherId).value.trim() : $(selId).value;
function syncFaculty(selId, otherId) {
  $(otherId).hidden = $(selId).value !== OTHER;
  if(!$(otherId).hidden) $(otherId).focus();
}
// Use the spelling that already exists ("microbiology" -> "Microbiology")
const canon = (known, value) => known.find(k => k.toLowerCase() === value.toLowerCase()) ?? value;

// Suggestions for the field and sub-field boxes from what is already published
function refreshSuggestions() {
  const faculty = cleanProgram({ faculty: facultyValue('f-faculty', 'f-faculty-other') }).faculty, year = +$('f-year').value;
  const programs = Object.values(catalog).filter(p => p.faculty === faculty && p.year === year);
  const field = canon(programs.map(p => p.field), $('f-field').value.trim());
  const fill = (id, names) => { $(id).textContent = ''; $(id).append(...names.filter(Boolean).sort().map(value => el('option', { value }))); };
  fill('dl-fields', uniq(programs.map(p => p.field)));
  fill('dl-subfields', uniq(programs.filter(p => p.field === field).map(p => p.subfield)));
}

async function start() {
  if(!window.GRADEX_FIREBASE) { show('not-configured'); return; }
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${FIREBASE_SDK}firebase-${n}.js`)));
  fb = { ...a, ...f };
  const instance = app.initializeApp(window.GRADEX_FIREBASE);
  auth = a.getAuth(instance);
  db = f.getFirestore(instance);
  a.onAuthStateChanged(auth, u => { user = u; run(load); });
}

// Show errors on the page instead of failing silently
async function run(task) {
  try { await task(); }
  catch(e) { console.error(e); say(e.code === 'permission-denied' ? 'You do not have permission to do that.' : e.message, true); }
}

const read = async (...path) => { const d = await fb.getDoc(fb.doc(db, ...path)); return d.exists() ? d.data() : null; };
const list = async name => (await fb.getDocs(fb.collection(db, name))).docs.map(d => ({ id: d.id, ...d.data() }));

async function load() {
  ['signed-out', 'signed-in', 'no-access', 'form', 'owner-panel'].forEach(id => show(id, false));
  if(!user) { show('signed-out'); return; }
  show('signed-in');
  $('who').textContent = loginName(user.email);
  owner = !!(await read('owners', user.uid));
  mine = await read('editors', user.uid);
  if(mine && !mine.active) mine = null;
  catalog = buildCatalog((await list('published')));
  if(!owner && !mine) { show('no-access'); return; }
  show('form');
  const first = !$('f-year').dataset.ready;
  fillFaculty('f-faculty', 'f-faculty-other', owner ? (first ? 'SNV' : facultyValue('f-faculty', 'f-faculty-other')) : mine.faculty);
  // Faculty and level stay fixed for an editor account; the field and sub-field are written by the editor
  $('f-faculty').disabled = $('f-faculty-other').disabled = $('f-year').disabled = !owner;
  if(!owner) $('f-year').value = mine.year;
  else if(first) $('f-year').value = 1;
  if(first) {
    $('f-field').value = owner ? '' : mine.field;
    $('f-subfield').value = '';
    $('f-semester').value = 2 * $('f-year').value - 1;
  }
  $('f-year').dataset.ready = '1';
  refreshSuggestions();
  $('save').textContent = owner ? 'Publish now' : 'Send for approval';
  await loadSemester();
  if(owner) await loadOwner();
}

function target() {
  return cleanProgram({ faculty: facultyValue('f-faculty', 'f-faculty-other'), year: $('f-year').value,
    field: $('f-field').value, subfield: $('f-subfield').value, semester: $('f-semester').value });
}

const targetId = t => programId(t.faculty, t.year, t.field, t.semester, t.subfield);

// Start from the editor's pending version if there is one, else from what students see now.
// With keepEdits, rows the editor already changed by hand are left alone (typing a field name must not wipe them).
async function loadSemester(keepEdits = false) {
  const t = target();
  let source = catalog[targetId(t)];
  let note = source ? 'These are the modules students see now.' : 'Nothing published for this field and semester yet.';
  if(!owner) {
    const sent = await read('submissions', `${user.uid}_${targetId(t)}`);
    if(sent && place(sent) === place(t)) {
      source = cleanProgram(sent);
      note = sent.status === 'rejected' ? `Rejected: ${sent.reason || 'no reason given'}. Fix it and send it again.`
        : 'Waiting for approval. You can still change it and send it again.';
    }
  }
  // also keep the rows when the editor has already clicked into them while this was loading
  if(keepEdits && (dirty || $('rows').contains(document.activeElement))) { $('form-note').textContent = note + ' The rows below are your own edits and were kept.'; return; }
  $('form-note').textContent = note;
  $('rows').textContent = '';
  (source?.modules || [{}]).forEach(addRow);
  dirty = false;
}

function addRow(m = {}) {
  const input = (cls, value, props) => el('input', { className: cls, value, ...props });
  const type = el('select', { className: 'type' },
    ...[['td', 'TD or TP + exam'], ['both', 'TD + TP + exam'], ['exam', 'Exam only']].map(([value, textContent]) => el('option', { value, textContent })));
  type.value = m.hasBothTd ? 'both' : m.hasTd === false ? 'exam' : 'td';
  const weight = input('weight', Math.round((m.tdWeight || 0.4) * 100), { type: 'number', min: 1, max: 99 });
  const row = el('div', { className: 'row' },
    input('en', m.labelEn || '', { placeholder: 'Module name', maxLength: 40 }),
    input('ar', m.labelAr || '', { placeholder: 'الاسم بالعربية', maxLength: 40, dir: 'rtl' }),
    el('label', {}, 'Coeff ', input('coeff', m.coeff || 2, { type: 'number', min: 1, max: 20 })),
    type,
    el('label', {}, 'TD/TP % ', weight),
    el('button', { type: 'button', textContent: 'Remove', onclick: () => { row.remove(); dirty = true; } }));
  row.dataset.emoji = m.emoji || '';
  type.onchange = () => weight.disabled = type.value === 'exam';
  type.onchange();
  $('rows').append(row);
}

async function save() {
  const t = target();
  const rows = [...$('rows').children];
  t.modules = cleanProgram({ modules: rows.map(r => {
    const v = c => r.querySelector('.' + c).value;
    return { labelEn: v('en'), labelAr: v('ar'), emoji: r.dataset.emoji, coeff: v('coeff'),
      hasTd: v('type') !== 'exam', hasBothTd: v('type') === 'both', tdWeight: v('weight') / 100 };
  }) }).modules;
  if(!t.faculty) return say('Enter a faculty name.', true);
  if(!owner && mine.field && !t.field) return say('Write your field name.', true);
  if(!t.modules.length || t.modules.length !== rows.length) return say('Give every module a name, or remove the empty row.', true);
  // reuse the spelling that is already published, so "microbiology" and "Microbiology" never become two buttons
  t.faculty = canon([...FACULTIES, ...Object.values(catalog).map(p => p.faculty)], t.faculty);
  const known = Object.values(catalog).filter(p => p.faculty === t.faculty && p.year === t.year);
  t.field = canon(known.map(p => p.field), t.field);
  t.subfield = canon(known.filter(p => p.field === t.field).map(p => p.subfield), t.subfield);
  if(owner) {
    await fb.setDoc(fb.doc(db, 'published', targetId(t)), t);
    dirty = false;
    await load();
    say('Published. Students see it now. Download the updated approved-catalog.js (owner section below) and commit it.');
  } else {
    await fb.setDoc(fb.doc(db, 'submissions', `${user.uid}_${targetId(t)}`),
      { ...t, uid: user.uid, email: user.email, status: 'pending' });
    dirty = false;
    await loadSemester();
    say('Sent. It appears for students once the owner approves it.');
  }
}

const button = (textContent, task) => el('button', { type: 'button', textContent, onclick: () => run(task) });
function fill(id, items, empty) {
  $(id).textContent = '';
  $(id).append(...(items.length ? items : [el('p', { className: 'hint', textContent: empty })]));
}

async function loadOwner() {
  show('owner-panel');
  const [subs, editors, published] = await Promise.all(['submissions', 'editors', 'published'].map(list));
  const remove = async (name, id) => { await fb.deleteDoc(fb.doc(db, name, id)); await load(); };
  lastEditors = editors;
  showApprovedFile(published);
  if(!$('n-faculty').dataset.ready) { fillFaculty('n-faculty', 'n-faculty-other', 'SNV'); $('n-faculty').dataset.ready = '1'; }
  try {
    const fresh = (await list('reports')).filter(r => r.status === 'new').length;
    $('report-count').textContent = fresh ? `(${fresh} new)` : '';
  } catch(e) { $('report-count').textContent = ''; } // rules not updated yet

  fill('pending', subs.filter(s => s.status === 'pending').map(s => {
    const p = cleanProgram(s);
    const id = programId(p.faculty, p.year, p.field, p.semester, p.subfield);
    const now = catalog[id];
    return el('div', { className: 'card' },
      el('b', { textContent: place(p) }), el('div', { className: 'hint', textContent: 'From ' + loginName(s.email) }),
      el('div', {}, 'Proposed:'), el('ul', {}, ...p.modules.map(m => el('li', { textContent: describe(m) }))),
      el('details', {}, el('summary', { textContent: now ? 'Compare with what is live' : 'New semester, nothing live yet' }),
        el('ul', {}, ...(now?.modules || []).map(m => el('li', { textContent: describe(m) })))),
      button('Approve', async () => {
        const batch = fb.writeBatch(db);
        batch.set(fb.doc(db, 'published', id), p);
        batch.delete(fb.doc(db, 'submissions', s.id));
        await batch.commit();
        await load();
        say('Approved and published. Download the updated approved-catalog.js below and commit it, so it is kept in the code too.');
      }),
      button('Reject', async () => {
        const reason = prompt('Reason (the editor will see it):');
        if(reason === null) return;
        await fb.updateDoc(fb.doc(db, 'submissions', s.id), { status: 'rejected', reason });
        await load();
      }));
  }), 'Nothing waiting.');

  const setActive = async (id, active) => { await fb.updateDoc(fb.doc(db, 'editors', id), { active }); await load(); };
  fill('editors', editors.sort((a, b) => String(a.username).localeCompare(b.username)).map(e => el('div', { className: 'card' },
    el('div', { textContent: `${e.username}: ${place(e)}${e.active ? '' : ' (access removed)'}` }),
    ...(e.active ? [button('Remove access', () => setActive(e.id, false))]
      : [button('Restore access', () => setActive(e.id, true)), button('Delete from list', async () => { if(confirm(`Delete ${e.username} from the list? The username can be created again afterwards.`)) await remove('editors', e.id); })]))),
    'No accounts yet.');

  fill('live', published.map(p => el('div', { className: 'card' },
    el('div', { textContent: place(p) }),
    button('Unpublish', async () => { if(confirm(`Unpublish ${place(p)}?`)) await remove('published', p.id); }))),
    'Only the built-in modules are live.');
}

// A second Firebase instance creates the account, so the owner stays signed in
let creator;
async function makeAccount(username, password, p) {
  if(!creator) {
    const app = await import(FIREBASE_SDK + 'firebase-app.js');
    creator = fb.initializeAuth(app.initializeApp(window.GRADEX_FIREBASE, 'creator'), { persistence: fb.inMemoryPersistence });
  }
  // earlier deleted accounts with this username still hold their login: take the next free version
  let made, version = 1;
  for(; version <= MAX_LOGIN_VERSION; version++) {
    try { made = await fb.createUserWithEmailAndPassword(creator, loginEmail(username, version), password); break; }
    catch(e) { if(e.code !== 'auth/email-already-in-use' || version === MAX_LOGIN_VERSION) throw e; }
  }
  try {
    if(version > 1) await fb.setDoc(fb.doc(db, 'logins', username), { v: version });
    else await fb.deleteDoc(fb.doc(db, 'logins', username));
  } catch(e) { throw new Error('Could not save the login version. Publish the new firestore.rules (see SETUP.md), then create the account again under another name or retry. ' + e.message); }
  await fb.setDoc(fb.doc(db, 'editors', made.user.uid), { username, faculty: p.faculty, year: p.year, field: p.field, active: true });
  await fb.signOut(creator);
  sessionCreds.push({ username, password, faculty: p.faculty, level: level(p.year), field: p.field, created: new Date().toISOString() });
  credsSaved = false;
}

async function createAccount() {
  const username = $('n-name').value.trim().toUpperCase(), password = $('n-password').value;
  const p = cleanProgram({ faculty: facultyValue('n-faculty', 'n-faculty-other'), year: $('n-year').value, field: $('n-field').value });
  if(!p.faculty) return say('Choose a faculty, or type its name under Other.', true);
  if(lastEditors.some(e => e.username === username)) return say(`${username} is already in the accounts list. Pick another username, or restore it below.`, true);
  await makeAccount(username, password, p);
  $('new-account').reset();
  syncFaculty('n-faculty', 'n-faculty-other');
  await load();
  showCreds();
  say(`Account created. Username: ${username}  Password: ${password}  (download the credentials file below, the password is not shown again)`);
}

// ---- Accounts file (accounts.csv): export the list, edit it anywhere, import it back ----
const LEVELS = { L1: 1, L2: 2, L3: 3, M1: 4, M2: 5 };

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

const csvText = rows => '\ufeff' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
function saveFile(name, text, type) {
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function downloadAccounts() {
  const head = ['username', 'faculty', 'level', 'field', 'active', 'password'];
  const rows = [...lastEditors].sort((a, b) => String(a.username).localeCompare(b.username))
    .map(e => [e.username, e.faculty, level(e.year), e.field, e.active ? 'yes' : 'no', '']);
  saveFile('accounts.csv', csvText([head, ...rows]), 'text/csv');
}

// Decide what an accounts file would do, without changing anything yet
function planImport(text) {
  const [head = [], ...body] = parseCsv(text);
  const col = name => head.findIndex(h => h.trim().toLowerCase() === name);
  const idx = { username: col('username'), faculty: col('faculty'), level: col('level'), field: col('field'), active: col('active'), password: col('password') };
  if(idx.username < 0 || idx.faculty < 0 || idx.level < 0) throw new Error('The file needs at least the columns username, faculty and level.');
  const plan = { create: [], update: [], same: 0, skipped: [] };
  const seen = new Set();
  body.forEach((r, n) => {
    const get = k => idx[k] < 0 ? '' : (r[idx[k]] || '').trim();
    const line = n + 2, username = get('username').toUpperCase();
    const skip = why => plan.skipped.push(`Line ${line}${username ? ' (' + username + ')' : ''}: ${why}`);
    if(!/^[A-Z0-9_-]{2,20}$/.test(username)) return skip('username must be 2 to 20 letters, digits, - or _');
    if(seen.has(username)) return skip('username appears twice, the first one is used');
    seen.add(username);
    const year = LEVELS[get('level').toUpperCase()] ?? (/^[1-5]$/.test(get('level')) ? +get('level') : 0);
    if(!year) return skip('level must be L1, L2, L3, M1 or M2');
    const p = cleanProgram({ faculty: get('faculty'), year, field: get('field') });
    if(!p.faculty) return skip('faculty is empty');
    const active = !/^(no|n|false|0|off)$/i.test(get('active'));
    const existing = lastEditors.find(e => e.username === username);
    if(existing) {
      const same = existing.faculty === p.faculty && existing.year === p.year && existing.field === p.field && !!existing.active === active;
      if(same) plan.same++; else plan.update.push({ id: existing.id, username, p, active, before: existing });
    } else {
      const password = get('password');
      if(password && password.length < 8) return skip('password needs 8+ characters (or leave it empty to generate one)');
      plan.create.push({ username, p, active, password: password || randomPassword(), generated: !password });
    }
  });
  return plan;
}

function showImportPreview(plan) {
  importPlan = plan;
  const box = $('import-preview');
  box.hidden = false;
  box.textContent = '';
  const list = (title, items) => items.length ? [el('b', { textContent: title }), el('ul', {}, ...items.map(t => el('li', { textContent: t })))] : [];
  box.append(
    el('p', { textContent: `${plan.create.length} to create, ${plan.update.length} to update, ${plan.same} unchanged, ${plan.skipped.length} skipped.` }),
    ...list('Create', plan.create.map(c => `${c.username}: ${place({ ...c.p, semester: 0 })}${c.active ? '' : ' (no access)'}${c.generated ? ', password generated' : ''}`)),
    ...list('Update', plan.update.map(u => `${u.username}: ${place(u.before)}${u.before.active ? "" : " (no access)"}  →  ${place({ ...u.p, semester: 0 })}${u.active ? '' : ' (no access)'}`)),
    ...list('Skipped', plan.skipped));
  if(plan.create.length || plan.update.length) box.append(button('Apply these changes', applyImport),
    button('Cancel', async () => { importPlan = null; box.hidden = true; }));
}

async function applyImport() {
  const plan = importPlan;
  importPlan = null;
  let made = 0, updated = 0;
  const problems = [];
  for(const u of plan.update) {
    await fb.updateDoc(fb.doc(db, 'editors', u.id), { faculty: u.p.faculty, year: u.p.year, field: u.p.field, active: u.active });
    updated++;
  }
  for(const c of plan.create) {
    try {
      await makeAccount(c.username, c.password, c.p);
      if(!c.active) { // created with access, then switched off as the file says
        const doc = (await list('editors')).find(e => e.username === c.username);
        if(doc) await fb.updateDoc(fb.doc(db, 'editors', doc.id), { active: false });
      }
      made++;
    } catch(e) {
      problems.push(`${c.username}: ${e.message}`);
    }
  }
  $('import-preview').hidden = true;
  await load();
  showCreds();
  say(`Accounts file applied: ${made} created, ${updated} updated${problems.length ? ', problems: ' + problems.join('; ') : ''}.` +
    (made ? ' Download the credentials file below for the new passwords.' : ''), problems.length > 0);
}

// ---- Approved catalog file: a copy of everything published, to keep in the repository ----
function showApprovedFile(published) {
  lastLive = exportApproved(published);
  const saved = exportApproved(typeof APPROVED_CATALOG !== 'undefined' ? APPROVED_CATALOG : []);
  const d = approvedDiff(lastLive, saved);
  const n = d.added.length + d.changed.length + d.removed.length;
  $('file-status').textContent = n
    ? `approved-catalog.js is out of date: ${d.added.length} new, ${d.changed.length} changed, ${d.removed.length} removed compared with Firebase.`
    : `approved-catalog.js matches Firebase (${saved.length} program${saved.length === 1 ? '' : 's'}). Nothing to do.`;
  $('file-status').className = n ? 'warn' : 'good';
  $('file-changes').textContent = '';
  $('file-changes').append(...[['+ new', d.added], ['~ changed', d.changed], ['− removed from file', d.removed]]
    .flatMap(([tag, items]) => items.map(p => el('li', { textContent: `${tag}: ${place(p)}` }))));
}

function showCreds() {
  $('creds-card').hidden = !sessionCreds.length;
  $('creds-count').textContent = sessionCreds.length;
}

// A file on the owner's own computer: usernames and passwords never go into the public repository or Firebase
function downloadCreds() {
  const cell = v => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['username', 'password', 'faculty', 'level', 'field', 'created'];
  const csv = [head, ...sessionCreds.map(c => head.map(k => c[k]))].map(r => r.map(cell).join(',')).join('\r\n');
  const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })),
    download: `gradex-credentials-${new Date().toISOString().slice(0, 10)}.csv` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  credsSaved = true;
}

function randomPassword() {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(14));
  return [...bytes].map(b => chars[b % chars.length]).join('');
}
function generatePassword() { $('n-password').value = randomPassword(); }

$('login').onsubmit = e => {
  e.preventDefault(); say('');
  run(async () => {
    try { await fb.signInWithEmailAndPassword(auth, await emailFor(fb, db, $('username').value), $('password').value); }
    catch(err) { if(err.code !== 'auth/invalid-credential') throw err; say('Wrong username or password.', true); }
  });
};
$('new-account').onsubmit = e => { e.preventDefault(); say(''); run(createAccount); };
// PAL3 -> field PAL
$('n-name').oninput = () => $('n-field').value = $('n-name').value.replace(/\d+$/, '').toUpperCase();
$('change-pw').onclick = () => run(async () => {
  const next = prompt('New password (8+ characters):');
  if(next === null) return;
  if(next.length < 8) return say('Use at least 8 characters.', true);
  try { await fb.updatePassword(auth.currentUser, next); say('Password changed.'); }
  catch(e) { if(e.code !== 'auth/requires-recent-login') throw e; say('Sign out, sign in again, then change it.', true); }
});
$('logout').onclick = () => run(async () => { say(''); $('login').reset(); delete $('f-year').dataset.ready; await fb.signOut(auth); });
$('add-row').onclick = () => { addRow(); dirty = true; };
$('rows').addEventListener('input', () => dirty = true);
$('reload-rows').onclick = () => run(async () => {
  if(dirty && !confirm('Discard your changes in the rows below and load what students see?')) return;
  await loadSemester();
});
$('save').onclick = () => run(async () => { say(''); await save(); });
$('gen-password').onclick = generatePassword;
$('dl-creds').onclick = downloadCreds;
$('dl-accounts').onclick = downloadAccounts;
$('dl-approved').onclick = () => saveFile('approved-catalog.js', approvedFileText(lastLive), 'text/javascript');
$('pick-accounts').onclick = () => $('import-accounts').click();
$('import-accounts').onchange = e => run(async () => {
  const file = e.target.files[0];
  e.target.value = '';
  if(!file) return;
  say('');
  showImportPreview(planImport(await file.text()));
});
window.addEventListener('beforeunload', e => { if(!credsSaved) e.preventDefault(); });

// Moving to another faculty, level or semester loads that program; typing a field or sub-field keeps edited rows
$('f-faculty').onchange = () => { syncFaculty('f-faculty', 'f-faculty-other'); refreshSuggestions(); run(() => loadSemester()); };
$('f-faculty-other').onchange = () => { refreshSuggestions(); run(() => loadSemester()); };
for(const id of ['f-year', 'f-semester']) $(id).onchange = () => { refreshSuggestions(); run(() => loadSemester()); };
for(const id of ['f-field', 'f-subfield']) $(id).onchange = () => { refreshSuggestions(); run(() => loadSemester(true)); };
$('n-faculty').onchange = () => syncFaculty('n-faculty', 'n-faculty-other');

run(start);
