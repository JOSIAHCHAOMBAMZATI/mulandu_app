require("dotenv").config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
}

const app = require("./app");
const pool = require("./db/pool");
const initializeDatabase = require("./db/init");
const port = Number(process.env.PORT) || 5000;

let server;
async function start() {
  await initializeDatabase();
  await pool.query("SELECT 1");
  server = app.listen(port, "0.0.0.0", () => {
    console.log(`Mulandu API and web app listening on port ${port}`);
  });
}

async function shutdown() {
  if (server) {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  } else {
    await pool.end();
    process.exit(0);
  }
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
start().catch(async error => {
  console.error("Mulandu startup failed:", error.message);
  await pool.end();
  process.exit(1);
});
