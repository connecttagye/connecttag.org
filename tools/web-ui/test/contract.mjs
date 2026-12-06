import test from "node:test";
import assert from "node:assert/strict";
import { assets, bar, menu, products, lookupLink } from "../src/products.mjs";
test("all four products get the same destinations and exactly one current product", () => {
  for (const site of ["net", "lookup", "apps", "soor"]) {
    const html = menu(site);
    for (const p of Object.values(products))
      assert.ok(html.includes('href="https://' + p.host + '/"'));
    assert.equal([...html.matchAll(/aria-current=/g)].length, 1);
    assert.ok(
      html.includes(
        'href="https://' + products[site].host + '/" aria-current="true"',
      ),
    );
    assert.match(html, /<summary>/);
    assert.match(html, /<details/);
    assert.match(bar(site), new RegExp(products[site].name));
  }
});
test("release URLs and landing call to action are pinned", () => {
  assert.equal(assets, "/_connecttag/ui/1.0.0/");
  assert.match(lookupLink, /https:\/\/soorlookup\.connecttag\.org\//);
});
