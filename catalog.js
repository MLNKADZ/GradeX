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
};

// Editors sign in with a username; Firebase needs an email, so one is made up (example.com never receives mail)
const LOGIN_DOMAIN = '@gradex.example.com';
const loginEmail = name => name.includes('@') ? name : name.toLowerCase() + LOGIN_DOMAIN;
const loginName = email => email.endsWith(LOGIN_DOMAIN) ? email.slice(0, -LOGIN_DOMAIN.length).toUpperCase() : email;

const cleanText = (v, max) => String(v ?? '').replace(/[<>]/g, '').replace(/'/g, '’').replace(/"/g, '”').trim().slice(0, max);
const cleanName = v => cleanText(v, 60).replace(/[\/\\|]/g, '-'); // used inside document ids
const clampInt = (v, lo, hi, def) => { const n = Math.round(Number(v)); return n >= lo && n <= hi ? n : def; };

function programId(faculty, year, field, semester) { return [faculty, year, field, semester].join('|'); }

// Never trust stored data: everything shown in the page goes through here
function cleanProgram(p) {
  const modules = (Array.isArray(p.modules) ? p.modules : []).slice(0, 20).map((m, i) => {
    const labelEn = cleanText(m.labelEn, 40);
    const w = Number(m.tdWeight);
    return {
      key: 'm' + i + '_' + String(m.key || '').replace(/\W/g, '').slice(0, 20),
      labelEn, labelAr: cleanText(m.labelAr, 40) || labelEn,
      emoji: cleanText(m.emoji, 4) || '📘',
      coeff: clampInt(m.coeff, 1, 20, 1),
      hasTd: !!m.hasTd, hasBothTd: !!(m.hasTd && m.hasBothTd),
      tdWeight: w > 0 && w < 1 ? w : 0.4,
    };
  }).filter(m => m.labelEn);
  return {
    faculty: cleanName(p.faculty), year: clampInt(p.year, 1, 7, 1),
    field: cleanName(p.field), semester: clampInt(p.semester, 1, 14, 1), modules,
  };
}

function buildCatalog(published) {
  const out = {};
  for(const [name, modules] of Object.entries(BUILTIN_MODULES)) {
    const [, year, field = '', semester] = name.match(/^Year (\d)(?: (\w+))? — Semester (\d+)$/);
    out[programId('SNV', +year, field, +semester)] = { faculty: 'SNV', year: +year, field, semester: +semester,
      modules: modules.map(m => ({ hasBothTd: false, tdWeight: 0.4, ...m })) };
  }
  for(const raw of published) {
    const p = cleanProgram(raw);
    if(p.faculty && p.faculty !== 'Custom' && p.modules.length) out[programId(p.faculty, p.year, p.field, p.semester)] = p;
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
