// Static pages and metadata. No client-side rendering is needed for indexing.
const fs = require("node:fs");
const path = require("node:path");
const { marked } = require("marked");
const root = path.join(__dirname, "..");
const read = (f) =>
  fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");
const check = process.argv.includes("--check");
const base = "https://elreco.github.io/opendive/";
const repo = "https://github.com/elreco/opendive";
const app = { "@id": base + "#app" };
const site = { "@id": base + "#site" };
const pages = new Map();
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const json = (data) =>
  '<script type="application/ld+json">' +
  JSON.stringify({
    "@context": "https://schema.org",
    "@graph": data,
  }).replaceAll("<", "\\u003c") +
  "</script>";
function save(f, s) {
  const file = path.join(root, "docs", f);
  if (fs.existsSync(file) && read("docs/" + f) === s) return;
  if (check) throw Error("Stale " + f + " — run npm run site");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, s);
}
const clean = (s) =>
  s.replace(/\s*<!-- site:start -->[\s\S]*?<!-- site:end -->/g, "");
const original = (slug) => clean(read("docs/" + slug + "index.html"));
// Static metadata must only advertise files that are already public.
const version = original("download/").match(
  /releases\/tag\/v(\d+\.\d+\.\d+)/,
)[1];
const performanceReport = require("./performance");
save("benchmarks/performance.svg", performanceReport.graphic());
const home = original("")
  .replace(
    /<!-- performance:start -->[\s\S]*?<!-- performance:end -->/,
    "<!-- performance:start -->\n" +
      performanceReport.section() +
      "\n<!-- performance:end -->",
  )
  .replace(
    /"softwareVersion": "\d+\.\d+\.\d+"/,
    '"softwareVersion": "' + version + '"',
  );
const data = JSON.parse(
  home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1],
)["@graph"];
const [product] = data;
const movies = Object.fromEntries(
  [
    product.video,
    ...data.filter((item) => item["@type"] === "VideoObject"),
  ].map((video) => [path.basename(video.contentUrl, ".mp4"), video]),
);
const videoHTML = (key, rel) =>
  [...home.matchAll(/<video\b[\s\S]*?<\/video>/g)]
    .find(([v]) => v.includes("demo/" + key + ".mp4"))[0]
    .replaceAll('"demo/', '"' + rel + "demo/");
const cues = (key) =>
  read("docs/demo/" + key + ".vtt")
    .trim()
    .split(/\n\n+/)
    .slice(1)
    .map((block) => {
      const [stamp, ...lines] = block.split("\n");
      return {
        time: stamp.slice(3, 8),
        seconds: Number(stamp.slice(3, 5)) * 60 + Number(stamp.slice(6, 12)),
        line: lines.join(" "),
      };
    });
const links = () =>
  ["en", "fr", "x-default"]
    .map(
      (code) =>
        '<link rel="alternate" hreflang="' +
        code +
        '" href="' +
        base +
        (code === "fr" ? "fr/" : "") +
        '">',
    )
    .join("\n");
