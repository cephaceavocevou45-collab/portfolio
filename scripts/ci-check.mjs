import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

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
const catalogWindow = {};
runInNewContext(projects, { window: catalogWindow });
const catalog = catalogWindow.PORTFOLIO_PROJECTS;
if (catalog.length !== 14) {
  throw new Error(`Expected 14 portfolio projects; found ${catalog.length}.`);
}
if (catalog.some((project) => /pubwek/i.test(project.id + project.title))) {
  throw new Error('A project marked confidential by its client is present in the portfolio catalogue.');
}
const personalProject = catalog.find((project) => project.id === 'macdios');
if (personalProject?.type !== 'personal') {
  throw new Error('MACDIOS must remain marked as the personal project.');
}
if (catalog.some((project) => project.id !== 'macdios' && project.type !== 'client')) {
  throw new Error('Projects other than MACDIOS must be marked as client work.');
}
const restaurantIds = ['beninfeast', 'the-eat-food', 'le-caviar', 'negro-palace', 'the-summit', 'cabane-du-pecheur', 'bidossessi'];
for (const id of restaurantIds) {
  const project = catalog.find((item) => item.id === id);
  if (!project || !['React', 'Django'].every((technology) => project.stack.includes(technology))) {
    throw new Error(`Restaurant project ${id} must list React and Django.`);
  }
}
const projectImages = [...projects.matchAll(/image\s*:\s*["'](images\/[^"']+)["']/g)]
  .map((match) => match[1]);

if (projectImages.length === 0) {
  throw new Error('No project images were found in projects.js.');
}

for (const image of projectImages) {
  await access(path.join(root, image));
}

const missingLiveLinks = catalog.filter((project) => !project.url && !project.demo).map((project) => project.title);
console.log(`Validated ${requiredFiles.length} required files, ${localReferences.length} local HTML references, ${projectImages.length} project images and ${catalog.length} projects.`);
console.log(`Projects needing a client-facing URL: ${missingLiveLinks.join(', ')}.`);
