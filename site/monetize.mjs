// site/monetize.mjs — every way the site earns, in one file, all OFF until an
// ID is filled in. Nothing here loads a script, shows a slot or changes a link
// while its value is null, so the site stays exactly as fast and clean as it
// is now. docs/MONETIZE.md says where to sign up and what to paste.
//
// SEO RULES THE CODE FOLLOWS (so earning never costs ranking):
//   - every paid link carries rel="sponsored noopener" (Google's own rule)
//   - no ad above the fold, no pop-ups, no interstitials
//   - ad scripts load async after the page, into a box with reserved height,
//     so they cannot shift the layout (Core Web Vitals CLS)
//   - one ad per page at most, and none on the homepage
//   - sponsor and affiliate lines are plain text links: crawlable, labelled

export const MONETIZE = {
  // Email newsletter. provider 'buttondown' + your Buttondown username, or
  // provider 'beehiiv' + your publication's subscribe URL.
  // Subscribers pick what they get with two Buttondown tags. The sender
  // (collector/newsletter.mjs) mails the daily brief to `daily` and level /
  // breaking alerts to `alerts`. Until a provider is set, the homepage box
  // still works: it offers the same two emails through Blogtrottr, which
  // mails the public RSS feeds (/feed-daily.xml, /feed-level.xml).
  newsletter: {
    provider: null, username: null, url: null,
    pitch: 'The daily brief: one email a day with the closing reading and the stories that moved it. Alerts: one email the hour the level changes, and on the biggest breaking stories. Free.',
    tags: { daily: 'daily', alerts: 'alerts' },
  },

  // Visitor analytics.
  //   goatcounter: site code before .goatcounter.com. Cookieless; null = off.
  //   gtag: Google Analytics 4 measurement ID (G-…). null = off. Loads on
  //   every stamped page via site/sitebar.mjs and is disclosed on /privacy.
  //   ahrefs: Ahrefs Web Analytics data-key (public, from the Ahrefs install
  //   snippet). Cookieless; null = off. Loads in <head> of every stamped page.
  analytics: { goatcounter: 'messagegabriel', gtag: 'G-93SEVYQXY3', ahrefs: 'dOTtRrGK2u3bLv86td2ZFw' },

  // Tip jar: your Buy Me a Coffee or Ko-fi page URL.
  tips: { url: 'https://ko-fi.com/I0R828E7LP', label: 'Support SIREN on Ko-fi' },

  // Monthly membership, run on Ko-fi (create the tier there at this price).
  // Perks are only what the operator actually delivers; nothing touches the number.
  membership: {
    name: 'Bunker Pass', price: '$5 a month', url: 'https://ko-fi.com/I0R828E7LP/tiers',
    perks: ['Pays the hosting, data and API bills that keep the hourly reading running', 'A monthly note from the desk on Ko-fi: what changed and what is being built', 'A vote on which room gets built next'],
  },

  // Privacy-friendly ads. provider 'ethicalads' + publisher id, or
  // provider 'carbon' + serve code and placement. Never AdSense: it needs a
  // consent banner and slows every page.
  ads: { provider: null, publisher: null, serve: null, placement: null },

  // One sponsor at a time. Shown on every page and on the homepage strip.
  // `rate` is the published price of the slot on /sponsor.html. `audience` is
  // the reach line the homepage sponsor card quotes; keep it to a number you
  // can show a buyer (GoatCounter / GA4).
  sponsor: { name: null, url: null, line: null, until: null, rate: '$50 a week', audience: '30,000+ visitors' },

  // Polymarket links on the markets strip. `ref` is your referral query string
  // from polymarket.com (Profile → Referrals), e.g. 'via=yourname'. null = plain
  // links with UTM tags only.
  // Paste the full link Polymarket's share button gives you, or just its
  // query (e.g. 'r=yourname'); everything after '?' is kept and added to
  // every polymarket.com link on the site.
  polymarket: { ref: null },

  // Paid upgrades shown in the Bunker Kit. Plain links until you add your
  // affiliate link in `aff`; then the affiliate link is used, marked sponsored.
  affiliates: [
    { id: 'incogni', name: 'Incogni', url: 'https://incogni.com/', aff: null, does: 'Asks data brokers to delete your personal data, on repeat', doom: 'Get your data out of the training set while it still matters.' },
    { id: 'deleteme', name: 'DeleteMe', url: 'https://joindeleteme.com/', aff: null, does: 'Removes your listings from people-search sites', doom: 'Unlist yourself from the internet’s phone book.' },
    { id: 'protonvpn', name: 'Proton VPN', url: 'https://protonvpn.com/', aff: null, does: 'Swiss no-logs VPN with a free tier', doom: 'Leave fewer tracks. Swiss neutrality, but for packets.' },
    { id: 'protonmail', name: 'Proton Mail', url: 'https://proton.me/mail', aff: null, does: 'End-to-end encrypted email', doom: 'Email nobody trains on.' },
    { id: 'nordvpn', name: 'NordVPN', url: 'https://nordvpn.com/', aff: null, does: 'Fast VPN with threat protection', doom: 'A tunnel the crawlers can’t see into.' },
    { id: '1password', name: '1Password', url: 'https://1password.com/', aff: null, does: 'Password manager with passkeys and breach alerts', doom: 'One vault. Not one password.' },
    { id: 'elevenlabs', name: 'ElevenLabs', url: 'https://elevenlabs.io/', aff: null, does: 'AI voice generation and dubbing', doom: 'Know your enemy: hear how good the fake voices are.' },
    { id: 'descript', name: 'Descript', url: 'https://www.descript.com/', aff: null, does: 'Edit video and podcasts by editing the transcript', doom: 'For the resistance’s video channel.' },
  ],
};

