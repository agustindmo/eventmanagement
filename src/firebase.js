import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage"; // Import Firebase Storage


// Your web app's Firebase configuration
const firebaseConfig = {
 apiKey: "AIzaSyCzzzPvoFQius5A4249BtdDb57sxSEvDI0",
 authDomain: "btg25seatingdb.firebaseapp.com",
 databaseURL: "https://btg25seatingdb-default-rtdb.firebaseio.com",
 projectId: "btg25seatingdb",
 storageBucket: "btg25seatingdb.appspot.com", // Make sure this is correct in your project settings
 messagingSenderId: "942336275393",
 appId: "1:942336275393:web:f8364a3140e86aceb87540",
 measurementId: "G-WQV1Y1Z412"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);


// Initialize and export services
const db = getDatabase(app);
const auth = getAuth(app);
const storage = getStorage(app); // Initialize Storage


export { db, auth, storage }; // Export all three services






