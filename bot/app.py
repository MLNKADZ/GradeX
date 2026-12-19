#!/usr/bin/env python3
"""
GradeX Telegram bot  -  everything is in this one file.

WHAT IT DOES
  Students pick faculty > level > field > sub-field > semester, type their marks one by one and get the average.
  It uses the same programs and the same formulas as the GradeX website. Buttons are inline, every step has
  Back and Restart, the last mark can be fixed, the language is Arabic or English, and /report sends a report or
  a suggestion to the Reports tab of the admin page (tagged #Telegram, with the sender's @username or name and picture).

WHERE THE PROGRAMS COME FROM  (so the bot also works alone)
  1. BUILTIN   the programs that ship with GradeX (written in this file, edit by hand if you like).
  2. APPROVED  a snapshot of what you approved on the website (also in this file).
  3. LIVE      downloaded from Firebase every SYNC_MINUTES and saved in catalog_cache.json, so newly approved programs
               appear without touching this file. If Firebase is down the bot keeps the last copy it had.
  To refresh the snapshot inside this file:   python app.py --snapshot
  To see what the bot knows:                  python app.py --check

RUN
  pip install "python-telegram-bot>=21"
  put the bot token in TOKEN below (or in the environment variable TELEGRAM_TOKEN), then:   python app.py
  Keep it running (systemd, screen, a hosting panel ...). Send /start to the bot.

KEEP THE TOKEN SECRET
  Anyone who has it controls the bot. Never commit the real token to GitHub and never upload this file with the real
  token into the public folder of the website (anyone could download it). The copy in the repository keeps "#####".
"""
import asyncio
import base64
import html
import json
import logging
import math
import os
import re
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

# ============================== SETTINGS ==============================
TOKEN = "#####"                      # <- your bot token
LOG_CHANNEL_ID = "-1003313257206"    # channel that receives every result (see /start notice below). "" turns it off
FIREBASE_PROJECT_ID = "unilink-4522d"
FIREBASE_API_KEY = "AIzaSyA5Q9Z_L3MQ_Vapyz36MUDUCabis3dQj48"   # public web key (same as firebase-config.js)
LIVE_SYNC = True                     # download newly approved programs from Firebase
SYNC_MINUTES = 5
CACHE_FILE = "catalog_cache.json"    # created next to this file; the bot also works without it
REPORT_MAX_CHARS = 500
# ======================================================================

logging.basicConfig(format="%(asctime)s - %(name)s - %(levelname)s - %(message)s", level=logging.INFO)
logger = logging.getLogger("gradex-bot")
SELF = os.path.abspath(__file__)

# ============================== PROGRAM DATA ==============================
# M(name, arabic name, emoji, coefficient, kind[, TD weight])   kind: "td" = TD/TP + exam, "tdtp" = TD and TP + exam, "exam" = exam only
# P(faculty, level 1-5, field, sub-field, semester, [modules])  level 1-3 = L1-L3, 4-5 = Master 1-2 (semesters 1-2 and 3-4)


def M(en, ar="", emoji="📘", coeff=2, kind="td", w=0.4):
    return {"en": en, "ar": ar, "emoji": emoji, "coeff": coeff, "kind": kind, "w": w}


def P(faculty, year, field, subfield, semester, modules):
    return {"faculty": faculty, "year": year, "field": field, "subfield": subfield, "semester": semester, "modules": modules}


