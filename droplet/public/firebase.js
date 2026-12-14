import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAsVdxPpXVYxE7acZvJWFKp89PbkwW9Gi4",
  authDomain: "droplettwo.firebaseapp.com",
  projectId: "droplettwo",
  storageBucket: "droplettwo.firebasestorage.app",
  messagingSenderId: "111168560185",
  appId: "1:111168560185:web:d03b5a155228bd3b6c01e8",
  measurementId: "G-Q2J9Y4VR2L"
};

export const db = getFirestore(initializeApp(firebaseConfig));
export { collection, addDoc, getDocs, serverTimestamp };