export const on = {
  newsletter: () => !!((MONETIZE.newsletter.provider === 'buttondown' && MONETIZE.newsletter.username)
    || (MONETIZE.newsletter.provider === 'beehiiv' && MONETIZE.newsletter.url)),
  tips: () => !!MONETIZE.tips.url,
  ads: () => !!((MONETIZE.ads.provider === 'ethicalads' && MONETIZE.ads.publisher)
    || (MONETIZE.ads.provider === 'carbon' && MONETIZE.ads.serve && MONETIZE.ads.placement)),
  sponsor: () => {
    const s = MONETIZE.sponsor;
    if (!s.name || !s.url) return false;
    return !s.until || Date.parse(s.until) > Date.now();
  },
};

const SITE_NAME = 'SIREN';
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "Supported by X" — or, with no sponsor, a quiet house line that sells the slot. */
export function sponsorLine(sponsorHref, { house = true } = {}) {
  const s = MONETIZE.sponsor;
  if (on.sponsor()) {
    return `<span class="mz-sp">Supported by <a href="${esc(s.url)}" rel="sponsored noopener">${esc(s.name)}</a>${s.line ? ` · ${esc(s.line)}` : ''} <a class="mz-what" href="${esc(sponsorHref)}">(sponsor)</a></span>`;
  }
  return house ? `<span class="mz-sp">This spot is open: <a href="${esc(sponsorHref)}">sponsor SIREN</a></span>` : '';
}

/** The subscribe box, or '' when no newsletter is set up. */
export function newsletterBox(privacyHref) {
  if (!on.newsletter()) return '';
  const n = MONETIZE.newsletter;
  const note = `<p class="mz-note">${esc(n.pitch)} Unsubscribe any time. <a href="${esc(privacyHref)}">Privacy</a>.</p>`;
  if (n.provider === 'buttondown') {
    return `<form class="mz-nl" action="https://buttondown.com/api/emails/embed-subscribe/${esc(n.username)}" method="post" target="_blank">
  <label for="mz-email">Get the level by email</label>
  <div><input id="mz-email" type="email" name="email" placeholder="you@example.com" required autocomplete="email"><button type="submit">SUBSCRIBE</button></div>
  ${note}
</form>`;
  }
  return `<div class="mz-nl"><label>Get the level by email</label><div><a class="mz-btn" href="${esc(n.url)}" rel="noopener">SUBSCRIBE FREE →</a></div>${note}</div>`;
}