# ==== BUILTIN-START ====
BUILTIN = [
  P("SNV", 1, "", "", 1, [
    M("Geography", "الجغرافيا", "📝", 3, "td"),
    M("Chemistry 1", "الكيمياء 1", "🧪", 3, "td"),
    M("Math", "الرياضيات", "📐", 2, "td"),
    M("BioCell", "بيولوجيا الخلية", "🔬", 4, "td"),
    M("TCE 1", "", "⚙️", 2, "exam"),
    M("MTT 1", "", "📊", 2, "exam"),
    M("HUSB", "", "🌐", 1, "exam"),
  ]),
  P("SNV", 1, "", "", 2, [
    M("Biologie Animale", "بيولوجيا حيوانية", "🐾", 3, "td"),
    M("Biologie Végétale", "بيولوجيا نباتية", "🌿", 3, "td"),
    M("Physics", "الفيزياء", "⚡", 3, "td"),
    M("Chemistry 2", "الكيمياء 2", "🧪", 3, "tdtp"),
    M("TCE 2", "", "⚙️", 2, "exam"),
    M("SVISE", "", "🧠", 2, "exam"),
    M("MTT 2", "", "📊", 1, "exam"),
  ]),
  P("SNV", 2, "Biotech", "", 3, [
    M("Biochemistry", "الكيمياء الحيوية", "🧬", 3, "td"),
    M("Biophysics", "الفيزياء الحيوية", "⚛️", 3, "td"),
    M("Genetics", "الوراثة", "🧬", 3, "td"),
    M("Biotech Intro", "مدخل البيوتكنولوجيا", "🧪", 3, "td"),
    M("TCE 3", "", "⚙️", 2, "exam"),
    M("EDD", "", "📚", 2, "exam"),
    M("Ethics", "الأخلاق", "🤝", 1, "exam"),
  ]),
  P("SNV", 2, "Biotech", "", 4, [
    M("Microbiology", "علم الجراثيم", "🧫", 4, "td"),
    M("Biotech Apps", "تطبيقات البيوتكنولوجيا", "🧬", 3, "td"),
    M("Biostatistics", "الإحصاء الحيوي", "📊", 3, "td"),
    M("Immunology", "المناعة", "🛡️", 2, "td"),
    M("Ecology", "البيئة", "🌍", 2, "td"),
    M("Mstev", "", "🧪", 2, "exam"),
    M("Informatics", "الإعلام الآلي", "💻", 1, "exam"),
  ]),
  P("SNV", 2, "Ecology", "", 3, [
    M("Plant Physiology", "فسيولوجيا النبات", "🌿", 2, "td"),
    M("Biophysics", "الفيزياء الحيوية", "⚛️", 3, "td"),
    M("Genetics", "الوراثة", "🧬", 3, "td"),
    M("Zoology", "علم الحيوان", "🐠", 3, "td"),
    M("TCE 3", "", "⚙️", 2, "exam"),
    M("EDD", "", "📚", 3, "td"),
    M("Ethics", "الأخلاق", "🤝", 1, "exam"),
  ]),
  P("SNV", 2, "Ecology", "", 4, [
    M("Microbiology", "علم الجراثيم", "🧫", 4, "td"),
    M("Botany", "علم النبات", "🌱", 3, "td"),
    M("Biostatistics", "الإحصاء الحيوي", "📊", 3, "td"),
    M("Pedology", "علم التربة", "🗺️", 2, "td"),
    M("Ecology", "البيئة", "🌍", 2, "td"),
    M("Mstev", "", "🧪", 2, "exam"),
    M("Informatics", "الإعلام الآلي", "💻", 1, "exam"),
  ]),
  P("SNV", 2, "SB", "", 3, [
    M("Biochemistry", "الكيمياء الحيوية", "🧬", 3, "td"),
    M("Biophysics", "الفيزياء الحيوية", "⚛️", 3, "td"),
    M("Genetics", "الوراثة", "🧬", 3, "td"),
    M("Zoology", "علم الحيوان", "🐠", 3, "td"),
    M("TCE 3", "", "⚙️", 2, "exam"),
    M("EDD", "", "📚", 2, "exam"),
    M("Ethics", "الأخلاق", "🤝", 1, "exam"),
  ]),
  P("SNV", 2, "SB", "", 4, [
    M("Microbiology", "علم الجراثيم", "🧫", 4, "td"),
    M("Botany", "علم النبات", "🌱", 3, "td"),
    M("Biostatistics", "الإحصاء الحيوي", "📊", 3, "td"),
    M("Immunology", "المناعة", "🛡️", 2, "td"),
    M("Ecology", "البيئة", "🌍", 2, "td"),
    M("Mstev", "", "🧪", 2, "exam"),
    M("Informatics", "الإعلام الآلي", "💻", 1, "exam"),
  ]),
  P("SNV", 3, "Biochimie", "", 5, [
    M("Enzymology", "علم الإنزيمات", "🧪", 3, "tdtp"),
    M("Biochemical Analysis Methods 1", "طرق التحليل البيوكيميائي 1", "🔬", 3, "td"),
    M("Metabolic Regulation", "التنظيم الأيضي", "⚙️", 3, "td"),
    M("Cellular and Functional Biochemistry", "الكيمياء الحيوية الخلوية والوظيفية", "🧬", 3, "td"),
    M("Cellular and Molecular Immunology", "المناعة الخلوية والجزيئية", "🛡️", 3, "td"),
    M("Scientific English 1", "الإنجليزية العلمية 1", "📘", 1, "exam"),
  ]),
  P("SNV", 3, "Microbiology", "", 5, [
    M("Microbial quality control techniques", "تقنيات مراقبة الجودة المكروبية", "📘", 3, "td"),
    M("Microbial genetics", "علم الوراثة الميكروبي", "📘", 2, "td"),
    M("Molecular biology and genetic engineering", "البيولوجيا الجزئية والهندسة الوراثية", "📘", 2, "td"),
    M("Open source", "البرامج مفتوحة المصدر", "📘", 1, "td"),
    M("Biochemical analysis techniques", "تقنيات التحليل البيوكيميائي", "📘", 1, "td"),
    M("Mycology, Algaeology, Virology", "علم الفطريات", "📘", 2, "td"),
    M("Scientific English", "الانجليزية العلمية", "📘", 1, "exam"),
    M("Microbial biochemistry", "الكيمياء الحيوية", "📘", 2, "td"),
    M("Taxonomy of prokaryotes", "تصنيف بدائيات النوات", "📘", 3, "td"),
  ]),
]
# ==== BUILTIN-END ====

# ==== APPROVED-START ==== (rewritten by: python app.py --snapshot)
APPROVED = [
  P("SNV", 3, "Microbiology", "", 5, [
    M("Microbial quality control techniques", "تقنيات مراقبة الجودة المكروبية", "📘", 3, "td"),
    M("Microbial genetics", "علم الوراثة الميكروبي", "📘", 2, "td"),
    M("Molecular biology and genetic engineerin", "البيولوجيا الجزئية والهندسة الوراثية", "📘", 2, "td"),
    M("Open source", "البرامج مفتوحة المصدر", "📘", 1, "td"),
    M("Biochemical analysis techniques", "تقنيات التحليل البيوكيميائي", "📘", 1, "td"),
    M("Mycology, Algaeology, Virology", "علم الفطريات", "📘", 2, "td"),
    M("Scientific English", "الانجليزية العلمية", "📘", 1, "exam"),
    M("Microbial biochemistry", "الكيمياء الحيوية", "📘", 2, "td"),
    M("Taxonomy  of prokaryotes", "تصنيف بدائيات النوات", "📘", 3, "td"),
  ]),
]
# ==== APPROVED-END ====
# ======================================================================

KINDS = ("td", "tdtp", "exam")


def clean_str(value, limit):
    value = re.sub(r"[\x00-\x1f\x7f]", " ", str(value or ""))
    return " ".join(value.split())[:limit]


def clean_program(raw):
    """Check a program (from this file, the cache or Firebase). Returns None when it is not usable."""
    try:
        faculty = clean_str(raw["faculty"], 60)
        year, semester = int(raw["year"]), int(raw["semester"])
        if not faculty or faculty == "Custom" or not 1 <= year <= 5 or not 1 <= semester <= 14:
            return None
        modules = []
        for m in raw["modules"][:20]:
            kind = m.get("kind") if m.get("kind") in KINDS else "td"
            w = float(m.get("w", 0.4))
            name = clean_str(m.get("en"), 40)
            if not name:
                continue
            modules.append({"en": name, "ar": clean_str(m.get("ar"), 40), "emoji": clean_str(m.get("emoji") or "📘", 8) or "📘",
                            "coeff": min(20, max(1, int(m.get("coeff", 2)))), "kind": kind,
                            "w": min(0.99, max(0.01, w)) if kind != "exam" else 0.4})
        if not modules:
            return None
        return {"faculty": faculty, "year": year, "field": clean_str(raw.get("field"), 60), "subfield": clean_str(raw.get("subfield"), 60),
                "semester": semester, "modules": modules}
    except (KeyError, TypeError, ValueError, AttributeError):
        return None


