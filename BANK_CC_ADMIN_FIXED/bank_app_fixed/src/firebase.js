// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth }        from "firebase/auth";
import { getFirestore }   from "firebase/firestore";
import { getStorage }     from "firebase/storage";

// ── 1. Your PRIVATE Firebase project (from .env) ──────────────────────────
const privateConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// ── 2. SharedHub project (inter-bank transfer registry) ───────────────────
//    All banks register their account numbers here so inter-bank lookups work.
const sharedHubConfig = {
  apiKey:            "AIzaSyBgWBwt_yzANIwvNFMRpQ0ZojaaJPFJDmo",
  authDomain:        "sharedhub-75b02.firebaseapp.com",
  projectId:         "sharedhub-75b02",
  storageBucket:     "sharedhub-75b02.firebasestorage.app",
  messagingSenderId: "1083303718370",
  appId:             "1:1083303718370:web:7188b52594e0b907bcddbb",
};

const privateApp   = initializeApp(privateConfig,   "private");
const sharedHubApp = initializeApp(sharedHubConfig, "sharedhub");

export const auth     = getAuth(privateApp);
export const db       = getFirestore(privateApp);
export const storage  = getStorage(privateApp);
export const sharedDb = getFirestore(sharedHubApp);

export default privateApp;