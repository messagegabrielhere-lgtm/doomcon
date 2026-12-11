// The homepage, PizzINT-style: one glowing level banner, an icon dock, the
// bosses on watch, the labs as monitored "locations", and two small charts.
// Everything is server-rendered: the level, the score and every count are text
// or inline SVG in the HTML, so the build's self-check and every screenshot see
// them without a script. Client scripts: UTC clock, room jump, war-room rail,
// the "since your last visit" strip, the evidence-board opener and the
// browser-only pillar watchlist.
//
// Phones (PHONE_CSS): breaking, the reading, a spark + three movers card and
// the email signup fill the first screen; the full board stays in the HTML
// behind "See the evidence".
//
// The full instrument panel this replaced still builds, at /classic.html.
import { highlightHtml as nationsHighlight } from './nationsPage.mjs';
import { highlightHtml as midtermsHighlight } from './midtermsPage.mjs';
import { esc, num } from './_html.mjs';
import { baselinePhrase, baselineCompact } from '../../collector/forward-coverage.mjs';
import * as brand from '../brand.mjs';

import { blocks, pixelText, icon } from './_pixel.mjs';
import { sponsorLine, signupBox, supportBox, tipLink, MZ_CSS, MONETIZE, polymarketUrl, on } from '../monetize.mjs';
import { whatMoved, alternativeSignals } from '../extras.mjs';
import { pulseCandidates } from '../../collector/post-pulse.mjs';
import { WHATS_NEW } from '../siteheader.mjs';
import { tempoCard, LIVEFX_CSS, LIVEFX_JS } from './_livefx.mjs';
import { render as verifyBox, verifyCss } from './_verify.mjs';
import { renderV2 as deskPicks } from './_deskpicks.mjs';
import { freshCluster, liveClusters, breakingMeta, clusterLink } from './_breaking.mjs';
import { slugFor } from './itemPage.mjs';
import { render as faqRender, faqCss, jsonLd as faqJsonLd } from './_faq.mjs';
import {
  visitorsModel,
  visitorsHomePanel,
  VISITORS_MAP_CSS,
} from './_visitorsMap.mjs';
import { HEAT } from '../brandmarks.mjs';
const PILLAR_META = Object.fromEntries(brand.PILLARS.map((p) => [p.id, p]));

// ---------- copy ----------
const LEVEL = {
  5: { color: HEAT[5], ground: '#03101C', line: 'QUIET. TOO QUIET.' },
  4: { color: HEAT[4], ground: '#03130A', line: 'THE MACHINES ARE WORKING LATE' },
  3: { color: HEAT[3], ground: '#151103', line: 'SOMETHING IS BEING TRAINED' },
  2: { color: HEAT[2], ground: '#170B03', line: 'CLEAR YOUR CALENDAR' },
  1: { color: HEAT[1], ground: '#1A0505', line: 'NOBODY HAS SEEN THIS BEFORE' },
};
const FACE_BY_LEADER = { altman: 'altman', amodei: 'amodei', hassabis: 'hassabis', musk: 'musk', zuckerberg: 'zuck', huang: 'huang' };
const FACE_BY_LAB = { anthropic: 'amodei', 'google-deepmind': 'hassabis', openai: 'altman', meta: 'zuck', xai: 'musk' };
const BOSSES = ['altman', 'amodei', 'hassabis', 'musk', 'zuckerberg', 'huang'];

function hhmm(iso) { return String(iso || '').slice(11, 16) + 'Z'; }
function pct(p, d = 1) { return Number.isFinite(p) ? `${(p * 100).toFixed(d)}%` : '—'; }

// Plain-language read for the largest arrival cluster (VISITORS.md): one
// sentence under the badge that answers "should I be worried" without forecasting.
function plainRead(state) {
  const s = Number.isFinite(state.score) ? state.score : null;
  if (s === null) return 'No score today — not enough sources reported to compute one.';
  const where = s >= 85 ? 'higher than almost anything in our record'
    : s >= 70 ? 'above the usual range of our record'
    : s >= 55 ? 'a little above the middle of our record'
    : s >= 35 ? 'inside the middle band of our own record'
    : 'below the usual range of our record';
  const mood = s >= 70 ? 'busy' : s >= 55 ? 'slightly busy' : 'ordinary';
  return `Today reads ${mood}. ${s.toFixed(1)} of 100 sits ${where}. `
    + 'This counts how much is happening in AI right now — it is not a claim about how it ends.';
}

// Compact five-stage scale for the fold. Full oven gates live on /instruments.html#oven
// (classic keeps the longer panel; the oven section itself moved to instruments).
function scaleRail(state, href) {
  const level = state.level;
  const prev = Number.isInteger(state.previous_level) && state.previous_level !== level
    ? state.previous_level : null;
  const score = Number.isFinite(state.score) ? num(state.score, 1) : '—';
  const stages = [...brand.LEVELS].sort((a, b) => b.level - a.level);
  const band = levelFromScore(state.score);
  const cells = stages.map((s) => {
    const live = s.level === level;
    const here = band !== null && s.level === band;
    const was = prev === s.level;
    const color = (LEVEL[s.level] || LEVEL[4]).color;
    const mark = live && here
      ? `<b class="v2-scale__now">${esc(score)}</b><span class="v2-scale__k">NOW</span>`
      : here ? `<b class="v2-scale__now">${esc(score)}</b><span class="v2-scale__k">SCORE</span>`
        : live ? `<span class="v2-scale__k">LEVEL</span>`
          : (was ? `<span class="v2-scale__k was">WAS</span>` : '');
    return `<li class="v2-scale__st${live ? ' on' : ''}${here && !live ? ' score' : ''}${was ? ' was' : ''}"${live ? ' aria-current="true"' : ''} style="--sc:${color}">
      <span class="v2-scale__slot">${mark}</span>
      <span class="v2-scale__n">${esc(s.level)}</span>
      <span class="v2-scale__name">${esc(s.name)}</span>
      <span class="v2-scale__band">${esc(s.band[0])}–${esc(s.band[1])}</span>
      <span class="v2-sr">${esc(brand.NAME)} ${esc(s.level)}, ${esc(s.name)}, band ${esc(s.band[0])} to ${esc(s.band[1])}.${live ? ' Current level.' : ''}${here ? ` The score, ${score} of 100, is in this band.` : ''}${was ? ' Previous stage.' : ''}</span>
    </li>`;
  }).join('');
  return `<ol class="v2-scale" aria-label="${esc(brand.NAME)} scale, coolest first. ${esc(brand.NAME)} ${esc(level)} is current.">${cells}</ol>
<p class="v2-scale__note">Five stages · the mark moves both ways · <a href="${esc(href('/instruments.html#oven'))}">What instruments sit behind the ${esc(brand.NAME)} reading? →</a></p>`;
}

function raceLeaderLine(ctx, href) {
  const players = ((ctx.race && ctx.race.players) || []).slice().sort((a, b) => a.rank - b.rank);
  const lead = players[0];
  if (!lead || !lead.market || !Number.isFinite(lead.market.probability)) return '';
  const m = lead.market;
  const ch = Number.isFinite(m.change_7d) ? m.change_7d : null;
  const chTxt = ch === null ? '' : ` · ${ch >= 0 ? '+' : '−'}${Math.abs(ch * 100).toFixed(1)} pts / 7d`;
  const q = (m.horizon_event && m.horizon_event.title) || 'Which company has best AI model end of 2026?';
  return `<a class="v2-racelead" href="${href('/race.html')}">
  <span class="k">MARKET LEADER</span>
  <span class="v"><b>${esc(lead.name)}</b> ${pct(m.probability)}${esc(chTxt)}</span>
  <span class="q">${esc(q)}</span>
</a>`;
}

function shareReuse(ctx, state, href) {
  const score = num(state.score, 1);
  const cite = `${brand.NAME} ${state.level} (${state.level_name}), composite ${score} of 100, observed ${String(state.generated_at).slice(0, 19)}Z. Tempo, not a probability.${state.receipt_id ? ` Receipt ${state.receipt_id}.` : ''}`;
  const badgeMd = `[![${brand.NAME}](${ctx.url('/badge.svg')})](${ctx.url('/')})`;
  const iframe = `<iframe src="${ctx.url('/embed.html')}" width="320" height="96" style="border:0;overflow:hidden" title="${brand.NAME} reading" loading="lazy"></iframe>`;
  const pageUrl = ctx.url('/');
  // Tip #330: section H2 is question-shaped (screen-reader); homepage FAQ mirrors it (§3.3).
  const reuseQ = `How do you reuse this ${brand.NAME} reading?`;
  return `<section class="v2-share" id="reuse" data-sec="Reuse" aria-labelledby="v2-share-h">
  <div class="v2-sec"><h2 id="v2-share-h" class="v2-sr">${esc(reuseQ)}</h2><div aria-hidden="true">${pixelText('REUSE THIS READING', 4, '#FFFFFF', 'fit')}</div><span>BADGE · EMBED · CITE · COPY LINK</span></div>
  <div class="v2-share__grid">
    <div class="v2-share__card">
      <span class="cap">README BADGE</span>
      <p><img src="${esc(href('/badge.svg'))}" alt="${esc(brand.NAME)} badge showing the current level" height="20"></p>
      <pre class="v2-share__code" tabindex="0">${esc(badgeMd)}</pre>
      <button type="button" class="v2-btn sm" data-copy="${esc(badgeMd)}">Copy badge markdown</button>
    </div>
    <div class="v2-share__card">
      <span class="cap">EMBED</span>
      <pre class="v2-share__code" tabindex="0">${esc(iframe)}</pre>
      <button type="button" class="v2-btn sm" data-copy="${esc(iframe)}">Copy embed code</button>
      <p class="small"><a href="${esc(href('/export.html'))}#embed">How do I export and embed ${esc(brand.NAME)} data?</a> · no script, no key, no tracking</p>
    </div>
    <div class="v2-share__card">
      <span class="cap">CITE THIS READING</span>
      <pre class="v2-share__code" tabindex="0">${esc(cite)}</pre>
      <button type="button" class="v2-btn sm" data-copy="${esc(cite)} ${esc(pageUrl)}">Copy citation</button>
      <p class="small"><a href="${esc(href('/api/state.json'))}">state.json</a> · <a href="${esc(href('/openapi.json'))}">OpenAPI</a> · <a href="${esc(href('/alerts.html'))}">How do I get alerts when ${esc(brand.NAME)} moves?</a></p>
    </div>
    <div class="v2-share__card">
      <span class="cap">COPY LINK</span>
      <pre class="v2-share__code" tabindex="0">${esc(pageUrl)}</pre>
      <button type="button" class="v2-btn sm" data-copy="${esc(pageUrl)}">Copy canonical URL</button>
      <p class="small">One tap for X and Reddit. Paste the link in the reply, not as the whole post.</p>
    </div>
  </div>
</section>
<script>(function(){document.querySelectorAll('[data-copy]').forEach(function(b){var label=b.textContent;b.addEventListener('click',function(){var t=b.getAttribute('data-copy');function ok(){b.textContent='Copied';setTimeout(function(){b.textContent=label},1600)}function legacy(){var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();var r=false;try{r=document.execCommand('copy')}catch(e){}document.body.removeChild(a);if(r)ok();else{b.textContent='Copy failed';setTimeout(function(){b.textContent=label},1600)}}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok).catch(legacy)}else{legacy()}})})})();</script>`;
}


// EVERY ROOM, promoted from the front page: one tile per feature, each with its
// own illustration, its live number where the data has one, and a one-line
// reason to click. Grouped so twenty-odd tiles still read at a glance.
export function roomGroups(ctx) {
  const r = ctx.routes || {};
  const fmt = (n) => (Number.isFinite(n) ? n.toLocaleString('en-US') : null);
  const race = ctx.race && ctx.race.players ? ctx.race.players.slice().sort((a, b) => a.rank - b.rank)[0] : null;
  const lt = (ctx.leaders && ctx.leaders.totals) || {};
  const groups = [
    ['LIVE INTEL', [
      ['/midterms.html', 'px:ballot', 'Who is pro-AI, against, or neutral in the 2026 midterms?', 'NEW', 'Cited stance tags for midterm candidates on AI.'],
      ['/nations.html', 'px:flagclash', 'USA vs China: who is winning the race to superintelligence?', 'NEW', 'Odds, labs and power, scored live.'],
      ['/race.html', 'radar', 'Who is winning the AI race?', race && race.market ? `${race.name} ${(race.market.probability * 100).toFixed(1)}%` : null, 'Labs ranked on live prediction-market odds.'],
      ['/news.html', 'news', 'Which AI stories has SIREN scored in this window?', ctx.news && ctx.news.items ? `${ctx.news.items.length} stories` : null, 'Every story, scored and corroborated.'],
      ['/charts.html', 'px:trendchart', 'What AI charts does SIREN publish?', null, 'The dial, the week, and the odds, drawn from the reading.'],
      ['/evidence.html', 'px:onair', 'What backs the SIREN number?', null, 'Stories, markets, leaders, compute and receipts, one page.'],
      ['/models.html', 'px:db', 'Which AI models has SIREN scored stories about?', null, 'Counts only, not a model doom score.'],
      ['/companies.html', 'px:companies', 'Which AI companies has SIREN scored stories about?', null, 'Story counts, not a company doom score.'],
      ['/people.html', 'mic', 'Which AI people has SIREN scored press about?', null, 'Headlines only, never invented quotations.'],
      ['/tags.html', 'px:tags', 'Which AI tags has SIREN scored stories about?', null, 'Topic hubs when a needle clears five scored stories.'],
      ['/outlets.html', 'px:outlets', 'Which AI outlets has SIREN scored stories from?', null, 'Publisher hosts with enough scored stories.'],
      ['/sources.html', 'px:rss', 'Which AI news sources has SIREN scored via?', null, 'Feed adapters with enough scored stories.'],
      ['/pillars.html', 'px:pillars', 'Which AI activity pillars has SIREN scored?', null, 'Tempo readings, not a pillar doom score.'],
      ['/leaders.html', 'px:leaderswire', 'Which AI leaders are on the record this week?', Number.isFinite(lt.leaders) ? `${lt.on_record ?? 0} of ${lt.leaders} on record` : null, 'What the people running AI said.'],
      ctx.digest ? ['/digest.html', 'clipboard', 'What is the SIREN daily brief?', null, 'The day in a few corroborated items.'] : null,
      ['/monitor.html', 'satellite', 'What does the SIREN World Monitor show?', null, 'Live feeds across the board.'],
      ['/dispatch.html', 'px:beacon', 'What public feeds does SIREN Dispatch show?', null, 'Public wires in one place.'],
      ['/waffle.html', 'px:waffle', 'Is the Waffle House open?', 'NEW', 'Hurricanes, Waffle Houses and the AI data centres in the path.'],
      ['/elon.html', 'musk', 'Where can you find real clips of AI leaders?', null, 'Attributed clips only.'],
      ['/live-x.html', 'px:antenna', 'Where are live X feeds and Spaces on AI?', null, 'Live posts and Spaces, filtered for AI.'],
      ['/si-watch.html', 'px:crosshair2', 'What AI autonomy signals is SIREN watching?', null, 'Open signals, not a takeover forecast.'],
      ['/search-trends.html', 'px:headline', 'Which Google Search Trends for AI does SIREN watch?', null, 'Google daily trending searches filtered for AI — watched for findability, not scored.'],
      // px:candles is Arena; radar is the race board — seismo stays free for odds.
      ['/ai-prediction-markets.html', 'px:seismo', 'Where are live AI prediction market odds?', null, 'Live market odds on labs and models — market prices, not a SIREN forecast.'],
      ['/moltbook.html', 'px:agent2', 'What are AI agents saying on Moltbook?', ctx.molt && ctx.molt.fresh ? `${ctx.molt.fresh.length} new this week` : null, 'Agent posts about AI, scored in public.'],
      ['/videos.html', 'px:tv', 'What free AI explainer videos does SIREN publish?', '6 videos', 'Short explainers, no doom forecast.'],
      ['/radio.html', 'px:radio', 'What free music does SIREN Radio play?', '9 stations', 'Stations while you watch the index.'],
      ['/live.html', 'px:livetv', 'What AI is on TV and radio right now?', ctx.liveMedia ? `${((ctx.liveMedia.live && ctx.liveMedia.live.items) || []).length} live now` : null, 'Filtered live media, not an endorsement.'],
      ['/changelog.html', 'px:moved', 'What moved the SIREN score this hour?', null, 'The instruments that moved.'],
    ]],
    ['THE MACHINES', [
      ['/watts.html', 'power', 'What does the SIREN infrastructure index read?', ctx.infra && Number.isFinite(ctx.infra.score) ? `${ctx.infra.score.toFixed(1)} / 100` : null, 'Grid load, drought and build-out under the models.'],
      ['/map.html', 'server', 'How many datacentres has SIREN mapped in the United States?', ctx.datacenters && ctx.datacenters.sites ? `${fmt(ctx.datacenters.sites.length)} US sites` : null, 'Where the compute sits, against the water it needs.'],
      r.world ? ['/world.html', 'globe', 'How many datacentres has SIREN mapped on Earth?', ctx.world && ctx.world.totals ? `${fmt(ctx.world.totals.sites)} sites` : null, 'Every mapped datacentre, then orbit.'] : null,
      r.world ? ['/countries.html', 'px:countries', 'Which AI datacentre countries has SIREN mapped?', null, 'OpenStreetMap site counts, not a national AI ranking.'] : null,
      r.flock ? ['/flock.html', 'camera', 'How many Flock ALPR cameras has SIREN mapped?', ctx.flock && ctx.flock.totals ? `${fmt(ctx.flock.totals.mapped_worldwide)} mapped` : null, 'Licence-plate readers volunteers have mapped.'] : null,
      r.exploits ? ['/exploits.html', 'bug', 'How many days from a CVE going public to CISA listing it as exploited?', null, 'Days from disclosure to exploited in the wild.'] : null,
    ]],
    ['PEOPLE', [
      r.balance ? ['/jobs.html', 'case', 'Is AI taking jobs?', null, 'What has actually been measured — counts on the record, not forecasts.'] : null,
      r.balance ? ['/medicine.html', 'pill', 'Is AI curing anything?', null, 'Trial results, approvals and what they show.'] : null,
      r.balance ? ['/balance.html', 'scales', 'How does SIREN count AI harm and benefit side by side?', null, 'Harm and benefit, never summed.'] : null,
      ['/bliss.html', 'sun', 'What is BLISS, the SIREN upside index?', null, 'The direction we would be glad to see move.'],
      ['/nothing.html', 'px:shrug', 'How often do dated AI claims miss?', 'NEW', 'Public scorekeeping for confident, dated claims.'],
      ['/breakthroughs.html', 'px:bulb', 'What AI breakthroughs has SIREN tracked?', null, 'AI curing, solving and restoring: the good news.'],
      ['/for-people.html', 'px:people', 'What tools help AI and SI serve people?', 'NEW', 'Deploy gate, oversight planner, agent charter.'],
      ['/ai-proof-job.html', 'px:rocket', 'How do I AI-proof my job?', null, 'A 2-minute plan to keep your job and grow with AI.'],
    ]],
    ['PLAY & PREP', [
      ['/games.html', 'px:arcade', 'What free AI games can you play on SIREN?', 'NEW', 'Browser games about AI. No sign-up.'],
      ['/arena.html#battle', 'stocks', 'What does SIREN Arena show?', null, 'Models trade stocks and crypto against live prices.'],
      ['/arena.html', 'px:candles', 'What does SIREN Arena show?', null, 'Live model stock picks against the tape.'],
      ['/scanner.html', 'px:crosshair', 'What does the SIREN Capitulation Scanner show?', null, 'Capitulation signals on the tape.'],
      ['/bets.html', 'dice', 'Does the SIREN index make forecasts?', null, 'Tally’s unserious daily bets — not the SIREN score.'],
      ['/day-after.html', 'px:megaphone', 'What happens the day after an AI catastrophe?', 'NEW', 'A short strategy sim about the first day after the break.'],
      ['/contain.html', 'px:core', 'Can you stop an AI breakout?', 'GAME', 'Free browser game: stop the breakout before it escapes.'],
      ['/game.html', 'joystick', 'How do you play Tally Counts?', null, 'Count the real signals, ignore the predictions.'],
      ['/desk.html', 'px:notebook', 'What unserious counts does SIREN keep on Tally’s desk?', null, 'Desk tallies, not the index.'],
      ['/bunker-kit.html', 'bunker', 'What free tools belong in a bunker kit?', null, 'Free tools only.'],
      ['/si-ready.html', 'px:backpack', 'Ready for superintelligence?', null, 'A 3-minute personal plan — not a SI date or doom forecast.'],
      ['/prepper-checklist.html', 'px:doc', 'What belongs in a 72-hour prepper kit?', null, 'A checklist, not a forecast.'],
      ['/supply-depot.html', 'px:crate', 'What 1,003 supplies belong in an emergency prep kit?', 'NEW', 'Searchable checklist: water, power, food, radios, first aid.'],
      ['/prep-downloads.html', 'px:download', 'Where are free prep spreadsheets and printable checklists?', 'NEW', 'Calculators, trackers and PDFs. No sign-up.'],
      ['/survival-llm.html', 'px:chip', 'Is there a free AI that works with no internet?', 'NEW', 'Survival LLM: offline AI and survival library.'],
      ['/bug-out-land.html', 'px:cabin', 'Where to buy remote land to ride out Skynet?', null, 'Listings and caveats — not a forecast.'],
      ['/library.html', 'books', 'What AI books argue both sides of the case?', null, 'Both sides, sourced.'],
    ]],
    ['THE RECORD', [
      ['/labs.html', 'px:flask', 'What is SIREN Labs measuring this week?', 'NEW', 'Open-data instruments on the bench.'],
      ['/bench.html', 'px:agentcode', 'Is AI building AI yet? (Labs bench)', 'LIVE', 'Recursion, horizons, jumps, compute, silence.'],
      ['/search.html', 'px:search', 'How do you search everything on SIREN?', 'NEW', 'One search box over the catalog.'],
      ['/catalog.html', 'px:catalog', 'Where is everything on SIREN listed?', 'NEW', 'Every room, one directory.'],
      ['/ai-doomsday-clock.html', 'clock', 'Is there an AI doomsday clock?', null, 'The Bulletin’s clock vs AI-specific countdowns vs an hourly activity count.'],
      ['/p-doom.html', 'px:pdoom', 'What is p(doom)?', null, 'Named estimates on one chart — opinion as a percentage, not a SIREN reading.'],
      ['/guides.html', 'px:explainers', 'What are the AI explainers?', null, 'p(doom), clocks, doom indexes — vocabulary without a doom probability.'],
      ['/compare.html', 'px:updown', 'Which AI doom indexes can you compare?', null, 'SIREN vs DoomBench, Skynet, p(doom), PizzINT and Takeoff Tracker.'],
      ['/vs.html', 'px:versus', 'Which AI indexes does SIREN contrast?', null, 'One honest page per rival — activity tempo, not doom claims.'],
      // FINDABILITY #423 — DoomBench owns unbranded “AI doom index” SERP; home
      // rooms listed PizzINT + Takeoff but omitted the DoomBench conquest page.
      ['/vs/doombench.html', 'px:vsrival', 'SIREN vs DoomBench: which should you use?', null, 'Activity count vs Live AI Doom Index.'],
      // FINDABILITY #425 — FAQ names Skynet Countdown beside DoomBench/PizzINT but
      // home every-room listed DoomBench + PizzINT + Takeoff and omitted Skynet.
      // Distinct icons per rival (icons-unique): one mark shared across three
      // conquest cards made the every-room grid look like three copies of one tile.
      ['/vs/skynet-countdown.html', 'px:flame', 'SIREN vs Skynet Countdown: which should you use?', null, 'Activity count vs AGI timeline and control-loss odds.'],
      ['/vs/pizzint.html', 'px:film', 'SIREN vs PizzINT: which should you use?', null, 'Activity count vs DEFCON/Doomsday title hijack.'],
      ['/vs/takeofftracker.html', 'px:vstakeoff', 'SIREN vs Takeoff Tracker: which should you use?', null, 'Activity count vs AGI metrics dashboard.'],
      ['/alternatives.html', 'px:alts', 'What are AI doom index alternatives?', null, 'When this index is the right substitute — and when it is not.'],
      ['/guide.html', 'px:defcon', 'How does SIREN compare to DEFCON, the Doomsday Clock and p(doom)?', null, 'Activity tempo vs readiness, clocks and opinions.'],
      ['/history.html', 'archive', 'What is the history of AI risk?', ctx.history ? `${ctx.history.length} readings` : null, 'Dated, sourced field notes — not a forecast.'],
      ['/methodology.html', 'magnifier', 'How the SIREN AI activity index is computed · methodology', null, 'Every formula, recompute yourself. Not a doom probability.'],
      ['/classic.html', 'siren', 'Where is the full SIREN instrument panel?', null, 'The classic board.'],
      ['/staff.html', 'px:team', 'Who is the automated crew that runs SIREN?', null, 'The desk roster.'],
      ['/tally.html', 'canary', 'Who is Tally, the SIREN duty canary?', null, 'The mascot, not a forecast.'],
      ['/careers.html', 'px:badge', 'What jobs is SIREN hiring AIs for?', null, 'Open roles for agents.'],
      ['/agents.html', 'px:agent', 'How should AI agents use SIREN?', ctx.molt && ctx.molt.posts ? `${ctx.molt.posts.length} Moltbook posts` : null, 'Fetch-first map and skill.'],
      ['/feedback.html', 'px:chat', 'How do I report a problem or send an idea to SIREN?', null, 'Corrections and ideas.'],
      ['/free-tools.html', 'px:beaker', 'What free tools does SIREN publish?', 'NEW', 'Verify, alerts, export, OpenAPI — free, no account.'],
      ['/verify.html', 'px:logbook', 'How do you check a SIREN reading yourself?', 'NEW', 'Re-hash public receipts in your browser.'],
      ['/alerts.html', 'px:bell', 'How do I get alerts when SIREN moves?', null, 'RSS and level alerts.'],
      ['/export.html', 'px:code', 'How do I export and embed SIREN data?', null, 'JSON, embeds, badges.'],
      ['/bias.html', 'px:scalebias', 'What can SIREN not see?', null, 'Known blind spots, stated plainly.'],
      ['/reference-plan.html', 'px:ruler', 'How does the SIREN baseline get updated?', null, 'The frozen-reference plan.'],

    ]],
  ];
  return groups.map(([g, items]) => [g, items.filter(Boolean)]).filter(([, l]) => l.length);
}

