#!/usr/bin/env node
// compliance/selftest.mjs — prove every rule fires on a violation and stays
// quiet on the fixed version. Run in CI before the audit, so a rule that
// silently stops matching fails the build instead of giving a false PASS.

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES } from './rules.mjs';
import { AUTOFIX } from './remediate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const F = (path, text) => ({ path, text });
const CASES = {
  'fonts-third-party': {
    bad: [F('a.html', '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400&display=swap">')],
    good: [F('a.html', '<link rel="stylesheet" href="/fonts/fonts.css">')],
  },
  'session-replay': {
    bad: [F('a.html', '<script src="https://static.hotjar.com/c/hotjar-1.js"></script>')],
    good: [F('a.html', '<script>posthog.init("k", { disable_session_recording: true })</script>')],
  },
  'tracking-pixel': {
    bad: [F('a.html', '<script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>')],
    good: [F('a.html', '<p>no trackers</p>')],
  },
  'privacy-claims': {
    bad: [F('privacy.html', '<p>No analytics.</p>'), F('a.html', '<script src="https://www.google-analytics.com/a.js"></script>')],
    good: [F('privacy.html', '<p>No analytics.</p>'), F('a.html', '<p>hi</p>')],
  },
  'signup-no-age-gate': {
    bad: [F('a.html', '<form><input type="password" name="pw"><button>Sign up</button></form>')],
    good: [F('a.html', '<form><select name="birth_year"></select><input type="password" name="pw"><button>Sign up</button></form>')],
  },
  'email-capture': {
    bad: [F('a.html', '<form><input type="email" name="email"></form>')],
    good: [
      F('a.html', '<form><input type="email" name="email"> <a href="/privacy.html">Privacy</a></form>'),
      // Public RSS URLs on newsletter hosts are not email capture.
      F('feed.mjs', "export const FEED = 'https://epochai.substack.com/feed';\n"),
      F('rss.mjs', "export const FEED = 'https://news.example.substack.com/rss';\n"),
    ],
  },
  'can-spam': {
    bad: [F('send.mjs', "import nodemailer from 'nodemailer'; nodemailer.createTransport({}).sendMail({ html: 'We launched!' })")],
    good: [F('send.mjs', "import nodemailer from 'nodemailer'; const POSTAL_ADDRESS = 'PO Box 1'; nodemailer.createTransport({}).sendMail({ headers: { 'List-Unsubscribe': '<u>' }, html: 'unsubscribe ' + POSTAL_ADDRESS })")],
  },
  'auto-renewal': {
    bad: [F('a.html', '<p>$9/per month</p><button>Subscribe</button>')],
    good: [F('a.html', '<p>$9/per month. Renews automatically until you cancel online in Settings.</p><button>Subscribe</button>')],
  },
  'dmca-agent': {
    bad: [F('a.html', '<input type="file" name="upload">')],
    good: [F('a.html', '<input type="file" name="upload">'), F('dmca.html', 'Designated agent')],
  },
  'affiliate-disclosure': {
    bad: [F('a.html', '<a href="https://www.amazon.com/dp/B0?tag=x-20">Radio</a>')],
    good: [F('a.html', '<a href="https://www.amazon.com/dp/B0?tag=x-20">Radio</a><p>As an Amazon Associate we earn from qualifying purchases.</p>')],
  },
  'finance-disclaimer': {
    bad: [F('a.html', 'RSI below 30, golden cross, stop-loss hit')],
    good: [F('a.html', 'RSI below 30, golden cross, stop-loss hit. Not investment advice.')],
  },
  'secret-in-repo': {
    bad: [
      F('a.mjs', "const k = 'sk-ant-api03-ABCDEFGHIJKLMNOPQRSTUVWX'"),
      F('b.mjs', "const t = 'npm_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcd'"),
      F('c.mjs', "fetch(u, { headers: { Authorization: 'Bearer sk-proj-ABCDEFGHIJKLMNOPQRSTUVWXYZ012345' } })"),
    ],
    good: [
      F('a.mjs', 'const k = process.env.ANTHROPIC_API_KEY'),
      // "sk-" inside "risk-" in a news URL slug is not a key (2026-12-02).
      F('item.html', '<a href="https://apnews.com/article/chatgpt-openai-hugging-face-ai-risk-1dd7b0c4e5f6a7b8c9d0e1f2a3b4c5d6">AP</a>'),
    ],
  },
  'owner-pii': {
    bad: [F('a.md', 'contact jane.private@example.org')],
    good: [F('a.md', 'contact via the press page')],
    piiTerms: ['jane.private@example.org'],
  },
  'x-automation': {
    bad: [F('bot.mjs', "await fetch('https://api.x.com/2/users/123/likes', { method: 'POST' })")],
    good: [F('bot.mjs', "await fetch('https://api.x.com/2/tweets', { method: 'POST' })")],
  },
  'clip-rights': {
    bad: [F('clipper/config.json', '{"channels":[{"url":"https://youtube.com/@someone","rights":"none"}]}'), F('.github/workflows/clipper.yml', 'env:\n  CLIPPER_CHANNEL_RIGHTS: own')],
    good: [F('clipper/config.json', '{"channels":[{"url":"https://youtube.com/@me","rights":"own"}]}'), F('.github/workflows/clipper.yml', 'env:\n  CLIPPER_CHANNEL_RIGHTS: ${{ vars.CLIPPER_CHANNEL_RIGHTS }}')],
  },
  'cookie-consent': {
    bad: [F('a.html', '<script>document.cookie = "id=1"</script>')],
    good: [F('a.html', '<script>if (consent) document.cookie = "id=1"</script>')],
  },
  'social-mention-guard': {
    bad: [F('collector/post-x.mjs', "await fetch('https://api.x.com/2/tweets', { method: 'POST', body })")],
    good: [F('collector/post-x.mjs', "const m = findMention(text); if (m) throw new Error('no'); await fetch('https://api.x.com/2/tweets', { method: 'POST', body })")],
  },
  'social-affiliate': {
    bad: [F('collector/post-daily.mjs', "const text = 'Bunker radio https://amzn.to/abc123'")],
    good: [F('collector/post-daily.mjs', "const text = '#ad Bunker radio https://amzn.to/abc123'")],
  },
  'ytdlp-cookies': {
    bad: [F('.github/workflows/clip.yml', 'env:\n  YTDLP_COOKIES: ${{ secrets.YTDLP_COOKIES }}')],
    good: [F('.github/workflows/clip.yml', 'run: yt-dlp URL')],
  },
  'privacy-page': {
    bad: [F('a.html', '<p>hi</p>')],
    good: [F('a.html', '<a href="/privacy.html">Privacy</a>')],
  },
  'terms-page': {
    bad: [F('a.html', '<p>hi</p>')],
    good: [F('a.html', '<a href="/terms.html">Terms</a>')],
  },
  'security-policy': {
    bad: [F('README.md', '# hi')],
    good: [F('SECURITY.md', '# Security\n\nReport via advisories.')],
  },
  'dependabot-config': {
    bad: [F('package.json', '{"dependencies":{"left-pad":"1.0.0"}}')],
    good: [F('package.json', '{"dependencies":{"left-pad":"1.0.0"}}'), F('.github/dependabot.yml', 'version: 2\nupdates: []')],
  },
  'workflow-permissions': {
    bad: [F('.github/workflows/x.yml', 'name: x\non: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n')],
    good: [F('.github/workflows/x.yml', 'name: x\non: push\npermissions:\n  contents: read\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n')],
  },
  'workflow-secret-echo': {
    bad: [F('.github/workflows/x.yml', 'run: echo "key=${{ secrets.ANTHROPIC_API_KEY }}"')],
    good: [F('.github/workflows/x.yml', 'env:\n  ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}\nrun: node script.mjs')],
  },
  'market-surface-disclaimer': {
    bad: [F('site/static/scanner.html', '<h1>Capitulation Scanner</h1><p>RSI and breakouts</p>'), F('site/sitebar.mjs', 'export const DISCLOSURE = "hello";')],
    good: [F('site/static/scanner.html', '<h1>Capitulation Scanner</h1><p>Not investment advice.</p>'), F('site/sitebar.mjs', 'export const DISCLOSURE = "Not financial advice. We are not financial advisors.";')],
  },
  'polymarket-geo': {
    bad: [F('site/static/scanner.html', '<p>Compare live BTC with Polymarket odds via gamma-api.polymarket.com</p>')],
    good: [F('site/static/scanner.html', '<p>Compare live BTC with Polymarket odds via gamma-api.polymarket.com. Not available to people in the US and some other countries.</p>')],
  },
  'markets-privacy-coverage': {
    bad: [
      F('site/static/scanner.html', '<p>scanner</p>'),
      F('site/static/arena.html', '<p>arena</p>'),
      F('site/templates/infoPages.mjs', 'export function privacy() { return "<p>No analytics. GitHub Pages hosts the site.</p>"; }'),
    ],
    good: [
      F('site/static/scanner.html', '<p>scanner</p>'),
      F('site/static/arena.html', '<p>arena</p>'),
      F('site/templates/infoPages.mjs', 'export function privacy() { return "<p>Yahoo, OKX, Binance, Polymarket, Coinbase. No analytics.</p>"; }'),
    ],
  },
  'security-meta': {
    // Built-site fixture: HTML without CSP meta fails; with data-siren-csp passes.
    bad: [F('index.html', '<!doctype html><html><head><title>x</title></head><body></body></html>')],
    good: [F('index.html', '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'self\'" data-siren-csp><title>x</title></head><body></body></html>')],
  },
  'no-php-surface': {
    bad: [F('public/shell.php', '<?php system($_GET["c"]);')],
    good: [F('site/build.mjs', 'export function build() {}')],
  },
};

