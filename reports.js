// Owner-only page: read, filter and close reports and suggestions sent from the calculator
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const KINDS = {
  report:     { label: 'Reports',     icon: '⚠', color: 'var(--red)' },
  suggestion: { label: 'Suggestions', icon: '💡', color: 'var(--yellow)' },
  other:      { label: 'Other',       icon: '💬', color: 'var(--blue)' },
};
const level = y => y > 3 ? `M${y - 3}` : `L${y}`;
const placeOf = r => r.faculty
  ? [r.faculty, level(r.year), r.field, r.subfield, 'Semester ' + r.semester].filter(Boolean).join(' · ')
  : 'General (no semester chosen)';
const millis = r => r.createdAt?.toMillis?.() ?? 0;

let fb, auth, db, reports = [];
const filter = { kind: 'all', status: 'all', faculty: '', sort: 'new', text: '' };

function say(text, bad = false) { $('msg').textContent = text; $('msg').className = bad ? 'bad' : ''; $('msg').hidden = !text; }
async function run(task) {
  try { await task(); }
  catch(e) { console.error(e); say(e.code === 'permission-denied' ? 'You do not have permission to read the reports. Check that the new rules are published.' : e.message, true); }
}

async function start() {
  if(!window.GRADEX_FIREBASE) { $('not-configured').hidden = false; return; }
  const [app, a, f] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${FIREBASE_SDK}firebase-${n}.js`)));
  fb = { ...a, ...f };
  const instance = app.initializeApp(window.GRADEX_FIREBASE);
  auth = a.getAuth(instance);
  db = f.getFirestore(instance);
  a.onAuthStateChanged(auth, user => run(() => enter(user)));
}

async function enter(user) {
  $('login').hidden = !!user; $('board').hidden = true; $('logout').hidden = !user; $('who').hidden = !user;
  if(!user) return;
  $('who').textContent = loginName(user.email);
  const isOwner = (await fb.getDoc(fb.doc(db, 'owners', user.uid))).exists();
  if(!isOwner) { say('This page is for the owner only.', true); return; }
  say('');
  $('board').hidden = false;
  await refresh();
}

async function refresh() {
  reports = (await fb.getDocs(fb.collection(db, 'reports'))).docs.map(d => ({ id: d.id, ...d.data() }));
  render();
}

const count = test => reports.filter(test).length;

function chip(group, value, text, n) {
  return el('button', { type: 'button', className: 'chip' + (filter[group] === value ? ' on' : ''),
    onclick: () => { filter[group] = value; render(); } }, text, el('i', { textContent: n }));
}

function render() {
  // stat cards double as quick filters
  $('stats').textContent = '';
  const stat = (label, n, on, apply) => el('button', { type: 'button', className: 'stat' + (on ? ' on' : ''),
    onclick: () => { Object.assign(filter, { kind: 'all', status: 'all' }, apply); render(); } },
    el('b', { textContent: n }), el('span', { textContent: label }));
  const fresh = r => r.status === 'new';
  $('stats').append(
    stat('Total', reports.length, filter.kind === 'all' && filter.status === 'all', {}),
    stat('New', count(fresh), filter.status === 'new' && filter.kind === 'all', { status: 'new' }),
    ...Object.entries(KINDS).map(([k, m]) => {
      const s = stat(m.label, count(r => r.kind === k), filter.kind === k && filter.status === 'all', { kind: k });
      s.style.setProperty('--accent', m.color);
      return s;
    }));

  $('f-kind').textContent = '';
  $('f-kind').append(chip('kind', 'all', 'All types', reports.length),
    ...Object.entries(KINDS).map(([k, m]) => chip('kind', k, `${m.icon} ${m.label}`, count(r => r.kind === k))));
  $('f-status').textContent = '';
  $('f-status').append(chip('status', 'all', 'Any status', reports.length),
    chip('status', 'new', 'New', count(fresh)), chip('status', 'resolved', 'Resolved', count(r => !fresh(r))));

  const faculties = [...new Set(reports.map(r => r.faculty).filter(Boolean))].sort();
  $('f-faculty').textContent = '';
  $('f-faculty').append(el('option', { value: '', textContent: 'All faculties' }), ...faculties.map(f => el('option', { value: f, textContent: f })));
  if(!faculties.includes(filter.faculty)) filter.faculty = '';
  $('f-faculty').value = filter.faculty;
  $('f-sort').value = filter.sort;

  const text = filter.text.toLowerCase();
  const shown = reports
    .filter(r => (filter.kind === 'all' || r.kind === filter.kind)
      && (filter.status === 'all' || (filter.status === 'new') === fresh(r))
      && (!filter.faculty || r.faculty === filter.faculty)
      && (!text || [r.message, r.module, r.contact, placeOf(r)].join(' ').toLowerCase().includes(text)))
    .sort((a, b) => filter.sort === 'old' ? millis(a) - millis(b) : millis(b) - millis(a));

  $('summary').textContent = `${shown.length} of ${reports.length} shown`;
  $('list').textContent = '';
  if(!shown.length) {
    $('list').append(el('div', { className: 'empty' }, el('b', { textContent: reports.length ? 'Nothing matches' : 'No reports yet' }),
      reports.length ? 'Try removing a filter.' : 'Reports and suggestions from the calculator will appear here.'));
    return;
  }
  $('list').append(...shown.map(card));
}

const ago = ms => {
  if(!ms) return 'just now';
  const mins = Math.round((Date.now() - ms) / 60000), f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if(mins < 60) return f.format(-Math.max(mins, 0), 'minute');
  if(mins < 1440) return f.format(-Math.round(mins / 60), 'hour');
  return f.format(-Math.round(mins / 1440), 'day');
};

function card(r) {
  const kind = KINDS[r.kind] || KINDS.other, isNew = r.status === 'new';
  const setStatus = status => run(async () => {
    await fb.updateDoc(fb.doc(db, 'reports', r.id), { status });
    r.status = status; render();
  });
  return el('article', { className: 'report' + (isNew ? '' : ' resolved') },
    el('div', { className: 'top' },
      el('span', { className: 'badge kind', textContent: `${kind.icon} ${(kind.label).replace(/s$/, '')}`.toUpperCase() }),
      el('span', { className: 'badge ' + (isNew ? 'state-new' : 'state-resolved'), textContent: isNew ? 'NEW' : 'RESOLVED' }),
      el('span', { className: 'when', textContent: ago(millis(r)), title: millis(r) ? new Date(millis(r)).toLocaleString() : '' })),
    el('div', { className: 'where' }, placeOf(r), ...(r.module ? [el('span', { className: 'mod', textContent: r.module })] : [])),
    el('p', { className: 'text', textContent: r.message, dir: 'auto' }),
    ...(r.contact ? [el('p', { className: 'contact' }, 'Contact: ', el('b', { textContent: r.contact }))] : []),
    el('div', { className: 'actions' },
      el('button', { type: 'button', className: 'btn', textContent: isNew ? '✓ Mark resolved' : '↺ Reopen', onclick: () => setStatus(isNew ? 'resolved' : 'new') }),
      el('button', { type: 'button', className: 'btn del', textContent: 'Delete', onclick: () => {
        if(!confirm('Delete this report for good?')) return;
        run(async () => { await fb.deleteDoc(fb.doc(db, 'reports', r.id)); reports = reports.filter(x => x.id !== r.id); render(); });
      } })));
}

$('login').onsubmit = e => {
  e.preventDefault(); say('');
  run(async () => {
    try { await fb.signInWithEmailAndPassword(auth, await emailFor(fb, db, $('username').value), $('password').value); }
    catch(err) { if(err.code !== 'auth/invalid-credential') throw err; say('Wrong username or password.', true); }
  });
};
$('logout').onclick = () => run(async () => { say(''); $('login').reset(); reports = []; await fb.signOut(auth); });
$('refresh').onclick = () => run(refresh);
$('f-faculty').onchange = e => { filter.faculty = e.target.value; render(); };
$('f-sort').onchange = e => { filter.sort = e.target.value; render(); };
$('f-search').oninput = e => { filter.text = e.target.value.trim(); render(); };

run(start);