/**
 * The homepage signup box. With Buttondown set up it is a real form whose two
 * checkboxes become subscriber tags. Without a provider it is still honest and
 * still works: two buttons that open Blogtrottr with SIREN's public feeds
 * pre-filled, so the address goes to Blogtrottr and never to SIREN.
 */
export function signupBox({ privacyHref, dailyFeedUrl, levelFeedUrl, alertsHref, id = 'nl', heading = 'GET THE SIREN BRIEF BY EMAIL' } = {}) {
  const n = MONETIZE.newsletter;
  const t = n.tags || { daily: 'daily', alerts: 'alerts' };
  const head = `<p class="mz-k">${esc(heading)}</p><p class="mz-pitch">${esc(n.pitch)}</p>`;
  if (on.newsletter() && n.provider === 'buttondown') {
    return `<form class="mz-nl mz-nl--big" id="${esc(id)}" action="https://buttondown.com/api/emails/embed-subscribe/${esc(n.username)}" method="post" target="_blank">
  ${head}
  <label class="vh" for="${esc(id)}-email">Your email address</label>
  <div class="mz-row"><input id="${esc(id)}-email" type="email" name="email" placeholder="you@example.com" required autocomplete="email"><button type="submit">SUBSCRIBE FREE →</button></div>
  <fieldset class="mz-tags"><legend class="vh">What to send</legend>
    <label><input type="checkbox" name="tag" value="${esc(t.daily)}" checked> Daily brief</label>
    <label><input type="checkbox" name="tag" value="${esc(t.alerts)}" checked> Level &amp; breaking alerts</label>
  </fieldset>
  <p class="mz-note">Sent by Buttondown. Unsubscribe in one click from any email. <a href="${esc(privacyHref)}">Privacy</a>.</p>
</form>`;
  }
  if (on.newsletter()) {
    return `<div class="mz-nl mz-nl--big" id="${esc(id)}">${head}<div class="mz-row"><a class="mz-btn" href="${esc(n.url)}" rel="noopener">SUBSCRIBE FREE →</a></div><p class="mz-note">Unsubscribe in one click from any email. <a href="${esc(privacyHref)}">Privacy</a>.</p></div>`;
  }
  // Blogtrottr has no way to pre-fill its form from a link (?url= and its own
  // field name btr_url are both ignored, checked 2026-10-21) and its form
  // needs a CAPTCHA, so a page cannot submit for the reader. The honest flow:
  // one tap copies the feed address and opens Blogtrottr; the reader pastes
  // it into "Feed URL", adds their email and picks a schedule.
  // The buttons carry the flow; the feed addresses and the step-by-step sit in
  // a fold that opens itself after a tap (see COPYFEED_JS).
  const btn = (label, url, ghost) => `<a class="mz-btn${ghost ? ' mz-btn--ghost' : ''}" href="https://blogtrottr.com/" rel="noopener" target="_blank" data-copyfeed="${esc(url)}">${esc(label)}</a>`;
  const feed = (key, url, hint) => `<label class="mz-feed"><span>Paste this whole address, starting with https://, then ${esc(hint)}</span><input id="${esc(id)}-${key}" type="text" readonly value="${esc(url)}" onfocus="this.select()"></label>`;
  return `<div class="mz-nl mz-nl--big" id="${esc(id)}">${head}
  <div class="mz-picks">${btn('EMAIL ME THE DAILY BRIEF →', dailyFeedUrl, false)}${btn('EMAIL ME LEVEL ALERTS →', levelFeedUrl, true)}</div>
  <details class="mz-how">
  <summary>How email signup works</summary>
  ${feed('daily', dailyFeedUrl, 'choose "Daily digest"')}${feed('alerts', levelFeedUrl, 'choose "As soon as possible"')}
  <p class="mz-note mz-steps" role="status">The button copies the feed address and opens Blogtrottr. There, paste it into <b>Feed URL</b> (the full address with <b>https://</b>; plain “siren.watch” is rejected as not a valid URL), add your email, pick the schedule, and press <b>Feed Me</b>. Blogtrottr emails you to confirm.</p>
  <p class="mz-note">Delivered by Blogtrottr from ${esc(SITE_NAME)}'s public feeds: your address goes to them, not to ${esc(SITE_NAME)}. Unsubscribe from any email.</p>
  </details>
  <p class="mz-note">Free. Your address goes to Blogtrottr, not ${esc(SITE_NAME)}. <a href="${esc(alertsHref)}">Other ways: RSS, Slack, in-tab</a> · <a href="${esc(privacyHref)}">Privacy</a>.</p>
  ${COPYFEED_JS}
</div>`;
}

