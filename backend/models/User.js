import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  avatar: { type: String },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: function() { return !this.googleId; } }, // Only required if not Google
  googleId: { type: String }, // For Google OAuth users
  role: { type: String, default: "user" },
}, { timestamps: true });

export default mongoose.model("User", UserSchema);
