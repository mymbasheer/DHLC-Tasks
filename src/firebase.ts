// Real Firebase SDK implementation using official modular APIs
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager 
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBkDV7zwUyxhhn58efVzYSQmCmIMxvyI-Q",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "dhlc-tasks.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "dhlc-tasks",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "dhlc-tasks.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "603469385752",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:603469385752:web:54944a6533668540e0b36d",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-8N9LKP69S5"
};

// Initialize Firebase with Persistent IndexedDB Multi-Tab Cache (Spark Free Plan Optimized)
export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
});
export const storage = getStorage(app);

// Re-export standard Auth functions
export { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithCredential
} from 'firebase/auth';

// Re-export standard Firestore functions
export { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  limit,
  orderBy,
  onSnapshot, 
  writeBatch,
  deleteDoc,
  updateDoc,
  arrayUnion,
  runTransaction
} from 'firebase/firestore';

// Re-export standard Storage functions
export { 
  ref, 
  uploadBytes, 
  getDownloadURL,
  deleteObject
} from 'firebase/storage';
