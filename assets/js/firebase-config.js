// Firebase Configuration
// Replace these values with your actual Firebase project credentials
// Get these from: Firebase Console > Project Settings > Your apps > Firebase SDK snippet

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-storage.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB3rLLF4rknSiJjS2Q9rdcLZa6kLpWQEgg",
  authDomain: "super-mall-web-applicati-cb5fd.firebaseapp.com",
  projectId: "super-mall-web-applicati-cb5fd",
  storageBucket: "super-mall-web-applicati-cb5fd.firebasestorage.app",
  messagingSenderId: "419542867310",
  appId: "1:419542867310:web:a844aebc67abd297dd357f"
};

// Initialize Firebase
let app;
let db;
let auth;
let storage;

try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    storage = getStorage(app);
    console.log("Firebase initialized successfully");
} catch (error) {
    console.error("Firebase initialization error:", error);
}

// Export Firebase instances
export { app, db, auth, storage };
