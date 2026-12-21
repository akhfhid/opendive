// What the overlay shows for an input the agent just sent. Typed text is
// hidden unless the user opts in, because a field can hold private data.
const clicks = { click: "click", double_click: "double", right_click: "right" };
const maxText = 60;
const inside = (n) => Number.isFinite(n) && n >= 0 && n <= 1000;
function describe(s, { showText = false, tr = (t, v) => fill(t, v) } = {}) {
  if (!s || typeof s.action !== "string") return null;
  const point = inside(s.x) && inside(s.y) ? { x: s.x, y: s.y } : null;
  if (clicks[s.action])
    return point
      ? { kind: "click", variant: clicks[s.action], ...point }
      : null;
  if (s.action === "drag" && point && inside(s.toX) && inside(s.toY))
    return { kind: "drag", ...point, toX: s.toX, toY: s.toY };
  if (s.action === "scroll" && point && Number.isInteger(s.dy))
    return { kind: "scroll", ...point, down: s.dy > 0 };
  if (s.action === "press" && typeof s.text === "string" && s.text)
    return { kind: "keys", text: s.text.slice(0, maxText), ...point };
  if (s.action === "type" && typeof s.text === "string") {
    const count = [...s.text].length;
    const text = showText
      ? [...s.text].slice(0, maxText).join("") + (count > maxText ? "…" : "")
      : tr("Typing {count} characters", { count });
    return { kind: "type", text, ...point };
  }
  return null;
}
function fill(text, values = {}) {
  return text.replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ""));
}
module.exports = { describe, maxText };
