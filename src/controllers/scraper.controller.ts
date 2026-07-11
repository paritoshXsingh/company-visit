import { Request, Response } from "express";
import batchService from "../services/batch.service";

export const extractCompanies = async (
    req: Request,
    res: Response
): Promise<void> => {

    try {

        if (!req.file) {
            res.status(400).json({
                message: "Excel file is required."
            });
            return;
        }

        const outputFile = await batchService.processExcel(
            req.file.path
        );

        res.json({
            success: true,
            outputFile
        });

    } catch (error) {

        res.status(500).json({
            message:
                error instanceof Error
                    ? error.message
                    : "Unknown Error"
        });

    }

};