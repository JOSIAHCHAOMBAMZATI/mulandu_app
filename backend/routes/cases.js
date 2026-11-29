const express = require("express");
const pool = require("../db/pool");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT case_id, title, case_type, court, filing_date, status, description, created_at, updated_at FROM cases WHERE user_id = $1 ORDER BY filing_date DESC, created_at DESC",
      [req.user.sub]
    );
    return res.json({ cases: result.rows });
  } catch (error) { return next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, case_type, court, filing_date, description } = req.body || {};
    if (!title || !case_type || !court) {
      return res.status(400).json({ error: "Title, case type and court are required." });
    }
    const result = await pool.query(
      `INSERT INTO cases (user_id, title, case_type, court, filing_date, description)
       VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE), $6)
       RETURNING case_id, title, case_type, court, filing_date, status, description, created_at, updated_at`,
      [req.user.sub, String(title).trim(), String(case_type).trim(), String(court).trim(), filing_date || null, description || null]
    );
    return res.status(201).json({ case: result.rows[0] });
  } catch (error) { return next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT case_id, title, case_type, court, filing_date, status, description, created_at, updated_at FROM cases WHERE case_id = $1 AND user_id = $2",
      [req.params.id, req.user.sub]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Case not found." });
    return res.json({ case: result.rows[0] });
  } catch (error) { return next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const allowed = ["title", "case_type", "court", "filing_date", "status", "description"];
    const entries = Object.entries(req.body || {}).filter(([key]) => allowed.includes(key));
    if (!entries.length) return res.status(400).json({ error: "Provide at least one supported field to update." });

    const values = entries.map(([, value]) => value);
    const assignments = entries.map(([key], index) => `${key} = $${index + 1}`);
    values.push(req.params.id, req.user.sub);
    const result = await pool.query(
      `UPDATE cases SET ${assignments.join(", ")}, updated_at = NOW()
       WHERE case_id = $${values.length - 1} AND user_id = $${values.length}
       RETURNING case_id, title, case_type, court, filing_date, status, description, created_at, updated_at`,
      values
    );
    if (!result.rowCount) return res.status(404).json({ error: "Case not found." });
    return res.json({ case: result.rows[0] });
  } catch (error) { return next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "DELETE FROM cases WHERE case_id = $1 AND user_id = $2 RETURNING case_id",
      [req.params.id, req.user.sub]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Case not found." });
    return res.status(204).end();
  } catch (error) { return next(error); }
});

module.exports = router;
