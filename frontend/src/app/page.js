"use client"
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { createDocument, getProfile } from "../utils/api";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const SOCKET_URL = API_URL?.replace(/\/api.*/, "");

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [doc, setDoc] = useState(null);
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareEmail, setShareEmail] = useState("");
  const [sharePermission, setSharePermission] = useState("viewer");
  const [shareMsg, setShareMsg] = useState("");
  const socketRef = useRef(null);
  const editorRef = useRef(null);
  const saveTimeout = useRef(null);

  // On mount, create a new document and join its room
  useEffect(() => {
    async function init() {
      const profile = await getProfile();
      if (profile.error || profile.message === "User not found") {
        router.push("/login");
        return;
      }
      setUser(profile);
      // Create a new document for the landing page
      const res = await createDocument({ title: "Untitled Document" });
      setDoc(res);
      setTitle(res.title);
      setContent(res.content || "");
      setLoading(false);
    }
    init();
    // eslint-disable-next-line
  }, []);

  // Setup Socket.IO
  useEffect(() => {
    if (!user || !doc?._id) return;
    const socket = io(SOCKET_URL, { transports: ["websocket"] });
    socketRef.current = socket;
    socket.emit("join-doc", { docId: doc._id, user });
    socket.on("doc-update", (newContent) => {
      setContent(newContent);
    });
    socket.on("presence", (users) => {
      setOnlineUsers(users);
    });
    return () => {
      socket.emit("leave-doc", { docId: doc._id, userId: user._id });
      socket.disconnect();
    };
  }, [user, doc?._id]);

  // Handle content change and broadcast
  const handleContentChange = (newContent) => {
    setContent(newContent);
    if (socketRef.current) {
      socketRef.current.emit("doc-update", { docId: doc._id, content: newContent });
    }
    // Auto-save to backend (debounced)
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(async () => {
      const token = localStorage.getItem("token");
      await fetch(`${API_URL}/api/docs/${doc._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ content: newContent })
      });
    }, 1000);
  };

  // Share document handler
  const handleShare = async (e) => {
    e.preventDefault();
    setShareMsg("");
    if (!shareEmail.trim()) return;
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/api/docs/${doc._id}/share`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ email: shareEmail, permission: sharePermission })
    });
    const data = await res.json();
    if (data.error || data.message === "User not found") {
      setShareMsg(data.error || data.message);
    } else {
      setShareMsg("Document shared!");
      setShareEmail("");
      setDoc(data); // Update doc with latest from backend
    }
  };

  // Remove shared email/user handler
  const handleRemoveShared = async (email) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/api/docs/${doc._id}/unshare`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    setDoc(data); // Update doc with latest from backend
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center">Loading...</div>;

  return (
    <div className="fixed inset-0 min-h-screen min-w-full flex items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-200 z-50">
      <div className="w-full h-full max-w-none max-h-none bg-white rounded-none shadow-none border-none p-0 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <input
            className="text-2xl font-bold text-blue-700 bg-transparent border-b border-blue-200 focus:outline-none focus:border-blue-500 flex-1"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={async () => {
              if (title !== doc.title) {
                const token = localStorage.getItem("token");
                await fetch(`${API_URL}/api/docs/${doc._id}`, {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                  },
                  body: JSON.stringify({ title })
                });
              }
            }}
          />
          <div className="flex items-center gap-2 ml-4">
            {onlineUsers.map(u => (
              <img
                key={u._id}
                src={u.avatar ? `${API_URL}${u.avatar}` : "/file.svg"}
                alt={u.fullName}
                title={u.fullName}
                className="w-8 h-8 rounded-full border-2 border-blue-300"
              />
            ))}
          </div>
        </div>
        {/* Share UI: Only show for owner */}
        {doc && user && doc.owner === user._id && (
          <form onSubmit={handleShare} className="flex gap-2 mb-4 items-center">
            <input
              type="email"
              value={shareEmail}
              onChange={e => setShareEmail(e.target.value)}
              placeholder="Share with email"
              className="border border-blue-200 p-2 rounded-lg focus:outline-none text-black focus:ring-2 focus:ring-blue-400"
              required
            />
            <select
              value={sharePermission}
              onChange={e => setSharePermission(e.target.value)}
              className="border text-black border-blue-200 p-2 rounded-lg"
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
            </select>
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition"
            >Share</button>
            {shareMsg && <span className="ml-2 text-sm text-green-600">{shareMsg}</span>}
          </form>
        )}
        <JoditEditor
          ref={editorRef}
          value={content}
          config={{
            readonly: doc && user && doc.owner !== user._id && !doc.sharedWith?.some(s => (s.user === user._id || s.email === user.email) && s.permission === "editor"),
            height: 400,
            style: { color: 'black' },
            defaultLineHeight: 1.5,
            defaultFontSize: '16px',
            defaultFont: 'inherit',
            toolbarSticky: false,
            toolbarAdaptive: false,
            showCharsCounter: false,
            showWordsCounter: false,
            showStatusbar: false,
            placeholder: "Start typing...",
          }}
          onBlur={handleContentChange}
        />
        {/* Shared With section */}
        {doc?.sharedWith?.length > 0 && (
          <div className="mt-6 bg-blue-50 rounded-lg p-4">
            <h4 className="text-blue-700 font-semibold mb-2">Shared With:</h4>
            <ul className="space-y-1">
              {doc.sharedWith.map((s, i) => (
                <li key={i} className="text-blue-900 text-sm flex items-center gap-2">
                  <span className="material-icons text-blue-400 text-base">person</span>
                  {s.userName ? (
                    <span>{s.userName} <span className="text-gray-500">({s.email})</span></span>
                  ) : (
                    <span>{s.email}</span>
                  )}
                  <span className="ml-2 text-xs text-gray-500">({s.permission})</span>
                  <button
                    onClick={() => handleRemoveShared(s.email)}
                    className="ml-2 text-xs text-red-500 hover:underline"
                  >Remove</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {/* Workspace section link */}
        <div className="mt-8 text-center text-black">
          <button
            onClick={() => router.push("/dashboard")}
            className="text-blue-600 text-black underline hover:text-blue-800 font-semibold"
          >
            Go to My Workspace
          </button>
        </div>
      </div>
    </div>
  );
}
