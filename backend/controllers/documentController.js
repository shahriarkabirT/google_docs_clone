import Document from "../models/Document.js";

// Create a new document
export const createDocument = async (req, res) => {
  try {
    const { title, content } = req.body;
    const doc = await Document.create({
      title,
      content: content || "",
      owner: req.user.id,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all documents owned by the user
export const getMyDocuments = async (req, res) => {
  try {
    const docs = await Document.find({ owner: req.user.id });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all documents shared with the user
export const getSharedDocuments = async (req, res) => {
  try {
    const docs = await Document.find({
      $or: [
        { "sharedWith.user": req.user.id },
        { "sharedWith.email": req.user.email }
      ]
    });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get a document by ID (if owner or shared)
export const getDocumentById = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    // Allow access if owner or shared (by user id or email)
    const userEmail = req.user?.email;
    const userId = req.user?.id;
    const isOwner = doc.owner.toString() === userId;
    const isShared = doc.sharedWith.some(s => (s.user && s.user.toString() === userId) || (s.email && s.email === userEmail));
    if (!isOwner && !isShared) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update a document (if owner or editor)
export const updateDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    const isOwner = doc.owner.toString() === req.user.id;
    // Fix: check for editor access by user id or email, and also handle null user field
    const isEditor = doc.sharedWith.some(s =>
      ((s.user && s.user.toString() === req.user.id) || (s.email && s.email === req.user.email)) &&
      s.permission === "editor"
    );
    if (!isOwner && !isEditor) {
      return res.status(403).json({ message: "No edit permission" });
    }
    // Only allow title/content update if present in request
    if (typeof req.body.title === 'string') doc.title = req.body.title;
    if (typeof req.body.content === 'string') doc.content = req.body.content;
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Delete a document (owner only)
export const deleteDocument = async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    if (doc.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Only owner can delete" });
    }
    await doc.deleteOne();
    res.json({ message: "Document deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Share a document (owner only, allow any email)
export const shareDocument = async (req, res) => {
  try {
    const { email, permission } = req.body;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    if (doc.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Only owner can share" });
    }
    // Prevent duplicate sharing
    if (doc.sharedWith.some(s => s.email === email)) {
      return res.status(400).json({ message: "Already shared with this email" });
    }
    doc.sharedWith.push({ email, permission: permission || "viewer" });
    await doc.save();
    const updatedDoc = await Document.findById(doc._id);
    res.json(updatedDoc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Remove shared email/user (owner only)
export const unshareDocument = async (req, res) => {
  try {
    const { email } = req.body;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    if (doc.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Only owner can unshare" });
    }
    doc.sharedWith = doc.sharedWith.filter(s => s.email !== email);
    await doc.save();
    const updatedDoc = await Document.findById(doc._id);
    res.json(updatedDoc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Update permission for a shared user/email (owner only)
export const updateSharedPermission = async (req, res) => {
  try {
    const { email, permission } = req.body;
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    if (doc.owner.toString() !== req.user.id) {
      return res.status(403).json({ message: "Only owner can update permissions" });
    }
    let updated = false;
    doc.sharedWith = doc.sharedWith.map(s => {
      if (s.email === email) {
        updated = true;
        return { ...s.toObject(), permission };
      }
      return s;
    });
    if (!updated) {
      return res.status(404).json({ message: "Shared user/email not found" });
    }
    await doc.save();
    const updatedDoc = await Document.findById(doc._id);
    res.json(updatedDoc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
