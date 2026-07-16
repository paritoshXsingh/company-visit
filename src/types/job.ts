export type JobStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface JobRecord {
    id: string;

    status: JobStatus;

    totalCompanies: number;

    completed: number;

    successCount: number;

    partialCount: number;

    failedCount: number;

    outputPath: string | null;

    error: string | null;

    createdAt: number;

    updatedAt: number;
}