const test = require("node:test");
const assert = require("node:assert/strict");
const { primarySource, createShare } = require("../app/share");
test("capture cannot substitute a different display, even for one returned source", () => {
  const source = { display_id: "12" };
  const displays = [{ id: 12 }, { id: 15 }];
  assert.equal(primarySource([source], displays, 12), source);
  assert.equal(primarySource([source], displays, 15), null);
  assert.equal(primarySource([source, source], displays, 12), null);
  assert.equal(primarySource([{}], displays, 12), null);
  assert.deepEqual(primarySource([{}], [{ id: 12 }], 12), {});
  assert.equal(primarySource([source], [{ id: 12 }, { id: 12 }], 12), null);
});
test("Stop cancels pending capture only for that session and answers each request once", async () => {
  const pending = Promise.withResolvers();
  const share = createShare(() => pending.promise);
  const responses = [];
  const old = share.answer((x) => responses.push(x));
  share.end();
  const next = share.answer((x) => responses.push(x));
  pending.resolve("display");
  await Promise.all([old, next]);
  assert.deepEqual(responses, [{}, { video: "display" }]);
  await createShare(() => {
    throw Error("unavailable");
  }).answer((x) => {
    responses.push(x);
    throw Error("gone");
  });
  assert.equal(responses.length, 3);
  assert.deepEqual(responses[2], {});
});
