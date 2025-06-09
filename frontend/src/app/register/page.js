"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { registerUser } from "../../utils/api";

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  const handleChange = e => setForm({ ...form, [e.target.name]: e.target.value });
  const handleFileChange = e => setFile(e.target.files[0]);

  const handleSubmit = async e => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const res = await registerUser({
      fullName: form.fullName,
      email: form.email,
      password: form.password,
      avatar: file
    });
    if (res.error) setError(res.error);
    else {
      setSuccess("Registration successful! Redirecting to login...");
      setTimeout(() => router.push("/login"), 1500);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center text-black bg-gradient-to-br from-blue-100 to-indigo-200">
      <div className="w-full max-w-md p-8 bg-white rounded-2xl shadow-xl border border-blue-100">
        <h2 className="text-3xl font-extrabold text-center text-blue-700 mb-6">Create Account</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" encType="multipart/form-data">
          <input name="fullName" placeholder="Full Name" value={form.fullName} onChange={handleChange} required className="border border-blue-200 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition" />
          <label className="flex flex-col gap-2 text-sm text-blue-700 font-medium">
            Profile Picture
            <input type="file" accept="image/*" onChange={handleFileChange} className="border border-blue-200 p-2 rounded-lg" />
          </label>
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required className="border border-blue-200 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition" />
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required className="border border-blue-200 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 transition" />
          <button type="submit" className="bg-blue-600 text-white py-3 rounded-lg font-semibold text-lg hover:bg-blue-700 transition">Register</button>
        </form>
        {error && <div className="text-red-600 mt-4 text-center">{error}</div>}
        {success && <div className="text-green-600 mt-4 text-center">{success}</div>}
        <div className="mt-6 text-center text-sm text-gray-500">
          Already have an account? <a href="/login" className="text-blue-600 hover:underline">Login</a>
        </div>
      </div>
    </div>
  );
}
