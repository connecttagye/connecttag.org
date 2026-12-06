export const release = "1.0.0";
export const assets = "/_connecttag/ui/" + release + "/";
export const products = {
  company: {
    name: "كونكت تاق",
    en: "Connect Tag",
    icon: "company",
    host: "connecttag.org",
  },
  net: {
    name: "دليل الشبكات والإنترنت",
    en: "Network Guide",
    icon: "network",
    host: "netguide.connecttag.org",
  },
  lookup: {
    name: "سور للاستعلام الشبكي",
    en: "Soor Lookup",
    icon: "shield",
    host: "soorlookup.connecttag.org",
  },
  apps: {
    name: "دليل التطبيقات",
    en: "App Guide",
    icon: "layers",
    host: "appguidesys.connecttag.org",
  },
  soor: {
    name: "تطبيق سور نت",
    en: "Soor Net for Android",
    icon: "phone",
    host: "soor-net.connecttag.org",
  },
};
const paths = {
  company: '<path d="M4 8l8-5 8 5v9l-8 5-8-5zM4 8l8 5 8-5M12 13v9"/>',
  network:
    '<rect x="8" y="3" width="8" height="5" rx="1.5"/><path d="M12 8v5M5 16v-3h14v3"/><rect x="2" y="16" width="6" height="5" rx="1.5"/><rect x="16" y="16" width="6" height="5" rx="1.5"/>',
  shield:
    '<path d="M12 2.5 20 6v6c0 4.8-3.7 7.8-8 10-4.3-2.2-8-5.2-8-10V6z"/><path d="m8.5 12 2.4 2.4 4.7-5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  phone:
    '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 5h4m-3 14h2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
};
export const icon = (k) =>
  '<svg class="ct-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' +
  paths[k] +
  "</svg>";
export const text = (ar, en) =>
  '<span class="ct-ar">' +
  ar +
  '</span><span class="ct-en" lang="en">' +
  en +
  "</span>";
export function menu(id) {
  const links = Object.entries(products)
    .map(
      ([k, p]) =>
        '<a href="https://' +
        p.host +
        '/"' +
        (k === id ? ' aria-current="true"' : "") +
        ">" +
        icon(p.icon) +
        text(p.name, p.en) +
        "</a>",
    )
    .join("");
  return (
    '<details class="ct-services"><summary>' +
    icon("grid") +
    text("خدمات كونكت تاق", "Connect Tag services") +
    icon("down") +
    '</summary><div class="ct-pop">' +
    links +
    "</div></details>"
  );
}
export function bar(id) {
  const p = products[id];
  return (
    '<div class="ct-shell"><div class="ct-bar"><a class="ct-brand" href="/"><span class="ct-mark">' +
    icon(p.icon) +
    "</span>" +
    text(p.name, p.en) +
    "</a>" +
    menu(id) +
    "</div></div>"
  );
}
export const copy =
  '<button class="ct-copy" type="button" aria-label="نسخ المعرّف" title="نسخ المعرّف">' +
  icon("copy") +
  '</button><span class="ct-feedback" role="status"></span>';
export const lookupLink =
  '<a class="ct-lookup" href="https://soorlookup.connecttag.org/">' +
  icon("search") +
  text("استعلم عن نطاق أو IP", "Look up a domain or IP") +
  "</a>";
