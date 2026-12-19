// Shared by index.html and editor.html
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const CACHE_KEY = 'gradex-published';

const BUILTIN_MODULES = {
  'Year 1 — Semester 1': [
    { key:'geo',      labelEn:'Geography',      labelAr:'الجغرافيا',              emoji:'📝', coeff:3, hasTd:true  },
    { key:'chem',     labelEn:'Chemistry 1',    labelAr:'الكيمياء 1',             emoji:'🧪', coeff:3, hasTd:true  },
    { key:'math',     labelEn:'Math',           labelAr:'الرياضيات',             emoji:'📐', coeff:2, hasTd:true  },
    { key:'biocell',  labelEn:'BioCell',        labelAr:'بيولوجيا الخلية',       emoji:'🔬', coeff:4, hasTd:true  },
    { key:'tce1',     labelEn:'TCE 1',          labelAr:'TCE 1',                  emoji:'⚙️', coeff:2, hasTd:false },
    { key:'mtt1',     labelEn:'MTT 1',          labelAr:'MTT 1',                  emoji:'📊', coeff:2, hasTd:false },
    { key:'husb',     labelEn:'HUSB',           labelAr:'HUSB',                   emoji:'🌐', coeff:1, hasTd:false },
  ],
  'Year 1 — Semester 2': [
    { key:'bio_an',   labelEn:'Biologie Animale',  labelAr:'بيولوجيا حيوانية',  emoji:'🐾', coeff:3, hasTd:true  },
    { key:'bio_veg',  labelEn:'Biologie Végétale', labelAr:'بيولوجيا نباتية',   emoji:'🌿', coeff:3, hasTd:true  },
    { key:'physics',  labelEn:'Physics',           labelAr:'الفيزياء',           emoji:'⚡', coeff:3, hasTd:true  },
    { key:'chem2',    labelEn:'Chemistry 2',       labelAr:'الكيمياء 2',         emoji:'🧪', coeff:3, hasTd:true, hasBothTd:true },
    { key:'tce2',     labelEn:'TCE 2',             labelAr:'TCE 2',               emoji:'⚙️', coeff:2, hasTd:false },
    { key:'svise',    labelEn:'SVISE',             labelAr:'SVISE',               emoji:'🧠', coeff:2, hasTd:false },
    { key:'mtt2',     labelEn:'MTT 2',             labelAr:'MTT 2',               emoji:'📊', coeff:1, hasTd:false },
  ],
  'Year 2 SB — Semester 3': [
    { key:'biochem',  labelEn:'Biochemistry',  labelAr:'الكيمياء الحيوية',     emoji:'🧬', coeff:3, hasTd:true  },
    { key:'biophys',  labelEn:'Biophysics',    labelAr:'الفيزياء الحيوية',     emoji:'⚛️', coeff:3, hasTd:true  },
    { key:'genetics', labelEn:'Genetics',      labelAr:'الوراثة',              emoji:'🧬', coeff:3, hasTd:true  },
    { key:'zoology',  labelEn:'Zoology',       labelAr:'علم الحيوان',          emoji:'🐠', coeff:3, hasTd:true  },
    { key:'tce3',     labelEn:'TCE 3',         labelAr:'TCE 3',                 emoji:'⚙️', coeff:2, hasTd:false },
    { key:'edd',      labelEn:'EDD',           labelAr:'EDD',                   emoji:'📚', coeff:2, hasTd:false },
    { key:'ethics',   labelEn:'Ethics',        labelAr:'الأخلاق',              emoji:'🤝', coeff:1, hasTd:false },
  ],
  'Year 2 Biotech — Semester 3': [
    { key:'biochem',       labelEn:'Biochemistry',  labelAr:'الكيمياء الحيوية',  emoji:'🧬', coeff:3, hasTd:true  },
    { key:'biophys',       labelEn:'Biophysics',    labelAr:'الفيزياء الحيوية',  emoji:'⚛️', coeff:3, hasTd:true  },
    { key:'genetics',      labelEn:'Genetics',      labelAr:'الوراثة',            emoji:'🧬', coeff:3, hasTd:true  },
    { key:'biotech_intro', labelEn:'Biotech Intro', labelAr:'مدخل البيوتكنولوجيا',emoji:'🧪', coeff:3, hasTd:true  },
    { key:'tce3',          labelEn:'TCE 3',         labelAr:'TCE 3',               emoji:'⚙️', coeff:2, hasTd:false },
    { key:'edd',           labelEn:'EDD',           labelAr:'EDD',                 emoji:'📚', coeff:2, hasTd:false },
    { key:'ethics',        labelEn:'Ethics',        labelAr:'الأخلاق',            emoji:'🤝', coeff:1, hasTd:false },
  ],
  'Year 2 Ecology — Semester 3': [
    { key:'plant_physio', labelEn:'Plant Physiology', labelAr:'فسيولوجيا النبات', emoji:'🌿', coeff:2, hasTd:true  },
    { key:'biophys',      labelEn:'Biophysics',       labelAr:'الفيزياء الحيوية', emoji:'⚛️', coeff:3, hasTd:true  },
    { key:'genetics',     labelEn:'Genetics',         labelAr:'الوراثة',          emoji:'🧬', coeff:3, hasTd:true  },
    { key:'zoology',      labelEn:'Zoology',          labelAr:'علم الحيوان',      emoji:'🐠', coeff:3, hasTd:true  },
    { key:'tce3',         labelEn:'TCE 3',            labelAr:'TCE 3',             emoji:'⚙️', coeff:2, hasTd:false },
    { key:'edd',          labelEn:'EDD',              labelAr:'EDD',               emoji:'📚', coeff:3, hasTd:true  },
    { key:'ethics',       labelEn:'Ethics',           labelAr:'الأخلاق',          emoji:'🤝', coeff:1, hasTd:false },
  ],
  'Year 2 SB — Semester 4': [
    { key:'microbio',  labelEn:'Microbiology',   labelAr:'علم الجراثيم',       emoji:'🧫', coeff:4, hasTd:true  },
    { key:'botany',    labelEn:'Botany',          labelAr:'علم النبات',         emoji:'🌱', coeff:3, hasTd:true  },
    { key:'biostat',   labelEn:'Biostatistics',   labelAr:'الإحصاء الحيوي',    emoji:'📊', coeff:3, hasTd:true  },
    { key:'immuno',    labelEn:'Immunology',      labelAr:'المناعة',            emoji:'🛡️', coeff:2, hasTd:true  },
    { key:'eco',       labelEn:'Ecology',         labelAr:'البيئة',             emoji:'🌍', coeff:2, hasTd:true  },
    { key:'mstev',     labelEn:'Mstev',           labelAr:'Mstev',              emoji:'🧪', coeff:2, hasTd:false },
    { key:'info',      labelEn:'Informatics',     labelAr:'الإعلام الآلي',     emoji:'💻', coeff:1, hasTd:false },
  ],
  'Year 2 Biotech — Semester 4': [
    { key:'microbio',    labelEn:'Microbiology',   labelAr:'علم الجراثيم',           emoji:'🧫', coeff:4, hasTd:true  },
    { key:'biotech_apps',labelEn:'Biotech Apps',   labelAr:'تطبيقات البيوتكنولوجيا', emoji:'🧬', coeff:3, hasTd:true  },
    { key:'biostat',     labelEn:'Biostatistics',  labelAr:'الإحصاء الحيوي',        emoji:'📊', coeff:3, hasTd:true  },
    { key:'immuno',      labelEn:'Immunology',     labelAr:'المناعة',                emoji:'🛡️', coeff:2, hasTd:true  },
    { key:'eco',         labelEn:'Ecology',        labelAr:'البيئة',                 emoji:'🌍', coeff:2, hasTd:true  },
    { key:'mstev',       labelEn:'Mstev',          labelAr:'Mstev',                  emoji:'🧪', coeff:2, hasTd:false },
    { key:'info',        labelEn:'Informatics',    labelAr:'الإعلام الآلي',         emoji:'💻', coeff:1, hasTd:false },
  ],
  'Year 2 Ecology — Semester 4': [
    { key:'microbio',  labelEn:'Microbiology',   labelAr:'علم الجراثيم',       emoji:'🧫', coeff:4, hasTd:true  },
    { key:'botany',    labelEn:'Botany',          labelAr:'علم النبات',         emoji:'🌱', coeff:3, hasTd:true  },
    { key:'biostat',   labelEn:'Biostatistics',   labelAr:'الإحصاء الحيوي',    emoji:'📊', coeff:3, hasTd:true  },
    { key:'pedology',  labelEn:'Pedology',        labelAr:'علم التربة',        emoji:'🗺️', coeff:2, hasTd:true  },
    { key:'eco',       labelEn:'Ecology',         labelAr:'البيئة',             emoji:'🌍', coeff:2, hasTd:true  },
    { key:'mstev',     labelEn:'Mstev',           labelAr:'Mstev',              emoji:'🧪', coeff:2, hasTd:false },
    { key:'info',      labelEn:'Informatics',     labelAr:'الإعلام الآلي',     emoji:'💻', coeff:1, hasTd:false },
  ],
  'Year 3 Biochimie — Semester 5': [
    { key:'enzyme', labelEn:'Enzymology', labelAr:'علم الإنزيمات', emoji:'🧪', coeff:3, hasTd:true, hasBothTd:true },
    { key:'methods1', labelEn:'Biochemical Analysis Methods 1', labelAr:'طرق التحليل البيوكيميائي 1', emoji:'🔬', coeff:3, hasTd:true },
    { key:'metab', labelEn:'Metabolic Regulation', labelAr:'التنظيم الأيضي', emoji:'⚙️', coeff:3, hasTd:true },
    { key:'cellbio', labelEn:'Cellular and Functional Biochemistry', labelAr:'الكيمياء الحيوية الخلوية والوظيفية', emoji:'🧬', coeff:3, hasTd:true },
    { key:'immuno', labelEn:'Cellular and Molecular Immunology', labelAr:'المناعة الخلوية والجزيئية', emoji:'🛡️', coeff:3, hasTd:true },
    { key:'english1', labelEn:'Scientific English 1', labelAr:'الإنجليزية العلمية 1', emoji:'📘', coeff:1, hasTd:false },
  ],
  'Year 3 Microbiology — Semester 5': [
    { key:'qc',       labelEn:'Microbial quality control techniques',   labelAr:'تقنيات مراقبة الجودة المكروبية',       emoji:'📘', coeff:3, hasTd:true  },
    { key:'microgen', labelEn:'Microbial genetics',                     labelAr:'علم الوراثة الميكروبي',                 emoji:'📘', coeff:2, hasTd:true  },
    { key:'molbio',   labelEn:'Molecular biology and genetic engineering', labelAr:'البيولوجيا الجزئية والهندسة الوراثية', emoji:'📘', coeff:2, hasTd:true  },
    { key:'opensrc',  labelEn:'Open source',                            labelAr:'البرامج مفتوحة المصدر',                 emoji:'📘', coeff:1, hasTd:true  },
    { key:'biochemt', labelEn:'Biochemical analysis techniques',        labelAr:'تقنيات التحليل البيوكيميائي',           emoji:'📘', coeff:1, hasTd:true  },
    { key:'mycology', labelEn:'Mycology, Algaeology, Virology',         labelAr:'علم الفطريات',                          emoji:'📘', coeff:2, hasTd:true  },
    { key:'english',  labelEn:'Scientific English',                     labelAr:'الانجليزية العلمية',                    emoji:'📘', coeff:1, hasTd:false },
    { key:'microbc',  labelEn:'Microbial biochemistry',                 labelAr:'الكيمياء الحيوية',                      emoji:'📘', coeff:2, hasTd:true  },
    { key:'taxonomy', labelEn:'Taxonomy of prokaryotes',                labelAr:'تصنيف بدائيات النوات',                  emoji:'📘', coeff:3, hasTd:true  },
  ],
};

