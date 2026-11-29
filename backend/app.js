const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const authRoutes = require("./routes/auth");
const caseRoutes = require("./routes/cases");

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map(value => value.trim()) : false
}));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => res.json({ app: "Mulandu Court Management System", status: "running" }));
app.get("/api/health", (_req, res) => res.status(200).json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/cases", caseRoutes);

app.use((req, res) => res.status(404).json({ error: "Route not found." }));
app.use((error, _req, res, _next) => {
  console.error(error);
  return res.status(500).json({ error: "An unexpected server error occurred." });
});

module.exports = app;
