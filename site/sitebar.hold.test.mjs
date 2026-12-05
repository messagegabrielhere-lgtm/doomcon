import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { stamp } from './sitebar.mjs';

const html = '<!doctype html><html><head><title>t</title></head><body><main>x</main></body></html>';
const asOf = '2026-12-05T00:00:00Z';

describe('analytics hold on bot-hit pages', () => {
  it('feedback.html waits for a human signal before counting the visit', () => {
    const out = stamp(html, asOf, 'feedback.html');
    assert.match(out, /SIREN_HOLD_PV=1/);
    assert.match(out, /no_onload:true/);
    assert.match(out, /send_page_view: false/);
    assert.ok(out.indexOf('SIREN_HOLD_PV=1') < out.indexOf('<!-- Google tag'), 'hold is set before gtag loads');
    assert.doesNotMatch(out, /analytics\.ahrefs\.com\/analytics\.js/);
  });

  it('other pages count on load as before', () => {
    const out = stamp(html, asOf, 'news.html');
    assert.doesNotMatch(out, /SIREN_HOLD_PV/);
    assert.doesNotMatch(out, /send_page_view/);
    assert.match(out, /analytics\.ahrefs\.com\/analytics\.js/);
    assert.match(out, /gc\.zgo\.at\/count\.js/);
  });
});
