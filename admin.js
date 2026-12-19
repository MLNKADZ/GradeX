// Owner page: approvals, accounts, programs, faculties, the catalog file and reports
let fb, auth, db, user;
let liveList = [], catalog = {}, registry = [], subs = [], editors = [], reports = [];
let lastLive = [], importPlan = null, reportsLoaded = false;
const sessionCreds = [];            // accounts made in this session (passwords can not be read back later)
let credsSaved = true;
let nFaculty, nLevel;

const say = (text, bad = false) => { $('msg').textContent = text; $('msg').className = 'msg ' + (bad ? 'bad' : 'good'); $('msg').hidden = !text; };
async function run(task) {
  try { await task(); }
  catch(e) { console.error(e); say(e.code === 'permission-denied' ? 'Permission denied. Publish the new firestore.rules (see SETUP.md).' : e.message, true); }
}
const idOf = p => programId(p.faculty, p.year, p.field, p.semester, p.subfield);
const button = (text, task, cls = '') => el('button', { type: 'button', className: 'btn small ' + cls, textContent: text, onclick: () => run(task) });
const typeOf = m => m.hasBothTd ? 'TD+TP' : m.hasTd ? 'TD/TP' : 'Exam only';
const describe = m => `${m.emoji} ${m.labelEn}${m.labelAr && m.labelAr !== m.labelEn ? ' / ' + m.labelAr : ''}: coeff ${m.coeff}, ${m.hasTd ? typeOf(m) + ' ' + Math.round(m.tdWeight * 100) + '%' : 'exam only'}`;
const when = x => { const ms = millis(x); return ms ? ago(ms) : ''; };

// ---- loading ----
async function loadAll() {
  [liveList, subs, editors] = await Promise.all(['published', 'submissions', 'editors'].map(n => readList(fb, db, n)));
  registry = await readList(fb, db, 'faculties').catch(() => []);
  catalog = buildCatalog(liveList);
  try { reports = await readList(fb, db, 'reports'); reportsLoaded = true; } catch(e) { reports = []; reportsLoaded = false; }
  lastLive = exportApproved(liveList);
  renderAll();
}
function renderAll() {
  renderApprovals(); renderAccounts(); renderPrograms(); renderFaculties(); renderCatalogFile(); renderReports();
  const badge = (id, n) => { $(id).hidden = !n; $(id).textContent = n; };
  badge('n-approvals', subs.filter(s => s.status === 'pending').length);
  badge('n-reports', reports.filter(r => r.status === 'new').length);
  const d = approvedDiff(lastLive, exportApproved(typeof APPROVED_CATALOG !== 'undefined' ? APPROVED_CATALOG : []));
  badge('n-catalog', d.added.length + d.changed.length + d.removed.length);
  if(nFaculty) nFaculty.refresh?.();
}

