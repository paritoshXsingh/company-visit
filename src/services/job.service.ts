import { JobRecord, JobStatus } from "../types/job";

class JobService {

    private jobs = new Map<string, JobRecord>();

    public create(id: string, totalCompanies: number): JobRecord {

        const job: JobRecord = {
            id,
            status: "PENDING",
            totalCompanies,
            completed: 0,
            successCount: 0,
            partialCount: 0,
            failedCount: 0,
            outputPath: null,
            error: null,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        this.jobs.set(id, job);

        return job;

    }

    public get(id: string): JobRecord | undefined {
        return this.jobs.get(id);
    }

    public update(id: string, patch: Partial<JobRecord>): void {

        const job = this.jobs.get(id);

        if (!job) {
            return;
        }

        this.jobs.set(id, {
            ...job,
            ...patch,
            updatedAt: Date.now(),
        });

    }

    public setStatus(id: string, status: JobStatus): void {
        this.update(id, { status });
    }

}

export default new JobService();