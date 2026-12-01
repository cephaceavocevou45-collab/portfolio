import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requiredFiles = [
  'index.html',
  'styles.css',
  'app.js',
  'projects.js',
  'favicon.svg',
  'robots.txt',
  'sitemap.xml',
  'wrangler.jsonc',
];

for (const file of requiredFiles) {
  await access(path.join(root, file));
}

JSON.parse(await readFile(path.join(root, 'wrangler.jsonc'), 'utf8'));

const html = await readFile(path.join(root, 'index.html'), 'utf8');
const localReferences = [...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)]
  .map((match) => match[1])
  .filter((reference) => !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(reference));

for (const reference of localReferences) {
  const pathname = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
  await access(path.join(root, pathname));
}

const projects = await readFile(path.join(root, 'projects.js'), 'utf8');
const projectImages = [...projects.matchAll(/image\s*:\s*["'](images\/[^"']+)["']/g)]
  .map((match) => match[1]);

if (projectImages.length === 0) {
  throw new Error('No project images were found in projects.js.');
}

for (const image of projectImages) {
  await access(path.join(root, image));
}

console.log(`Validated ${requiredFiles.length} required files, ${localReferences.length} local HTML references and ${projectImages.length} project images.`);
