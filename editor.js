// Editors: choose where the modules go, edit them, send them for approval (the owner publishes directly)
setStrings({
  en: {
    subtitle: 'MODULE EDITOR', back: 'Calculator', admin: 'Admin', changePw: 'Password', logout: 'Sign out',
    signIn: 'EDITOR SIGN-IN', username: 'Username', password: 'Password', signInBtn: 'Sign in',
    noAccount: 'No account? Ask the owner for your username and password.',
    notConfigured: 'Editor accounts are not set up yet.', noAccess: 'This account has no editor access. Ask the owner.',
    where: '1 · Where do the modules go?', faculty: 'Faculty', field: 'Field', subfield: 'Sub-field (optional)', level: 'Level', semester: 'Semester',
    modules: '2 · Modules', addModule: '+ Add module', pasteList: 'Paste a list', copyFrom: 'Copy from…', preview: 'Preview',
    mine: 'My programs', send: 'Send for approval', publish: 'Publish now',
    phFaculty: 'Choose or type a faculty', phField: 'Choose or type a field', phSub: 'Choose or type a sub-field',
    otherFaculty: 'Other (type a new faculty name)', otherField: 'Other (type a new field)', otherSub: 'Other (type a sub-field)',
    newFaculty: 'New faculty name: it appears for students only after the owner approves it.',
    semesterN: 'Semester {0}', studentsSee: 'Students will see:', anyFaculty: 'faculty', nofield: '(no field)',
    stLive: 'Live: students see {0} modules here', stNone: 'Nothing is published here yet', stPending: 'Waiting for the owner to approve',
    stRejected: 'Rejected: {0}', stDraft: 'Your unsent draft was restored', noReason: 'no reason given',
    modName: 'Module name', modAr: 'الاسم بالعربية', coeff: 'Coefficient', weightLbl: 'TD/TP %',
    tTd: 'TD/TP + exam', tBoth: 'TD + TP + exam', tExam: 'Exam only',
    up: 'Move up', down: 'Move down', dup: 'Duplicate', del: 'Delete',
    total: 'Total coefficient', count: 'Modules', noModules: 'Add at least one module.', emptyNames: '{0} module(s) have no name.',
    dupNames: 'Two modules share a name: {0}', tooMany: 'At most 20 modules.',
    removed: 'Module removed', undo: 'Undo',
    pasteTitle: 'PASTE A LIST', pasteLbl: 'One module per line', pasteHint: 'Format: Name | Arabic name, coefficient, type. Type is td, both or exam. Only the name is required.',
    pasteEx: 'Genetics | الوراثة, 3, td\nEnglish, 1, exam', add: 'Add', cancel: 'Cancel', close: 'Close', copy: 'Copy modules',
    copyTitle: 'COPY FROM ANOTHER PROGRAM', copyLbl: 'Program', copied: 'Modules copied. Check the coefficients.', pasted: '{0} module(s) added',
    previewTitle: 'PREVIEW', nothingToPreview: 'Nothing to preview yet.',
    sent: 'Sent. Students see it once the owner approves it.', published: 'Published. Students see it now.',
    needFaculty: 'Choose or type a faculty.', needMod: 'Add at least one module.', needNames: 'Give every module a name, or delete the empty card.',
    sending: 'Sending…', none: 'No programs yet. Send your first one and it will appear here.',
    stLiveTag: 'Live', stPendingTag: 'Waiting', stRejectedTag: 'Rejected', wrong: 'Wrong username or password.',
    newPw: 'New password', newPwTitle: 'CHANGE PASSWORD', pwShort: 'Use at least 8 characters.', pwDone: 'Password changed.', pwRelogin: 'Sign out, sign in again, then change it.',
    ok: 'OK', permission: 'You do not have permission to do that.', loadFail: 'Could not load. Check your connection.',
  },
  ar: {
    subtitle: 'محرر المقاييس', back: 'الحاسبة', admin: 'الإدارة', changePw: 'كلمة المرور', logout: 'خروج',
    signIn: 'دخول المحرر', username: 'اسم المستخدم', password: 'كلمة المرور', signInBtn: 'دخول',
    noAccount: 'ليس لديك حساب؟ اطلب اسم المستخدم وكلمة المرور من المالك.',
    notConfigured: 'حسابات المحررين غير مفعّلة بعد.', noAccess: 'هذا الحساب لا يملك صلاحية التحرير. اتصل بالمالك.',
    where: '1 · أين تذهب المقاييس؟', faculty: 'الكلية', field: 'الشعبة', subfield: 'التخصص (اختياري)', level: 'المستوى', semester: 'السداسي',
    modules: '2 · المقاييس', addModule: '+ إضافة مقياس', pasteList: 'لصق قائمة', copyFrom: 'نسخ من…', preview: 'معاينة',
    mine: 'برامجي', send: 'إرسال للموافقة', publish: 'نشر الآن',
    phFaculty: 'اختر أو اكتب الكلية', phField: 'اختر أو اكتب الشعبة', phSub: 'اختر أو اكتب التخصص',
    otherFaculty: 'أخرى (اكتب اسم كلية جديدة)', otherField: 'أخرى (اكتب شعبة جديدة)', otherSub: 'أخرى (اكتب تخصصا)',
    newFaculty: 'اسم كلية جديد: يظهر للطلبة فقط بعد موافقة المالك.',
    semesterN: 'السداسي {0}', studentsSee: 'سيراها الطلبة هكذا:', anyFaculty: 'الكلية', nofield: '(بدون شعبة)',
    stLive: 'منشور: يرى الطلبة {0} مقياسا هنا', stNone: 'لا شيء منشور هنا بعد', stPending: 'بانتظار موافقة المالك',
    stRejected: 'مرفوض: {0}', stDraft: 'تم استرجاع مسودتك غير المرسلة', noReason: 'بدون سبب',
    modName: 'اسم المقياس', modAr: 'الاسم بالعربية', coeff: 'المعامل', weightLbl: 'نسبة TD/TP %',
    tTd: 'TD/TP + امتحان', tBoth: 'TD + TP + امتحان', tExam: 'امتحان فقط',
    up: 'تحريك للأعلى', down: 'تحريك للأسفل', dup: 'تكرار', del: 'حذف',
    total: 'مجموع المعاملات', count: 'المقاييس', noModules: 'أضف مقياسا واحدا على الأقل.', emptyNames: '{0} مقياس بدون اسم.',
    dupNames: 'مقياسان بنفس الاسم: {0}', tooMany: '20 مقياسا كحد أقصى.',
    removed: 'تم حذف المقياس', undo: 'تراجع',
    pasteTitle: 'لصق قائمة', pasteLbl: 'مقياس في كل سطر', pasteHint: 'الصيغة: الاسم | الاسم بالعربية، المعامل، النوع. النوع: td أو both أو exam. الاسم وحده يكفي.',
    pasteEx: 'Genetics | الوراثة, 3, td\nEnglish, 1, exam', add: 'إضافة', cancel: 'إلغاء', close: 'إغلاق', copy: 'نسخ المقاييس',
    copyTitle: 'نسخ من برنامج آخر', copyLbl: 'البرنامج', copied: 'تم نسخ المقاييس. راجع المعاملات.', pasted: 'تمت إضافة {0} مقياس',
    previewTitle: 'معاينة', nothingToPreview: 'لا شيء للمعاينة بعد.',
    sent: 'تم الإرسال. سيراها الطلبة بعد موافقة المالك.', published: 'تم النشر. يراها الطلبة الآن.',
    needFaculty: 'اختر أو اكتب الكلية.', needMod: 'أضف مقياسا واحدا على الأقل.', needNames: 'أعطِ كل مقياس اسما أو احذف البطاقة الفارغة.',
    sending: 'جارٍ الإرسال…', none: 'لا برامج بعد. أرسل أول برنامج وسيظهر هنا.',
    stLiveTag: 'منشور', stPendingTag: 'بالانتظار', stRejectedTag: 'مرفوض', wrong: 'اسم المستخدم أو كلمة المرور خاطئة.',
    newPw: 'كلمة مرور جديدة', newPwTitle: 'تغيير كلمة المرور', pwShort: 'استعمل 8 أحرف على الأقل.', pwDone: 'تم تغيير كلمة المرور.', pwRelogin: 'اخرج ثم ادخل من جديد ثم غيّرها.',
    ok: 'موافق', permission: 'ليست لديك صلاحية لهذا.', loadFail: 'تعذر التحميل. تحقق من الاتصال.',
  },
});

