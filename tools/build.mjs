// Builds the static pages from the data files.
// Run from the site folder:  node tools/build.mjs
// Content lives in content/*.json (edited through Pages CMS, see .pages.yml at the repository root,
// or by hand). The generated *.html files are plain static pages.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const load = (name) => JSON.parse(readFileSync(join(root, "content", name), "utf8"));

// The editor saves empty optional fields as "", [] or null; treat all of these as absent.
const has = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.values(v).some(has) : !!v);

// News: newest first, whatever order the items were added in. A year-only date ("2024")
// sorts above the dated items of that year.
const newsKey = (d) => (d.length === 4 ? d + "-99" : d);
const news = load("news.json").items.sort((a, b) => newsKey(b.date).localeCompare(newsKey(a.date)));
// Publications: newest year first, keeping the file order within a year. Papers up to
// GROUP_START - 1 (PhD and postdoc work at Cambridge) are listed in their own section.
const GROUP_START = 2011;
const publications = load("publications.json").articles
  .map((p, i) => ({ ...p, i }))
  .sort((a, b) => b.year - a.year || a.i - b.i);
const groupPubs = publications.filter((p) => p.year >= GROUP_START);
const earlyPubs = publications.filter((p) => p.year < GROUP_START);
const { pi, members, alumni_senior: alumniSenior = [], alumni } = load("team.json");
/* Members are shown in this order; "role" overrides the default label under the name. */
const ROLE_ORDER = ["scientist", "postdoc", "phd", "engineer", "staff", "master", "undergrad"];
const ROLE_LABEL = { scientist: "Research Scientist", postdoc: "Postdoctoral Researcher", phd: "PhD Student", staff: "Research Staff", master: "Master’s Student", undergrad: "Undergraduate Student", engineer: "R&amp;D Engineer" };
const rank = (c) => { const i = ROLE_ORDER.indexOf(c); return i < 0 ? ROLE_ORDER.length : i; };
const sortedMembers = members.map((m, i) => [m, i]).sort((a, b) => rank(a[0].category) - rank(b[0].category) || a[1] - b[1]).map(([m]) => m);
/* Email written as "name [at] domain" so address harvesters don't pick it up. */
const atEmail = (e) => e.replace("@", " [at] ");
const { intro: researchIntro, groups = [], themes } = load("research.json");
const { eyebrow, headline, intro: homeIntro, team: teamText, join: joinText } = load("home.json");
const site = load("site.json");
// Width and height of a JPEG or PNG, read from the file, so editors never have to enter them.
function imageSize(src) {
  try {
    const b = readFileSync(join(root, src));
    if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    for (let i = 2; i < b.length; ) {
      const marker = b[i + 1], len = b.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  } catch {}
  return { w: "", h: "" };
}
const LICENCES = {
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
};
const withSize = (p) => {
  const large = has(p.src_large) ? imageSize(p.src_large) : null;
  return { ...p, ...(large && large.w ? large : imageSize(p.src)), licenceUrl: LICENCES[p.licence] || "" };
};
const { slides: rawSlides, ...pagePhotos } = load("photos.json");
const slides = rawSlides.map(withSize);
const photos = Object.fromEntries(Object.entries(pagePhotos).map(([k, p]) => [k, withSize(p)]));
const SITE = "Nanoelectronics Lab";
const lines = (t) => esc(t).split(/\n/).join("<br>\n      ");
const YEAR = new Date().getFullYear();

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmtDate = (d) => {
  const [y, m] = d.split("-");
  return m ? `${MONTHS[+m - 1]} ${y}` : y;
};
const esc = (s) => String(s).replace(/&(?!(?:[a-z]+|#\d+);)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ext = (url) => `href="${esc(url)}" rel="noopener"`;

const NAV = [
  ["research.html", "Research"],
  ["team.html", "Team"],
  ["publications.html", "Publications"],
  ["news.html", "News"],
  ["contact.html", "Contact"],
];

// The group logo (assets/logo.png, cropped from images/logo2.png). Its black background is
// keyed to a transparent background so it sits cleanly on any dark area.
const MARK = `<img class="mark" src="assets/logo.png" width="240" height="240" alt="">`;

const head = (title, description, preload = "") => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#07080c">
<link rel="icon" href="assets/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600&family=Instrument+Sans:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=Noto+Sans+TC:wght@400;500&display=swap">
${preload}<link rel="stylesheet" href="assets/site.css">
<script src="assets/site.js" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>`;

const header = (active) => `
<header class="site-header">
  <a class="brand" href="index.html"${active === "index.html" ? ' aria-current="page"' : ""}>
    ${MARK}
    <span class="brand-name">${SITE}</span>
  </a>
  <nav class="nav" aria-label="Main">
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav-list">Menu</button>
    <ul id="nav-list">
      ${NAV.map(([href, label]) => `<li><a href="${href}"${href === active ? ' aria-current="page"' : ""}>${label}</a></li>`).join("\n      ")}
    </ul>
  </nav>
</header>`;

const footer = () => `
<footer class="site-footer">
  <div class="wrap">
    <div class="f-brand">
      ${MARK}
      <div>
        <span class="f-name">${SITE}</span>
        <address>${lines(site.footer_address)}</address>
      </div>
    </div>
    <ul class="f-nav" aria-label="Site">
      ${NAV.map(([href, label]) => `<li><a href="${href}">${label}</a></li>`).join("\n      ")}
    </ul>
    <ul class="f-contact" aria-label="Contact">
      <li><a ${ext("https://www.phys.ncku.edu.tw/")}>NCKU Physics</a></li>
      <li><a ${ext(site.qfort_url)}>QFort</a></li>
    </ul>
    <p class="legal">© ${YEAR} ${SITE}, National Cheng Kung University.</p>
  </div>
</footer>
</body>
</html>
`;

const page = (file, title, description, body, preload = "") => {
  const html = head(title, description, preload) + header(file) + `\n<main id="main">\n${body}\n</main>` + footer();
  writeFileSync(join(root, file), html);
  console.log("wrote", file);
};

/* ---------- Shared fragments ---------- */

// Dark page opening: title and lede on the left, a photograph bleeding in from the right.
const pageHero = (title, lede, p, pos = p.focus || "center") => `<section class="page-hero" aria-labelledby="page-title">
  <div class="ph-media${p.fit === "whole" ? " whole" : ""}"${p.fit === "whole" ? ` style="--ar:${p.w}/${p.h}"` : ""}>
    <img src="${p.src}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"${pos !== "center" ? ` style="object-position:${pos}"` : ""} fetchpriority="high">
  </div>
  <div class="ph-copy">
    <h1 id="page-title">${title}</h1>
    ${lede ? `<p class="lede">${lede}</p>` : ""}
  </div>
</section>`;

const TAG_TONE = { "Editors’ Suggestion": "teal", "On the Cover": "coral", "Featured in Physics": "violet", "Invited Editorial": "gold", Preprint: "violet" };
const pubEntry = (p) => `
      <li class="pub">
        <div>
          <h3 class="pub-title"><a ${ext(p.url)}>${p.title}</a></h3>
          <p class="pub-authors">${p.authors}</p>
          <p class="pub-cite">${has(p.vol) ? `<em>${p.journal}</em> <b>${p.vol}</b>, ${p.pages}` : `<em>${p.journal}</em>:${p.pages}`} (${p.year})</p>
          ${has(p.tags) ? `<div class="tags">${p.tags.map((t) => `<span class="tag ${TAG_TONE[t] || "teal"}">${t}</span>`).join("")}</div>` : ""}
          ${has(p.also) ? `<p class="pub-also">See also: ${p.also.map((a) => `<a ${ext(a.url)}>${esc(a.label)}</a>`).join("; ")}</p>` : ""}
        </div>
      </li>`;

/* Each news item gets a stable id so the front page can link straight to it. */
const newsId = (n) => "n-" + n.date + "-" + String(n.title || n.en).toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
/* The featured story's picture; a date stamp if it has no photo. */
const newsVisual = (n, cls, alt) => {
  const img = has(n.image?.src) ? { ...n.image, ...imageSize(n.image.src) } : null;
  if (img) return `<div class="${cls}${img.small ? " is-cover" : ""}"><img src="${img.src}" width="${img.w}" height="${img.h}" alt="${alt ? esc(img.alt) : ""}" loading="lazy"></div>`;
  const [y, m] = n.date.split("-");
  return `<div class="${cls} is-stamp" aria-hidden="true">${m ? `<span class="st-m">${MONTHS[+m - 1].slice(0, 3)}</span>` : ""}<span class="st-y">${y}</span></div>`;
};
const newsText = (n) => n.en.replace(/<[^>]+>/g, (t) => (/^<\/?(sub|b|i|em)>$/.test(t) ? t : ""));
/* Front page: a featured story (the first of the newest items with a big photo) and the next
   HOME_SIDE items as text cards beside it. */
const HOME_SIDE = 3;
const latest = news.slice(0, HOME_SIDE + 1);
const latestFi = Math.max(0, latest.findIndex((n) => has(n.image?.src) && !n.image.small));
const featured = latest[latestFi];
const arrow = `<svg class="arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;

/* ---------- Home ---------- */
// Front-page slideshow: the photos crossfade every 7 s (see assets/site.js); the first one is
// in the HTML as a normal image, so the page works without JavaScript.
const slideTones = ["gold", "cyan", "violet"];
page(
  "index.html",
  `${SITE} | Tse-Ming Chen Group, National Cheng Kung University`,
  "The Nanoelectronics Lab (TM Group) at NCKU Physics and QFort explores quantum phenomena and engineers quantum devices and systems, from device design and nanofabrication to cryogenic electrical and microwave measurements.",
  `<section class="hero slideshow" aria-labelledby="hero-title" aria-roledescription="carousel" data-interval="7000">
  <div class="hero-media">
    ${slides.map((p, i) => `<figure class="slide${i ? "" : " is-active"}" data-tone="${slideTones[i % 3]}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}: ${esc(p.label)}"${i ? ' aria-hidden="true"' : ""}>
      <img src="${p.src}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"${has(p.focus) || p.fit === "whole" ? ` style="${has(p.focus) ? `object-position:${p.focus};` : ""}${p.fit === "whole" ? "object-fit:contain" : ""}"` : ""}${i ? ' loading="lazy"' : ' fetchpriority="high"'}>
    </figure>`).join("\n    ")}
    ${slides.map((p, i) => has(p.credit) ? `<p class="credit slide-credit${i ? "" : " is-on"}" data-slide="${i}"${i ? ' aria-hidden="true"' : ""}>${p.credit}</p>` : "").join("")}
  </div>
  <div class="hero-copy">
    <p class="hero-eyebrow">${eyebrow}</p>
    <h1 id="hero-title">${headline}</h1>
    ${homeIntro.map((p) => `<p class="hero-lede">${p}</p>`).join("\n    ")}
    <a class="btn" href="research.html">Explore our research ${arrow}</a>
  </div>
  <div class="slide-nav">
    <button type="button" class="slide-pause" aria-label="Pause the slideshow" aria-pressed="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="i-pause" d="M6 4h3v12H6zM11 4h3v12h-3z"/><path class="i-play" d="M6 4l10 6-10 6z"/></svg></button>
  </div>
</section>

<section class="home-news" aria-labelledby="news-h">
  <div class="wrap">
    <div class="sec-head">
      <h2 id="news-h">Latest news</h2>
      <a class="more" href="news.html">All news ${arrow}</a>
    </div>
    <div class="hn-grid">
      <article class="hn-feature tone-${latestFi % 4}">
        <a class="hn-link" href="news.html#${newsId(featured)}">
          ${newsVisual(featured, "hn-media", true)}
          <div class="hn-body"><time datetime="${featured.date}">${fmtDate(featured.date)}</time><h3>${featured.title || ""}</h3><p>${newsText(featured)}</p></div>
        </a>
      </article>
      <ol class="hn-list">
        ${latest.map((n, i) => (i === latestFi ? "" : `<li class="tone-${i % 4}"><a class="hn-link" href="news.html#${newsId(n)}"><time datetime="${n.date}">${fmtDate(n.date)}</time>${has(n.title) ? `<h3>${n.title}</h3>` : ""}<p>${newsText(n)}</p></a></li>`)).join("\n        ")}
      </ol>
    </div>
  </div>
</section>

<section class="team-band" aria-labelledby="team-h">
  <div class="wrap tb-grid">
    <figure class="tb-photo"><img src="${photos.team.src}" width="${photos.team.w}" height="${photos.team.h}" alt="${esc(photos.team.alt)}" loading="lazy"></figure>
    <div class="tb-copy">
      <h2 id="team-h">The people</h2>
      <p>${teamText}</p>
      <a class="more" href="team.html">Meet the team ${arrow}</a>
    </div>
  </div>
</section>

<section class="join-band" aria-labelledby="join-h">
  <img src="${photos.join.src}" width="${photos.join.w}" height="${photos.join.h}" alt="" loading="lazy">
  <div class="wrap jb-copy">
    <h2 id="join-h">Join the group</h2>
    <p>${joinText}</p>
    <a class="btn" href="contact.html">Get in touch ${arrow}</a>
  </div>
</section>`,
  `<link rel="preload" as="image" href="${slides[0].src}">\n`
);

/* ---------- Research ---------- */
// Themes are grouped; the index at the top shows the groups with their themes listed underneath,
// so new themes add a line rather than another column. Themes are numbered across the whole page.
const GROUP_TONES = ["tone-0", "tone-1", "tone-2", "tone-3"];
const grouped = (groups.length ? groups : [{ id: "all", title: "" }]).map((g) => ({
  ...g, themes: themes.filter((t) => (groups.length ? t.group === g.id : true)),
})).filter((g) => g.themes.length);
let themeNo = 0;
grouped.forEach((g) => g.themes.forEach((t) => { t.no = String(++themeNo).padStart(2, "0"); }));
const themeSection = (t) => `
    <section class="theme${+t.no % 2 ? "" : " flip"}" id="${t.id}" aria-labelledby="${t.id}-h">
      <figure class="theme-fig">
        <img src="${t.art}" ${(() => { const d = /\.(jpe?g|png)$/i.test(t.art) ? imageSize(t.art) : null; return d && d.w ? `width="${d.w}" height="${d.h}"` : `width="800" height="560"`; })()} alt="" loading="lazy">
        ${has(t.caption) ? `<figcaption>${t.caption}</figcaption>` : ""}
      </figure>
      <div class="theme-body">
        <p class="num">${t.no}</p>
        <h3 id="${t.id}-h">${t.title}</h3>
        ${t.body.map((p) => `<p>${p}</p>`).join("\n        ")}${has(t.refs) ? `
        <div class="refs">
          <h4>Key papers</h4>
          <ul>
            ${t.refs.map((r) => has(r.cover) ? `<li class="has-cover"><a class="ref-cover" ${ext(r.url)} tabindex="-1" aria-hidden="true"><img src="${r.cover}" ${(() => { const d = imageSize(r.cover); return d && d.w ? `width="${d.w}" height="${d.h}"` : ""; })()} alt="" loading="lazy"></a><div><a ${ext(r.url)}>${r.text}</a><span>${r.cite}</span></div></li>` : `<li><a ${ext(r.url)}>${r.text}</a><span>${r.cite}</span></li>`).join("\n            ")}
          </ul>
        </div>` : ""}
      </div>
    </section>`;
page(
  "research.html",
  `Research | ${SITE}`,
  researchIntro,
  `${pageHero("Research", researchIntro, photos.research)}

<div class="wrap research">
  <nav class="theme-index" aria-label="Research areas">
    <ol>
      ${grouped.map((g, gi) => `<li class="${GROUP_TONES[gi % 4]}">
        <a class="ti-group" href="#${g.id}">${g.title}</a>
        <ul>${g.themes.map((t) => `<li><a href="#${t.id}"><span class="ti-no">${t.no}</span>${t.title}</a></li>`).join("")}</ul>
      </li>`).join("\n      ")}
    </ol>
  </nav>
  ${grouped.map((g, gi) => `
  <section class="r-group ${GROUP_TONES[gi % 4]}" id="${g.id}" aria-labelledby="${g.id}-h">
    ${g.title ? `<header class="group-head">
      <h2 id="${g.id}-h">${g.title}</h2>
      ${has(g.intro) ? `<p>${g.intro}</p>` : ""}
    </header>` : ""}${g.themes.map(themeSection).join("")}
  </section>`).join("")}
</div>`
);

/* ---------- Team ---------- */
page(
  "team.html",
  `Team | ${SITE}`,
  "Members and alumni of the Nanoelectronics group at National Cheng Kung University.",
  `${pageHero("Team", site.intros.team, photos.team_banner || photos.team)}

<div class="wrap">
  <section class="pi" aria-labelledby="pi-h">
    <div class="portrait"><img src="${pi.photo}" width="640" height="800" alt="Portrait of ${pi.name}"></div>
    <div>
      <p class="eyebrow">Principal investigator</p>
      <h2 id="pi-h">${pi.name}<span class="zh" lang="zh-Hant">${pi.zh}</span></h2>
      <p class="role">${pi.title}</p>
      <p class="contact"><span class="email">${atEmail(pi.email)}</span><span>${pi.phone}</span>${has(pi.orcid) ? `<a class="orcid" ${ext(pi.orcid)}>ORCID ${esc(pi.orcid.replace(/^https?:\/\/orcid\.org\//, ""))}</a>` : ""}</p>
      <details class="bio">
        <summary>Biography</summary>
        <div class="bio-text">${pi.bio.map((p) => `<p>${p}</p>`).join("")}</div>
      </details>
    </div>
  </section>

  <section class="members" aria-labelledby="members-h">
    <h2 id="members-h" class="sec-title">Current Members</h2>
    <ul class="people">
      ${sortedMembers.map((p) => `<li>
        <div class="portrait"><img src="${p.photo}" width="640" height="800" alt="Portrait of ${esc(p.name)}" loading="lazy"></div>
        <div class="name">${p.name}</div>${has(p.zh) ? `<div class="zh" lang="zh-Hant">${p.zh}</div>` : ""}
        <div class="role">${has(p.role) ? p.role : ROLE_LABEL[p.category] || ""}</div>
      </li>`).join("\n      ")}
    </ul>
  </section>

  <section class="alumni-sec" aria-labelledby="alumni-h">
    <h2 id="alumni-h" class="sec-title">Alumni</h2>
    <details class="alumni-group">
      <summary>Postdoctoral Researchers &amp; PhD <span class="count">${alumniSenior.length}</span></summary>
      <ul class="alumni senior">
        ${alumniSenior.map((a) => `<li>
          <span class="who">${a.name}${has(a.zh) ? ` <span class="zh" lang="zh-Hant">${a.zh}</span>` : ""}<span class="when">${a.period}</span></span>
          <dl class="next">${has(a.first) ? `<dt>Next position after the group</dt><dd>${a.first}</dd>` : ""}${has(a.now) && a.now !== a.first ? `<dt>Current position</dt><dd>${a.now}</dd>` : ""}</dl>
        </li>`).join("\n        ")}
      </ul>
    </details>
    <details class="alumni-group">
      <summary>Master &amp; Undergrad <span class="count">${alumni.length}</span></summary>
      <ul class="alumni junior">
        ${alumni.map((a) => `<li><span class="who">${a.name}${has(a.zh) ? ` <span class="zh" lang="zh-Hant">${a.zh}</span>` : ""}</span><span class="when">${a.period}</span></li>`).join("\n        ")}
      </ul>
    </details>
  </section>
</div>`
);

/* ---------- Publications ---------- */
page(
  "publications.html",
  `Publications | ${SITE}`,
  "Journal articles from the Nanoelectronics group at National Cheng Kung University.",
  `${pageHero("Publications", site.intros.publications, photos.publications)}

<div class="wrap narrow pubs">
  <section aria-labelledby="journal-h">
    <h2 id="journal-h" class="sec-title">Journal articles</h2>
    <ol class="pub-list">${groupPubs.map(pubEntry).join("")}
    </ol>
  </section>

  <section class="early-pubs" aria-labelledby="early-h">
    <h2 id="early-h" class="sub-title">${GROUP_START - 1} and earlier</h2>
    <ol class="pub-list">${earlyPubs.map(pubEntry).join("")}
    </ol>
  </section>
</div>`
);

/* ---------- News ---------- */
// A timeline grouped by year. Cards alternate left and right on wide screens; each year
// takes the next colour in the palette. The founding item (2010) gets a special card.
const newsCard = (n, side, tone) => {
  const [, m] = n.date.split("-");
  const img = has(n.image?.src) ? { ...n.image, ...imageSize(n.image.src) } : null;
  const origin = /founded/i.test(n.en) && n.date.startsWith("2010");
  return `
      <li class="tl-item ${side}${origin ? " is-origin" : ""}" id="${newsId(n)}">
        <article class="tl-card">
          ${img && !img.small ? `<figure class="tl-photo${img.medium ? " is-medium" : ""}"><img src="${img.src}" width="${img.w}" height="${img.h}" alt="${esc(img.alt)}" loading="lazy"></figure>` : ""}
          ${m ? `<time datetime="${n.date}">${MONTHS[+m - 1]}</time>` : ""}
          ${has(n.title) ? `<h3 class="tl-title">${n.title}</h3>` : ""}
          ${img && img.small ? `<img class="tl-thumb" src="${img.src}" width="${img.w}" height="${img.h}" alt="${esc(img.alt)}" loading="lazy">` : ""}
          ${has(n.zh) ? `<p class="zh" lang="zh-Hant">${n.zh}</p>` : ""}
          <p class="en">${n.en}</p>
          ${has(n.paper) ? `<div class="news-paper"><a class="t" ${ext(n.paper.url)}>${n.paper.title}</a><span class="a">${n.paper.authors}</span><span>${n.paper.cite}.</span></div>` : ""}
          ${has(n.links) ? `<ul class="news-links">${n.links.map((l) => `<li><a ${ext(l.url)}>${esc(l.label)}</a></li>`).join("")}</ul>` : ""}
          ${has(n.press) ? `<div class="press"><p class="press-h">In the press</p><ul lang="zh-Hant">${n.press.map((p) => `<li>${p.url ? `<a ${ext(p.url)}>${p.text}</a>` : p.text}</li>`).join("")}</ul></div>` : ""}
        </article>
      </li>`;
};
const newsYears = [...new Set(news.map((n) => n.date.slice(0, 4)))];
let newsSide = 0;
const timeline = newsYears.map((y, yi) => `
  <section class="tl-year-group tone-${yi % 4}" aria-labelledby="y${y}">
    <h2 class="tl-year" id="y${y}"><span>${y}</span></h2>
    <ol class="tl-items">${news.filter((n) => n.date.startsWith(y)).map((n) => newsCard(n, newsSide++ % 2 ? "right" : "left")).join("")}
    </ol>
  </section>`).join("");
page(
  "news.html",
  `News | ${SITE}`,
  "News from the Nanoelectronics group: papers, awards, arrivals and farewells.",
  `${pageHero("News", site.intros.news, photos.news)}

<div class="wrap timeline">${timeline}
</div>`
);

/* ---------- Contact ---------- */
page(
  "contact.html",
  `Contact | ${SITE}`,
  "How to reach the Nanoelectronics group at National Cheng Kung University.",
  `${pageHero("Contact", site.intros.contact, photos.contact)}

<div class="wrap contact-grid">
  <section aria-labelledby="where-h">
    <h2 id="where-h" class="sec-title">Where we are</h2>
    <address>
      ${lines(site.address)}
    </address>
    <p class="zh-block" lang="zh-Hant">${esc(site.address_zh).split(/\n/).join("<br>")}</p>
    <a class="more" ${ext(site.maps_url)}>Open in Google Maps ${arrow}</a>
  </section>
  <section aria-labelledby="reach-h">
    <h2 id="reach-h" class="sec-title">Get in touch</h2>
    <ul class="contact-list">
      <li><span class="eyebrow">Prof. Tse-Ming Chen</span><span class="email">${atEmail(pi.email)}</span><br>${pi.phone}</li>
      <li><span class="eyebrow">Laboratory</span>${site.lab_phone}</li>
      ${has(site.qfort_phone) ? `<li><span class="eyebrow">QFort administration office</span>${site.qfort_phone}</li>` : ""}
    </ul>
  </section>
</div>`
);
