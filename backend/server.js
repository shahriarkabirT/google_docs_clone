import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import session from "express-session";
import http from "http";
import mongoose from "mongoose";
import passport from "passport";
import "./passport.js";
import authRoutes from "./routes/authRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import setupSocket from "./socket.js";

dotenv.config();
const app = express();
const server = http.createServer(app);

// Trust proxy (needed for correct secure cookie handling behind reverse proxies)
app.set('trust proxy', 1);

// Configure allowed origins without wildcard when using credentials
const allowedOrigins = [
  'http://localhost:3000',
  'http://103.191.51.232:3000',
  'http://103.191.51.232',
  'https://google-docs-clone-nine-sable.vercel.app',
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    } else {
      return callback(new Error("Not allowed by CORS"));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], // Add PATCH to allowed methods
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));
app.use(session({
  secret: process.env.SESSION_SECRET || "secret",
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }, // Set to true if using HTTPS
}));
app.use(passport.initialize());
app.use(passport.session());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log("❌ MongoDB Connection Error:", err));

// ✅ Health Check Route
app.get("/", (req, res) => {
  res.send('GONOSVMC Backend is running!');
});

app.use("/api/auth", authRoutes);
app.use("/api/docs", documentRoutes);

// Setup Socket.IO
setupSocket(server);

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🔍 Health check available at: http://localhost:${PORT}/`);
});