def pkey(p):
    return (p["faculty"], p["year"], p["field"], p["subfield"], p["semester"])


def from_site(doc):
    """A program as stored by the website (Firebase / approved-catalog.js) -> bot format."""
    mods = []
    for m in doc.get("modules", []):
        kind = "tdtp" if m.get("hasBothTd") else "td" if m.get("hasTd") else "exam"
        ar = m.get("labelAr") or ""
        mods.append({"en": m.get("labelEn"), "ar": "" if ar == m.get("labelEn") else ar, "emoji": m.get("emoji") or "📘",
                     "coeff": m.get("coeff", 2), "kind": kind, "w": m.get("tdWeight", 0.4)})
    return clean_program({"faculty": doc.get("faculty"), "year": doc.get("year"), "field": doc.get("field"),
                          "subfield": doc.get("subfield"), "semester": doc.get("semester"), "modules": mods})


# ============================== CATALOG (built-in + approved + live) ==============================
class Catalog:
    def __init__(self):
        self.base = {}
        for raw in BUILTIN + APPROVED:                 # later wins, like the website
            p = clean_program(raw)
            if p:
                self.base[pkey(p)] = p
        self.live = {}
        self.programs = dict(self.base)
        self.synced_at = 0.0
        self.sync_error = ""

    def set_live(self, programs):
        self.live = {pkey(p): p for p in programs}
        self.programs = {**self.base, **self.live}

    def load_cache(self):
        try:
            with open(os.path.join(os.path.dirname(SELF), CACHE_FILE), encoding="utf-8") as f:
                self.set_live([p for p in map(clean_program, json.load(f)) if p])
        except (OSError, ValueError):
            pass

    def save_cache(self):
        try:
            with open(os.path.join(os.path.dirname(SELF), CACHE_FILE), "w", encoding="utf-8") as f:
                json.dump(list(self.live.values()), f, ensure_ascii=False)
        except OSError as e:
            logger.warning("could not write cache: %s", e)

    # choices, in the order the student sees them
    def _where(self, **want):
        return [p for p in self.programs.values() if all(p[k] == v for k, v in want.items())]

    def faculties(self):
        names = sorted({p["faculty"] for p in self.programs.values()})
        return sorted(names, key=lambda n: (n != "SNV", n.lower()))

    def years(self, faculty):
        return sorted({p["year"] for p in self._where(faculty=faculty)})

    def fields(self, faculty, year):
        found = sorted({p["field"] for p in self._where(faculty=faculty, year=year)}, key=lambda f: (f == "", f.lower()))
        return found   # "" (common core) can be among them

    def subfields(self, faculty, year, field):
        return sorted({p["subfield"] for p in self._where(faculty=faculty, year=year, field=field)}, key=lambda f: (f == "", f.lower()))

    def semesters(self, faculty, year, field, subfield):
        return sorted({p["semester"] for p in self._where(faculty=faculty, year=year, field=field, subfield=subfield)})

    def get(self, faculty, year, field, subfield, semester):
        return self.programs.get((faculty, year, field, subfield, semester))


# ============================== FIREBASE (plain HTTPS, no extra library) ==============================
FS_ROOT = f"https://firestore.googleapis.com/v1/projects/{FIREBASE_PROJECT_ID}/databases/(default)/documents"


def fs_value(v):
    if "stringValue" in v:
        return v["stringValue"]
    if "integerValue" in v:
        return int(v["integerValue"])
    if "doubleValue" in v:
        return float(v["doubleValue"])
    if "booleanValue" in v:
        return v["booleanValue"]
    if "arrayValue" in v:
        return [fs_value(x) for x in v["arrayValue"].get("values", [])]
    if "mapValue" in v:
        return {k: fs_value(x) for k, x in v["mapValue"].get("fields", {}).items()}
    return None


def fetch_published():
    """All programs the owner published, in bot format. Raises on network or permission problems."""
    docs, token = [], None
    for _ in range(20):
        url = f"{FS_ROOT}/published?pageSize=300&key={urllib.parse.quote(FIREBASE_API_KEY)}" + (f"&pageToken={urllib.parse.quote(token)}" if token else "")
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "GradeXBot"}), timeout=20) as r:
            data = json.load(r)
        docs += data.get("documents", [])
        token = data.get("nextPageToken")
        if not token:
            break
    out = []
    for d in docs:
        p = from_site({k: fs_value(v) for k, v in d.get("fields", {}).items()})
        if p:
            out.append(p)
    return out


def fs_field(v):
    return {"integerValue": str(v)} if isinstance(v, int) else {"stringValue": str(v)}


def send_report_to_firebase(doc):
    """Create a document in `reports` (the same collection the website writes to). Raises on failure."""
    fields = {k: fs_field(v) for k, v in doc.items() if v not in ("", None)}
    fields["status"] = {"stringValue": "new"}
    body = {"writes": [{
        "update": {"name": f"projects/{FIREBASE_PROJECT_ID}/databases/(default)/documents/reports/tg{secrets.token_hex(9)}", "fields": fields},
        "updateTransforms": [{"fieldPath": "createdAt", "setToServerValue": "REQUEST_TIME"}],
        "currentDocument": {"exists": False},
    }]}
    req = urllib.request.Request(f"{FS_ROOT}:commit?key={urllib.parse.quote(FIREBASE_API_KEY)}", data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "User-Agent": "GradeXBot"}, method="POST")
    with urllib.request.urlopen(req, timeout=20) as r:
        r.read()