// Choices in the faculty drop-down (editors can also pick "Other" and type a name).
// Add or remove entries here; faculties that already have published modules are added automatically.
const FACULTIES = [
  'SNV', 'ST', 'SM', 'MI', 'SECG', 'Law and Political Science', 'Letters and Languages',
  'Humanities and Social Sciences', 'Medicine', 'Pharmacy', 'Dentistry', 'STAPS',
];

// Editors sign in with a username; Firebase needs an email, so one is made up (example.com never receives mail)
const LOGIN_DOMAIN = '@gradex.example.com';
// A deleted account leaves its login behind in Firebase (the page cannot remove it), so a username that is created again
// gets the next "version": PAL3 -> pal3@..., then pal3.2@..., pal3.3@... The version in use is kept in logins/PAL3.
const loginEmail = (name, version = 1) => name.includes('@') ? name : name.toLowerCase() + (version > 1 ? '.' + version : '') + LOGIN_DOMAIN;
const loginName = email => email.endsWith(LOGIN_DOMAIN) ? email.slice(0, -LOGIN_DOMAIN.length).replace(/\.\d+$/, '').toUpperCase() : email;
const MAX_LOGIN_VERSION = 9;
// The email to sign in with: usernames are looked up before signing in (the logins list is public but holds only version numbers)
async function emailFor(fb, db, name) {
  name = name.trim();
  if(name.includes('@')) return name;
  try {
    const snap = await fb.getDoc(fb.doc(db, 'logins', name.toUpperCase()));
    const v = snap.exists() ? +snap.data().v : 1;
    return loginEmail(name, v >= 1 && v <= MAX_LOGIN_VERSION ? v : 1);
  } catch(e) { return loginEmail(name); }
}