// ---- tabs ----
const TABS = ['approvals', 'accounts', 'programs', 'faculties', 'catalog', 'reports'];
function showTab(name) {
  if(!TABS.includes(name)) name = 'approvals';
  TABS.forEach(n => { $('tab-' + n).hidden = n !== name; });
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  if(location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
}
$('tabs').onclick = e => { const b = e.target.closest('.tab'); if(b) showTab(b.dataset.tab); };
window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

// ---- Approvals ----
function diffModules(oldMods, newMods) {
  const key = m => m.labelEn.trim().toLowerCase();
  const rows = [];
  const oldBy = new Map(oldMods.map(m => [key(m), m]));
  for(const m of newMods) {
    const o = oldBy.get(key(m));
    if(!o) { rows.push(['add', '+ ' + describe(m)]); continue; }
    oldBy.delete(key(m));
    const ch = [];
    if(o.coeff !== m.coeff) ch.push(`coeff ${o.coeff} → ${m.coeff}`);
    if(typeOf(o) !== typeOf(m)) ch.push(`${typeOf(o)} → ${typeOf(m)}`);
    else if(m.hasTd && Math.round(o.tdWeight * 100) !== Math.round(m.tdWeight * 100)) ch.push(`TD/TP ${Math.round(o.tdWeight * 100)}% → ${Math.round(m.tdWeight * 100)}%`);
    if(o.labelAr !== m.labelAr) ch.push(`Arabic name: ${o.labelAr} → ${m.labelAr}`);
    rows.push(ch.length ? ['chg', `~ ${m.labelEn}: ${ch.join(', ')}`] : ['same', '= ' + describe(m)]);
  }
  for(const o of oldBy.values()) rows.push(['del', '− ' + describe(o)]);
  return rows;
}

function renderApprovals() {
  const box = $('approvals');
  box.textContent = '';
  const pending = subs.filter(s => s.status === 'pending').sort((a, b) => millis(a.updatedAt) - millis(b.updatedAt));
  if(!pending.length) { box.append(el('div', { className: 'empty' }, el('b', { textContent: 'Nothing waiting' }), 'New submissions from editors appear here.')); return; }
  for(const s of pending) {
    const p = cleanProgram(s), id = idOf(p), now = catalog[id];
    const faculties = facultyNames(catalog, registry);
    const newFaculty = !faculties.some(f => f.toLowerCase() === p.faculty.toLowerCase());
    const rows = diffModules(now?.modules || [], p.modules);
    const sum = ms => ms.reduce((a, m) => a + m.coeff, 0);
    box.append(el('div', { className: 'card' },
      el('h4', { textContent: place(p) }),
      el('p', { className: 'hint', textContent: `From ${s.username || loginName(s.email || '')} · ${when(s.updatedAt) || 'just now'} · ${p.modules.length} module${p.modules.length === 1 ? '' : 's'}, Σ coeff ${sum(p.modules)}` +
        (now ? ` · replaces ${now.modules.length} modules (Σ ${sum(now.modules)})` : ' · new program, nothing live here yet') + (newFaculty ? ' · NEW FACULTY NAME: approving adds it for everyone' : '') }),
      el('div', { className: 'diff' }, ...rows.map(([cls, text]) => el('div', { className: cls, textContent: text }))),
      el('div', { className: 'row' },
        button('Approve and publish', async () => {
          const existing = liveList.find(x => idOf(cleanProgram(x)) === id) || null;
          const batch = publishBatch(fb, db, id, p, { submittedBy: s.uid, submittedByName: s.username || loginName(s.email || '') }, existing);
          batch.delete(fb.doc(db, 'submissions', s.id));
          await batch.commit();
          await rememberFaculty(fb, db, p.faculty, user.uid, faculties);
          await loadAll();
          say('Approved and live. Download the updated approved-catalog.js from the Catalog file tab.');
        }, 'good'),
        button('Reject…', async () => {
          const reason = await ask({ title: 'REJECT', label: 'Reason (the editor will see it)', ok: 'Reject', multiline: true });
          if(reason === null) return;
          await fb.updateDoc(fb.doc(db, 'submissions', s.id), { status: 'rejected', reason: reason.trim().slice(0, 300) });
          await loadAll();
        }, 'danger'))));
  }
}

// ---- Accounts ----
const editorFaculties = () => facultyNames(catalog, registry);

// A second Firebase app creates the account, so the owner stays signed in
let creator;
async function makeAccount(username, password, p, note, active = true) {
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
  } catch(e) { throw new Error('Could not save the login version. Publish the new firestore.rules (see SETUP.md). ' + e.message); }
  await fb.setDoc(fb.doc(db, 'editors', made.user.uid), { username, faculty: p.faculty, year: p.year, field: p.field, note, active, createdAt: fb.serverTimestamp() });
  await fb.signOut(creator);
  sessionCreds.push({ username, password, faculty: p.faculty, level: level(p.year), field: p.field, note, created: new Date().toISOString() });
  credsSaved = false;
}

const loginMessage = c => `GradeX editor login\nPage: ${new URL('editor.html', location.href).href}\nUsername: ${c.username}\nPassword: ${c.password}`;

function renderCreds() {
  $('creds-card').hidden = !sessionCreds.length;
  $('creds-count').textContent = sessionCreds.length;
  $('creds').textContent = '';
  $('creds').append(...[...sessionCreds].reverse().map(c => el('div', {},
    el('div', { className: 'login-msg', textContent: loginMessage(c) }),
    button('Copy login message', async () => { say((await copyText(loginMessage(c))) ? `Copied the login for ${c.username}. Paste it in WhatsApp.` : 'Could not copy. Select the text and copy it by hand.', false); }, 'main'))));
}

