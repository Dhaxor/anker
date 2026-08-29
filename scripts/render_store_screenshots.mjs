import { Resvg } from '../../formline/node_modules/@resvg/resvg-js/index.js';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'store');
const output = path.join(source, 'submission-4.3-rebuild');
await mkdir(output, { recursive: true });
for (const name of ['01-journey', '02-route', '03-understand']) {
  let svg = await readFile(path.join(source, `${name}.svg`), 'utf8');
  const imageName = svg.match(/href="([^"]+\.jpg)"/)?.[1];
  if (imageName) {
    const image = await readFile(path.join(source, imageName));
    svg = svg.replace(`href="${imageName}"`, `href="data:image/jpeg;base64,${image.toString('base64')}"`);
  }
  await writeFile(path.join(output, `${name}.png`), new Resvg(svg, { font: { loadSystemFonts: true } }).render().asPng());
}
console.log('Rendered 3 Anker App Store screenshots at 1290x2796.');
