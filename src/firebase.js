import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDAxOwkFqPFgGJDp7Y8kyY0kd-5iGhPTYA",
  authDomain: "electraquest.firebaseapp.com",
  projectId: "electraquest",
  storageBucket: "electraquest.firebasestorage.app",
  messagingSenderId: "808770251726",
  appId: "1:808770251726:web:157024476900a8c142d99f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