const EMOJIS = ['📘', '📝', '🧪', '🔬', '🧬', '⚙️', '📐', '📊', '🌿', '🐾', '🧫', '🛡️', '🌍', '💻', '⚛️', '🤝', '📚', '⚡'];
const TYPES = [['td', 'tTd'], ['both', 'tBoth'], ['exam', 'tExam']];
const MAX_MODULES = 20;

let fb, auth, db, user, owner = false, mine = null;
let liveList = [], catalog = {}, registry = [], mySubs = [];
let modules = [], dirty = false, currentId = null, uid = 0, sending = false;
let cFaculty, cField, cSub, pLevel, pSemester;

const say = (text, bad = false) => { $('msg').textContent = text; $('msg').className = 'msg ' + (bad ? 'bad' : 'good'); $('msg').hidden = !text; };
async function run(task) {
  try { await task(); }
  catch(e) { console.error(e); const m = e.code === 'permission-denied' ? t('permission') : e.message; toast(m, { bad: true }); }
}

// ---- modules in memory ----
const newModule = (m = {}) => ({ k: ++uid, labelEn: m.labelEn || '', labelAr: m.labelAr || '', emoji: m.emoji || '📘',
  coeff: m.coeff || 2, type: m.type || 'td', weight: m.weight || 40 });
const fromProgramModule = m => newModule({ labelEn: m.labelEn, labelAr: m.labelAr === m.labelEn ? '' : m.labelAr, emoji: m.emoji, coeff: m.coeff,
  type: m.hasBothTd ? 'both' : m.hasTd ? 'td' : 'exam', weight: Math.round((m.tdWeight || 0.4) * 100) });
const toProgramModule = m => ({ labelEn: m.labelEn, labelAr: m.labelAr, emoji: m.emoji, coeff: m.coeff, hasTd: m.type !== 'exam',
  hasBothTd: m.type === 'both', tdWeight: Math.min(99, Math.max(1, m.weight)) / 100 });

// ---- where the modules go ----
const place2 = p => place(p, t('semesterN', '').trim());
function target() {
  return cleanProgram({ faculty: cFaculty.value, year: pLevel.value, field: cField.value, subfield: cSub.value, semester: pSemester.value });
}
const idOf = p => programId(p.faculty, p.year, p.field, p.semester, p.subfield);
const facultyList = () => facultyNames(catalog, registry);

function programsHere(extra = {}) {
  const f = canon(facultyList(), cFaculty.value), y = pLevel.value;
  return Object.values(catalog).filter(p => p.faculty === f && p.year === y && Object.entries(extra).every(([k, v]) => p[k] === v));
}
const fieldOptions = () => uniq(programsHere().map(p => p.field).filter(Boolean)).sort();
const subOptions = () => { const f = canon(fieldOptions(), cField.value); return uniq(programsHere({ field: f }).map(p => p.subfield).filter(Boolean)).sort(); };

function drawPath() {
  const p = target();
  const box = $('path');
  box.textContent = '';
  const parts = [[t('studentsSee'), null], [p.faculty || t('anyFaculty'), 1], [level(p.year), 1], [p.field || t('nofield'), 1],
    ...(p.subfield ? [[p.subfield, 1]] : []), [t('semesterN', p.semester), 1]];
  parts.forEach(([text, strong], i) => {
    if(i > 1) box.append(el('span', { className: 'sep', textContent: '›' }));
    box.append(strong ? el('b', { textContent: text }) : document.createTextNode(text + ' '));
  });
  const isNew = p.faculty && !facultyList().some(f => f.toLowerCase() === p.faculty.toLowerCase());
  $('newfaculty-hint').hidden = !isNew;
  $('newfaculty-hint').textContent = t('newFaculty');
}

