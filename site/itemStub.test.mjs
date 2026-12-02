import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { extract, stubHtml, stubOrphanItems, STUB_ATTR } from './itemStub.mjs';
import { stamp } from './sitebar.mjs';

const FULL = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>OpenAI ships a thing · SIREN</title>
<meta name="description" content="A &amp; B brief.">
<meta property="article:published_time" content="2026-10-01T10:00:00Z">
<script type="application/ld+json">{"@type":"Organization","knowsAbout":["${'x'.repeat(30000)}"]}</script>
</head><body><main><h1>OpenAI ships a <em>thing</em></h1>
<a class="it__read" href="https://example.com/story?a=1&amp;b=2" rel="nofollow noopener">Read the full story →</a>
</main></body></html>`;

describe('itemStub', () => {
  it('extracts headline, source, date and description from a full brief', () => {
    const x = extract(FULL);
    assert.equal(x.headline, 'OpenAI ships a thing');
    assert.equal(x.source, 'https://example.com/story?a=1&b=2');
    assert.equal(x.date, '2026-10-01');
    assert.equal(x.description, 'A & B brief.');
  });

  it('writes a small noindex page with CSP that the sitebar stamp leaves alone', () => {
    const html = stubHtml(extract(FULL));
    assert.ok(Buffer.byteLength(html) < 4000, `stub is ${Buffer.byteLength(html)} bytes`);
    assert.match(html, /<meta name="robots" content="noindex/);
    assert.match(html, /data-siren-csp/);
    assert.ok(html.includes(STUB_ATTR));
    assert.ok(html.includes('href="https://example.com/story?a=1&amp;b=2"'));
    assert.ok(!html.includes('knowsAbout'));
    assert.equal(stamp(html, '2026-12-02T00:00:00Z', 'item/x.html'), html);
  });

  it('refuses a non-http source link', () => {
    const x = extract(FULL.replace('https://example.com/story?a=1&amp;b=2', 'javascript:alert(1)'));
    assert.equal(x.source, '');
    assert.ok(!stubHtml(x).includes('javascript:'));
  });

  it('stubs only item pages outside the keep set, once', async () => {
    const out = await mkdtemp(path.join(os.tmpdir(), 'stub-'));
    try {
      await mkdir(path.join(out, 'item'));
      for (const n of ['live.html', 'old.html', 'index.html', 'archive-2.html']) await writeFile(path.join(out, 'item', n), FULL);
      await writeFile(path.join(out, 'item', 'notes.txt'), 'x');
      const keep = new Set(['live.html', 'index.html', 'archive-2.html']);
      assert.equal(await stubOrphanItems(out, keep, { minKeep: 1 }), 1);
      assert.equal(await readFile(path.join(out, 'item', 'live.html'), 'utf8'), FULL);
      assert.ok((await readFile(path.join(out, 'item', 'old.html'), 'utf8')).includes(STUB_ATTR));
      assert.equal(await stubOrphanItems(out, keep, { minKeep: 1 }), 0);
      assert.ok(existsSync(path.join(out, 'item', 'notes.txt')));
    } finally { await rm(out, { recursive: true, force: true }); }
  });

  it('does nothing when the keep set is implausibly small', async () => {
    const out = await mkdtemp(path.join(os.tmpdir(), 'stub-'));
    try {
      await mkdir(path.join(out, 'item'));
      await writeFile(path.join(out, 'item', 'old.html'), FULL);
      assert.equal(await stubOrphanItems(out, new Set(['index.html']), { minKeep: 2 }), 0);
      assert.equal(await readFile(path.join(out, 'item', 'old.html'), 'utf8'), FULL);
    } finally { await rm(out, { recursive: true, force: true }); }
  });
});