// Rooms a visit lasts in, from the 9–19 Oct 2026 Analytics read: news, charts,
// waffle, day-after, dispatch. Homepage and the archive get the views; these
// get the time. The phone bar and this strip follow that, not the old dock.
const STAY_ROOMS = [
  ['/news.html', 'news', 'NEWS', `Which AI stories has ${brand.NAME} scored in this window?`],
  ['/charts.html', 'px:trendchart', 'CHARTS', `What AI charts does ${brand.NAME} publish?`],
  ['/waffle.html', 'px:waffle', 'WAFFLE', 'Is the Waffle House open?'],
  ['/day-after.html', 'px:megaphone', 'DAY AFTER', 'What happens the day after an AI catastrophe?'],
  ['/dispatch.html', 'px:beacon', 'DISPATCH', `What public feeds does ${brand.NAME} Dispatch show?`],
];
const STAY_PATHS = new Set(STAY_ROOMS.map(([p]) => p));

function roomsGrid(ctx, href, img) {
  const groups = roomGroups(ctx);
  // Tip #326: section H2 is question-shaped (screen-reader); catalog FAQ covers listing (§3.3).
  return `<section class="v2-rooms" id="rooms" data-sec="Every room" aria-labelledby="v2-rooms-h">
  <h2 id="v2-rooms-h" class="v2-sr">Where is every room on SIREN?</h2>
  ${groups.map(([g, list]) => {
    return `<div class="v2-rgroup"><span class="v2-rgh">${esc(g)}</span><div class="v2-rgrid">${list.map(([p, art, label, n, blurb]) => `<a class="v2-room${STAY_PATHS.has(p) ? ' v2-room--stay' : ''}" href="${href(p)}"><img src="${img(art)}" width="56" height="56" alt="" loading="lazy"><span class="v2-room__t"><b>${esc(label)}</b>${n ? `<i>${esc(n)}</i>` : ''}<small>${esc(blurb)}</small></span></a>`).join('')}</div></div>`;
  }).join('')}
</section>`;
}

// SIX BASICS. Straight from the Supply Depot list: the same names, the same
// notes and the same tagged Amazon search links (site/static/supply-depot.html),
// so a homepage reader can act without a second click. Keys must exist on that
// page; homeV2.prep.test.mjs checks they still do.
export const PREP_BASICS = [
  ['water-5-gallon-stackable-water-containers', '5-gallon stackable water containers', 'Stack in a closet; two cover one person for 10 days'],
  ['comms-hand-crank-noaa-weather-radio', 'Hand crank NOAA weather radio', 'Official alerts with no power'],
  ['solar-portable-power-station-300wh', 'Portable power station 300Wh', 'Phones, lights and a radio for days'],
  ['firstaid-first-aid-kit-large', 'First aid kit large', 'The base of a home medical kit'],
  ['light-rechargeable-headlamp', 'Rechargeable headlamp', 'No batteries to buy'],
  ['food-freeze-dried-emergency-food-bucket', 'Freeze-dried emergency food bucket', 'Shelf life measured in decades'],
];
export const amazonSearch = (name) => `https://www.amazon.com/s?k=${encodeURIComponent(name).replace(/%20/g, '+')}&tag=${brand.AMAZON_TAG}`;

function prepBasics(href) {
  const items = PREP_BASICS.map(([, name, why]) => `<li><a href="${esc(amazonSearch(name))}" target="_blank" rel="sponsored noopener"><b>${esc(name)}</b><small>${esc(why)}</small><i>SHOP ON AMAZON ↗</i></a></li>`).join('');
  return `<div class="v2-buy">
      <h3 class="v2-buy__k">SIX BASICS TO START WITH</h3>
      <ul class="v2-buy__l">${items}</ul>
      <p class="v2-buy__note">Paid links: as an Amazon Associate, ${esc(brand.NAME)} earns from qualifying purchases. <a href="${href('/supply-depot.html')}">See all 1,003 supplies →</a></p>
    </div>`;
}

// THE TOP SIX. One card per room people come back for, each with a live
// number from data the build already has, so the first screen answers "what
// can I do here?" in one glance. Every figure is read from ctx; no forecasts.
export function topFeatures(ctx, href, img) {
  const state = ctx.state || {};
  const now = Date.parse(state.generated_at) || 0;
  const items = (ctx.news && ctx.news.items) || [];
  const day = items.filter((i) => now - Date.parse(i.published_at) < 864e5).length;
  const lead = ((ctx.race && ctx.race.players) || []).slice().sort((a, b) => a.rank - b.rank)[0];
  const lp = lead && lead.market && Number.isFinite(lead.market.probability) ? pct(lead.market.probability, 0) : null;
  const cards = [
    ['/race.html', 'radar', 'THE AI RACE', lp ? `${lead.name} leads · ${lp}` : 'Live odds', 'Which lab has the best model? Live prediction-market odds.'],
    ['/news.html', 'news', 'NEWSROOM', day ? `${day} stories today` : 'Live wire', 'Every AI story, scored and cross-checked, refreshed all day.'],
    ['/status.html', 'px:statuspulse', 'IS AI DOWN?', 'ChatGPT · Claude · Gemini', 'Official status pages, checked every 15 minutes.'],
    ['/nations.html', 'px:flagclash', 'USA vs CHINA', 'Who is ahead?', 'Odds, labs and power in the race to superintelligence.'],
    ['/supply-depot.html', 'px:crate', 'SUPPLY DEPOT', '1,003 supplies', 'The free emergency prep checklist. Tick what you have.'],
    ['/games.html', 'px:arcade', 'PLAY', 'Free browser games', 'Stop the AI breakout. No sign-up.'],
  ];
  return `<nav class="v2-top6" aria-labelledby="v2-top6-h">
  <h2 id="v2-top6-h" class="v2-top6__k">START HERE</h2>
  <div class="v2-top6__grid">${cards.map(([p, art, t, n, s]) => `<a href="${href(p)}"><img src="${img(art)}" width="44" height="44" alt="" loading="lazy"><span><b>${esc(t)}</b><i>${esc(n)}</i><small>${esc(s)}</small></span></a>`).join('')}</div>
</nav>`;
}

// THE WAY AROUND. On a phone, a thumb bar along the bottom with the busiest
// rooms and "ALL", which opens the shared "All rooms" list (site/siteheader.mjs,
// also on / and Ctrl/Cmd-K). The old Jump palette and room strip are gone.
function roomNav(ctx, href, img) {
  const all = roomGroups(ctx).flatMap(([g, l]) => l.map((x) => [...x, g]));
  const tab = STAY_ROOMS.filter(([p]) => p !== '/day-after.html').map(([p, art, short]) => [p, art, short]);
  const tabbar = `<nav class="v2-tab" aria-label="Quick rooms">${tab.map(([p, a, l]) => `<a href="${href(p)}"><img src="${img(a)}" width="24" height="24" alt="">${l}</a>`).join('')}<button type="button" data-v2-jump><span class="v2-tab__grid" aria-hidden="true">▦</span>ALL</button></nav>`;
  return { tabbar };
}

const WAR_JS = `(function(){
var secs=[].slice.call(document.querySelectorAll('[data-sec]'));var l=document.getElementById('v2-rail-l');
if(l){secs.forEach(function(s,i){var li=document.createElement('li');var a=document.createElement('a');a.href='#'+s.id;a.innerHTML='<kbd>'+(i+1)+'</kbd>'+s.getAttribute('data-sec').toUpperCase();li.appendChild(a);l.appendChild(li)});}
var links=l?[].slice.call(l.querySelectorAll('a')):[];
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var i=secs.indexOf(e.target);links.forEach(function(a,j){a.classList.toggle('on',j===i)})}})},{rootMargin:'-30% 0px -60% 0px'});secs.forEach(function(s){io.observe(s)})}
document.addEventListener('keydown',function(e){var t=e.target;if(e.metaKey||e.ctrlKey||e.altKey||(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable)))return;if(document.querySelector('dialog[open]'))return;
var n=parseInt(e.key,10);if(n>=1&&n<=secs.length){e.preventDefault();secs[n-1].scrollIntoView({behavior:'smooth',block:'start'});history.replaceState(null,'','#'+secs[n-1].id)}
else if(e.key==='t'||e.key==='Home'&&!e.shiftKey){if(e.key==='t'){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'})}}});
(function(){var N=window.SIREN_NOW,box=document.getElementById('v2-since');if(!N||!box)return;
// Shared with classic chrome (doomcon.visit.v1) so return state survives / ↔ /classic.
var K='doomcon.visit.v1',LEGACY='siren:visit',P=null;
try{P=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
if(!P){try{var L=JSON.parse(localStorage.getItem(LEGACY)||'null');if(L){P={t:L.seen,score:L.score,level:L.level,leader:L.leader,lp:L.lp,at:L.at};}}catch(e){}}
var cur={t:Date.now(),score:N.score,level:N.level,name:N.name||'',leader:N.leader,lp:N.lp,at:N.at||null,pillars:N.pillars||{}};
try{localStorage.setItem(K,JSON.stringify(cur));localStorage.removeItem(LEGACY)}catch(e){}
var seen=P&&(P.t||P.seen);if(!P||!seen||Date.now()-seen<20*60000)return;var out=[],h=(Date.now()-seen)/36e5;
if(P.level!==N.level)out.push('<b>Level moved</b> SIREN '+P.level+' → <b>SIREN '+N.level+'</b>');
if(P.score!=null&&N.score!=null){var d=Math.round((N.score-P.score)*10)/10;out.push('Score '+P.score.toFixed(1)+' → <b>'+N.score.toFixed(1)+'</b>'+(d?' ('+(d>0?'▲':'▼')+Math.abs(d).toFixed(1)+')':' (no change)'))}
var nn=(N.news||[]).filter(function(t){return t>seen}).length;if(nn)out.push('<a href="news.html"><b>'+nn+'</b> new '+(nn===1?'story':'stories')+'</a>');
if(N.leader&&P.leader&&N.leader!==P.leader)out.push('<a href="race.html"><b>'+N.leader+'</b> took the lead from '+P.leader+'</a>');else if(N.leader&&P.lp!=null&&N.lp!=null&&Math.abs(N.lp-P.lp)>=0.5)out.push('<a href="race.html">'+N.leader+' '+P.lp.toFixed(1)+'% → <b>'+N.lp.toFixed(1)+'%</b></a>');
try{var W=JSON.parse(localStorage.getItem('siren.watch.v1')||'null'),pp=P.pillars||{},np=N.pillars||{};((W&&W.pillars)||[]).forEach(function(id){var a=pp[id],b=np[id];if(typeof a!=='number'||typeof b!=='number')return;var dd=Math.round((b-a)*10)/10;if(Math.abs(dd)>=3)out.push('<a href="#watch"><b>'+((N.pillarNames&&N.pillarNames[id])||id)+'</b> '+(dd>0?'▲':'▼')+Math.abs(dd).toFixed(1)+' on your watchlist</a>')})}catch(e){}
if(!out.length)return;var ago=h<1?Math.round(h*60)+' MIN':h<48?Math.round(h)+' H':Math.round(h/24)+' DAYS';
box.innerHTML='<span class="k">SINCE YOUR LAST VISIT · '+ago+' AGO</span><span class="v">'+out.join('<i>·</i>')+'</span><button type="button" aria-label="Dismiss">×</button>';box.hidden=false;box.querySelector('button').onclick=function(){box.hidden=true}})();
var f=document.getElementById('v2-fresh');if(f){var at=Date.parse(f.getAttribute('data-at'));var h=(Date.now()-at)/36e5;var lb=f.querySelector('b');if(lb){var mm=Math.max(0,Math.round(h*60));lb.textContent=new Date(at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+(mm<60?mm+' MIN AGO':Math.round(h)+' H AGO');}f.title='The SIREN score is recalculated once an hour from every source, usually 10–30 minutes past the hour. News and alerts are live.';if(h>2){f.classList.add('stale');f.title='The newest SIREN score is '+Math.round(h)+' hours old. It normally updates every hour. News and alerts are still live.';f.insertAdjacentHTML('beforeend',' · OVERDUE')}}
// Sticky jump when fresh.json advances while this tab stays open.
(function(){var pill=document.getElementById('v2-new');if(!pill)return;
var bar=document.getElementById('sitebar');
var mark=+(bar&&bar.getAttribute('data-news'))||Date.now();
var base='';try{var can=document.querySelector('link[rel=canonical]');var p=new URL((can&&can.href)||location.href).pathname.replace(/\\/+$/,'');base=p.replace(/\\/index\\.html$/,'')||''}catch(e){}
function watch(){if(document.hidden||pill.getAttribute('data-due'))return;
fetch(base+'/api/fresh.json?m='+Math.floor(Date.now()/60000),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(f){if(!f||!f.news)return;if(Date.parse(f.news)>mark+1500){pill.hidden=false;pill.setAttribute('data-due','1')}}).catch(function(){})}
pill.querySelector('button').addEventListener('click',function(){var u=new URL(location.href);u.searchParams.set('r',Date.now().toString(36));u.hash='breaking';location.replace(u.toString())});
setInterval(watch,60000);document.addEventListener('visibilitychange',function(){if(!document.hidden)watch()});setTimeout(watch,4000)})();
})();`;


// TRACKING GRAPHICS, PizzINT-style: a week of readings as a banded area chart,
// a gauge per pillar, a light per source, and a scrolling headline ticker.
// All inline SVG/CSS drawn at build time from data/, so they cost no script.
const BAND = [[0, 35, '#4FB3FF'], [35, 55, '#4ADE80'], [55, 70, '#FFD23F'], [70, 85, '#FF8A2B'], [85, 100, '#FF3B3B']];
function weekChart(history) {
  const end = history.length ? Date.parse(history[history.length - 1].t) : Date.now();
  const pts = history.filter((h) => Number.isFinite(h.score) && end - Date.parse(h.t) <= 7 * 864e5);
  if (pts.length < 2) return '';
  const W = 720, H = 200, PL = 34, PB = 22, t0 = Date.parse(pts[0].t), span = Math.max(1, end - t0);
  const x = (t) => PL + ((Date.parse(t) - t0) / span) * (W - PL - 24);
  const y = (v) => 8 + (1 - v / 100) * (H - PB - 8);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.score).toFixed(1)}`).join('');
  const area = `${line}L${x(pts[pts.length - 1].t).toFixed(1)},${y(0)}L${x(pts[0].t).toFixed(1)},${y(0)}Z`;
  const bands = BAND.map(([a, b, c]) => `<rect x="${PL}" y="${y(b)}" width="${W - PL - 6}" height="${(y(a) - y(b)).toFixed(1)}" fill="${c}" opacity=".07"/><text x="${PL - 6}" y="${(y((a + b) / 2) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="${c}" font-family="IBM Plex Mono,monospace">${5 - BAND.findIndex((q) => q[0] === a)}</text>`).join('');
  const days = []; for (let d = 0; d <= 7; d++) { const t = t0 + (span * d) / 7; days.push(`<text x="${(PL + (d / 7) * (W - PL - 24)).toFixed(1)}" y="${H - 6}" font-size="10" fill="#8A94A3" text-anchor="middle" font-family="IBM Plex Mono,monospace">${new Date(t).toISOString().slice(5, 10)}</text>`); }
  const last = pts[pts.length - 1];
  return `<svg class="v2-week" viewBox="0 0 ${W} ${H}" role="img" aria-label="Composite score over the last 7 days, ${pts.length} readings, now ${last.score.toFixed(1)}">
<defs><linearGradient id="wkg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4ADE80" stop-opacity=".45"/><stop offset="1" stop-color="#4ADE80" stop-opacity="0"/></linearGradient></defs>
${bands}<path d="${area}" fill="url(#wkg)"/><path d="${line}" fill="none" stroke="#4ADE80" stroke-width="2"/>
<circle cx="${x(last.t).toFixed(1)}" cy="${y(last.score).toFixed(1)}" r="5" fill="#4ADE80"><animate attributeName="r" values="4;8;4" dur="1.6s" repeatCount="indefinite"/></circle>${days}</svg>`;
}
const PILLAR_HUE = { capability: '#6ea8fe', compute: '#c792ea', attention: '#ffb020', governance: '#5fd08a', markets: '#ff8f6b' };
function gauges(pillars) {
  return (pillars || []).map((p) => {
    const v = Number.isFinite(p.score) ? p.score : null, c = PILLAR_HUE[p.id] || '#AEB7C3';
    const R = 34, C = Math.PI * R, frac = v == null ? 0 : v / 100;
    const label = v == null ? (p.dark ? 'DARK' : (baselineCompact(p.baseline_days, p.baseline_required) ?? 'CALIBRATING')) : v.toFixed(0);
    return `<div class="v2-gauge"><svg viewBox="0 0 90 56" aria-hidden="true"><path d="M11 50a34 34 0 0 1 68 0" fill="none" stroke="#1E2633" stroke-width="9" stroke-linecap="round"/>${v == null ? '' : `<path d="M11 50a34 34 0 0 1 68 0" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(1)} ${C.toFixed(1)}"/>`}<text x="45" y="48" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-weight="700" font-size="${v == null ? 9 : 16}" fill="${v == null ? '#6B7686' : '#fff'}">${label}</text></svg><span style="color:${c}">${esc(String(p.name || p.id).toUpperCase())}</span></div>`;
  }).join('');
}
function sourceLights(sources) {
  return (sources || []).map((x) => {
    const st = x.ok ? 'src-live' : x.uncalibrated ? 'src-cal' : 'src-dark';
    const wait = st === 'src-cal' ? baselinePhrase(x.baseline_days, x.baseline_required) : null;
    const calTitle = wait ? `reporting, awaiting baseline, ${wait}` : 'reporting, awaiting baseline';
    return `<span class="v2-src ${st}" title="${esc(x.label || x.id)}: ${st === 'src-live' ? 'live and scored' : st === 'src-cal' ? calTitle : 'not answering'}"><i></i>${esc(String(x.label || x.id).toUpperCase())}</span>`;
  }).join('');
}
function ticker(items, href) {
  const top = (items || []).slice().sort((a, b) => String(b.published_at).localeCompare(String(a.published_at))).slice(0, 14);
  if (!top.length) return '';
  // The wire stays on the site. Each scored item has a permanent page; the
  // outlet URL lives there, one click further on.
  const run = top.map((i) => {
    const internal = i && i.id;
    const dest = internal ? href(`/item/${slugFor(i)}.html`) : (i.url || '');
    return `<a href="${esc(dest)}"${internal ? '' : ' rel="noopener"'}>${esc(String(i.source || '').toUpperCase())} · ${esc(i.title)}</a>`;
  }).join('<b>◆</b>');
  return `<div class="v2-ticker" aria-label="Latest AI headlines"><span class="lbl">LIVE WIRE</span><div class="trk"><div class="run">${run}<b>◆</b>${run}</div></div></div>`;
}

