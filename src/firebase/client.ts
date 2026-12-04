import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase's web configuration identifies the project. Access is enforced by Auth and Firestore Rules.
const firebaseConfig = {
  apiKey: 'AIzaSyAq7Yzq-Vb0Tnd_825NEsFFjE-tZSMVuyw',
  authDomain: 'supragna-70b3e.firebaseapp.com',
  projectId: 'supragna-70b3e',
  storageBucket: 'supragna-70b3e.firebasestorage.app',
  messagingSenderId: '312975852467',
  appId: '1:312975852467:web:465be0539e8c94c25f01c6',
};

export const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const adminAuth = getAuth(firebaseApp);
export const registrationDb = getFirestore(firebaseApp);
