import assert from "node:assert/strict";
import { test } from "node:test";
import { environmentOf, productionProblems } from "../src/config/environment.ts";

const safe = { DB_NAME: "tlmeeting_prod", DB_USER: "tlmeeting", DB_PASSWORD: "a-long-password", APP_URL: "https://tl.example.gov.in", DEMO_MODE: "false", SAMPLE_DATE: "false" };

test("safe production settings are accepted", () => assert.deepEqual(productionProblems(safe), []));

test("each unsafe setting is refused in production", () => {
  for (const bad of [{ DEMO_MODE: "true" }, { SAMPLE_DATE: "true" }, { ALLOW_DEMO_RESET: "true" }, { AI_TEST_URL: "http://x" }, { APP_URL: "http://tl.example.gov.in" }, { DB_USER: "root" }, { DB_PASSWORD: "short" }, { DB_NAME: "tlmeeting_uat" }, { DB_NAME: "test" }])
    assert.equal(productionProblems({ ...safe, ...bad }).length, 1, JSON.stringify(bad));
});

test("a name that only contains another environment's letters is fine", () => assert.deepEqual(productionProblems({ ...safe, DB_NAME: "tlmeeting_latest" }), []));

test("an https address without APP_ENV counts as production", () => {
  assert.equal(environmentOf(undefined, "https://tl.example.gov.in"), "production");
  assert.equal(environmentOf(undefined, "http://localhost:3000"), "development");
  assert.equal(environmentOf("uat", "https://uat.example.gov.in"), "uat");
});