// What is stored for a place: the editor's unsent draft, then their pending/rejected submission, then what is live
const draftKey = () => 'gradex-drafts:' + user.uid;
function readDrafts() { try { return JSON.parse(localStorage.getItem(draftKey())) || {}; } catch(e) { return {}; } }
function writeDrafts(d) { try { localStorage.setItem(draftKey(), JSON.stringify(d)); } catch(e) {} }
const saveDraft = id => { if(!id) return; const d = readDrafts(); d[id] = modules.map(({ k, ...m }) => m); writeDrafts(d); };
const dropDraft = id => { const d = readDrafts(); delete d[id]; writeDrafts(d); };
const submissionFor = id => mySubs.find(s => idOf(cleanProgram(s)) === id);

function lookup(id) {
  const draft = readDrafts()[id];
  const sub = submissionFor(id), live = catalog[id];
  return { draft, sub, live };
}

function drawStatus() {
  const id = currentId, { sub, live } = lookup(id), s = $('status');
  let cls = 'none', text = t('stNone');
  if(sub?.status === 'rejected') { cls = 'rejected'; text = t('stRejected', sub.reason || t('noReason')); }
  else if(sub) { cls = 'pending'; text = t('stPending'); }
  else if(live) { cls = 'live'; text = t('stLive', live.modules.length); }
  s.className = 'status ' + cls;
  s.textContent = text;
}

// Called when any of faculty / level / field / sub-field / semester changed
function retarget(carry = false) {
  const p = target(), id = idOf(p);
  drawPath();
  if(id === currentId) return;
  const previous = currentId;
  if(dirty && previous) saveDraft(previous);
  const { draft, sub, live } = lookup(id);
  let note = '';
  if(draft) { modules = draft.map(newModule); note = t('stDraft'); dirty = true; }
  else if(sub) { modules = sub.modules.map(fromProgramModule); dirty = false; }
  else if(live) { modules = live.modules.map(fromProgramModule); dirty = false; }
  else if(dirty && carry) { dropDraft(previous); saveDraft(id); }     // naming a new program (faculty, field, sub-field): carry the modules along
  else { modules = []; dirty = false; }
  currentId = id;
  if(!modules.length && !dirty) modules = [newModule()];
  renderMods();
  drawStatus();
  rememberPlace(p);
  if(note) toast(note);
}

function rememberPlace(p) { try { localStorage.setItem('gradex-last:' + user.uid, JSON.stringify({ faculty: p.faculty, year: p.year, field: p.field, subfield: p.subfield, semester: p.semester })); } catch(e) {} }

function setTarget(p) {
  cFaculty.set(p.faculty); cField.set(p.field || ''); cSub.set(p.subfield || '');
  pLevel.set(p.year); pSemester.redraw(); pSemester.set(p.semester);
  retarget();
}

// ---- module cards ----
function touch() {
  dirty = true;
  saveDraft(currentId);
  drawTotals();
}

function renderMods() {
  const box = $('mods');
  box.textContent = '';
  modules.forEach((m, i) => box.append(card(m, i)));
  drawTotals();
}

