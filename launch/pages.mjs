import { cloudSection } from "./cloud.mjs";
import { seoMetadata } from "./seo.mjs";
import { demoAssetForLocale, demoLanguageBadge, demoLocaleForLocale } from "./demo-assets.mjs";
import { languages, baseUrl, demoUrlForLocale, repository, technicalArticle, publicSiteUrl, publicPageUrl as pageUrl, pagePath, commands, text } from "./content.mjs";

export const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const e = escapeHtml;
const code = value => `<pre tabindex="0"><code>${e(value)}</code></pre>`;
const list = items => `<ul>${items.map(item => `<li>${e(item)}</li>`).join("")}</ul>`;
const json = value => JSON.stringify(value).replace(/</g, "\\u003c");
const assets = `${publicSiteUrl}about/assets/`;
const localAssets = `${new URL(baseUrl).pathname}about/assets/`;
const icon = path => `<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const arrow = icon("M4 12 12 4M5 4h7v7");
const chevron = icon("m4 6 4 4 4-4");
const play = icon("m5 3 8 5-8 5z");
const check = icon("m3 8 3 3 7-7");
const plus = icon("M3 8h10m-5-5v10");
const brandMark = `<svg aria-hidden="true" viewBox="0 0 28 28" fill="none"><rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="1.6"/><path d="m13 12 11 4-4 2-2 6-5-12Z" fill="currentColor" stroke="#fff" stroke-width="1.6"/></svg>`;
const brand = locale => `<a class="brand" href="${pagePath(locale)}">${brandMark}<span>Agent Canvas</span></a>`;
const sectionHeading = (title, intro) => `<h2>${e(title)}</h2><p class="section-lead">${e(intro)}</p>`;
const copyButton = (c, value, extra = "") => `<button type="button" class="copy-btn${extra}" data-copy="${e(value)}" data-label-copy="${e(c.stageCopy)}" data-label-copied="${e(c.stageCopied)}"><span aria-live="polite">${e(c.stageCopy)}</span></button>`;
const tree = "ui-review/\n  canvas.config.mjs\n  catalog.json\n  frame.jsx\n  fixtures.js\n  README.md\n.artifacts/app-canvas/inventory.json";
const scripts = '// package.json → scripts\n"ui:review": "agent-canvas --config ui-review/canvas.config.mjs"';

function productImage(locale, kind, alt, caption, eager) {
  const shot = demoAssetForLocale(locale, kind);
  if (!shot) return "";
  const img = `<img src="${localAssets}${shot.asset}" alt="${e(alt)}" width="${shot.width}" height="${shot.height}" loading="${eager ? "eager" : "lazy"}" decoding="async" data-demo-locale="${shot.locale}">`;
  const phone = kind === "reference" ? demoAssetForLocale(locale, "referencePhone") : null;
  const visual = phone ? `<picture><source media="(max-width: 760px)" srcset="${localAssets}${phone.asset}" width="${phone.width}" height="${phone.height}">${img}</picture>` : img;
  return `<figure><a href="${localAssets}${shot.asset}" aria-label="${e(alt)}">${visual}</a><figcaption>${e(caption)}</figcaption></figure>`;
}

const bentoDrawings = [
  `<rect x="16" y="24" width="60" height="42" rx="5" fill="#0c1217"/>
  <path d="M26 38h18M26 47h28M26 56h14" stroke="#5ed0da" stroke-width="2" stroke-linecap="round"/>
  <rect x="28" y="56" width="64" height="44" rx="5" fill="#ffffff" stroke="#090d11" stroke-width="1.5"/>
  <path d="M38 71h26M38 80h40M38 89h20" stroke="#45535e" stroke-width="1.8" stroke-linecap="round"/>
  <rect x="44" y="88" width="62" height="44" rx="5" fill="#0f6b75"/>
  <path d="M54 103h28M54 112h38M54 121h22" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M106 82h34m-6-5 6 5-6 5" stroke="#0f6b75" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="148" y="42" width="54" height="78" rx="6" fill="#ffffff" stroke="#090d11" stroke-width="1.6"/>
  <rect x="155" y="54" width="40" height="24" rx="3" fill="#0f6b75"/>
  <rect x="155" y="84" width="18" height="26" rx="2.5" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>
  <rect x="177" y="84" width="18" height="26" rx="2.5" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>
  <path d="M202 81h14" stroke="#0f6b75" stroke-width="1.6" stroke-dasharray="3 3"/>
  <rect x="216" y="42" width="50" height="78" rx="6" fill="#ffffff" stroke="#090d11" stroke-width="1.6"/>
  <rect x="223" y="54" width="36" height="14" rx="3" fill="#0c1217"/>
  <rect x="223" y="74" width="36" height="36" rx="3" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>`,
  `<rect x="20" y="22" width="240" height="24" rx="12" fill="#ffffff" stroke="#090d11" stroke-width="1.5"/>
  <circle cx="34" cy="34" r="4" fill="#0f6b75"/>
  <path d="M46 34h86" stroke="#45535e" stroke-width="2" stroke-linecap="round"/>
  <path d="M140 46v18m-5-5 5 5 5-5" stroke="#0f6b75" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="24" y="70" width="60" height="72" rx="6" fill="#ffffff" stroke="#090d11" stroke-width="1.5"/>
  <rect x="31" y="80" width="46" height="16" rx="3" fill="#0c1217"/>
  <rect x="31" y="102" width="46" height="30" rx="3" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>
  <rect x="96" y="66" width="88" height="76" rx="6" fill="#ffffff" stroke="#0f6b75" stroke-width="1.8"/>
  <rect x="104" y="76" width="72" height="26" rx="3" fill="#0f6b75"/>
  <rect x="104" y="108" width="33" height="24" rx="3" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>
  <rect x="143" y="108" width="33" height="24" rx="3" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>
  <rect x="196" y="70" width="60" height="72" rx="6" fill="#ffffff" stroke="#090d11" stroke-width="1.5"/>
  <rect x="203" y="80" width="46" height="22" rx="3" fill="#f0f8f8" stroke="#8ec5cb" stroke-width="1.2"/>
  <rect x="203" y="108" width="46" height="24" rx="3" fill="#0c1217"/>`,
  `<rect x="24" y="20" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="30" y="27" width="38" height="10" rx="2" fill="#e5eaec"/>
  <rect x="84" y="20" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="90" y="27" width="38" height="10" rx="2" fill="#0c1217"/>
  <rect x="144" y="20" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="204" y="20" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="24" y="64" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="84" y="64" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="144" y="64" width="50" height="36" rx="4" fill="#f0f8f8" stroke="#0f6b75" stroke-width="2"/>
  <rect x="150" y="71" width="38" height="12" rx="2" fill="#0f6b75"/>
  <rect x="204" y="64" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="24" y="108" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="84" y="108" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="144" y="108" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <rect x="204" y="108" width="50" height="36" rx="4" fill="#ffffff" stroke="#cbd6d9" stroke-width="1.4"/>
  <path d="m178 90 22 10-9 3-4 10-9-23Z" fill="#0f6b75" stroke="#ffffff" stroke-width="1.6"/>`,
];

function workflowDrawing() {
  return `<svg class="workflow-drawing" aria-hidden="true" viewBox="0 0 528 248" fill="none" stroke-width="1.4">
    <path class="diagram-guide" d="M24 44h480m-480 160h480M66 32v184m198-184v184m198-184v184"/>
    <path class="diagram-wire" d="M128 124h64m-7-7 7 7-7 7m151-7h60m-7-7 7 7-7 7"/>
    <g class="diagram-phase" data-phase="0"><rect x="32" y="90" width="68" height="68"/><path d="M32 112h68m-68 24h68m-45-46v68m23-68v68"/></g>
    <g class="diagram-phase" data-phase="1"><path d="M224 124h20v-33h28m-28 33v33h28m18-66h20v66h-20m-46-33h66"/><rect x="206" y="115" width="18" height="18"/><rect x="272" y="82" width="18" height="18"/><rect x="272" y="148" width="18" height="18"/><rect x="310" y="115" width="18" height="18"/></g>
    <g class="diagram-phase" data-phase="2"><path d="M412 113V80h34m31 0h34v33m0 22v33h-34m-31 0h-34v-33"/><rect x="429" y="97" width="66" height="54"/><path d="m457 110 18 16-10 1-4 9z"/></g>
  </svg>`;
}

function showcase({ locale, c, t, facts, demoLink, overview }) {
  const toggle = (className, iconMarkup) => `<button type="button" class="stage-live-toggle ${className}" data-demo-src="${e(demoLink)}" data-label-open="${e(c.stageLaunch)}" data-label-close="${e(c.stageClose)}" aria-expanded="false" aria-controls="live-canvas">${iconMarkup}<span>${e(c.stageLaunch)}</span></button>`;
  const steps = c.stageTabs.map(tuple => tuple.map(t));
  const heroMedia = overview ? ["overview", "flow", "reference"].map(kind => {
    const shot = demoAssetForLocale(locale, kind);
    const alt = kind === "overview" ? c.overviewAlt : kind === "flow" ? c.flowAlt : c.referenceAlt;
    const caption = kind === "overview" ? t(c.overviewCaption) : kind === "flow" ? t(c.flowCaption) : t(c.referenceCaption);
    return { src: `${localAssets}${shot.asset}`, alt, caption };
  }) : null;
  const viewTabs = heroMedia ? `<div class="hero-view-tabs" role="group" aria-label="${e(c.stageTitle)}">${steps.map(([label], i) => `<button type="button" class="hero-view-tab" data-hero-view="${i}" aria-pressed="${i === 0}">${e(label.slice(3))}</button>`).join("")}</div>` : "";
  const calloutPin = heroMedia ? `<div class="hero-ref-strip"><button type="button" class="hero-ref-pin" data-hero-view="2"><span class="pin-dot" aria-hidden="true"></span><code>client/capture.js · button#manual</code><span class="pin-cta">${e(steps[2][0].slice(3))}${arrow}</span></button></div>` : "";
  const launcher = overview ? `<div class="hero-figure-wrap">${calloutPin}${overview}</div>` : `<div class="stage-launcher">
    <svg class="launcher-mark" aria-hidden="true" viewBox="0 0 168 88" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M12 25V12h20m104 0h20v13m0 38v13h-20M32 76H12V63M50 24h68v40H50z"/><path d="m79 34 17 10-17 10z"/></svg>
    ${toggle("button primary", play)}<p class="privacy">${e(c.privacy)}</p>
  </div>`;
  return `<section class="product-proof" aria-labelledby="product-proof-title">
    <div class="stage-bar"><div class="stage-project"><h2 id="product-proof-title">v${facts.version}</h2><span>${e(t(c.stageCoverage))}</span></div>
      ${viewTabs}
      <div class="stage-controls">${toggle("stage-control", play)}</div>
    </div>
    <div class="canvas-stage-body">${launcher}<div id="live-canvas" class="live-canvas-slot" hidden></div></div>
    ${heroMedia ? `<script type="application/json" class="hero-media-data">${json(heroMedia)}</script>` : ""}
  </section>`;
}