function renderAccounts() {
  const q = $('acc-search').value.trim().toLowerCase();
  const list = [...editors].sort((a, b) => String(a.username).localeCompare(b.username))
    .filter(e => !q || [e.username, e.faculty, e.field, e.note, level(e.year)].join(' ').toLowerCase().includes(q));
  $('acc-count').textContent = editors.length;
  const body = $('accounts');
  body.textContent = '';
  if(!list.length) body.append(el('tr', {}, el('td', { colSpan: 9, className: 'wrap', textContent: editors.length ? 'No account matches.' : 'No accounts yet.' })));
  for(const e of list) {
    const setActive = active => run(async () => { await fb.updateDoc(fb.doc(db, 'editors', e.id), { active }); await loadAll(); });
    body.append(el('tr', { className: e.active ? '' : 'off' },
      el('td', {}, el('b', { textContent: e.username })), el('td', { textContent: e.faculty || '—' }), el('td', { textContent: level(e.year) }),
      el('td', { textContent: e.field || '—' }), el('td', { className: 'wrap', textContent: e.note || '' }),
      el('td', {}, el('span', { className: 'tag ' + (e.active ? 'live' : ''), textContent: e.active ? 'Active' : 'No access' })),
      el('td', { textContent: when(e.createdAt) }), el('td', { textContent: when(e.lastSubmitAt) }),
      el('td', {}, button('Reset password', () => resetPassword(e)), ...(e.active ? [button('Remove access', async () => setActive(false))]
        : [button('Restore', async () => setActive(true)),
           button('Delete', async () => {
             if(!confirm(`Delete ${e.username} from the list? The username can be created again afterwards.`)) return;
             await fb.deleteDoc(fb.doc(db, 'editors', e.id)); await loadAll();
           }, 'danger')]))));
  }
}

// Editors can not change their own password. The owner sets a new one here.
// A browser page can not change another person's password, so this makes a fresh login for the same username
// (PAL3 -> login version 2, 3, ...), moves the editor's profile to it, and the old login stops working.
async function resetPassword(e) {
  const password = await ask({ title: 'RESET PASSWORD · ' + e.username, label: 'New password (8+ characters, change it if you like)', value: randomPassword(), ok: 'Reset' });
  if(password === null) return;
  if(password.length < 8) return say('Password needs at least 8 characters.', true);
  const p = cleanProgram({ faculty: e.faculty, year: e.year, field: e.field });
  await makeAccount(e.username, password, p, e.note || '', !!e.active);   // new login first: if it fails nothing is lost
  await fb.deleteDoc(fb.doc(db, 'editors', e.id));
  await loadAll(); renderCreds();
  say(`New password set for ${e.username}. Copy the login message below and send it. The old password no longer works.`);
}

async function createAccount() {
  const username = $('n-name').value.trim().toUpperCase(), password = $('n-password').value;
  if(!/^[A-Z0-9_-]{2,20}$/.test(username)) return say('Username: 2 to 20 letters, digits, - or _ .', true);
  if(password.length < 8) return say('Password needs at least 8 characters. Use Generate.', true);
  if(editors.some(e => e.username === username)) return say(`${username} is already in the accounts list. Pick another username, or restore it in the list.`, true);
  const p = cleanProgram({ faculty: nFaculty.value, year: nLevel.value, field: $('n-field').value });
  await makeAccount(username, password, p, cleanText($('n-note').value, 80));
  $('new-account').reset(); nFaculty.set(''); nLevel.set(1);
  await loadAll();
  renderCreds();
  say(`Account ${username} created. Copy the login message below to the class chief now.`);
}

// accounts.csv: export, edit anywhere, import back
function downloadAccounts() {
  const head = ['username', 'faculty', 'level', 'field', 'note', 'active', 'password'];
  const rows = [...editors].sort((a, b) => String(a.username).localeCompare(b.username))
    .map(e => [e.username, e.faculty, level(e.year), e.field, e.note || '', e.active ? 'yes' : 'no', '']);
  saveFile('accounts.csv', csvText([head, ...rows]), 'text/csv');
}

