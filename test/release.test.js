const test = require("node:test");
const assert = require("node:assert/strict");
const {
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  rmSync,
} = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { version } = require("../package.json");
const { nextVersion, verifyAssets } = require("../scripts/release");
const prepare = require("../scripts/prepare-downloads");

test("version selection follows stable releases and ignores site-only and repeated runs", () => {
  const choose = (files, requested = "1.11.3") =>
    nextVersion("1.11.9", requested, files);
  assert.equal(choose([]), null);
  assert.equal(
    choose([
      "README.md",
      "docs/download/index.html",
      "test/release.test.js",
      "packaging/store/Build.ps1",
      ".github/workflows/ci.yml",
    ]),
    null,
  );
  for (const file of [
    "app/main.js",
    "bin/opendive.cjs",
    "assets/icon.png",
    "packaging/cua/LICENSE.md",
    "package-lock.json",
    "scripts/cua-runtime.json",
  ])
    assert.equal(choose([file]), "1.11.10");
  assert.equal(choose(["package.json"], "1.12.0"), "1.12.0");
  assert.equal(choose(["package.json"], "2.0.0"), "2.0.0");
  assert.equal(nextVersion("1.11.2", "1.11.3", ["app/setup.js"]), "1.11.3");
  assert.throws(() => choose(["app/setup.js"], "1.12.0-beta.1"));
  assert.throws(() => nextVersion("1.1.1/../../bad", "1.1.1", []));
});

test("stage all six native builds and fail closed on missing, altered or unexpected files", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "opendive-release-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const page = join(dir, "index.html");
  copyFileSync(join(__dirname, "../docs/download/index.html"), page);
  const bytes = Buffer.alloc(123456, 1);
  const digest = (algo, data, format = "hex") =>
    createHash(algo).update(data).digest(format);
  for (const arch of ["x64", "arm64"]) {
    for (const [os, exts] of Object.entries({
      mac: [".dmg", ".zip"],
      win: ["-Setup.exe", ".zip"],
      linux: [".AppImage", ".tar.gz"],
    })) {
      const target = os + "-" + arch;
      const folder = join(dir, target);
      mkdirSync(folder);
      const prefix = "OpenDive-" + version + "-" + target;
      for (const ext of exts) writeFileSync(join(folder, prefix + ext), bytes);
      if (os === "linux")
        writeFileSync(
          join(
            folder,
            arch === "x64" ? "latest-linux.yml" : "latest-linux-arm64.yml",
          ),
          [
            "version: " + version,
            "url: " + prefix + ".AppImage",
            "size: " + bytes.length,
            "sha512: " + digest("sha512", bytes, "base64"),
          ].join("\n"),
        );
    }
  }
  writeFileSync(join(dir, "win-x64", "latest.yml"), "must never be published");
  const files = await prepare(dir, page);
  assert.equal(files.size, 15);
  assert.equal(files.has("latest.yml"), false);
  assert.equal(
    readFileSync(join(dir, "SHA256SUMS"), "utf8").trim().split("\n").length,
    14,
  );
  const html = readFileSync(page, "utf8");
  assert.equal(html.split('data-size="0.1 MB"').length - 1, 12);
  assert.ok(html.includes("/releases/download/v" + version + "/SHA256SUMS"));
  const uploaded = [...files].map(([name, { path }]) => {
    const data = readFileSync(path);
    return {
      name,
      state: "uploaded",
      size: data.length,
      digest: "sha256:" + digest("sha256", data),
    };
  });
  assert.deepEqual(verifyAssets(files, uploaded), []);
  assert.deepEqual(verifyAssets(files, uploaded.slice(0, -1)), [
    join(dir, "SHA256SUMS"),
  ]);
  for (const change of [
    { size: 1 },
    { digest: "sha256:bad" },
    { state: "new" },
    { name: "latest-mac.yml" },
  ])
    assert.throws(() => verifyAssets(files, [{ ...uploaded[0], ...change }]));
  assert.throws(() => verifyAssets(files, [...uploaded, uploaded[0]]));
  writeFileSync(join(dir, "linux-x64", "latest-linux.yml"), "invalid");
  await assert.rejects(prepare(dir, page), /latest-linux.yml expected/);
  rmSync(join(dir, "win-x64"), { recursive: true });
  await assert.rejects(prepare(dir, page), /ENOENT/);
});
