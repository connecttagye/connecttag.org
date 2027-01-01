// A pure module for Pages and the sitemap builder. Only the selected entry goes into the HTML.
import { modems, companies } from './seo-telecom-catalog.mjs';

const origin = 'https://connecttag.org';
const root = '/tools/telecom/';
const route = /^\/tools\/telecom\/(modems\/details|company\/(?:details|packages|services))(?:\.html)?\/?$/;
const link = (page, slug) => root + page + '?slug=' + encodeURIComponent(slug);
const companyKey = value => value.trim().toLowerCase().replace(/[\s_-]+/g, '');
const modemKey = value => value.trim().toLowerCase();

function lookup(items, key) {
    const map = new Map();
    for (const item of items) {
        for (const name of [item.slug, ...item.aliases]) {
            const id = key(name);
            if (!id || (map.has(id) && map.get(id) !== item)) throw new Error('Invalid telecom alias');
            map.set(id, item);
        }
    }
    return map;
}

const byModem = lookup(modems, modemKey);
const byCompany = lookup(companies, companyKey);

// Only the detail pages have a complete local record. Lists of plans and service
// codes are fetched by the browser and may be empty or temporarily unavailable.
export function telecomPaths() {
    return [
        ...modems.map(m => link('modems/details', m.slug)),
        ...companies.map(c => link('company/details', c.slug))
    ];
}

export function resolveTelecom(input) {
    const url = new URL(input, origin);
    const match = route.exec(url.pathname);
    if (!match) return null;
    const page = match[1];
    const [section, view] = page.split('/');
    const isModem = section === 'modems';
    const listPath = root + section + '/';
    const params = url.searchParams;
    const slug = params.get('slug');
    const target = slug || (!isModem && params.get('companyId')) || params.get('id');
    if (!target?.trim()) return { status: 301, location: listPath };
    const item = isModem ? byModem.get(modemKey(target)) : byCompany.get(companyKey(target));
    if (!item) return { status: 404, listPath };

    const path = link(page, item.slug);
    if (url.pathname !== root + page || slug !== item.slug ||
        params.getAll('slug').length > 1 || params.has('id') || params.has('companyId')) {
        return { status: 301, location: path };
    }
    const { name } = item;
    let heading = name;
    let description = item.description;
    let title = isModem ? `${name} - المواصفات وإعدادات الدخول | كونكت تاق`
        : `${name} - الخدمات والأكواد والباقات | كونكت تاق`;
    if (view === 'services') {
        heading = `أكواد وخدمات ${name}`;
        title = `${heading} - أرقام وروابط الخدمات السريعة | كونكت تاق`;
        description = `ابحث عن أكواد الاستعلام والتفعيل وروابط خدمات ${name} في اليمن. تحقق من الخدمة المطلوبة قبل إرسال الكود.`;
    } else if (view === 'packages') {
        heading = `باقات وعروض ${name}`;
        title = `${heading} - الأسعار وأكواد التفعيل | كونكت تاق`;
        description = `ابحث في باقات ${name} حسب الاسم أو السعر أو الصلاحية، وراجع شروط الباقة قبل استخدام كود التفعيل.`;
    }
    return {
        status: 200, canonical: origin + path, noindex: view !== 'details',
        title, description, heading, item, isModem, view, listPath
    };
}

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => entities[c]);
const inlineJSON = value => JSON.stringify(value).replace(/</g, '\\u003c');

function attributes(tag, values) {
    for (const [key, value] of Object.entries(values)) {
        const pattern = new RegExp(`\\s${key}="[^"]*"`);
        const attribute = ` ${key}="${esc(value)}"`;
        tag = pattern.test(tag) ? tag.replace(pattern, () => attribute) : tag.replace(/>$/, () => attribute + '>');
    }
    return tag;
}

// Templates have fixed, unique IDs. Replace the existing visible fields in place,
// so the browser enhances the same content instead of adding a second hidden copy.
function tag(html, id, attrs) {
    const pattern = new RegExp(`<[a-z0-9-]+\\b[^>]*\\sid="${id}"[^>]*>`, 'i');
    return html.replace(pattern, start => attributes(start, attrs));
}
function contents(html, id, markup) {
    const pattern = new RegExp(`(<([a-z0-9-]+)\\b[^>]*\\sid="${id}"[^>]*>)[\\s\\S]*?(<\\/\\2>)`, 'i');
    return html.replace(pattern, (_, start, type, end) => start + markup + end);
}