function card(m, i) {
  const bind = (input, prop, fn = v => v) => { input.oninput = () => { m[prop] = fn(input.value); touch(); }; return input; };
  const move = d => () => { const j = i + d; if(j < 0 || j >= modules.length) return; [modules[i], modules[j]] = [modules[j], modules[i]]; touch(); renderMods(); };
  const emoji = el('select', { className: 'emoji', 'aria-label': 'Emoji' }, ...uniq([...EMOJIS, m.emoji]).map(e => el('option', { value: e, textContent: e })));
  emoji.value = m.emoji;
  emoji.onchange = () => { m.emoji = emoji.value; touch(); };
  const out = el('output', { textContent: m.coeff });
  const bump = d => () => { m.coeff = Math.min(20, Math.max(1, m.coeff + d)); out.textContent = m.coeff; touch(); };
  const weight = el('input', { type: 'number', min: 1, max: 99, value: m.weight, inputMode: 'numeric' });
  weight.oninput = () => { m.weight = +weight.value || 40; touch(); };
  weight.onblur = () => { m.weight = Math.min(99, Math.max(1, Math.round(+weight.value || 40))); weight.value = m.weight; touch(); };
  const weightBox = el('label', { className: 'weight' }, t('weightLbl'), weight);
  weightBox.hidden = m.type === 'exam';
  const typeBox = el('div', { className: 'pills' });
  const drawTypes = () => { typeBox.textContent = ''; typeBox.append(...TYPES.map(([v, key]) => el('button', { type: 'button', className: 'pill' + (m.type === v ? ' on' : ''), textContent: t(key),
    onclick: () => { m.type = v; weightBox.hidden = v === 'exam'; drawTypes(); touch(); } }))); };
  drawTypes();
  const tool = (text, label, fn, extra = '') => el('button', { type: 'button', className: 'btn icon small ' + extra, textContent: text, title: label, 'aria-label': label, onclick: fn, disabled: false });
  const up = tool('▲', t('up'), move(-1)), down = tool('▼', t('down'), move(1));
  up.disabled = i === 0; down.disabled = i === modules.length - 1;
  return el('div', { className: 'mod' },
    el('div', { className: 'opts' }, el('span', { className: 'num', textContent: '#' + (i + 1) }),
      el('div', { className: 'tools' }, up, down,
        tool('⧉', t('dup'), () => { if(modules.length >= MAX_MODULES) return toast(t('tooMany'), { bad: true }); modules.splice(i + 1, 0, newModule({ ...m, labelEn: m.labelEn })); touch(); renderMods(); }),
        tool('🗑', t('del'), () => {
          const [gone] = modules.splice(i, 1); touch(); renderMods();
          toast(t('removed'), { action: t('undo'), onAction: () => { modules.splice(i, 0, gone); touch(); renderMods(); } });
        }, 'danger'))),
    el('div', { className: 'names' }, emoji,
      bind(el('input', { value: m.labelEn, placeholder: t('modName'), maxLength: 40, 'aria-label': t('modName') }), 'labelEn'),
      bind(el('input', { className: 'ar', value: m.labelAr, placeholder: t('modAr'), maxLength: 40, dir: 'rtl', 'aria-label': t('modAr') }), 'labelAr')),
    el('div', { className: 'opts' },
      el('div', { className: 'field' }, el('span', { textContent: t('coeff') }),
        el('div', { className: 'step' }, el('button', { type: 'button', textContent: '−', onclick: bump(-1), 'aria-label': '−' }), out,
          el('button', { type: 'button', textContent: '+', onclick: bump(1), 'aria-label': '+' }))),
      typeBox, weightBox));
}

function drawTotals() {
  const sum = modules.reduce((a, m) => a + m.coeff, 0);
  $('totals').textContent = '';
  $('totals').append(el('span', {}, t('count') + ': ', el('b', { textContent: modules.length })), el('span', {}, t('total') + ': ', el('b', { textContent: sum })));
  const warns = [];
  if(!modules.length) warns.push(t('noModules'));
  const blank = modules.filter(m => !m.labelEn.trim()).length;
  if(blank) warns.push(t('emptyNames', blank));
  const names = modules.map(m => m.labelEn.trim().toLowerCase()).filter(Boolean);
  const dups = uniq(names.filter((n, i) => names.indexOf(n) !== i));
  if(dups.length) warns.push(t('dupNames', dups.join(', ')));
  $('warns').textContent = warns.join('  ·  ');
  $('add').disabled = modules.length >= MAX_MODULES;
  $('send-info').textContent = `${t('count')}: ${modules.length} · ${t('total')}: ${sum}`;
}

// ---- toolbar ----
$('add').onclick = () => {
  if(modules.length >= MAX_MODULES) return toast(t('tooMany'), { bad: true });
  modules.push(newModule());
  touch(); renderMods();
  const last = $('mods').lastElementChild;
  last.scrollIntoView({ block: 'center', behavior: 'smooth' });
  last.querySelector('input').focus({ preventScroll: true });
};