function journey({ locale, c, t, facts, reference, summary }) {
  const steps = c.stageTabs.map(tuple => tuple.map(t));
  const initial = reference ? 2 : 0;
  const [, heading, body, snippet] = steps[initial];
  const stageMedia = reference ? ["overview", "flow", "reference"].map(kind => {
    const shot = demoAssetForLocale(locale, kind);
    const phone = kind === "reference" ? demoAssetForLocale(locale, "referencePhone") : null;
    const alt = kind === "overview" ? c.overviewAlt : kind === "flow" ? c.flowAlt : c.referenceAlt;
    const caption = kind === "overview" ? t(c.overviewCaption) : kind === "flow" ? t(c.flowCaption) : t(c.referenceCaption);
    return {
      src: `${localAssets}${shot.asset}`,
      phoneSrc: phone ? `${localAssets}${phone.asset}` : `${localAssets}${shot.asset}`,
      alt,
      caption,
    };
  }) : null;
  return `<section class="journey-proof band"><div class="container">
    ${sectionHeading(c.stageTitle, c.stageIntro)}
    <div class="split-stage" data-active-step="${initial}">
      <div class="split-console">
        <div class="stage-steps" role="group" aria-label="${e(c.stageTitle)}">${steps.map(([label], index) => `<button type="button" class="stage-step" data-step="${index}" aria-pressed="${index === initial}" aria-controls="stage-code stage-readout"><span aria-hidden="true">${e(label.slice(0, 2))}</span>${e(label.slice(3))}</button>`).join("")}</div>
        <pre class="stage-code" id="stage-code" tabindex="0"><code>${e(snippet)}</code></pre>
        <div class="stage-readout" id="stage-readout" aria-live="polite" aria-atomic="true"><h3>${e(heading)}</h3><p>${e(body)}</p></div>
        <div class="console-actions">${copyButton(c, snippet, " copy-ref-btn")}<a href="${repository}/blob/v${facts.version}/docs/agent-reference.md">${e(c.docsLabel)}${arrow}</a></div>
      </div>
      <div class="split-visual">${reference || workflowDrawing()}</div>
      <script type="application/json" class="stage-data">${json({ initial, steps, media: stageMedia })}</script>
    </div>
    ${summary}
  </div></section>`;
}

