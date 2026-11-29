const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { after } = require("node:test");
const request = require("supertest");

process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://test:test@127.0.0.1:5432/test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-that-is-long-enough-for-tests";

const app = require("../backend/app");
const pool = require("../backend/db/pool");
const initializeDatabase = require("../backend/db/init");

after(async () => { await pool.end(); });

test("PostgreSQL schema and authenticated case lifecycle work end-to-end", async () => {
  await initializeDatabase();
  const email = `release1-${randomUUID()}@example.test`;
  let userId;

  try {
    const registration = await request(app).post("/api/auth/register").send({
      full_name: "Mulandu Release Test",
      email,
      password: "a-strong-test-password",
      role: "admin"
    });
    assert.equal(registration.status, 201);
    assert.equal(registration.body.user.role, "clerk", "public registration must not assign privileged roles");
    assert.ok(registration.body.token);
    userId = registration.body.user.user_id;

    const login = await request(app).post("/api/auth/login").send({
      email,
      password: "a-strong-test-password"
    });
    assert.equal(login.status, 200);
    const token = login.body.token;
    assert.ok(token);

    const emptyList = await request(app).get("/api/cases").set("Authorization", `Bearer ${token}`);
    assert.equal(emptyList.status, 200);
    assert.deepEqual(emptyList.body.cases, []);

    const created = await request(app).post("/api/cases").set("Authorization", `Bearer ${token}`).send({
      title: "Release 1 test case",
      case_type: "Civil",
      court: "Test Court",
      description: "Fictional test data only"
    });
    assert.equal(created.status, 201);
    const caseId = created.body.case.case_id;

    const updated = await request(app).patch(`/api/cases/${caseId}`).set("Authorization", `Bearer ${token}`).send({ status: "pending" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.case.status, "pending");

    const listed = await request(app).get("/api/cases").set("Authorization", `Bearer ${token}`);
    assert.equal(listed.status, 200);
    assert.equal(listed.body.cases.length, 1);

    const deleted = await request(app).delete(`/api/cases/${caseId}`).set("Authorization", `Bearer ${token}`);
    assert.equal(deleted.status, 204);
  } finally {
    if (userId) {
      await pool.query("DELETE FROM cases WHERE user_id = $1", [userId]);
      await pool.query("DELETE FROM users WHERE user_id = $1", [userId]);
    }
  }
});