// One listener for every signup box on the page (the guard stops a second box
// from adding a second one). Copy happens inside the click, then the link opens.
const COPYFEED_JS = `<script>(function(){if(window.__mzCopyFeed)return;window.__mzCopyFeed=1;
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-copyfeed]');if(!a)return;
var t=a.getAttribute('data-copyfeed'),box=a.closest('.mz-nl'),note=box&&box.querySelector('.mz-steps'),how=box&&box.querySelector('details.mz-how');if(how)how.open=true;
try{if(window.gtag)gtag('event','sign_up',{method:'blogtrottr',feed:/level/.test(t)?'alerts':'daily'})}catch(_){}
function done(ok){if(note)note.innerHTML=ok?'<b>Copied '+t+'</b>. In the Blogtrottr tab, paste it into <b>Feed URL</b> (keep the https://), add your email, pick the schedule, press <b>Feed Me</b>, then confirm from your inbox.':'Copy the full address shown under the button, starting with https://, and paste it into <b>Feed URL</b> on Blogtrottr.'}
function legacy(){var x=document.createElement('textarea');x.value=t;x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();var r=false;try{r=document.execCommand('copy')}catch(_){}document.body.removeChild(x);done(r)}
try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){done(true)},legacy)}else legacy()}catch(_){legacy()}
});})();</script>`;

/** The homepage "keep it running" block: membership, agent tools, the sponsor slot. */
export function supportBox({ agentToolsHref, sponsorHref, img }) {
  const m = MONETIZE.membership;
  if (!m || !m.url) return '';
  const rate = MONETIZE.sponsor.rate;
  const perks = m.perks.map((p) => `<li>${esc(p)}</li>`).join('');
  return `<section class="v2-prep v2-fund" id="support" data-sec="Support" aria-labelledby="v2-fund-h">
    <div class="v2-prep__txt">
      <p class="v2-prep__k">KEEP THE SIREN RUNNING</p>
      <h2 id="v2-fund-h">Free to read. Paid for in the open.</h2>
      <p>One person runs ${esc(SITE_NAME)}. No investors, no ad network. These three things pay for it, and none of them can move the number.</p>
    </div>
    <div class="v2-prep__cards">
      <a href="${esc(m.url)}" rel="noopener"><img src="${esc(img('px:badge'))}" width="48" height="48" alt="" loading="lazy"><b>${esc(m.name)} · ${esc(m.price)}</b><small>A monthly membership on Ko-fi.</small><ul class="v2-fund__perks">${perks}</ul></a>
      <a href="${esc(agentToolsHref)}"><img src="${esc(img('px:agentcode'))}" width="48" height="48" alt="" loading="lazy"><b>Flight Recorder</b><small>A black box for AI agent runs, sold by ${esc(SITE_NAME)} Labs. Pay by card or USDC.</small></a>
      <a href="${esc(sponsorHref)}"><img src="${esc(img('px:megaphone'))}" width="48" height="48" alt="" loading="lazy"><b>Sponsor the reading${rate ? ` · ${esc(rate)}` : ''}</b><small>${MONETIZE.sponsor.audience ? `Reach ${esc(MONETIZE.sponsor.audience)}. ` : ''}One labelled sponsor at a time. No say over the number.</small></a>
    </div>
  </section>`;
}

