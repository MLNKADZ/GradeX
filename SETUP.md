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

## After updating to the version with reports and sub-fields
1. **Firestore Database** → Rules → replace everything with the new `firestore.rules` → Publish.
   (Reports and the new field / sub-field rules do not work until you do this.)
   If this Firebase project is shared with another app, merge these rules into its existing ones instead of replacing them.
2. Open `https://mlnkadz.github.io/GradeX/reports.html`, sign in with your owner account: that is where student reports and suggestions arrive.
   The editor page also shows a link with the number of new ones.

## Approved modules saved in the code
- Approving or publishing saves to Firebase at once. The editor page (owner section) also shows **approved-catalog.js**: a copy of everything published, to keep in the repository.
- After approving, click **Download approved-catalog.js**, put it in the main folder of the project replacing the old file, and commit it. The page tells you when the file is out of date.
- Students get the built-in modules, then the ones in `approved-catalog.js`, then the live ones from Firebase (the newest wins). So approved modules still show if Firebase is down.
- If you unpublish something, download and commit the file again, otherwise students keep seeing it from the file.

## Accounts file
- On the editor page, **Download accounts.csv** gives you every account (no passwords). Keep it in the main folder of the project on your computer; `.gitignore` keeps it out of GitHub.
- Edit it in Excel or any editor and use **Import accounts file…**: new rows create accounts, changed rows update them, `active = no` removes access. You see a preview before anything changes. Accounts missing from the file are left alone.
- `accounts.example.csv` shows the format. New accounts without a password get a generated one; download the credentials file afterwards.

## Logins
- Passwords cannot be read back from Firebase after an account exists, and this repository is public, so never store logins in it.
- When you create an account on the editor page, use **Generate password**, then **Download credentials file (.csv)** and keep that file on your own computer.
  `.gitignore` already blocks `credentials*.csv` and `gradex-credentials*.csv` from being committed by mistake.
- **Deleted usernames can be created again.** Deleting an account from the list removes its record, but Firebase keeps the login and a web page cannot remove it.
  So when you create a username that was used before, the page picks the next free login version automatically (PAL3, then PAL3.2, then PAL3.3 ...), remembers it in `logins/PAL3`,
  and signing in looks it up. Editors still just type `PAL3`. The old login stays in Firebase but has no access. To remove leftover logins for good, use Firebase console → Authentication → Users.
- Accounts created before this update have no saved password: reset them as described under *Forgotten password*.

## Day to day
- You create an account per faculty and level (for example PAL3) in the editor page and send the login. The field you type there is only the default.
- The editor signs in, writes the field name and, if there is one, the sub-field (for example Master Biochemistry: Applied biochemistry / Pharmacotoxicology / Immunology), adds modules and sends them; you approve or reject.
- Faculty choices come from the `FACULTIES` list in `catalog.js` plus every faculty that already has published modules; editors can also choose Other and type a name.
- **Forgotten password:** delete that user in Authentication → Users, then create the account again.
  Remove the old line under Accounts.
