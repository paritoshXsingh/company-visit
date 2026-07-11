import express from "express";
import scraperRoutes from "./routes/scraper.routes";

const app = express();

app.use(express.json());

app.use("/api", scraperRoutes);

export default app;