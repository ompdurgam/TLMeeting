import assert from "node:assert/strict";
import { test } from "node:test";
import { mayOpen, roleForPath } from "../src/config/access.ts";

test("screens that belong to a role", () => {
  assert.equal(roleForPath("/chair/brief"), "chair");
  assert.equal(roleForPath("/meetings/new"), "section");
  assert.equal(roleForPath("/meetings/m41"), null);
  assert.equal(roleForPath("/m"), "dept");
  assert.equal(roleForPath("/meetings"), null, "/m must not match /meetings");
});
test("cross-department screens are closed to department officers", () => {
  for (const p of ["/archive", "/ask", "/reports", "/departments"]) {
    assert.equal(mayOpen(p, "dept"), false);
    assert.equal(mayOpen(p, "chair"), true);
  }
  assert.equal(mayOpen("/actions", "dept"), true);
});
