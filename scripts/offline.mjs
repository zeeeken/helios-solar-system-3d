import { build } from 'vite';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { strict as assert } from 'node:assert';

// Use Vite's normal TS, CSS, and HTML transformations but keep all JS in
// one inline module. Local file URLs cannot fetch sibling ES modules.
const { output } = await build({
  configFile: false,
  base: './',
  build: {
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const entry = output.find(f => f.type === 'chunk' && f.isEntry);
const markup = output.find(f => f.fileName === 'index.html');
const style = output.find(f => f.fileName.endsWith('.css'));
assert(entry && markup && style && !entry.imports.length && !entry.dynamicImports.length);

const files = ['milkyway_2020_4k.jpg'];
for (const name of (await readdir('public/assets/planets')).sort()) {
  if (name.endsWith('.jpg')) files.push('planets/' + name);
}
const images = {};
for (const file of files) {
  images[file] = 'data:image/jpeg;base64,' + await readFile('public/assets/' + file, 'base64');
}

// The menu thumbnails and WebGL maps share one copy of each JPEG.
const variables = {};
const css = style.source.replace(/url\(["']?(?:\.\.\/|\.\/|\/)?assets\/([^()"']+\.jpg)["']?\)/g,
  (_, path) => {
    assert(images[path], 'Unknown asset ' + path);
    const variable = '--asset-' + files.indexOf(path);
    variables[variable] = path;
    return 'var(' + variable + ')';
  });
assert(!css.includes('assets/'), 'Found an external stylesheet asset');
const setup = `
  window.__HELIOS_ASSETS__ = ${JSON.stringify(images)};
  for (const [key,path] of Object.entries(${JSON.stringify(variables)})) {
    document.documentElement.style.setProperty(key, 'url("' + window.__HELIOS_ASSETS__[path] + '")');
  }
`;
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const credits = await readFile('public/assets/planets/CREDITS.md', 'utf8');
const notices = (license + '\n' + credits).replace(/--/g, '–');
const html = markup.source
  .replace(/<script type="module"[^>]*src="[^"]+"><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => `<!-- ${notices} -->\n<script type="module">\n${setup}\n${entry.code.replace(/<\/script/gi, '<\\/script')}\n</script>\n</body>`);
assert(!/<(?:script|link)[^>]*(?:href|src)="\.\/assets/.test(html));
await mkdir('dist', { recursive: true });
await writeFile('dist/HELIOS.html', html);
console.log(`dist/HELIOS.html   ${(Buffer.byteLength(html) / 1048576).toFixed(2)} MiB   ${files.length} embedded maps`);
