import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { render, PREP_BASICS, amazonSearch } from './homeV2.mjs';
import { AMAZON_TAG } from '../brand.mjs';

const ctx = {
  url: (p) => `https://siren.watch${p === '/' ? '/' : p}`,
  href: (p) => p,
  cardFor: () => null,
  routes: {},
  state: { generated_at: '2026-12-11T03:00:00Z', score: 53, level: 4, level_name: 'ROUTINE', receipt_id: 'r1', pillars: [] },
  news: { items: [], generated_at: '2026-12-11T03:00:00Z', total: 0, sources: [] },
};

const depot = readFileSync(new URL('../static/supply-depot.html', import.meta.url), 'utf8');

describe('home v2 six basics', () => {
  it('lists six Supply Depot items, each with its tagged Amazon link, inside the prep block', () => {
    const html = render(ctx, { head: '' });
    const prep = html.match(/<section class="v2-prep" id="prep"[\s\S]*?<\/section>/);
    assert.ok(prep, 'expected the prep block');
    const buy = prep[0].match(/<div class="v2-buy">[\s\S]*?<\/div>/);
    assert.ok(buy, 'expected the six basics inside the prep block');
    const links = buy[0].match(/<a href="https:\/\/www\.amazon\.com\/s\?k=[^"]+"[^>]*>/g) || [];
    assert.equal(links.length, 6);
    for (const a of links) {
      assert.match(a, new RegExp(`tag=${AMAZON_TAG}"`));
      assert.match(a, /rel="sponsored noopener"/);
    }
  });

  it('labels the links as paid right beside them', () => {
    const html = render(ctx, { head: '' });
    const buy = html.match(/<div class="v2-buy">[\s\S]*?<\/div>/)[0];
    assert.match(buy, /Paid links: as an Amazon Associate, SIREN earns from qualifying purchases\./);
    assert.match(buy, /href="\/supply-depot\.html">See all 1,003 supplies →<\/a>/);
  });

  it('uses items that still exist on the Supply Depot, with the same name, note and link', () => {
    assert.equal(PREP_BASICS.length, 6);
    for (const [key, name, why] of PREP_BASICS) {
      const row = depot.match(new RegExp(`<li data-k="${key}">[\\s\\S]*?</li>`));
      assert.ok(row, `${key} is no longer on supply-depot.html`);
      assert.ok(row[0].includes(`class="t">${name}<small>${why}</small>`), `${key}: name or note drifted from the depot`);
      assert.ok(row[0].includes(`href="${amazonSearch(name).replaceAll('&', '&amp;')}"`), `${key}: Amazon link drifted from the depot`);
    }
  });
});