const cleanText = (v, max) => String(v ?? '').replace(/[<>]/g, '').replace(/'/g, '’').replace(/"/g, '”').trim().slice(0, max);
const cleanName = v => cleanText(v, 60).replace(/[\/\\|]/g, '-'); // used inside document ids
const clampInt = (v, lo, hi, def) => { const n = Math.round(Number(v)); return n >= lo && n <= hi ? n : def; };

// A sub-field (e.g. Applied biochemistry under Biochemistry) is optional; without one the id is the same as before
function programId(faculty, year, field, semester, subfield = '') {
  return [faculty, year, field, semester, ...(subfield ? [subfield] : [])].join('|');
}

// Never trust stored data: everything shown in the page goes through here
function cleanProgram(p) {
  const modules = (Array.isArray(p.modules) ? p.modules : []).slice(0, 20).map((m, i) => {
    const labelEn = cleanText(m.labelEn, 40);
    const w = Number(m.tdWeight);
    return {
      // strip a prefix added by an earlier pass so the key stays the same each time it is cleaned
      key: 'm' + i + '_' + String(m.key || '').replace(/^(m\d+_)+/, '').replace(/\W/g, '').slice(0, 20),
      labelEn, labelAr: cleanText(m.labelAr, 40) || labelEn,
      emoji: cleanText(m.emoji, 4) || '📘',
      coeff: clampInt(m.coeff, 1, 20, 1),
      hasTd: !!m.hasTd, hasBothTd: !!(m.hasTd && m.hasBothTd),
      tdWeight: w > 0 && w < 1 ? w : 0.4,
    };
  }).filter(m => m.labelEn);
  return {
    faculty: cleanName(p.faculty), year: clampInt(p.year, 1, 7, 1),
    field: cleanName(p.field), subfield: cleanName(p.subfield),
    semester: clampInt(p.semester, 1, 14, 1), modules,
  };
}

function buildCatalog(published) {
  const out = {};
  for(const [name, modules] of Object.entries(BUILTIN_MODULES)) {
    // "Year 3 Biochimie — Semester 5" or, with a sub-field, "Year 4 Biochimie / Applied biochemistry — Semester 7"
    const [, year, field = '', subfield = '', semester] = name.match(/^Year (\d)(?: ([^—\/]+?))?(?: \/ ([^—]+?))? — Semester (\d+)$/);
    out[programId('SNV', +year, field, +semester, subfield)] = { faculty: 'SNV', year: +year, field, subfield, semester: +semester,
      modules: modules.map(m => ({ hasBothTd: false, tdWeight: 0.4, ...m })) };
  }
  // layers, later ones win: built-in modules, then approved-catalog.js (saved in the repository), then Firebase (live)
  const approved = typeof APPROVED_CATALOG !== 'undefined' ? APPROVED_CATALOG : [];
  for(const raw of [...approved, ...published]) {
    const p = cleanProgram(raw);
    if(p.faculty && p.faculty !== 'Custom' && p.modules.length) out[programId(p.faculty, p.year, p.field, p.semester, p.subfield)] = p;
  }
  return out;
}

function readPublishedCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || []; } catch(e) { return []; }
}

