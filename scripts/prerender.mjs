// Writes the finished page into the built index.html, so it can be read before
// the scripts load, by search engines, and with scripts turned off.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const dir = resolve(process.argv[2] ?? "dist");
const mode = process.argv[3] ?? "production";
const temporary = `${dir}-prerender`;

await build({
  mode,
  logLevel: "warn",
  build: { ssr: "src/prerender.jsx", outDir: temporary, emptyOutDir: true, copyPublicDir: false },
});
const { render } = await import(pathToFileURL(`${temporary}/prerender.js`));

const page = readFileSync(`${dir}/index.html`, "utf8");
const empty = '<div id="root"></div>';
if (!page.includes(empty)) throw new Error("index.html has no empty root to fill");
// React lists the pictures the first screen needs. Those links belong in <head>.
const [, pictures, body] = render().match(/^((?:<link [^>]*>)*)(.*)$/s);
writeFileSync(
  `${dir}/index.html`,
  page.replace("</head>", () => `${pictures}</head>`).replace(empty, () => `<div id="root">${body}</div>`),
);
rmSync(temporary, { recursive: true });
