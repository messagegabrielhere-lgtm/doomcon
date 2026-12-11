// The refresh bar and the financial disclosure, on every page.
//
// A last pass over the built HTML: whatever wrote a page (a template, a
// standalone page in site/static, a module on its own track), it gets the same
// small "Updated <date> · Refresh" control and the same disclosure, so neither
// depends on every template remembering to include them.
//
// The date is when the page's data was generated. A page that loads live data
// in the browser (the arena, the scanner) updates it by dispatching
//   window.dispatchEvent(new CustomEvent('site:data', { detail: { at } }))
// and can take over the button by defining window.siteRefresh = async () => {}.
// Otherwise Refresh reloads the page past any cached copy.

import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CANONICAL_URL } from './brand.mjs';
import { XCOMPOSE_JS } from './xcompose.mjs';
import { strip as nlStrip, STRIP_MARK as NL_STRIP_MARK } from './templates/subscribePage.mjs';
import { on as mzOn, sponsorLine, adSlot, AD_PAGES, MZ_CSS, MONETIZE, gtagHead, ahrefsHead, CONSENT_JS } from './monetize.mjs';
import { HEADER_MARK, NAV_JS_PATH, headerHtml, relatedHtml, navJs } from './siteheader.mjs';
import { securityHeadMeta, hasSecurityMeta } from './security.mjs';
const BASE = new URL(CANONICAL_URL).pathname.replace(/\/$/, '');

const MARK = 'data-sitebar';
// Pages meant to be embedded in other sites keep their own chrome.
const SKIP = new Set(['embed.html']);

export const DISCLOSURE = 'Not financial advice. We are not financial advisors, brokers, or a registered investment adviser, and nothing on this site is investment, financial, legal, tax or trading advice, or a recommendation to buy, sell or hold any stock, crypto asset or other instrument. Stock picks, signals, scores and AI trades shown here are automated, simulated or hypothetical, for information and entertainment only. Past and simulated performance does not predict future results, and trading can lose money, including more than you expect. Do your own research and talk to a licensed financial professional before you invest. As an Amazon Associate, SIREN earns from qualifying purchases; paid links are labelled. Full terms, privacy and disclosures: /terms.html, /privacy.html, /disclosures.html.';