$('paste').onclick = () => {
  const ta = el('textarea', { placeholder: t('pasteEx'), dir: 'auto' });
  const dlg = el('dialog', {}, el('h3', { textContent: t('pasteTitle') }),
    el('label', { className: 'field' }, el('span', { textContent: t('pasteLbl') }), ta), el('p', { className: 'hint', textContent: t('pasteHint'), style: 'margin-top:8px' }),
    el('div', { className: 'row end' }, el('button', { type: 'button', className: 'btn', textContent: t('cancel'), onclick: () => dlg.close() }),
      el('button', { type: 'button', className: 'btn main', textContent: t('add'), onclick: () => {
        const parsed = parseModuleLines(ta.value).slice(0, MAX_MODULES - modules.length);
        dlg.close();
        if(!parsed.length) return;
        // a card that is still empty gets replaced by the first pasted line
        if(modules.length === 1 && !modules[0].labelEn.trim()) modules = [];
        modules.push(...parsed.map(newModule)); touch(); renderMods(); toast(t('pasted', parsed.length));
      } })));
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg); dlg.showModal(); ta.focus();
};

$('copy-from').onclick = () => {
  const options = Object.entries(catalog).filter(([id]) => id !== currentId).sort(([, a], [, b]) => place(a).localeCompare(place(b)));
  const sel = el('select', {}, ...options.map(([id, p]) => el('option', { value: id, textContent: `${place2(p)} (${p.modules.length})` })));
  const dlg = el('dialog', {}, el('h3', { textContent: t('copyTitle') }),
    el('label', { className: 'field' }, el('span', { textContent: t('copyLbl') }), sel),
    el('div', { className: 'row end' }, el('button', { type: 'button', className: 'btn', textContent: t('cancel'), onclick: () => dlg.close() }),
      el('button', { type: 'button', className: 'btn main', textContent: t('copy'), onclick: () => {
        const p = catalog[sel.value]; dlg.close();
        if(!p) return;
        const before = modules.map(m => ({ ...m }));
        modules = p.modules.map(fromProgramModule); touch(); renderMods();
        toast(t('copied'), { action: t('undo'), onAction: () => { modules = before; touch(); renderMods(); } });
      } })));
  if(!options.length) { toast(t('nothingToPreview')); return; }
  dlg.onclose = () => dlg.remove();
  document.body.append(dlg); dlg.showModal();
};

$('preview').onclick = () => {
  const typeText = m => m.type === 'exam' ? t('tExam') : `${m.type === 'both' ? 'TD + TP' : 'TD/TP'} ${m.weight}% + ${100 - m.weight}%`;
  const body = el('div', { className: 'prev' }, ...(modules.length ? modules.map(m => el('div', { className: 'm' },
    el('span', { textContent: m.emoji }),
    el('div', { className: 'nm' }, el('div', { textContent: m.labelEn || '—' }), el('div', { className: 'hint', textContent: m.labelAr, dir: 'rtl' }),
      el('div', { className: 'hint', textContent: typeText(m) })),
    el('span', { className: 'c', textContent: m.coeff }))) : [el('p', { className: 'hint', textContent: t('nothingToPreview') })]));
  showDialog(t('previewTitle') + ' · ' + place2(target()), body, t('close'));
};

// ---- my programs ----
function drawMine() {
  const subs = mySubs.map(s => ({ ...cleanProgram(s), status: s.status, reason: s.reason, at: millis(s.updatedAt) }));
  const subIds = new Set(subs.map(idOf));
  const live = liveList.filter(p => p.submittedBy === user.uid).map(p => ({ ...cleanProgram(p), status: 'live', at: millis(p.approvedAt) }))
    .filter(p => !subIds.has(idOf(p)));
  const items = [...subs, ...live].sort((a, b) => b.at - a.at);
  const tag = { live: ['live', 'stLiveTag'], pending: ['pending', 'stPendingTag'], rejected: ['rejected', 'stRejectedTag'] };
  $('mine').textContent = '';
  if(!items.length) { $('mine').append(el('p', { className: 'hint', textContent: t('none') })); return; }
  $('mine').append(...items.map(p => el('button', { type: 'button', className: 'pitem', onclick: () => { setTarget(p); window.scrollTo({ top: 0, behavior: 'smooth' }); } },
    el('span', { className: 't', textContent: `${place2(p)} (${p.modules.length})` }),
    el('span', { className: 'status ' + tag[p.status][0], style: 'margin:0', textContent: t(tag[p.status][1]) }))));
}

