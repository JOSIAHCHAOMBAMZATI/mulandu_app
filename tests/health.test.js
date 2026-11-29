const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://test:test@127.0.0.1:5432/test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-that-is-long-enough-for-tests";
const app = require("../backend/app");

test("GET /api/health returns a healthy response without requiring a database query", async () => {
  const response = await request(app).get("/api/health");
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: "ok" });
});

test("GET / returns the Mulandu service identity", async () => {
  const response = await request(app).get("/");
  assert.equal(response.status, 200);
  assert.equal(response.body.app, "Mulandu Court Management System");
});