export function tipLink() {
  return on.tips() ? `<a class="mz-tip" href="${esc(MONETIZE.tips.url)}" rel="noopener">☕ ${esc(MONETIZE.tips.label)}</a>` : '';
}

/** Ahrefs Web Analytics tag for <head>, or '' when analytics.ahrefs is off. */
export function ahrefsHead() {
  const key = MONETIZE.analytics && MONETIZE.analytics.ahrefs;
  if (!key || !/^[A-Za-z0-9_-]+$/.test(String(key))) return '';
  return `\n<script src="https://analytics.ahrefs.com/analytics.js" data-key="${esc(key)}" async></script>`;
}

// Pages that automated browsers load in bulk (form-hunting bots). A visit
// there is counted only after a real pointer, touch, wheel or key event, so
// the bots stay out of GoatCounter, GA4 and the audience numbers built on them.
// One pointermove is not enough: Chrome, headless included, sends itself one
// at the resting cursor position after layout. The pointer has to travel.
export const HOLD_PAGES = new Set(['feedback.html']);

/** Runs before the analytics tags on a HOLD_PAGES page. */
export const HOLD_JS = `<script>window.SIREN_HOLD_PV=1;window.goatcounter={no_onload:true};(function(){var done=0,ev=['pointermove','pointerdown','touchstart','wheel','keydown'];
var px=null,py=0;function go(e){if(done||!e.isTrusted)return;
if(e.type==='pointermove'){if(px===null){px=e.clientX;py=e.clientY;return}if(Math.abs(e.clientX-px)+Math.abs(e.clientY-py)<8)return}
done=1;ev.forEach(function(e){removeEventListener(e,go,true)});
try{if(window.gtag)gtag('event','page_view')}catch(_){}
try{if(window.goatcounter&&goatcounter.count)goatcounter.count();else window.goatcounter.no_onload=false}catch(_){}}
ev.forEach(function(e){addEventListener(e,go,{capture:true,passive:true})})})();</script>`;

/** Google Analytics gtag snippet for <head>, or '' when analytics.gtag is off. */
export function gtagHead({ hold = false } = {}) {
  const id = MONETIZE.analytics && MONETIZE.analytics.gtag;
  if (!id || !/^G-[A-Z0-9]+$/i.test(String(id))) return '';
  const safe = esc(id);
  return `
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=${safe}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  // CONSENT (Google Consent Mode v2). Advertising storage is always denied.
  // Analytics cookies wait for a yes in the EEA, UK and Switzerland, and
  // stay off for anyone who said no or sends Global Privacy Control.
  (function(){var c=null;try{c=localStorage.getItem('siren:consent')}catch(e){}
  var gpc=navigator.globalPrivacyControl===true;
  var ads={ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  gtag('consent','default',Object.assign({analytics_storage:'denied',wait_for_update:500,region:${JSON.stringify(CONSENT_REGIONS)}},ads));
  gtag('consent','default',Object.assign({analytics_storage:(gpc||c==='denied')?'denied':'granted'},ads));
  if(c==='granted'&&!gpc)gtag('consent','update',{analytics_storage:'granted'});
  if(c==='denied'||gpc)gtag('consent','update',{analytics_storage:'denied'});})();
  gtag('set','ads_data_redaction',true);
  gtag('js', new Date());
  gtag('config', '${safe}', { allow_google_signals: false, allow_ad_personalization_signals: false${hold ? ', send_page_view: false' : ''} });
</script>`;
}

// EEA + UK + Switzerland: analytics cookies need consent first.
export const CONSENT_REGIONS = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];