export function sitebar(asOf, { level = 4, rel = '', intro = {}, newsAt = '' } = {}) {
  const introFile = (intro && intro[rel]) || 'siren-explainer';
  const introLabel = introFile === 'siren-explainer' ? 'WHAT IS SIREN?' : ({ 'siren-tally': 'MEET TALLY', 'siren-skynet': 'SKYNET STATUS', 'siren-si-ready': 'READY FOR SI?', 'siren-ai-proof-job': 'AI-PROOF YOUR JOB', 'siren-supply-drop': 'SUPPLY DROP', 'siren-road-to-si': 'THE ROAD TO SI' })[introFile] || 'SIREN';
  const at = Number.isFinite(Date.parse(asOf)) ? Date.parse(asOf) : Date.now();
  const newsMs = Number.isFinite(Date.parse(newsAt)) ? Date.parse(newsAt) : 0;
  return `
<div id="sitebar" ${MARK} data-at="${at}" data-news="${newsMs}" role="region" aria-label="Page freshness">
<style>
#sitebar{position:fixed;right:12px;bottom:12px;z-index:9999;display:flex;align-items:center;gap:8px;padding:5px 6px 5px 12px;border-radius:999px;background:rgba(255,255,255,.94);color:#1b2230;border:1px solid rgba(0,0,0,.14);box-shadow:0 4px 18px rgba(0,0,0,.14);font:500 12px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;backdrop-filter:blur(6px)}
#sitebar button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;background:#1b2230;color:#fff;font:600 12px/1 system-ui,-apple-system,"Segoe UI",sans-serif}
#sitebar button.due{background:#b45309;color:#fff}
#sitebar button:focus-visible{outline:2px solid #e2a03b;outline-offset:2px}
#sitebar button[aria-busy=true] svg{animation:sitebar-spin .8s linear infinite}
#sitebar time{white-space:nowrap;display:inline;font:inherit;color:inherit;letter-spacing:normal;margin:0;padding:0}
#sitebar .sb-fresh{white-space:nowrap;display:inline-flex;align-items:center;gap:4px;line-height:1.2}#sitebar .sb-fresh .dot{margin-right:1px}#sitebar .sb-fresh b{font-weight:700;color:#15803d}#sitebar .sb-score{opacity:.75}
#sitebar .dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#16a34a;margin-right:5px;vertical-align:1px;box-shadow:0 0 0 0 rgba(22,163,74,.5);animation:sb-live 2s infinite}
@keyframes sb-live{70%{box-shadow:0 0 0 6px rgba(22,163,74,0)}100%{box-shadow:0 0 0 0 rgba(22,163,74,0)}}
@media (prefers-reduced-motion:reduce){#sitebar .dot{animation:none}}
#sitebar.stale .dot{background:#d97706;animation:none}
#sitebar .fb{all:unset;cursor:pointer;color:inherit;opacity:.8;text-decoration:underline;text-underline-offset:2px;white-space:nowrap;font:600 12px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif}#sitebar .fb:hover{opacity:1}#sitebar .fb:focus-visible{outline:2px solid #e2a03b;outline-offset:2px}
#sitebar .ago{opacity:.65}#sitebar .kofi{color:#1d4ed8;opacity:1;text-decoration:none}@media (max-width:440px){#sitebar a.fb.kofi{display:none}}
#sitebar button.rad{background:transparent;color:inherit;border:1px solid currentColor;padding:4px 9px;opacity:.85}#sitebar button.st{padding:4px 7px}#sitebar button.rad[aria-pressed=true]{background:#56B0E0;border-color:#56B0E0;color:#000;opacity:1}
#siren-intro{position:fixed;left:12px;bottom:12px;z-index:9998;max-width:min(300px,calc(100vw - 24px));border-radius:8px;overflow:hidden;background:#000;border:1px solid #232C3B;box-shadow:0 10px 30px rgba(0,0,0,.5)}
#siren-intro video{display:block;width:100%;height:auto}
#siren-intro .bar{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;font:600 11px/1 system-ui,sans-serif;color:#AEB7C3;letter-spacing:.06em}
#siren-intro button{all:unset;cursor:pointer;padding:4px 8px;border-radius:4px;color:#E6EAF0}#siren-intro button:hover{background:#1b2230}#siren-intro button:focus-visible{outline:2px solid #e2a03b;outline-offset:2px}
#siren-intro.chip{width:auto;background:rgba(0,0,0,.92)}
#siren-intro.chip video{display:none}
#siren-intro.playing{width:240px}
/* Phones: a small picture docked bottom-right, just above the freshness bar and the guide button
   (their offset comes from --sb-off, set by lift() below), so it never covers the header, the level
   or the score at the top of the page. */
@media (max-width:560px){#siren-intro.playing{width:140px;left:auto;right:8px;top:auto;bottom:calc(var(--sb-off,10px) + 54px)}#siren-intro.chip{left:auto;right:8px;top:auto;bottom:calc(var(--sb-off,10px) + 54px)}#siren-intro .bar{padding:2px 4px}#siren-intro.playing .bar>span:first-child{display:none}#siren-intro.playing .bar>span:last-child{display:flex;width:100%;justify-content:space-between}#siren-intro button{min-height:44px;display:inline-flex;align-items:center;touch-action:manipulation}}
@keyframes sitebar-spin{to{transform:rotate(360deg)}}
@media (prefers-color-scheme:dark){#sitebar{background:rgba(20,24,32,.94);color:#e6e9ef;border-color:rgba(255,255,255,.16)}#sitebar button{background:#e6e9ef;color:#141820}#sitebar .kofi{color:#93b8f5}}
/* The site is dark by design (html[data-theme=dark]); the bar matches it whatever the OS scheme, so a light-mode phone no longer gets a white pill on a black page. */
html[data-theme="dark"] #sitebar{background:rgba(20,24,32,.94);color:#e6e9ef;border-color:rgba(255,255,255,.16)}html[data-theme="dark"] #sitebar button{background:#e6e9ef;color:#141820}html[data-theme="dark"] #sitebar .kofi{color:#93b8f5}
/* Phones: the bar sits left and the round Talk to Tally button (media/guide.mjs) takes the same row on
   the right, so the two never stack on each other or on the reading. */
@media (max-width:560px){#sitebar{left:8px;right:auto;bottom:calc(10px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 68px)}#sitebar .ago{display:none}#sitebar button{min-height:44px;box-sizing:border-box;touch-action:manipulation}#sitebar .fb{display:inline-flex;align-items:center;min-height:44px;touch-action:manipulation}}
@media (max-width:360px){#sitebar #sitebar-x{display:none}}
@media (max-width:440px){#sitebar{gap:6px;padding:3px 3px 3px 10px;max-width:calc(100vw - 68px)}#sitebar>span:first-of-type{display:none}#sitebar button{padding:8px 10px}}
#sitebar{transition:transform .25s ease,opacity .25s ease}
/* Tucked while the reader scrolls down so the pill never sits on the text; back on scroll-up, at the end, or (desktop only) when there is news. */
#sitebar.tuck{transform:translateY(calc(100% + 24px));opacity:0;pointer-events:none}
html.sb-tuck #siren-intro.chip{opacity:0;pointer-events:none}#siren-intro.chip{transition:opacity .25s ease}
@media (prefers-reduced-motion:reduce){#sitebar{transition:none}}
@media print{#sitebar{display:none}}
.site-disclosure{max-width:72ch;margin:28px auto 72px;padding:12px 16px;font:400 12px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;opacity:.8;border-top:1px solid rgba(127,127,127,.3)}
.site-disclosure b{font-weight:600}
#site-em{display:none;position:static;align-items:center;gap:10px;flex-wrap:wrap;padding:5px 16px;background:#1a0707;color:#FECACA;border-bottom:1px solid #3f1212;border-left:4px solid #ef4444;font:600 12px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif}
#site-em.on{display:flex}
#site-em[data-level="3"]{border-left-color:#f59e0b;background:#171004;color:#FDE68A}
#site-em a{color:inherit;text-decoration:underline;text-underline-offset:2px;font-weight:700}
#site-em .x{all:unset;cursor:pointer;margin-left:8px;opacity:.85;padding:2px 6px}
#site-em .xp{border:1px solid currentColor;border-radius:3px;font-weight:600;opacity:1}
#site-em .x:hover{opacity:1}
body.site-em-pad{padding-top:40px}
@media print{#site-em{display:none}}
</style>
<div id="site-em" ${MARK} role="status" aria-live="polite" hidden><span id="site-em-txt"></span><a id="site-em-go" href="${BASE}/dispatch.html">Open Dispatch</a><button type="button" class="x xp" id="site-em-xp" data-xpost="alert" data-x-url="${CANONICAL_URL}/dispatch.html" aria-label="Post this alert to X">𝕏 Post</button><button type="button" class="x" id="site-em-x" aria-label="Dismiss">✕</button></div>
<span class="sb-fresh" title="News is checked every minute and Dispatch alerts refresh through the hour, so both are live. The SIREN score is recalculated once an hour from every source."><i class="dot" aria-hidden="true"></i><b>News &amp; alerts live</b> · news <span id="sitebar-news">–</span> · <span class="sb-score">SIREN score <time id="sitebar-at"></time> (hourly)</span></span>
<a class="fb" id="sitebar-fb" href="${CANONICAL_URL}/feedback.html" title="Report a problem or send feedback">Feedback</a>
${MONETIZE.tips && MONETIZE.tips.url ? `<a class="fb kofi" href="${MONETIZE.tips.url}" target="_blank" rel="noopener" title="${MONETIZE.tips.label}">☕ Support</a>` : ''}<a class="fb" id="sitebar-x" href="https://x.com/intent/post?via=SIRENutf6" target="_blank" rel="noopener" title="Post this page on X">𝕏 Post</a>
<button type="button" class="rad" data-siren-radio data-level="${level}" aria-pressed="false" title="Turn SIREN Radio on">♪ OFF</button><button type="button" class="rad st" data-siren-station="" aria-label="Next radio station" title="Next station (9 stations)">📻</button>
<button type="button" id="sitebar-btn" aria-label="Refresh this page's data"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg><span id="sitebar-lbl">Refresh</span></button>
<script>${XCOMPOSE_JS}</script>
<script>
(function(){
  var bar = document.getElementById("sitebar"), at = +bar.dataset.at;
  var phone = !!(window.matchMedia && matchMedia("(max-width:560px)").matches);
  var tEl = document.getElementById("sitebar-at"), agoEl = document.getElementById("sitebar-ago"), btn = document.getElementById("sitebar-btn");
  function ago(ms){ var m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; }
  var newsEl = document.getElementById("sitebar-news"), liveNews = +bar.dataset.news || 0;
  function paint(){
    var d = new Date(at);
    tEl.dateTime = d.toISOString();
    tEl.textContent = ago(at);
    tEl.title = "SIREN score computed " + d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + ". The score updates hourly; news and alerts are live.";
    if (newsEl) { newsEl.textContent = liveNews ? ago(liveNews) : "–"; }
    // Amber when the hourly reading is overdue (GitHub sometimes runs late).
    bar.classList.toggle("stale", Date.now() - at > 90 * 60000);
  }
  var fb = document.getElementById("sitebar-fb"); if (fb) fb.href += "?page=" + encodeURIComponent(location.href.split("#")[0]);
  // Post this page on X: its own title and canonical address.
  var xl = document.getElementById("sitebar-x");
  if (xl) {
    var can = document.querySelector('link[rel=canonical]'), u = (can && can.href) || location.href.split("#")[0];
    var t = (document.querySelector('meta[property="og:title"]') || {}).content || document.title;
    xl.href = "https://x.com/intent/post?text=" + encodeURIComponent(t) + "&url=" + encodeURIComponent(u) + "&via=SIRENutf6";
  }
  // THE INTRO. Plays silently in a corner, once per visit; never on the homepage (it already embeds the
  // explainer), never on clips/videos/radio, skipped for reduced-motion.
  (function intro(){
    try {
      var ik = "siren:intro:${introFile}";
      var path = location.pathname.replace(/\\/+$/, "") || "/";
      // Homepage already embeds the explainer with preload=none — no corner chip.
      if (document.getElementById("v2-video") || document.querySelector("section.v2-video")) return;
      if (path === "${BASE}" || /\\/(index\\.html)?$/.test(path)) return;
      if (/(elon|videos|radio)\\.html$/.test(path) || sessionStorage.getItem(ik)) return;
      // Offer the intro once a week, not on every page of every visit.
      var seen = +localStorage.getItem("siren:intro:seen") || 0;
      if (Date.now() - seen < 7 * 864e5) return;
      localStorage.setItem("siren:intro:seen", String(Date.now()));
    } catch (e) { return; }
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var m = "${BASE}/media/${introFile}";
    var box = document.createElement("div");
    box.id = "siren-intro";
    box.className = "chip";
    box.setAttribute("role", "complementary");
    box.setAttribute("aria-label", "Intro video");
    box.innerHTML = '<div class="bar"><button type="button" data-a="play" aria-label="Play intro video">${introLabel} ▶</button><button type="button" data-a="x" aria-label="Dismiss intro">✕</button></div>';
    document.body.appendChild(box);
    var close = function(){
      try { sessionStorage.setItem("siren:intro:${introFile}", "1"); } catch (e) {}
      var v = box.querySelector("video");
      if (v) try { v.pause(); } catch (e) {}
      box.remove();
    };
    box.addEventListener("click", function(e){
      var a = e.target.getAttribute && e.target.getAttribute("data-a");
      if (a === "x") { close(); return; }
      if (a !== "play" && a !== "snd") return;
      if (a === "snd") {
        var v0 = box.querySelector("video");
        if (!v0) return;
        v0.muted = !v0.muted;
        e.target.textContent = v0.muted ? "🔊 Sound" : "🔇 Mute";
        if (v0.paused) v0.play();
        return;
      }
      if (box.querySelector("video")) return;
      box.className = "playing";
      box.innerHTML = '<video muted playsinline preload="metadata" poster="' + m + '-poster.jpg" controls><source src="' + m + '.webm" type="video/webm"><source src="' + m + '.mp4" type="video/mp4"></video>'
        + '<div class="bar"><span>${introLabel}</span><span><button type="button" data-a="snd" aria-label="Turn sound on">🔊 Sound</button><button type="button" data-a="x" aria-label="Close intro">✕</button></span></div>';
      var v = box.querySelector("video");
      v.addEventListener("ended", function(){ setTimeout(close, 1200); });
      var p = v.play(); if (p && p.catch) p.catch(function(){});
    });
    // The owner's call: the page's intro plays by itself, silently, once per
    // visit (the chip above stays as the fallback if the browser blocks it).
    // Phones keep it as a small chip: an autoplaying picture there covered the
    // page under the bar and the Talk to Tally button (2026-10-22).
    var phone = window.matchMedia && matchMedia("(max-width:560px)").matches;
    var pb = box.querySelector('[data-a="play"]'); if (pb && !phone) pb.click();
  })();
  // OUTSIDE LINKS OPEN IN A NEW TAB, so a visitor who follows a story, a clip
  // or a market comes back to SIREN instead of losing it. Same-site links
  // stay in the tab. Runs on links added later too (clicks are delegated).
  document.addEventListener("click", function(e){
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || a.target || a.hasAttribute("download") || e.defaultPrevented) return;
    var u; try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (!/^https?:$/.test(u.protocol) || u.host === location.host) return;
    a.target = "_blank"; var r = (a.rel || "").split(/\s+/); if (r.indexOf("noopener") < 0) r.push("noopener"); a.rel = r.join(" ").trim();
  }, true);
  window.addEventListener("site:data", function(e){ var t = +(e.detail && e.detail.at); if (t > 0) { at = t; paint(); } });
  btn.addEventListener("click", function(){
    if (typeof window.siteRefresh === "function") {
      btn.setAttribute("aria-busy", "true");
      Promise.resolve().then(window.siteRefresh).catch(function(){}).then(function(){ btn.removeAttribute("aria-busy"); });
    } else {
      var u = new URL(location.href); u.searchParams.set("r", Date.now().toString(36)); location.replace(u.toString());
    }
  });
  // Sit above any bar the page pins to the bottom (a mobile tab bar, a cookie note).
  function lift(){
    var off = 12, seen = [];
    [0.5, 0.1, 0.9].forEach(function(f){
      document.elementsFromPoint(innerWidth * f, innerHeight - 3).forEach(function(el){
        for (var n = el; n && n !== document.body; n = n.parentElement) {
          if (n === bar || seen.indexOf(n) >= 0) break;
          var ps = getComputedStyle(n).position;
          if (ps === "fixed" || ps === "sticky") { seen.push(n); var r = n.getBoundingClientRect(); if (r.bottom >= innerHeight - 4 && r.height < innerHeight / 2) off = Math.max(off, innerHeight - r.top + 8); break; }
        }
      });
    });
    bar.style.bottom = off + "px";
    // The guide button and the intro read this so they line up with the bar instead of stacking on it.
    try { document.documentElement.style.setProperty("--sb-off", off + "px"); } catch (e) {}
  }
  // A page left open should hear about a newer newsroom or a newer reading
  // within a minute. Same-origin JSON only. The button label changes; the
  // page does not reload until the reader asks, because a reload mid-paragraph
  // is worse than a minute of staleness.
  var newsAt = +bar.dataset.news || 0;
  var api = "${BASE}";
  function flag(label){
    var lbl = document.getElementById("sitebar-lbl");
    if (!lbl || btn.classList.contains("due")) return;
    lbl.textContent = label;
    btn.classList.add("due");
    // Phones: the new label waits for the reader's next scroll up. Popping the
    // bar up here pinned it over the reading on nearly every inner page, since
    // the newsroom moves every few minutes (2026-12-11).
    if (!phone) { bar.classList.remove("tuck"); document.documentElement.classList.remove("sb-tuck"); }
    btn.setAttribute("aria-label", label + ". Refresh this page.");
  }
  function watch(){
    if (document.hidden || !window.fetch) return;
    fetch(api + "/api/fresh.json?m=" + Math.floor(Date.now() / 60000), { cache: "no-store" }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
      if (!j) return;
      var ns = j.news && Date.parse(j.news);
      var st = j.state && Date.parse(j.state);
      if (ns && ns > liveNews) { liveNews = ns; paint(); }
      if (newsAt > 0 && ns && ns > newsAt + 1500) flag("New stories");
      else if (st && st > at + 1500) flag("New reading");
    }).catch(function(){});
  }
  setInterval(watch, 60000); setTimeout(watch, 4000);
  document.addEventListener("visibilitychange", function(){ if (!document.hidden) watch(); });
  paint(); setInterval(paint, 60000);
  // First measure after load, in a frame: lift() reads layout, and running it
  // mid-parse forced a full style and layout pass (~200 ms on a big page, phone).
  addEventListener("resize", lift); addEventListener("load", function(){ requestAnimationFrame(lift); }); setTimeout(lift, 1500);
  // Phones start with it tucked: the first screen is the reading and the
  // signup, and the tab bar already sits at the bottom. A scroll up brings it.
  var lastY = scrollY, tucked = phone && !btn.classList.contains("due");
  if (tucked) { bar.classList.add("tuck"); document.documentElement.classList.add("sb-tuck"); }
  addEventListener("scroll", function(){
    var y = scrollY, d = y - lastY;
    if (Math.abs(d) < 8) return;
    var atEnd = innerHeight + y >= document.documentElement.scrollHeight - 48;
    var t = d > 0 && y > 160 && !atEnd && (phone || !btn.classList.contains("due"));
    if (t !== tucked) { tucked = t; bar.classList.toggle("tuck", t); document.documentElement.classList.toggle("sb-tuck", t); }
    lastY = y;
  }, { passive: true });

  // Dispatch emergency mark: poll the orphan dispatch-data branch. Quiet when
  // CLEAR. Dismiss lasts one session so a visitor can keep reading.
  (function emergencyMark(){
    var el = document.getElementById("site-em"), txt = document.getElementById("site-em-txt");
    var go = document.getElementById("site-em-go"), x = document.getElementById("site-em-x");
    if (!el || !txt) return;
    var KEY = "siren:em-dismiss";
    function hide(){ el.classList.remove("on"); el.hidden = true; }
    // A thin strip under the header, in the page flow: it never floats over
    // the reading, the footer bar or the score. Site-wide only for the most
    // severe level; WATCH-level marks stay on the Dispatch page. Dismiss is
    // remembered per alert, so the same one never comes back.
    var onDispatch = /dispatch\.html$/.test(location.pathname);
    // Dispatch carries its own, fuller banner: never stack a second one there.
    if (onDispatch) { hide(); return; }
    function show(em){
      var id = (em.primary && (em.primary.id || em.primary.event)) || em.as_of || "1";
      try { if (localStorage.getItem(KEY) === id) return; } catch (e) {}
      if (!onDispatch && Number(em.level || 2) > 2) return;
      var label = em.label || "ALERT";
      var head = (em.primary && (em.primary.event || em.primary.headline)) || "Active emergency trigger";
      txt.textContent = "⚠ " + label + " · " + head;
      var xp = document.getElementById("site-em-xp"); if (xp) { xp.setAttribute("data-x-title", label + ": " + ((em.primary && em.primary.headline) || head)); xp.setAttribute("data-x-src", ((em.primary && em.primary.system) || "dispatch").toUpperCase()); }
      el.dataset.level = String(em.level || 2);
      el.dataset.as = id;
      var hdr = document.querySelector("header.sh, .sh") || document.querySelector("header");
      if (hdr && el.previousElementSibling !== hdr && hdr.parentNode) hdr.parentNode.insertBefore(el, hdr.nextSibling);
      el.classList.add("on"); el.hidden = false;
    }
    if (x) x.addEventListener("click", function(){
      try { localStorage.setItem(KEY, el.dataset.as || "1"); } catch (e) {}
      hide();
    });
    // Two sources, merged: the Dispatch snapshot (every few minutes, all
    // systems) and USGS read straight from this browser every minute, so a
    // great quake shows here within about a minute of USGS posting it.
    var snapEm = null, liveEm = null;
    function render(){
      var em = snapEm && snapEm.active ? snapEm : null;
      if (liveEm && (!em || Number(liveEm.level) < Number(em.level || 3) || (em.primary && em.primary.id !== liveEm.primary.id && liveEm.primary.t > (em.primary.t || 0) && Number(liveEm.level) <= Number(em.level || 3)))) em = liveEm;
      if (!em) { hide(); return; }
      show(em);
    }
    function poll(){
      if (document.hidden) return;
      var u = "https://raw.githubusercontent.com/messagegabrielhere-lgtm/doomcon/dispatch-data/emergency.json?m=" + Math.floor(Date.now() / 120000);
      fetch(u, { cache: "no-store" }).then(function(r){ return r.ok ? r.json() : null; }).then(function(em){ snapEm = em; render(); }).catch(function(){});
    }
    function quakes(){
      if (document.hidden) return;
      fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson", { cache: "no-store" }).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){
        if (!j || !j.features) return;
        var best = null;
        j.features.forEach(function(f){
          var p = f.properties || {}, m = +p.mag, age = (Date.now() - p.time) / 3600e3;
          // M7+ within a day, M6.5+ within six hours.
          if (!(m >= 7 && age <= 24) && !(m >= 6.5 && age <= 6)) return;
          if (!best || m > best.m || (m === best.m && p.time > best.p.time)) best = { m: m, p: p, f: f };
        });
        if (!best) { liveEm = null; render(); return; }
        var c = (best.f.geometry && best.f.geometry.coordinates) || [];
        liveEm = { active: true, level: best.m >= 7 ? 1 : 2, label: best.m >= 7 ? "EMERGENCY" : "ALERT", count: 1,
          primary: { id: "usgs:" + best.f.id, system: "usgs", event: "M" + best.m.toFixed(1) + " earthquake", severity: best.m >= 7 ? "Extreme" : "Severe", headline: best.p.title, area: best.p.place, lon: c[0], lat: c[1], t: best.p.time } };
        render();
      }).catch(function(){});
    }
    poll(); setInterval(poll, 120000);
    quakes(); setInterval(quakes, 60000);
    document.addEventListener("visibilitychange", function(){ if (!document.hidden) { poll(); quakes(); } });
  })();
})();
</script>
</div>`;
}

