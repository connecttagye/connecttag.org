import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { buildTelecomCatalog } from './build-seo-telecom.mjs';
import { companies, modems } from './seo-telecom-catalog.mjs';
import { renderTelecom, resolveTelecom, telecomPaths } from './seo-telecom.mjs';

const file = path => new URL('..' + path, import.meta.url);
const read = path => readFileSync(file(path), 'utf8');
const base = '/tools/telecom/';
const templates = ['modems/details', 'company/details', 'company/packages', 'company/services'];
const scripts = ['company/details', 'company/services', 'company/packages', 'modems/details'];
const pages = [
    ...telecomPaths(),
    ...companies.flatMap(c => ['services', 'packages'].map(view => `${base}company/${view}?slug=${c.slug}`))
];
const raw = JSON.parse(read(base + 'modems/data.js').match(/^window\.MODEMS_DATA\s*=\s*(\[.*\]);/m)[1]);
const unsupported = /aggregateRating|reviewCount|ratingValue|shippingDetails|merchantReturn|schema\.org\/(?:InStock|OutOfStock)|"offers"|التقييم:|loadAdSenseOnce|adsbygoogle\.js/i;

test('the offline public subset is up to date and contains only display fields', () => {
    const catalog = read('/scripts/seo-telecom-catalog.mjs').replace(/\r\n/g, '\n');
    assert.ok(buildTelecomCatalog() === catalog, 'Run node scripts/build-seo-telecom.mjs');
    assert.equal(raw.length, modems.length);
    assert.ok(!/apiKey|API_KEY|password|loginLink|modemSettings|contactPills|remoteBackup/i.test(catalog));
    assert.ok(!unsupported.test(catalog));
    assert.ok(!raw.some(m => 'rating' in m || (m.price && !(m.price.currentValue > 0))));
    assert.ok(!/rating:|الوكيل المعتمد|countryOfOrigin:.*\|\|/.test(read('/scripts/sync-modems.js')));
    for (const m of modems) {
        const source = raw.find(row => row.slug === m.slug);
        assert.equal(Boolean(m.priceLabel), Boolean(source.price?.currentValue && source.price.currency));
        assert.ok(m.specs.length > 0);
        if (m.image.startsWith('https://connecttag.org/')) assert.ok(existsSync(file(new URL(m.image).pathname)), m.slug);
    }
    const guide = read('/blog/yemen-telecom-companies-codes-services-guide.html');
    for (const c of companies) assert.ok(guide.includes('id="' + c.guide + '"'));
});

test('bare templates, old slugs and ID links resolve directly, unknown IDs are 404', () => {
    assert.equal(resolveTelecom('/tools/telecom/modems/'), null);
    assert.equal(resolveTelecom('/tools/telecom/modems/details-other'), null);
    assert.equal(resolveTelecom('/api/details?slug=you'), null);
    for (const template of templates) {
        const path = base + template;
        const listPath = path.slice(0, path.lastIndexOf('/') + 1);
        for (const suffix of ['', '?slug=', '?slug=%20', '.html', '/']) {
            assert.deepEqual(resolveTelecom(path + suffix), { status: 301, location: listPath });
        }
        for (const suffix of ['?slug=no-such-page', '?id=__proto__', '?slug=%3Cscript%3E']) {
            assert.deepEqual(resolveTelecom(path + suffix), { status: 404, listPath });
        }
        const isModem = template.startsWith('modems/');
        for (const item of isModem ? modems : companies) {
            const location = path + '?slug=' + item.slug;
            const aliasLinks = [
                '.html?slug=' + item.slug, '/?slug=' + item.slug, '?slug=' + item.slug.toUpperCase(),
                '?id=' + encodeURIComponent(item.aliases[0]),
                ...item.aliases.map(name => '?slug=' + encodeURIComponent(name))
            ];
            if (!isModem) aliasLinks.push('?companyId=' + item.aliases[0]);
            for (const alias of aliasLinks) {
                if (path + alias === location) continue;
                assert.deepEqual(resolveTelecom(path + alias), { status: 301, location });
            }
        }
    }
    assert.equal(resolveTelecom(base + 'modems/details?slug=jaeb-4g').location, base + 'modems/details?slug=jeep-4g');
});