// The consent banner: shown to visitors whose clock is in Europe (the same
// regions the default above holds back), until they choose. Any page can
// reopen it with an element carrying data-consent-open.
export const CONSENT_JS = `(function(){var K='siren:consent';function get(){try{return localStorage.getItem(K)}catch(e){return null}}
function set(v){try{localStorage.setItem(K,v)}catch(e){}if(window.gtag)gtag('consent','update',{analytics_storage:v});close()}
var el=null;function close(){if(el&&el.parentNode)el.parentNode.removeChild(el);el=null}
function show(){if(el)return;el=document.createElement('div');el.id='siren-consent';el.setAttribute('role','dialog');el.setAttribute('aria-label','Privacy choices');
el.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:10001;max-width:560px;margin:0 auto;padding:14px 16px;border-radius:10px;background:#0B0F16;color:#E6EAF0;border:1px solid #56B0E0;box-shadow:0 10px 30px rgba(0,0,0,.55);font:14px/1.45 system-ui,sans-serif';
el.innerHTML='<b>Analytics cookies?</b> SIREN uses Google Analytics to see which pages get read. It sets cookies only if you allow it. No ads, no selling data. <a href="'+(window.SIREN_BASE||'')+'/privacy.html" style="color:#56B0E0">Privacy</a><div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button type="button" data-c="granted" style="min-height:40px;padding:0 14px;border:0;border-radius:6px;background:#56B0E0;color:#06070b;font-weight:700;cursor:pointer">Allow analytics</button><button type="button" data-c="denied" style="min-height:40px;padding:0 14px;border:1px solid #475569;border-radius:6px;background:transparent;color:#E6EAF0;font-weight:700;cursor:pointer">No thanks</button></div>';
el.addEventListener('click',function(e){var v=e.target&&e.target.getAttribute&&e.target.getAttribute('data-c');if(v)set(v)});document.body.appendChild(el)}document.addEventListener('click',function(e){var t=e.target&&e.target.closest&&e.target.closest('[data-consent-open]');if(t){e.preventDefault();show()}});
var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
var eu=/^Europe\\//.test(tz)||/^(Atlantic\\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Arctic\\/Longyearbyen)$/.test(tz);
if(!get()&&eu&&navigator.globalPrivacyControl!==true){if(document.body)show();else document.addEventListener('DOMContentLoaded',show)}})();`;

/** One ad, async, in a box of reserved height. '' when ads are off. */
export function adSlot() {
  if (!on.ads()) return '';
  const a = MONETIZE.ads;
  const box = 'margin:28px auto;max-width:72ch;min-height:140px;display:flex;justify-content:center;align-items:center';
  if (a.provider === 'ethicalads') {
    return `<aside class="mz-ad" aria-label="Advertisement" style="${box}"><div data-ea-publisher="${esc(a.publisher)}" data-ea-type="image" data-ea-style="stickybox-off"></div><script async src="https://media.ethicalads.io/media/client/ethicalads.min.js"></script></aside>`;
  }
  return `<aside class="mz-ad" aria-label="Advertisement" style="${box}"><script async type="text/javascript" src="https://cdn.carbonads.com/carbon.js?serve=${esc(a.serve)}&amp;placement=${esc(a.placement)}" id="_carbon_ads_js"></script></aside>`;
}

/** Pages that may carry an ad: long reading pages, never the homepage or tools mid-use. */
export const AD_PAGES = new Set([
  'news.html', 'race.html', 'leaders.html', 'history.html', 'methodology.html', 'digest.html',
  'library.html', 'bunker-kit.html', 'prepper-checklist.html', 'elon.html', 'jobs.html', 'medicine.html',
  'balance.html', 'p-doom.html', 'ai-doomsday-clock.html', 'guide.html', 'watts.html', 'bliss.html',
]);

