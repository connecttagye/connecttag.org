export const release = "1.0.1";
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
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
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
const play =
  "https://play.google.com/store/apps/details?id=org.connecttag.soornet";
const company = "https://connecttag.org";
const descriptions = {
  net: [
    "مرجع للمنافذ والبروتوكولات وخدمات الشبكة.",
    "A directory of ports, protocols and network services.",
  ],
  lookup: [
    "هوية النطاقات وعناوين IP وسمعتها من كتالوج سور نت.",
    "Domain and IP identity and reputation from the Soor Net catalogue.",
  ],
  apps: [
    "تطبيقات أندرويد وصلاحياتها وأثر إدارتها، من كتالوج سور نت.",
    "Android apps, permissions and management guidance from Soor Net.",
  ],
  soor: [
    "جدار حماية لأندرويد وتحكّم باتصال التطبيقات.",
    "An Android firewall with per-app network controls.",
  ],
};
const home = (id, path) =>
  id === "soor" && /^\/en(?:\/|$)/.test(path) ? "/en/" : "/";
function destinations(id, path) {
  const root = home(id, path),
    onHome = [root, root + "index.html"].includes(path);
  if (id === "soor") {
    const section = (hash, ar, en) => [
      (onHome ? "" : root) + "#" + hash,
      ar,
      en,
    ];
    return {
      main: [
        section("features", "المزايا", "Features"),
        section("modes", "أوضاع التشغيل", "Operating modes"),
        section("screenshots", "صور التطبيق", "Screenshots"),
        section("architecture", "معمارية التطبيق", "Architecture"),
        section("pro", "سور نت Pro", "Soor Net Pro"),
        section("faq", "الأسئلة الشائعة", "FAQ"),
        [play, "تنزيل من Google Play", "Download on Google Play"],
      ],
      support: [
        [root + "privacy-policy.html", "سياسة الخصوصية", "Privacy policy"],
        [root + "terms.html", "شروط الاستخدام", "Terms of use"],
        [company + "/company/support/", "الدعم الفني", "Technical support"],
        [
          company + "/company/projects/apps/soor-net/",
          "صفحة المشروع",
          "Project profile",
        ],
      ],
    };
  }
  if (id === "net")
    return {
      main: [
        ["/ports", "المنافذ والخدمات", "Ports and services"],
        ["/protocols", "البروتوكولات", "Protocols"],
        ["/about", "عن الدليل", "About the guide"],
      ],
      support: [
        ["/privacy", "الخصوصية", "Privacy"],
        ["/terms", "شروط الاستخدام", "Terms of use"],
        [company + "/contact", "التواصل والتصحيح", "Contact and corrections"],
      ],
    };
  if (id === "apps")
    return {
      main: [["/search", "تصفح التطبيقات", "Browse apps"]],
      support: [
        [company + "/company/", "عن كونكت تاق", "About Connect Tag"],
        [company + "/company/support/", "الدعم الفني", "Technical support"],
      ],
    };
  return {
    main: [
      ["/", "استعلام عن نطاق أو IP", "Domain or IP lookup"],
      ["/methodology", "منهجية الاستعلام", "Methodology"],
      ["/guides/shared-hosting", "الاستضافة المشتركة", "Shared hosting"],
      [
        "/guides/unknown-reputation",
        "فهم السمعة المجهولة",
        "Unknown reputation",
      ],
    ],
    support: [
      ["/contact", "التواصل وطلب التصحيح", "Contact and corrections"],
      ["/privacy", "الخصوصية", "Privacy"],
      ["/terms", "شروط الاستخدام", "Terms of use"],
    ],
  };
}
const links = (items, path) =>
  items
    .map(
      ([href, ar, en]) =>
        '<a href="' +
        href +
        '"' +
        (href === path ? ' aria-current="page"' : "") +
        ">" +
        text(ar, en) +
        "</a>",
    )
    .join("");
const family = (id, includeCurrent) =>
  Object.entries(products)
    .filter(([key]) => includeCurrent || (key !== id && key !== "company"))
    .map(
      ([key, p]) =>
        '<a href="https://' +
        p.host +
        '/"' +
        (key === id ? ' aria-current="location"' : "") +
        ">" +
        icon(p.icon) +
        text(p.name, p.en) +
        "</a>",
    )
    .join("");
function brand(id, path, cls) {
  const p = products[id],
    mark =
      id === "soor"
        ? '<img src="/assets/brand/soor-net-app.webp" class="ct-appmark" width="36" height="36" alt="">'
        : '<span class="ct-mark">' + icon(p.icon) + "</span>";
  return (
    '<a class="' +
    cls +
    '" href="' +
    home(id, path) +
    '">' +
    mark +
    text(p.name, p.en) +
    "</a>"
  );
}
const hiddenLabel = (ar, en) =>
  '<span class="ct-trigger-name">' + text(ar, en) + "</span>";
function section(title, en, body) {
  return (
    '<section class="ct-group"><h3>' +
    text(title, en) +
    "</h3>" +
    body +
    "</section>"
  );
}
export function menu(id, path = "/", nativeNav = "") {
  const d = destinations(id, path);
  const siteLinks =
    nativeNav || '<nav class="ct-site-links">' + links(d.main, path) + "</nav>";
  const language =
    id === "soor"
      ? '<button type="button" class="ct-language" id="langToggle">English</button>'
      : "";
  return (
    '<details class="ct-services"><summary>' +
    icon("menu") +
    hiddenLabel("فتح قائمة التنقل", "Open navigation menu") +
    '</summary><div class="ct-panel"><div class="ct-panel-head"><h2 id="ct-menu-title">' +
    text("القائمة", "Menu") +
    '</h2><button type="button" class="ct-close" hidden>' +
    icon("close") +
    hiddenLabel("إغلاق القائمة", "Close menu") +
    "</button></div>" +
    section("تصفّح الموقع", "Explore this site", siteLinks) +
    section(
      "مواقع كونكت تاق",
      "Connect Tag sites",
      '<nav class="ct-site-links">' + family(id, true) + "</nav>",
    ) +
    language +
    "</div></details>"
  );
}
export function bar(id, path = "/", nativeNav = "") {
  return (
    '<div class="ct-shell"><div class="ct-bar">' +
    brand(id, path, "ct-brand") +
    menu(id, path, nativeNav) +
    "</div></div>"
  );
}
export function footer(id, path = "/") {
  const d = destinations(id, path),
    desc = descriptions[id];
  return (
    '<footer class="ct-footer"><div class="ct-foot-wrap"><div class="ct-foot-grid"><div class="ct-foot-brand">' +
    brand(id, path, "ct-foot-title") +
    "<p>" +
    text(...desc) +
    "</p></div>" +
    section(
      "في هذا الموقع",
      "On this site",
      "<div>" + links(d.main, path) + "</div>",
    ) +
    section(
      "مواقع كونكت تاق",
      "Connect Tag sites",
      "<div>" + family(id, false) + "</div>",
    ) +
    section("المساعدة", "Help", "<div>" + links(d.support, path) + "</div>") +
    '</div><div class="ct-credit">© ' +
    new Date().getUTCFullYear() +
    ' <a href="https://connecttag.org/">' +
    text("كونكت تاق", "Connect Tag") +
    "</a></div></div></footer>"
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
