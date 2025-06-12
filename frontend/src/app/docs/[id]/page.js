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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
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

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center z-50">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <p className="text-slate-600 font-medium">Loading document...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 z-50">
      <div className="w-full h-full flex flex-col">
        {/* Header Section */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200/60 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0">
              {/* Title Input */}
              <div className="flex-1 w-full sm:mr-8 text-black">
                <input
                  className="w-full text-xl sm:text-3xl text-black font-bold bg-transparent border-none outline-none focus:text-black-700 transition-colors placeholder-black"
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
                  placeholder="Untitled Document"
                />
              </div>

              <div className="flex items-center w-full sm:w-auto justify-between sm:justify-end space-x-4">
                {/* Online Users */}
                <div className="flex items-center">
                  {onlineUsers.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <div className="flex -space-x-2">
                        {onlineUsers.slice(0, 3).map(u => (
                          <div key={u._id} className="relative group">
                            <img
                              src={u.avatar ? `${API_URL}${u.avatar}` : "/file.svg"}
                              alt={u.fullName}
                              className="w-8 sm:w-10 h-8 sm:h-10 rounded-full border-3 border-white shadow-lg ring-2 ring-blue-100 transition-transform hover:scale-110"
                            />
                            <div className="absolute -top-12 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-xs px-2 py-1 rounded-lg whitespace-nowrap z-10">
                              {u.fullName}
                            </div>
                          </div>
                        ))}
                        {onlineUsers.length > 3 && (
                          <div className="w-8 sm:w-10 h-8 sm:h-10 rounded-full border-3 border-white shadow-lg ring-2 ring-blue-100 bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-semibold">
                            +{onlineUsers.length - 3}
                          </div>
                        )}
                      </div>
                      <div className="hidden sm:flex items-center space-x-1 text-sm text-slate-600">
                        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        <span className="font-medium">{onlineUsers.length} online</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Share Button (Mobile) */}
                {doc && user && doc.owner === user._id && (
                  <button
                    onClick={() => setIsSidebarOpen(true)}
                    className="sm:hidden px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Document Editor */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 bg-white text-black m-3 sm:m-6 rounded-2xl shadow-xl border border-slate-200/60 overflow-hidden">
              <div className="h-full p-4 sm:p-8">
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
                    height: '100%',
                    minHeight: 500,
                    theme: 'default',
                    toolbarSticky: false,
                    showCharsCounter: false,
                    showWordsCounter: false,
                    showXPathInStatusbar: false,
                    beautifyHTML: true,
                    style: {
                      fontSize: '16px',
                      lineHeight: '1.6',
                      fontFamily: 'system-ui, -apple-system, sans-serif'
                    }
                  }}
                  onBlur={handleContentChange}
                />
              </div>
            </div>
          </div>

          {/* Sidebar - Desktop */}
          {doc && user && doc.owner === user._id && (
            <div className="hidden sm:block w-80 bg-white/60 backdrop-blur-sm border-l border-slate-200/60">
              <div className="p-6 space-y-6">
                {/* Share Section */}
                <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/60">
                  <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center">
                    <svg className="w-5 h-5 mr-2 text-blue-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                    </svg>
                    Share Document
                  </h3>
                  
                  <form onSubmit={handleShare} className="space-y-4">
                    <div>
                      <input
                        type="email"
                        value={shareEmail}
                        onChange={e => setShareEmail(e.target.value)}
                        placeholder="Enter email address"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 text-black focus:ring-blue-500 focus:border-transparent transition-colors"
                        required
                      />
                    </div>
                    
                    <div>
                      <select
                        value={sharePermission}
                        onChange={e => setSharePermission(e.target.value)}
                        className="w-full px-4 py-3 text-black border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                      >
                        <option value="viewer">Can view</option>
                        <option value="editor">Can edit</option>
                      </select>
                    </div>
                    
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transform hover:scale-[1.02] transition-all shadow-lg"
                    >
                      Share Document
                    </button>
                    
                    {shareMsg && (
                      <div className={`text-sm font-medium ${shareMsg.includes('shared') ? 'text-green-600' : 'text-red-600'} bg-${shareMsg.includes('shared') ? 'green' : 'red'}-50 px-3 py-2 rounded-lg border border-${shareMsg.includes('shared') ? 'green' : 'red'}-200`}>
                        {shareMsg}
                      </div>
                    )}
                  </form>
                </div>

                {/* Shared With Section */}
                {doc.sharedWith && doc.sharedWith.length > 0 && (
                  <div className="bg-white text-black rounded-xl p-5 shadow-sm border border-slate-200/60">
                    <h3 className="text-lg font-semibold text-black mb-4 flex items-center">
                      <svg className="w-5 h-5 mr-2 text-black" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H4v-2a4 4 0 013-3.87m9-4a4 4 0 10-8 0 4 4 0 008 0zm6 4v2a2 2 0 01-2 2h-1.5M3 16v2a2 2 0 002 2h1.5" />
                      </svg>
                      Shared With ({doc.sharedWith.length})
                    </h3>
                    
                    <div className="space-y-3 max-h-64 text-black overflow-y-auto">
                      {doc.sharedWith.map((s, idx) => (
                        <div key={s.email || s.user || idx} className="flex items-center justify-between p-3 bg-gradient-to-r from-slate-50 to-blue-50 border border-slate-200 rounded-lg hover:shadow-md transition-shadow">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-black truncate">{s.email}</p>
                          </div>
                          
                          <div className="flex items-center space-x-2 ml-3">
                            <select
                              value={s.permission}
                              onChange={async (e) => {
                                const newPermission = e.target.value;
                                const token = localStorage.getItem("token");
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
                                  setDoc(data);
                                }
                              }}
                              className="text-xs bg-white border border-slate-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                                setDoc(data);
                              }}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                              title="Remove access"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sidebar - Mobile */}
          {doc && user && doc.owner === user._id && (
            <div className={`fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-50 transition-opacity duration-300 ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
              <div className={`absolute inset-y-0 right-0 w-full max-w-sm bg-white shadow-xl transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-slate-900">Share Document</h2>
                    <button
                      onClick={() => setIsSidebarOpen(false)}
                      className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                  
                  <form onSubmit={handleShare} className="space-y-4">
                    <div>
                      <input
                        type="email"
                        value={shareEmail}
                        onChange={e => setShareEmail(e.target.value)}
                        placeholder="Enter email address"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 text-black focus:ring-blue-500 focus:border-transparent transition-colors"
                        required
                      />
                    </div>
                    
                    <div>
                      <select
                        value={sharePermission}
                        onChange={e => setSharePermission(e.target.value)}
                        className="w-full px-4 py-3 text-black border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                      >
                        <option value="viewer">Can view</option>
                        <option value="editor">Can edit</option>
                      </select>
                    </div>
                    
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transform hover:scale-[1.02] transition-all shadow-lg"
                    >
                      Share Document
                    </button>
                    
                    {shareMsg && (
                      <div className={`text-sm font-medium ${shareMsg.includes('shared') ? 'text-green-600' : 'text-red-600'} bg-${shareMsg.includes('shared') ? 'green' : 'red'}-50 px-3 py-2 rounded-lg border border-${shareMsg.includes('shared') ? 'green' : 'red'}-200`}>
                        {shareMsg}
                      </div>
                    )}
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}