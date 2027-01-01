import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { renderTelecomIndex } from './build-telecom-links.mjs';
import { resolveTelecom, telecomPaths } from './seo-telecom.mjs';

const read = path => readFileSync(new URL('../tools/telecom/' + path, import.meta.url), 'utf8');

for (const section of ['modems', 'company']) {
    const page = read(section + '/index.html');
    const path = '/tools/telecom/' + section + '/';
    const paths = telecomPaths().filter(url => url.startsWith(path));
    const selector = section === 'modems' ? 'modems-grid' : 'companies-grid';
    const cards = page.match(/<!-- CT-TELECOM-CARDS-START -->([\s\S]*?)<!-- CT-TELECOM-CARDS-END -->/)?.[1];

    test(section + ': the initial HTML links once to each indexed record', () => {
        assert.ok(cards && page.includes('id="' + selector + '"'));
        assert.ok(!/skeleton|<script|onclick=|display:\s*none|<noscript/i.test(cards));
        const links = Array.from(cards.matchAll(/<a href="([^"]+)"[^>]* aria-label="([^"]+)"/g));
        assert.deepEqual(links.map(m => m[1]), paths);
        assert.equal((cards.match(/<img /g) || []).length, paths.length);
        for (const [, href, label] of links) {
            const entry = resolveTelecom(href);
            assert.equal(entry.status, 200);
            assert.equal(entry.noindex, false);
            assert.ok(label.includes(entry.item.name));
        }
        const graph = JSON.parse(page.match(/<script type="application\/ld\+json" id="schema-data">([\s\S]*?)<\/script>/)[1]);
        const lists = graph['@graph'].filter(node => node['@type'] === 'ItemList');
        assert.equal(lists.length, 1);
        assert.equal(lists[0].numberOfItems, paths.length);
        assert.deepEqual(lists[0].itemListElement, paths.map((url, i) => ({
            '@type': 'ListItem', position: i + 1, name: resolveTelecom(url).item.name, url: resolveTelecom(url).canonical
        })));
    });

    test(section + ': the build is repeatable and leaves unrelated content intact', () => {
        assert.ok(renderTelecomIndex(page, section) === page, 'Run node scripts/build-telecom-links.mjs');
        const sample = page.replace(cards, '').replace('</head>', '<meta name="test" content="untouched"></head>');
        assert.ok(renderTelecomIndex(sample, section) === page.replace('</head>', '<meta name="test" content="untouched"></head>'));
        assert.throws(() => renderTelecomIndex('incomplete template', section), /Missing telecom index markers/);
    });

    test(section + ': client rendering replaces the same grid with the same detail destinations', () => {
        const rendered = [];
        const events = new Map();
        const grid = {
            set innerHTML(value) { if (value === '') rendered.length = 0; },
            appendChild(el) { rendered.push(el.innerHTML); }
        };
        const document = {
            addEventListener(event, callback) { if (event === 'DOMContentLoaded') callback(); },
            createElement: () => ({ style: {} }),
            querySelectorAll: () => [],
            getElementById(id) {
                if (id === selector) return grid;
                if (id === 'schema-data') return null;
                return { addEventListener(event, callback) { events.set(event, callback); } };
            }
        };
        const context = createContext({
            document, window: {}, localStorage: { getItem: () => null }, URL, URLSearchParams
        });
        if (section === 'modems') runInContext(read('modems/data.js'), context);
        runInContext(read(section + '/' + section + '-shared.min.js'), context);
        if (section === 'company') runInContext('CompanyApp.fetchData = () => {}', context);
        runInContext(read(section + '/' + section + '-index.min.js'), context);
        assert.ok(events.has('input'));
        assert.deepEqual(rendered.map(markup => {
            const url = new URL(markup.match(/<a href="([^"]+)"/)[1], 'https://connecttag.org' + path);
            return url.pathname + url.search;
        }), paths);
    });
}
