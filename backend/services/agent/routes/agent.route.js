import express from "express";
import { agent } from "../controllers/agent.controller.js";
import multer from "../config/multer.js";

const router = express.Router();

const handleUpload = (req, res, next) => {
    multer.single("file")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        const tooLarge = error.code === "LIMIT_FILE_SIZE";
        res.status(tooLarge ? 413 : 400).json({
            message: tooLarge
                ? "Files must be 20 MB or smaller."
                : error.message || "Could not upload the file.",
        });
    });
};

router.post("/chat", handleUpload, agent);

export default router;
