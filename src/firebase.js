// firebase.js
import { initializeApp } from "firebase/app";
import { getFirestore } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDVy9Evg-XZwhHz1Bkk8YoW7jNiygaF3l8",
  authDomain: "chat-app-df573.firebaseapp.com",
  projectId: "chat-app-df573",
  storageBucket: "chat-app-df573.firebasestorage.app",
  messagingSenderId: "678042261732",
  appId: "1:678042261732:web:7a83dc343739f490b3f4f1",
  measurementId: "G-Y7F3JN1PTM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// Initialize Google Provider
const provider = new GoogleAuthProvider();

/* --- Yeh line add ki hai --- */
// Is se har baar click karne par Google account chooser screen lazmi show hogi
provider.setCustomParameters({ prompt: 'select_account' });

export { provider as googleProvider };