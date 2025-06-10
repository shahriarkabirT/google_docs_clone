"use client"
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const JoditEditor = dynamic(() => import("jodit-react"), { ssr: false });

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const SOCKET_URL = API_URL?.replace(/\/api.*/, "");

export default function Home() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // Check for JWT token in localStorage
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      setIsLoggedIn(!!token);
    }
  }, []);

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 z-50">
      <div className="w-full h-full flex flex-col">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200/60 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img src="/file.svg" alt="Docs Logo" className="w-8 h-8" />
              <span className="text-2xl font-bold text-blue-700 tracking-tight">DocuCollab</span>
            </div>
            <div className="flex items-center space-x-4">
              {isLoggedIn ? (
                <button onClick={() => router.push('/dashboard')} className="px-5 py-2 rounded-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg transition">Go to Dashboard</button>
              ) : (
                <>
                  <button onClick={() => router.push('/login')} className="px-5 py-2 rounded-lg font-semibold text-blue-700 hover:bg-blue-50 transition">Login</button>
                  <button onClick={() => router.push('/register')} className="px-5 py-2 rounded-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg transition">Get Started</button>
                </>
              )}
            </div>
          </div>
        </div>
        {/* Main Content */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <aside className="w-80 bg-white/60 backdrop-blur-sm border-r border-slate-200/60 flex flex-col justify-between p-8 hidden md:flex">
            <div>
              <h2 className="text-xl font-bold text-blue-700 mb-6">Why DocuCollab?</h2>
              <ul className="space-y-6 text-slate-700">
                <li className="flex items-start space-x-3">
                  <svg className="w-6 h-6 text-indigo-500 mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  <span>Real-time collaborative editing</span>
                </li>
                <li className="flex items-start space-x-3">
                  <svg className="w-6 h-6 text-indigo-500 mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2a4 4 0 014-4h4" /></svg>
                  <span>Share docs with granular permissions</span>
                </li>
                <li className="flex items-start space-x-3">
                  <svg className="w-6 h-6 text-indigo-500 mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3" /></svg>
                  <span>Google & Email login, secure JWT auth</span>
                </li>
                <li className="flex items-start space-x-3">
                  <svg className="w-6 h-6 text-indigo-500 mt-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 7v4a1 1 0 001 1h3m10 0h3a1 1 0 001-1V7" /></svg>
                  <span>Modern, distraction-free UI</span>
                </li>
              </ul>
            </div>
            <div className="text-xs text-slate-400 mt-8">© {new Date().getFullYear()} DocuCollab</div>
          </aside>
          {/* Main Hero Section */}
          <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
            <div className="max-w-2xl w-full text-center">
              <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6 leading-tight">
                Collaborate on documents <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">in real time</span>
              </h1>
              <p className="text-lg text-slate-600 mb-8">
                Create, edit, and share documents with anyone. Experience seamless real-time collaboration, robust permission management, and a beautiful, modern interface—free forever.
              </p>
              <button onClick={() => router.push('/register')} className="px-8 py-4 rounded-xl font-bold text-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg hover:from-blue-700 hover:to-indigo-700 transition mb-4">
                Get Started Free
              </button>
              <div className="flex justify-center mt-8">
                <img src="/window.svg" alt="App preview" className="rounded-2xl shadow-xl border border-slate-200 w-full max-w-md" />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
