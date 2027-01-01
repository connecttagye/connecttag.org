// Offline only. Run after editing the local company seed or modem data.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';

const output = new URL('./seo-telecom-catalog.mjs', import.meta.url);
const read = file => readFileSync(new URL('../tools/telecom/' + file, import.meta.url), 'utf8');

// Use the same public display helpers and initial company list as the browser.
// The catalog itself is JSON, never executed. Do not copy entire application objects.
function browserHelper(file, name) {
    return runInNewContext(read(file) + '\n' + name, {
        localStorage: { getItem: () => null },
        window: {}
    }, { filename: file, timeout: 2000 });
}

function publicUrl(value) {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
        throw new Error('Expected a public HTTPS image or website URL');
    }
    return value;
}

export function buildTelecomCatalog() {
    const source = read('modems/data.js').match(/^window\.MODEMS_DATA\s*=\s*(\[.*\]);\s*$/m);
    if (!source) throw new Error('Missing local modem data');
    const modems = JSON.parse(source[1]);
    const modemApp = browserHelper('modems/modems-shared.js', 'ModemApp');
    const companyApp = browserHelper('company/company-shared.js', 'CompanyApp');
    const companies = companyApp.getInitialCompanies();

    const makeList = (key, entries) => {
        if (!entries.length) throw new Error('Empty ' + key + ' catalog');
        const seen = new Set();
        for (const entry of entries) {
            if (!entry.name || !entry.description || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug) || seen.has(entry.slug)) {
                throw new Error('Invalid or duplicate ' + key + ' record');
            }
            seen.add(entry.slug);
        }
        return 'export const ' + key + ' = [\n' + entries.map(item => '    ' + JSON.stringify(item)).join(',\n') + '\n];\n';
    };

    const devices = modems.map(m => ({
        slug: m.slug,
        aliases: [...new Set([m.id, ...(m.slugAliases || [])].filter(v => v && v !== m.slug).map(String))],
        name: modemApp.formatDisplayName(m),
        description: modemApp.describeModem(m),
        image: publicUrl(m.image.content),
        brand: m.brand,
        model: m.modelOrVersion || m.model,
        category: m.category,
        year: m.modelYear,
        priceLabel: modemApp.formatReferencePrice(m.price),
        specs: (m.attributes || []).filter(a => a.name && (a.displayValue || a.value))
            .map(a => [a.name, String(a.displayValue || a.value)])
    }));
    const operators = companies.map(c => ({
        slug: c.slug,
        aliases: [c.id, c.name],
        name: c.arName,
        description: c.arDescription,
        image: publicUrl(c.logo),
        website: publicUrl(c.website),
        phones: c.phoneNumbers.filter(number => /^\+?\d+$/.test(number)),
        guide: c.guideAnchor
    }));
    return '// Generated offline by node scripts/build-seo-telecom.mjs. Do not edit.\n' +
        makeList('modems', devices) + '\n' + makeList('companies', operators);
}

export function writeTelecomCatalog() {
    const catalog = buildTelecomCatalog();
    writeFileSync(output, catalog, 'utf8');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) writeTelecomCatalog();
