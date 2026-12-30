import { build } from "esbuild";
import { cp, writeFile } from "node:fs/promises";
await cp("public", "dist", { recursive: true });
await build({
  entryPoints: ["src/app.tsx", "src/libtv.ts"],
  bundle: true,
  target: "chrome120",
  outdir: "dist",
  minify: true,
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});
for (const page of ["popup", "index"]) {
  await writeFile(
    "dist/" + page + ".html",
    `<!doctype html><html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Cost · AI 创作成本助手</title><link rel="icon" href="logo.png">
<link rel="stylesheet" href="app.css"><script defer src="app.js"></script>
</head><body class="${page}"><div id="root"></div></body></html>`,
  );
}
