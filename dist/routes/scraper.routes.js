"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const scraper_controller_1 = require("../controllers/scraper.controller");
const upload_1 = require("../middleware/upload");
const router = (0, express_1.Router)();
/**
 * Upload an Excel file and start extraction.
 * Returns a jobId immediately — this does not block
 * until processing is done.
 *
 * FormData: file -> Excel (.xlsx/.xls)
 */
router.post("/extract", upload_1.upload.single("file"), scraper_controller_1.extractCompanies);
/**
 * Poll job progress.
 */
router.get("/status/:jobId", scraper_controller_1.getJobStatus);
/**
 * Download the result file once status is COMPLETED.
 */
router.get("/download/:jobId", scraper_controller_1.downloadResult);
exports.default = router;
