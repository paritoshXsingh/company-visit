import { Router } from "express";

import { extractCompanies } from "../controllers/scraper.controller";
import { upload } from "../middleware/upload";

const router = Router();

/**
 * Upload an Excel file and extract company details.
 *
 * FormData:
 * file -> Excel (.xlsx/.xls)
 */
router.post(
    "/extract",
    upload.single("file"),
    extractCompanies
);

export default router;