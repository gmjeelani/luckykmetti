
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

/**
 * Lucky Kametti ERP - Enterprise Persistence Layer
 */
const firebaseConfig = {
  apiKey: "AIzaSyA0uXQW03FIE0265fHfap04ICPuEW-Ib_Y",
  authDomain: "lucky-draw-99.firebaseapp.com",
  projectId: "lucky-draw-99",
  storageBucket: "lucky-draw-99.firebasestorage.app",
  messagingSenderId: "428202591392",
  appId: "1:428202591392:web:43e235c054c96f59f735c5",
  measurementId: "G-FP4JQKLZCL"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };