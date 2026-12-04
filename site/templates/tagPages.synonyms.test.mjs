import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TOPIC_DEFS, renderTag, sitemapEntries, tagsForItem } from './tagPages.mjs';

function story(id, title) {
  return {
    id, title, summary: '', entities: [], pillar: 'capability', source: 'hn',
    url: `https://example.test/${id}`, published_at: '2026-10-10T01:00:00Z', score: 40,
  };
}

function ctxOf(titles) {
  return {
    url: (p) => `https://siren.watch${p === '/' ? '/' : p}`,
    href: (p) => p,
    cardFor: () => null,
    state: { generated_at: '2026-10-10T02:00:00Z', score: 56.2, level: 4, level_name: 'ROUTINE', pillars: [] },
    news: { generated_at: '2026-10-10T02:00:00Z', items: titles.map((t, i) => story(`s${i}`, t)) },
  };
}

const canonical = (html) => (html.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
const five = (t) => Array.from({ length: 5 }, () => t);

describe('tag synonyms and duplicate names', () => {
  it('defines each tag id once', () => {
    const ids = TOPIC_DEFS.map((t) => t.id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  });

  it('broad tags read differently from their head-term twins', () => {
    const ctx = ctxOf([...five('TSMC expands semiconductor output'), ...five('Ransomware breach hits a hospital'),
      ...five('Congress weighs new legislation on data')]);
    assert.match(renderTag(ctx, 'chips'), /What has SIREN scored about Semiconductors\?/);
    assert.match(renderTag(ctx, 'security'), /What has SIREN scored about Cybersecurity\?/);
    assert.match(renderTag(ctx, 'regulation'), /What has SIREN scored about AI policy\?/);
  });

  it('a same-name synonym points canonical at the first tag and leaves the sitemap and item chips', () => {
    const ctx = ctxOf(five('New reasoning models ship'));
    assert.equal(canonical(renderTag(ctx, 'reasoning-models')), 'https://siren.watch/tags/reasoning.html');
    assert.equal(canonical(renderTag(ctx, 'reasoning')), 'https://siren.watch/tags/reasoning.html');
    const locs = sitemapEntries(ctx).map((e) => e.loc);
    assert.ok(locs.includes('/tags/reasoning.html'));
    assert.ok(!locs.includes('/tags/reasoning-models.html'));
    const chips = tagsForItem(ctx, ctx.news.items[0]).map((t) => t.id);
    assert.ok(chips.includes('reasoning') && !chips.includes('reasoning-models'));
  });

  it('a synonym keeps its own canonical while its first twin is under the gate', () => {
    const ctx = ctxOf(five('Federated search lands in the fediverse'));
    assert.equal(canonical(renderTag(ctx, 'federated')), 'https://siren.watch/tags/federated.html');
    assert.ok(sitemapEntries(ctx).map((e) => e.loc).includes('/tags/federated.html'));
  });
});