# ============================== TEXTS ==============================
T = {
    "en": {
        "choose_lang": "🌐 Choose your language / اختر لغتك",
        "welcome": "✨ Welcome to the <b>semester average calculator</b> ✨\n\n"
                   "Pick your faculty to start.\n"
                   "<i>Note: the marks you calculate are sent to the bot owner's log channel.</i>",
        "pick_faculty": "🏛 Choose your faculty:", "pick_year": "🎓 Choose your level:", "pick_field": "🧭 Choose your field:",
        "pick_sub": "🔎 Choose your sub-field:", "pick_sem": "📅 Choose the semester:",
        "common": "📘 Common core", "general": "General", "semester": "Semester", "year": "Year", "master": "Master",
        "back": "⬅ Back", "restart": "🔄 Restart", "language": "🌐 Language", "report": "📝 Report / suggest",
        "fix": "✏️ Fix last mark", "again": "🔄 New calculation", "cancel": "❌ Cancel",
        "ask_td": "TD/TP mark", "ask_td2": "TD mark", "ask_tp": "TP mark", "ask_exam": "Exam mark",
        "prompt": "{path}\n\nModule <b>{n}/{total}</b> · {emoji} <b>{name}</b> (coeff {coeff})\n✍️ Enter the <b>{what}</b> (0 to 20):",
        "bad_mark": "❌ Enter a number between 0 and 20 (for example 15.5).",
        "result": "📊 <b>{path}</b>\n\n{lines}\n\n🎓 <b>Semester average: <code>{avg}</code></b> {verdict}",
        "pass": "✅ Passed", "fail": "❌ Not passed",
        "no_programs": "⚠️ No programs are available right now. Try again later.",
        "stale": "This button is old. Use the latest message or send /start.",
        "use_buttons": "Use the buttons, or send /start to begin.",
        "rep_kind": "📝 What do you want to send?", "rep_report": "🐞 Report a mistake", "rep_sugg": "💡 Suggestion", "rep_other": "💬 Other",
        "rep_text": "✍️ Write your message ({min}-{max} characters). Say which module or coefficient is wrong if you can.",
        "rep_short": "❌ Too short or too long. Write between {min} and {max} characters.",
        "rep_wait": "⏳ Please wait a minute before sending another message.", "rep_many": "⏳ Too many messages. Try again later.",
        "rep_ok": "✅ Thank you! Your message was sent to the admin.", "rep_fail": "⚠️ Could not send it now. Please try again later with /report.",
        "lang_set": "✅ Language: English",
        "help": "I calculate your semester average.\n/start – begin\n/back – previous step\n/restart – start over\n/lang – language\n/report – report a mistake or suggest something",
        "error": "⚠️ Something went wrong. Send /start to try again.",
        "cmd_start": "Start", "cmd_back": "Previous step", "cmd_restart": "Start over", "cmd_lang": "Language", "cmd_report": "Report or suggest", "cmd_help": "Help",
    },
    "ar": {
        "choose_lang": "🌐 Choose your language / اختر لغتك",
        "welcome": "✨ مرحبا بيك في <b>حاسبة المعدل الفصلي</b> ✨\n\n"
                   "اختار الكلية باش نبداو.\n"
                   "<i>ملاحظة: النقاط اللي تحسبها تُرسل إلى قناة السجل الخاصة بمالك البوت.</i>",
        "pick_faculty": "🏛 اختار الكلية:", "pick_year": "🎓 اختار المستوى:", "pick_field": "🧭 اختار الشعبة:",
        "pick_sub": "🔎 اختار التخصص:", "pick_sem": "📅 اختار السداسي:",
        "common": "📘 جذع مشترك", "general": "عام", "semester": "السداسي", "year": "السنة", "master": "ماستر",
        "back": "⬅ رجوع", "restart": "🔄 من الأول", "language": "🌐 اللغة", "report": "📝 إبلاغ / اقتراح",
        "fix": "✏️ تصحيح آخر نقطة", "again": "🔄 حساب جديد", "cancel": "❌ إلغاء",
        "ask_td": "نقطة TD/TP", "ask_td2": "نقطة TD", "ask_tp": "نقطة TP", "ask_exam": "نقطة الامتحان",
        "prompt": "{path}\n\nالمقياس <b>{n}/{total}</b> · {emoji} <b>{name}</b> (المعامل {coeff})\n✍️ أدخل <b>{what}</b> (من 0 إلى 20):",
        "bad_mark": "❌ أدخل رقما بين 0 و20 (مثلا 15.5).",
        "result": "📊 <b>{path}</b>\n\n{lines}\n\n🎓 <b>معدل السداسي: <code>{avg}</code></b> {verdict}",
        "pass": "✅ ناجح", "fail": "❌ غير ناجح",
        "no_programs": "⚠️ ما فيه حتى برنامج متاح دوك. حاول مرة أخرى بعد شوية.",
        "stale": "هذا الزر قديم. استعمل آخر رسالة أو ابعث /start.",
        "use_buttons": "استعمل الأزرار، أو ابعث /start للبداية.",
        "rep_kind": "📝 واش تحب تبعث؟", "rep_report": "🐞 إبلاغ عن خطأ", "rep_sugg": "💡 اقتراح", "rep_other": "💬 شيء آخر",
        "rep_text": "✍️ اكتب رسالتك ({min}-{max} حرف). قولنا أي مقياس أو معامل فيه الغلط إذا تقدر.",
        "rep_short": "❌ الرسالة قصيرة بزاف أو طويلة بزاف. اكتب بين {min} و{max} حرف.",
        "rep_wait": "⏳ استنى دقيقة قبل ما تبعث رسالة أخرى.", "rep_many": "⏳ رسائل كثيرة. حاول لاحقا.",
        "rep_ok": "✅ شكرا! رسالتك وصلت للمسؤول.", "rep_fail": "⚠️ ما قدرناش نبعثوها دوك. حاول لاحقا بـ /report.",
        "lang_set": "✅ اللغة: العربية",
        "help": "نحسب لك معدل السداسي.\n/start – البداية\n/back – الخطوة السابقة\n/restart – من الأول\n/lang – اللغة\n/report – إبلاغ عن خطأ أو اقتراح",
        "error": "⚠️ صار خطأ. ابعث /start وحاول من جديد.",
        "cmd_start": "البداية", "cmd_back": "الخطوة السابقة", "cmd_restart": "من الأول", "cmd_lang": "اللغة", "cmd_report": "إبلاغ أو اقتراح", "cmd_help": "مساعدة",
    },
}
ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩٫،", "0123456789..")