function compare(c) {
  return `<section class="compare container">
    <h2 id="compare-title">${e(c.compareTitle)}</h2><p class="section-lead">${e(c.compareIntro)}</p>
    <div class="compare-scroll" tabindex="0" role="region" aria-labelledby="compare-title">
      <table class="compare-table" aria-labelledby="compare-title">
        <thead><tr>${c.compareCols.map(col => `<th scope="col">${e(col)}</th>`).join("")}</tr></thead>
        <tbody>${c.compareRows.map(([label, ...cells]) => `<tr><th scope="row">${e(label)}</th>${cells.map((cell, i) => `<td>${i === 0 ? `<strong>${check}<span>${e(cell)}</span></strong>` : e(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table>
    </div>
  </section>`;
}

function entryPoints({ c, t, facts, demoLink, demoAttrs, startLink }) {
  const links = [startLink, `${repository}/blob/v${facts.version}/AGENT_GUIDE.md#url-input`, demoLink];
  return `<section class="start-bento band"><div class="container">
    ${sectionHeading(c.startGridTitle, t(c.startGridIntro))}
    <div class="bento-grid">${c.startGridItems.map(([tag, title, body, cta], i) => `<article class="bento-entry">
      <div class="bento-diagram"><svg aria-hidden="true" viewBox="0 0 280 162" fill="none">${bentoDrawings[i]}</svg><span>${e(tag)}</span></div>
      <div class="bento-copy"><h3>${e(t(title))}</h3><p>${e(t(body))}</p><a ${i === 2 ? demoAttrs : i === 0 ? 'data-action="start"' : ""} href="${e(links[i])}">${e(cta)}${arrow}</a></div>
    </article>`).join("")}</div>
  </div></section>`;
}

function walkthrough(c, cmd, facts) {
  const commandsByStep = [code(cmd.install), code(cmd.discover),
    `${code(tree)}${code(scripts)}<p><a href="${repository}/tree/v${facts.version}/examples/react-vite">React/Vite</a> · <a href="${repository}/blob/v${facts.version}/AGENT_GUIDE.md">${e(c.docsLabel)}</a></p>`,
    code(cmd.verify), code(cmd.review)];
  return `<section id="walkthrough" class="guide"><h2>${e(c.guideTitle)}</h2><p>${e(c.guideIntro)}</p><h3>${e(c.promptLabel)}</h3>${code(cmd.prompt)}
    <ol class="steps">${c.steps.map(([heading, body], i) => `<li><h3>${e(heading)}</h3><p>${e(body)}</p>${commandsByStep[i]}</li>`).join("")}</ol>
    <h3>${e(c.filesTitle)}</h3><p>${e(c.filesText)}</p><h3>${e(c.skillTitle)}</h3><p>${e(c.skillText)}</p>${code(cmd.skill)}</section>`;
}

function setup({ c, cmd, startLink }) {
  return `<section class="callout"><div class="container callout-grid">
    <div><h2>${e(c.installTitle)}</h2><p>${e(c.installNote)}</p><a class="button primary" data-action="start" href="${startLink}">${e(c.start)}</a></div>
    <div class="terminal"><div class="terminal-label"><span>Node.js 22+</span>${copyButton(c, cmd.try)}</div>${code(cmd.try)}</div>
  </div></section>`;
}

function productPage(view) {
  const { c, facts, title, startLink, demoAnchor, badge } = view;
  const install = `npm install -g github:tombelieber/app-canvas#v${facts.version}`;
  const installHtml = `npm install -g <span class="cli-pkg">github:tombelieber/app-canvas#v${facts.version}</span>`;
  return `<div class="container product-intro">
    <div class="hero"><h1>${e(title).replace(/\n/g, "<br>")}</h1><p class="deck">${e(c.description)}</p>
      <div class="hero-actions">${demoAnchor("button primary", play)}
        <div class="cli-pill"><span class="cli-prompt" aria-hidden="true">$</span><code>${installHtml}</code>${copyButton(c, install)}</div>
        <a class="button" data-action="start" href="${startLink}">${e(c.start)}</a>
      </div>
      <p class="hero-meta"><span>${e(c.freeLabel)}</span>${badge}</p>
    </div>
    ${showcase(view)}
  </div>
  ${journey(view)}${compare(c)}${entryPoints(view)}${setup(view)}`;
}

function editorialPage(view, page, image) {
  const { c, title, demoAnchor, badge, summary, overview, cmd, facts } = view;
  const release = page === "release";
  const story = `<section class="story"><h2>${e(c.storyTitle)}</h2>${c.story.map(paragraph => `<p>${e(paragraph)}</p>`).join("")}</section>`;
  const features = `<section class="workflow" id="workflow"><h2>${e(c.tour)}</h2><dl class="features">${c.features.map(([heading, body]) => `<div><dt>${e(heading)}</dt><dd>${e(body)}</dd></div>`).join("")}</dl></section>`;
  const visuals = release ? `${overview}${features}${image("flow", c.flowAlt, c.flowCaption)}${image("playback", c.playbackAlt, c.playbackCaption)}` : overview;
  return `<div class="container editorial">
    <div class="page-header"><h1>${e(title)}</h1><p class="deck">${e(c.description)}</p>
      <div class="page-actions">${demoAnchor("button primary", play)}${badge}</div>
    </div>
    ${summary}${release ? story : ""}${release ? visuals : ""}${walkthrough(c, cmd, facts)}${release ? "" : visuals}
  </div>`;
}

function header(locale, page, c, languageLinks) {
  const current = name => page === name ? ' aria-current="page"' : "";
  return `<header class="site-header"><div class="container header-inner">
    ${brand(locale)}<nav class="primary-nav" aria-label="Agent Canvas"><a data-action="start" href="${pagePath(locale, "start")}"${current("start")}>${e(c.start)}</a><a data-action="release" href="${pagePath(locale, "release")}"${current("release")}>${e(c.release)}</a><a data-action="github" href="${repository}">GitHub ${arrow}</a></nav>
    <details class="languages"><summary>${e(c.name)} ${chevron}</summary><nav aria-label="${e(c.languages)}">${languageLinks}</nav></details>
  </div></header>`;
}

function footer(locale, c, facts, languageLinks) {
  return `<footer class="site-footer"><div class="container">
    <div class="footer-top">${brand(locale)}<p>MIT · ${e(c.versionLabel)} v${facts.version}</p><nav><a data-action="github" href="${repository}">${e(c.source)}</a><a href="${repository}/blob/v${facts.version}/AGENT_GUIDE.md">${e(c.docsLabel)}</a><a href="${repository}/blob/main/docs/support.md">Support</a><a href="${technicalArticle}">${e(c.technical)}</a><a data-action="privacy" href="#privacy">Privacy</a><a href="${publicSiteUrl}llms.txt">llms.txt</a></nav></div>
    <nav class="locale-footer" aria-label="${e(c.languages)}">${languageLinks}</nav>
  </div></footer>`;
}

export function renderPage(locale, page, { locales, facts }) {
  const c = locales[locale], t = value => text(value, facts), cmd = commands(facts, locale);
  const title = page === "start" ? c.guideTitle : page === "release" ? c.storyTitle : c.title;
  const overviewAsset = demoAssetForLocale(locale, "overview");
  const shareImage = overviewAsset ? `${assets}${overviewAsset.asset}` : undefined;
  const meta = seoMetadata({ siteUrl: publicSiteUrl, url: pageUrl(locale, page), locale, page, title,
    description: c.description, version: facts.version, image: shareImage, repository, steps: c.steps });
  const alternateLinks = languages.map(lang => `<link rel="alternate" hreflang="${lang}" href="${pageUrl(lang, page)}">`).join("\n");
  const languageLinks = languages.map(lang => `<a lang="${lang}" hreflang="${lang}" href="${pagePath(lang, page)}"${lang === locale ? ' aria-current="page"' : ""}>${e(locales[lang].name)}</a>`).join("");
  const image = (kind, alt, caption) => productImage(locale, kind, alt, t(caption), page === "product" && kind === "overview");
  const summary = `<section class="summary" aria-labelledby="tldr"><h2 id="tldr">${e(c.summary)}</h2>${list(c.tldr.map(t))}</section>`;
  const demoLink = demoUrlForLocale(locale), demoLocale = demoLocaleForLocale(locale);
  const demoAttrs = `data-action="demo" data-demo-locale="${demoLocale}"`;
  const demoAnchor = (className, mark) => `<a class="${className}" ${demoAttrs} href="${e(demoLink)}">${mark === play ? play : ""}${e(c.demo)}${mark === arrow ? arrow : ""}</a>`;
  const badge = `<span class="demo-language" data-demo-locale="${demoLocale}">${e(demoLanguageBadge(locale))}</span>`;
  const view = { locale, c, t, cmd, facts, title, demoLink, demoAttrs, demoAnchor, badge, summary, startLink: pagePath(locale, "start"),
    overview: image("overview", c.overviewAlt, c.overviewCaption), reference: image("reference", c.referenceAlt, c.referenceCaption) };
  const main = page === "product" ? productPage(view) : editorialPage(view, page, image);
  const limits = `<section class="limits"><h2>${e(c.limitsTitle)}</h2>${list(c.limits)}</section>`;
  const faq = `<section class="faq" aria-labelledby="faq-title"><h2 id="faq-title">${e(c.faqTitle)}</h2>${c.faq.map(([question, answer]) => `<details><summary>${e(question)}${plus}</summary><p>${e(answer)}</p></details>`).join("")}</section>`;
  return `<!doctype html>
<html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(meta.title)}</title><meta name="description" content="${e(meta.description)}"><meta name="theme-color" content="#ffffff"><link rel="canonical" href="${meta.url}">${alternateLinks}<link rel="alternate" hreflang="x-default" href="${pageUrl("en", page)}"><meta property="og:type" content="${page === "release" ? "article" : "website"}"><meta property="og:title" content="${e(meta.title)}"><meta property="og:description" content="${e(meta.description)}"><meta property="og:url" content="${meta.url}"><meta property="og:site_name" content="Agent Canvas">${shareImage ? `<meta property="og:image" content="${shareImage}"><meta property="og:image:alt" content="${e(c.overviewAlt)}">` : ""}<meta name="twitter:card" content="${shareImage ? "summary_large_image" : "summary"}"><meta name="twitter:title" content="${e(meta.title)}"><meta name="twitter:description" content="${e(meta.description)}">${shareImage ? `<meta name="twitter:image" content="${shareImage}"><meta name="twitter:image:alt" content="${e(c.overviewAlt)}">` : ""}<link rel="icon" href="${localAssets}icon.svg"><link rel="stylesheet" href="${localAssets}launch.css"><link rel="sitemap" href="${publicSiteUrl}sitemap.xml"><script type="application/ld+json">${json(meta.structuredData)}</script></head>
<body data-page="${page}" data-version="${facts.version}" data-locale="${locale}"><a class="skip" href="#main">${e(c.skip)}</a>
${header(locale, page, c, languageLinks)}
<main id="main">${main}<div class="container closing">${limits}${faq}<div class="secondary-services">${cloudSection(locale, e, facts.version, { includeWaitlist: page === "release" })}</div></div></main>
${footer(locale, c, facts, languageLinks)}
<script type="module" src="${localAssets}interactive.js"></script>
<script type="module" src="${localAssets}analytics.js" data-endpoint="https://app-canvas-services.vickyai-tech.workers.dev/capture"></script>${page === "release" ? `<script type="module" src="${localAssets}cloud.js"></script>` : ""}</body></html>`;
}
