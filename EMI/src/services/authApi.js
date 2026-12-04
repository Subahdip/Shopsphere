import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { auth } from "./firebase.js";
import { clearEmiSessionCache } from "./api.js";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

async function syncFirebaseSession(firebaseUser) {
  const token = await firebaseUser.getIdToken();

  try {
    await fetch(`${API_URL}/auth/session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: firebaseUser.displayName || "" }),
    });
  } catch {
    // Session sync also runs automatically on authenticated API calls.
  }

  return firebaseUser;
}

export async function signInWithGooglePopup() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  return syncFirebaseSession(result.user);
}

export async function signInWithEmailPassword({ email, password }) {
  const result = await signInWithEmailAndPassword(
    auth,
    String(email || "").trim(),
    password
  );
  return syncFirebaseSession(result.user);
}

export async function signOutEmi() {
  await signOut(auth);
  clearEmiSessionCache();
}

export async function submitEmiApplication(emiOrderId) {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Please sign in to submit your EMI application.");
  }

  const token = await currentUser.getIdToken();
  const response = await fetch(`${API_URL}/emi-applications`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ emiOrderId }),
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 409 && data.application) {
    return data.application;
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Failed to submit EMI application (${response.status}).`
    );
  }

  return data.application;
}
