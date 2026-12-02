// Slim stubs for story briefs that have left both the live window and the
// durable item archive.
//
// gh-pages is seeded, not wiped, and the news-only 72h grace prune reads file
// mtimes, which a fresh git checkout resets on every run, so it never fires on
// CI. By 2026-12-02 /item/ held 79,030 briefs (~140 KB each): the site unpacked
// past GitHub Pages' 10 GB limit and every deploy since late November failed.
//
// The full pass rewrites each orphan once as a ~1.5 KB noindex page that keeps
// its URL, headline and source link (no dead links from old day hubs), and
// marks it so later passes and the sitebar stamp skip it. Item briefs are
// noindex anyway (ITEM_PAGES_INDEXABLE), so nothing indexable is lost.

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import * as brand from './brand.mjs';
import { esc } from './templates/_html.mjs';
import { securityHeadMeta } from './security.mjs';

export const STUB_ATTR = 'data-siren-stub';

function decode(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

/** Pull what a stub keeps out of a full brief. Missing fields come back ''. */
export function extract(html) {
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
  const headline = decode(h1) || decode(title).replace(/\s+[·|–-]\s+[^·|–-]+$/, '');
  // Older briefs have no it__read class: fall back to the first nofollow link out.
  const read = (html.match(/<a class="it__read" href="([^"]+)"/) || [])[1]
    || (html.match(/<a href="(https?:\/\/[^"]+)" rel="nofollow/) || [])[1];
  const source = /^https?:\/\//i.test(decode(read)) ? decode(read) : '';
  const pub = (html.match(/<meta property="article:published_time" content="([^"]+)"/) || [])[1]
    || (html.match(/<time[^>]*datetime="([^"]+)"/) || [])[1] || '';
  const date = /^\d{4}-\d{2}-\d{2}/.test(pub) ? pub.slice(0, 10) : '';
  const description = decode((html.match(/<meta name="description" content="([^"]*)"/) || [])[1]);
  return { headline, source, date, description };
}

export function stubHtml({ headline, source, date, description }) {
  const base = brand.BASE_PATH || '';
  const h = headline || 'Archived story';
  return `<!DOCTYPE html>
<html lang="en" ${STUB_ATTR}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${securityHeadMeta()}
<meta name="robots" content="noindex,follow">
<title>${esc(h)} · ${esc(brand.NAME)}</title>
${description ? `<meta name="description" content="${esc(description)}">\n` : ''}<style>body{font:16px/1.5 system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem;color:#111}a{color:#06c}</style>
</head>
<body>
<main>
<p><a href="${base}/">${esc(brand.NAME)}</a> · archived story${date ? ` · <time datetime="${esc(date)}">${esc(date)}</time>` : ''}</p>
<h1>${esc(h)}</h1>
${description ? `<p>${esc(description)}</p>\n` : ''}${source ? `<p><a href="${esc(source)}" rel="nofollow noopener">Read the original story →</a></p>\n` : ''}<p>This brief has left ${esc(brand.NAME)}'s story archive. See <a href="${base}/news.html">today's news</a> or <a href="${base}/item/">the story archive</a>.</p>
</main>
</body>
</html>
`;
}

/**
 * Rewrite every /item/*.html not in keepNames as a stub. Returns pages stubbed.
 * minKeep guards a broken newsroom: an empty live window plus an empty archive
 * would otherwise stub every brief on the site.
 */
export async function stubOrphanItems(outDir, keepNames, { minKeep = 100 } = {}) {
  const dir = path.join(outDir, 'item');
  if (!existsSync(dir) || keepNames.size < minKeep) return 0;
  let n = 0;
  for (const name of await readdir(dir)) {
    if (!name.endsWith('.html') || keepNames.has(name)) continue;
    const file = path.join(dir, name);
    const html = await readFile(file, 'utf8');
    if (html.includes(STUB_ATTR)) continue;
    await writeFile(file, stubHtml(extract(html)));
    n += 1;
  }
  return n;
}