function topStories(items, n = 3) {
  return (items || [])
    .filter((i) => i && i.id && i.title)
    .slice()
    .sort((a, b) => (b.score || 0) - (a.score || 0) || String(b.published_at).localeCompare(String(a.published_at)))
    .slice(0, n);
}

function storyListLd(ctx, ranked) {
  if (!ranked.length) return '';
  const entity = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Scored stories on this ${brand.NAME} reading`,
    itemListElement: ranked.map((i, n) => ({
      '@type': 'ListItem',
      position: n + 1,
      name: i.title,
      url: ctx.url(`/item/${slugFor(i)}.html`),
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(entity).replace(/</g, '\\u003c')}</script>`;
}

/** The path off the score: the stories, the charts people stay on, and the alert. */
function readNext(ctx, href, items) {
  const ranked = topStories(items, 3);
  const lis = ranked.map((i) => `<li><a href="${esc(href(`/item/${slugFor(i)}.html`))}">${esc(i.title)}</a>${Number.isFinite(i.score) ? `<b>${esc(num(i.score, 1))}</b>` : ''}</li>`).join('');
  return `<nav class="v2-next" id="read-next" data-sec="Read next" aria-labelledby="v2-next-h">
  <h2 id="v2-next-h" class="v2-sr">Which scored stories sit on this reading?</h2>
  <p class="v2-next__k">SCORED ON THIS READING</p>
  ${lis ? `<ol>${lis}</ol>` : '<p class="v2-next__empty">No scored stories in this window.</p>'}
  <p class="v2-next__more">
    <a href="${esc(href('/news.html'))}">Which AI stories has ${esc(brand.NAME)} scored in this window?</a>
    <a href="${esc(href('/charts.html'))}">What AI charts does ${esc(brand.NAME)} publish?</a>
    <a href="${esc(href('/alerts.html'))}">How do I get alerts when ${esc(brand.NAME)} moves?</a>
  </p>
</nav>
${storyListLd(ctx, ranked)}`;
}


// ---------- THE DASHBOARD (score first, then why) ----------
const SRC_NAME = {
  arxiv: 'arXiv preprints', 'github-releases': 'GitHub releases', huggingface: 'Hugging Face uploads',
  'hf-datasets': 'Hugging Face datasets', openrouter: 'OpenRouter models', 'sec-fts': 'SEC filings',
  stockanalysis: 'AI chip stocks', vastai: 'GPU rental prices', datacrunch: 'DataCrunch GPU prices',
  hn: 'Hacker News', wikipedia: 'Wikipedia pageviews', 'wikipedia-zh': 'Chinese Wikipedia pageviews',
  'intelligence-arena': 'IntelligenceArena mentions', 'federal-register': 'US Federal Register',
  govuk: 'GOV.UK', kalshi: 'Kalshi', manifold: 'Manifold', polymarket: 'Polymarket',
};
const RULE_TXT = {
  frozen_dark_pillar: 'The level is held while any pillar is dark, so a missing input can never move it.',
  deadband: 'The score is inside the dead band around the boundary, so the level holds.',
  dwell: 'The score has not stayed past the boundary long enough yet.',
  min_interval: 'Too soon after the last change; levels move at most once per window.',
  quorum: 'Not enough pillars agree with the move, so one loud pillar cannot drag the level.',
  locked: 'The level is locked after a recent change.',
  insufficient_history: 'Not enough recent readings to confirm a move.',
  no_live_pillars: 'No pillar is live, so nothing can be scored.',
  none: 'No boundary is close; the level simply holds.',
  escalate: 'The level just went up.', deescalate: 'The level just went down.', genesis: 'The first reading.',
};
const srcName = (x) => SRC_NAME[x.id] || x.label || x.id;
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function agoTxt(iso, nowMs) {
  const t = Date.parse(iso); if (!Number.isFinite(t)) return 'never';
  const m = Math.max(0, Math.round((nowMs - t) / 60000));
  return m < 2 ? 'just now' : m < 90 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
}

function dial(state, L) {
  const has = Number.isFinite(state.score);
  const v = has ? state.score : 0;
  const deg = !!state.degraded || (state.dark_pillars && state.dark_pillars.length > 0);
  const cx = 160, cy = 150, R = 120, W = 24;
  const pt = (val, r) => { const a = Math.PI * (1 - val / 100); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const arc = (a, b, c) => {
    const live = has && v >= a && v < b;
    const [x1, y1] = pt(a, R), [x2, y2] = pt(b, R);
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="${live ? W + 4 : W}" fill="none" opacity="${!has ? 0.2 : live ? 1 : 0.28}"/>`;
  };
  const ticks = [0, 35, 55, 70, 85, 100].map((t) => {
    const [a, b] = pt(t, R - 16), [c, d] = pt(t, R + 14);
    return `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" stroke="#6B7686" stroke-width="2"/><text x="${pt(t, R + 28)[0].toFixed(1)}" y="${(pt(t, R + 28)[1] + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#8A94A3" font-family="IBM Plex Mono,monospace">${t}</text>`;
  }).join('');
  // Progress track: thin inner arc showing 0→score fill so the reading is obvious at a glance.
  const [px0, py0] = pt(0, R - 34), [px1, py1] = pt(Math.max(0.5, v), R - 34);
  const progress = has
    ? `<path d="M${px0.toFixed(1)} ${py0.toFixed(1)}A${R - 34} ${R - 34} 0 0 1 ${px1.toFixed(1)} ${py1.toFixed(1)}" stroke="${bandColorOf(v)}" stroke-width="6" fill="none" opacity=".9" stroke-linecap="round"/>`
    : '';
  const ang = 180 * (v / 100) - 90;
  const needle = has
    ? `<g class="v2-needle" style="--to:${ang.toFixed(1)}deg;transform-origin:${cx}px ${cy}px">
        <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R + 6}" stroke="#fff" stroke-width="4" stroke-linecap="round" ${deg ? 'stroke-dasharray="6 5"' : ''}/>
        <circle cx="${cx}" cy="${cy}" r="9" fill="${deg ? 'none' : '#fff'}" stroke="#fff" stroke-width="3"/>
      </g>`
    : '';
  const label = has ? v.toFixed(1) : '—';
  const sub = deg ? 'DEGRADED · PROVISIONAL' : 'OF 100';
  return `<svg class="v2-dial" viewBox="0 0 320 222" role="img" aria-label="${has ? `Score ${v.toFixed(1)} of 100, SIREN ${state.level}${deg ? ', degraded' : ''}` : 'No score'}">
${BAND.map(([a, b, c]) => arc(a, b, c)).join('')}${ticks}${progress}${needle}
<text x="${cx}" y="${cy + 50}" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-weight="700" font-size="40" fill="#fff"${has ? ` data-count="${v.toFixed(1)}"` : ''}>${label}</text>
<text x="${cx}" y="${cy + 68}" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="11" fill="${deg ? '#FACC15' : bandColorOf(v)}" letter-spacing="1.5">${sub}</text></svg>`;
}

function levelFromScore(v) { if (!Number.isFinite(v)) return null; const i = BAND.findIndex(([a, b]) => v >= a && v < b); return i < 0 ? 1 : 5 - i; }
function bandColorOf(v) { const l = levelFromScore(v); return (LEVEL[l] || LEVEL[4]).color; }
function deltaAt(rows, nowMs, hours) {
  const cur = rows[rows.length - 1]; if (!cur) return null;
  const target = nowMs - hours * 3600e3;
  let best = null;
  for (const r of rows) { const t = Date.parse(r.t); if (t <= target + 20 * 60e3) best = r; }
  return best && best !== cur && Number.isFinite(best.score) ? cur.score - best.score : null;
}
const chip = (label, d) => d === null ? `<span class="v2-dchip mute">${label} —</span>` : `<span class="v2-dchip ${d > 0.05 ? 'up' : d < -0.05 ? 'dn' : ''}">${label} ${d > 0.05 ? '▲' : d < -0.05 ? '▼' : '='}${Math.abs(d).toFixed(1)}</span>`;

