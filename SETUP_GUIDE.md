# GO-GETTERS E-VOTING SYSTEM
## Complete Firebase Setup & Deployment Guide

---

## PROJECT STRUCTURE

```
go-getters-vote/
├── index.html          ← Main app (all pages in one file)
├── style.css           ← All styling
├── app.js              ← Firebase logic + app controller
├── firebase.json       ← Firebase Hosting config
├── firestore.rules     ← Firestore security rules
└── SETUP_GUIDE.md      ← This file
```

---

## STEP 1 — CREATE FIREBASE PROJECT

1. Go to → https://console.firebase.google.com/
2. Click **"Add project"**
3. Project name: `go-getters-vote` (or any name)
4. Disable Google Analytics (not needed)
5. Click **"Create project"** → wait for setup

---

## STEP 2 — REGISTER A WEB APP

1. Inside your project, click the **Web icon** ( </> )
2. App nickname: `go-getters-voting`
3. ✅ Check **"Firebase Hosting"**
4. Click **"Register app"**
5. **Copy the firebaseConfig object** — you will need it!
   ```js
   const firebaseConfig = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
6. Click **"Continue to console"**

---

## STEP 3 — PASTE YOUR CONFIG INTO app.js

Open `app.js` and find this block near the top:

```js
const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID"
};
```

**Replace all `YOUR_*` values** with your actual Firebase config values.

---

## STEP 4 — ENABLE GOOGLE SIGN-IN

1. In Firebase Console → **Authentication** (left menu)
2. Click **"Get started"**
3. Click **"Google"** under Sign-in providers
4. Toggle **Enable**
5. Set **Project support email** (your email)
6. Click **"Save"**

---

## STEP 5 — CREATE FIRESTORE DATABASE

1. In Firebase Console → **Firestore Database** (left menu)
2. Click **"Create database"**
3. Choose **"Start in production mode"** → Next
4. Select a location (e.g. `europe-west1` or `us-central1`) → Done
5. Wait for provisioning

### Set Security Rules:

1. Click the **"Rules"** tab inside Firestore Database
2. **Replace all the existing rules** with the contents of `firestore.rules`
3. Click **"Publish"**

---

## STEP 6 — ADD AUTHORIZED DOMAIN

After deploying, you need to whitelist your Firebase Hosting domain for Google Auth:

1. Firebase Console → **Authentication** → **Settings** → **Authorized domains**
2. Your `YOUR_PROJECT_ID.web.app` domain should already be there
3. If using a custom domain, add it here

---

## STEP 7 — INSTALL FIREBASE CLI & DEPLOY

### Install Firebase CLI (do this once):
```bash
npm install -g firebase-tools
```

### Login:
```bash
firebase login
```

### Navigate to your project folder:
```bash
cd go-getters-vote
```

### Initialize Firebase (first time only):
```bash
firebase init hosting
```
- Select your project from the list
- Public directory: `.` (just a dot — current folder)
- Single-page app: **No**
- Overwrite index.html: **No**

### Deploy:
```bash
firebase deploy
```

### Your app will be live at:
```
https://YOUR_PROJECT_ID.web.app
```

---

## STEP 8 — SHARE WITH VOTERS

Share the live URL with GO-GETTERS members:
```
https://YOUR_PROJECT_ID.web.app
```

Each voter:
1. Opens the link
2. Clicks **"Start Voting"**
3. Signs in with their Google account
4. Selects a candidate
5. Confirms their vote

---

## HOW VOTES ARE STORED IN FIRESTORE

**Collection:** `votes`

Each vote document looks like:
```json
{
  "voterEmail": "voter@gmail.com",
  "voterName": "John Doe",
  "candidateName": "Ibukunoluwapo Aluko",
  "timestamp": "2026-06-14T10:30:00Z"
}
```

---

## VIEWING RAW VOTES (ADMIN)

1. Firebase Console → **Firestore Database** → **Data** tab
2. Click the `votes` collection
3. You can see every vote document

---

## SECURITY SUMMARY

| Feature | Status |
|---------|--------|
| Google Authentication required | ✅ |
| One vote per Google account | ✅ |
| Votes cannot be deleted or edited | ✅ |
| Only valid candidate names accepted | ✅ |
| No admin dashboard (Firestore Console only) | ✅ |
| Free tier (up to 50 voters) | ✅ |

---

## TROUBLESHOOTING

**"Sign-in failed"**
→ Check that Google Sign-In is enabled in Firebase Auth

**"Permission denied" from Firestore**
→ Re-publish the security rules from `firestore.rules`

**App doesn't load**
→ Confirm `firebaseConfig` values in `app.js` are correct

**Popup blocked on mobile**
→ Tell voters to allow popups for your site, or use Chrome

---

## UPDATING CANDIDATES

To change candidates, update these two places:

1. **`index.html`** — the three `.candidate-card` div blocks
2. **`app.js`** — the `CANDIDATES` array and Firestore rules candidate list
3. **`firestore.rules`** — the `candidateName in [...]` list

---

*GO-GETTERS FC Representative Election 2026 | Built with Firebase + Vanilla JS*
