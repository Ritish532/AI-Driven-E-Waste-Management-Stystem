import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, enableNetwork } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDAUE2DVN-yrCNrf2mw64SSgLfnonic7fE",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "web-app-6f31c.firebaseapp.com",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "web-app-6f31c",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Use long polling instead of WebSockets to avoid COOP header interference
export const db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    useFetchStreams: false,
});

// Force the network connection on startup
enableNetwork(db).catch(() => { });

// Initialize Firebase Auth
export const auth = getAuth(app);