export const disclosureHtml = () => `\n<aside class="site-disclosure" ${MARK} role="note"><b>Disclosure:</b> ${DISCLOSURE}</aside>`;

// Add the bar and, unless the page carries its own, the disclosure.
export function stamp(html, asOf, rel = '') {
  // data-siren-stub: archived-story stubs (site/itemStub.mjs) stay ~1.5 KB.
  if (html.includes(MARK) || html.includes('data-siren-stub') || !/<\/body>/i.test(html)) return html;
  const own = html.includes('class="legal-note"');
  // Monetisation, all off until site/monetize.mjs has an ID: one async ad on
  // long reading pages, and the sponsor's line on every page.
  const ad = AD_PAGES.has(rel) ? adSlot() : '';
  const sp = mzOn.sponsor() ? `\n<p class="site-sponsor" ${MARK} style="max-width:72ch;margin:0 auto;padding:0 16px;text-align:center">${sponsorLine(`${CANONICAL_URL}/sponsor.html`, { house: false })}</p>` : '';
  const css = ad || sp ? MZ_CSS : '';
  const gc = MONETIZE.analytics && MONETIZE.analytics.goatcounter;
  const analytics = gc ? `\n<script data-goatcounter="https://${gc}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>` : '';
  const ga = gtagHead();
  const consent = ga ? `\n<script>${CONSENT_JS}</script>` : '';
  const radio = `\n<script src="${BASE}/media/radio.js" defer></script>\n<script type="module" src="${BASE}/media/guide.mjs"></script>`;
  let out = withHeader(html, rel);
  // Browser security meta (CSP + referrer). Layout pages already carry it;
  // static apps in site/static/ get it here so every shipped HTML file has
  // the same baseline. GitHub Pages cannot set these as HTTP headers.
  if (!hasSecurityMeta(out) && /<\/head>/i.test(out)) {
    out = out.replace(/<\/head>/i, `${securityHeadMeta()}\n</head>`);
  }
  // Google's gtag docs put the loader in <head>; stamp every built page once.
  if (ga && /<\/head>/i.test(out) && !out.includes('googletagmanager.com/gtag/js')) {
    out = out.replace(/<\/head>/i, `${ga}\n</head>`);
  }
  // Ahrefs Web Analytics (cookieless), once per page, in <head> as Ahrefs asks.
  const ah = ahrefsHead();
  if (ah && /<\/head>/i.test(out) && !out.includes('analytics.ahrefs.com/analytics.js')) {
    out = out.replace(/<\/head>/i, `${ah}\n</head>`);
  }
  // "You are here" and related rooms sit above the page's own foot (the
  // prev/next strip, the footer or the legal line), or else above the disclosure.
  const rooms = stampOpts.rooms || [];
  const rel2 = rooms.length && !out.includes(`${HEADER_MARK}-rel`) ? relatedHtml(rooms, rel, BASE) : '';
  let tail = '';
  if (rel2) {
    const at = ['<nav class="wrap nxt"', '<footer class="foot"', '<p class="v2legal"'].map((m) => out.indexOf(m)).find((i) => i >= 0);
    if (at !== undefined) out = out.slice(0, at) + rel2.trimStart() + '\n' + out.slice(at);
    else tail = rel2;
  }
  // Email signup strip on every page except the homepage (its own box), the
  // signup page, and any page already carrying a signup form or the strip.
  const nlSkip = rel === '' || rel === 'index.html' || rel === 'classic.html' || rel === 'subscribe.html'
    || out.includes(NL_STRIP_MARK) || out.includes('class="mz-nl');
  const nlBar = nlSkip ? '' : nlStrip(BASE);
  const nav = `\n<script src="${BASE}/${NAV_JS_PATH}" defer></script>`;
  return out.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${tail}${nlBar}${css}${ad}${sp}${own ? '' : disclosureHtml()}${sitebar(asOf, { ...stampOpts, rel })}${nav}${radio}${analytics}${consent}\n</body>`);
}

// The shared header goes right after <body>, once, on any page that does not
// already carry it.
function withHeader(html, rel) {
  if (html.includes(HEADER_MARK)) return html;
  const bar = headerHtml({ rel, base: BASE, level: stampOpts.level, levelName: stampOpts.levelName, score: stampOpts.score });
  return html.replace(/<body([^>]*)>/i, (m) => `${m}\n${bar}`);
}

async function writeNavJs(outDir) {
  const { mkdir } = await import('node:fs/promises');
  await mkdir(path.join(outDir, path.dirname(NAV_JS_PATH)), { recursive: true });
  await writeFile(path.join(outDir, NAV_JS_PATH), navJs(stampOpts.rooms || [], BASE));
}
let stampOpts = {};

export async function stampAll(outDir, asOf, opts = {}) {
  stampOpts = opts;
  await writeNavJs(outDir);
  let n = 0;
  async function walk(dir) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.name.endsWith('.html') && !SKIP.has(path.relative(outDir, p))) {
        const html = await readFile(p, 'utf8');
        const out = stamp(html, asOf, path.relative(outDir, p).split(path.sep).join('/'));
        if (out !== html) { await writeFile(p, out); n++; }
      }
    }
  }
  await walk(outDir);
  return n;
}

/** Stamp only the listed absolute HTML paths (used by --only news builds). */
export async function stampFiles(files, outDir, asOf, opts = {}) {
  stampOpts = opts;
  await writeNavJs(outDir);
  let n = 0;
  for (const abs of files) {
    if (!abs.endsWith('.html')) continue;
    const rel = path.relative(outDir, abs).split(path.sep).join('/');
    if (SKIP.has(rel)) continue;
    const html = await readFile(abs, 'utf8');
    const out = stamp(html, asOf, rel);
    if (out !== html) { await writeFile(abs, out); n++; }
  }
  return n;
}
