"use client";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getProfile } from "../../../utils/api";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const SOCKET_URL = API_URL?.replace(/\/api.*/, "");

export default function DocEditorPage() {
  const router = useRouter();
  const params = useParams();
  const docId = params.id;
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

  // Fetch user and document
  useEffect(() => {
    async function fetchData() {
      const profile = await getProfile();
      if (profile.error || profile.message === "User not found") {
        router.push("/login");
        return;
      }
      setUser(profile);
      // Fetch document
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/docs/${docId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (data.error || data.message === "Document not found") {
        router.push("/dashboard");
        return;
      }
      setDoc(data);
      setTitle(data.title);
      setContent(data.content || "");
      setLoading(false);
    }
    fetchData();
    // eslint-disable-next-line
  }, [docId, router]);

  // Setup Socket.IO
  useEffect(() => {
    if (!user || !docId) return;
    const socket = io(SOCKET_URL, { transports: ["websocket"] });
    socketRef.current = socket;
    socket.emit("join-doc", { docId, user });
    socket.on("doc-update", (newContent) => {
      setContent(newContent);
    });
    socket.on("presence", (users) => {
      setOnlineUsers(users);
    });
    return () => {
      socket.emit("leave-doc", { docId, userId: user._id });
      socket.disconnect();
    };
  }, [user, docId]);

  // Handle content change and broadcast
  const handleContentChange = (newContent) => {
    setContent(newContent);
    if (socketRef.current) {
      socketRef.current.emit("doc-update", { docId, content: newContent });
    }
    // Auto-save to backend (debounced)
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(async () => {
      const token = localStorage.getItem("token");
      await fetch(`${API_URL}/api/docs/${docId}`, {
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
    const res = await fetch(`${API_URL}/api/docs/${docId}/share`, {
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
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-100 to-indigo-200 p-4">
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl border border-blue-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <input
            className="text-2xl font-bold text-blue-700 bg-transparent border-b border-blue-200 focus:outline-none focus:border-blue-500 flex-1"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={async () => {
              if (title !== doc.title) {
                const token = localStorage.getItem("token");
                await fetch(`${API_URL}/api/docs/${docId}`, {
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
              className="border border-blue-200 p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
            <select
              value={sharePermission}
              onChange={e => setSharePermission(e.target.value)}
              className="border border-blue-200 p-2 rounded-lg"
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
        {/* Shared With section: Only show for owner */}
        {doc && user && doc.owner === user._id && doc.sharedWith && doc.sharedWith.length > 0 && (
          <div className="mb-6">
            <div className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9-4a4 4 0 10-8 0 4 4 0 008 0zm6 4v2a2 2 0 01-2 2h-1.5M3 16v2a2 2 0 002 2h1.5" /></svg>
              Shared With
            </div>
            <ul className="flex flex-wrap gap-3">
              {doc.sharedWith.map((s, idx) => (
                <li key={s.email || s.user || idx} className="flex items-center bg-gradient-to-r from-blue-100 to-indigo-100 border border-blue-200 shadow-sm rounded-lg px-3 py-1 text-sm">
                  <span className="mr-2 font-medium text-blue-700">{s.email}</span>
                  <select
                    value={s.permission}
                    onChange={async (e) => {
                      const newPermission = e.target.value;
                      const token = localStorage.getItem("token");
                      // PATCH endpoint to update permission only, not re-add
                      const res = await fetch(`${API_URL}/api/docs/${docId}/update-permission`, {
                        method: "PATCH",
                        headers: {
                          "Content-Type": "application/json",
                          ...(token ? { Authorization: `Bearer ${token}` } : {})
                        },
                        body: JSON.stringify({ email: s.email, permission: newPermission })
                      });
                      if (res.ok) {
                        const data = await res.json();
                        setDoc(data); // Always update with latest doc from backend
                      }
                    }}
                    className="text-xs text-indigo-600 bg-indigo-50 border border-indigo-200 rounded px-2 py-0.5 mr-2 focus:outline-none"
                    style={{ minWidth: 70 }}
                  >
                    <option value="viewer">Viewer</option>
                    <option value="editor">Editor</option>
                  </select>
                  <button
                    onClick={async () => {
                      const token = localStorage.getItem("token");
                      const res = await fetch(`${API_URL}/api/docs/${docId}/unshare`, {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          ...(token ? { Authorization: `Bearer ${token}` } : {})
                        },
                        body: JSON.stringify({ email: s.email })
                      });
                      const data = await res.json();
                      setDoc(data); // Update doc with latest from backend
                    }}
                    className="ml-2 px-2 py-0.5 text-xs font-semibold text-white bg-red-500 hover:bg-red-600 rounded transition shadow-sm focus:outline-none focus:ring-2 focus:ring-red-300"
                    title="Remove access"
                  >Remove</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <JoditEditor
          ref={editorRef}
          value={content}
          config={{
            readonly:
              doc && user &&
              doc.owner !== user._id &&
              !doc.sharedWith?.some(
                s => ((s.user === user._id) || (s.email === user.email)) && s.permission === "editor"
              ),
            height: 400
          }}
          onBlur={handleContentChange}
        />
      </div>
    </div>
  );
}