async function fetchPublished(config) {
  const [{ initializeApp }, { getFirestore, collection, getDocsFromServer }] = await Promise.all([
    import(FIREBASE_SDK + 'firebase-app.js'), import(FIREBASE_SDK + 'firebase-firestore.js')]);
  const db = getFirestore(initializeApp(config));
  const list = (await getDocsFromServer(collection(db, 'published'))).docs.map(d => d.data());
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(list)); } catch(e) {}
  return list;
}

// Reports and suggestions from students (read only by the owner, see firestore.rules)
const REPORT_KINDS = ['report', 'suggestion', 'other'];

async function submitReport(config, data) {
  const [{ initializeApp }, { getFirestore, collection, addDoc, serverTimestamp }] = await Promise.all([
    import(FIREBASE_SDK + 'firebase-app.js'), import(FIREBASE_SDK + 'firebase-firestore.js')]);
  const db = getFirestore(initializeApp(config));
  await addDoc(collection(db, 'reports'), { ...data, status: 'new', createdAt: serverTimestamp() });
}

// ---- approved-catalog.js: a copy of everything approved, kept in the repository as well as in Firebase ----
const sameProgram = (a, b) => programId(a.faculty, a.year, a.field, a.semester, a.subfield) === programId(b.faculty, b.year, b.field, b.semester, b.subfield);

