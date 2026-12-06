import test from "node:test";
import assert from "node:assert/strict";
import {
  assets,
  bar,
  menu,
  products,
  lookupLink,
  footer,
} from "../src/products.mjs";
test("the drawer shows each sibling once and keeps one icon-only trigger", () => {
  for (const site of ["net", "lookup", "apps", "soor"]) {
    const html = menu(site);
    for (const [id, p] of Object.entries(products)) {
      const url = 'href="https://' + p.host + '/"';
      assert.equal(html.split(url).length - 1, id === site ? 0 : 1);
    }
    const trigger = html.match(/<summary>(.*?)<\/summary>/s)[1];
    assert.equal([...trigger.matchAll(/<svg /g)].length, 1);
    assert.match(
      trigger,
      /ct-trigger-name.*فتح قائمة التنقل.*Open navigation menu/s,
    );
    assert.match(html, /<details/);
    assert.match(bar(site), new RegExp(products[site].name));
  }
});
test("release URLs and landing call to action are pinned", () => {
  assert.equal(assets, "/_connecttag/ui/1.0.2/");
  assert.match(lookupLink, /https:\/\/soorlookup\.connecttag\.org\//);
});

test("the footer contains one publisher link and only the site's utility links", () => {
  const expected = {
    net: ["https://connecttag.org/", "/about", "/privacy", "/terms", "https://connecttag.org/contact"],
    apps: ["https://connecttag.org/company/", "https://connecttag.org/company/support/"],
    lookup: ["https://connecttag.org/", "/contact", "/privacy", "/terms"],
    soor: ["https://connecttag.org/", "/privacy-policy.html", "/terms.html", "https://connecttag.org/company/support/", "https://connecttag.org/company/projects/apps/soor-net/"],
  };
  for (const [site, hrefs] of Object.entries(expected)) {
    const html = footer(site);
    assert.deepEqual([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]), hrefs);
    assert.doesNotMatch(html, /<h[1-6]|<svg|<p>/);
    assert.equal((html.match(/class="ct-credit"/g) || []).length, 1);
  }
  assert.match(footer("soor", "/en/terms"), /href="\/en\/privacy-policy.html"/);
  assert.match(menu("soor", "/en/terms"), /href="\/en\/#features"/);
});
