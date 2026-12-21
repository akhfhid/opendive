const test = require("node:test");
const assert = require("node:assert/strict");
const { ScreenStream } = require("../app/gemini");

const stream = () =>
  new ScreenStream(
    async () => null,
    () => {},
    () => {},
  );

test("An action keeps frames at the full one-second pace", () => {
  const screen = stream();
  screen.interval = 3000;
  assert.equal(screen.pace(), 3000);
  screen.invalidate();
  assert.equal(screen.pace(), 1000);
  assert.equal(screen.pace(3000), 1000);
  screen.activeUntil = performance.now() - 1;
  assert.equal(screen.pace(3000), 3000);
});

test("A quiet room slows background frames until speech resumes", () => {
  const screen = stream();
  screen.quiet = true;
  assert.equal(screen.pace(1000), 10000);
  screen.invalidate();
  assert.equal(screen.pace(1000), 1000);
  screen.activeUntil = 0;
  screen.quiet = false;
  assert.equal(screen.pace(1000), 1000);
});
