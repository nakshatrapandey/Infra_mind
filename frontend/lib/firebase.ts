import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};


// Initialize Firebase only if it hasn't been initialized already and apiKey is present
let app: any;
let auth: any;
let db: any;
const googleProvider = new GoogleAuthProvider();

if (typeof window !== 'undefined' && !firebaseConfig.apiKey) {
    console.warn("Firebase API Key is missing. Check your .env.local file.");
}

try {
    if (firebaseConfig.apiKey) {
        app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
        auth = getAuth(app);
        db = getFirestore(app);
    } else {
        // Fallback for SSR or missing config
        app = null;
        auth = null;
        db = null;
    }
} catch (error) {
    console.error("Firebase initialization failed:", error);
}

export { app, auth, db, googleProvider };