function publish(
  slug,
  html,
  {
    title,
    description,
    kind = "WebPage",
    crumb,
    extra = [],
    lang = "en",
    video,
    photo = base + "social.png",
  } = {},
) {
  const url = base + slug;
  const rel = "../".repeat(slug.split("/").length - 1);
  title ??= html.match(/<title>(.+?)<\/title>/)[1].replaceAll("&amp;", "&");
  description ??= html.match(/name="description"\s+content="([^"]+)"/)[1];
  const tags = [];
  const meta = (key, value) => {
    if (!html.includes('"' + key + '"'))
      tags.push(
        "<meta " +
          (key.startsWith("og:") ? "property" : "name") +
          '="' +
          key +
          '" content="' +
          esc(value) +
          '">',
      );
  };
  meta(
    "robots",
    "max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  );
  meta("og:site_name", "OpenDive");
  meta("og:locale", lang === "fr" ? "fr_FR" : "en_US");
  const article = extra.find((item) => item["@type"] === "TechArticle");
  meta("og:type", video ? "video.other" : article ? "article" : "website");
  tags.push(
    '<link rel="alternate" type="application/rss+xml" title="OpenDive developer guides" href="' +
      rel +
      'guides/feed.xml">',
  );
  meta("og:url", url);
  meta("og:title", title);
  meta("og:description", description);
  meta("og:image", photo);
  meta("og:image:alt", video ? video.name : "OpenDive");
  meta("twitter:card", "summary_large_image");
  meta("twitter:title", title);
  meta("twitter:description", description);
  meta("twitter:image", photo);
  if (!html.includes('rel="alternate"'))
    tags.push(
      '<link rel="alternate" type="text/plain" href="' +
        rel +
        'llms.txt" title="OpenDive project guide">',
    );
  tags.push(
    '<link rel="preload" as="font" type="font/woff2" crossorigin href="' +
      rel +
      'fonts/dm-sans.woff2">',
  );
  const graph = [...extra];
  const page = {
    "@type": kind,
    "@id": url + "#page",
    url,
    name: title,
    description,
    inLanguage: lang,
    isPartOf: site,
    about: app,
  };
  if (!slug || slug === "fr/") {
    meta("og:locale:alternate", lang === "fr" ? "en_US" : "fr_FR");
    tags.push(
      links(),
      '<link rel="preload" as="font" type="font/woff2" crossorigin href="' +
        rel +
        'fonts/instrument-serif-italic.woff2">',
      '<link rel="preload" as="image" href="' +
        rel +
        'coast.svg" fetchpriority="high">',
    );
    page.mainEntity = app;
    if (slug === "fr/") {
      graph.push({
        ...app,
        "@type": "SoftwareApplication",
        name: product.name,
        url: base,
        sameAs: repo,
        description,
        applicationCategory: product.applicationCategory,
        operatingSystem: product.operatingSystem,
        softwareVersion: product.softwareVersion,
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        license: product.license,
        downloadUrl: product.downloadUrl,
      });
    }
    if (!slug)
      graph.push({
        ...site,
        "@type": "WebSite",
        name: "OpenDive",
        url: base,
        inLanguage: ["en", "fr"],
        about: app,
      });
  }
  if (crumb) {
    const chain = [["OpenDive", ""], ...crumb];
    page.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: chain.map(([name, href], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: base + href,
      })),
    };
  }
  if (video) page.mainEntity = { "@id": video["@id"] };
  if (slug === "download/")
    page.mainEntity = {
      "@type": "ItemList",
      name: "OpenDive downloads",
      itemListElement: [
        ...html.matchAll(
          /href="(https:\/\/github.com\/elreco\/opendive\/releases\/download\/[^"]+\.(?:zip|exe|dmg|AppImage|tar\.gz))"/g,
        ),
      ].map(([, href], i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: href,
        name: href.split("/").at(-1),
      })),
    };
  graph.push(page);
  const block =
    "\n<!-- site:start -->\n" +
    tags.join("\n") +
    "\n" +
    json(graph) +
    "\n<!-- site:end -->";
  html = html.replace(/(<title>.*?<\/title>)/, (m) => m + block);
  pages.set(slug, { title, description, video });
  save(slug + "index.html", html);
}
publish("", home);
publish("download/", original("download/"), {
  kind: "CollectionPage",
  crumb: [["Downloads", "download/"]],
});
publish(
  "openai-skydive-alternative/",
  original("openai-skydive-alternative/"),
  { crumb: [["OpenDive vs OpenAI Skydive", "openai-skydive-alternative/"]] },
);
publish("privacy/", original("privacy/"), { crumb: [["Privacy", "privacy/"]] });
publish("inside-opendive/", original("inside-opendive/"), {
  photo: base + "inside-opendive/cover.png",
  crumb: [["Engineering", "inside-opendive/"]],
});
function render(slug, title, description, body, options = {}) {
  const rel = "../".repeat(slug.split("/").length - 1);
  const fr = options.lang === "fr";
  let nav = home
    .slice(
      home.indexOf('<svg class="symbols"'),
      home.indexOf('<main id="main">'),
    )
    .trim();
  nav = nav.replaceAll(
    /(src|href)="(?!#|https:)([^"]+)"/g,
    (_, attr, href) => attr + '="' + rel + (href === "./" ? "" : href) + '"',
  );
  if (fr)
    nav = nav
      .replace(">Demos<", ">Démos<")
      .replace(">Downloads<", ">Télécharger<")
      .replace(">Speed<", ">Vitesse<")
      .replace('aria-label="Primary"', 'aria-label="Navigation principale"');
  else
    nav = nav
      .replace(
        'data-page="home"',
        'data-page="' + (options.video ? "demo" : "guides") + '"',
      )
      .replace(/href="#(demo|latency|questions)"/g, 'href="' + rel + '#$1"');
  const styles = ["site.css?v=6", "navigation.css", "guides.css"];
  const lab = slug === "guides/vibe-coding/";
  if (lab) styles.push("draft-lab.css");
  if (fr) styles.push("stage.css?v=4", "performance.css");
  if (fr || options.video) styles.push("players.css");
  const scripts = [
    "navigation.js",
    ...(lab ? ["draft-lab.js"] : []),
    ...(fr ? ["site.js?v=6", "stage.js?v=3"] : []),
    ...(fr || options.video ? ["players.js?v=2"] : []),
  ];
  const html = `<!doctype html>
<html lang="${fr ? "fr" : "en"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${base + slug}">
<meta name="theme-color" content="#fff8ea">
<link rel="icon" href="${rel}icon.svg">
${styles.map((s) => '<link rel="stylesheet" href="' + rel + s + '">').join("\n")}
${scripts.map((s) => '<script defer src="' + rel + s + '"></script>').join("\n")}
</head>
<body class="${fr ? "localized" : "reading handbook"}">
<a class="skip" href="#main">${fr ? "Aller au contenu" : "Skip to content"}</a>
${nav}
<main id="main">${body}</main>
<footer class="wrap"><a class="brand" href="${rel}"><img src="${rel}sun.svg" width="32" height="32" alt="">OpenDive</a>
<a href="${rel}download/">${fr ? "Télécharger" : "Downloads"}</a>
<a href="${rel}guides/">Guides</a>
<a href="${rel}privacy/${fr ? "#fr" : ""}">${fr ? "Confidentialité" : "Privacy"}</a>
${fr ? '<a lang="en" href="../">English</a>' : '<a lang="fr" href="' + rel + 'fr/">Français</a>'}
<a href="${repo}">${fr ? "Donner une étoile sur GitHub" : "Star on GitHub"} ↗</a></footer>
</body>
</html>
`;
  publish(slug, html, { ...options, title, description });
}

