// Build visible, usable first-paint cards in the same grids enhanced by the browser.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolveTelecom, telecomPaths } from './seo-telecom.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);

function renderCard({ item, canonical, isModem }, index) {
    const { pathname, search } = new URL(canonical);
    const href = escape(pathname + search);
    const image = escape(item.image);
    const name = escape(item.name);
    const loading = index === 0 ? 'eager' : 'lazy';
    if (isModem) {
        const category = escape([item.category, item.brand].filter(Boolean).join(' · '));
        const summary = escape(item.specs.slice(0, 3).map(([label, value]) => label + ' ' + value).join('، ') || item.description);
        return `                <div class="col-md-4 col-sm-6" style="margin-bottom:30px">
                    <div class="modem-card">
                        <div class="image-wrapper"><img src="${image}" alt="${name}" width="260" height="195" loading="${loading}"></div>
                        <div class="content">
                            <span class="category">${category}</span>
                            <h2>${name}</h2>
                            <p class="short-desc">${summary}</p>
                            <a href="${href}" class="btn-view-details" aria-label="مواصفات وإعدادات ${name}">المواصفات وإعدادات الدخول <i class="fa-solid fa-arrow-left-long" aria-hidden="true"></i></a>
                        </div>
                    </div>
                </div>`;
    }
    return `                <div class="col-md-4 col-sm-6" style="margin-bottom:30px">
                    <div class="company-card">
                        <div class="company-logo-wrapper"><img src="${image}" alt="شعار ${name}" class="company-logo" width="80" height="80" loading="${loading}"></div>
                        <h2 class="company-name">${name}</h2>
                        <p class="company-desc">${escape(item.description)}</p>
                        <a href="${href}" class="btn-details" aria-label="خدمات وباقات ${name}">عرض الخدمات والباقات <i class="fa-solid fa-arrow-left-long" aria-hidden="true"></i></a>
                    </div>
                </div>`;
}

const grid = /<!-- CT-TELECOM-CARDS-START -->[\s\S]*?<!-- CT-TELECOM-CARDS-END -->/;
const schema = /(<script type="application\/ld\+json" id="schema-data">)([\s\S]*?)(<\/script>)/;

export function renderTelecomIndex(html, section) {
    const pages = telecomPaths().filter(path => path.startsWith('/tools/telecom/' + section + '/')).map(resolveTelecom);
    if (!pages.length || pages.some(p => p?.status !== 200 || p.noindex)) throw new Error('Invalid telecom discovery list');
    if (!grid.test(html) || !schema.test(html)) throw new Error('Missing telecom index markers for ' + section);
    const line = html.includes('\r\n') ? '\r\n' : '\n';
    const cards = pages.map(renderCard).join('\n').replace(/\n/g, line);
    html = html.replace(grid, () => '<!-- CT-TELECOM-CARDS-START -->' + line + cards + line + '                <!-- CT-TELECOM-CARDS-END -->');
    if (section === 'modems') {
        html = html.replace(/(id="results-count">)[^<]*(<\/div>)/, (_, start, end) => start + `تم العثور على ${pages.length} مودم` + end);
    }
    return html.replace(schema, (_, start, data, end) => {
        const graph = JSON.parse(data);
        const list = {
            '@type': 'ItemList',
            name: section === 'modems' ? 'قائمة مودمات يمن فورجي' : 'دليل شركات الاتصالات اليمنية',
            numberOfItems: pages.length,
            itemListElement: pages.map(({ item, canonical }, i) => ({
                '@type': 'ListItem', position: i + 1, name: item.name, url: canonical
            }))
        };
        graph['@graph'] = [...graph['@graph'].filter(node => node['@type'] !== 'ItemList'), list];
        const json = JSON.stringify(graph, null, 2).replace(/</g, '\\u003c').replace(/\n/g, line);
        return start + line + json + line + '    ' + end;
    });
}

export function updateTelecomLinks() {
    for (const section of ['modems', 'company']) {
        const file = new URL(`../tools/telecom/${section}/index.html`, import.meta.url);
        const before = readFileSync(file, 'utf8');
        const after = renderTelecomIndex(before, section);
        if (before !== after) writeFileSync(file, after, 'utf8');
    }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) updateTelecomLinks();