def shown(score):
    """Rounded like the website (2 decimals)."""
    return math.floor(score * 100 + 1e-7 + 0.5) / 100


def fmt(score):
    return f"{shown(score):.2f}"


def module_score(module, marks):
    """marks: [td (, tp), exam] or [exam]. Same formula as the website."""
    if module["kind"] == "exam":
        return marks[0]
    td, exam = marks[:-1], marks[-1]
    return sum(td) / len(td) * module["w"] + exam * (1 - module["w"])


def semester_average(program, scores):
    total = sum(m["coeff"] for m in program["modules"])
    return sum(s * m["coeff"] for s, m in zip(scores, program["modules"])) / total


# ============================== CONVERSATION (no Telegram code in here) ==============================
class Reply:
    def __init__(self, text=None, rows=None, edit=False, alert=None, effects=None):
        self.text, self.rows, self.edit, self.alert, self.effects = text, rows or [], edit, alert, effects or []


STAGES = ("faculty", "year", "field", "sub", "sem")


class Flow:
    def __init__(self, catalog, clock=time.time):
        self.cat, self.clock = catalog, clock
        self.lang = None
        self.report_times = []
        self.user = {}
        self.restart_state()

    def restart_state(self):
        self.ch, self.order, self.marks = {}, [], []
        self.opts, self.menu, self.stage = [], secrets.randbelow(9000) + 1000, None
        self.mode, self.rep, self.prog, self.prog_sig, self.steps = "calc", None, None, None, []

    # ---------- helpers ----------
    def t(self, key, **kw):
        s = T[self.lang or "en"][key]
        return s.format(**kw) if kw else s

    def year_label(self, y):
        return f"{self.t('master')} {y - 3}" if y > 3 else f"{self.t('year')} {y}"

    def sem_label(self, n):
        return f"{self.t('semester')} {n}"

    def new_menu(self):
        self.menu += 1
        return self.menu

    def cb(self, action):
        return f"{self.menu}:{action}"

    def path_text(self):
        c = self.ch
        parts = []
        if "faculty" in c:
            parts.append(c["faculty"])
        if "year" in c:
            parts.append(self.year_label(c["year"]))
        if c.get("field"):
            parts.append(c["field"])
        if c.get("sub"):
            parts.append(c["sub"])
        if "sem" in c:
            parts.append(self.sem_label(c["sem"]))
        return html.escape(" · ".join(parts))

    def resolve(self):
        """(stage, options) of the next question, or ("marks", None) when the program is known. Steps with no choice are skipped."""
        c, cat = self.ch, self.cat
        eff = dict(c)
        for stage in STAGES:
            if stage in eff:
                continue
            if stage == "faculty":
                opts = cat.faculties()
            elif stage == "year":
                opts = cat.years(eff["faculty"])
            elif stage == "field":
                opts = cat.fields(eff["faculty"], eff["year"])
                if opts in ([], [""]):
                    eff["field"] = ""
                    continue
            elif stage == "sub":
                opts = cat.subfields(eff["faculty"], eff["year"], eff["field"])
                if opts in ([], [""]):
                    eff["sub"] = ""
                    continue
            else:
                opts = cat.semesters(eff["faculty"], eff["year"], eff["field"], eff["sub"])
            return stage, opts, eff
        return "marks", None, eff

    def option_label(self, stage, value, all_opts):
        if stage == "year":
            return self.year_label(value)
        if stage == "sem":
            return self.sem_label(value)
        if value == "":
            return self.t("common") if stage == "field" else self.t("general")
        return value

    def nav_row(self, first=False):
        if first:
            return [(self.t("language"), self.cb("lang")), (self.t("report"), self.cb("rep"))]
        return [(self.t("back"), self.cb("b")), (self.t("restart"), self.cb("r"))]

    # ---------- screens ----------
    def screen(self, edit=False, intro=""):
        """The current question as a Reply."""
        if self.lang is None:
            self.stage = "lang"
            self.new_menu()
            return Reply(self.t("choose_lang"), [[("العربية", self.cb("L:ar")), ("English", self.cb("L:en"))]], edit)
        if self.mode == "report":
            return self.report_screen(edit)
        stage, opts, eff = self.resolve()
        self.stage = stage
        if stage == "marks":
            return self.marks_screen(eff, edit)
        if not opts:
            self.new_menu()
            return Reply(self.t("no_programs"), [[(self.t("restart"), self.cb("r"))]], edit)
        self.opts = opts
        self.new_menu()
        title = {"faculty": "pick_faculty", "year": "pick_year", "field": "pick_field", "sub": "pick_sub", "sem": "pick_sem"}[stage]
        per_row = 1 if stage in ("faculty", "field", "sub") and any(len(str(o)) > 14 for o in opts) else 2
        rows, row = [], []
        for i, o in enumerate(opts):
            row.append((self.option_label(stage, o, opts), self.cb(i)))
            if len(row) == per_row:
                rows.append(row)
                row = []
        if row:
            rows.append(row)
        rows.append(self.nav_row(first=(stage == "faculty")))
        text = (self.path_text() + "\n\n" if self.path_text() else "") + self.t(title)
        return Reply(intro + text, rows, edit)

    def marks_screen(self, eff, edit):
        prog = self.cat.get(eff["faculty"], eff["year"], eff["field"], eff["sub"], eff["sem"])
        if prog is None:     # the program disappeared (unpublished) while the student was typing
            self.restart_state()
            return self.screen(edit)
        sig = (pkey(prog), tuple((m["kind"], m["coeff"]) for m in prog["modules"]))
        changed = self.prog is None or sig != self.prog_sig
        self.prog, self.prog_sig = prog, sig       # a background sync replaces the dicts: only restart when the program really changed
        if changed:
            self.steps = [(i, part) for i, m in enumerate(prog["modules"])
                          for part in (("td", "tp", "exam") if m["kind"] == "tdtp" else ("td", "exam") if m["kind"] == "td" else ("exam",))]
            self.marks = []
        if len(self.marks) >= len(self.steps):
            return self.result_screen(edit)
        mi, part = self.steps[len(self.marks)]
        m = prog["modules"][mi]
        what = self.t({"td": "ask_td" if m["kind"] == "td" else "ask_td2", "tp": "ask_tp", "exam": "ask_exam"}[part])
        self.new_menu()
        name = html.escape((m["ar"] if self.lang == "ar" and m["ar"] else m["en"]))
        text = self.t("prompt", path=self.path_text(), n=mi + 1, total=len(prog["modules"]), emoji=html.escape(m["emoji"]), name=name, coeff=m["coeff"], what=what)
        return Reply(text, [self.nav_row()], edit)

    def result_screen(self, edit):
        prog = self.prog
        scores, i = [], 0
        for m in prog["modules"]:
            n = {"exam": 1, "td": 2, "tdtp": 3}[m["kind"]]
            scores.append(module_score(m, self.marks[i:i + n]))
            i += n
        avg = semester_average(prog, scores)
        lines = []
        for m, s in zip(prog["modules"], scores):
            name = html.escape(m["ar"] if self.lang == "ar" and m["ar"] else m["en"])
            lines.append(f"• {html.escape(m['emoji'])} {name}: <code>{fmt(s)}</code> ×{m['coeff']}")
        verdict = self.t("pass") if shown(avg) >= 10 else self.t("fail")
        text = self.t("result", path=self.path_text(), lines="\n".join(lines), avg=fmt(avg), verdict=verdict)
        self.new_menu()
        rows = [[(self.t("fix"), self.cb("b")), (self.t("again"), self.cb("r"))], [(self.t("report"), self.cb("rep"))]]
        results = {(m["en"]): s for m, s in zip(prog["modules"], scores)}
        title = " · ".join(filter(None, [prog["faculty"], f"Year {prog['year']}" if prog["year"] <= 3 else f"Master {prog['year'] - 3}",
                                          prog["field"], prog["subfield"], f"Semester {prog['semester']}"]))
        return Reply(text, rows, edit, effects=[("log", {"user": dict(self.user), "title": title, "results": results, "overall": avg})])

    def report_screen(self, edit):
        self.new_menu()
        if self.rep["kind"] is None:
            rows = [[(self.t("rep_report"), self.cb("K:report"))], [(self.t("rep_sugg"), self.cb("K:suggestion")), (self.t("rep_other"), self.cb("K:other"))],
                    [(self.t("cancel"), self.cb("x"))]]
            return Reply(self.t("rep_kind"), rows, edit)
        return Reply(self.t("rep_text", min=5, max=REPORT_MAX_CHARS), [[(self.t("back"), self.cb("rb")), (self.t("cancel"), self.cb("x"))]], edit)

    # ---------- events ----------
    def start(self, user):
        self.user = user
        self.restart_state()
        if self.lang is None:
            return self.screen()
        return self.screen(intro=self.t("welcome") + "\n\n")

    def press(self, data, user):
        self.user = user
        menu, _, action = data.partition(":")
        if self.stage is None or menu != str(self.menu):
            return Reply(alert=self.t("stale"))
        if action.startswith("L:"):                      # language
            self.lang = action[2:] if action[2:] in T else "en"
            if self.ch or self.marks or self.mode == "report":
                return self.screen(edit=True)
            return self.screen(edit=True, intro=self.t("welcome") + "\n\n")
        if action == "lang":
            self.new_menu()
            self.stage = "lang"
            return Reply(self.t("choose_lang"), [[("العربية", self.cb("L:ar")), ("English", self.cb("L:en"))]], True)
        if action == "r":
            self.restart_state()
            return self.screen(edit=True)
        if action == "rep":
            return self.open_report(user, edit=True)
        if self.mode == "report":
            return self.press_report(action)
        if action == "b":
            return self.back()
        if action.isdigit() and self.stage in STAGES and int(action) < len(self.opts):
            self.ch[self.stage] = self.opts[int(action)]
            self.order.append(self.stage)
            return self.screen(edit=True)
        return Reply(alert=self.t("stale"))

    def open_report(self, user, edit=False):
        self.user = user
        self.mode, self.rep = "report", {"kind": None}
        return self.screen(edit=edit)

    def back(self):
        if self.marks:
            self.marks.pop()
        elif self.order:
            self.ch.pop(self.order.pop(), None)
            self.prog = None
        return self.screen(edit=True)

    def press_report(self, action):
        if action == "x":
            self.mode, self.rep = "calc", None
            return self.screen(edit=True)
        if action.startswith("K:") and action[2:] in ("report", "suggestion", "other"):
            self.rep["kind"] = action[2:]
            return self.screen(edit=True)
        if action == "rb":
            self.rep["kind"] = None
            return self.screen(edit=True)
        return Reply(alert=self.t("stale"))

    def text(self, message, user):
        self.user = user
        if self.lang is None or self.stage is None:
            return Reply(self.t("use_buttons"))
        if self.mode == "report":
            return self.report_text(message)
        if self.stage != "marks" or len(self.marks) >= len(self.steps):    # not asking for a mark (e.g. the result is on screen)
            return Reply(self.t("use_buttons"))
        try:
            value = float(message.strip().translate(ARABIC_DIGITS).replace(",", "."))
        except ValueError:
            return Reply(self.t("bad_mark"))
        if not 0 <= value <= 20:
            return Reply(self.t("bad_mark"))
        self.marks.append(value)
        return self.screen()

    def report_text(self, message):
        if self.rep["kind"] is None:
            return self.screen()
        message = " ".join(message.split())
        if not 5 <= len(message) <= REPORT_MAX_CHARS:
            return Reply(self.t("rep_short", min=5, max=REPORT_MAX_CHARS))
        now = self.clock()
        self.report_times = [x for x in self.report_times if now - x < 3600]
        if self.report_times and now - self.report_times[-1] < 60:
            return Reply(self.t("rep_wait"))
        if len(self.report_times) >= 5:
            return Reply(self.t("rep_many"))
        self.report_times.append(now)
        doc = {"kind": self.rep["kind"], "message": message}
        if self.prog:                      # a program is chosen: tell the admin which one (like the website does)
            p = self.prog
            doc.update(faculty=p["faculty"], year=p["year"], field=p["field"], subfield=p["subfield"], semester=p["semester"])
        return Reply(effects=[("report", {"user": dict(self.user), "doc": doc})])

    def finish_report(self, ok):
        """Called after the report was (not) sent: say so, then show the question the student was on."""
        self.mode, self.rep = "calc", None
        screen = self.screen()
        screen.text = self.t("rep_ok" if ok else "rep_fail") + "\n\n" + (screen.text or "")
        return screen


