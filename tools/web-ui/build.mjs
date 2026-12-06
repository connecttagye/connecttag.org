import { build } from "esbuild";
await build({
  entryPoints: ["src/main.mjs"],
  outfile: "dist/worker.mjs",
  format: "esm",
  bundle: true,
  target: "es2022",
  external: ["cloudflare:workers"],
  loader: { ".css": "text", ".woff2": "binary" },
  plugins: [
    {
      name: "browser-source",
      setup(b) {
        b.onLoad({ filter: /interactions\.js$/ }, async (a) => ({
          contents: await (
            await import("node:fs/promises")
          ).readFile(a.path, "utf8"),
          loader: "text",
        }));
      },
    },
  ],
});