function planImport(text) {
  const [head = [], ...body] = parseCsv(text);
  const col = name => head.findIndex(h => h.trim().toLowerCase() === name);
  const idx = Object.fromEntries(['username', 'faculty', 'level', 'field', 'note', 'active', 'password'].map(k => [k, col(k)]));
  if(idx.username < 0 || idx.level < 0) throw new Error('The file needs at least the columns username and level.');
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
    const note = cleanText(get('note'), 80);
    const active = !/^(no|n|false|0|off)$/i.test(get('active'));
    const existing = editors.find(e => e.username === username);
    if(existing) {
      const same = existing.faculty === p.faculty && existing.year === p.year && existing.field === p.field && (existing.note || '') === note && !!existing.active === active;
      if(same) plan.same++; else plan.update.push({ id: existing.id, username, p, note, active, before: existing });
    } else {
      const password = get('password');
      if(password && password.length < 8) return skip('password needs 8+ characters (or leave it empty to generate one)');
      plan.create.push({ username, p, note, active, password: password || randomPassword(), generated: !password });
    }
  });
  return plan;
}

function showImportPreview(plan) {
  importPlan = plan;
  const box = $('import-preview');
  box.hidden = false; box.textContent = '';
  const where = p => `${p.faculty || '—'} · ${level(p.year)}${p.field ? ' · ' + p.field : ''}`;
  const list = (title, items) => items.length ? [el('b', { textContent: title }), el('ul', { style: 'margin:4px 0 8px 20px' }, ...items.map(x => el('li', { textContent: x })))] : [];
  box.append(
    el('p', { textContent: `${plan.create.length} to create, ${plan.update.length} to update, ${plan.same} unchanged, ${plan.skipped.length} skipped.` }),
    ...list('Create', plan.create.map(c => `${c.username}: ${where(c.p)}${c.active ? '' : ' (no access)'}${c.generated ? ', password generated' : ''}`)),
    ...list('Update', plan.update.map(u => `${u.username}: ${where(u.before)}  →  ${where(u.p)}${u.active ? '' : ' (no access)'}`)),
    ...list('Skipped', plan.skipped));
  const row = el('div', { className: 'row' });
  if(plan.create.length || plan.update.length) row.append(button('Apply these changes', applyImport, 'main'));
  row.append(button('Cancel', async () => { importPlan = null; box.hidden = true; }));
  box.append(row);
}

async function applyImport() {
  const plan = importPlan; importPlan = null;
  let made = 0, updated = 0;
  const problems = [];
  for(const u of plan.update) {
    await fb.updateDoc(fb.doc(db, 'editors', u.id), { faculty: u.p.faculty, year: u.p.year, field: u.p.field, note: u.note, active: u.active });
    updated++;
  }
  for(const c of plan.create) {
    try { await makeAccount(c.username, c.password, c.p, c.note, c.active); made++; }
    catch(e) { problems.push(`${c.username}: ${e.message}`); }
  }
  $('import-preview').hidden = true;
  await loadAll(); renderCreds();
  say(`Accounts file applied: ${made} created, ${updated} updated${problems.length ? ', problems: ' + problems.join('; ') : ''}.` + (made ? ' Copy the new logins below.' : ''), problems.length > 0);
}

function downloadCreds() {
  const head = ['username', 'password', 'faculty', 'level', 'field', 'note', 'created'];
  saveFile(`gradex-credentials-${new Date().toISOString().slice(0, 10)}.csv`, csvText([head, ...sessionCreds.map(c => head.map(k => c[k]))]), 'text/csv');
  credsSaved = true;
}

// ---- Programs ----
function programRows() {
  const liveBy = {}; for(const r of liveList) liveBy[idOf(cleanProgram(r))] = r;
  const fileBy = {}; for(const p of exportApproved(typeof APPROVED_CATALOG !== 'undefined' ? APPROVED_CATALOG : [])) fileBy[idOf(p)] = p;
  return Object.entries(catalog).map(([id, p]) => {
    const raw = liveBy[id];
    return { id, p, raw, source: raw ? 'Live' : fileBy[id] ? 'File' : 'Built-in',
      by: raw?.submittedByName || (raw ? '' : ''), at: raw?.approvedAt };
  });
}