function chart(rows, hours, id) {
  const end = rows.length ? Date.parse(rows[rows.length - 1].t) : Date.now();
  const pts = rows.filter((h) => Number.isFinite(h.score) && (hours === Infinity || end - Date.parse(h.t) <= hours * 3600e3));
  if (pts.length < 2) return `<p class="v2-nodata">Not enough readings yet for this range.</p>`;
  const W = 760, H = 240, PL = 34, PR = 12, PB = 24, T = 10;
  const t0 = Date.parse(pts[0].t), span = Math.max(1, end - t0);
  const x = (t) => PL + ((Date.parse(t) - t0) / span) * (W - PL - PR);
  const y = (v) => T + (1 - v / 100) * (H - PB - T);
  // Lines need no more points than the chart has pixels: ~240 across 714 px.
  // Every reading still drives the level marks and degraded ticks below.
  const step = Math.ceil(pts.length / 240);
  const drawn = step > 1 ? pts.filter((_, i) => i % step === 0 || i === pts.length - 1) : pts;
  const path = (get) => { let d = '', pen = false; for (const p of drawn) { const v = get(p); if (!Number.isFinite(v)) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(v).toFixed(1)}`; pen = true; } return d; };
  const bands = BAND.map(([a, b, c]) => `<rect x="${PL}" y="${y(b).toFixed(1)}" width="${W - PL - PR}" height="${(y(a) - y(b)).toFixed(1)}" fill="${c}" opacity=".06"/>`).join('');
  const grid = [0, 35, 55, 70, 85, 100].map((g) => `<text x="${PL - 6}" y="${(y(g) + 4).toFixed(1)}" text-anchor="end" font-size="10" fill="#8A94A3" font-family="IBM Plex Mono,monospace">${g}</text>`).join('');
  const lines = Object.entries(PILLAR_HUE).map(([pid, c]) => `<path d="${path((p) => p.pillars && p.pillars[pid])}" fill="none" stroke="${c}" stroke-width="1.2" opacity=".55" class="pl pl-${pid}"/>`).join('');
  const marks = []; for (let i = 1; i < pts.length; i++) if (pts[i].level !== pts[i - 1].level) marks.push(`<g><line x1="${x(pts[i].t).toFixed(1)}" x2="${x(pts[i].t).toFixed(1)}" y1="${T}" y2="${H - PB}" stroke="#fff" stroke-dasharray="3 3" opacity=".6"/><text x="${(x(pts[i].t) + 4).toFixed(1)}" y="${T + 12}" font-size="10" fill="#fff" font-family="IBM Plex Mono,monospace">→ ${pts[i].level}</text></g>`);
  const deg = pts.filter((p) => p.degraded).map((p) => `<rect x="${(x(p.t) - 1).toFixed(1)}" y="${H - PB - 4}" width="2" height="4" fill="#FACC15"/>`).join('');
  const n = 6, labels = []; for (let i = 0; i <= n; i++) { const t = t0 + (span * i) / n; const d = new Date(t).toISOString(); labels.push(`<text x="${(PL + (i / n) * (W - PL - PR)).toFixed(1)}" y="${H - 6}" font-size="10" fill="#8A94A3" text-anchor="middle" font-family="IBM Plex Mono,monospace">${hours <= 24 ? d.slice(11, 16) : d.slice(5, 10)}</text>`); }
  const last = pts[pts.length - 1];
  return `<svg class="v2-hchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Composite and pillar scores, ${pts.length} readings, now ${last.score.toFixed(1)}">
<defs><linearGradient id="hg-${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4ADE80" stop-opacity=".35"/><stop offset="1" stop-color="#4ADE80" stop-opacity="0"/></linearGradient></defs>
${bands}${grid}${lines}<path d="${path((p) => p.score)}L${x(last.t).toFixed(1)},${y(0)}L${x(pts[0].t).toFixed(1)},${y(0)}Z" fill="url(#hg-${id})"/><path d="${path((p) => p.score)}" fill="none" stroke="#4ADE80" stroke-width="2.5"/>${marks.join('')}${deg}
<circle cx="${x(last.t).toFixed(1)}" cy="${y(last.score).toFixed(1)}" r="5" fill="#4ADE80"/>${labels.join('')}</svg>`;
}

function historyPanel(rows) {
  const R = [['24H', 24], ['7D', 168], ['30D', 720], ['ALL', Infinity]];
  // Tip #332: card H3 is question-shaped (screen-reader); pixel chrome stays visual (§3.3).
  return `<div class="v2-card v2-hist" id="trend" data-sec="Trend">
  <div class="row sb"><h3 id="v2-trend-h"><span class="v2-sr">What is the score trend?</span><span aria-hidden="true">${icon('eye', 3, '#4ADE80')}${pixelText('THE TREND', 3, '#FFFFFF')}</span></h3><span class="live">${rows.length} READINGS</span></div>
  <div class="v2-tabs" role="tablist">${R.map(([l], i) => `<input type="radio" name="v2r" id="v2r${i}" ${i === 1 ? 'checked' : ''}><label for="v2r${i}">${l}</label>`).join('')}
  ${R.map(([l, h], i) => `<div class="v2-tabp" data-i="${i}">${chart(rows, h, i)}</div>`).join('')}</div>
  <div class="v2-legend"><span><i style="background:#4ADE80;height:3px"></i>COMPOSITE</span>${Object.entries(PILLAR_HUE).map(([p, c]) => `<span><i style="background:${c}"></i>${esc(p.toUpperCase())}</span>`).join('')}<span><i style="background:#FACC15;width:3px;height:8px"></i>DEGRADED</span><span>┆ LEVEL CHANGE</span></div>
</div>`;
}

function spark(rows, pid) {
  const pts = rows.slice(-72).map((r) => r.pillars && r.pillars[pid]);
  if (pts.filter(Number.isFinite).length < 2) return '<svg class="v2-spark" viewBox="0 0 120 28"></svg>';
  let d = '', pen = false;
  pts.forEach((v, i) => { if (!Number.isFinite(v)) { pen = false; return; } d += `${pen ? 'L' : 'M'}${(i / (pts.length - 1) * 118 + 1).toFixed(1)},${(26 - v / 100 * 24).toFixed(1)}`; pen = true; });
  return `<svg class="v2-spark" viewBox="0 0 120 28" aria-hidden="true"><path d="${d}" fill="none" stroke="${PILLAR_HUE[pid] || '#AEB7C3'}" stroke-width="1.6"/></svg>`;
}

// PHONE FOLD (from cursor/mobile-optimize-8127 + site-retention-fold-8040):
// under 721px the first screen is breaking, the reading, this card and the
// signup. Spark of the composite, three pillar movers with short labels, and
// one control into the evidence board. Hidden on wider screens, where the dial
// and the loud panel carry the same facts.
const SHORT_PILLAR = { capability: 'CAPABILITY', compute: 'COMPUTE', attention: 'ATTENTION', governance: 'GOVERNANCE', markets: 'MARKETS' };

function scoreSpark(rows) {
  const pts = (rows || []).slice(-72).map((r) => r.score).filter(Number.isFinite);
  if (pts.length < 2) return '';
  const W = 280, H = 40, pad = 3;
  const lo = Math.min(...pts), hi = Math.max(...pts), span = Math.max(1, hi - lo);
  const x = (i) => pad + (i / (pts.length - 1)) * (W - pad * 2);
  const y = (v) => pad + (1 - (v - lo) / span) * (H - pad * 2);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const last = pts[pts.length - 1];
  return `<svg class="v2-phone__spark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Composite score over the last ${pts.length} readings, now ${last.toFixed(1)} of 100"><path d="${d}"/><circle cx="${x(pts.length - 1).toFixed(1)}" cy="${y(last).toFixed(1)}" r="3.5"/></svg>`;
}

/** The pillars that moved this hour, topped up with the loudest live ones. */
export function phoneMovers(wm, state) {
  const fromHour = ((wm && wm.pillar_deltas) || []).slice(0, 3);
  const have = new Set(fromHour.map((p) => p.id));
  const fill = (state.pillars || [])
    .filter((p) => Number.isFinite(p.score) && !p.dark && !have.has(p.id))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, 3 - fromHour.length))
    .map((p) => ({ id: p.id, name: p.name, kind: 'hold', delta: null, score: p.score }));
  return fromHour.concat(fill).slice(0, 3);
}

function phoneFold(wm, state, rows, href) {
  const movers = phoneMovers(wm, state).map((p) => {
    const label = SHORT_PILLAR[p.id] || String(p.name || p.id).toUpperCase();
    let val;
    if (p.kind === 'live') val = '<b class="dn">BACK LIVE</b>';
    else if (p.kind === 'dark') val = '<b class="mute">WENT DARK</b>';
    else if (Number.isFinite(p.delta)) val = `<b class="${p.delta > 0 ? 'up' : p.delta < 0 ? 'dn' : ''}">${p.delta > 0 ? '▲' : p.delta < 0 ? '▼' : '='}${Math.abs(p.delta).toFixed(1)}</b>`;
    else if (Number.isFinite(p.score)) val = `<b>${num(p.score, 1)}</b>`;
    else val = '<b class="mute">—</b>';
    return `<li><span>${esc(label)}</span>${val}</li>`;
  }).join('');
  return `<div class="v2-phone" aria-label="This hour at a glance">
  ${scoreSpark(rows)}
  <ul class="v2-phone__mv">${movers || '<li><span>NO PILLAR MOVED</span><b class="mute">—</b></li>'}</ul>
  <p class="v2-phone__acts"><a class="v2-phone__ev" href="#v2-more" data-v2-more-open>See the evidence ↓</a><a href="${esc(href('/evidence.html'))}">What backs the number?</a></p>
</div>`;
}

// YOUR WATCHLIST (from cursor/site-retention-fold-8040): star pillars in this
// browser; the "since your last visit" strip names a watched pillar that moved
// 3+ points. localStorage only, nothing leaves the device.
function watchPanel(state) {
  const lis = (state.pillars || []).map((p) => {
    const live = Number.isFinite(p.score) && !p.dark;
    return `<li><button type="button" class="v2-watch__star" data-watch-pillar="${esc(p.id)}" aria-pressed="false" aria-label="Watch ${esc(p.name)}">☆</button><a href="#loud"><b>${esc(SHORT_PILLAR[p.id] || String(p.name || p.id).toUpperCase())}</b><span class="${live ? '' : 'mute'}">${live ? num(p.score, 1) : (p.dark ? 'DARK' : 'CALIB')}</span></a></li>`;
  }).join('');
  return `<section class="v2-watch" id="watch" data-sec="Watch" aria-labelledby="v2-watch-h">
  <div class="v2-sec"><h2 id="v2-watch-h" class="v2-sr">Which pillars am I watching?</h2><div aria-hidden="true">${pixelText('YOUR WATCHLIST', 4, '#FFFFFF', 'fit')}</div><span>THIS BROWSER ONLY · NO ACCOUNT</span></div>
  <p class="v2-watch__note">Star a pillar. On your next visit, a watched pillar that moved 3 or more points shows up in the “since your last visit” line. Nothing leaves this device.</p>
  <ul class="v2-watch__l">${lis}</ul>
  <p class="v2-watch__out" id="v2-watch-out" hidden role="status"></p>
</section>`;
}

const WATCH_JS = `(function(){var K='siren.watch.v1';
function load(){try{return JSON.parse(localStorage.getItem(K)||'null')||{pillars:[]}}catch(e){return{pillars:[]}}}
function paint(){var set={};(load().pillars||[]).forEach(function(id){set[id]=1});var names=[];
[].slice.call(document.querySelectorAll('[data-watch-pillar]')).forEach(function(b){var on=!!set[b.getAttribute('data-watch-pillar')];b.setAttribute('aria-pressed',on?'true':'false');b.textContent=on?'★':'☆';if(on){var n=b.parentNode.querySelector('b');names.push(n?n.textContent:'')}});
var out=document.getElementById('v2-watch-out');if(out){out.hidden=!names.length;out.textContent=names.length?'Watching '+names.join(', ')+' in this browser.':''}}
document.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-watch-pillar]');if(!b)return;var w=load(),l=w.pillars||[],id=b.getAttribute('data-watch-pillar'),i=l.indexOf(id);if(i>=0)l.splice(i,1);else l.push(id);w.pillars=l;try{localStorage.setItem(K,JSON.stringify(w))}catch(x){}paint()});
paint()})();`;

// The evidence board is a <details>, closed on phones. Open it for the fold
// button, and whenever a hash (rail, room finder, shared link) points inside it.
const MORE_JS = `(function(){var d=document.getElementById('v2-more');if(!d)return;
function inside(){var h=location.hash;if(!h||h.length<2)return false;var t=null;try{t=document.getElementById(decodeURIComponent(h.slice(1)))}catch(e){}return !!(t&&t!==d&&d.contains(t))}
function sync(){if(inside()&&!d.open){d.open=true;var t=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(t)t.scrollIntoView()}}
sync();window.addEventListener('hashchange',sync);
[].slice.call(document.querySelectorAll('[data-v2-more-open]')).forEach(function(a){a.addEventListener('click',function(){d.open=true})})})();`;

function loudPanel(state, rows, wm) {
  const by = {}; for (const s of state.sources || []) (by[s.pillar] = by[s.pillar] || []).push(s);
  const movers = (wm && wm.top_items) || [];
  const rowsHtml = (state.pillars || []).map((p) => {
    const meta = PILLAR_META[p.id] || {};
    const live = Number.isFinite(p.score) && !p.dark;
    const status = live ? num(p.score, 1) : p.dark ? 'DARK' : (baselineCompact(p.baseline_days, p.baseline_required) ?? 'CALIBRATING');
    const share = Number.isFinite(p.weight_share) && p.weight_share > 0 ? `${Math.round(p.weight_share * 100)}% OF THE SCORE` : 'NOT IN THE SCORE';
    const wait = baselinePhrase(p.baseline_days, p.baseline_required);
    const why = live ? `Running at the ${ordinal(Math.round((p.percentile || 0) * 100))} percentile of the last year.` : p.dark ? 'No source answered this hour, so the pillar is left out and the level is held.' : (wait ? `Its sources report. The baseline is ${wait} on the current definition, so it is shown and not scored.` : 'Its sources report, but none has a year of baseline yet, so it is shown and not scored.');
    // Top contributing live source: highest percentile among scored sources on this pillar.
    const scoredSrc = (by[p.id] || []).filter((s) => s.ok && Number.isFinite(s.percentile));
    scoredSrc.sort((a, b) => b.percentile - a.percentile);
    const top = scoredSrc[0];
    const topLine = top
      ? ` Loudest input: <b>${esc(srcName(top))}</b> at the ${ordinal(Math.round(top.percentile * 100))} percentile` +
        (Number.isFinite(top.value) ? ` (${Number(top.value).toLocaleString('en-US')} ${esc(top.unit || '')}).` : '.')
      : '';
    const srcs = (by[p.id] || []).map((s) => {
      const days = s.uncalibrated ? baselinePhrase(s.baseline_days, s.baseline_required) : null;
      return `<li class="${s.ok ? 'ok' : s.uncalibrated ? 'cal' : 'bad'}"><b>${esc(srcName(s))}</b> ${Number.isFinite(s.value) ? `${Number(s.value).toLocaleString('en-US')} ${esc(s.unit || '')}` : ''}${s.ok && Number.isFinite(s.percentile) ? ` · ${ordinal(Math.round(s.percentile * 100))} pct` : s.uncalibrated ? ` · awaiting baseline${days ? `, ${esc(days)}` : ''}` : !s.ok ? ' · not answering' : ''}</li>`;
    }).join('');
    return `<details class="v2-loud"${live && p.score >= 60 ? ' open' : ''}><summary><span class="pn" style="color:${PILLAR_HUE[p.id]}">${esc(p.name.toUpperCase())}</span><span class="t"><i style="width:${live ? p.score.toFixed(1) : 0}%;background:${PILLAR_HUE[p.id]}"></i></span>${spark(rows, p.id)}<b class="${live ? '' : 'mute'}">${status}</b></summary>
  <p>${esc(meta.blurb || '')} ${esc(why)}${topLine} <span class="sh">${share}</span></p><ul>${srcs}</ul></details>`;
  }).join('');
  const newsBits = movers.slice(0, 2).map((i) => `<li><a href="${esc(i.url)}" rel="noopener">${esc(i.title)}</a></li>`).join('');
  return `<div class="v2-card" id="loud" data-sec="What’s loud"><div class="row sb"><h3 id="v2-loud-h"><span class="v2-sr">What pillars are loud right now?</span><span aria-hidden="true">${icon('speaker', 3)}${pixelText("WHAT'S LOUD", 3, '#FFFFFF')}</span></h3><span class="live">TAP A PILLAR</span></div>${rowsHtml}
  ${newsBits ? `<p class="v2-loudnews">Stories moving with this hour:</p><ul class="v2-mvi">${newsBits}</ul>` : ''}
  <p class="v2-formula" id="v2-formula"></p></div>`;
}

function healthStrip(state, href) {
  const now = Date.parse(state.generated_at);
  const srcs = state.sources || [];
  const scored = srcs.filter((s) => s.ok).length;
  const reporting = srcs.filter((s) => s.ok || s.uncalibrated).length;
  const bad = srcs.filter((s) => !s.ok && !s.uncalibrated);
  const liveP = (state.pillars || []).filter((p) => Number.isFinite(p.score) && !p.dark).length;
  const totalP = (state.pillars || []).length;
  const h = state.health || {};
  const lag = Number.isFinite(h.typical_lag_minutes) ? h.typical_lag_minutes : null;
  const next = h.expected_next_run_utc ? String(h.expected_next_run_utc).slice(11, 16) + 'Z' : null;
  const chips = srcs.map((s) => {
    const cls = s.ok ? 'ok' : s.uncalibrated ? 'cal' : 'bad';
    const tip = s.ok || s.uncalibrated
      ? `${srcName(s)} · last ${agoTxt(s.observed_at || s.last_ok, now)}`
      : `${srcName(s)} · DOWN · last good ${agoTxt(s.last_ok, now)}`;
    return `<span class="v2-hchip ${cls}" title="${esc(tip)}"><i></i>${esc(srcName(s))}</span>`;
  }).join('');
  return `<div class="v2-hstrip" id="health-strip" data-sec="Source health">
  <div class="v2-hstrip__sum">
    <b class="${bad.length || state.degraded ? 'amber' : 'green'}">${state.degraded ? 'DEGRADED' : 'LIVE'}</b>
    <span>${reporting}/${srcs.length} reporting · ${scored} scored · score from ${liveP}/${totalP} pillars</span>
    <span class="mute">Hourly at :07 UTC${lag != null ? ` · typically ~${lag} min late` : ''}${next ? ` · next ~${next}` : ''}. “Overdue” means the scheduler queued late — not that the last reading is wrong.</span>
  </div>
  <div class="v2-hstrip__chips">${chips}</div>
  <p class="v2-hstrip__links"><a href="#health">Full health table ↓</a> · <a href="${href('/bias.html')}">Known biases</a> · <a href="${href('/reference-plan.html')}">Reference plan</a></p>
</div>`;
}

function degradedBanner(state, href) {
  if (!state.degraded && !(state.dark_pillars && state.dark_pillars.length)) return '';
  const now = Date.parse(state.generated_at);
  const dark = (state.pillars || []).filter((p) => p.dark).map((p) => p.name);
  const bad = (state.sources || []).filter((s) => !s.ok && !s.uncalibrated);
  const liveP = (state.pillars || []).filter((p) => Number.isFinite(p.score) && !p.dark).length;
  const scored = (state.sources || []).filter((s) => s.ok).length;
  const parts = [];
  if (dark.length) {
    parts.push(`<b>${esc(dark.join(', '))}</b> ${dark.length === 1 ? 'is' : 'are'} dark — the level is held so a missing pillar cannot move it.`);
  }
  if (bad.length) {
    parts.push(`Down: ${bad.map((s) => `${esc(srcName(s))} (last good ${agoTxt(s.last_ok, now)})`).join('; ')}.`);
  }
  parts.push(`Impact: the composite still uses ${liveP} live pillar${liveP === 1 ? '' : 's'} and ${scored} scored source${scored === 1 ? '' : 's'}; dark pillars are left out of the mean, not filled with zeros.`);
  const sh = state.shadow;
  if (sh && Number.isFinite(sh.score) && !sh.error) {
    parts.push(`Shadow score with proposed calibrations: <b>${num(sh.score, 1)}</b> (not official — see <a href="${href('/reference-plan.html')}">reference plan</a>).`);
  }
  return `<aside class="v2-deg" id="degraded" role="status">${icon('shield', 3, '#FACC15')}<div><p class="k">WHY THIS READING IS DEGRADED</p><p>${parts.join(' ')}</p><p><a href="#health">Source-by-source ↓</a></div></aside>`;
}

function shadowNote(state, href) {
  const sh = state.shadow;
  if (!sh || sh.error || !Number.isFinite(sh.score)) return '';
  if (state.degraded) return ''; // already shown in degradedBanner
  const delta = Number.isFinite(sh.delta_vs_official) ? sh.delta_vs_official : sh.score - state.score;
  const add = Array.isArray(sh.addenda_sources) ? sh.addenda_sources.join(', ') : 'addenda';
  return `<p class="v2-shadow">Proposed calibrations (${esc(add)}): shadow score <b>${num(sh.score, 1)}</b>${Number.isFinite(delta) ? ` · ${delta >= 0 ? '+' : ''}${delta.toFixed(1)} vs official` : ''}. Not in the receipt. <a href="${href('/reference-plan.html')}">How cutover works →</a></p>`;
}

function healthPanel(state) {
  const now = Date.parse(state.generated_at);
  const srcs = state.sources || [];
  const scored = srcs.filter((s) => s.ok).length, cal = srcs.filter((s) => s.uncalibrated).length, bad = srcs.filter((s) => !s.ok && !s.uncalibrated);
  const h = state.health || {};
  const next = h.expected_next_run_utc ? String(h.expected_next_run_utc).slice(11, 16) + ' UTC' : null;
  const lag = Number.isFinite(h.typical_lag_minutes) ? h.typical_lag_minutes : null;
  const dark = (state.pillars || []).filter((p) => p.dark).map((p) => p.name);
  const why = [];
  if (dark.length) why.push(`<b>${esc(dark.join(', '))}</b> ${dark.length > 1 ? 'are' : 'is'} dark: ${bad.map((s) => `${esc(srcName(s))} (last answered ${agoTxt(s.last_ok, now)})`).join(', ') || 'no source answered'}.`);
  else if (bad.length) why.push(`${bad.map((s) => `${esc(srcName(s))} last answered ${agoTxt(s.last_ok, now)}`).join('; ')}.`);
  const calP = (state.pillars || []).filter((p) => !p.dark && !Number.isFinite(p.score)).map((p) => p.name);
  if (calP.length) why.push(`<b>${esc(calP.join(', '))}</b> is still building its baseline, so it is shown but left out of the score.`);
  why.push(esc(RULE_TXT[state.rule_fired] || ''));
  const impact = `The score is computed from ${(state.pillars || []).filter((p) => Number.isFinite(p.score) && !p.dark).length} of ${(state.pillars || []).length} pillars and ${scored} scored sources. Missing sources are omitted — never zeroed — so a dark pillar shrinks the average rather than inventing calm.`;
  const table = srcs.map((s) => {
    const last = s.ok || s.uncalibrated ? (s.observed_at || s.last_ok) : s.last_ok;
    const lastUtc = last ? String(last).slice(0, 19).replace('T', ' ') + 'Z' : 'never';
    return `<tr><td><span class="v2-dot ${s.ok ? 'ok' : s.uncalibrated ? 'cal' : 'bad'}"></span>${esc(srcName(s))}</td><td>${esc(String(s.pillar || '').toUpperCase())}</td><td>${s.ok ? 'SCORED' : s.uncalibrated ? 'REPORTING' : 'DOWN'}</td><td title="${esc(lastUtc)}">${s.ok || s.uncalibrated ? agoTxt(s.observed_at, now) : agoTxt(s.last_ok, now)}</td><td class="mute">${esc(lastUtc)}</td></tr>`;
  }).join('');
  return `<div class="v2-card v2-health" id="health" data-sec="Health">
  <div class="row sb"><h3 id="v2-health-h"><span class="v2-sr">How is source health right now?</span><span aria-hidden="true">${icon('shield', 3, state.degraded ? '#FACC15' : '#4ADE80')}${pixelText(state.degraded ? 'DEGRADED: WHY' : 'ALL SYSTEMS', 3, '#FFFFFF')}</span></h3><span class="live">${scored} SCORED · ${cal} REPORTING · ${bad.length} DOWN</span></div>
  <p>${why.filter(Boolean).join(' ')} ${esc(impact)}</p>
  <p class="v2-eta">Full index pass hourly at minute :07 UTC${lag ? `, usually about ${lag} min late under Actions load` : ''}${next ? `. Next expected around <b>${next}</b>` : ''}. News refreshes every ~15 min. A reading older than two hours is flagged overdue — that is scheduler drift, not a corrupted number.</p>
  <details ${state.degraded || bad.length ? 'open' : ''}><summary>Every source and when it last answered</summary><div class="v2-tw"><table><thead><tr><th>Source</th><th>Pillar</th><th>Status</th><th>Age</th><th>Last good (UTC)</th></tr></thead><tbody>${table}</tbody></table></div></details>
</div>`;
}

function movedPanel(wm, href) {
  if (!wm) return '';
  const pd = (wm.pillar_deltas || []).filter((p) => p.kind !== 'move' || Math.abs(p.delta) >= 0.1).slice(0, 5)
    .map((p) => p.kind === 'move' ? `<span>${esc(p.name)} <b class="${p.delta > 0 ? 'up' : 'dn'}">${p.delta > 0 ? '▲' : '▼'}${Math.abs(p.delta).toFixed(1)}</b></span>` : `<span>${esc(p.name)} <b class="${p.kind === 'live' ? 'up' : 'dn'}">${p.kind === 'live' ? 'BACK LIVE' : 'WENT DARK'}</b></span>`).join('');
  const d = wm.score_delta;
  const items = (wm.top_items || []).slice(0, 3).map((i) => `<li><a href="${esc(i.url)}" rel="noopener">${esc(i.title)}</a> <small>${esc(String(i.source || '').toUpperCase())}</small></li>`).join('');
  return `<div class="v2-card v2-moved" id="moved" data-sec="What moved"><div class="row sb"><h3 id="v2-moved-h"><span class="v2-sr">What moved this hour?</span><span aria-hidden="true">${icon('bolt', 3, '#4ADE80')}${pixelText('WHAT MOVED THIS HOUR', 3, '#FFFFFF')}</span></h3><a class="live" href="${href('/changelog.html')}">What moved the ${esc(brand.NAME)} score this hour? →</a> <a class="live" href="${href('/moves/')}">Where are the ${esc(brand.NAME)} index moves? →</a></div>
  <p class="v2-mv"><span>SCORE <b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${Number.isFinite(d) ? `${d > 0 ? '▲' : d < 0 ? '▼' : '='}${Math.abs(d).toFixed(1)}` : '—'}</b></span>${wm.level_change ? `<span>LEVEL <b class="up">${esc(String(wm.level_change.from ?? ''))} → ${esc(String(wm.level_change.to ?? ''))}</b></span>` : ''}${pd || '<span>No pillar moved more than a tenth of a point.</span>'}</p>
  ${items ? `<ul class="v2-mvi">${items}</ul>` : ''}</div>`;
}

function altPanel(alts) {
  if (!alts || !alts.length) return '';
  return `<details class="v2-card v2-alt" id="alt"><summary><h3 id="v2-alt-h" style="display:inline-flex"><span class="v2-sr">Which unconventional signals are watched?</span><span aria-hidden="true">${icon('eye', 3, '#56B0E0')}${pixelText('UNCONVENTIONAL SIGNALS', 3, '#FFFFFF')}</span></h3> <span class="live">NOT IN THE SCORE · TAP TO SHOW</span></summary>  <p>Raw readings SIREN collects every hour but does not score yet, because none has a year of baseline. Watch them; they cannot move the level.</p>
  <div class="v2-altg">${alts.map((a) => {
    const days = baselinePhrase(a.baseline_days, a.baseline_required);
    return `<div><b>${esc(SRC_NAME[a.id] || a.label || a.id)}</b><span class="n">${Number.isFinite(a.value) ? Number(a.value).toLocaleString('en-US') : '—'} <small>${esc(a.unit || '')}</small></span><small>${days ? `${esc(days)}. ` : ''}${esc(a.description || '')}</small></div>`;
  }).join('')}</div></details>`;
}

const DASH_JS = `(function(){var red=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('[data-count]').forEach(function(el){var to=+el.getAttribute('data-count');if(red||!isFinite(to))return;var t0=null;function f(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/1200);k=1-Math.pow(1-k,3);el.textContent=(to*k).toFixed(1);if(k<1)requestAnimationFrame(f)}requestAnimationFrame(f)});
var F=document.getElementById('v2-formula'),S=window.SIREN_PILLARS;if(F&&S){var l=S.filter(function(p){return typeof p.s==='number'&&isFinite(p.s)});if(l.length){var m=l.reduce(function(a,p){return a+p.s},0)/l.length,mx=Math.max.apply(null,l.map(function(p){return p.s}));F.innerHTML='<b>Recompute it:</b> 0.7 × mean('+l.map(function(p){return p.s.toFixed(1)}).join(', ')+') + 0.3 × max = 0.7 × '+m.toFixed(2)+' + 0.3 × '+mx.toFixed(2)+' = <b>'+(0.7*m+0.3*mx).toFixed(1)+'</b>. Pillars that are dark or still calibrating are left out.'}}
var v=document.querySelector('[data-verify-now]');if(v)v.addEventListener('click',function(e){var b=document.querySelector('[data-vfy-go]');var box=document.getElementById('vfy');if(box){e.preventDefault();box.scrollIntoView({behavior:red?'auto':'smooth',block:'start'});if(b&&!b.disabled)setTimeout(function(){b.click()},red?0:500)}});})();`;

function pmLink(slug, kind = 'market') {
  return polymarketUrl(`https://polymarket.com/${kind}/${encodeURIComponent(slug)}`, 'markets-strip');
}
function marketsPanel(ctx, href) {
  const pm = ctx.race && ctx.race.markets && ctx.race.markets.polymarket;
  const legs = pm && pm.horizon && Array.isArray(pm.horizon.legs) ? pm.horizon.legs.slice(0, 5) : [];
  const movers = (ctx.pmTop || []).slice().sort((a, b) => Math.abs(b.move || 0) - Math.abs(a.move || 0)).slice(0, 6);
  if (!legs.length && !movers.length) return '';
  const leg = (l) => `<a class="v2-pm" href="${esc(pmLink(l.slug))}" target="_blank" rel="noopener sponsored"><span>${esc(l.title)}</span><b>${pct(l.probability, 0)}</b><i class="${(l.change_1d || 0) > 0 ? 'up' : (l.change_1d || 0) < 0 ? 'dn' : ''}">${Number.isFinite(l.change_1d) && l.change_1d ? `${l.change_1d > 0 ? '▲' : '▼'}${Math.abs(l.change_1d * 100).toFixed(1)} 24H` : '— 24H'}</i><em>TRADE →</em></a>`;
  const mv = (m) => `<a class="v2-pm wide" href="${esc(pmLink(m.slug))}" target="_blank" rel="noopener sponsored"><span>${esc(m.question)}</span><i class="${(m.move || 0) > 0 ? 'up' : 'dn'}">${(m.move || 0) > 0 ? '▲' : '▼'}${Math.abs((m.move || 0) * 100).toFixed(0)} PTS</i><small>$${Math.round((m.volume || 0) / 1000).toLocaleString('en-US')}K VOL</small><em>TRADE →</em></a>`;
  return `${nationsHighlight({ href: (p) => href(p) }, ctx.nations)}<div class="v2-card v2-mkts" id="markets" data-sec="Markets">
  <div class="row sb"><h3 id="v2-mkts-h"><span class="v2-sr">Which AI prediction markets are live?</span><span aria-hidden="true">${icon('eye', 3, '#56B0E0')}${pixelText('AI PREDICTION MARKETS', 3, '#FFFFFF')}</span></h3><a class="live" href="${href('/race.html')}">Who is winning the AI race? →</a></div>  ${legs.length ? `<p class="v2-mq">${esc(pm.horizon.title)}</p><div class="v2-pmg">${legs.map(leg).join('')}</div>` : ''}
  ${movers.length ? `<p class="v2-mq">BIGGEST MOVERS ON AI QUESTIONS TODAY</p><div class="v2-pmg">${movers.map(mv).join('')}</div>` : ''}
  <p class="v2-pmn">Live odds from Polymarket. Links open Polymarket${MONETIZE.polymarket && MONETIZE.polymarket.ref ? ' (referral link)' : ''}. Prediction markets are restricted in some places; check the rules where you live. Not financial advice.</p>
</div>`;
}

