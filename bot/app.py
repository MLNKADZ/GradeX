#!/usr/bin/env python3
"""
GradeX Telegram bot  -  everything is in this one file.

WHAT IT DOES
  Students pick faculty > level > field > sub-field > semester, type their marks one by one and get the average.
  It uses the same programs and the same formulas as the GradeX website. It uses the classic keyboard at the bottom of the chat; every step has
  Back and Restart keys, the last mark can be fixed with "Fix last mark", the language is Arabic or English, and /report sends a report or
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
# The keyboard keys and the text a student types are the same strings, so every label below must stay unique.
T = {
    "en": {
        "choose_lang": "🌐 Choose your language / اختر لغتك",
        "welcome": "✨ Welcome to the semester average calculator ✨\n\n"
                   "First, tell me what you want to calculate:\n"
                   "<i>Note: the marks you calculate are sent to the bot owner's log channel.</i>",
        "pick_faculty": "🏛 Which faculty?", "pick_year": "🎓 Which year are you in?", "pick_field": "🧭 Which field?",
        "pick_sub": "🔎 Which sub-field?", "pick_sem": "📅 Which semester?",
        "common": "📘 Common core", "general": "General", "semester": "Semester", "year": "Year", "master": "Master",
        "back": "⬅ Back", "restart": "🔄 Restart", "language": "🌐 Language", "report": "📝 Report / suggest",
        "fix": "✏️ Fix last mark", "cancel": "❌ Cancel",
        "exam": "Exam",
        "prompt": "{emoji} Enter {what} {name} score:",
        "bad_mark": "❌ Enter a number between 0 and 20 (for example 15.5).",
        "result_head": "╔═══ 📊 {title} Results ═══╗",
        "result_avg": "🎓 Your {what} Semester {n} Average: <code>{avg}</code>",
        "no_programs": "⚠️ No programs are available right now. Try again later.",
        "use_keys": "👇 Please use the keys below, or send /start to begin.",
        "pick_again": "❓ I did not understand that. Use the keys below.\n\n",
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
        "welcome": "✨ مرحبا بيك في حاسبة المعدل الفصلي ✨\n\n"
                   "أول حاجة، قولي واش راح تحسب:\n"
                   "<i>ملاحظة: النقاط اللي تحسبها تُرسل إلى قناة السجل الخاصة بمالك البوت.</i>",
        "pick_faculty": "🏛 أي كلية؟", "pick_year": "🎓 في أي سنة راك؟", "pick_field": "🧭 أي شعبة؟",
        "pick_sub": "🔎 أي تخصص؟", "pick_sem": "📅 أي سداسي؟",
        "common": "📘 جذع مشترك", "general": "عام", "semester": "السداسي", "year": "السنة", "master": "ماستر",
        "back": "⬅ رجوع", "restart": "🔄 من الأول", "language": "🌐 اللغة", "report": "📝 إبلاغ / اقتراح",
        "fix": "✏️ تصحيح آخر نقطة", "cancel": "❌ إلغاء",
        "exam": "الامتحان",
        "prompt": "{emoji} دخل نقطة {what} {name}:",
        "bad_mark": "❌ دخل رقم بين 0 و20 (مثلا 15.5).",
        "result_head": "╔═══ 📊 نتائج {title} ═══╗",
        "result_avg": "🎓 معدلك في {what} {sem}: <code>{avg}</code>",
        "no_programs": "⚠️ ما فيه حتى برنامج متاح دوك. حاول مرة أخرى بعد شوية.",
        "use_keys": "👇 استعمل الأزرار اللي لتحت، ولا ابعث /start للبداية.",
        "pick_again": "❓ ما فهمتش. استعمل الأزرار اللي لتحت.\n\n",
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
LANG_KEYS = {"العربية": "ar", "English": "en"}
NAV_KEYS = ("back", "restart", "fix", "language", "report", "cancel", "rep_report", "rep_sugg", "rep_other")
REPORT_KINDS = {"rep_report": "report", "rep_sugg": "suggestion", "rep_other": "other"}
ARABIC_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩٫،", "0123456789..")
# Lab modules are asked as "TP" (like the old bot), every other module with a TD mark as "TD"
LAB_MODULE = re.compile(r"microbiolog|botan|zoolog|plant phys|biocell|animale|v[ée]g[ée]tale", re.I)


def nav_key(text):
    """Which keyboard key (in either language) did the student press? None when it is something else."""
    text = (text or "").strip()
    for key in NAV_KEYS:
        if any(T[lang][key] == text for lang in T):
            return key
    return None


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
    """text (HTML) + the reply-keyboard rows (lists of key labels) + side effects to run afterwards."""
    def __init__(self, text=None, rows=None, effects=None):
        self.text, self.rows, self.effects = text, rows or [], effects or []


STAGES = ("faculty", "year", "field", "sub", "sem")


class Flow:
    """One student's conversation. Everything the student presses on the keyboard arrives as plain text."""
    def __init__(self, catalog, clock=time.time):
        self.cat, self.clock = catalog, clock
        self.lang = None
        self.report_times = []
        self.user = {}
        self.restart_state()

    def restart_state(self):
        self.ch, self.order, self.marks = {}, [], []
        self.labels, self.stage, self.picking = {}, None, False
        self.mode, self.rep, self.prog, self.prog_sig, self.steps = "calc", None, None, None, []

    # ---------- helpers ----------
    def t(self, key, **kw):
        s = T[self.lang or "en"][key]
        return s.format(**kw) if kw else s

    def year_label(self, y, lang=None):
        T_ = T[lang or self.lang or "en"]
        return f"{T_['master']} {y - 3}" if y > 3 else f"{T_['year']} {y}"

    def sem_label(self, n, lang=None):
        return f"{T[lang or self.lang or 'en']['semester']} {n}"

    def path_parts(self, lang=None):
        c = self.ch
        parts = []
        if "year" in c:
            parts.append(self.year_label(c["year"], lang))
        if c.get("field"):
            parts.append(c["field"])
        if c.get("sub"):
            parts.append(c["sub"])
        if "sem" in c:
            parts.append(self.sem_label(c["sem"], lang))
        return parts

    def resolve(self):
        """(stage, options, effective choices) of the next question, or ("marks", None, ...) when the program is known.
        Steps with nothing to choose are skipped."""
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

    def option_label(self, stage, value, lang):
        if stage == "year":
            return self.year_label(value, lang)
        if stage == "sem":
            return self.sem_label(value, lang)
        if value == "":
            return T[lang]["common"] if stage == "field" else T[lang]["general"]
        return str(value)

    def nav_row(self, *keys):
        return [self.t(k) for k in keys]

    # ---------- screens ----------
    def lang_screen(self):
        self.picking = True
        return Reply(T["en"]["choose_lang"], [["العربية", "English"]])

    def screen(self, intro=""):
        """The current question as a Reply."""
        if self.lang is None or self.picking:
            return self.lang_screen()
        if self.mode == "report":
            return self.report_screen()
        stage, opts, eff = self.resolve()
        self.stage = stage
        if stage == "marks":
            return self.marks_screen(eff, intro)
        if not opts:
            self.labels = {}
            return Reply(intro + self.t("no_programs"), [self.nav_row("restart")])
        # a student may type the key text of either language, so both are accepted
        self.labels = {self.option_label(stage, o, lang): o for o in opts for lang in T}
        mine = [self.option_label(stage, o, self.lang) for o in opts]
        per_row = 1 if any(len(x) > 14 for x in mine) else 2
        rows = [mine[i:i + per_row] for i in range(0, len(mine), per_row)]
        rows.append(self.nav_row("language", "report") if stage == "faculty" else self.nav_row("back", "restart"))
        title = {"faculty": "pick_faculty", "year": "pick_year", "field": "pick_field", "sub": "pick_sub", "sem": "pick_sem"}[stage]
        return Reply(intro + self.t(title), rows)

    def marks_rows(self):
        return [self.nav_row("fix", "back", "restart")] if self.marks else [self.nav_row("back", "restart")]

    def marks_screen(self, eff, intro=""):
        prog = self.cat.get(eff["faculty"], eff["year"], eff["field"], eff["sub"], eff["sem"])
        if prog is None:     # the program disappeared (unpublished) while the student was typing
            self.restart_state()
            return self.screen(intro)
        sig = (pkey(prog), tuple((m["kind"], m["coeff"]) for m in prog["modules"]))
        changed = self.prog is None or sig != self.prog_sig
        self.prog, self.prog_sig = prog, sig       # a background sync replaces the dicts: only restart when the program really changed
        if changed:
            self.steps = [(i, part) for i, m in enumerate(prog["modules"])
                          for part in (("td", "tp", "exam") if m["kind"] == "tdtp" else ("td", "exam") if m["kind"] == "td" else ("exam",))]
            self.marks = []
        if len(self.marks) >= len(self.steps):
            return self.result_screen()
        mi, part = self.steps[len(self.marks)]
        m = prog["modules"][mi]
        what = {"td": "TP" if (m["kind"] == "td" and LAB_MODULE.search(m["en"])) else "TD", "tp": "TP", "exam": self.t("exam")}[part]
        name = html.escape(m["ar"] if self.lang == "ar" and m["ar"] else m["en"])
        return Reply(intro + self.t("prompt", emoji=html.escape(m["emoji"]), what=what, name=name), self.marks_rows())

    def result_rows(self):
        return [self.nav_row("fix", "restart"), self.nav_row("report", "language")]

    def result_screen(self):
        prog = self.prog
        scores, i = [], 0
        for m in prog["modules"]:
            n = {"exam": 1, "td": 2, "tdtp": 3}[m["kind"]]
            scores.append(module_score(m, self.marks[i:i + n]))
            i += n
        avg = semester_average(prog, scores)
        names = [m["ar"] if self.lang == "ar" and m["ar"] else m["en"] for m in prog["modules"]]
        width = max(len(n) for n in names) + 1
        lines = [f"• {m['emoji']} {(n + ':').ljust(width)} {fmt(s):>5}" for m, n, s in zip(prog["modules"], names, scores)]
        parts = [prog["faculty"]] + self.path_parts()
        what = prog["field"] or prog["subfield"] or prog["faculty"]
        text = (self.t("result_head", title=html.escape(" - ".join(parts))) + "\n\n<pre>" + html.escape("\n".join(lines)) + "</pre>\n\n"
                + self.t("result_avg", what=html.escape(what), n=prog["semester"], sem=html.escape(self.sem_label(prog["semester"])), avg=fmt(avg)))
        results = {m["en"]: s for m, s in zip(prog["modules"], scores)}
        title = " · ".join(filter(None, [prog["faculty"], self.year_label(prog["year"], "en"), prog["field"], prog["subfield"], f"Semester {prog['semester']}"]))
        return Reply(text, self.result_rows(), effects=[("log", {"user": dict(self.user), "title": title, "results": results, "overall": avg})])

    def report_screen(self):
        if self.rep["kind"] is None:
            return Reply(self.t("rep_kind"), [self.nav_row("rep_report"), self.nav_row("rep_sugg", "rep_other"), self.nav_row("cancel")])
        return Reply(self.t("rep_text", min=5, max=REPORT_MAX_CHARS), [self.nav_row("back", "cancel")])

    # ---------- events ----------
    def start(self, user):
        self.user = user
        self.restart_state()
        if self.lang is None:
            return self.lang_screen()
        return self.screen(intro=self.t("welcome") + "\n\n")

    def command(self, name, user):
        """restart / back / fix / language / report / cancel, from a keyboard key or a slash command."""
        self.user = user
        if self.lang is None and name != "language":
            return self.start(user)
        if name == "restart" or (name == "cancel" and self.mode != "report"):
            self.restart_state()
            return self.screen()
        if name == "language":
            return self.lang_screen()
        if name == "report":
            return self.open_report(user)
        if self.mode == "report":
            if name == "back" and self.rep["kind"] is not None:
                self.rep["kind"] = None
            else:                                   # cancel, or back from the first report question
                self.mode, self.rep = "calc", None
            return self.screen()
        if name == "fix":
            if self.marks:
                self.marks.pop()
            return self.screen()
        if name == "back":
            if self.marks:
                self.marks.pop()
            elif self.order:
                self.ch.pop(self.order.pop(), None)
                self.prog = None
            return self.screen()
        return self.screen()

    def open_report(self, user):
        self.user = user
        if self.lang is None:
            return self.start(user)
        self.picking = False
        self.mode, self.rep = "report", {"kind": None}
        return self.screen()

    def text(self, message, user):
        self.user = user
        message = (message or "").strip()
        if self.lang is None or self.picking:
            lang = LANG_KEYS.get(message)
            if lang is None:
                return self.lang_screen()
            fresh = self.lang is None or not (self.ch or self.marks) and self.mode == "calc"
            self.lang, self.picking = lang, False
            return self.screen(intro=self.t("welcome") + "\n\n" if fresh else self.t("lang_set") + "\n\n")
        key = nav_key(message)
        if key in ("back", "restart", "fix", "language", "report", "cancel"):
            return self.command(key, user)
        if self.mode == "report":
            return self.report_text(message, key)
        if self.stage in STAGES:
            if message in self.labels:
                self.ch[self.stage] = self.labels[message]
                self.order.append(self.stage)
                return self.screen()
            return self.screen(intro=self.t("pick_again"))
        if self.stage != "marks" or len(self.marks) >= len(self.steps):    # not asking for a mark (e.g. the result is on screen)
            return Reply(self.t("use_keys"), self.result_rows() if self.stage == "marks" else [self.nav_row("restart")])
        try:
            value = float(message.translate(ARABIC_DIGITS).replace(",", "."))
        except ValueError:
            return Reply(self.t("bad_mark"), self.marks_rows())
        if not 0 <= value <= 20:
            return Reply(self.t("bad_mark"), self.marks_rows())
        self.marks.append(value)
        return self.screen()

    def report_text(self, message, key=None):
        if self.rep["kind"] is None:
            if key in REPORT_KINDS:
                self.rep["kind"] = REPORT_KINDS[key]
                return self.screen()
            return self.screen(intro=self.t("pick_again"))
        message = " ".join(message.split())
        if not 5 <= len(message) <= REPORT_MAX_CHARS:
            return Reply(self.t("rep_short", min=5, max=REPORT_MAX_CHARS), [self.nav_row("back", "cancel")])
        now = self.clock()
        self.report_times = [x for x in self.report_times if now - x < 3600]
        if self.report_times and now - self.report_times[-1] < 60:
            return Reply(self.t("rep_wait"), [self.nav_row("back", "cancel")])
        if len(self.report_times) >= 5:
            return Reply(self.t("rep_many"), [self.nav_row("back", "cancel")])
        self.report_times.append(now)
        doc = {"kind": self.rep["kind"], "message": message}
        if self.prog:                      # a program is chosen: tell the admin which one (like the website does)
            p = self.prog
            doc.update(faculty=p["faculty"], year=p["year"], field=p["field"], subfield=p["subfield"], semester=p["semester"])
        return Reply(effects=[("report", {"user": dict(self.user), "doc": doc})])

    def finish_report(self, ok):
        """Called after the report was (not) sent: say so, then show the question the student was on."""
        self.mode, self.rep = "calc", None
        return self.screen(intro=self.t("rep_ok" if ok else "rep_fail") + "\n\n")