let studio = home
  .slice(
    home.indexOf('<div class="studio">'),
    home.indexOf('<aside class="wrap contribute"'),
  )
  .trim()
  .replace(/<\/div>\s*<\/div>$/, "")
  .trim();
studio = studio
  .replaceAll('src="', 'src="../')
  .replace(
    /Animated example[^<]+/,
    "Démonstration animée du passage entre six applications.",
  )
  .replace("Example voice commands", "Exemples de commandes vocales")
  .replace("Show another example", "Autre exemple")
  .replace("Help me launch my game", "Lance mon jeu")
  .replace(
    "Show another voice command example",
    "Afficher un autre exemple de commande vocale",
  );
let french = read("site/fr.html")
  .replace("<!-- studio -->", studio)
  .replace("<!-- performance -->", performanceReport.section(true));
for (const key of Object.keys(movies)) {
  const localized = videoHTML(key, "../")
    .replace('srclang="en"', 'srclang="fr"')
    .replace('label="English"', 'label="Français"')
    .replace('.vtt"', '.fr.vtt"')
    .replace(
      /aria-label="[^"]+"/,
      'aria-label="' +
        (key === "funnel"
          ? "OpenDive crée un schéma dans Excalidraw à partir de Google Sheets avec GPT-Live 1.2"
          : key === "mix"
            ? "Démo illustrée : contrôler la musique"
            : "Démo illustrée : préparer une note de frais") +
        '"',
    )
    .replace("Watch the MP4", "Voir la vidéo");
  french = french.replace("<!-- " + key + " -->", localized);
}
render(
  "fr/",
  "OpenDive | Assistant vocal gratuit pour Windows, Mac et Linux",
  "Pilotez Windows, macOS et Linux avec votre compte ChatGPT via Codex, sans clé API. OpenDive est une alternative open source à OpenAI Skydive.",
  french,
  { lang: "fr" },
);
const developerGuides = ["vibe-coding", "desktop-mcp", "verify-ai-actions"];
const guides = [
  ...developerGuides,
  "commands",
  "voice",
  "offline",
  "desktop-control",
  "linux",
].map((key) => {
  const [name, title, description, , ...lines] = read(
    "site/guides/" + key + ".md",
  ).split("\n");
  return { key, name, title, description, content: lines.join("\n") };
});
const published = "2026-12-19";
save(
  "guides/feed.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>OpenDive developer guides</title>
<link>${base}guides/</link>
<atom:link href="${base}guides/feed.xml" rel="self" type="application/rss+xml" />
<description>Practical guides to desktop AI, MCP and testing apps built with coding agents.</description>
<language>en</language>
${guides
  .map(({ key, name, description }) => {
    const url = base + "guides/" + key + "/";
    return `<item><title>${esc(name)}</title><link>${url}</link><guid>${url}</guid><description>${esc(description)}</description></item>`;
  })
  .join("\n")}
</channel></rss>
`,
);
const linksToGuides = (prefix, skip) =>
  guides
    .filter((g) => g.key !== skip)
    .map(
      (g) =>
        `<a href="${prefix + g.key}/"><strong>${esc(g.name)} <span aria-hidden="true">↗</span></strong><span>${esc(g.description)}</span></a>`,
    )
    .join("\n");
const parent = ["Guides", "guides/"];
render(
  "guides/",
  "OpenDive guides | MCP, AI app testing and desktop control",
  "Test a vibe-coded app, connect your coding assistant over MCP or set up OpenDive for voice and offline desktop control.",
  `
<header class="guide-head"><div class="wrap"><div class="eyebrow">OpenDive · Documentation</div>
<h1>OpenDive <em>guides.</em></h1>
<p>Try a broken Save button in your browser, set up a coding assistant or learn how <a href="desktop-control/">Cua Driver</a> controls the desktop.</p>
<a class="button" href="../download/">Download OpenDive ↓</a></div></header>
<div class="wrap guide-list">${linksToGuides("")}
<a href="../openai-skydive-alternative/"><strong>OpenDive vs OpenAI Skydive <span aria-hidden="true">↗</span></strong><span>Compare operating systems, account requirements and model choices.</span></a>
</div>
<div class="wrap further"><a href="feed.xml">RSS feed ↗</a><a href="../fr/" lang="fr">OpenDive en français</a><a href="${repo}/blob/main/docs/languages/README.md">Documentation in 74 languages ↗</a></div>`,
  { kind: "CollectionPage", crumb: [parent] },
);
for (const { key, name, title, description, content } of guides) {
  const developer = developerGuides.includes(key);
  const slug = "guides/" + key + "/",
    sections = [];
  const text = marked
    .parse(content)
    .replace(/<h2>(.*?)<\/h2>/g, (_, label) => {
      const id = label
        .toLowerCase()
        .replace(/^[0-9]+\. /, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, "");
      sections.push(`<a href="#${id}">${label}</a>`);
      return `<h2 id="${id}">${label}</h2>`;
    })
    .replaceAll(
      "<table>",
      '<div class="table-frame" tabindex="0" role="region" aria-label="' +
        esc(name) +
        '"><table>',
    )
    .replaceAll("</table>", "</table></div>");
  render(
    slug,
    title,
    description,
    `<div class="wrap guide-body"><aside><nav aria-label="On this page">
<a class="eyebrow" href="../">← All guides</a>${sections.join("\n")}<a href="../../download/">Download OpenDive ↓</a>
</nav></aside>
<article><div class="eyebrow"><a href="../">OpenDive guides</a> &nbsp; / &nbsp; ${esc(key.replaceAll("-", " "))}</div><h1>${esc(name)}</h1>${developer ? `<div class="guide-byline">OpenDive contributors · <time datetime="${published}">December 19, 2026</time> · Written with AI assistance</div>` : ""}${text}
<a href="../../download/" class="button">Download OpenDive ↓</a></article></div>`,
    {
      kind: "WebPage",
      crumb: [parent, [name, slug]],
      extra: [
        {
          "@type": "TechArticle",
          headline: name,
          image: base + "social.png",
          ...(developer
            ? { datePublished: published, dateModified: published }
            : {}),
          description,
          mainEntityOfPage: base + slug,
          about: app,
          inLanguage: "en",
          author: {
            "@type": "Organization",
            name: "OpenDive contributors",
            url: repo,
          },
        },
      ],
    },
  );
}
for (const [id, movie] of Object.entries(movies)) {
  const slug = "demo/" + id + "/",
    name = movie.name.split(" · ").at(-1);
  const segments = cues(id);
  const video = {
    ...movie,
    "@id": base + slug + "#video",
    url: base + slug,
    about: app,
    transcript: segments.map((c) => c.line).join(" "),
  };
  const notes =
    id === "funnel"
      ? '<a href="../activation.excalidraw" download>Download the editable result</a> or try building it yourself. Open an empty Excalidraw canvas next to a sample spreadsheet, select <strong>Drive</strong> and ask OpenDive to create a Mermaid flowchart. <a href="../../guides/voice/#how-do-i-use-gpt-live-1-2-with-chatgpt">GPT-Live 1.2</a> requires a separately billed OpenAI API key. Live shares your microphone and entire main screen by default. Stop ends sharing. For this recording we shared an isolated workspace with a live view of the sheet and the real editor. ChatGPT via Codex directed Cua Driver. We used synthetic speech for the prompt, shortened pauses and added click highlights.'
      : id === "orders"
        ? "This example uses fictional purchases and simulated windows. A task spanning a browser, a spreadsheet and email requires a model that can interpret your screen. Check delivery status, currency, totals and recipient before approving any action."
        : "This example uses a simulated player with Space for play or pause and Right for the next track. Check the shortcuts in your own player and focus it before trying the commands. You can type the same instructions without connecting a model.";
  const other = id === "orders" ? "mix" : "orders";
  render(
    slug,
    name + " | OpenDive demo",
    movie.description,
    `<article class="wrap watch-page"><div class="eyebrow"><a href="../../#demo">OpenDive demos</a> &nbsp; / &nbsp; ${id === "funnel" ? "Recorded session" : "Illustration"}</div>
<h1>${name}</h1>
${videoHTML(id, "../../")}
<p>${esc(movie.description)}</p><h2>Transcript</h2>
<ol>${segments.map((c) => `<li><time datetime="PT${c.seconds}S">${c.time}</time> <span>${esc(c.line)}</span></li>`).join("\n")}</ol>
<h2>How to try it</h2><p>${notes}${id === "funnel" ? "" : " The demonstration uses synthetic speech."}</p>
<p>In the desktop app, <a href="../../guides/desktop-control/">Cua Driver</a> sends mouse and keyboard input for both built-in and model-requested actions in standard mode.</p>
<div class="further"><a href="../../guides/${id === "mix" ? "commands" : "voice"}/">${id === "mix" ? "Learn local commands" : "Compare voice connections"} →</a><a href="../${other}/">${movies[other].name.split(" · ").at(-1)} →</a></div>
</article>`,
    {
      video,
      photo: movie.thumbnailUrl,
      extra: [video],
      crumb: [
        ["Demos", "#demo"],
        [name, slug],
      ],
    },
  );
}
const sitemap = [...pages].map(([slug, { video }]) => {
  const entry = video
    ? `<video:video><video:thumbnail_loc>${video.thumbnailUrl}</video:thumbnail_loc><video:title>${esc(video.name)}</video:title><video:description>${esc(video.description)}</video:description><video:content_loc>${video.contentUrl}</video:content_loc><video:duration>${parseInt(video.duration.slice(2))}</video:duration></video:video>`
    : "";
  return `  <url><loc>${base + slug}</loc>${entry}</url>`;
});
save(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${sitemap.join("\n")}
</urlset>
`,
);
const map = [...pages]
  .filter(
    ([slug]) =>
      slug.startsWith("guides/") ||
      slug.startsWith("demo/") ||
      slug === "fr/" ||
      slug === "privacy/",
  )
  .map(
    ([slug, p]) =>
      "- [" + p.title + "](" + base + slug + ") — " + p.description,
  );
save(
  "llms.txt",
  read("docs/llms.txt")
    .replace(
      /OpenDive \d+\.\d+\.\d+ bundles Cua Driver/,
      "OpenDive " + version + " bundles Cua Driver",
    )
    .replace(
      /(?:## Site guides[\s\S]+?)?## Get started/,
      "## Site guides\n\n" + map.join("\n") + "\n\n## Get started",
    ),
);
console.log(pages.size + " pages, " + Object.keys(movies).length + " videos");
