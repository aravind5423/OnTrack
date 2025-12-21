import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD3dP3Vk3RBUYVKpT6LGwbrdASSQr5D1HA",
  authDomain: "ontrack-76b07.firebaseapp.com",
  projectId: "ontrack-76b07",
  storageBucket: "ontrack-76b07.firebasestorage.app",
  messagingSenderId: "271361994824",
  appId: "1:271361994824:web:8d126500f8441bbc83287d"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);