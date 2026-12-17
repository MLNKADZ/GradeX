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
const place = p => `${p.faculty} · ${level(p.year)}${p.field ? ' · ' + p.field : ''}${p.semester ? ' · Semester ' + p.semester : ''}`;
const describe = m => `${m.emoji} ${m.labelEn} / ${m.labelAr}: coeff ${m.coeff}, ` + (m.hasTd
  ? `${m.hasBothTd ? 'TD + TP' : 'TD/TP'} ${Math.round(m.tdWeight * 100)}%` : 'exam only');

let auth, db, fb, user, owner = false, mine = null, catalog = {};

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
  for(const id of ['faculty', 'year', 'field']) {
    $('f-' + id).disabled = !owner;
    if(!owner) $('f-' + id).value = mine[id];
    else if(!$('f-year').dataset.ready) $('f-' + id).value = { faculty: 'SNV', year: 1, field: '' }[id];
  }
  if(!$('f-year').dataset.ready) $('f-semester').value = 2 * $('f-year').value - 1;
  $('f-year').dataset.ready = '1';
  $('save').textContent = owner ? 'Publish now' : 'Send for approval';
  await loadSemester();
  if(owner) await loadOwner();
}

function target() {
  return cleanProgram({ faculty: $('f-faculty').value, year: $('f-year').value,
    field: $('f-field').value, semester: $('f-semester').value });
}

// Start from the editor's pending version if there is one, else from what students see now
async function loadSemester() {
  const t = target();
  let source = catalog[programId(t.faculty, t.year, t.field, t.semester)];
  let note = source ? 'These are the modules students see now.' : 'Nothing published for this semester yet.';
  if(!owner) {
    const sent = await read('submissions', `${user.uid}_${t.semester}`);
    if(sent && place(sent) === place(t)) {
      source = cleanProgram(sent);
      note = sent.status === 'rejected' ? `Rejected: ${sent.reason || 'no reason given'}. Fix it and send it again.`
        : 'Waiting for approval. You can still change it and send it again.';
    }
  }
  $('form-note').textContent = note;
  $('rows').textContent = '';
  (source?.modules || [{}]).forEach(addRow);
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
    el('button', { type: 'button', textContent: 'Remove', onclick: () => row.remove() }));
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
  if(!t.modules.length || t.modules.length !== rows.length) return say('Give every module a name, or remove the empty row.', true);
  if(owner) {
    await fb.setDoc(fb.doc(db, 'published', programId(t.faculty, t.year, t.field, t.semester)), t);
    await load();
    say('Published. Students see it now.');
  } else {
    await fb.setDoc(fb.doc(db, 'submissions', `${user.uid}_${t.semester}`),
      { ...t, uid: user.uid, email: user.email, status: 'pending' });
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

  fill('pending', subs.filter(s => s.status === 'pending').map(s => {
    const p = cleanProgram(s);
    const id = programId(p.faculty, p.year, p.field, p.semester);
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
        say('Approved and published.');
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
      : [button('Restore access', () => setActive(e.id, true)), button('Delete from list', () => remove('editors', e.id))]))),
    'No accounts yet.');

  fill('live', published.map(p => el('div', { className: 'card' },
    el('div', { textContent: place(p) }),
    button('Unpublish', async () => { if(confirm(`Unpublish ${place(p)}?`)) await remove('published', p.id); }))),
    'Only the built-in modules are live.');
}

// A second Firebase instance creates the account, so the owner stays signed in
let creator;
async function createAccount() {
  const username = $('n-name').value.trim().toUpperCase(), password = $('n-password').value;
  const p = cleanProgram({ faculty: $('n-faculty').value, year: $('n-year').value, field: $('n-field').value });
  if(!creator) {
    const app = await import(FIREBASE_SDK + 'firebase-app.js');
    creator = fb.initializeAuth(app.initializeApp(window.GRADEX_FIREBASE, 'creator'), { persistence: fb.inMemoryPersistence });
  }
  let made;
  try { made = await fb.createUserWithEmailAndPassword(creator, loginEmail(username), password); }
  catch(e) {
    if(e.code === 'auth/email-already-in-use') return say(`${username} already exists. Pick another username, or restore it below.`, true);
    throw e;
  }
  await fb.setDoc(fb.doc(db, 'editors', made.user.uid), { username, faculty: p.faculty, year: p.year, field: p.field, active: true });
  await fb.signOut(creator);
  $('new-account').reset();
  await load();
  say(`Account created. Username: ${username}  Password: ${password}  (copy it now, it is not shown again)`);
}

$('login').onsubmit = e => {
  e.preventDefault(); say('');
  run(async () => {
    try { await fb.signInWithEmailAndPassword(auth, loginEmail($('username').value.trim()), $('password').value); }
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
$('add-row').onclick = () => addRow();
$('save').onclick = () => run(async () => { say(''); await save(); });
for(const id of ['f-faculty', 'f-year', 'f-field', 'f-semester']) $(id).onchange = () => run(loadSemester);

run(start);
