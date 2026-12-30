import test from "node:test";
import assert from "node:assert/strict";
import {
  convert,
  defaultCatalog,
  estimate,
  initialBudget,
  initialQuick,
  money,
  planFor,
  rate,
  readPoints,
  starter,
  tone,
} from "../src/model.ts";

test("only parse standalone quotes, including zero and grouping", () => {
  for (const [input, expected] of [
    [" 690 ", 690],
    ["1,380", 1380],
    ["0", 0],
    ["1.2", 1.2],
    ["", null],
    ["1,2", null],
    ["720P", null],
    ["12 34", null],
    ["生成", null],
  ]) {
    assert.equal(readPoints(input), expected);
  }
});
test("real LibTV totals with example package", () => {
  assert.equal(money(690 * rate(starter)), "¥30.36");
  assert.equal(money(1380 * rate(starter)), "¥60.72");
  assert.equal(tone(5, defaultCatalog), "amber");
  assert.equal(tone(10, defaultCatalog), "red");
});
test("active plans, bonus and fallback after deleting a plan", () => {
  const extra = { ...starter, id: "extra", bonus: 150 };
  const catalog = {
    ...defaultCatalog,
    plans: [starter, extra],
    active: { LibTV: "extra" },
  };
  assert.equal(rate(planFor(catalog, "LibTV")), 0.04);
  assert.equal(planFor({ ...catalog, plans: [starter] }, "LibTV"), starter);
  assert.equal(planFor(catalog, "other"), undefined);
});
test("reverse conversion, batch cost, balance additions", () => {
  const q = {
    ...initialQuick,
    reverse: true,
    amount: 7.92,
    count: 3,
    before: 3000,
    after: 2200,
    added: 400,
  };
  const result = convert(q, starter);
  assert.equal(result.points, 180);
  assert.equal(money(result.total), "¥23.76");
  assert.equal(result.spent, 1200);
  assert.ok(convert({ ...q, after: 3500 }, starter).spent < 0);
});
test("round up partial shots and include fixed expenses once in each tier", () => {
  assert.deepEqual(estimate(initialBudget).costs, [482, 842, 1562]);
  assert.equal(estimate({ ...initialBudget, duration: 181 }).shots, 37);
  assert.equal(
    estimate({ ...initialBudget, duration: 2.1, length: 0.3 }).shots,
    7,
  );
});
test("reverse budget rounds down after reserving costs", () => {
  assert.equal(estimate({ ...initialBudget, limit: 500 }).capacity, 75);
  assert.equal(estimate({ ...initialBudget, limit: 10 }).capacity, null);
  assert.equal(estimate({ ...initialBudget, video: 0 }).capacity, null);
  assert.equal(
    estimate({ ...initialBudget, image: 0, extra: 0, video: 0.1, limit: 0.3 })
      .capacity,
    3,
  );
});