test('all sitemap URLs and valid live-only views render canonical, matching public HTML', () => {
    const indexed = new Set(telecomPaths());
    assert.equal(indexed.size, companies.length + modems.length);
    for (const path of pages) {
        const url = new URL(path + '&utm_source=irrelevant-marker', 'https://preview.example');
        const result = resolveTelecom(url);
        assert.equal(result.status, 200);
        assert.equal(result.noindex, !indexed.has(path));
        assert.equal(result.canonical, 'https://connecttag.org' + path);
        const html = renderTelecom(read(url.pathname + '.html'), result);
        assert.ok(!html.includes('irrelevant-marker'));
        assert.ok(!unsupported.test(html));
        assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
        assert.ok(html.includes('id="canonical-url" href="' + result.canonical + '"'));
        assert.equal((html.match(/name="robots"/g) || []).length, 1);
        assert.equal(html.includes('name="robots" content="noindex, follow"'), result.noindex);
        assert.ok(html.includes('property="og:url" content="' + result.canonical + '"'));
        assert.ok(html.includes('name="twitter:url" content="' + result.canonical + '"'));
        assert.equal(html.match(/<h1\b[^>]*>(.*?)<\/h1>/)?.[1], result.heading);
        assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1], result.title);
        const data = Array.from(html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g), m => JSON.parse(m[1]));
        assert.equal(data.find(d => d['@type'] === 'WebPage')?.url, result.canonical);
        assert.equal(data.find(d => d['@type'] === 'BreadcrumbList')?.itemListElement.at(-1).item, result.canonical);
        if (result.isModem) {
            assert.ok(html.includes('id="full-specs-section" class="enriched-section" style="display:block"'));
            assert.ok(html.includes('id="modem-image" src="' + result.item.image + '"'));
            assert.equal(html.includes('السعر التقريبي:'), Boolean(result.item.priceLabel));
            assert.equal((html.match(/<li class="spec-row-item">/g) || []).length, result.item.specs.length);
        } else if (result.view === 'details') {
            assert.ok(html.includes('id="company-content" style="display:block"'));
            assert.ok(html.includes('id="loading-screen" class="loading-overlay" style="display:none"'));
            assert.ok(html.includes('id="comp-desc">' + result.description + '</p>'));
            for (const view of ['packages', 'services']) assert.ok(html.includes('/company/' + view + '?slug=' + result.item.slug));
        } else {
            assert.ok(html.includes('/company/details?slug=' + result.item.slug));
        }
    }
});

test('markup escapes text, attributes and JSON-LD without introducing additional scripts', () => {
    const result = resolveTelecom(telecomPaths()[0]);
    const value = '"><x-test></script><script>example</script>&';
    const html = renderTelecom(read(base + 'modems/details.html'), {
        ...result, title: value, description: value, item: { ...result.item, name: value }
    });
    assert.ok(!html.includes('<x-test>'));
    assert.ok(!html.includes('<script>example'));
    assert.ok(html.includes('&lt;x-test&gt;'));
    assert.ok(html.includes('\\u003cx-test>'));
});

// The browser details scripts must be safe on a static host too. Use a small DOM
// double and a local fixture, never the live API or a real user account.
function boot(template, search, min, hasRobots = true) {
    const [folder, view] = template.split('/');
    const nodes = new Map();
    function element() {
        return {
            style: {}, children: [], classList: { add() {}, remove() {} },
            setAttribute(key, value) { this[key] = value; },
            removeAttribute(key) { delete this[key]; },
            appendChild(child) { this.children.push(child); },
            addEventListener() {}, querySelectorAll() { return []; }
        };
    }
    function get(id) {
        if (!nodes.has(id)) nodes.set(id, element());
        return nodes.get(id);
    }
    const robots = 'meta[name="robots"]';
    if (hasRobots) get(robots).content = 'index, follow';
    const document = {
        createElement: element, getElementById: get,
        querySelector: id => id === robots && !hasRobots ? null : get(id),
        querySelectorAll: () => [],
        head: { appendChild(node) { assert.equal(node.name, 'robots'); nodes.set(robots, node); } },
        addEventListener: (event, handler) => { if (event === 'DOMContentLoaded') handler(); }
    };
    const window = { location: { search }, MODEMS_DATA: raw };
    const context = createContext({ document, window, URLSearchParams, URL, localStorage: { getItem: () => null } });
    const load = part => {
        const path = base + folder + '/' + folder + '-' + part + (min ? '.min.js' : '.js');
        const source = read(path);
        assert.ok(!unsupported.test(source), path);
        runInContext(source, context, { filename: path, timeout: 3000 });
    };
    load('shared');
    if (folder === 'company') {
        const app = runInContext('CompanyApp', context);
        const companies = app.getInitialCompanies();
        app.fetchData = callback => callback({
            companies, services: [],
            packages: [{ companyId: 'YOU', title: 'Example', codeActivate: '*123#' }]
        });
    }
    load(view);
    return { get, document, window, robots: get(robots) };
}

test('static templates and both browser builds handle missing parameters and existing robots tags', () => {
    for (const template of scripts) {
        assert.ok(read(base + template + '.html').includes('name="robots" content="noindex, follow"'));
        for (const min of [false, true]) {
            for (const existing of [false, true]) {
                const { window, robots } = boot(template, '', min, existing);
                assert.equal(robots.content, 'noindex, follow');
                assert.equal(window.location.href, './');
            }
        }
    }
});

test('browser enhancements keep the same canonical URLs and do not invent missing prices or offers', () => {
    for (const min of [false, true]) {
        for (const template of scripts) {
            const items = template.startsWith('modems/') ? modems : companies;
            for (const item of items) {
                const search = '?slug=' + item.slug;
                const entry = resolveTelecom(base + template + search);
                const { document, get } = boot(template, search, min);
                assert.equal(document.title, entry.title);
                assert.equal(get('canonical-url').href, entry.canonical);
                assert.equal(get('meta-description').content, entry.description);
                if (entry.isModem) {
                    const data = JSON.parse(get('schema-product').textContent);
                    assert.equal(data.url, entry.canonical);
                    assert.ok(!unsupported.test(JSON.stringify(data)));
                    assert.equal((get('modem-tags-bar').innerHTML || '').includes('السعر التقريبي:'), Boolean(item.priceLabel));
                }
                if (template === 'company/packages' && item.slug === 'you') {
                    assert.ok(get('packages-list').children[0].innerHTML.includes('السعر غير مذكور'));
                    assert.ok(!get('schema-packages').textContent.includes('undefined'));
                }
            }
        }
    }
});
