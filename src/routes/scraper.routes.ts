import { Router } from "express";

import {
    extractCompanies,
    getJobStatus,
    downloadResult,
} from "../controllers/scraper.controller";

import { upload } from "../middleware/upload";

const router = Router();

/**
 * Upload an Excel file and start extraction.
 * Returns a jobId immediately — this does not block
 * until processing is done.
 *
 * FormData: file -> Excel (.xlsx/.xls)
 */
router.post("/extract", upload.single("file"), extractCompanies);

/**
 * Poll job progress.
 */
router.get("/status/:jobId", getJobStatus);

/**
 * Download the result file once status is COMPLETED.
 */
router.get("/download/:jobId", downloadResult);

export default router;