/** Shared CSS for the bits above; self-contained so any page can carry it. */
export const MZ_CSS = `<style>
.mz-sp{font:500 12px/1.5 "IBM Plex Mono",ui-monospace,monospace;color:#AEB7C3}.mz-sp a{color:#4ADE80}.mz-sp .mz-what{color:#6B7686;text-decoration:none}
.mz-nl{display:grid;gap:8px;max-width:520px}.mz-nl label{font:600 12px/1 "IBM Plex Mono",monospace;letter-spacing:.14em;color:#4ADE80;text-transform:uppercase}
.mz-nl div{display:flex;gap:8px;flex-wrap:wrap}.mz-nl input{flex:1 1 220px;padding:11px 12px;background:#000;color:#fff;border:1px solid #232C3B;border-radius:4px;font:400 15px/1 "IBM Plex Sans",sans-serif}
.mz-nl button,.mz-btn{padding:11px 16px;border:0;border-radius:4px;background:#4ADE80;color:#000;font:700 13px/1 "IBM Plex Mono",monospace;letter-spacing:.08em;cursor:pointer;text-decoration:none;display:inline-block}
.mz-note{margin:0;font-size:12.5px;color:#AEB7C3}.mz-note a{color:inherit}
.mz-tip{color:#FFB020}
.mz-nl--big{max-width:none;gap:10px}.mz-nl .mz-k{margin:0;font:700 13px/1.2 "IBM Plex Mono",monospace;letter-spacing:.14em;color:var(--lv,#4ADE80)}
.mz-nl .mz-pitch{margin:0;font:400 15px/1.5 "IBM Plex Sans",system-ui,sans-serif;color:#D7DCE3;max-width:70ch}
.mz-nl .mz-row{display:flex;gap:8px;flex-wrap:wrap}.mz-nl .mz-row input{flex:1 1 240px;min-height:48px}
.mz-nl--big button,.mz-nl--big .mz-btn{min-height:48px;padding:0 18px;display:inline-flex;align-items:center;background:var(--ui,#E8ECF2);color:#05070B}
.mz-nl .mz-btn--ghost{background:transparent;color:#fff;border:2px solid #3A4558}
.mz-tags{border:0;margin:0;padding:0;display:flex;gap:16px;flex-wrap:wrap}.mz-tags label{font:500 14px/1.4 "IBM Plex Sans",sans-serif;letter-spacing:0;text-transform:none;color:#D7DCE3;display:inline-flex;gap:6px;align-items:center}
.mz-tags input{accent-color:var(--ui,#E8ECF2);width:18px;height:18px}
.mz-picks{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.mz-picks .mz-btn{justify-content:center}
.mz-how{display:grid;gap:10px}.mz-how>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font:600 13px/1.3 "IBM Plex Mono",monospace;color:#AEB7C3}.mz-how>summary:hover{color:#fff}.mz-how[open]{padding:4px 0 2px}.mz-how[open]>summary{color:#fff}
.mz-nl label.mz-feed{display:grid;gap:4px;font:500 12px/1.3 "IBM Plex Mono",monospace;letter-spacing:0;text-transform:none;color:#AEB7C3}
.mz-nl .mz-feed input{width:100%;box-sizing:border-box;padding:9px 10px;background:#05070B;color:#E6EAF0;border:1px solid #2B3445;border-radius:4px;font:500 13px/1.2 "IBM Plex Mono",monospace}
.mz-steps b{color:#fff}
.vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
</style>`;

/** Add the Polymarket referral (if set) and UTM tags to any polymarket.com URL. */
export function polymarketUrl(url, medium = 'site') {
  if (!/^https:\/\/(www\.)?polymarket\.com\b/.test(String(url))) return url;
  const raw = MONETIZE.polymarket && MONETIZE.polymarket.ref ? String(MONETIZE.polymarket.ref) : '';
  const ref = raw.includes('?') ? raw.split('?')[1] : raw.replace(/^[?&]/, '');
  const u = new URL(url);
  if (!u.searchParams.has('utm_source')) { u.searchParams.set('utm_source', 'siren'); u.searchParams.set('utm_medium', medium); }
  for (const [k, v] of new URLSearchParams(ref)) if (!/^utm_/.test(k)) u.searchParams.set(k, v);
  return u.toString();
}
export const polymarketHasRef = () => !!(MONETIZE.polymarket && MONETIZE.polymarket.ref);
