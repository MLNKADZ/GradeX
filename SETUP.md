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

## Day to day
- You create an account per field and level (for example PAL3) in the editor page and send the login.
- The editor signs in, adds modules and sends them; you approve or reject.
- **Forgotten password:** delete that user in Authentication → Users, then create the account again.
  Remove the old line under Accounts.