let failed = 0;
for (const rule of RULES) {
  const c = CASES[rule.id];
  if (!c) { console.log(`✗ ${rule.id}: no self-test case`); failed++; continue; }
  const piiTerms = c.piiTerms || [];
  const bad = rule.check({ files: c.bad, piiTerms }).length;
  const good = rule.check({ files: c.good, piiTerms }).length;
  const ok = bad > 0 && good === 0;
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${rule.id}  (violation → ${bad} finding${bad === 1 ? '' : 's'}, fixed → ${good})`);
}

// Every auto-fix must turn its own violation into a pass.
let fixes = 0;
for (const [id, fix] of Object.entries(AUTOFIX)) {
  const rule = RULES.find((r) => r.id === id);
  const c = CASES[id];
  const piiTerms = c.piiTerms || [];
  const files = c.bad.map((f) => ({ ...f }));
  for (const finding of rule.check({ files, piiTerms })) {
    const file = files.find((f) => f.path === finding.file);
    for (const w of fix(file, { root: ROOT }) || []) {
      const cur = files.find((f) => f.path === w.path);
      if (cur) cur.text = w.text; else files.push({ path: w.path, text: w.text });
    }
  }
  const after = rule.check({ files, piiTerms }).length;
  fixes++;
  if (after) failed++;
  console.log(`${after ? '✗' : '✓'} --fix ${id}  (findings after fix → ${after})`);
}

console.log(failed ? `\n${failed} check(s) broken` : `\nAll ${RULES.length} rules catch their violation and clear on the fix; all ${fixes} auto-fixes resolve their finding.`);
process.exit(failed ? 1 : 0);
