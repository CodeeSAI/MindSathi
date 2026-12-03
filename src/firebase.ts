import { initializeApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "memorynest-4f233.firebaseapp.com",
  projectId: "memorynest-4f233",
  storageBucket: "memorynest-4f233.firebasestorage.app",
  messagingSenderId: "223599292457",
  appId: "1:223599292457:web:1ef8504c34e8f3890fec38"
};

const app = initializeApp(firebaseConfig);

function initializeAuth(): Auth | null {
  try {
    return getAuth(app);
  } catch (error) {
    if (typeof error === "object" && error !== null &&
      "code" in error && error.code === "auth/invalid-api-key") {
      return null;
    }
    throw error;
  }
}

export const auth = initializeAuth();
export const db = getFirestore(app);
