# Turning on editor accounts (once, about 10 minutes)

1. Go to https://console.firebase.google.com and create a project (Google Analytics not needed).
2. **Authentication** → Get started → enable **Email/Password**.
3. **Authentication** → Settings → Authorized domains → add `mlnkadz.github.io`.
4. **Firestore Database** → Create database → production mode.
5. **Firestore Database** → Rules → replace everything with the contents of `firestore.rules` → Publish.
6. **Project settings** → General → Your apps → Web (`</>`) → register the app and copy the `firebaseConfig` object.
7. In `firebase-config.js`, replace `null` with that object and commit.
8. Open `https://mlnkadz.github.io/GradeX/editor.html` and create your own account.
9. Make yourself the owner: copy your **User UID** from Authentication → Users. In Firestore → Data, start a
   collection named `owners` with a document whose ID is that UID (any field, e.g. `name`). Reload the editor page.

## Day to day
- An admin creates an account on the editor page and sends a request.
- You give them a faculty, year and field.
- They edit modules and send them; you approve or reject.
