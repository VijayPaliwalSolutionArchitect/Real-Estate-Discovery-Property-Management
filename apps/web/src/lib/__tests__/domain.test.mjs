import test from "node:test";
import assert from "node:assert/strict";

// Lightweight Node native test verifying Fair-Housing & INR formatting logic
test("Fair-housing pattern blocks discriminatory copy", () => {
  const prohibited = /\b(no\s+bachelors|bachelors\s+(not\s+allowed|prohibited)|only\s+married\s+couples)\b/i;
  assert.equal(prohibited.test("2 BHK flat, bachelors not allowed"), true);
  assert.equal(prohibited.test("2 BHK flat near Indiranagar Metro"), false);
});

test("INR formatting produces Cr and L suffixes deterministically", () => {
  const formatINR = (amount) => {
    if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
    if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(2)} L`;
    return `₹${amount.toLocaleString("en-IN")}`;
  };
  assert.equal(formatINR(21_500_000), "₹2.15 Cr");
  assert.equal(formatINR(44_000), "₹44,000");
});
