import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { initializeAuth } from "firebase/auth";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import * as firebaseAuth from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBI1uQvBjJh-vj_j0czi31iKQDEPCh-Zg0",
  authDomain: "click2clean-c1486.firebaseapp.com",
  projectId: "click2clean-c1486",
  storageBucket: "click2clean-c1486.firebasestorage.app",
  messagingSenderId: "696827339992",
  appId: "1:696827339992:web:03114fe56c0ad2a5fde3ad",
  measurementId: "G-C7C3JR06ZC",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

const reactNativePersistence = (firebaseAuth as any).getReactNativePersistence;

export const auth = initializeAuth(app, {
  persistence: reactNativePersistence(ReactNativeAsyncStorage),
});

export const db = getFirestore(app);
export const storage = getStorage(app);
