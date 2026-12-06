import { WorkerEntrypoint } from "cloudflare:workers";
import {
  assets,
  bar,
  copy,
  lookupLink,
  footer,
  products,
  release,
} from "./products.mjs";
import css from "./theme.css";
import client from "./interactions.js";
import arabic from "../../../assets/fonts/cairo-arabic.woff2";
import latin from "../../../assets/fonts/cairo-latin.woff2";
const files = new Map([
  ["theme.css", [css, "text/css; charset=utf-8"]],
  ["interactions.js", [client, "text/javascript; charset=utf-8"]],
  ["cairo-arabic.woff2", [arabic, "font/woff2"]],
  ["cairo-latin.woff2", [latin, "font/woff2"]],
]);
let scriptDigest;
async function integrity() {
  if (!scriptDigest)
    scriptDigest = crypto.subtle
      .digest("SHA-256", new TextEncoder().encode(client))
      .then((b) => "sha256-" + btoa(String.fromCharCode(...new Uint8Array(b))));
  return scriptDigest;
}
function asset(req, path) {
  const entry = files.get(path.slice(assets.length));
  if (!entry)
    return new Response(null, {
      status: 404,
      headers: { "cache-control": "no-store" },
    });
  if (!["GET", "HEAD"].includes(req.method))
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  return new Response(req.method === "HEAD" ? null : entry[0], {
    headers: {
      "content-type": entry[1],
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "cross-origin-resource-policy": "same-origin",
      "x-robots-tag": "noindex",
    },
  });
}
function policy(value, hash) {
  if (!value) return value;
  const directives = value
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean),
    names = directives.map((d) => d.split(/\s+/)[0]);
  function allow(name, source) {
    const idx = names.indexOf(name);
    if (idx < 0) {
      directives.push(name + " " + source);
      names.push(name);
      return;
    }
    let tokens = directives[idx].split(/\s+/).slice(1);
    if (
      tokens.includes("'self'") ||
      tokens.includes("*") ||
      tokens.includes(source)
    )
      return;
    tokens = tokens.filter((x) => x !== "'none'");
    directives[idx] = [name, ...tokens, source].join(" ");
  }
  if (names.includes("font-src") || names.includes("default-src"))
    allow("font-src", "'self'");
  if (names.includes("script-src-elem"))
    allow("script-src-elem", "'" + hash + "'");
  else if (names.includes("script-src") || names.includes("default-src"))
    allow("script-src", "'" + hash + "'");
  return directives.join("; ");
}
const write = (el, html, how = "append") => el[how](html, { html: true });
function eligible(path) {
  return !/^\/(?:api|internal|cdn-cgi|_connecttag)(?:\/|$)/.test(path);
}
async function decorate(response, id, path, method) {
  if (
    !products[id] ||
    id === "company" ||
    !["GET", "HEAD"].includes(method) ||
    response.status < 200 ||
    response.status >= 500 ||
    response.status === 204 ||
    response.status === 304 ||
    !eligible(path) ||
    response.headers.has("cf-mitigated") ||
    !/^text\/html\b/i.test(response.headers.get("content-type") || "")
  )
    return response;
  const sri = await integrity();
  const headers = new Headers(response.headers);
  for (const name of [
    "etag",
    "last-modified",
    "content-length",
    "content-md5",
    "digest",
  ])
    headers.delete(name);
  for (const name of [
    "content-security-policy",
    "content-security-policy-report-only",
  ])
    if (headers.has(name)) headers.set(name, policy(headers.get(name), sri));
  headers.set("x-connecttag-ui", release);
  const res = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  if (method === "HEAD" || !res.body) return res;
  const head =
    '<link rel="stylesheet" href="' +
    assets +
    'theme.css"><script type="module" src="' +
    assets +
    'interactions.js" integrity="' +
    sri +
    '"></script>';
  const remove = { element: (e) => e.remove() };
  const rw = new HTMLRewriter()
    .on("html", { element: (e) => e.setAttribute("data-ct", id) })
    .on("head", { element: (e) => write(e, head) })
    .on('meta[name="theme-color"]', {
      element: (e) => e.setAttribute("content", "#12393d"),
    });
  rw.on("body > footer", {
    element: (e) => write(e, footer(id, path), "replace"),
  });
  if (id === "net") {
    // Keep the directory's current navigation, including categories added by its own releases.
    const slot = "<!--ct-native-nav-->";
    const [before, after] = bar(id, path, slot).split(slot);
    rw.on("body > header", {
      element(e) {
        write(e, before, "prepend");
        write(e, after);
      },
    })
      .on("header .bar", { element: (e) => e.removeAndKeepContent() })
      .on("header .brand", { element: (e) => e.remove() })
      .on("header nav", {
        element(e) {
          e.setAttribute("class", "ct-site-links");
          e.setAttribute("aria-labelledby", "ct-menu-title");
        },
      });
  } else {
    rw.on("body > header", {
      element: (e) => e.setInnerContent(bar(id, path), { html: true }),
    });
  }
  if (id === "soor") {
    rw.on(".hero-actions", { element: (e) => write(e, lookupLink) })
      .on('.hero-actions a[href="#features"]', remove)
      .on(".hero-showcase-wrapper .floating-badge", remove)
      .on(".hero-content .hero-trust-row", remove)
      .on('link[href^="https://fonts.googleapis.com/"]', remove);
  } else if (id === "net") {
    rw.on('.hero .diagram[aria-hidden="true"]', remove);
    rw.on("article.panel .titleline .tag bdi", {
      element: (e) => write(e, copy, "after"),
    });
  } else if (id === "lookup") {
    rw.on(".hero .hero-icon", remove);
    rw.on("#result", {
      element: (e) =>
        write(
          e,
          '<template id="ct-copy-template">' + copy + "</template>",
          "after",
        ),
    });
  } else {
    rw.on(".box > div > bdi", { element: (e) => write(e, copy, "after") });
    if (path === "/") rw.on('.hero .art[aria-hidden="true"]', remove);
  }
  return rw.transform(res);
}
export default class ConnectTagUI extends WorkerEntrypoint {
  // Only site-owned service bindings expose this method. Browser requests use the exact host checks below.
  render(response, id, path, method) {
    return decorate(response, id, path, method);
  }
  async fetch(request) {
    const url = new URL(request.url);
    const id =
      url.hostname === products.net.host
        ? "net"
        : url.hostname === products.soor.host
          ? "soor"
          : null;
    const privateHost = url.hostname === "ct-ui.internal";
    if (!id && !privateHost) return new Response(null, { status: 404 });
    if (url.pathname.startsWith(assets)) return asset(request, url.pathname);
    if (
      (url.pathname.startsWith("/_connecttag/ui/1.0.0/") ||
        url.pathname.startsWith("/_connecttag/ui/1.0.1/")) &&
      ["GET", "HEAD"].includes(request.method)
    ) {
      return this.env.PREVIOUS_UI.fetch(
        "https://ct-ui.internal" + url.pathname,
        { method: request.method },
      );
    }
    if (privateHost) return new Response(null, { status: 404 });
    if (request.method === "GET" || request.method === "HEAD")
      this.ctx.passThroughOnException();
    return decorate(
      await fetch(request, { redirect: "manual" }),
      id,
      url.pathname,
      request.method,
    );
  }
}
