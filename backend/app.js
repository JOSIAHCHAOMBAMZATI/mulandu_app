const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("node:path");
const authRoutes = require("./routes/auth");
const caseRoutes = require("./routes/cases");

const app = express();
app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map(value => value.trim()).filter(Boolean)
  : false;
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => res.status(200).json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/cases", caseRoutes);

// Serve the browser application from the same origin as the API.
app.use(express.static(path.join(__dirname, "..", "frontend"), { extensions: ["html"] }));

app.use((req, res) => res.status(404).json({ error: "Route not found." }));
app.use((error, _req, res, _next) => {
  console.error(error);
  return res.status(500).json({ error: "An unexpected server error occurred." });
});

module.exports = app;
