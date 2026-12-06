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
test("all four products get the same destinations and exactly one current product", () => {
  for (const site of ["net", "lookup", "apps", "soor"]) {
    const html = menu(site);
    for (const p of Object.values(products))
      assert.ok(html.includes('href="https://' + p.host + '/"'));
    assert.equal([...html.matchAll(/aria-current="location"/g)].length, 1);
    assert.ok(
      html.includes(
        'href="https://' + products[site].host + '/" aria-current="location"',
      ),
    );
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
  assert.equal(assets, "/_connecttag/ui/1.0.1/");
  assert.match(lookupLink, /https:\/\/soorlookup\.connecttag\.org\//);
});

test("product footers preserve local destinations and localized landing routes", () => {
  for (const site of ["net", "lookup", "apps", "soor"]) {
    const f = footer(site, "/");
    assert.equal((f.match(/<footer/g) || []).length, 1);
    assert.ok(f.includes('class="ct-credit"'));
    assert.ok(f.includes(products[site].name));
    assert.ok(f.includes("المساعدة"));
  }
  const ar = footer("soor", "/terms.html"),
    en = footer("soor", "/en/terms.html");
  assert.match(ar, /href="\/#features"/);
  assert.match(en, /href="\/en\/privacy-policy.html"/);
  assert.match(footer("lookup", "/"), /href="\/contact"/);
  assert.match(footer("net", "/"), /href="\/protocols"/);
});