function pageHead(html, entry) {
    const { title, description, item, canonical, noindex, isModem, view } = entry;
    const meta = new Map([
        ['description', description],
        ['robots', noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1']
    ]);
    for (const prefix of ['og:', 'twitter:']) {
        for (const [key, value] of Object.entries({ title, description, url: canonical, image: item.image, 'image:alt': item.name })) {
            meta.set(prefix + key, value);
        }
    }
    html = html.replace(/<title>[\s\S]*?<\/title>/i, () => '<title>' + esc(title) + '</title>')
        .replace(/<meta\b[^>]*>/gi, value => {
            const name = value.match(/\b(?:name|property)="([^"]+)"/i)?.[1];
            if (/^og:image:(?:width|height|type)$/.test(name)) return '';
            return meta.has(name) ? attributes(value, { content: meta.get(name) }) : value;
        });
    html = tag(html, 'canonical-url', { href: canonical });
    const schema = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url: canonical, description };
    if (isModem) {
        schema.image = item.image;
        schema.about = { '@type': 'Thing', name: item.name };
    } else if (view === 'details') {
        schema.about = { '@type': 'Organization', name: item.name, url: item.website, logo: item.image };
    }
    const schemaId = isModem ? 'product' : view === 'details' ? 'org' : view;
    return contents(html, 'schema-' + schemaId, inlineJSON(schema));
}

function breadcrumbs(html, entry) {
    const { isModem, view, item, canonical, listPath } = entry;
    const crumbs = [
        { title: 'الرئيسية', url: origin + '/' },
        { title: 'الأدوات', url: origin + '/tools/' },
        { title: 'الاتصالات والإنترنت', url: origin + root },
        { title: isModem ? 'دليل مودمات يمن فورجي 4G' : 'دليل شركات الاتصالات', url: origin + listPath },
        {
            title: item.name,
            url: view === 'details' ? canonical : origin + link('company/details', item.slug),
            id: isModem ? 'breadcrumb-active' : view === 'details' ? 'breadcrumb-company-name' : 'breadcrumb-company-link'
        }
    ];
    if (view !== 'details') crumbs.push({
        title: view === 'packages' ? 'باقات وعروض الإنترنت' : 'أكواد ومواقع الخدمات', url: canonical
    });
    const schema = {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, i) => ({
            '@type': 'ListItem', position: i + 1, name: crumb.title, item: crumb.url
        }))
    };
    return html.replace(/<site-breadcrumb\b[^>]*>/i, () => `<site-breadcrumb items="${esc(JSON.stringify(crumbs))}">`)
        .replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi, (source, data) =>
            /"@type"\s*:\s*"BreadcrumbList"/.test(data)
                ? '<script type="application/ld+json">' + inlineJSON(schema) + '</script>' : source);
}

function modemDetails(html, item) {
    html = tag(html, 'modem-image', { src: item.image, alt: item.name });
    for (const [id, value] of Object.entries({
        'modem-title': item.name, 'modem-brand': item.brand, 'spec-model': item.model,
        'spec-type': item.category, 'spec-year': item.year
    })) {
        html = contents(html, id, esc(value || ''));
    }
    html = contents(html, 'modem-description', '<p>' + esc(item.description) + '</p>');
    if (item.priceLabel) {
        html = contents(html, 'modem-tags-bar', `<span class="modem-tag-pill">السعر التقريبي: ${esc(item.priceLabel)}</span>`);
    }
    if (item.specs.length) {
        html = tag(html, 'full-specs-section', { style: 'display:block' });
        const rows = item.specs.map(([key, value]) =>
            `<li class="spec-row-item"><span class="spec-row-name">${esc(key)}</span><span class="spec-row-val">${esc(value)}</span></li>`);
        html = contents(html, 'full-specs-container', `<div class="spec-group-card"><ul class="spec-row-list">${rows.join('')}</ul></div>`);
    }
    return html;
}

function companyPage(html, { item, view, heading, description }) {
    const image = { src: item.image, alt: 'شعار ' + item.name };
    if (view !== 'details') {
        html = tag(html, 'comp-badge-logo', { ...image, style: 'display:inline-block' });
        html = tag(html, 'btn-back-company', { href: link('company/details', item.slug) });
        html = contents(html, 'page-heading', esc(heading));
        return contents(html, 'page-subheading', esc(description));
    }
    html = tag(html, 'loading-screen', { style: 'display:none' });
    html = tag(html, 'company-content', { style: 'display:block' });
    html = tag(html, 'comp-logo', image);
    html = contents(html, 'comp-name', esc(item.name));
    html = contents(html, 'comp-desc', esc(item.description));
    html = tag(html, 'comp-web', { href: item.website });
    html = contents(html, 'comp-web', esc(new URL(item.website).hostname));
    html = contents(html, 'comp-phones-container',
        item.phones.map(phone => `<a class="phone-tag" href="tel:${esc(phone)}">${esc(phone)}</a>`).join(' '));
    for (const next of ['services', 'packages']) {
        html = tag(html, 'link-' + next, { href: link('company/' + next, item.slug) });
    }
    return tag(html, 'operator-guide', { href: '/blog/yemen-telecom-companies-codes-services-guide#' + item.guide });
}

export function renderTelecom(html, entry) {
    if (entry?.status !== 200) throw new TypeError('A resolved telecom page is required');
    html = breadcrumbs(pageHead(html, entry), entry);
    return entry.isModem ? modemDetails(html, entry.item) : companyPage(html, entry);
}
