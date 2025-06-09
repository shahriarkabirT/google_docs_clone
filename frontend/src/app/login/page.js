"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loginUser } from "../../utils/api";

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const router = useRouter();

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");
    const res = await loginUser(form);
    if (res.error || res.message === "Invalid credentials" || res.message === "User not found") setError(res.error || res.message);
    else router.push("/dashboard");
  };

  // Handle Google OAuth token in URL
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("token");
      if (token) {
        localStorage.setItem("token", token);
        router.push("/dashboard");
      }
    }
  }, [router]);

  return (
    <div className="flex min-h-screen text-black items-center justify-center bg-gradient-to-br from-blue-100 to-indigo-200">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-blue-100">
        <h2 className="text-3xl font-extrabold text-center text-blue-700 mb-6">Sign In</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required className="border border-blue-200 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition" />
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required className="border border-blue-200 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition" />
          <button type="submit" className="bg-blue-600 text-white py-3 rounded-lg font-semibold text-lg hover:bg-blue-700 transition">Login</button>
        </form>
        {error && <div className="text-red-600 mt-4 text-center">{error}</div>}
        <div className="mt-6 text-center text-sm text-gray-500">
          Don't have an account? <a href="/register" className="text-blue-600 hover:underline">Register</a>
        </div>
        <button
          type="button"
          onClick={() => {
            window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/api/auth/google`;
          }}
          className="flex items-center justify-center gap-2 bg-white border border-blue-300 text-blue-700 py-3 rounded-lg font-semibold text-lg hover:bg-blue-50 transition mt-4 w-full shadow"
        >
          <img src="/globe.svg" alt="Google" className="w-6 h-6" />
          Sign in with Google
        </button>
      </div>
    </div>
  );
}
