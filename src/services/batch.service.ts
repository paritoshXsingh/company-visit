import pLimit from "p-limit";

import browserService from "./browser.service";
import companyService from "./company.service";

import {
    readCompaniesFromExcel,
    writeResultsToExcel,
} from "./excel.service";

import { BATCH_CONFIG } from "../utils/constants";

class BatchService {

    public async processExcel(
        excelPath: string
    ): Promise<string> {

        const start = Date.now();

        const companies =
            readCompaniesFromExcel(excelPath);

        if (!companies.length) {
            throw new Error(
                "No companies found."
            );
        }

        console.log("");

        console.log(
            `Processing ${companies.length} companies...\n`
        );

        await browserService.launch();

        const limit = pLimit(
            BATCH_CONFIG.CONCURRENCY
        );

        let completed = 0;

        try {

            const results = await Promise.all(

                companies.map(company =>

                    limit(async () => {

                        completed++;

                        console.log(
                            `[${completed}/${companies.length}] ${company.companyName}`
                        );

                        return companyService.processCompany(
                            company
                        );

                    })

                )

            );

            const outputPath =
                writeResultsToExcel(results);

            const success =
                results.filter(
                    result =>
                        result.status === "SUCCESS"
                ).length;

            const failed =
                results.length - success;

            const elapsed =
                (
                    (Date.now() - start) /
                    1000
                ).toFixed(2);

            console.log("");

            console.log(
                "====================================="
            );

            console.log(
                "Processing completed"
            );

            console.log(
                "====================================="
            );

            console.log(
                `Total   : ${results.length}`
            );

            console.log(
                `Success : ${success}`
            );

            console.log(
                `Failed  : ${failed}`
            );

            console.log(
                `Time    : ${elapsed}s`
            );

            console.log("");

            console.log(
                `Output  : ${outputPath}`
            );

            console.log(
                "=====================================\n"
            );

            return outputPath;

        } finally {

            await browserService.close();

        }

    }

}

export default new BatchService();