"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
      </div>
    </div>
  );
}