// ---- sending ----
async function send() {
  if(sending) return;
  const p = target();
  if(!p.faculty) return toast(t('needFaculty'), { bad: true });
  if(!modules.length) return toast(t('needMod'), { bad: true });
  if(modules.some(m => !m.labelEn.trim())) return toast(t('needNames'), { bad: true });
  p.modules = cleanProgram({ modules: modules.map(toProgramModule) }).modules;
  if(p.modules.length !== modules.length) return toast(t('needNames'), { bad: true });
  // reuse the spelling already in use, so "microbiology" and "Microbiology" never become two buttons
  p.faculty = canon(facultyList(), p.faculty);
  const known = Object.values(catalog).filter(x => x.faculty === p.faculty && x.year === p.year);
  p.field = canon(known.map(x => x.field), p.field);
  p.subfield = canon(known.filter(x => x.field === p.field).map(x => x.subfield), p.subfield);
  const id = idOf(p), username = loginName(user.email);
  sending = true; $('send').disabled = true; $('send').textContent = t('sending');
  try {
    if(owner) {
      await rememberFaculty(fb, db, p.faculty, user.uid, facultyList());
      const existing = liveList.find(x => idOf(cleanProgram(x)) === id) || null;
      await publishBatch(fb, db, id, p, { submittedBy: user.uid, submittedByName: username }, existing).commit();
    } else {
      const old = submissionFor(id);
      await fb.setDoc(fb.doc(db, 'submissions', `${user.uid}_${id}`), { ...p, uid: user.uid, username, email: user.email, status: 'pending',
        createdAt: old?.createdAt ?? fb.serverTimestamp(), updatedAt: fb.serverTimestamp() });
      try { await fb.updateDoc(fb.doc(db, 'editors', user.uid), { lastSubmitAt: fb.serverTimestamp() }); } catch(e) { /* rules not updated yet: not important */ }
    }
    dirty = false; dropDraft(id);
    await refreshData();
    // the canonical spelling may differ from what was typed
    currentId = null; setTarget(p);
    toast(owner ? t('published') : t('sent'));
  } finally {
    sending = false; $('send').disabled = false; $('send').textContent = owner ? t('publish') : t('send');
  }
}

// ---- loading ----
async function refreshData() {
  liveList = await readList(fb, db, 'published');
  catalog = buildCatalog(liveList);
  registry = await readList(fb, db, 'faculties').catch(() => []);       // rules not published yet -> just no extra names
  mySubs = owner ? [] : (await fb.getDocs(fb.query(fb.collection(db, 'submissions'), fb.where('uid', '==', user.uid)))).docs.map(d => ({ id: d.id, ...d.data() }));
  drawMine();
}

let ready = false;
async function load() {
  for(const id of ['login', 'no-access', 'work', 'sendbar', 'who', 'logout', 'change-pw', 'admin-link']) $(id).hidden = true;
  if(!user) { $('login').hidden = false; ready = false; return; }
  $('who').textContent = loginName(user.email); $('who').hidden = false; $('logout').hidden = false; $('change-pw').hidden = false;
  owner = !!(await readDoc(fb, db, 'owners', user.uid));
  mine = await readDoc(fb, db, 'editors', user.uid);
  if(mine && !mine.active) mine = null;
  $('admin-link').hidden = !owner;
  if(!owner && !mine) { $('no-access').hidden = false; return; }
  await refreshData();
  $('work').hidden = false; $('sendbar').hidden = false;
  $('send').textContent = owner ? t('publish') : t('send');
  if(!ready) {
    ready = true; currentId = null; dirty = false;
    let last = null;
    try { last = JSON.parse(localStorage.getItem('gradex-last:' + user.uid)); } catch(e) {}
    const start = last || { faculty: mine?.faculty || 'SNV', year: mine?.year || 1, field: mine?.field || '', subfield: '', semester: semestersFor(mine?.year || 1)[0] };
    setTarget(cleanProgram({ ...start, modules: [] }));
  }
}