// Clean, valid, sorted programs: what gets written to the file (and what the file is compared with)
function exportApproved(list) {
  const byId = {};
  for(const raw of list) {
    const p = cleanProgram(raw);
    if(p.faculty && p.faculty !== 'Custom' && p.modules.length) byId[programId(p.faculty, p.year, p.field, p.semester, p.subfield)] = p;
  }
  return Object.values(byId).sort((a, b) => a.faculty.localeCompare(b.faculty) || a.year - b.year
    || a.field.localeCompare(b.field) || a.subfield.localeCompare(b.subfield) || a.semester - b.semester);
}

function approvedFileText(programs) {
  const q = JSON.stringify;
  const body = programs.map(p => `  {
    faculty: ${q(p.faculty)}, year: ${p.year}, field: ${q(p.field)}, subfield: ${q(p.subfield)}, semester: ${p.semester},
    modules: [
${p.modules.map(m => `      { key: ${q(m.key)}, labelEn: ${q(m.labelEn)}, labelAr: ${q(m.labelAr)}, emoji: ${q(m.emoji)}, coeff: ${m.coeff}, hasTd: ${m.hasTd}, hasBothTd: ${m.hasBothTd}, tdWeight: ${m.tdWeight} },`).join('\n')}
    ],
  },`).join('\n');
  return `// Approved catalog: every program the owner approved or published, kept in the repository as well as in Firebase.
// Generated by editor.html ("Download approved-catalog.js"). Replace this file in the repository and commit it.
// Students see these modules even if Firebase is unreachable; a newer version in Firebase overrides what is written here.
const APPROVED_CATALOG = [
${body}${programs.length ? '\n' : ''}];
`;
}

// How the live (Firebase) list differs from what the file currently holds
function approvedDiff(live, file) {
  const norm = p => JSON.stringify(p);
  const find = (list, p) => list.find(x => sameProgram(x, p));
  return {
    added: live.filter(p => !find(file, p)),
    changed: live.filter(p => find(file, p) && norm(find(file, p)) !== norm(p)),
    removed: file.filter(p => !find(live, p)),
  };
}
