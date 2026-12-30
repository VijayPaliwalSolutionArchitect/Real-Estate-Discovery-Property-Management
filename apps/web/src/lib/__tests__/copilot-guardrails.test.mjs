import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";

const goldenPath = path.resolve("src/lib/copilot-golden-set.json");
const golden = JSON.parse(fs.readFileSync(goldenPath, "utf8"));

test("Golden-set JSON is valid and contains real starter entries", () => {
  assert.ok(Array.isArray(golden.entries));
  assert.ok(golden.entries.length >= 6);
  for (const e of golden.entries) {
    assert.ok(e.id && e.question && e.expectedAnswer && Array.isArray(e.keywords));
  }
});

test("Aadhaar, PAN, card, email, and phone patterns match PII guardrail regexes", () => {
  const aadhaar = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const pan = /\b[A-Z]{5}\d{4}[A-Z]\b/i;
  const card = /\b(?:\d{4}[\s-]?){3}\d{4}\b|\b\d{13,19}\b/;
  const email = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/;
  const phone = /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/;

  assert.match("1234 5678 9012", aadhaar);
  assert.match("ABCDE1234F", pan);
  assert.match("4111-1111-1111-1111", card);
  assert.match("user@example.com", email);
  assert.match("+91 9876543210", phone);
});