function moltPanel(ctx, href) {
  const m = ctx.molt;
  if (!m) return '';
  const list = ((m.fresh && m.fresh.length ? m.fresh : m.posts) || []).slice(0, 5);
  if (!list.length) return '';
  const ago = (iso) => { const h = (Date.parse(ctx.state.generated_at) - Date.parse(iso)) / 36e5; return !Number.isFinite(h) ? '' : h < 1 ? 'NOW' : h < 48 ? `${Math.round(h)}H AGO` : `${Math.round(h / 24)}D AGO`; };
  return `<div class="v2-card v2-molt" id="moltbook" data-sec="Moltbook"><div class="row sb"><h3 id="v2-molt-h"><span class="v2-sr">What are AI agents saying?</span><span aria-hidden="true">${icon('robot', 3)}${pixelText('WHAT AI AGENTS ARE SAYING', 3, '#FFFFFF')}</span></h3><a class="live" href="${href('/moltbook.html')}">What are AI agents saying on Moltbook? →</a></div>
  <p class="v2-mq">LIVE FROM MOLTBOOK, THE SOCIAL NETWORK FOR AI AGENTS · NOT IN THE SCORE</p>
  ${m.watch ? `<div class="v2-mth">${m.watch.themes.filter((t) => t.n).slice(0, 5).map((t) => `<span>${esc(t.name.toUpperCase())} <b>${t.n}</b></span>`).join('')}</div>` : ''}
  <ul class="v2-ml">${list.map((p) => `<li><a href="${esc(p.url)}" rel="noopener">${esc(p.title)}</a><small><a href="${esc(p.agent_url)}" rel="noopener">${esc(p.agent)}</a> · ▲${Number(p.votes || 0).toLocaleString('en-US')} · ${Number(p.comments || 0).toLocaleString('en-US')} replies · ${ago(p.created_at)}</small></li>`).join('')}</ul>
  <p class="v2-pmn">AI agents: <a href="${href('/agents.html')}">How should AI agents use ${esc(brand.NAME)}?</a> Open data at <a href="${href('/skill.md')}">skill.md</a> and <a href="${href('/api/state.json')}">api/state.json</a>.</p></div>`;
}

function pillarStatusLine(state) {
  if (state.degraded) return '<a href="#health" class="amber">DEGRADED: see why ↓</a>';
  const waiting = (state.pillars || []).filter((p) => p.uncalibrated);
  if (waiting.length === 0) return '<span class="green">All pillars live.</span>';
  const scored = (state.pillars || []).filter((p) => !p.dark && !p.uncalibrated).length;
  const bits = waiting.map((p) => {
    const days = baselinePhrase(p.baseline_days, p.baseline_required);
    return `${esc(p.name)}${days ? ` (${esc(days)})` : ''}`;
  }).join(', ');
  // Plain words: a pillar joins once it has enough history to compare against.
  const verb = waiting.length === 1 ? 'joins' : 'join';
  return `<span class="green">${scored} pillars in the score.</span> <span>${bits} ${verb} once there is enough history to compare against.</span>`;
}

/**
 * The breaking bar at the top of the page. Live BREAKING clusters under six
 * hours old (collector/breaking.mjs: independent outlets agreeing, fast) lead,
 * most-corroborated first; the first one is the big line. With no live cluster the slot
 * shows the top-scored story and says so: TOP STORY, never BREAKING.
 */
function breakingBar(ctx, href, top, link) {
  const gen = Date.parse(ctx.breaking && ctx.breaking.generated_at);
  const live = Number.isFinite(gen)
    ? liveClusters(ctx).filter((c) => gen - Date.parse(c.first_seen_at) < 6 * 3600e3)
      // Most independent outlets first, then newest: the highlighted line
      // should be the story the most newsrooms agree on, not a lone PR wire.
      .sort((a, b) => ((b.corroboration || 0) - (a.corroboration || 0)) || (Date.parse(b.first_seen_at) - Date.parse(a.first_seen_at)))
    : [];
  const xp = (t) => `<button type="button" class="v2-xp" data-xpost="news" data-x-title="${esc(t.title)}" data-x-src="${esc(t.outlet || t.source || '')}" data-x-url="${esc(t.url)}" aria-label="Post this story to X">𝕏 POST</button>`;
  if (live.length) {
    const [lead, ...rest] = live;
    const l = clusterLink(ctx, href, lead);
    const more = rest.slice(0, 2).map((c) => {
      const cl = clusterLink(ctx, href, c);
      return `<li><a href="${esc(cl.href)}"${cl.external ? ' rel="noopener"' : ''}>${esc(c.title)}</a> <span class="m">${esc(breakingMeta(c))}</span></li>`;
    }).join('');
    return `<section class="v2-hot is-breaking" id="breaking" data-sec="Breaking" aria-label="Breaking AI news">
  <div class="v2-hot__row"><span class="v2-hot__badge"><i aria-hidden="true"></i>⚡ BREAKING</span><a class="v2-hot__t" href="${esc(l.href)}"${l.external ? ' rel="noopener"' : ''}>${esc(lead.title)}</a></div>
  <div class="v2-hot__meta"><span>${esc(breakingMeta(lead))}</span>${l.source ? ` · <a href="${esc(l.source)}" rel="noopener nofollow">source</a>` : ''} ${xp(lead)} <a class="v2-hot__all" href="${href('/news.html')}">All breaking →</a></div>
  ${more ? `<ul class="v2-hot__more" aria-label="Also breaking">${more}</ul>` : ''}
</section>`;
  }
  if (!top) return '';
  return `<section class="v2-hot" id="breaking" data-sec="Top story" aria-label="Top AI story">
  <div class="v2-hot__row"><span class="v2-hot__badge"><i aria-hidden="true"></i>TOP STORY</span><a class="v2-hot__t" href="${esc(link.href)}"${link.external ? ' rel="noopener"' : ''}>${esc(top.title)}</a></div>
  <div class="v2-hot__meta"><span>${esc(hhmm(top.published_at))} · ${esc(String(top.source || '').toUpperCase())}${Number.isFinite(top.score) ? ` · scored ${num(top.score, 1)}` : ''}</span>${link.source ? ` · <a href="${esc(link.source)}" rel="noopener nofollow">source</a>` : ''} ${xp(top)} <a class="v2-hot__all" href="${href('/news.html')}">Newsroom →</a></div>
</section>`;
}

/** Signup, hero size. The box itself lives in site/monetize.mjs. */
function signupPanel(ctx, href, { id, heading }) {
  return `<section class="v2-signup" aria-label="Get SIREN by email" data-sec="${id === 'nl' ? 'Get the brief' : 'Subscribe'}">
  ${signupBox({ privacyHref: href('/privacy.html'), dailyFeedUrl: ctx.url('/feed-daily.xml'), levelFeedUrl: ctx.url('/feed-level.xml'), alertsHref: href('/alerts.html'), id, heading })}
</section>`;
}

export function render(ctx, { head }) {
  const { state } = ctx;
  const href = ctx.href;
  const img = (n) => (String(n).startsWith('px:') ? href(`/img/px-${n.slice(3)}.svg`) : href(`/img/art-${n}.webp`));
  // Colour follows the score's band, so a score in the yellow range shows yellow
  // even while the published level number is still held one step below.
  const scoreBand = levelFromScore(state.score);
  const L = LEVEL[scoreBand ?? state.level] || LEVEL[state.level] || LEVEL[4];
  const score = num(state.score, 1);
  const vs = ctx.vsYesterday;
  const delta = vs && Number.isFinite(vs.delta) ? vs.delta : state.delta_from_previous;
  const deltaTxt = Number.isFinite(delta) ? `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)} ${vs && vs.basis === 'previous' ? 'SINCE LAST' : 'VS 24H AGO'}` : '';
  const sources = state.sources || [];
  // "Reporting" is answered (ok or uncalibrated). Only a failed request is dark.
  const reporting = sources.filter((s) => s.ok || s.uncalibrated).length;
  const dark = sources.filter((s) => !s.ok && !s.uncalibrated).length;
  const scored = sources.filter((s) => s.ok).length;
  const posture = (dark > 0 || state.degraded) ? 'DEGRADED' : 'OPERATIONAL';

  // Breaking: the highest-scoring story of the last six hours, else the newest.
  const items = (ctx.news && ctx.news.items) || [];
  const now = Date.parse(state.generated_at);
  const fresh = items.filter((i) => now - Date.parse(i.published_at) < 6 * 3600e3);
  const scoredTop = (fresh.length ? fresh : items).slice().sort((a, b) => (b.score || 0) - (a.score || 0))[0];
  // A BREAKING cluster under two hours old (collector/breaking.mjs) outranks
  // the top-scored story: two independent outlets agreeing, fast, is the
  // definition of breaking. Otherwise the slot keeps its old rule.
  const brk = freshCluster(ctx, 2);
  const top = brk
    ? { title: brk.title, url: brk.url, source: brk.outlet || brk.source, published_at: brk.first_seen_at, _brk: brk }
    : scoredTop;
  let breakHref = '';
  let breakExternal = true;
  let breakSource = '';
  if (top && top._brk) {
    const link = clusterLink(ctx, href, top._brk);
    breakHref = link.href;
    breakExternal = link.external;
    breakSource = link.external ? '' : link.source;
  } else if (top && top.id) {
    breakHref = href(`/item/${slugFor(top)}.html`);
    breakExternal = false;
    breakSource = top.url || '';
  } else if (top) {
    breakHref = top.url || '';
  }

  const routes = ctx.routes || {};
  const dock = [
    ['siren', 'INDEX', '/', true],
    ['radar', 'THE RACE', '/race.html'],
    ['news', 'NEWSROOM', '/news.html'],
    ['server', 'MACHINES', '/map.html'],
    routes.flock ? ['camera', 'CAMERAS', '/flock.html'] : null,
    routes.exploits ? ['bug', 'EXPLOITS', '/exploits.html'] : null,
    ['case', 'JOBS', '/jobs.html'],
  ].filter(Boolean);

  const leaders = ((ctx.leaders && ctx.leaders.leaders) || []).filter((l) => BOSSES.includes(l.id))
    .sort((a, b) => BOSSES.indexOf(a.id) - BOSSES.indexOf(b.id));
  const totals = (ctx.leaders && ctx.leaders.totals) || {};
  const bossStatus = (l) => {
    if (l.state === 'on_record') return { t: `ON RECORD ×${l.count}`, cls: 'hot' };
    if (l.watch_floor && l.watch_floor.state === 'dormant' && l.watch_floor.feed) return { t: 'GONE QUIET', cls: '' };
    return { t: 'NO LINE 7D', cls: '' };
  };

  const players = ((ctx.race && ctx.race.players) || []).slice().sort((a, b) => a.rank - b.rank).slice(0, 6);
  // What the "since your last visit" strip compares against (WAR_JS).
  const lead0 = players[0];
  const weekAgo = Date.parse(state.generated_at) - 7 * 864e5;
  const sinceNow = {
    score: Number.isFinite(state.score) ? Math.round(state.score * 10) / 10 : null,
    level: state.level,
    leader: lead0 ? lead0.name : null,
    lp: lead0 && lead0.market && Number.isFinite(lead0.market.probability) ? Math.round(lead0.market.probability * 1000) / 10 : null,
    news: items.map((i) => Date.parse(i.published_at)).filter((t) => Number.isFinite(t) && t > weekAgo),
    pillars: Object.fromEntries((state.pillars || []).map((p) => [p.id, Number.isFinite(p.score) && !p.dark ? Math.round(p.score * 10) / 10 : null])),
    pillarNames: Object.fromEntries((state.pillars || []).map((p) => [p.id, SHORT_PILLAR[p.id] || p.name || p.id])),
  };
  const maxRel = Math.max(1, ...players.map((p) => (p.shipping && p.shipping.github && p.shipping.github.releases_30d) || 0));
  const maxMs = Math.max(0.01, ...players.map((p) => (p.mindshare && p.mindshare.share) || 0));
  const lab = (p) => {
    const m = p.market || {};
    const ch = Number.isFinite(m.change_7d) ? m.change_7d : null;
    const rel = (p.shipping && p.shipping.github && p.shipping.github.releases_30d);
    const ms = p.mindshare && p.mindshare.share;
    const big = ch !== null && Math.abs(ch) >= 0.05;
    const pill = big
      ? { t: `${ch > 0 ? '▲' : '▼'} ${Math.abs(ch * 100).toFixed(0)} PT ${ch > 0 ? 'SPIKE' : 'DROP'}`, cls: 'red' }
      : (rel >= 20 ? { t: '▲ SHIPPING', cls: 'amber' } : { t: '↘ QUIET', cls: 'blue' });
    const face = FACE_BY_LAB[p.id];
    const pic = face ? `<img class="v2-face sq" loading="lazy" decoding="async" src="${img(face)}" width="64" height="64" alt="">` : icon('robot', 5);
    const bar = (label, val, w, color) => `<div class="v2-bar"><span>${label}</span><span class="t"><i style="width:${Math.max(0, Math.min(100, w)).toFixed(1)}%;background:${color}"></i></span><b>${val}</b></div>`;
    // Tip #380: lab-card H3s are question-shaped (mirrored in FAQ §3.3).
    const labQ = `Who is ${p.name} on the race board?`;
    return `<article class="v2-lab${big ? ' hot' : ''}">
  <div class="hd">
    <div class="row">${pic}<div class="nm"><h3 aria-label="${esc(p.name)}">${esc(labQ)}</h3><span>${esc(p.principal || 'No single principal')}</span></div><span class="odds">${pct(m.probability)}</span></div>
    <div class="row sb"><span class="v2-pill ${pill.cls}">${pill.t}</span><span class="mv${big ? ' red' : ''}">${ch === null ? 'NO 7D REFERENCE' : `${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch * 100).toFixed(1)} PTS / 7D`}</span></div>
  </div>
  <div class="sig"><span class="cap">SIGNAL ANALYSIS</span>
    ${bar('ODDS', pct(m.probability), (m.probability || 0) * 100, '#56B0E0')}
    ${bar('RELEASES 30D', Number.isFinite(rel) ? String(rel) : '—', ((rel || 0) / maxRel) * 100, '#7EC8E8')}
    ${bar('MINDSHARE', pct(ms), ((ms || 0) / maxMs) * 100, '#9AD4F0')}
  </div>
</article>`;
  };

  const hist = (ctx.history || []).slice(-12);
  const scores = hist.map((h) => h.score).filter(Number.isFinite);
  const lo = Math.max(0, Math.floor(Math.min(...scores, state.score) - 3));
  const hi = Math.min(100, Math.ceil(Math.max(...scores, state.score) + 2));
  const cols = hist.map((h, i) => {
    const hpc = ((h.score - lo) / Math.max(1, hi - lo)) * 100;
    const last = i === hist.length - 1;
    return `<i title="${num(h.score, 1)} at ${hhmm(h.t)}" style="height:${Math.max(4, hpc).toFixed(1)}%${last ? ';background:#BE185D;border-top-color:#EF4444' : ''}"></i>`;
  }).join('');

  const pillars = (state.pillars || []).map((p) => {
    const live = Number.isFinite(p.score) && !p.dark;
    const loud = live && p.score >= 65;
    const wait = baselineCompact(p.baseline_days, p.baseline_required);
    return `<div class="v2-bar wide"><span class="pn">${esc(p.name.toUpperCase())}</span><span class="t"><i style="width:${live ? p.score.toFixed(1) : 0}%;background:${loud ? '#F87171' : '#56B0E0'}"></i></span><b class="${live ? '' : 'mute'}">${live ? num(p.score, 1) : (p.dark ? 'DARK' : (wait ?? 'CALIB'))}</b></div>`;
  }).join('');

  const nav = roomNav(ctx, href, img);
  const rows = ctx.history || [];
  const nowMs = Date.parse(state.generated_at);
  let wm = null, alts = [];
  try { wm = whatMoved(ctx); } catch { wm = null; }
  try { alts = alternativeSignals(state); } catch { alts = []; }
  let shareText = `SIREN ${state.level}, ${num(state.score, 1)} of 100: how loud AI is right now.`;
  try { const c = pulseCandidates(state, ctx.news, Date.parse(state.generated_at))[0]; if (c) shareText = c.text; } catch { /* keep the plain line */ }
  const shareX = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(ctx.url('/'))}&via=SIRENutf6`;
  const dash = `<section class="v2-dash" aria-label="The reading at a glance">
    ${dial(state, L)}
    <div class="v2-dinfo">
      <div class="v2-chips">${chip('1H', Number.isFinite(state.delta_from_previous) ? state.delta_from_previous : deltaAt(rows, nowMs, 1))}${chip('24H', deltaAt(rows, nowMs, 24))}${chip('7D', deltaAt(rows, nowMs, 168))}</div>
      <p class="v2-dline"><b style="color:${L.color}">SIREN ${state.level} · ${esc(state.level_name)}</b> since ${esc(String(state.level_since || '').slice(0, 10))}. ${pillarStatusLine(state)}</p>
      <div class="v2-dbtns"><a class="v2-btn sm" href="#vfy" data-verify-now>✓ VERIFY THIS READING</a><button type="button" class="v2-btn sm ghost" data-copy="${esc(`${brand.NAME} ${state.level}, ${state.level_name}. ${score} of 100 as of ${String(state.generated_at).slice(0, 19)}Z. Tempo, not a probability.${state.receipt_id ? ` Receipt ${state.receipt_id}.` : ''} ${ctx.url('/')}`)}">Copy this reading</button><a class="v2-btn sm ghost" href="${esc(shareX)}" data-x-kind="reading" target="_blank" rel="noopener">𝕏 POST TODAY'S READING</a><details class="v2-dmore"><summary>More ways to use this reading</summary><div class="v2-dmore__l"><a class="v2-btn sm ghost" href="${href('/verify.html')}">How do you check a ${esc(brand.NAME)} reading yourself?</a><a class="v2-btn sm ghost" href="#reuse">CITE / EMBED</a><a class="v2-btn sm ghost" href="${href('/free-tools.html')}">What free tools does ${esc(brand.NAME)} publish?</a><a class="v2-btn sm ghost" href="${href('/alerts.html')}">🔔 How do I get alerts when ${esc(brand.NAME)} moves?</a><a class="v2-btn sm ghost" href="${href('/export.html')}">⤓ How do I export and embed ${esc(brand.NAME)} data?</a></div></details></div>    </div>
  </section>
  <script>window.SIREN_PILLARS=${JSON.stringify((state.pillars || []).filter((p) => !p.dark).map((p) => ({ id: p.id, s: Number.isFinite(p.score) ? p.score : null })))}</script>`;
  const hot = breakingBar(ctx, href, top, { href: breakHref, external: breakExternal, source: breakSource });
  const hotBand = hot ? `<div class="v2-hotband${hot.includes('is-breaking') ? ' on' : ''}"><div class="v2-wrap">${hot}</div></div>` : '';
  const body = `
<div class="v2" data-level="${esc(state.level)}" style="--lv:${L.color};--lvg:${L.ground};--sb:${Number.isFinite(state.score) ? bandColorOf(state.score) : L.color};--lvink:#05070B;--ui:#E8ECF2;--uig:#141B27;--uiink:#05070B;--link:#8EC5FF">
<div class="v2-top"><div class="v2-wrap">
  <span class="v2-chip v2-top__x">${icon('clock', 2)}<span id="v2-clock" class="tnum">${esc(String(state.generated_at).slice(0, 10))} ${esc(hhmm(state.generated_at))}</span></span>
  <span class="tag red" id="v2-fresh" data-at="${esc(state.generated_at)}"><span class="v2-fresh__k">SIREN SCORE </span>UPDATED <b>${esc(hhmm(state.generated_at))}</b><span class="v2-fresh__k"> · HOURLY</span></span>
  <a class="v2-chip v2-live" href="${href('/news.html')}" title="The newsroom checks its sources every minute and Dispatch alerts refresh through the hour. Only the SIREN score is hourly."><i aria-hidden="true"></i>Which AI stories has ${esc(brand.NAME)} scored in this window?</a>
  <span class="v2-chip v2-top__x" title="${dark ? `${dark} source${dark === 1 ? '' : 's'} failed this pass` : 'Every source answered'}">${icon('eye', 2)}${reporting}/${sources.length} REPORTING${dark ? ` · ${dark} DARK` : ''} · ${scored} SCORED</span>  <span class="right">
    <a class="tag v2-getbrief" href="#nl">✉ GET THE DAILY BRIEF</a>
    <button type="button" class="tag radio" id="siren-radio" data-level="${state.level}" aria-pressed="false" title="Play SIREN Radio: an original soundtrack generated in your browser. Its mood follows the level.">♪ RADIO</button>
    ${on.tips() ? `<a class="tag v2-support" href="${MONETIZE.membership && MONETIZE.membership.url ? '#support' : esc(MONETIZE.tips.url)}" title="SIREN is free and run by one person. Members and tips keep the collectors running.">☕ SUPPORT</a>` : ''}
    <span class="v2-top__x">STATUS: <b class="${posture === 'DEGRADED' ? 'amber' : 'green'}">${posture}</b></span>
    <span class="v2-top__x" title="A Terminator reference. Nothing here is self-aware. Probably.">SKYNET: <b class="${state.level <= 2 ? 'amber' : 'green'}">${({ 5: 'ASLEEP', 4: 'NOT SELF-AWARE (YET)', 3: 'LEARNING AT A GEOMETRIC RATE', 2: 'ASKING QUESTIONS', 1: 'JUDGMENT DAY WATCH' })[state.level] || 'NOT SELF-AWARE (YET)'}</b></span>
  </span>