function renderPrograms() {
  const rows = programRows();
  const sel = $('pr-faculty'), keep = sel.value;
  sel.textContent = '';
  sel.append(el('option', { value: '', textContent: 'All faculties' }), ...uniq(rows.map(r => r.p.faculty)).sort().map(f => el('option', { value: f, textContent: f })));
  sel.value = [...sel.options].some(o => o.value === keep) ? keep : '';
  const q = $('pr-search').value.trim().toLowerCase(), src = $('pr-source').value;
  const shown = rows.filter(r => (!sel.value || r.p.faculty === sel.value) && (!src || r.source === src)
    && (!q || [place(r.p), r.by].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => a.p.faculty.localeCompare(b.p.faculty) || a.p.year - b.p.year || a.p.field.localeCompare(b.p.field) || a.p.subfield.localeCompare(b.p.subfield) || a.p.semester - b.p.semester);
  $('pr-summary').textContent = `${shown.length} of ${rows.length} programs`;
  const body = $('programs');
  body.textContent = '';
  const cls = { Live: 'live', File: 'file', 'Built-in': 'built' };
  for(const r of shown) {
    const p = r.p;
    body.append(el('tr', {},
      el('td', {}, el('span', { className: 'tag ' + cls[r.source], textContent: r.source })),
      el('td', { textContent: p.faculty }), el('td', { textContent: level(p.year) }), el('td', { textContent: p.field || '—' }), el('td', { textContent: p.subfield || '—' }),
      el('td', { textContent: p.semester }), el('td', { textContent: p.modules.length }), el('td', { textContent: p.modules.reduce((a, m) => a + m.coeff, 0) }),
      el('td', { textContent: r.by || '—' }), el('td', { textContent: when(r.at) }),
      el('td', {}, ...(r.raw ? [button('History', () => showHistory(r)),
        button('Unpublish', async () => {
          if(!confirm(`Unpublish ${place(p)}? Students go back to the file or built-in version, if there is one.`)) return;
          await fb.deleteDoc(fb.doc(db, 'published', r.raw.id)); await loadAll(); say('Unpublished.');
        }, 'danger')] : []))));
  }
  if(!shown.length) body.append(el('tr', {}, el('td', { colSpan: 11, className: 'wrap', textContent: 'No program matches.' })));
}

async function showHistory(r) {
  const items = (await readList(fb, db, 'published', r.raw.id, 'history')).sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  const body = el('div', { className: 'plist' });
  if(!items.length) body.append(el('p', { className: 'hint', textContent: 'No older versions yet. A version is kept each time this program is replaced.' }));
  const dlg = showDialog('HISTORY · ' + place(r.p), body);
  for(const h of items) {
    const hp = cleanProgram(h);
    body.append(el('div', { className: 'pitem' },
      el('span', { className: 't', textContent: `${ago(h.savedAt)} · ${hp.modules.length} modules, Σ ${hp.modules.reduce((a, m) => a + m.coeff, 0)}${h.submittedByName ? ' · by ' + h.submittedByName : ''}` }),
      button('Restore', async () => {
        const current = liveList.find(x => x.id === r.raw.id) || null;
        await publishBatch(fb, db, r.id, hp, { submittedBy: h.submittedBy ?? '', submittedByName: h.submittedByName ?? '' }, current).commit();
        dlg.close(); await loadAll(); say('Restored that version. The one it replaced is in the history too.');
      }, 'main')));
  }
}

// ---- Faculties ----
function renderFaculties() {
  const body = $('faculties');
  body.textContent = '';
  const names = editorFaculties();
  for(const name of names) {
    const count = Object.values(catalog).filter(p => p.faculty === name).length;
    const reg = registry.find(r => r.name.toLowerCase() === name.toLowerCase());
    body.append(el('tr', {}, el('td', {}, el('b', { textContent: name })), el('td', { textContent: count }),
      el('td', { textContent: reg ? (editors.find(e => e.id === reg.createdBy)?.username || 'owner') : '—' }),
      el('td', {}, ...(reg ? [button('Remove name', async () => {
        if(!confirm(count ? `${name} still has ${count} program(s), so it stays in the list while they exist. Remove the saved name anyway?` : `Remove ${name} from the list?`)) return;
        await fb.deleteDoc(fb.doc(db, 'faculties', reg.id)); await loadAll();
      }, 'danger')] : []))));
  }
  if(!names.length) body.append(el('tr', {}, el('td', { colSpan: 4, textContent: 'No faculties yet.' })));
}

// ---- Catalog file ----
function renderCatalogFile() {
  const saved = exportApproved(typeof APPROVED_CATALOG !== 'undefined' ? APPROVED_CATALOG : []);
  const d = approvedDiff(lastLive, saved), n = d.added.length + d.changed.length + d.removed.length;
  $('file-status').textContent = n
    ? `approved-catalog.js is out of date: ${d.added.length} new, ${d.changed.length} changed, ${d.removed.length} removed compared with what is live.`
    : `approved-catalog.js matches what is live (${saved.length} program${saved.length === 1 ? '' : 's'}). Nothing to do.`;
  $('file-status').className = n ? 'warn-t' : 'good-t';
  $('file-changes').textContent = '';
  $('file-changes').append(...[['+ new', d.added], ['~ changed', d.changed], ['− removed from file', d.removed]]
    .flatMap(([tag, items]) => items.map(p => el('li', { textContent: `${tag}: ${place(p)}` }))));
}

// ---- Reports ----
const KINDS = {
  report:     { label: 'Reports',     icon: '⚠', color: 'var(--red)' },
  suggestion: { label: 'Suggestions', icon: '💡', color: 'var(--yellow)' },
  other:      { label: 'Other',       icon: '💬', color: 'var(--blue)' },
};
const rf = { kind: 'all', status: 'all', faculty: '', sort: 'new', text: '' };
const placeOf = r => r.faculty ? [r.faculty, level(r.year), r.field, r.subfield, 'Semester ' + r.semester].filter(Boolean).join(' · ') : 'General (no semester chosen)';

function renderReports() {
  if(!reportsLoaded) {
    $('r-stats').textContent = ''; $('r-kind').textContent = ''; $('r-status').textContent = ''; $('r-list').textContent = '';
    $('r-summary').textContent = '';
    $('r-list').append(el('div', { className: 'empty' }, el('b', { textContent: 'Reports not available' }), 'Publish the new firestore.rules (see SETUP.md), then press Refresh.'));
    return;
  }
  const count = test => reports.filter(test).length, fresh = r => r.status === 'new';
  const chip = (group, value, text, n) => el('button', { type: 'button', className: 'pill' + (rf[group] === value ? ' on' : ''), onclick: () => { rf[group] = value; renderReports(); } }, text, el('i', { textContent: ' ' + n, style: 'opacity:.6;font-style:normal' }));
  const stat = (label, n, on, apply, color) => {
    const b = el('button', { type: 'button', className: 'stat' + (on ? ' on' : ''), onclick: () => { Object.assign(rf, { kind: 'all', status: 'all' }, apply); renderReports(); } },
      el('b', { textContent: n }), el('span', { textContent: label }));
    if(color) b.style.setProperty('--accent', color);
    return b;
  };
  $('r-stats').textContent = '';
  $('r-stats').append(stat('Total', reports.length, rf.kind === 'all' && rf.status === 'all', {}), stat('New', count(fresh), rf.status === 'new' && rf.kind === 'all', { status: 'new' }),
    ...Object.entries(KINDS).map(([k, m]) => stat(m.label, count(r => r.kind === k), rf.kind === k && rf.status === 'all', { kind: k }, m.color)));
  $('r-kind').textContent = ''; $('r-kind').append(chip('kind', 'all', 'All types', reports.length), ...Object.entries(KINDS).map(([k, m]) => chip('kind', k, `${m.icon} ${m.label}`, count(r => r.kind === k))));
  $('r-status').textContent = ''; $('r-status').append(chip('status', 'all', 'Any status', reports.length), chip('status', 'new', 'New', count(fresh)), chip('status', 'resolved', 'Resolved', count(r => !fresh(r))));
  const faculties = uniq(reports.map(r => r.faculty).filter(Boolean)).sort();
  $('r-faculty').textContent = '';
  $('r-faculty').append(el('option', { value: '', textContent: 'All faculties' }), ...faculties.map(f => el('option', { value: f, textContent: f })));
  if(!faculties.includes(rf.faculty)) rf.faculty = '';
  $('r-faculty').value = rf.faculty; $('r-sort').value = rf.sort;
  const text = rf.text.toLowerCase();
  const shown = reports.filter(r => (rf.kind === 'all' || r.kind === rf.kind) && (rf.status === 'all' || (rf.status === 'new') === fresh(r))
      && (!rf.faculty || r.faculty === rf.faculty) && (!text || [r.message, r.module, r.contact, placeOf(r), r.source === 'telegram' ? '#telegram ' + (r.tgUsername || '') + ' ' + (r.tgName || '') : ''].join(' ').toLowerCase().includes(text)))
    .sort((a, b) => rf.sort === 'old' ? millis(a.createdAt) - millis(b.createdAt) : millis(b.createdAt) - millis(a.createdAt));
  $('r-summary').textContent = `${shown.length} of ${reports.length} shown`;
  $('r-list').textContent = '';
  if(!shown.length) { $('r-list').append(el('div', { className: 'empty' }, el('b', { textContent: reports.length ? 'Nothing matches' : 'No reports yet' }), reports.length ? 'Try removing a filter.' : 'Reports and suggestions from the calculator will appear here.')); return; }
  $('r-list').append(...shown.map(reportCard));
}

// A report that came from the Telegram bot: #Telegram, @username (or name) and the profile picture
function telegramSender(r) {
  const photo = typeof r.tgPhoto === 'string' && /^[A-Za-z0-9+/=]{20,}$/.test(r.tgPhoto) ? r.tgPhoto : '';   // only plain base64 becomes an image
  const who = r.tgUsername ? '@' + r.tgUsername : (r.tgName || 'Unknown');
  return el('div', { className: 'tg' },
    ...(photo ? [el('img', { src: 'data:image/jpeg;base64,' + photo, alt: '', width: 40, height: 40 })] : []),
    el('div', {}, el('b', { textContent: who }), ...(r.tgUsername && r.tgName ? [el('span', { className: 'hint', textContent: ' · ' + r.tgName })] : [])),
    el('span', { className: 'badge kind', textContent: '#TELEGRAM', style: '--accent: var(--cyan)' }));
}

function reportCard(r) {
  const kind = KINDS[r.kind] || KINDS.other, isNew = r.status === 'new';
  const setStatus = status => run(async () => { await fb.updateDoc(fb.doc(db, 'reports', r.id), { status }); r.status = status; renderAll(); });
  const card = el('article', { className: 'report' + (isNew ? '' : ' resolved') },
    el('div', { className: 'tp' },
      el('span', { className: 'badge kind', textContent: `${kind.icon} ${kind.label.replace(/s$/, '')}`.toUpperCase() }),
      el('span', { className: 'badge ' + (isNew ? 'new' : 'done'), textContent: isNew ? 'NEW' : 'RESOLVED' }),
      el('span', { className: 'when', textContent: ago(millis(r.createdAt)) || 'just now', title: millis(r.createdAt) ? new Date(millis(r.createdAt)).toLocaleString() : '' })),
    ...(r.source === 'telegram' ? [telegramSender(r)] : []),
    el('div', { className: 'where' }, placeOf(r), ...(r.module ? [el('span', { className: 'chipm', textContent: r.module })] : [])),
    el('p', { className: 'text', textContent: r.message, dir: 'auto' }),
    ...(r.contact ? [el('p', { className: 'contact hint' }, 'Contact: ', el('b', { textContent: r.contact }))] : []),
    el('div', { className: 'row' },
      el('button', { type: 'button', className: 'btn small', textContent: isNew ? '✓ Mark resolved' : '↺ Reopen', onclick: () => setStatus(isNew ? 'resolved' : 'new') }),
      el('button', { type: 'button', className: 'btn small danger', textContent: 'Delete', onclick: () => {
        if(!confirm('Delete this report for good?')) return;
        run(async () => { await fb.deleteDoc(fb.doc(db, 'reports', r.id)); reports = reports.filter(x => x.id !== r.id); renderAll(); });
      } })));
  card.dataset.kind = r.kind;
  return card;
}

// ---- sign-in and start ----
async function enter(u) {
  user = u;
  for(const id of ['login', 'app', 'who', 'logout', 'change-pw']) $(id).hidden = true;
  if(!u) { $('login').hidden = false; return; }
  $('who').textContent = loginName(u.email); $('who').hidden = false; $('logout').hidden = false;
  if(!(await readDoc(fb, db, 'owners', u.uid))) { say('This page is for the owner only. Editors use the Editor page.', true); return; }
  say('');
  $('change-pw').hidden = false;
  $('app').hidden = false;
  if(!nFaculty) buildCreateForm();
  showTab(location.hash.slice(1));
  await loadAll();
}

function buildCreateForm() {
  nFaculty = combo($('n-faculty'), { placeholder: 'Choose or type a faculty', options: editorFaculties, other: 'Other (type a new faculty name)' });
  nLevel = pills($('n-level'), () => [1, 2, 3, 4, 5].map(y => [y, level(y)]));
  nLevel.set(1);
}

async function start() {
  if(!window.GRADEX_FIREBASE) { $('not-configured').hidden = false; return; }
  ({ fb, auth, db } = await connect());
  fb.onAuthStateChanged(auth, u => run(() => enter(u)));
}

$('login').onsubmit = e => {
  e.preventDefault(); say('');
  run(async () => {
    try { await fb.signInWithEmailAndPassword(auth, await emailFor(fb, db, $('username').value), $('password').value); }
    catch(err) { if(err.code !== 'auth/invalid-credential') throw err; say('Wrong username or password.', true); }
  });
};
$('logout').onclick = () => run(async () => { say(''); $('login').reset(); await fb.signOut(auth); });
$('new-account').onsubmit = e => { e.preventDefault(); say(''); run(createAccount); };
$('n-name').oninput = () => { if(!$('n-field').dataset.touched) $('n-field').value = $('n-name').value.replace(/\d+$/, '').toUpperCase(); };  // PAL3 -> field PAL
$('n-field').oninput = () => { $('n-field').dataset.touched = '1'; };
$('gen-password').onclick = () => { $('n-password').value = randomPassword(); };
$('dl-creds').onclick = downloadCreds;
$('change-pw').onclick = () => run(async () => {
  const next = await ask({ title: 'CHANGE MY PASSWORD', label: 'New password (8+ characters)', type: 'password', ok: 'Change' });
  if(next === null) return;
  if(next.length < 8) return say('Password needs at least 8 characters.', true);
  try { await fb.updatePassword(auth.currentUser, next); say('Your password was changed.'); }
  catch(err) { if(err.code !== 'auth/requires-recent-login') throw err; say('For safety, sign out, sign in again, then change the password.', true); }
});
$('dl-accounts').onclick = downloadAccounts;
$('acc-search').oninput = renderAccounts;
$('pick-accounts').onclick = () => $('import-accounts').click();
$('import-accounts').onchange = e => run(async () => {
  const file = e.target.files[0]; e.target.value = '';
  if(!file) return;
  say(''); showImportPreview(planImport(await file.text()));
});
$('dl-approved').onclick = () => saveFile('approved-catalog.js', approvedFileText(lastLive), 'text/javascript');
for(const id of ['pr-search', 'pr-faculty', 'pr-source']) $(id).oninput = renderPrograms;
$('pr-refresh').onclick = () => run(loadAll);
$('r-refresh').onclick = () => run(loadAll);
$('r-faculty').onchange = e => { rf.faculty = e.target.value; renderReports(); };
$('r-sort').onchange = e => { rf.sort = e.target.value; renderReports(); };
$('r-search').oninput = e => { rf.text = e.target.value.trim(); renderReports(); };
$('add-faculty').onsubmit = e => {
  e.preventDefault();
  run(async () => {
    const name = canon(editorFaculties(), cleanName($('fac-name').value));
    if(!name) return;
    if(editorFaculties().some(f => f.toLowerCase() === name.toLowerCase())) return say(`${name} is already in the list.`, true);
    await rememberFaculty(fb, db, name, user.uid, []);
    $('fac-name').value = '';
    await loadAll(); say(`${name} added.`);
  });
};
window.addEventListener('beforeunload', e => { if(!credsSaved) e.preventDefault(); });

run(start);
