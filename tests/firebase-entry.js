// Only what the app uses, bundled into vendor/firebase.js by `npm run vendor`.
export { initializeApp } from 'firebase/app';
export {
  getAuth, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut,
} from 'firebase/auth';
export {
  getFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, setDoc, deleteDoc,
  onSnapshot, query, where, orderBy, limit, writeBatch, updateDoc, serverTimestamp,
  FieldPath, documentId, increment, arrayUnion, arrayRemove,
} from 'firebase/firestore';