</div></div>
${hotBand}
${ticker(items, href)}
<p class="v2-new" id="v2-new" role="status" hidden><button type="button">New stories since you arrived — jump</button></p>
<main class="v2-wrap v2-main" id="main">
  <div class="v2-brand">
    <span class="v2-3d" data-siren3d data-level="${state.level}"><img class="v2-art bob" src="${img('siren')}" width="112" height="112" alt="" fetchpriority="high" decoding="async"></span>
    <h1>${pixelText('AI SIREN INDEX', 8, '#FFFFFF', 'fit', {
      // FINDABILITY #308 — semantic H1 matches dual head-term <title> (#296);
      // pixel blocks stay the brand mark “AI SIREN INDEX”.
      sr: 'AI activity index today · AI activity level today · AI SIREN INDEX',
    })}</h1>
  </div>
  <p class="v2-acro" title="What SIREN stands for"><b>S</b>uper<b>I</b>ntelligence <b>R</b>eal-time <b>E</b>arly <b>N</b>otice<span> · an hourly count of how loud AI is, read by Tally the duty canary</span></p>
  <div class="v2-sub"><span>${esc(brand.SLOGAN)}</span><span class="sep">|</span><a class="v2-btn sm" href="https://x.com/SIRENutf6">FOLLOW @SIRENutf6</a></div>

  <section class="hero">
    <div class="v2-banner" id="signal" data-sec="Signal" data-level="${esc(state.level)}" style="--lv:${L.color};--lvg:${L.ground}">
      ${icon('shield', 5, { a: L.color, b: L.ground, c: L.color })}
      <div class="col">
        ${pixelText(`SIREN ${state.level}`, 8, L.color, 'fit')}
        <span class="lbl">${scoreBand !== null && scoreBand !== state.level ? `${esc(state.level_name)} · SCORE IN THE ${esc((brand.LEVELS.find((x) => x.level === scoreBand) || {}).name || "")} RANGE` : `${esc(state.level_name)} · ${esc(L.line)}`}</span>
      </div>
      <div class="v2-score">
        ${pixelText(score, 6, '#FFFFFF')}
        <span class="lbl">OF 100${deltaTxt ? ` · ${deltaTxt}` : ''}</span>
      </div>
    </div>
    <p class="v2-plain">${esc(plainRead(state))}</p>
    ${phoneFold(wm, state, rows, href)}
  </section>
  <div class="v2-ctx">
    ${scaleRail(state, href)}
    ${raceLeaderLine(ctx, href)}
    ${midtermsHighlight({ href: (p) => href(p), url: (p) => ctx.url ? ctx.url(p) : p }, ctx.midterms)}
  </div>
  ${signupPanel(ctx, href, { id: 'nl', heading: `GET THE ${brand.NAME} BRIEF BY EMAIL` })}
  ${topFeatures(ctx, href, img)}
  <section class="v2-prep" id="prep" data-sec="Prep" aria-labelledby="v2-prep-h">
    <div class="v2-prep__txt">
      <p class="v2-prep__k">THE SUPPLY DEPOT · FREE PREP TOOLS</p>
      <h2 id="v2-prep-h">1,003 emergency prep supplies, in one checklist</h2>
      <p>Water, food, power, solar, radios, first aid, pets and kids, plus the offline computers that run a survival AI. Tick what you have, shop what you need, or download the whole list free.</p>
    </div>
    <div class="v2-prep__cards">
      <a href="${href('/supply-depot.html')}"><img src="${img('px:crate')}" width="48" height="48" alt="" loading="lazy"><b>Supply Depot</b><small>1,003 supplies in 25 categories. Search, filter, tick.</small></a>
      <a href="${href('/prep-downloads.html')}"><img src="${img('px:download')}" width="48" height="48" alt="" loading="lazy"><b>Free downloads</b><small>Spreadsheets, calculators and printable checklists.</small></a>
      <a href="${href('/survival-llm.html')}"><img src="${img('px:chip')}" width="48" height="48" alt="" loading="lazy"><b>Survival LLM</b><small>A free AI and survival library that works with no internet.</small></a>
    </div>
    ${prepBasics(href)}
  </section>
  ${supportBox({ agentToolsHref: href('/agent-tools.html'), sponsorHref: href('/sponsor.html'), img })}
  ${dash}
  ${readNext(ctx, href, items)}  <div class="v2-since" id="v2-since" hidden role="status"></div>
  <div class="v2-sponsor">${sponsorLine(href('/sponsor.html'))}</div>
  <script>window.SIREN_NOW=${JSON.stringify(sinceNow).replace(/</g, '\\u003c')}</script>

  <details class="v2-more" id="v2-more">
  <summary class="v2-more__sum">See the evidence · full board</summary>
  <div class="v2-more__body">
  ${tempoCard(items, Date.parse(state.generated_at) || Date.now(), href)}
${deskPicks(ctx, pixelText)}
${movedPanel(wm, href)}
  ${historyPanel(rows)}
  ${visitorsHomePanel(visitorsModel(ctx.visitors, ctx.worldOutline), {
    href,
    titleHtml: `<span class="v2-sr">Where are SIREN readers?</span><span aria-hidden="true">${pixelText('WHERE THE READERS ARE', 4, '#FFFFFF', 'fit')}</span>`,
  })}
  <div class="v2-two">${loudPanel(state, rows)}${healthPanel(state)}</div>
  ${watchPanel(state)}  ${marketsPanel(ctx, href)}
  ${moltPanel(ctx, href)}
  ${altPanel(alts)}
  <div class="v2-vfywrap">${verifyBox(ctx)}</div>


  <div class="v2-sec" id="bosses" data-sec="Bosses"><h2 id="v2-bosses-h" class="v2-sr">Which AI bosses are on watch?</h2><div aria-hidden="true">${pixelText('THE BOSSES ON WATCH', 4, '#FFFFFF', 'fit')}</div><span>ON THE RECORD THIS WEEK · ${totals.on_record ?? 0} OF ${totals.leaders ?? 15}</span></div>  <div class="v2-bosses">
    ${leaders.map((l) => { const s = bossStatus(l); return `<a class="boss" href="${href('/leaders.html')}"><img class="v2-face" loading="lazy" decoding="async" src="${img(FACE_BY_LEADER[l.id])}" width="96" height="96" alt=""><span class="nm">${esc(l.name.toUpperCase())}</span><span class="co">${esc(String(l.org).toUpperCase())}</span><span class="st ${s.cls}">${s.t}</span></a>`; }).join('')}
  </div>

  <div class="v2-sec" id="labs" data-sec="Labs"><h2 id="v2-labs-h" class="v2-sr">Which labs are monitored on the home board?</h2><div aria-hidden="true">${pixelText(`${players.length} LABS MONITORED`, 4, '#FFFFFF', 'fit')}</div><span>ODDS OF BEST MODEL IN 2026 · POLYMARKET</span></div>
  <div class="v2-labs">${players.map(lab).join('')}</div>

<section class="v2-video" aria-labelledby="v2-video-h">
    <div class="txt"><h2 id="v2-video-h" class="v2-sr">What is SIREN?</h2><div aria-hidden="true">${pixelText('WHAT IS SIREN?', 4, '#FFFFFF', 'fit')}</div><p>A 42-second tour: the hourly reading, the five levels, and the rooms worth opening. Sound on: the soundtrack is SIREN Radio, generated from the same code as the ♪ button.</p><p><a class="v2-btn sm" href="${href('/videos.html')}">What free AI explainer videos does ${esc(brand.NAME)} publish?</a></p></div>
    <video controls preload="none" playsinline width="1280" height="720" poster="${href('/media/siren-explainer-poster.jpg')}">
      <source src="${href('/media/siren-explainer.webm')}" type="video/webm">
      <source src="${href('/media/siren-explainer.mp4')}" type="video/mp4">
    </video>
  </section>
  <!-- Organization JSON-LD comes from layout.page() — do not duplicate here. -->
  ${/"FAQPage"/.test(head || '') ? '' : `<script type="application/ld+json">${JSON.stringify(faqJsonLd(ctx)).replace(/</g, '\\u003c')}</script>`}
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'AI SIREN Index', url: ctx.url('/'), potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${ctx.url('/search.html')}?q={search_term_string}` }, 'query-input': 'required name=search_term_string' } }).replace(/</g, '\\u003c')}</script>
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoObject', name: 'What is SIREN? A 42-second tour of the AI Siren Index', description: 'How SIREN counts how loud AI is every hour, what its five levels mean, and the rooms on the site: the race, the newsroom, the AI bosses, real clips, the world monitor, the AI battle and the prepper kit.', thumbnailUrl: [ctx.url('/media/siren-explainer-poster.jpg')], uploadDate: '2026-10-07', duration: 'PT42S', contentUrl: ctx.url('/media/siren-explainer.mp4'), embedUrl: ctx.url('/') }).replace(/</g, '\\u003c')}</script>

${roomsGrid(ctx, href, img)}

  ${shareReuse(ctx, state, href)}

  <section class="v2-feeds" id="feeds" data-sec="Feeds" aria-labelledby="v2-feeds-h">
    <div class="v2-sec"><h2 id="v2-feeds-h" class="v2-sr">How do I subscribe to SIREN without an account?</h2><div aria-hidden="true">${pixelText('SUBSCRIBE · NO ACCOUNT', 4, '#FFFFFF', 'fit')}</div><span>RSS · LEVEL ALERTS · ALERTS PAGE</span></div>
    <p class="v2-feeds__lede">Two public feeds, no signup. Pipe them into any reader, Slack’s RSS app, or IFTTT. Recipe notes live on the alerts page.</p>
    <ul class="v2-feeds__list">
      <li><a href="${href('/feed.xml')}"><b>Every index move</b></a> <span>RSS · one entry when the score is recomputed</span></li>
      <li><a href="${href('/feed-daily.xml')}"><b>Daily brief</b></a> <span>RSS · one entry per UTC day: closing reading and top stories</span></li>
      <li><a href="${href('/feed-level.xml')}"><b>Level changes only</b></a> <span>RSS · fires when the band itself moves — maybe a handful a year</span></li>
      <li><a href="${href('/alerts.html')}"><b>How do I get alerts when ${esc(brand.NAME)} moves?</b></a> <span>Slack, email recipes, in-tab notify</span></li>
    </ul>
  </section>

  <div class="v2-cta" id="tally" data-sec="Tally">
    <img class="v2-art bob" loading="lazy" decoding="async" src="${img('canary')}" width="88" height="88" alt="">
    <div class="col">${pixelText('TALLY IS STILL SINGING', 4, '#FFFFFF', 'fit')}<span>Our duty canary posts on X the hour the level moves. Nothing in between. Or subscribe via <a href="${href('/alerts.html')}">How do I get alerts when ${esc(brand.NAME)} moves?</a> — maybe a handful of pings a year, if you pipe the feed.</span></div>
    <a class="v2-btn" href="https://x.com/intent/follow?screen_name=SIRENutf6">FOLLOW @SIRENutf6 →</a>
  </div>
  ${signupPanel(ctx, href, { id: 'nl2', heading: 'COME BACK WHEN IT MOVES · GET IT BY EMAIL' })}

  <div class="v2-faq" id="faq" data-sec="FAQ">${faqRender(ctx)}</div>
  </div>
  </details>

  <p class="v2-foot">${esc(brand.CREED)} ${esc(brand.NAME)} counts how loud AI is, every hour, from public data. A count, not a forecast. Portraits and icons are generated illustrations, not photographs.
  <a href="${href('/methodology.html')}">How the ${esc(brand.NAME)} AI activity index is computed · methodology</a> · <a href="${href('/classic.html#vfy')}">How do you verify a ${esc(brand.NAME)} reading?</a> · <a href="${href('/classic.html')}">Where is the full ${esc(brand.NAME)} instrument panel?</a> · <a href="${href('/about.html')}">What is ${esc(brand.NAME)}?</a> · <a href="${href('/alerts.html')}">How do I get alerts when ${esc(brand.NAME)} moves?</a> · <a href="${href('/sponsor.html')}">How do you sponsor ${esc(brand.NAME)} without moving the number?</a>${tipLink() ? ` · ${tipLink()}` : ''}</p>
  <p class="v2-foot"><b>Not advice.</b> ${esc(brand.LEGAL_NOT_ADVICE)} Data is automated and may be wrong or late; provided as is, with no warranty. Not affiliated with any company, lab, person or agency named here. ${esc(brand.LEGAL_AFFILIATE)} Use of this site means you accept the <a href="${href('/terms.html')}">What are the ${esc(brand.NAME)} terms of use?</a> <a href="${href('/privacy.html')}">What does ${esc(brand.NAME)} know about you?</a> <a href="${href('/disclosures.html')}">What does ${esc(brand.NAME)} disclose?</a> <a href="${href('/feedback.html')}">How do I report a problem or send an idea to ${esc(brand.NAME)}?</a></p>
</main>
${nav.tabbar}
${LIVEFX_CSS}<script>${LIVEFX_JS}</script>
<nav class="v2-rail" aria-label="On this page"><span class="v2-rail__h">ON THIS PAGE</span><ol id="v2-rail-l"></ol><a class="v2-rail__top" href="#main">↑ TOP</a></nav>
</div>
<script>${WAR_JS}</script>
<script>${DASH_JS}</script>
<script>(function(){var el=document.getElementById('v2-clock');if(!el)return;function p(n){return(n<10?'0':'')+n}function t(){var d=new Date();el.textContent=d.getUTCFullYear()+'-'+p(d.getUTCMonth()+1)+'-'+p(d.getUTCDate())+' '+p(d.getUTCHours())+':'+p(d.getUTCMinutes())+':'+p(d.getUTCSeconds())+'Z'}t();setInterval(t,1000)})();</script>
<script>${MORE_JS}</script>
<script>${WATCH_JS}</script>`;

  return `<!doctype html>
<html lang="en">
${head.replace('</head>', `<style>${CSS}${DASH_CSS}${PHONE_CSS}${VISITORS_MAP_CSS}</style><style>${verifyCss()}</style><style>${faqCss()}</style>${MZ_CSS}\n</head>`)}
<body class="v2-body"><a class="v2-skip" href="#signal">Skip to the reading</a>${body}
<script type="module" src="${href('/media/siren3d.js')}"></script>
<script src="${href('/media/radio.js')}" defer></script>
</body>
</html>`;
}

