const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const {
  desktopTarget: target,
  releaseUpdate,
} = require("../docs/download/download.js");

test("recommend only desktop downloads and prefer browser CPU hints", async () => {
  for (const [platform, userAgent, os, arch] of [
    ["Win32", "Windows NT 10.0; Win64; x64", "win", "x64"],
    ["Win32", "Windows NT 10.0; ARM64", "win", "arm64"],
    ["Linux x86_64", "Linux", "linux", "x64"],
    ["Linux aarch64", "Linux", "linux", "arm64"],
    ["MacIntel", "Macintosh; Intel Mac OS X", "mac", undefined],
    ["Win32", "Windows NT 10.0", "win", undefined],
  ])
    assert.deepEqual(await target({ platform, userAgent }), { os, arch });
  for (const nav of [
    { platform: "Linux aarch64", userAgent: "Android" },
    { platform: "MacIntel", maxTouchPoints: 5 },
    { platform: "Linux x86_64", userAgent: "CrOS" },
    { platform: "iPhone" },
    {},
  ])
    assert.equal(await target(nav), null);
  for (const [platform, architecture, expected] of [
    ["macOS", "arm", "arm64"],
    ["macOS", "x86", "x64"],
    ["Windows", "arm", "arm64"],
  ]) {
    const value = await target({
      userAgent: "x64",
      userAgentData: {
        platform,
        getHighEntropyValues: async () => ({ architecture, bitness: "64" }),
      },
    });
    assert.equal(value.arch, expected);
  }
  assert.deepEqual(
    await target({
      platform: "MacIntel",
      userAgentData: {
        getHighEntropyValues: async () => {
          throw Error("Unavailable");
        },
      },
    }),
    { os: "mac", arch: undefined },
  );
});

test("every desktop build links directly to the same public GitHub release", () => {
  const html = readFileSync(
    path.join(__dirname, "../docs/download/index.html"),
    "utf8",
  );
  const base = "https://github.com/elreco/opendive/releases/download/";
  const version = html.match(/releases\/tag\/v(\d+\.\d+\.\d+)/)[1];
  const prefix = base + "v" + version + "/";
  assert.ok(html.includes('href="' + prefix + 'SHA256SUMS"'));
  for (const arch of ["x64", "arm64"]) {
    for (const [os, files] of Object.entries({
      mac: [".dmg", ".zip"],
      win: ["-Setup.exe", ".zip"],
      linux: [".AppImage", ".tar.gz"],
    })) {
      const id = os + "-" + arch;
      assert.ok(html.includes('id="' + id + '"'));
      for (const file of files)
        assert.ok(
          html.includes(
            'href="' + prefix + "OpenDive-" + version + "-" + id + file + '"',
          ),
          id + file,
        );
    }
  }
  assert.doesNotMatch(html, /data-size="(?:NaN|0\.0) MB"/);
  assert.equal((html.match(/data-size="\d+\.\d MB"/g) || []).length, 12);
});

test("refresh downloads only for complete, newer stable releases", () => {
  const page = readFileSync(
    path.join(__dirname, "../docs/download/index.html"),
    "utf8",
  );
  const tag = "v1.12.0";
  const names = [
    ...page.matchAll(/href="[^"]+\/(OpenDive-[^"]+|SHA256SUMS)"/g),
  ].map(([, name]) =>
    name.replace(/OpenDive-\d+\.\d+\.\d+-/, "OpenDive-1.12.0-"),
  );
  assert.equal(names.length, 13);
  names.push("latest-linux-arm64.yml", "latest-linux.yml");
  const assets = names.map((name) => ({
    name,
    size: 125399999,
    state: "uploaded",
    digest: "sha256:" + "a".repeat(64),
    browser_download_url: "https://example.org/untrusted",
  }));
  const release = { tag_name: tag, draft: false, prerelease: false, assets };
  const check = (changes) =>
    releaseUpdate({ ...release, ...changes }, "v1.9.9");
  const update = check({});
  assert.equal(update.tag, tag);
  assert.equal(
    update.sizes.get("OpenDive-1.12.0-win-x64-Setup.exe"),
    "125.4 MB",
  );
  for (const changes of [
    { draft: true },
    { prerelease: true },
    { tag_name: "v1.12.0-beta" },
    { tag_name: "v1.12.0/../path" },
    { assets: [...assets, assets[0]] },
    { assets: assets.slice(1) },
    { assets: assets.slice(0, -1) },
    ...[{ size: 0 }, { state: "new" }, { digest: null }].map((fields) => ({
      assets: [{ ...assets[0], ...fields }, ...assets.slice(1)],
    })),
  ])
    assert.equal(check(changes), undefined);
  for (const current of [tag, "v2.0.0", "v1.12.1", "v1.13.0"])
    assert.equal(releaseUpdate(release, current), undefined);
});
