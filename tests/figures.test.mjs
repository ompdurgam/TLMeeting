import assert from "node:assert/strict";
import { test } from "node:test";
import { unsupportedFigures } from "../src/lib/figures.ts";

const record = "Finance to release ₹4,20,00,000 by 27-11-2026 for 312 posts";
test("a copied amount is accepted, however it is written", () => {
  assert.deepEqual(unsupportedFigures("₹4,20,00,000 by 27-11-2026", record), []);
  assert.deepEqual(unsupportedFigures("42000000 and ४,२०,००,०००", record), []);
});
test("a changed amount is caught", () => {
  assert.deepEqual(unsupportedFigures("₹4,20,000,000", record), ["420000000"]);
  assert.deepEqual(unsupportedFigures("₹४,२०,०००", record), ["420000"]);
});
test("small numbers are not judged", () => assert.deepEqual(unsupportedFigures("3 districts, 45 days", record), []));