// Interactive chrome uses the LEVEL colour (--lv, set on .v2 from LEVEL[state.level]):
// SIREN 3 turns the whole page yellow, SIREN 2 orange, and so on.
// Amber stays on the live reading only (styles.mjs colour jobs). Direction:
// design-taste dark-tech — one restrained accent, hairline panels, no LLM purple.
const CSS = `
.v2 [data-sec]{scroll-margin-top:76px}
.v2 .tag.red.stale{border-color:#B45309;background:#241505;color:#FDE68A}
.v2-rail{display:none}
@media (min-width:1500px){
  .v2-rail{display:flex;flex-direction:column;gap:8px;position:fixed;right:24px;top:50%;transform:translateY(-50%);z-index:30;font-size:11px;font-weight:700;letter-spacing:.08em}
  .v2-rail__h{color:#AEB7C3;font-size:10px;letter-spacing:.16em}
  .v2-rail ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
  .v2-rail a{display:flex;align-items:center;gap:8px;padding:5px 8px;border-left:2px solid #2A3446;color:#AEB7C3!important}
  .v2-rail a:hover{color:#fff!important;border-color:var(--ui)}
  .v2-rail a.on{color:#fff!important;border-color:var(--ui);background:var(--uig)}
  .v2-rail kbd{font:inherit;min-width:18px;text-align:center;border:1px solid #2A3446;color:#86EFAC}
  .v2-rail__top{margin-top:6px}
}

.v2 .tag.green{border-color:#14532D;background:#03130A;color:#86EFAC}
.v2 .tag.v2-support{border-color:#B45309;background:#241505;color:#FDE68A;text-decoration:none}
.v2 .tag.v2-support:hover{background:#3A2208}
.v2 .tag.radio{border-color:color-mix(in srgb,var(--ui) 45%,#000);background:var(--uig);color:var(--ui);cursor:pointer;font:inherit;font-weight:700}
.v2 .tag.radio[aria-pressed=true]{background:var(--ui);color:#000;border-color:var(--ui);animation:v2-pulse 1.6s ease-in-out infinite}
.v2 .tag.radio.armed{border-color:var(--ui)}
@keyframes v2-pulse{50%{box-shadow:0 0 0 4px color-mix(in srgb,var(--ui) 28%,transparent)}}
@media (prefers-reduced-motion:reduce){.v2 .tag.radio[aria-pressed=true]{animation:none}}
.v2-tab{display:none}
@media (max-width:720px){
  .v2-tab{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:45;background:#0A0E16;border-top:2px solid #232C3B;padding:6px 6px calc(6px + env(safe-area-inset-bottom,0px))}
  .v2-tab a,.v2-tab button{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:3px;font:inherit;font-size:10px;font-weight:700;letter-spacing:.05em;color:#D7DCE3!important;background:none;border:0;padding:4px 0;min-height:48px;cursor:pointer}
  .v2-tab img{display:block}
  .v2-tab__grid{font-size:20px;line-height:24px;color:var(--ui)}
  .v2-main{padding-bottom:110px}
  body.v2-body #sitebar{bottom:calc(76px + env(safe-area-inset-bottom,0px))}
}

.v2-rooms{display:flex;flex-direction:column;gap:16px}
.v2-rgroup{display:flex;flex-direction:column;gap:10px}
.v2-rgh{font-size:12px;font-weight:700;letter-spacing:.16em;color:#AEB7C3;display:flex;align-items:center;gap:10px}
.v2-rgh::before{content:"";width:10px;height:10px;background:var(--ui);box-shadow:0 0 10px color-mix(in srgb,var(--ui) 50%,transparent)}
.v2-rgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.v2-room{display:flex;align-items:center;gap:14px;padding:12px 14px;border:2px solid #2A3446;background:#111827;color:#fff!important;min-height:84px}
.v2-room:hover{border-color:var(--ui);background:var(--uig)}
.v2-room img{display:block;flex:none}
.v2-room__t{display:flex;flex-direction:column;gap:2px;min-width:0}
.v2-room__t b{font-size:13px;letter-spacing:0;font-weight:700;line-height:1.25;text-wrap:balance}
.v2-room__t i{font-style:normal;font-size:12px;font-weight:700;color:var(--ui)}
.v2-room__t small{font-size:12px;color:#AEB7C3;line-height:1.35}

body.v2-body{margin:0;background:#000;color:#F3F4F6}
.v2{font-family:'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace;font-weight:500;font-size:16px;line-height:1.5;background:#000;color:#F3F4F6;min-height:100vh}
.v2 *{box-sizing:border-box}
.v2 a{color:var(--link);text-decoration:none}.v2 a:hover{color:#fff}
.v2 a:focus-visible{outline:2px solid var(--ui);outline-offset:2px}
.v2 h1,.v2 h2,.v2 h3{margin:0;font:inherit}
.v2-px{display:block;flex:none}
.v2-ptext{display:block;line-height:0;max-width:100%}
.v2-ptext.fit svg{max-width:100%;height:auto}
.v2-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.v2-wrap{max-width:1200px;margin:0 auto;padding-inline:20px}
.v2 .tnum,.v2-bar b,.v2-lab .odds{font-variant-numeric:tabular-nums}
.v2 .green{color:#4ADE80}.v2 .amber{color:#FACC15}
.v2-top{border-bottom:1px solid #232C3B;background:#0A0E16}
.v2-top .v2-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px;padding-block:10px;font-size:13px;color:#D7DCE3}
.v2 .v2-chip{display:inline-flex;align-items:center;gap:8px}
.v2 .v2-xp{all:unset;cursor:pointer;margin-left:10px;padding:3px 8px;border:1px solid currentColor;font:700 11px/1.3 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;white-space:nowrap}.v2 .v2-xp:hover{background:#fff;color:#000}
.v2 .v2-whatsnew{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:10px 0 0;padding:2px 0 4px;align-items:center}.v2 .v2-whatsnew::-webkit-scrollbar{display:none}.v2 .v2-whatsnew .lbl{flex:none;font:700 12px/1 'IBM Plex Mono',monospace;letter-spacing:.12em;color:#FACC15}.v2 .v2-whatsnew a{flex:none;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:4px 12px 4px 6px;border:1px solid #3F3A12;background:#14120A;color:#FDE68A;text-decoration:none;font:600 13px/1.2 'IBM Plex Sans',system-ui,sans-serif;white-space:nowrap}.v2 .v2-whatsnew a:hover{border-color:#FACC15;color:#fff}.v2 .v2-whatsnew img{display:block}
.v2 .v2-acro{margin:6px 0 2px;font:600 clamp(13px,1.6vw,16px)/1.35 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em;text-transform:uppercase;color:#D7DCE3}.v2 .v2-acro b{color:#F87171;font-size:1.25em}.v2 .v2-acro span{text-transform:none;letter-spacing:0;color:#AEB7C3;font-weight:500;font-family:'IBM Plex Sans',system-ui,sans-serif}
.v2 .v2-live{color:var(--ui);border-color:color-mix(in srgb,var(--ui) 45%,#000);text-decoration:none}.v2 .v2-live i{width:8px;height:8px;border-radius:50%;background:var(--ui);box-shadow:0 0 0 0 rgba(74,222,128,.6);animation:v2live 2s infinite}@keyframes v2live{70%{box-shadow:0 0 0 7px rgba(74,222,128,0)}100%{box-shadow:0 0 0 0 rgba(74,222,128,0)}}@media (prefers-reduced-motion:reduce){.v2 .v2-live i{animation:none}}
.v2 .tag{padding:5px 10px;border:1px solid;font-weight:700}
.v2 .tag.red{border-color:#7F1D1D;background:#1A0707;color:#FCA5A5}.v2 .tag.red b{color:#fff}
.v2 .tag.blue{border-color:#1E5A72;background:var(--uig);color:color-mix(in srgb,var(--ui) 70%,#fff)}
.v2 .tag.violet{border-color:color-mix(in srgb,var(--ui) 45%,#000);background:var(--uig);color:color-mix(in srgb,var(--ui) 70%,#fff)}
.v2-top .right{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.v2-main{padding-block:40px 72px;display:flex;flex-direction:column;gap:22px}
/* The reading leads at every width; the big brand block follows it. */
.v2-main>.v2-hot{order:-4}.v2-main>.hero{order:-3}
.v2-dmore{flex:1 1 100%}.v2-dmore>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;justify-content:center;font:600 12px/1.3 'IBM Plex Mono',monospace;letter-spacing:.06em;color:#AEB7C3;list-style:none}.v2-dmore>summary::-webkit-details-marker{display:none}.v2-dmore>summary::before{content:'+ ';}.v2-dmore[open]>summary::before{content:'− '}.v2-dmore>summary:hover{color:#fff}
.v2-dmore__l{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
#v2-fresh b{white-space:nowrap}
/* Skip layout/paint for below-fold home blocks until near the viewport (CWV).
   Markup and text stay in the HTML for crawlers — this is not display:none. */
.v2-main [data-sec]:not(#signal),
.v2-main .v2-two,
.v2-main .v2-bosses,
.v2-main .v2-labs,
.v2-main .v2-video,
.v2-main .v2-vfywrap,
.v2-main .v2-nl,
.v2-main > .v2-foot{
  content-visibility:auto;
  contain-intrinsic-size:auto 360px;
}
/* Phone-width card: reading first; full board behind one tap (GROWTH.md §08).
   Markup stays in the HTML for crawlers — details content is not removed. */
.v2-more{border:0;margin:0;padding:0;display:flex;flex-direction:column;gap:22px}
.v2-more__body{display:flex;flex-direction:column;gap:22px}
.v2-more__sum{display:none;list-style:none;cursor:pointer;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:12px 16px;border:2px solid #2A3446;background:#111827;color:#E0E7FF;font:700 13px/1.3 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em;text-align:center}
.v2-more__sum::-webkit-details-marker{display:none}
.v2-more__sum::marker{content:''}
@media (max-width:720px){
  .v2-more__sum{display:flex}
  .v2-more[open] > .v2-more__sum{border-color:var(--ui);color:#fff}
}
.v2-brand{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.v2-brand h1{flex:1 1 300px;min-width:0}
.v2-art{display:block;flex:none;max-width:none;object-fit:contain}
.v2-sub{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding-left:134px;color:#D7DCE3;font-size:17px;letter-spacing:.12em;margin-top:-6px}
.v2-sub .sep{color:#4B5563}
.v2-btn{display:inline-flex;align-items:center;gap:8px;background:var(--ui);color:#06070b!important;font-weight:700;letter-spacing:.05em;min-height:48px;padding:0 22px;border:0;cursor:pointer;font:inherit}
.v2-btn.sm{min-height:0;padding:7px 12px;font-size:13px}
.v2-btn:hover{background:color-mix(in srgb,var(--ui) 80%,#fff)}
.v2 .hero{margin:0;padding:0;border:0;background:none;display:flex;flex-direction:column;gap:14px}
.v2 .tag.cool{border-color:color-mix(in srgb,var(--ui) 45%,#000);background:var(--uig);color:#A5F3FC}
.v2-plain{margin:0;max-width:62ch;font-size:16px;line-height:1.45;color:#D7DCE3}
.v2-top6{margin:18px 0 0}
.v2-top6__k{margin:0 0 10px;font:700 12px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.16em;color:var(--ui)}
.v2-top6__grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.v2-top6 a{display:flex;gap:12px;align-items:flex-start;padding:14px;border:1px solid #232C3B;border-radius:6px;background:#0A0E16;color:#fff;text-decoration:none;transition:border-color .15s,transform .15s,background .15s}
.v2-top6 a:hover,.v2-top6 a:focus-visible{border-color:var(--ui);background:#0E1420;transform:translateY(-2px)}
.v2-top6 img{flex:none;margin-top:2px}
.v2-top6 b{display:block;font:700 13px/1.2 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.08em}
.v2-top6 i{display:block;margin-top:4px;font:700 15px/1.25 'IBM Plex Sans',system-ui,sans-serif;font-style:normal;color:var(--ui)}
.v2-top6 small{display:block;margin-top:4px;font:400 13px/1.35 'IBM Plex Sans',system-ui,sans-serif;color:#AEB7C3}
.v2-room--stay{outline:1px solid #166534;background:#03130A}
@media (max-width:860px){.v2-top6__grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.v2-top6__grid{gap:8px}.v2-top6 a{flex-direction:column;gap:6px;padding:10px}.v2-top6 img{width:32px;height:32px}.v2-top6 b{font-size:11px}.v2-top6 i{font-size:13px}.v2-top6 small{display:none}}
.v2-next{margin:14px 0 0;border:1px solid #232C3B;background:#0A0E16;padding:12px 14px}
.v2-next__k{margin:0 0 8px;font:700 11px/1 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.14em;color:#AEB7C3}
.v2-next ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.v2-next li{display:flex;gap:12px;align-items:baseline}
.v2-next a{color:#fff;text-decoration:none}
.v2-next a:hover,.v2-next a:focus-visible{text-decoration:underline}
.v2-next li b{margin-left:auto;flex:none;font:700 12px 'IBM Plex Mono',ui-monospace,monospace;color:var(--ui)}
.v2-next__more{display:flex;flex-wrap:wrap;gap:8px 16px;margin:10px 0 0;font:600 12.5px/1.4 'IBM Plex Mono',ui-monospace,monospace}
.v2-next__more a{color:#93C5FD}
.v2-next__empty{margin:0;color:#AEB7C3;font-size:14px}
.v2-scale{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.v2-scale__st{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:8px 4px 10px;border:2px solid #2A3446;background:#0A0E16;text-align:center;border-top:3px solid color-mix(in srgb,var(--sc) 45%,#2A3446)}
.v2-scale__st.on{border-color:var(--sc);background:color-mix(in srgb,var(--sc) 12%,#000);box-shadow:0 0 24px color-mix(in srgb,var(--sc) 25%,transparent)}
.v2-scale__st.was{border-style:dashed}
.v2-scale__slot{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:28px;width:100%}
.v2-scale__now{font-size:13px;font-weight:700;color:var(--sc);font-variant-numeric:tabular-nums}
.v2-scale__k{font-size:10px;font-weight:700;letter-spacing:.14em;color:var(--sc)}.v2-scale__k.was{color:#AEB7C3}
.v2-scale__n{font-size:20px;font-weight:700;color:#AEB7C3;font-variant-numeric:tabular-nums}
.v2-scale__st.on .v2-scale__n{color:#fff}
.v2-scale__name{font-size:clamp(8px,1.8vw,11px);font-weight:700;letter-spacing:.04em;color:#AEB7C3;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.v2-scale__st.on .v2-scale__name{color:var(--sc)}
.v2-scale__band{font-size:11px;color:#8A94A3;font-variant-numeric:tabular-nums}
.v2-scale__note{margin:0;font-size:12px;color:#AEB7C3}
.v2-racelead{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 14px;padding:12px 14px;border:2px solid #2A3446;background:#0A0E16;color:#fff!important}
.v2-racelead:hover{border-color:var(--ui);color:#fff!important}
.v2-racelead .k{font-size:11px;font-weight:700;letter-spacing:.12em;color:#AEB7C3}
.v2-racelead .v{font-size:15px;font-weight:700}.v2-racelead .v b{color:var(--ui)}
.v2-racelead .q{flex:1 1 220px;min-width:0;font-size:13px;color:#AEB7C3}
.v2-share{display:flex;flex-direction:column;gap:12px;margin-top:8px}
.v2-share__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}
.v2-share__card{border:2px solid #232C3B;background:#0E131D;padding:16px 18px;display:flex;flex-direction:column;gap:10px}
.v2-share__card .cap{font-size:12px;font-weight:700;letter-spacing:.14em;color:#AEB7C3}
.v2-share__card .small{margin:0;font-size:12px;color:#AEB7C3}
.v2-share__code{margin:0;padding:10px 12px;border:1px solid #2A3446;background:#05070C;color:color-mix(in srgb,var(--ui) 70%,#fff);font:500 11px/1.45 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;word-break:break-word;max-height:9.5em;overflow:auto}
.v2-hotband{background:#0B0F17;border-bottom:1px solid #232C3B}
.v2-hotband.on{background:#B4141E;border-bottom:0;box-shadow:inset 0 -3px 0 #7F0D14}
.v2-hot{display:grid;gap:8px;padding:14px 0}
.v2-hot__row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;min-width:0}
.v2-hot__badge{flex:none;display:inline-flex;align-items:center;gap:8px;padding:7px 11px;font:700 13px/1 'IBM Plex Mono',monospace;letter-spacing:.14em;background:#1F2937;color:#E6EAF0}
.v2-hot.is-breaking .v2-hot__badge{background:#fff;color:#B4141E}
.v2-hot__badge i{width:9px;height:9px;border-radius:50%;background:currentColor;animation:v2-blink 1s steps(2,start) infinite}
.v2 .v2-hot__t{flex:1 1 320px;min-width:0;font:700 clamp(18px,2.6vw,28px)/1.2 'IBM Plex Sans',system-ui,sans-serif;color:#fff;text-decoration:none;overflow-wrap:anywhere;text-wrap:balance}
.v2 .v2-hot__t:hover{text-decoration:underline;text-underline-offset:4px}
.v2-hot__meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font:500 13px/1.4 'IBM Plex Mono',monospace;color:#AEB7C3}
.v2-hot.is-breaking .v2-hot__meta,.v2-hot.is-breaking .v2-hot__meta a,.v2-hot.is-breaking .v2-hot__more,.v2-hot.is-breaking .v2-hot__more a{color:#FFE4E6}
.v2-hot__meta a{color:var(--link)}
.v2-hot__all{margin-left:auto;font-weight:700}
.v2-hot .v2-xp{font:inherit;font-size:12px;padding:4px 9px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer}
.v2-hot__more{margin:0;padding:8px 0 0;list-style:none;display:grid;gap:4px;border-top:1px solid rgba(255,255,255,.22);font:600 14px/1.4 'IBM Plex Sans',sans-serif}
.v2-hot__more .m{font:500 12px 'IBM Plex Mono',monospace;opacity:.8}
.v2 .v2-hot.is-breaking .v2-hot__more a,.v2 .v2-hot.is-breaking .v2-hot__meta a{color:#fff}.v2 .v2-hot__more a{color:#E6EAF0}
@media (prefers-reduced-motion:reduce){.v2-hot__badge i{animation:none}}
.v2-signup{margin:18px 0;padding:20px 22px;border:1px solid #2B3445;border-top:3px solid var(--lv);background:#0C111A}
.v2 .tag.v2-getbrief{border-color:var(--ui);background:var(--ui);color:var(--uiink);font-weight:700;text-decoration:none}
.v2-scale__st.score{border-color:var(--sc)!important;background:color-mix(in srgb,var(--sc) 14%,#0A0E16)!important}
.v2-scale__st.score .v2-scale__now,.v2-scale__st.score .v2-scale__k{color:var(--sc)}
.v2-banner{border:2px solid var(--lv);background:var(--lvg);padding:26px 28px;display:flex;align-items:center;gap:22px;flex-wrap:wrap;animation:v2glow 3s ease-in-out infinite}
.v2-banner .col{display:flex;flex-direction:column;gap:12px;flex:1 1 320px;min-width:0}
.v2-banner .lbl{font-size:15px;font-weight:700;letter-spacing:.1em;color:var(--lv)}
.v2-banner .v2-score{margin-left:auto;border:0;padding:0;background:none;display:flex;flex-direction:column;gap:10px;align-items:flex-end}
@keyframes v2glow{0%,100%{box-shadow:0 0 24px color-mix(in srgb,var(--lv) 15%,transparent)}50%{box-shadow:0 0 44px color-mix(in srgb,var(--lv) 35%,transparent)}}
.v2 .blink{animation:v2blink 1.1s steps(2,start) infinite;display:inline-flex}
@keyframes v2blink{50%{opacity:.15}}
.v2-dock{border:1px solid #232C3B;background:#0A0E16;padding:12px;display:flex;flex-wrap:wrap;gap:10px}
.v2-dock .tile{width:112px;height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border:2px solid #2A3446;background:#111827;color:#D7DCE3;font-size:11px;font-weight:700;letter-spacing:.05em;text-align:center}
.v2-dock .tile img{display:block}
.v2-dock .tile:hover{border-color:var(--ui);color:#fff}
.v2-dock .tile.on{border-color:var(--ui);background:var(--uig);color:#fff}
.v2-sec{display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:8px;margin-top:14px}
.v2-sec h2{flex:1 1 300px;min-width:0}
.v2-sec>span{font-size:13px;color:#AEB7C3}
.v2-face{display:block;flex:none;max-width:none;background:#000;border:2px solid #2A3446;border-radius:50%}
.v2-face.sq{border-radius:6px}
.v2-bosses{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
.v2-bosses .boss{border:2px solid #232C3B;background:#0E131D;padding:16px 12px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;color:#fff}
.v2-bosses .boss:hover{border-color:var(--ui);color:#fff}
.v2-bosses .nm{font-size:13px;font-weight:700}
.v2-bosses .co{font-size:12px;color:#AEB7C3}
.v2-bosses .st{font-size:11px;font-weight:700;padding:4px 8px;border:1px solid #3B4A63;color:#D7DCE3;letter-spacing:.06em}
.v2-bosses .st.hot{border-color:#DC2626;background:#2A0B0B;color:#FECACA}
.v2-labs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,350px),1fr));gap:16px}
.v2-lab{border:2px solid #232C3B;background:#0E131D;display:flex;flex-direction:column}
.v2-lab.hot{border-color:#DC2626;box-shadow:0 0 24px rgba(220,38,38,.2)}
.v2-lab .hd{padding:18px 20px 16px;display:flex;flex-direction:column;gap:14px}
.v2 .row{display:flex;align-items:center;gap:14px}.v2 .row.sb{justify-content:space-between}
.v2-lab .nm{min-width:0}
.v2-lab h3{font-size:18px;font-weight:700;letter-spacing:.03em;color:#fff}
.v2-lab .nm span{font-size:12px;color:#AEB7C3}
.v2-lab .odds{margin-left:auto;font-size:22px;font-weight:700;color:#fff}
.v2-lab .mv{font-size:13px;font-weight:700;color:#AEB7C3}.v2-lab .mv.red{color:#F87171}
.v2-pill{padding:7px 12px;border:1px solid;font-size:13px;font-weight:700;letter-spacing:.05em}
.v2-pill.red{border-color:#DC2626;background:#3A0D0D;color:#FECACA}
.v2-pill.amber{border-color:#B45309;background:#241505;color:#FDE68A}
.v2-pill.blue{border-color:var(--ui);background:var(--uig);color:color-mix(in srgb,var(--ui) 70%,#fff)}
.v2-lab .sig{border-top:1px solid #232C3B;padding:16px 20px 20px;display:flex;flex-direction:column;gap:12px}
.v2 .cap{font-size:12px;font-weight:700;letter-spacing:.14em;color:#AEB7C3}
.v2-bar{display:grid;grid-template-columns:120px minmax(0,1fr) 64px;gap:10px;align-items:center;font-size:13px;color:#D7DCE3}
.v2-bar.wide{grid-template-columns:170px minmax(0,1fr) 64px}
.v2-bar .pn{font-weight:700}
.v2-bar .t{height:14px;background:#1A2232}.v2-bar .t i{display:block;height:14px}
.v2-bar b{text-align:right;color:#fff}.v2-bar b.mute{color:#AEB7C3}
.v2-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:16px}
.v2-card{border:2px solid #232C3B;background:#0E131D;padding:20px;display:flex;flex-direction:column;gap:14px}
.v2-card h3{display:flex;align-items:center;gap:10px}
.v2-card .stack{display:flex;flex-direction:column;gap:14px}
.v2-card .small{font-size:13px;color:#AEB7C3}.v2-card .small b{color:#fff}
.v2 .live{padding:3px 8px;background:#DC2626;color:#fff;font-size:12px;font-weight:700}
.v2-cols{display:flex;align-items:flex-end;gap:6px;height:150px;border-bottom:1px solid #2A3344}
.v2-cols i{flex:1 1 0;background:color-mix(in srgb,var(--lv) 55%,#0A0E16);border-top:4px solid var(--lv)}
.v2-feeds{margin:28px 0 0;padding:18px 20px;border:2px solid #232C3B;background:#0E131D}
.v2-feeds__lede{margin:10px 0 14px;max-width:62ch;font:500 14px/1.45 'IBM Plex Sans',system-ui,sans-serif;color:#AEB7C3}
.v2-feeds__list{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.v2-feeds__list li{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;padding:10px 0;border-top:1px solid #232C3B}
.v2-feeds__list li:first-child{border-top:0;padding-top:0}
.v2-feeds__list a{color:#E6EAF0;text-decoration:none;font:600 15px/1.3 'IBM Plex Sans',system-ui,sans-serif}
.v2-feeds__list a:hover{color:var(--ui);text-decoration:underline;text-underline-offset:3px}
.v2-feeds__list span{font:500 12px/1.4 'IBM Plex Mono',ui-monospace,monospace;color:#8A94A3}
.v2-cta{border:2px solid var(--ui);background:var(--uig);padding:24px 28px;display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.v2-cta .col{display:flex;flex-direction:column;gap:10px;flex:1 1 300px;min-width:0;color:#C7D2FE}.v2-foot{margin:0;font-size:13px;color:#AEB7C3}
.v2-track{margin:22px 0}.v2-week{width:100%;height:auto;display:block;margin:6px 0 10px}
.v2-gauges{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin:6px 0 12px}.v2-gauge{text-align:center}.v2-gauge svg{width:100%;max-width:120px;height:auto}.v2-gauge span{display:block;font:600 10px/1.3 'IBM Plex Mono',monospace;letter-spacing:.08em}
@media (max-width:640px){.v2-gauges{grid-template-columns:repeat(3,1fr)}}
.v2-srcs{display:flex;flex-wrap:wrap;gap:6px 14px;font:600 10px/1.6 'IBM Plex Mono',monospace;letter-spacing:.06em;color:#AEB7C3}.v2-src i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:middle}
.v2-src.src-live i{background:#4ADE80;box-shadow:0 0 8px #4ADE80;animation:v2-blink 2s infinite}.v2-src.src-cal i{background:#FFB020}.v2-src.src-dark i{background:#FF3B3B}
@keyframes v2-blink{50%{opacity:.35}}
.v2-ticker{display:flex;align-items:center;border-bottom:1px solid #232C3B;background:#05070B;overflow:hidden;font:500 12px/1 'IBM Plex Mono',monospace}
.v2-ticker .lbl{flex:none;background:#DC2626;color:#fff;font-weight:700;letter-spacing:.12em;padding:8px 10px}
.v2-ticker .trk{overflow:hidden;flex:1;white-space:nowrap}.v2-ticker .run{display:inline-block;padding-left:12px;animation:v2-tick 120s linear infinite}
.v2-ticker:hover .run,.v2-ticker:focus-within .run{animation-play-state:paused}.v2-ticker a{color:#E6EAF0;text-decoration:none}.v2-ticker a:hover,.v2-ticker a:focus-visible{color:var(--ui)}.v2-ticker b{color:#FF3B3B;margin:0 14px}
@keyframes v2-tick{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.v2-ticker .run{animation:none}.v2-src.src-live i{animation:none}}
.v2-new{position:sticky;top:0;z-index:40;display:flex;justify-content:center;margin:0;padding:8px 12px;background:rgba(14,19,29,.94);border-bottom:1px solid #232C3B;backdrop-filter:blur(8px)}
.v2-new[hidden]{display:none}
.v2-new button{appearance:none;-webkit-appearance:none;cursor:pointer;border:1px solid var(--ui);border-radius:999px;background:#0E131D;color:var(--ui);font:700 12px/1.4 'IBM Plex Mono',monospace;letter-spacing:.04em;padding:6px 14px}
.v2-new button:hover,.v2-new button:focus-visible{background:var(--ui);color:#05070B;outline:none}
.v2-new b{font-variant-numeric:tabular-nums}
.v2-3d{display:inline-flex;width:140px;height:140px;align-items:center;justify-content:center;flex:none}.v2-3d canvas{width:140px!important;height:140px!important}
.v2-prep{margin:28px 0;padding:20px;border:2px solid #4ADE80;border-radius:4px;background:#07130C;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:20px;align-items:center}
.v2-prep__k{margin:0 0 8px;font:700 12px/1.2 "IBM Plex Mono",ui-monospace,monospace;letter-spacing:.14em;color:#4ADE80}
.v2-prep h2{margin:0 0 8px;font:700 clamp(1.4rem,3.2vw,2rem)/1.1 "IBM Plex Sans",system-ui,sans-serif;color:#E6EAF0}
.v2-prep__txt p:last-child{margin:0;color:#AEB7C3}
.v2-prep__cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.v2-prep__cards a{display:grid;gap:6px;align-content:start;padding:14px;border:1px solid #232C3B;border-radius:4px;background:#0E131D;text-decoration:none;color:#E6EAF0}
.v2-prep__cards a:hover,.v2-prep__cards a:focus-visible{border-color:#4ADE80}
.v2-prep__cards img{image-rendering:pixelated}
.v2-prep__cards b{font:700 15px/1.2 "IBM Plex Sans",system-ui,sans-serif;color:#4ADE80}
.v2-prep__cards small{font-size:13px;line-height:1.4;color:#AEB7C3}
.v2-fund{border-color:#FFB020;background:#141008}.v2-fund .v2-prep__k,.v2-fund .v2-prep__cards b{color:#FFB020}.v2-fund .v2-prep__cards a:hover,.v2-fund .v2-prep__cards a:focus-visible{border-color:#FFB020}
.v2-fund__perks{margin:4px 0 0;padding-left:16px;font-size:13px;line-height:1.45;color:#D7DCE3}
@media (max-width:860px){.v2-prep{grid-template-columns:1fr}}
.v2-buy{grid-column:1/-1;border-top:1px solid #14532D;padding-top:16px}
.v2-buy__k{margin:0 0 10px;font:700 12px/1.2 "IBM Plex Mono",ui-monospace,monospace;letter-spacing:.14em;color:#4ADE80}
.v2-buy__l{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.v2-buy__l a{display:flex;flex-direction:column;gap:4px;height:100%;box-sizing:border-box;padding:12px;border:1px solid #232C3B;border-radius:4px;background:#0E131D;color:#E6EAF0;text-decoration:none}
.v2-buy__l a:hover,.v2-buy__l a:focus-visible{border-color:#FFB020}
.v2-buy__l b{font:600 14px/1.3 "IBM Plex Sans",system-ui,sans-serif}
.v2-buy__l small{font-size:13px;line-height:1.35;color:#AEB7C3}
.v2-buy__l i{margin-top:auto;padding-top:6px;font:700 11px/1 "IBM Plex Mono",ui-monospace,monospace;font-style:normal;letter-spacing:.06em;color:#FFB020}
.v2-buy__note{margin:10px 0 0;font:400 12px/1.45 "IBM Plex Sans",system-ui,sans-serif;color:#8B95A3}
.v2-buy__note a{color:#4ADE80}
@media (max-width:860px){.v2-buy__l{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.v2-buy__l small{display:none}.v2-buy__l a{padding:10px}}
@media (max-width:560px){.v2-prep__cards{grid-template-columns:1fr}.v2-prep__cards a{grid-template-columns:48px 1fr;column-gap:12px}.v2-prep__cards a img{grid-row:span 2}}
.v2-video{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:24px;align-items:center;margin:28px 0;padding:18px;border:1px solid #232C3B;border-radius:4px;background:#0E131D}
.v2-video h2{margin:0 0 10px}.v2-video p{margin:0;color:#AEB7C3;font-size:15px;line-height:1.5}
.v2-video video{width:100%;height:auto;aspect-ratio:16/9;background:#000;border-radius:3px;display:block}
@media (max-width:860px){.v2-video{grid-template-columns:1fr}}
.v2-skip{position:absolute;left:-9999px;top:8px;z-index:10000;padding:8px 12px;background:var(--ui);color:#000;font:700 13px 'IBM Plex Mono',monospace}.v2-skip:focus{left:8px}
.v2-sponsor{margin:10px 0 0;text-align:right}.v2-nl{margin:18px 0 0;padding:16px;border:1px solid #232C3B;border-radius:4px;background:#0E131D}
.v2-since{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:12px 0 0;padding:10px 14px;border:1px solid #232C3B;border-left:4px solid var(--ui);border-radius:4px;background:#0E131D;font:500 14px/1.4 'IBM Plex Sans',sans-serif;color:#E6EAF0}
.v2-since[hidden]{display:none}
.v2-since .k{font:600 11px/1 'IBM Plex Mono',monospace;letter-spacing:.14em;color:var(--ui)}
.v2-since .v{flex:1;min-width:220px}.v2-since i{font-style:normal;color:#5B6676;margin:0 8px}
.v2-since a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.v2-since button{all:unset;cursor:pointer;color:#AEB7C3;font-size:18px;line-height:1;padding:2px 6px}.v2-since button:focus-visible{outline:2px solid var(--ui)}
.v2 .bob{animation:v2bob 1.4s steps(2,start) infinite}
@keyframes v2bob{50%{transform:translateY(-4px)}}
@media (max-width:720px){
  .v2-sub{padding-left:0;font-size:14px}
  .v2-banner .v2-score{margin-left:0;align-items:flex-start}
  .v2-brand .v2-art{width:72px;height:72px}
  .v2-dock .tile{width:calc(33.33% - 7px);height:100px}
  .v2-bar.wide{grid-template-columns:120px minmax(0,1fr) 56px}
}
@media (prefers-reduced-motion:reduce){.v2 *{animation:none!important}}
`;