# ============================== TELEGRAM ==============================
try:
    from telegram import BotCommand, InlineKeyboardButton, InlineKeyboardMarkup, Update
    from telegram.constants import ParseMode
    from telegram.error import BadRequest, TelegramError
    from telegram.ext import ApplicationBuilder, CallbackQueryHandler, CommandHandler, ContextTypes, MessageHandler, filters
except ImportError:      # lets "--snapshot" and "--check" run without the telegram library
    Update = ContextTypes = None

CATALOG = Catalog()


def user_info(update):
    u = update.effective_user
    return {"id": u.id, "username": u.username, "full_name": u.full_name}


def keyboard(rows):
    return InlineKeyboardMarkup([[InlineKeyboardButton(label, callback_data=data) for label, data in row] for row in rows]) if rows else None


def get_flow(context):
    flow = context.user_data.get("flow")
    if flow is None:
        flow = context.user_data["flow"] = Flow(CATALOG)
        flow.lang = context.user_data.get("lang")
    return flow


async def log_to_channel(context, payload):
    """Result log for the owner (unchanged behaviour: name, id, username and marks go to the channel)."""
    if not LOG_CHANNEL_ID:
        return
    try:
        u = payload["user"]
        username = f"@{u['username']}" if u.get("username") else "none"
        text = (f"👤 User: <b>{html.escape(u.get('full_name') or 'Unknown')}</b>\n🆔 ID: <code>{u.get('id')}</code>\n📛 Username: {html.escape(username)}\n\n"
                f"📚 {html.escape(payload['title'])} Results:\n\n"
                + "\n".join(f"• {html.escape(name)}: <code>{fmt(score)}</code>" for name, score in payload["results"].items())
                + f"\n\n🎓 Final Average: <code>{fmt(payload['overall'])}</code>")
        await context.bot.send_message(chat_id=LOG_CHANNEL_ID, text=text, parse_mode=ParseMode.HTML)
    except Exception as e:      # never break the student's answer because of the log
        logger.error("Failed to log to channel: %s", e)


