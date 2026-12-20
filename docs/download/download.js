// Suggest a package locally. A generic Mac user agent can be Intel or Apple silicon.
async function desktopTarget(nav) {
  const hints = nav.userAgentData;
  const ua = nav.userAgent || "";
  const platform = hints?.platform || nav.platform || "";
  if (
    hints?.mobile ||
    /Android|iPhone|iPad|iPod|CrOS|Windows Phone/i.test(ua) ||
    (/Mac/.test(platform) && nav.maxTouchPoints > 1)
  )
    return null;
  if (/Chrome OS|Android|iOS/i.test(platform)) return null;
  let os;
  if (/^Win/i.test(platform)) os = "win";
  else if (/^Mac/i.test(platform)) os = "mac";
  else if (/^Linux/i.test(platform)) os = "linux";
  else if (/Windows NT/i.test(ua)) os = "win";
  else if (/Macintosh/i.test(ua)) os = "mac";
  else if (/Linux/i.test(ua)) os = "linux";
  if (!os) return null;
  let arch;
  try {
    const cpu = await hints?.getHighEntropyValues?.([
      "architecture",
      "bitness",
      "wow64",
    ]);
    if (cpu?.bitness === "32" && !cpu.wow64) return { os };
    if (cpu?.architecture === "arm" && cpu.bitness === "64") arch = "arm64";
    if (cpu?.architecture === "x86" && (cpu.bitness === "64" || cpu.wow64))
      arch = "x64";
  } catch {
    // Browsers may withhold architecture information.
  }
  if (!arch && /arm64|aarch64/i.test(platform + " " + ua)) arch = "arm64";
  if (
    !arch &&
    os !== "mac" &&
    /Win64|WOW64|x86_64|amd64|\bx64\b/i.test(platform + " " + ua)
  )
    arch = "x64";
  return { os, arch };
}

// Keep direct links usable without JS or when GitHub is rate limiting.
// Only switch the whole page together. Never use a URL from the API.
function releaseUpdate(release, current) {
  const pattern = /^v(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})\.(0|[1-9]\d{0,7})$/;
  const tag = release?.tag_name;
  if (
    release?.draft !== false ||
    release.prerelease !== false ||
    !Array.isArray(release.assets) ||
    typeof tag !== "string" ||
    !pattern.test(tag) ||
    !pattern.test(current)
  )
    return;
  const from = current.slice(1).split(".").map(Number);
  const to = tag.slice(1).split(".").map(Number);
  const diff = to.findIndex((v, i) => v !== from[i]);
  if (diff === -1 || to[diff] < from[diff]) return;

  const sizes = new Map();
  for (const asset of release.assets) {
    if (
      asset?.state !== "uploaded" ||
      !Number.isSafeInteger(asset.size) ||
      asset.size <= 0 ||
      !/^sha256:[a-f0-9]{64}$/.test(asset.digest) ||
      sizes.has(asset.name)
    )
      return;
    sizes.set(asset.name, (asset.size / 1e6).toFixed(1) + " MB");
  }
  for (const name of [
    "SHA256SUMS",
    "latest-linux.yml",
    "latest-linux-arm64.yml",
  ])
    if (!sizes.has(name)) return;
  for (const arch of ["x64", "arm64"]) {
    for (const suffix of [
      "win-ARCH-Setup.exe",
      "win-ARCH.zip",
      "mac-ARCH.dmg",
      "mac-ARCH.zip",
      "linux-ARCH.AppImage",
      "linux-ARCH.tar.gz",
    ]) {
      if (
        !sizes.has(
          "OpenDive-" + tag.slice(1) + "-" + suffix.replace("ARCH", arch),
        )
      )
        return;
    }
  }
  return { tag, sizes };
}

async function refreshDownloads() {
  const response = await fetch(
    "https://api.github.com/repos/elreco/opendive/releases/latest",
    {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) return;
  const badge = document.querySelector("a.eyebrow");
  const current = badge.href.split("/").pop();
  const update = releaseUpdate(await response.json(), current);
  if (!update) return;
  const { tag, sizes } = update;
  const replace = (text) =>
    text
      .replaceAll("/" + current, "/" + tag)
      .replaceAll(
        "OpenDive-" + current.slice(1) + "-",
        "OpenDive-" + tag.slice(1) + "-",
      );
  const links = document.querySelectorAll(
    'a[href^="https://github.com/elreco/opendive/"]',
  );
  for (const link of links) {
    if (link.id === "primary") continue;
    link.href = replace(link.href);
    if (!link.dataset.file) continue;
    const size = sizes.get(link.href.split("/").pop());
    link.setAttribute(
      "aria-label",
      link.getAttribute("aria-label").replace(link.dataset.size, size),
    );
    link.dataset.size = size;
    link.querySelector("small").textContent = size;
  }
  badge.textContent = badge.textContent.replace(current, tag);
  const schema = document.querySelector('script[type="application/ld+json"]');
  if (schema) schema.textContent = replace(schema.textContent);
  return true;
}

function suggest(target) {
  if (!target) return;
  const name = { win: "Windows", mac: "macOS", linux: "Linux" }[target.os];
  const primary = document.getElementById("primary");
  const label = document.getElementById("action");
  const detail = document.getElementById("detail");
  const build = document.getElementById(target.os + "-" + target.arch);
  document.getElementById("other").hidden = false;
  if (!build) {
    primary.href = "#" + target.os;
    label.textContent = "Choose a " + name + " version";
    detail.textContent =
      target.os === "mac"
        ? "Check Apple menu → About This Mac for your chip."
        : "Check your processor in system settings.";
    return;
  }
  const link = build.querySelector("a");
  primary.href = link.href;
  label.textContent = "Download for " + name;
  detail.textContent = [
    build.querySelector(".chip").textContent,
    link.dataset.file,
    link.dataset.size,
  ].join(" · ");
  if (target.os !== "linux")
    detail.textContent +=
      target.os === "mac" ? " · Not notarized by Apple" : " · Unsigned";
  build.classList.add("suggested");
}
if (typeof module !== "undefined")
  module.exports = { desktopTarget, releaseUpdate };
else {
  const target = desktopTarget(navigator);
  target.then(suggest);
  refreshDownloads()
    .then((changed) => {
      if (changed) target.then(suggest);
    })
    .catch(() => {
      // The full static release remains available offline or if the API is blocked.
    });
}