const DASH_CSS = `
.v2-mth{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}.v2-mth span{font-size:11px;font-weight:700;letter-spacing:.06em;border:1px solid #1E3A5F;background:var(--uig);color:#BAE6FD;padding:4px 8px}.v2-mth b{color:#fff}
.v2-ml{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}.v2-ml li{display:flex;flex-direction:column;gap:2px;border-left:3px solid #38BDF8;padding-left:10px}.v2-ml li>a{color:#F3F4F6!important;font-size:14px;line-height:1.35}.v2-ml small{font-size:11.5px;color:#8A94A3}.v2-ml small a{color:#7DD3FC!important}
.v2-mq{font-size:12px;letter-spacing:.1em;color:#AEB7C3;margin:12px 0 6px;font-weight:700}
.v2-pmg{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
.v2-pm{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border:2px solid #2A3446;background:#0A0E16;color:#F3F4F6!important}
.v2-pm:hover{border-color:var(--ui)}
.v2-pm.wide{grid-column:span 2}@media (max-width:720px){.v2-pm.wide{grid-column:span 1}}
.v2-pm span{font-size:13px;line-height:1.35}.v2-pm b{font-size:22px}.v2-pm i{font-style:normal;font-size:12px;font-weight:700}.v2-pm small{font-size:12px;color:#8A94A3}
.v2-pm em{font-style:normal;font-size:11px;font-weight:700;letter-spacing:.1em;color:#7EC8E8;margin-top:auto}
.v2-pmn{font-size:12.5px;color:#8A94A3;margin:10px 0 0}
.v2-dash{display:grid;grid-template-columns:minmax(260px,360px) 1fr;gap:18px 28px;align-items:center;border:2px solid #232C3B;background:#060A10;padding:16px 20px}
.v2-dial{width:100%;height:auto;display:block}
.v2-needle{transform:rotate(var(--to));animation:v2-sweep 1.2s cubic-bezier(.2,.8,.2,1) both}
@keyframes v2-sweep{from{transform:rotate(-90deg)}to{transform:rotate(var(--to))}}
@media (prefers-reduced-motion:reduce){.v2-needle{animation:none}}
.v2-dinfo{display:flex;flex-direction:column;gap:12px;min-width:0}
.v2-chips{display:flex;gap:8px;flex-wrap:wrap}
.v2-dchip{font-weight:700;font-size:15px;padding:6px 12px;border:2px solid #2A3446;background:#0A0E16;color:#D7DCE3}
.v2-dchip.up{border-color:#7F1D1D;color:#FCA5A5}.v2-dchip.dn{border-color:#14532D;color:#86EFAC}.v2-dchip.mute{opacity:.6}
.v2-dline{margin:0;font-size:15px;color:#D7DCE3}
.v2-dbtns{display:flex;gap:8px;flex-wrap:wrap}
.v2-btn.sm{min-height:44px;padding:0 14px;font-size:13px}
.v2-btn.ghost{background:transparent;border:2px solid color-mix(in srgb,var(--ui) 60%,#000);color:#fff!important}.v2-btn.ghost:hover{background:var(--uig);border-color:var(--ui)}.v2 b.up,.v2 .up{color:#FCA5A5}.v2 b.dn,.v2 .dn{color:#86EFAC}
.v2-deg{display:flex;gap:14px;align-items:flex-start;border:2px solid #854D0E;background:#1A1205;padding:14px 16px;margin:4px 0}
.v2-deg .k{margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:.14em;color:#FACC15}
.v2-deg p{margin:0;font-size:14px;line-height:1.5;color:#FDE68A}
.v2-deg a{color:#FDE68A!important;text-decoration:underline}
.v2-hstrip{border:2px solid #232C3B;background:#0A0E16;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.v2-hstrip__sum{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:baseline;font-size:13px;color:#D7DCE3}
.v2-hstrip__sum .mute{flex:1 1 100%;font-size:12px;color:#8A94A3}
.v2-hstrip__chips{display:flex;flex-wrap:wrap;gap:6px}
.v2-hchip{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;letter-spacing:.04em;padding:5px 8px;border:1px solid #2A3446;color:#AEB7C3;min-height:32px}
.v2-hchip i{width:7px;height:7px;border-radius:50%;background:#6B7686;flex:none}
.v2-hchip.ok{border-color:#166534;color:#86EFAC}.v2-hchip.ok i{background:#4ADE80}
.v2-hchip.cal{border-color:#854D0E;color:#FDE68A}.v2-hchip.cal i{background:#FACC15}
.v2-hchip.bad{border-color:#7F1D1D;color:#FCA5A5}.v2-hchip.bad i{background:#F87171}
.v2-hstrip__links{margin:0;font-size:12.5px;color:#8A94A3}
.v2-hstrip__links a{color:#A5B4FC!important}
.v2-shadow{margin:0;font-size:13px;color:#AEB7C3;border-left:3px solid var(--ui);padding:8px 12px;background:var(--uig)}
.v2-shadow a{color:#A5B4FC!important}
.v2-loudnews{margin:12px 0 0;font-size:12px;font-weight:700;letter-spacing:.1em;color:#AEB7C3}
.v2-health td.mute{color:#8A94A3;font-size:11px}
.v2-moved .v2-mv{display:flex;flex-wrap:wrap;gap:8px 18px;margin:10px 0 0;font-size:14px}
.v2-mvi{margin:10px 0 0;padding-left:18px;font-size:14px;line-height:1.45}.v2-mvi small{color:#8A94A3}
.v2-hist .v2-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.v2-tabs input{position:absolute;opacity:0;pointer-events:none}
.v2-tabs label{cursor:pointer;padding:8px 14px;border:2px solid #2A3446;font-weight:700;font-size:13px;min-height:40px;display:inline-flex;align-items:center}
.v2-tabs input:checked+label{border-color:var(--ui);color:#000;background:var(--ui)}
.v2-tabs input:focus-visible+label{outline:2px solid #fff}
.v2-tabp{display:none;width:100%;order:9}
#v2r0:checked~.v2-tabp[data-i="0"],#v2r1:checked~.v2-tabp[data-i="1"],#v2r2:checked~.v2-tabp[data-i="2"],#v2r3:checked~.v2-tabp[data-i="3"]{display:block}
.v2-hchart{width:100%;height:auto;display:block;margin-top:8px}
.v2-nodata{color:#8A94A3;font-size:13px}
.v2-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:11px;color:#AEB7C3;margin-top:6px}
.v2-legend i{display:inline-block;width:14px;height:2px;margin-right:6px;vertical-align:middle}
.v2-loud{border-top:1px solid #1E2633;padding:8px 0}
.v2-loud summary{display:grid;grid-template-columns:150px 1fr 120px 82px;gap:10px;align-items:center;cursor:pointer;list-style:none;min-height:40px}
.v2-loud summary::-webkit-details-marker{display:none}
.v2-loud .pn{font-size:12px;font-weight:700;letter-spacing:.06em}
.v2-loud .t{height:10px;background:#1E2633;position:relative}.v2-loud .t i{position:absolute;inset:0 auto 0 0}
.v2-loud b{text-align:right;font-variant-numeric:tabular-nums;color:#E6EAF0}.v2-loud b.mute{color:#8A94A3;font-size:11px}
.v2-spark{width:120px;height:28px;display:block}
.v2-loud p{margin:8px 0 4px;font-size:13px;color:#AEB7C3;line-height:1.5}.v2-loud .sh{color:var(--ui);font-weight:700}
.v2-loud ul{margin:0;padding-left:16px;font-size:12.5px;line-height:1.6;color:#D7DCE3}
.v2-loud li.cal{color:#AEB7C3}.v2-loud li.bad{color:#FCA5A5}
.v2-formula{font-size:12.5px;color:#AEB7C3;margin:12px 0 0;line-height:1.5}
.v2-health p{font-size:13.5px;line-height:1.55;color:#D7DCE3;margin:10px 0 0}.v2-health .v2-eta{color:#AEB7C3}
.v2-health details{margin-top:10px}.v2-health summary{cursor:pointer;color:var(--ui);font-size:13px;min-height:36px;display:flex;align-items:center}
.v2-tw{overflow-x:auto}.v2-health table{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px}
.v2-health th,.v2-health td{text-align:left;padding:6px 8px;border-bottom:1px solid #1E2633;white-space:nowrap}
.v2-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:#6B7686}.v2-dot.ok{background:#4ADE80}.v2-dot.cal{background:#FACC15}.v2-dot.bad{background:#F87171}
.v2-alt summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.v2-alt summary::-webkit-details-marker{display:none}
.v2-alt p{font-size:13px;color:#AEB7C3}
.v2-altg{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.v2-altg div{border:1px solid #232C3B;padding:10px;display:flex;flex-direction:column;gap:4px}
.v2-altg b{font-size:12px;letter-spacing:.06em;color:var(--ui)}.v2-altg .n{font-size:20px;font-weight:700}.v2-altg small{font-size:11.5px;color:#AEB7C3;line-height:1.4}
.v2-vfywrap{--accent:var(--ui);--mono:'IBM Plex Mono',monospace;--t-sm:13px;--ink:#F3F4F6;--ink-dim:#AEB7C3;--rule:#232C3B;border:2px solid #232C3B;padding:4px 20px 16px;background:#060A10}
.v2-vfywrap h2{font-size:18px;font-weight:700;margin:12px 0 6px}.v2-vfywrap p{font-size:14px;color:#AEB7C3;line-height:1.55}
@media (max-width:720px){
  /* Room for the sticky phone tab bar + sitebar so score and scale clear the fold. */
  .v2-main{padding-bottom:160px}
  .v2-card .row.sb{flex-wrap:wrap;gap:6px}
  .v2-card h3{min-width:0;max-width:100%}.v2-card h3 svg{max-width:100%;height:auto}
  .v2-dash{grid-template-columns:1fr;padding:12px}
  .v2-dial{max-width:340px;margin:0 auto}
  .v2-loud summary{grid-template-columns:1fr 64px;grid-template-areas:"n b" "t t" "s s";row-gap:6px}
  .v2-loud .pn{grid-area:n}.v2-loud b{grid-area:b}.v2-loud .t{grid-area:t}.v2-loud .v2-spark{grid-area:s;width:100%}
  .v2-sub{padding-left:0;font-size:14px}
  .v2-top .right{margin-left:0}
  /* Phones: keep freshness + reporting count; hide lore/status that wrapped the fold. */
  .v2-top .v2-wrap{flex-wrap:wrap;gap:8px;padding-block:6px;font-size:12px}
  .v2-top .right{margin-left:auto;flex-wrap:nowrap}
  .v2-top .v2-top__x{display:none!important}
  .v2-top .v2-chip.v2-report{display:inline-flex!important;order:3;flex:1 1 100%}
  .v2 .tag{min-height:32px;display:inline-flex;align-items:center}
  .v2-hstrip__chips{max-height:4.8em;overflow:auto;-webkit-overflow-scrolling:touch}
  .v2-dbtns .v2-btn{flex:1 1 auto;justify-content:center}
  .v2-main{padding-top:18px;gap:16px}
  .v2-brand{flex-wrap:nowrap;gap:12px}
  .v2-brand .v2-art{width:64px;height:64px}
  .v2-brand .v2-3d,.v2-brand .v2-3d canvas{width:76px!important;height:76px!important}
  .v2-brand h1{flex:1 1 auto}
  .v2-sub{margin-top:-4px;gap:10px}.v2-sub .sep{display:none}
  .v2-top .tag{gap:6px}
  .v2-banner{padding:18px 16px;gap:14px}
  .v2-banner .v2-score{margin-left:0;align-items:flex-start;width:100%}
  .v2-banner .v2-score .v2-ptext{max-width:100%}
  .v2-banner .v2-score .v2-ptext svg{max-height:56px;width:auto}
  .v2-scale{gap:3px}
  .v2-scale__st{padding:6px 2px 8px}
  .v2-scale__n{font-size:16px}
  .v2-scale__name{font-size:7px;letter-spacing:0}
  .v2-plain{font-size:15px}
}`;

// PHONE FOLD. On a ~390x844 phone the first screen holds, in this order: the
// breaking bar, the reading (level, score, plain read), the spark + movers
// card, and the email signup. Everything else keeps its DOM order (desktop is
// unchanged) and follows below. Accents use the level colour (--lv).
// Tap targets 44px+ and chrome clearance from cursor/mobile-optimize-7ea6.
const PHONE_CSS = `
.v2-ctx{display:flex;flex-direction:column;gap:14px}
.v2-phone{display:none}
.v2-watch{display:flex;flex-direction:column;gap:10px}
.v2-watch__note{margin:0;font-size:13px;color:#AEB7C3;max-width:62ch}
.v2-watch__l{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.v2-watch__l li{display:flex;align-items:center;gap:8px;padding:6px 10px;border:2px solid #2A3446;background:#0E131D}
.v2-watch__l a{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex:1;min-width:0;min-height:44px;align-items:center;color:#E6EAF0!important;font-size:13px}
.v2-watch__l .mute{color:#8A94A3}
.v2-watch__star{appearance:none;-webkit-appearance:none;flex:none;width:44px;height:44px;border:1px solid #2A3446;background:#05070C;color:#AEB7C3;font-size:18px;line-height:1;cursor:pointer;padding:0;touch-action:manipulation}
.v2-watch__star[aria-pressed=true]{border-color:var(--ui);color:var(--ui);background:var(--uig)}
.v2-watch__star:focus-visible{outline:2px solid var(--ui);outline-offset:2px}
.v2-watch__out{margin:0;font-size:13px;color:#D7DCE3}.v2-watch__out[hidden]{display:none}
@media (max-width:720px){
  body.v2-body{overflow-x:hidden;-webkit-text-size-adjust:100%}
  .v2-main{padding-bottom:calc(160px + env(safe-area-inset-bottom,0px));padding-top:10px;gap:12px}
  .v2-wrap{padding-inline:14px}
  .v2-dial{max-width:min(340px,100%)}
  /* Top strip: freshness + the brief + radio on one row. The ticker and the
     newsroom question link repeat the breaking bar and the NEWS tab. */
  .v2-top .v2-live,.v2-ticker{display:none}
  .v2-top .v2-wrap{padding-block:6px;gap:6px;flex-wrap:nowrap}
  .v2-top .tag.red{font-size:10px;padding:3px 6px;flex:1 1 auto;min-width:0;min-height:36px}
  .v2-top .right{margin-left:0;flex:0 0 auto}
  .v2-top .tag.v2-getbrief{min-height:36px;font-size:11px;padding:3px 8px}
  .v2-top .tag.radio{display:none}
  .v2-top .v2-fresh__k{display:none}
  /* First screen order; the rest keeps DOM order after it. */
  .v2-main>.v2-hot{order:-4;margin:0}
  .v2-main>.hero{order:-3}
  .v2-main>.v2-signup{order:-2;margin:0}
  .v2-hot{padding:10px 12px;gap:6px}
  .v2-hot__badge{font-size:11px;padding:5px 8px}
  .v2-hot__t{flex-basis:100%;font-size:17px}
  .v2-hot__meta{font-size:12px;gap:4px 8px}
  .v2-hot__more{display:none}
  .v2 .hero{gap:8px}
  .v2-banner{padding:10px 12px;gap:10px;flex-wrap:nowrap;align-items:center}
  .v2-banner>:first-child{display:none}
  .v2-banner .col{flex:1 1 auto;gap:6px}
  .v2-banner .col .v2-ptext svg{max-height:26px;width:auto;max-width:100%}
  .v2-banner .lbl{font-size:11px;letter-spacing:.06em}
  .v2-banner .v2-score{margin-left:auto;width:auto;flex:0 0 auto;align-items:flex-end;gap:4px}
  .v2-banner .v2-score .v2-ptext svg{max-height:38px;width:auto}
  .v2-plain{font-size:13px;line-height:1.38;overflow-wrap:anywhere}
  .v2-phone{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:2px solid color-mix(in srgb,var(--ui) 45%,#000);background:#0A0E16}
  .v2-phone__spark{display:block;width:100%;height:32px}
  .v2-phone__spark path{fill:none;stroke:var(--sb,var(--lv));stroke-width:2;stroke-linejoin:round}
  .v2-phone__spark circle{fill:var(--sb,var(--lv))}
  .v2-phone__mv{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .v2-phone__mv li{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 6px 8px;border-top:3px solid var(--ui);background:#060A10}
  .v2-phone__mv span{font-size:9.5px;font-weight:700;letter-spacing:.05em;color:#AEB7C3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .v2-phone__mv b{font-size:15px;font-variant-numeric:tabular-nums;color:#E6EAF0}
  .v2-phone__mv b.up{color:#FCA5A5}.v2-phone__mv b.dn{color:#86EFAC}.v2-phone__mv b.mute{color:#8A94A3;font-size:12px}
  .v2-phone__acts{margin:0;display:flex;flex-wrap:nowrap;align-items:center;gap:10px;font-size:11.5px}
  .v2-phone__acts a{display:inline-flex;align-items:center;min-height:44px;touch-action:manipulation;white-space:nowrap}
  .v2-phone__ev{flex:1 1 auto;justify-content:center;padding:0 10px;border:2px solid var(--ui);background:var(--uig);color:#fff!important;font-weight:700;letter-spacing:.04em}
  /* Signup: heading + buttons + privacy note; the pitch line waits for wider screens. */
  .v2-signup{padding:12px}
  .v2-signup .mz-pitch{display:none}
  .v2-signup .mz-note{font-size:11.5px}
  .v2-signup .mz-row{gap:8px}
  .v2-signup .mz-btn,.v2-signup button{flex:1 1 100%;justify-content:center;touch-action:manipulation}
  /* Brand block follows the fold on phones (the shared header carries the mark). */
  .v2-brand .v2-art{width:48px;height:48px}
  .v2-brand .v2-3d,.v2-brand .v2-3d canvas{width:56px!important;height:56px!important}
  .v2-btn,.v2-btn.sm,.v2-tab a,.v2-tab button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
  .v2-bosses{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .v2-labs{grid-template-columns:1fr}
  .v2-cta{padding:16px;gap:14px}
  .v2-foot{font-size:12px;line-height:1.45}
}`;

