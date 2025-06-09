const API_URL = process.env.NEXT_PUBLIC_API_URL;

// Save token to localStorage
function saveToken(token) {
  if (typeof window !== "undefined") {
    localStorage.setItem("token", token);
  }
}

// Get token from localStorage
function getToken() {
  if (typeof window !== "undefined") {
    return localStorage.getItem("token");
  }
  return null;
}

// Remove token from localStorage
function removeToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("token");
  }
}

// Simple API utility for backend auth endpoints
export async function registerUser({ fullName, avatar, email, password }) {
  // If avatar is a File, use FormData
  let body, headers;
  if (avatar instanceof File) {
    body = new FormData();
    body.append("fullName", fullName);
    body.append("email", email);
    body.append("password", password);
    body.append("avatar", avatar);
    headers = undefined; // Let browser set multipart boundaries
  } else {
    body = JSON.stringify({ fullName, avatar, email, password });
    headers = { "Content-Type": "application/json" };
  }
  const res = await fetch(`${API_URL}/api/auth/register`, {
    method: "POST",
    headers,
    body
  });
  const data = await res.json();
  if (data.token) {
    saveToken(data.token);
  }
  return data;
}

export async function loginUser({ email, password }) {
  const res = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (data.token) {
    saveToken(data.token);
  }
  return data;
}

export async function getProfile() {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/auth/profile`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  return res.json();
}

export async function logoutUser() {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/auth/logout`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  removeToken();
  return res.json();
}

// Document API
export async function getMyDocuments() {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/docs`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  return res.json();
}

export async function getSharedDocuments() {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/docs/shared`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  return res.json();
}

export async function createDocument({ title }) {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/docs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ title })
  });
  return res.json();
}

export async function deleteDocument(id) {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/docs/${id}`, {
    method: "DELETE",
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  return res.json();
}

export async function removeSharedDocument(id) {
  const token = getToken();
  const res = await fetch(`${API_URL}/api/docs/${id}/unshare`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
  return res.json();
}
