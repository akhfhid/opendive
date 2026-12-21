const test = require("node:test");
const assert = require("node:assert/strict");
const { describe, maxText } = require("../app/action-effects");

test("Clicks, drags and scrolls are drawn at their own target", () => {
  assert.deepEqual(describe({ action: "click", x: 100, y: 200 }), {
    kind: "click",
    variant: "click",
    x: 100,
    y: 200,
  });
  assert.equal(
    describe({ action: "double_click", x: 1, y: 2 }).variant,
    "double",
  );
  assert.equal(
    describe({ action: "right_click", x: 1, y: 2 }).variant,
    "right",
  );
  assert.equal(describe({ action: "click" }), null);
  assert.deepEqual(describe({ action: "drag", x: 1, y: 2, toX: 30, toY: 40 }), {
    kind: "drag",
    x: 1,
    y: 2,
    toX: 30,
    toY: 40,
  });
  assert.equal(
    describe({ action: "scroll", x: 5, y: 5, dy: -200 }).down,
    false,
  );
});

test("Typed text is hidden unless the user opts in", () => {
  const hidden = describe({ action: "type", text: "rahasia123" });
  assert.equal(hidden.text, "Typing 10 characters");
  assert.doesNotMatch(hidden.text, /rahasia/);
  const shown = describe(
    { action: "type", text: "x".repeat(maxText + 5) },
    { showText: true },
  );
  assert.equal(shown.text, "x".repeat(maxText) + "…");
  assert.equal(describe({ action: "press", text: "ctrl+s" }).text, "ctrl+s");
});

test("Non-input steps draw nothing", () => {
  for (const action of ["label", "box", "open", "visit", "wait", "get_time"])
    assert.equal(describe({ action, x: 1, y: 1, text: "a" }), null);
});
