"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class JobService {
    jobs = new Map();
    create(id, totalCompanies) {
        const job = {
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
    get(id) {
        return this.jobs.get(id);
    }
    update(id, patch) {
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
    setStatus(id, status) {
        this.update(id, { status });
    }
}
exports.default = new JobService();
