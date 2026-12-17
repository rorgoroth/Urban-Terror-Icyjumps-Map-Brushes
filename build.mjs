// Bundles web/main.js + src/ into single self-contained HTML files (no external JS).
//   npm run build   ->  docs/index.html          (GitHub Pages / offline; has a Download button)
//                       dist/embedded.html       (fragment for sandboxed viewers; no Download button)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const page = readFileSync('web/page.html', 'utf8');

async function bundle(allowDownload) {
  const r = await build({
    entryPoints: ['web/main.js'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    write: false,
    define: { __ALLOW_DOWNLOAD__: String(allowDownload) },
  });
  // Keep "</script" out of the inline script.
  return r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
}

const withBundle = (js) => page.replace('/*__BUNDLE__*/', () => js);

mkdirSync('docs', { recursive: true });
mkdirSync('dist', { recursive: true });

const standalone = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>:root{color-scheme:light}body{margin:0}[hidden]{display:none!important}img{max-width:100%}</style>
</head>
<body>
${withBundle(await bundle(true))}
</body>
</html>
`;
writeFileSync('docs/index.html', standalone);
writeFileSync('dist/embedded.html', withBundle(await bundle(false)));
console.log(`docs/index.html ${(standalone.length / 1024).toFixed(0)} KB`);