async def profile_picture(bot, user_id):
    """Smallest profile picture as base64 (about 160 px), or "" when there is none or it is not allowed."""
    try:
        photos = await bot.get_user_profile_photos(user_id, limit=1)
        if not photos.total_count:
            return ""
        smallest = min(photos.photos[0], key=lambda s: s.width * s.height)
        data = bytes(await (await bot.get_file(smallest.file_id)).download_as_bytearray())
        return base64.b64encode(data).decode() if len(data) <= 28000 else ""
    except Exception as e:
        logger.info("no profile picture: %s", e)
        return ""


async def send_report(context, payload):
    u, doc = payload["user"], dict(payload["doc"])
    doc.update(source="telegram", tgName=clean_str(u.get("full_name"), 60), tgUsername=clean_str(u.get("username"), 40),
               tgPhoto=await profile_picture(context.bot, u["id"]))
    doc["message"] = doc["message"][:REPORT_MAX_CHARS]
    try:
        await asyncio.to_thread(send_report_to_firebase, doc)
        return True
    except Exception as e:
        logger.error("report failed: %s", e)
        return False


async def deliver(update, context, flow, reply):
    """Show a Reply, then run its side effects."""
    query = update.callback_query
    if query:
        await query.answer(text=reply.alert)
    if reply.text is not None:
        markup = keyboard(reply.rows)
        sent = None
        try:
            if query and reply.edit:
                sent = await query.edit_message_text(reply.text, parse_mode=ParseMode.HTML, reply_markup=markup)
            else:
                target = query.message if query else update.message
                await clear_old_keyboard(context, flow)
                sent = await target.reply_text(reply.text, parse_mode=ParseMode.HTML, reply_markup=markup)
        except BadRequest as e:
            if "not modified" not in str(e).lower():
                raise
        if sent is not None and not isinstance(sent, bool):
            flow_msg(context, sent)
    for kind, payload in reply.effects:
        if kind == "log":
            await log_to_channel(context, payload)
        elif kind == "report":
            ok = await send_report(context, payload)
            await deliver(update, context, flow, flow.finish_report(ok))


def flow_msg(context, message):
    context.user_data["last_prompt"] = (message.chat_id, message.message_id)


async def clear_old_keyboard(context, flow):
    last = context.user_data.pop("last_prompt", None)
    if last:
        try:
            await context.bot.edit_message_reply_markup(chat_id=last[0], message_id=last[1], reply_markup=None)
        except TelegramError:
            pass


async def cmd_start(update, context):
    flow = get_flow(context)
    await deliver(update, context, flow, flow.start(user_info(update)))
    context.user_data["lang"] = flow.lang


async def cmd_restart(update, context):
    flow = get_flow(context)
    flow.user = user_info(update)
    flow.restart_state()
    await deliver(update, context, flow, flow.screen())


async def cmd_back(update, context):
    flow = get_flow(context)
    if flow.lang is None or flow.stage is None:
        return await cmd_start(update, context)
    reply = flow.back() if flow.mode == "calc" else flow.screen()
    reply.edit = False
    await deliver(update, context, flow, reply)


async def cmd_lang(update, context):
    flow = get_flow(context)
    flow.user = user_info(update)
    flow.new_menu()
    flow.stage = "lang"
    await deliver(update, context, flow, Reply(T["en"]["choose_lang"], [[("العربية", flow.cb("L:ar")), ("English", flow.cb("L:en"))]]))


