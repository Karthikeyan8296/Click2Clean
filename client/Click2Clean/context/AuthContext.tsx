import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

export type UserRole = "citizen" | "collector" | "admin";

type Profile = {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
};

type AuthContextType = {
  firebaseUser: User | null;
  profile: Profile | null;
  loading: boolean;

  login: (email: string, password: string) => Promise<void>;
  signupCitizen: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

async function fetchProfile(uid: string): Promise<Profile | null> {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;

  const data = snap.data() as any;
  return {
    uid,
    name: data?.name ?? "",
    email: data?.email ?? "",
    role: (data?.role ?? "citizen") as UserRole,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    if (!auth.currentUser) return;
    const p = await fetchProfile(auth.currentUser.uid);
    setProfile(p);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFirebaseUser(u);

      if (!u) {
        setProfile(null);
        setLoading(false);
        return;
      }

      // Load profile from Firestore
      const p = await fetchProfile(u.uid);
      setProfile(p);
      setLoading(false);
    });

    return unsub;
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    await signInWithEmailAndPassword(auth, email.trim(), password);
    // onAuthStateChanged will handle profile loading
    setLoading(false);
  };

  const signupCitizen = async (
    name: string,
    email: string,
    password: string
  ) => {
    setLoading(true);

    const cred = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    const uid = cred.user.uid;

    // Create user profile in Firestore
    await setDoc(doc(db, "users", uid), {
      name: name.trim(),
      email: email.trim(),
      role: "citizen",
      createdAt: serverTimestamp(),
    });

    // onAuthStateChanged will run too, but we can preload:
    setProfile({
      uid,
      name: name.trim(),
      email: email.trim(),
      role: "citizen",
    });

    setLoading(false);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const value = useMemo(
    () => ({
      firebaseUser,
      profile,
      loading,
      login,
      signupCitizen,
      logout,
      refreshProfile,
    }),
    [firebaseUser, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
