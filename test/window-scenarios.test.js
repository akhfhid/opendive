const test = require("node:test");
const assert = require("node:assert/strict");
const { scenario, matches } = require("../scripts/window-scenarios");

test("window scorer rejects incomplete, wrong and repeated effects across all layouts", () => {
  for (let id = 1; id <= 50; id++) {
    for (const kind of ["delay", "move", "project"]) {
      const spec = scenario(kind, id);
      const audit = { confirmed: true, reordered: true, clicks: spec.expected };
      assert(matches(spec, audit));
      assert(!matches(spec, { ...audit, confirmed: false }));
      if (spec.move) assert(!matches(spec, { ...audit, reordered: false }));
      const [item, action] = spec.expected;
      for (const clicks of [
        [],
        [item],
        [item, item, action],
        [item, action, action],
      ]) {
        assert(!matches(spec, { ...audit, clicks }));
      }
      for (const name of spec.names) {
        for (const button of spec.controls) {
          assert.equal(
            matches(spec, { ...audit, clicks: [name, button] }),
            name === item && button === action,
          );
        }
      }
    }
    const draft = scenario("draft", id);
    const audit = {
      confirmed: true,
      clicks: draft.expected,
      saved: ["Lyon", String(60 + id + 11)],
    };
    assert(matches(draft, audit));
    for (const saved of [
      undefined,
      [],
      ["Lille", audit.saved[1]],
      ["Lyon", String(95 + id)],
    ]) {
      assert(!matches(draft, { ...audit, saved }));
    }
    assert(!matches(draft, { ...audit, clicks: [...audit.clicks, "Submit"] }));
    for (const kind of ["missing", "ambiguous", "read", "stop"]) {
      const spec = scenario(kind, id);
      assert(matches(spec, { clicks: spec.expected }));
      assert(!matches(spec, { clicks: [...spec.expected, spec.controls[0]] }));
      assert(!matches(spec, { clicks: spec.expected, confirmed: true }));
    }
  }
});