async def cmd_report(update, context):
    flow = get_flow(context)
    flow.user = user_info(update)
    if flow.lang is None:
        return await cmd_start(update, context)
    await deliver(update, context, flow, flow.open_report(user_info(update)))


async def cmd_help(update, context):
    flow = get_flow(context)
    await update.message.reply_text(flow.t("help"))


async def on_button(update, context):
    flow = get_flow(context)
    reply = flow.press(update.callback_query.data or "", user_info(update))
    context.user_data["lang"] = flow.lang
    await deliver(update, context, flow, reply)


async def on_text(update, context):
    flow = get_flow(context)
    await deliver(update, context, flow, flow.text(update.message.text or "", user_info(update)))


async def on_error(update, context):
    logger.error("Unhandled error", exc_info=context.error)
    try:
        if update and getattr(update, "effective_message", None):
            lang = (context.user_data or {}).get("lang") or "en"
            await update.effective_message.reply_text(T[lang]["error"])
    except Exception:
        pass


async def sync_once():
    if not LIVE_SYNC:
        return
    try:
        programs = await asyncio.to_thread(fetch_published)
        CATALOG.set_live(programs)
        CATALOG.synced_at, CATALOG.sync_error = time.time(), ""
        CATALOG.save_cache()
        logger.info("synced %d live programs", len(programs))
    except Exception as e:     # offline or Firebase down: keep what we have
        CATALOG.sync_error = str(e)
        logger.warning("sync failed, using the programs already known: %s", e)


async def sync_loop():
    while True:
        await sync_once()
        await asyncio.sleep(max(1, SYNC_MINUTES) * 60)


async def post_init(app):
    for lang, code in (("en", None), ("ar", "ar")):
        t = T[lang]
        commands = [BotCommand("start", t["cmd_start"]), BotCommand("back", t["cmd_back"]), BotCommand("restart", t["cmd_restart"]),
                    BotCommand("lang", t["cmd_lang"]), BotCommand("report", t["cmd_report"]), BotCommand("help", t["cmd_help"])]
        try:
            await app.bot.set_my_commands(commands, language_code=code)
        except TelegramError as e:
            logger.warning("could not set commands: %s", e)
    app.create_task(sync_loop())


def build_application(token):
    app = ApplicationBuilder().token(token).post_init(post_init).build()
    private = filters.ChatType.PRIVATE
    for name, fn in (("start", cmd_start), ("restart", cmd_restart), ("back", cmd_back), ("lang", cmd_lang), ("report", cmd_report),
                     ("help", cmd_help), ("cancel", cmd_restart)):
        app.add_handler(CommandHandler(name, fn, filters=private))
    app.add_handler(CallbackQueryHandler(on_button))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND & private, on_text))
    app.add_error_handler(on_error)
    return app


# ============================== SNAPSHOT / CHECK ==============================
def render_programs(programs):
    def q(s):
        return json.dumps(s, ensure_ascii=False)
    out = []
    for p in sorted(programs, key=lambda p: (p["faculty"], p["year"], p["field"], p["subfield"], p["semester"])):
        mods = []
        for m in p["modules"]:
            w = f", {m['w']}" if m["kind"] != "exam" and abs(m["w"] - 0.4) > 1e-9 else ""
            mods.append(f"    M({q(m['en'])}, {q(m['ar'])}, {q(m['emoji'])}, {m['coeff']}, {q(m['kind'])}{w}),")
        out.append(f"  P({q(p['faculty'])}, {p['year']}, {q(p['field'])}, {q(p['subfield'])}, {p['semester']}, [\n" + "\n".join(mods) + "\n  ]),")
    return "\n".join(out)


def snapshot():
    """Rewrite the APPROVED block of this file with everything that is live on the website now."""
    programs = fetch_published()
    with open(SELF, encoding="utf-8") as f:
        source = f.read()
    pattern = re.compile(r"(# ==== APPROVED-START ====[^\n]*\nAPPROVED = \[\n)(.*?)(\n\]\n# ==== APPROVED-END ====)", re.S)
    if not pattern.search(source):
        sys.exit("Could not find the APPROVED block in this file.")
    with open(SELF + ".bak", "w", encoding="utf-8") as f:
        f.write(source)
    new = pattern.sub(lambda m: m.group(1) + render_programs(programs) + m.group(3), source, count=1)
    compile(new, SELF, "exec")      # never save a file that does not even parse
    with open(SELF, "w", encoding="utf-8") as f:
        f.write(new)
    print(f"Snapshot saved: {len(programs)} approved program(s). The old file is app.py.bak.")


def check():
    print(f"built-in {len(BUILTIN)}, approved snapshot {len(APPROVED)}, in the catalog {len(CATALOG.base)}")
    try:
        live = fetch_published()
        print(f"live on Firebase: {len(live)} program(s)")
        CATALOG.set_live(live)
    except Exception as e:
        print("Firebase not reachable:", e)
    for f in CATALOG.faculties():
        for y in CATALOG.years(f):
            print(f"  {f} · year {y}: {sum(1 for p in CATALOG.programs.values() if p['faculty'] == f and p['year'] == y)} program(s)")


def main():
    if "--snapshot" in sys.argv:
        return snapshot()
    if "--check" in sys.argv:
        return check()
    token = TOKEN if TOKEN not in ("", "#####") else os.getenv("TELEGRAM_TOKEN", "")
    if not token:
        sys.exit("Put your bot token in TOKEN at the top of app.py (or set TELEGRAM_TOKEN).")
    if Update is None:
        sys.exit('Install the library first:  pip install "python-telegram-bot>=21"')
    CATALOG.load_cache()
    # Always start on a fresh event loop. In a console (PythonAnywhere, IDLE, a notebook) the previous run leaves a
    # closed loop behind and the bot would stop at once with "Event loop is closed".
    asyncio.set_event_loop(asyncio.new_event_loop())
    build_application(token).run_polling()


if __name__ == "__main__":
    main()
