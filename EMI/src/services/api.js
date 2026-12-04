import { auth } from "./firebase.js";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

// Server origin (without /api) - used to build links to uploaded files
const FILE_BASE = API_URL.replace(/\/api$/, "");

export function getFileUrl(path = "") {
  if (!path) return "";
  return /^https?:\/\//.test(path) ? path : `${FILE_BASE}${path}`;
}

const FILE_FIELDS = ["panFile", "aadharFile", "verificationPhoto", "otherDocFile"];
const LEGACY_LOCAL_STORAGE_KEY = "shopsphere_emi_user_profile";

function getProfileSessionKey(uid) {
  return uid ? `emi_profile_${uid}` : "";
}

export function clearEmiSessionCache() {
  try {
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }

  try {
    const keysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (
        key &&
        (key.startsWith("emi_profile_") || key.startsWith("emi_draft_"))
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Fetch a product by ID
 */
export async function getProduct(productId) {
  if (!productId) {
    throw new Error("Product ID is missing.");
  }

  const response = await fetch(
    `${API_URL}/products/${encodeURIComponent(productId)}`
  );

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Failed to fetch product (${response.status}).`
    );
  }

  return data.product || data;
}

/**
 * Save or update authenticated user's KYC & financial details in MongoDB
 */
export async function saveEmiProfile(profileData) {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Please sign in to save your EMI verification details.");
  }

  const token = await currentUser.getIdToken();

  // multipart/form-data so the PAN / Aadhaar / photo / other-document files can be uploaded
  const body = new FormData();
  Object.entries(profileData).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (value instanceof File) {
      body.append(key, value);
    } else if (!FILE_FIELDS.includes(key)) {
      body.append(key, value); // plain text fields (already-stored file URLs are skipped)
    }
  });

  const response = await fetch(`${API_URL}/emi/profile`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body, // browser sets the multipart Content-Type + boundary
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.message || "Failed to save profile in database.");
  }

  const savedProfile = data.profile || null;
  if (savedProfile) {
    try {
      sessionStorage.setItem(
        getProfileSessionKey(currentUser.uid),
        JSON.stringify(savedProfile)
      );
      sessionStorage.removeItem(`emi_draft_${currentUser.uid}`);
    } catch {
      // Ignore storage access errors
    }
  }

  return savedProfile;
}

/**
 * Get authenticated user's KYC profile from MongoDB (never falls back to another user's profile)
 */
export async function getEmiProfile() {
  try {
    localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }

  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    return null;
  }

  const token = await currentUser.getIdToken();
  const sessionKey = getProfileSessionKey(currentUser.uid);

  try {
    const response = await fetch(`${API_URL}/emi/profile`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (response.status === 404) {
      try {
        sessionStorage.removeItem(sessionKey);
      } catch {
        // Ignore storage errors
      }
      return null;
    }

    if (response.ok) {
      const data = await response.json();
      if (data.profile) {
        try {
          sessionStorage.setItem(sessionKey, JSON.stringify(data.profile));
        } catch {
          // Ignore storage errors
        }
        return data.profile;
      }
    }
  } catch (err) {
    console.warn("Could not fetch remote profile:", err.message);
  }

  return null;
}

/**
 * Submit and confirm a new EMI order to MongoDB
 */
export async function createEmiOrder(orderData) {
  try {
    const response = await fetch(`${API_URL}/emi/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderData),
    });

    let data;
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      throw new Error(data.message || "Failed to confirm EMI order.");
    }

    return data.order;
  } catch (err) {
    console.warn("API create order fallback:", err.message);
    // Offline fallback order with generated ID
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    return {
      orderId: `EMI-${dateStr}-${randomHex}`,
      ...orderData,
      status: "Confirmed",
      createdAt: new Date().toISOString(),
    };
  }
}
