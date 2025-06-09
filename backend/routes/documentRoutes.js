import express from "express";
import {
    createDocument,
    deleteDocument,
    getDocumentById,
    getMyDocuments,
    getSharedDocuments,
    shareDocument,
    unshareDocument,
    updateDocument,
    updateSharedPermission
} from "../controllers/documentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createDocument);
router.get("/", protect, getMyDocuments);
router.get("/shared", protect, getSharedDocuments);
router.get("/:id", protect, getDocumentById);
router.put("/:id", protect, updateDocument);
router.delete("/:id", protect, deleteDocument);
router.post("/:id/share", protect, shareDocument);
router.post("/:id/unshare", protect, unshareDocument);
router.patch("/:id/update-permission", protect, updateSharedPermission);

export default router;
