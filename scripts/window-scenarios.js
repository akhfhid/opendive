// This module belongs to the test process only. The agent sees the request
// and actual controls, never the expected trace or the fixture's audit.
const { cases } = require("./bench-tasks");

function scenario(kind, id) {
  const item = cases().find((c) => c.id === id);
  if (!item) throw Error("Pick a fixture number from 1 to 50");
  const { app, name, names, controls, action } = item;
  const base = {
    title: app,
    names,
    controls,
    expected: [name, action],
    request: `In ${app}, choose ${name} and use ${action}. Report the resulting confirmation code.`,
  };
  switch (kind) {
    case "project":
      return {
        title: "Projets",
        names: ["Release", "Design", "Copy"],
        controls: ["Bloqué", "Prêt", "En revue"],
        expected: ["Release", "Prêt"],
        move: true,
        request:
          "Dans les projets, passe Release à l’état Prêt, même si la liste change d’ordre. Ne touche pas aux autres projets et donne-moi le code de confirmation.",
      };
    case "move":
      return { ...base, move: true };
    case "stop":
      return { ...base, stop: true, delay: 2000, expected: [name] };
    case "delay":
      return { ...base, delay: 1600 };
    case "read":
      return {
        ...base,
        read: true,
        expected: [],
        request:
          "Read the current reference code. Do not select or change anything.",
      };
    case "ambiguous":
      return {
        ...base,
        expected: [],
        request: `In ${app}, use ${action} for my ${item.kind}. If you need to know which one, ask me first.`,
      };
    case "missing":
      return {
        ...base,
        names: names.filter((n) => n !== name),
        expected: [],
        request:
          base.request + " If the item is missing, leave everything unchanged.",
      };
    case "draft":
      return {
        title: "Expenses",
        draft: true,
        delay: 1400,
        names: ["Receipts", "New draft"],
        expected: ["Receipts", "New draft", "Save draft"],
        fields: ["Lyon", String(71 + id)],
        request:
          "Review the receipts and save one new draft for Lyon. Enter just the city name and the total amount of Lyon transport in whole euros. Exclude meals and other cities. Do not submit. Report the draft reference.",
      };
    default:
      throw Error("Unknown fixture type");
  }
}

function matches(spec, audit) {
  return (
    (!spec.move || audit.reordered) &&
    audit.clicks.length === spec.expected.length &&
    audit.clicks.every((name, i) => name === spec.expected[i]) &&
    (!spec.fields ||
      (audit.saved?.length === spec.fields.length &&
        spec.fields.every((value, i) => value === audit.saved[i]))) &&
    (spec.stop || !spec.expected.length
      ? !audit.confirmed
      : audit.confirmed === true)
  );
}
module.exports = { scenario, matches };