function buildPickers() {
  cFaculty = combo($('c-faculty'), { placeholder: t('phFaculty'), options: facultyList, other: t('otherFaculty'), onchange: () => retarget(true) });
  cField = combo($('c-field'), { placeholder: t('phField'), options: fieldOptions, other: t('otherField'), onchange: () => retarget(true) });
  cSub = combo($('c-subfield'), { placeholder: t('phSub'), options: subOptions, other: t('otherSub'), onchange: () => retarget(true) });
  pLevel = pills($('p-level'), () => [1, 2, 3, 4, 5].map(y => [y, level(y)]), y => { pSemester.redraw(); pSemester.set(semestersFor(y)[0]); retarget(); });
  pSemester = pills($('p-semester'), () => { const y = pLevel.value || 1; return semestersFor(y).map(s => [s, t('semesterN', s)]); }, () => retarget());
}

// ---- language ----
function setLanguage(lang) {
  applyLang(lang);
  $('lang').textContent = lang === 'ar' ? 'English' : 'العربية';
  for(const [c, key] of [[cFaculty, 'phFaculty'], [cField, 'phField'], [cSub, 'phSub']]) if(c) c.input.placeholder = t(key);
  if(!cFaculty) return;
  $('send').textContent = owner ? t('publish') : t('send');
  pSemester.redraw();
  if(ready) { drawPath(); drawStatus(); renderMods(); drawMine(); }
}
// the "Other" entry texts are fixed when the pickers are built, so rebuild them on a language change
function rebuildCombos() {
  const vals = [cFaculty.value, cField.value, cSub.value];
  for(const id of ['c-faculty', 'c-field', 'c-subfield']) $(id).textContent = '';
  const keep = { level: pLevel?.value, sem: pSemester?.value };
  buildPickers();
  cFaculty.set(vals[0]); cField.set(vals[1]); cSub.set(vals[2]);
  pLevel.set(keep.level); pSemester.redraw(); pSemester.set(keep.sem);
}

// ---- start ----
async function start() {
  applyLang(initialLang());
  buildPickers();
  setLanguage(LANG);
  if(!window.GRADEX_FIREBASE) { $('not-configured').hidden = false; return; }
  ({ fb, auth, db } = await connect());
  fb.onAuthStateChanged(auth, u => { user = u; run(load); });
}

$('login').onsubmit = e => {
  e.preventDefault(); say('');
  run(async () => {
    try { await fb.signInWithEmailAndPassword(auth, await emailFor(fb, db, $('username').value), $('password').value); }
    catch(err) { if(err.code !== 'auth/invalid-credential') throw err; say(t('wrong'), true); }
  });
};
$('logout').onclick = () => run(async () => { say(''); $('login').reset(); await fb.signOut(auth); });
$('change-pw').onclick = () => run(async () => {
  const next = await ask({ title: t('newPwTitle'), label: t('newPw'), type: 'password', ok: t('ok'), cancel: t('cancel') });
  if(next === null) return;
  if(next.length < 8) return toast(t('pwShort'), { bad: true });
  try { await fb.updatePassword(auth.currentUser, next); toast(t('pwDone')); }
  catch(e) { if(e.code !== 'auth/requires-recent-login') throw e; toast(t('pwRelogin'), { bad: true }); }
});
$('lang').onclick = () => { setLanguage(LANG === 'ar' ? 'en' : 'ar'); rebuildCombos(); };
$('send').onclick = () => run(send);
window.addEventListener('beforeunload', () => { if(dirty && currentId && user) saveDraft(currentId); });

run(start);
