import { Request, Response } from "express";
import fs from "fs";

import batchService from "../services/batch.service";
import jobService from "../services/job.service";

export const extractCompanies = async (
    req: Request,
    res: Response
): Promise<void> => {

    try {

        if (!req.file) {
            res.status(400).json({
                message: "Excel file is required.",
            });
            return;
        }

        const jobId = batchService.startJob(req.file.path);

        res.status(202).json({
            success: true,
            jobId,
            statusUrl: `/api/status/${jobId}`,
            downloadUrl: `/api/download/${jobId}`,
        });

    } catch (error) {

        res.status(500).json({
            message: error instanceof Error ? error.message : "Unknown Error",
        });

    }

};

export const getJobStatus = (req: Request, res: Response): void => {

    const jobId = String(req.params.jobId);

    const job = jobService.get(jobId);

    if (!job) {
        res.status(404).json({ message: "Job not found." });
        return;
    }

    const progress =
        job.totalCompanies > 0
            ? Math.round((job.completed / job.totalCompanies) * 100)
            : 0;

    res.json({ ...job, progress });

};

export const downloadResult = (req: Request, res: Response): void => {

    const jobId = String(req.params.jobId);

    const job = jobService.get(jobId);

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

    if (!job.outputPath || !fs.existsSync(job.outputPath)) {
        res.status(404).json({ message: "Output file not found." });
        return;
    }

    res.download(job.outputPath);

};