# Turning on editor accounts (once, about 10 minutes)

1. Go to https://console.firebase.google.com and create a project (Google Analytics not needed).
2. **Authentication** → Get started → enable **Email/Password**.
3. **Authentication** → Settings → Authorized domains → add `mlnkadz.github.io`.
4. **Firestore Database** → Create database → production mode.
5. **Firestore Database** → Rules → replace everything with the contents of `firestore.rules` → Publish.
6. **Project settings** → General → Your apps → Web (`</>`) → register the app and copy the `firebaseConfig` object.
7. In `firebase-config.js`, replace `null` with that object and commit.
8. Create your own account: **Authentication** → Users → **Add user** (your real email and a strong password).
9. Make yourself the owner: copy that user's **User UID**. In Firestore → Data, start a collection named
   `owners` with a document whose ID is that UID (any field, e.g. `name`).
10. Open `https://mlnkadz.github.io/GradeX/editor.html` and sign in with your email.

## After updating to the new editor and admin pages
1. **Firestore Database** → Rules → replace everything with the new `firestore.rules` → Publish.
   (The faculty list, free faculty/level for editors and the version history do not work until you do this.)
   If this Firebase project is shared with another app, merge these rules into its existing ones instead of replacing them.
2. Upload **all** site files together (a half upload mixes old and new pages and breaks the dropdowns):
   `index.html, editor.html, editor.js, admin.html, admin.js, core.js, app.css, catalog.js, approved-catalog.js, firebase-config.js, reports.html`.
   `reports.js` is gone: delete it from the host. Clear the browser cache once (or open the pages in a private tab).
   The script tags carry `?v=3`; if you change a file later, bump that number in the html files so phones fetch the new version.
3. Pages:
   - `editor.html`: for editors (and you). English / Arabic, works on phones. Editors pick faculty, level, field, sub-field and semester freely, edit modules and send them for your approval.
   - `admin.html`: for you only. Tabs: **Approvals** (side-by-side changes, approve or reject with a reason), **Accounts** (create logins, copy a ready WhatsApp message, accounts.csv),
     **Programs** (everything students see, with source, history and restore), **Faculties**, **Catalog file** (approved-catalog.js), **Reports** (student reports and suggestions).
   - `reports.html` just forwards to `admin.html#reports`.

## Approved modules saved in the code
- Approving or publishing saves to Firebase at once. The admin page (Catalog file tab) shows **approved-catalog.js**: a copy of everything published, to keep in the repository.
- After approving, click **Download approved-catalog.js**, put it in the main folder of the project replacing the old file, and commit it. The page tells you when the file is out of date.
- Students get the built-in modules, then the ones in `approved-catalog.js`, then the live ones from Firebase (the newest wins). So approved modules still show if Firebase is down.
- If you unpublish something, download and commit the file again, otherwise students keep seeing it from the file.

## Accounts file
- On the admin page (Accounts tab), **Download accounts.csv** gives you every account (no passwords). Keep it in the main folder of the project on your computer; `.gitignore` keeps it out of GitHub.
- Edit it in Excel or any editor and use **Import accounts file…**: new rows create accounts, changed rows update them, `active = no` removes access. You see a preview before anything changes. Accounts missing from the file are left alone.
- `accounts.example.csv` shows the format. New accounts without a password get a generated one; download the credentials file afterwards.

## Logins
- Passwords cannot be read back from Firebase after an account exists, and this repository is public, so never store logins in it.
- When you create an account on the admin page, use **Generate password**, then **Download credentials file (.csv)** and keep that file on your own computer.
  `.gitignore` already blocks `credentials*.csv` and `gradex-credentials*.csv` from being committed by mistake.
- **Deleted usernames can be created again.** Deleting an account from the list removes its record, but Firebase keeps the login and a web page cannot remove it.
  So when you create a username that was used before, the page picks the next free login version automatically (PAL3, then PAL3.2, then PAL3.3 ...), remembers it in `logins/PAL3`,
  and signing in looks it up. Editors still just type `PAL3`. The old login stays in Firebase but has no access. To remove leftover logins for good, use Firebase console → Authentication → Users.
- Accounts created before this update have no saved password: use **Reset password** on them.

## Day to day
- In **Admin → Accounts** you create an account (for example PAL3) and press **Copy login message**: it holds the page link, username and password, ready to paste in WhatsApp for the class chief.
  The faculty, level and field you enter there only pre-fill the editor page; editors can choose anything.
- The editor signs in, picks the faculty (or types a new name under Other; nothing appears for students until you approve it), level, field, optional sub-field (for example Master Biochemistry: Applied biochemistry / Pharmacotoxicology / Immunology) and semester, edits the modules and sends them.
- You approve or reject in **Admin → Approvals**. The page shows what changes compared with what students see now. The replaced version is kept in **Programs → History**.
- Faculty choices are the faculties that already have modules plus the names you approved or added; you can add or remove names in **Admin → Faculties**.
- **Passwords:** editors can not change their own. In **Admin → Accounts**, **Reset password** gives an editor a new password (a new login for the same username; the old password stops working), and **My password** at the top changes yours.
- **Forgotten password:** use **Reset password** on that account (see above).
  Remove the old line under Accounts.

## Telegram bot (`bot/app.py`, one file)
- Same programs and formulas as the website. The classic keyboard at the bottom of the chat (Darija wording, old result box), Back / Restart keys at every step, "Fix last mark", Arabic and English, `/report` for reports and suggestions (they show in **Admin → Reports** tagged `#Telegram` with the @username or name and the profile picture).
- **It cannot run on the free website host** (that host only serves pages). Run it on any computer or server that stays on: `pip install "python-telegram-bot>=21"`, put the token in `TOKEN` at the top of the file, then `python app.py`.
- **Do not put the real token in GitHub, and do not upload this file with the real token into the website's public folder**: anyone could download it and take over the bot. The copy in this repository keeps `#####`.
- **Programs:** built-in + a snapshot of what you approved (inside the file) + newly approved programs downloaded from Firebase every 5 minutes (kept in `catalog_cache.json`, so a Firebase outage or a restart changes nothing).
  Refresh the snapshot inside the file with `python app.py --snapshot`; see what the bot knows with `python app.py --check`.
- Publish the updated `firestore.rules` too: they now allow the Telegram fields on reports.
