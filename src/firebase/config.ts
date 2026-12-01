
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyBNqvB09ceq0ruH9IUsImuaA4lkDqzj0Xg",
  authDomain: "venta-de-pasajes-de-transporte.firebaseapp.com",
  databaseURL:
    "https://venta-de-pasajes-de-transporte-default-rtdb.firebaseio.com",
  projectId: "venta-de-pasajes-de-transporte",
  storageBucket: "venta-de-pasajes-de-transporte.firebasestorage.app",
  messagingSenderId: "918503203821",
  appId: "1:918503203821:web:2fd1fe5b776c40b44a3de4",
  measurementId: "G-8P0J66JN7Y",
};

const app = initializeApp(firebaseConfig);

export const database = getDatabase(app);
