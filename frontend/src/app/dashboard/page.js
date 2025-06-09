"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createDocument, deleteDocument, getMyDocuments, getProfile, getSharedDocuments, logoutUser, removeSharedDocument } from "../../utils/api";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myDocs, setMyDocs] = useState([]);
  const [sharedDocs, setSharedDocs] = useState([]);
  const [docTitle, setDocTitle] = useState("");
  const [docLoading, setDocLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function fetchProfile() {
      const res = await getProfile();
      if (res.error || res.message === "User not found") {
        router.push("/login");
      } else {
        setUser(res);
        // Fetch documents after user is set
        fetchDocs();
      }
      setLoading(false);
    }
    async function fetchDocs() {
      let my = await getMyDocuments();
      let shared = await getSharedDocuments();
      if (!Array.isArray(my)) my = [];
      if (!Array.isArray(shared)) shared = [];
      setMyDocs(my);
      setSharedDocs(shared);
    }
    fetchProfile();
    // eslint-disable-next-line
  }, [router]);

  const handleLogout = async () => {
    await logoutUser();
    router.push("/login");
  };

  const handleCreateDoc = async e => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    setDocLoading(true);
    const res = await createDocument({ title: docTitle });
    if (!res.error) {
      setMyDocs([res, ...myDocs]);
      setDocTitle("");
    }
    setDocLoading(false);
  };

  const handleDeleteDoc = async id => {
    if (!window.confirm("Delete this document?")) return;
    await deleteDocument(id);
    setMyDocs(myDocs.filter(doc => doc._id !== id));
  };

  const handleRemoveSharedDoc = async id => {
    const res = await removeSharedDocument(id);
    if (!res.error) {
      setSharedDocs(sharedDocs.filter(doc => doc._id !== id));
    }
  };

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-200">
        <div className="text-xl text-blue-700 font-semibold animate-pulse">Loading...</div>
      </div>
    );

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-200">
      <div className="w-full max-w-4xl p-10 bg-white rounded-2xl shadow-2xl border border-blue-100 flex flex-col items-center">
        <h2 className="text-4xl font-extrabold text-indigo-700 mb-2 tracking-tight drop-shadow">Welcome, <span className="text-blue-500">{user?.fullName?.split(" ")[0] || "User"}</span>!</h2>
        <p className="text-base text-gray-500 mb-8">Manage your documents and collaborate in real time.</p>
        {user && (
          <div className="flex flex-col items-center gap-2 mb-8">
            <div className="relative">
              <img
                src={user.avatar ? `${process.env.NEXT_PUBLIC_API_URL}${user.avatar}` : "/file.svg"}
                alt="avatar"
                className="w-24 h-24 rounded-full object-cover border-4 border-blue-300 shadow-lg bg-gray-100"
              />
              <span className="absolute bottom-2 right-2 w-5 h-5 bg-green-400 border-2 border-white rounded-full"></span>
            </div>
            <div className="font-bold text-xl text-blue-900">{user.fullName}</div>
            <div className="text-gray-600">{user.email}</div>
            <div className="text-sm text-indigo-500">Role: {user.role}</div>
          </div>
        )}
        <form onSubmit={handleCreateDoc} className="flex gap-2 w-full max-w-md mb-8">
          <input
            type="text"
            value={docTitle}
            onChange={e => setDocTitle(e.target.value)}
            placeholder="New document title"
            className="flex-1 border border-blue-200 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition text-blue-900 bg-blue-50 placeholder:text-blue-300"
          />
          <button
            type="submit"
            className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-5 py-2 rounded-lg font-semibold hover:from-blue-600 hover:to-indigo-700 transition shadow"
            disabled={docLoading}
          >
            {docLoading ? "Creating..." : "Create"}
          </button>
        </form>
        <div className="w-full flex flex-col md:flex-row gap-10">
          <div className="flex-1 bg-blue-50 rounded-xl p-5 shadow-inner">
            <h3 className="text-2xl font-bold text-blue-700 mb-4 flex items-center gap-2">
              <span className="material-icons text-blue-400">description</span> My Documents
            </h3>
            <ul className="space-y-3">
              {myDocs.length === 0 && <li className="text-gray-400">No documents yet.</li>}
              {myDocs.map(doc => (
                <li key={doc._id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2 shadow hover:bg-blue-100 transition">
                  <span className="truncate font-medium text-blue-900">{doc.title}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => router.push(`/docs/${doc._id}`)}
                      className="text-indigo-600 hover:underline text-sm font-semibold"
                    >Open</button>
                    <button
                      onClick={() => handleDeleteDoc(doc._id)}
                      className="text-red-500 hover:underline text-sm font-semibold"
                    >Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex-1 bg-indigo-50 rounded-xl p-5 shadow-inner">
            <h3 className="text-2xl font-bold text-indigo-700 mb-4 flex items-center gap-2">
              <span className="material-icons text-indigo-400">group</span> Shared With Me
            </h3>
            <ul className="space-y-3">
              {sharedDocs.length === 0 && <li className="text-gray-400">No shared documents.</li>}
              {sharedDocs.map(doc => (
                <li key={doc._id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2 shadow hover:bg-indigo-100 transition">
                  <span className="truncate font-medium text-indigo-900">{doc.title}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => router.push(`/docs/${doc._id}`)}
                      className="text-blue-600 hover:underline text-sm font-semibold"
                    >Open</button>
                    <button
                      onClick={() => handleRemoveSharedDoc(doc._id)}
                      className="text-red-500 hover:underline text-sm font-semibold"
                    >Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="bg-gradient-to-r from-red-500 to-red-700 text-white py-2 px-10 rounded-lg font-semibold text-lg hover:from-red-600 hover:to-red-800 transition mt-10 shadow-lg"
        >
          Logout
        </button>
      </div>
    </div>
  );
}
