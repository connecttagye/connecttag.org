import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('company/projects/sites/index.html', root), 'utf8');
const cards = [...html.matchAll(/<article class="site-project" data-group="([^"]+)">([\s\S]*?)<\/article>/g)];

test('Portfolio destinations match the ordered public list and use direct links', () => {
  const list = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(m => JSON.parse(m[1])).find(data => data['@type'] === 'ItemList');
  const urls = cards.map(([, , card]) => card.match(/href="([^"]+)"/)[1]);
  assert.equal(new Set(urls).size, cards.length);
  assert.ok(cards.length >= 12);
  assert.deepEqual(list.itemListElement.map(item => item.url), urls);
  for (const url of urls) {
    assert.equal(new URL(url).protocol, 'https:');
    assert.doesNotMatch(url, /\/(?:yemen-wallet|androidref|hardware|barcode|publishers)\.connecttag\.org/);
  }
});

test('Portfolio cards have paired descriptions, filters and distinct WebP covers', () => {
  const images = new Set();
  for (const [, group, card] of cards) {
    assert.ok(html.includes('data-filter="' + group + '"'));
    assert.match(card, /<p class="ar">[^<]+<\/p>/);
    assert.match(card, /<p class="en" lang="en">[^<]+<\/p>/);
    const path = card.match(/<img src="\/([^"]+\.webp)"/)[1];
    const image = readFileSync(new URL(path, root));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
    assert.ok(!images.has(path));
    images.add(path);
  }
});
