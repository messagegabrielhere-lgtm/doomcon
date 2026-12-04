import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { page } from './layout.mjs';

const ctx = {
  url: (p) => `https://siren.watch${p === '/' ? '/' : p}`,
  href: (p) => p,
  cardFor: () => null,
  routes: {},
  state: {
    generated_at: '2026-10-14T15:00:00Z',
    score: 56.2,
    level: 4,
    level_name: 'ROUTINE',
    receipt_id: 'r1',
    sources: [{ id: 'arxiv', ok: true }],
    pillars: [],
  },
  news: { items: [{ id: '1' }], generated_at: '2026-10-14T15:00:00Z', total: 1, sources: [{ ok: true }] },
  history: [{ score: 50 }],
  moves: [{ id: 'm1' }],
};

function orgs(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]))
    .filter((j) => j && j['@type'] === 'Organization');
}

const render = (path, jsonld) => page({ ctx, path, title: 't · SIREN', description: 'd', body: '<p>b</p>', jsonld });

describe('layout publisher Organization', () => {
  it('homepage and about carry the full Organization with knowsAbout', () => {
    for (const path of ['/', '/about.html']) {
      const [org, ...rest] = orgs(render(path));
      assert.equal(rest.length, 0, path);
      assert.ok(Array.isArray(org.knowsAbout) && org.knowsAbout.length > 50, path);
    }
  });

  it('other pages carry a slim Organization: same @id and sameAs, no knowsAbout', () => {
    const [org, ...rest] = orgs(render('/flock/ohio.html'));
    assert.equal(rest.length, 0);
    assert.equal(org['@id'], 'https://siren.watch/#org');
    assert.ok(Array.isArray(org.sameAs) && org.sameAs.length > 0);
    assert.equal(org.knowsAbout, undefined);
  });

  it('a page that passes its own Organization gets exactly one', () => {
    const own = { '@context': 'https://schema.org', '@type': 'Organization', '@id': 'https://siren.watch/#org', name: 'x' };
    assert.equal(orgs(render('/compare.html', [own])).length, 1);
  });
});
