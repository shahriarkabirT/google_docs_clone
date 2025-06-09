import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Register
export const register = async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    const role = 'user';
    let avatar = req.body.avatar;
    if (req.file) {
      avatar = `/uploads/${req.file.filename}`;
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ fullName, avatar, email, role, password: hashedPassword });
    await newUser.save();
    // Generate JWT token for the new user
    const token = jwt.sign(
      { id: newUser._id, fullName: newUser.fullName, avatar: newUser.avatar, email: newUser.email, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );
    res.cookie("token", token, {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
    });
    res.status(201).json({
      message: "User registered successfully!",
      token,
      user: {
        fullName: newUser.fullName,
        avatar: newUser.avatar,
        email: newUser.email,
        role: newUser.role,
        _id: newUser._id
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, fullName: user.fullName, avatar: user.avatar, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    res.cookie("token", token, {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
    });
    res.json({ 
      message: "Login successful", 
      token, 
      user: { fullName: user.fullName, avatar: user.avatar, email: user.email, role: user.role, _id: user._id } 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get Profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      fullName: user.fullName,
      avatar: user.avatar,
      email: user.email,
      role: user.role,
      _id: user._id
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Logout
export const logout = (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out" });
};
