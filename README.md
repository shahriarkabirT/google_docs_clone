# Google Docs Clone – Project Documentation

## Overview

A collaborative document editor inspired by Google Docs, featuring real-time editing, sharing, and permission management. Built with Next.js, Tailwind CSS, Express, MongoDB, Socket.IO, and Google OAuth.

---

## Features

- **Authentication:**
  - Email/password registration and login (JWT-based)
  - Google OAuth login
- **Document Management:**
  - Create, edit, delete documents
  - Autosave and real-time collaboration (Socket.IO)
  - Share documents with any email (not just registered users)
  - Assign permissions: viewer/editor
  - Change or revoke access for shared users
- **Dashboard:**
  - "My Documents" and "Shared With Me" sections
  - Remove shared docs from your view
- **UI/UX:**
  - Modern, responsive, fullscreen design
  - Jodit rich text editor
  - User avatars, names, and Google profile integration

---

## Tech Stack

- **Frontend:** Next.js 15, React 19, Tailwind CSS, Jodit Editor, Socket.IO-client
- **Backend:** Node.js, Express, MongoDB (Mongoose), Passport.js (Google OAuth), Socket.IO
- **Deployment:** Vercel (Frontend), Custom/Cloud (Backend)

---

## Folder Structure

```
backend/
  controllers/
  middleware/
  models/
  routes/
  uploads/
  passport.js
  server.js
  socket.js
frontend/
  src/app/
    dashboard/
    docs/[id]/
    login/
    register/
    page.js
  utils/api.js
  public/
  package.json
```

---

## Backend Setup

1. **Environment Variables (`backend/.env`):**
   ```env
   MONGO_URI=your-mongodb-uri
   PORT=5001
   JWT_SECRET=your-jwt-secret
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_CALLBACK_URL=http://localhost:5001/api/auth/google/callback
   FRONTEND_URL=http://localhost:3000
   SESSION_SECRET=your-session-secret
   ```
2. **Install dependencies:**
   ```sh
   cd backend
   npm install
   ```
3. **Run the backend:**
   ```sh
   npm run dev
   ```

---

## Frontend Setup

1. **Environment Variables (`frontend/.env.local`):**
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5001
   ```
2. **Install dependencies:**
   ```sh
   cd frontend
   npm install
   ```
3. **Run the frontend:**
   ```sh
   npm run dev
   ```

---

## Authentication Flow

- **Email/Password:**
  - Register/login, JWT stored in localStorage, used in Authorization header.
- **Google OAuth:**
  - Click "Sign in with Google" → backend `/api/auth/google` → Google → backend `/api/auth/google/callback` → JWT issued and redirected to `/login?token=...` → frontend stores JWT and redirects to dashboard.

---

## Real-time Collaboration

- Socket.IO used for live editing and presence.
- Each document is a Socket.IO room.
- Changes are broadcast instantly to all connected users.

---

## Document Sharing & Permissions

- **Share by Email:** Owner can share with any email, assign viewer/editor.
- **Change Permission:** Owner can change a user's permission at any time (dropdown in UI).
- **Remove Access:** Owner can revoke access for any shared user/email.
- **Shared With Me:** Users see all docs shared with their email or user ID.

---

## Deployment Notes

- **Frontend:**
  - Uses `npmConfig.legacy-peer-deps` in `package.json` for React 19 compatibility.
  - Remove unused editors (like `react-quill`) to avoid build errors.
- **Backend:**
  - Add your production frontend URL to `allowedOrigins` in `server.js` for CORS.
  - Set `cookie: { secure: true }` in session config for HTTPS.

---

## Troubleshooting

- **Google OAuth redirect error:** Ensure `GOOGLE_CALLBACK_URL` in `.env` matches Google Cloud Console.
- **Peer dependency errors:** Remove unused/conflicting packages and use legacy peer deps.
- **CORS issues:** Add your frontend URL to `allowedOrigins` in backend.
- **MongoDB connection:** Check `MONGO_URI` and network/firewall settings.

---

## Extending the Project

- Add comments, chat, or document history.
- Integrate other rich text editors.
- Add notifications, audit logs, or more granular permissions.
- Deploy backend to Heroku, Render, or your own VPS.

---

## Credits

- Built with Next.js, Express, MongoDB, Jodit Editor, Socket.IO, Passport.js, and Tailwind CSS.

---

**For further help, check logs, review `.env` files, and ensure all services are running.**