# ============================== TELEGRAM ==============================
try:
    from telegram import BotCommand, ReplyKeyboardMarkup, Update
    from telegram.constants import ParseMode
    from telegram.error import TelegramError
    from telegram.ext import ApplicationBuilder, CommandHandler, ContextTypes, MessageHandler, filters
except ImportError:      # lets "--snapshot" and "--check" run without the telegram library
    Update = ContextTypes = None

CATALOG = Catalog()


def user_info(update):
    u = update.effective_user
    return {"id": u.id, "username": u.username, "full_name": u.full_name}


def keyboard(rows):
    return ReplyKeyboardMarkup(rows, resize_keyboard=True) if rows else None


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


async def deliver(update, context, reply):
    """Show a Reply (text + reply keyboard), then run its side effects."""
    flow = get_flow(context)
    if reply.text is not None:
        await update.message.reply_text(reply.text, parse_mode=ParseMode.HTML, reply_markup=keyboard(reply.rows))
    for kind, payload in reply.effects:
        if kind == "log":
            await log_to_channel(context, payload)
        elif kind == "report":
            ok = await send_report(context, payload)
            await deliver(update, context, flow.finish_report(ok))


async def run_command(update, context, name):
    flow = get_flow(context)
    await deliver(update, context, flow.command(name, user_info(update)))
    context.user_data["lang"] = flow.lang


async def cmd_start(update, context):
    flow = get_flow(context)
    await deliver(update, context, flow.start(user_info(update)))
    context.user_data["lang"] = flow.lang


async def cmd_restart(update, context):
    await run_command(update, context, "restart")


async def cmd_back(update, context):
    await run_command(update, context, "back")


async def cmd_lang(update, context):
    await run_command(update, context, "language")


async def cmd_report(update, context):
    await run_command(update, context, "report")


async def cmd_help(update, context):
    flow = get_flow(context)
    await update.message.reply_text(flow.t("help"))


async def on_text(update, context):
    flow = get_flow(context)
    reply = flow.text(update.message.text or "", user_info(update))
    context.user_data["lang"] = flow.lang
    await deliver(update, context, reply)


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
