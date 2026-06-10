import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager 
} from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";

export const firebaseConfig = {
  apiKey: "AIzaSyAydKUuwHtS6lPJznYk3aabIgRx5OP9tHI",
  authDomain: "bookello-checkin.firebaseapp.com",
  projectId: "bookello-checkin",
  storageBucket: "bookello-checkin.firebasestorage.app",
  messagingSenderId: "249907568610",
  appId: "1:249907568610:web:72fd4e6d9f5826de0163bb",
  measurementId: "G-CRFZHGSK74"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

// Use the modern persistent cache instead of deprecated enableIndexedDbPersistence
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});

export const storage = getStorage(app);
export const functions = getFunctions(app);

// Initialize analytics only if in browser and not during SSR
let analytics;
if (typeof window !== 'undefined') {
  import("firebase/analytics").then(({ getAnalytics }) => {
    analytics = getAnalytics(app);
  }).catch(err => {
    console.warn("Firebase Analytics could not initialize:", err);
  });
}

export { analytics };
export default app;
