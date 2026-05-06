import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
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
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);
export const analytics = getAnalytics(app);

export default app;
