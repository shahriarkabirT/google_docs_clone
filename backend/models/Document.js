import mongoose from "mongoose";

const DocumentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: "" },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  sharedWith: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    email: { type: String }, // allow sharing by email
    permission: { type: String, enum: ["viewer", "editor"], default: "viewer" }
  }],
}, { timestamps: true });

export default mongoose.model("Document", DocumentSchema);
