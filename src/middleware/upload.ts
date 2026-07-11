import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = "uploads";

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination(_, __, cb) {
        cb(null, uploadDir);
    },

    filename(_, file, cb) {
        const ext = path.extname(file.originalname);

        cb(null, `${Date.now()}${ext}`);
    },
});

export const upload = multer({
    storage,

    fileFilter(_, file, cb) {
        const allowed = [".xlsx", ".xls"];

        const ext = path.extname(file.originalname).toLowerCase();

        if (!allowed.includes(ext)) {
            return cb(new Error("Only Excel files are allowed."));
        }

        cb(null, true);
    },
});