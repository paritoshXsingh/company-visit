"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadResult = exports.getJobStatus = exports.extractCompanies = void 0;
const fs_1 = __importDefault(require("fs"));
const batch_service_1 = __importDefault(require("../services/batch.service"));
const job_service_1 = __importDefault(require("../services/job.service"));
const extractCompanies = async (req, res) => {
    try {
        if (!req.file) {
            res.status(400).json({
                message: "Excel file is required.",
            });
            return;
        }
        const jobId = batch_service_1.default.startJob(req.file.path);
        res.status(202).json({
            success: true,
            jobId,
            statusUrl: `/api/status/${jobId}`,
            downloadUrl: `/api/download/${jobId}`,
        });
    }
    catch (error) {
        res.status(500).json({
            message: error instanceof Error ? error.message : "Unknown Error",
        });
    }
};
exports.extractCompanies = extractCompanies;
const getJobStatus = (req, res) => {
    const jobId = String(req.params.jobId);
    const job = job_service_1.default.get(jobId);
    if (!job) {
        res.status(404).json({ message: "Job not found." });
        return;
    }
    const progress = job.totalCompanies > 0
        ? Math.round((job.completed / job.totalCompanies) * 100)
        : 0;
    res.json({ ...job, progress });
};
exports.getJobStatus = getJobStatus;
const downloadResult = (req, res) => {
    const jobId = String(req.params.jobId);
    const job = job_service_1.default.get(jobId);
    if (!job) {
        res.status(404).json({ message: "Job not found." });
        return;
    }
    if (job.status !== "COMPLETED") {
        res.status(400).json({
            message: `Job is not completed yet (status: ${job.status}).`,
        });
        return;
    }
    if (!job.outputPath || !fs_1.default.existsSync(job.outputPath)) {
        res.status(404).json({ message: "Output file not found." });
        return;
    }
    res.download(job.outputPath);
};
exports.downloadResult = downloadResult;
