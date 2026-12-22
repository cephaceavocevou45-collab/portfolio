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
  'documents/cv.html',
  'documents/cv-en.html',
  'documents/CV_Avocevou_Mahoudjro_Cephace.pdf',
  'documents/CV_Avocevou_Mahoudjro_Cephace_EN.pdf',
  'documents/catalogue.html',
  'documents/catalogue-en.html',
  'documents/Catalogue_Projets_Avocevou_Cephace.pdf',
  'documents/Catalogue_Projets_Avocevou_Cephace_EN.pdf',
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
if (catalog.length !== 16) {
  throw new Error(`Expected 16 portfolio projects; found ${catalog.length}.`);
}
if (catalog.some((project) => /pubwek/i.test(project.id + project.title))) {
  throw new Error('A project marked confidential by its client is present in the portfolio catalogue.');
}
const personalProject = catalog.find((project) => project.id === 'macdios');
if (personalProject?.type !== 'personal') {
  throw new Error('MACDIOS must remain marked as the personal project.');
}
if (catalog.some((project) => !['macdios', 'dev-trade', 'macevo-assist', 'le-caviar', 'negro-palace', 'the-summit', 'cabane-du-pecheur', 'bidossessi'].includes(project.id) && project.type !== 'client')) {
  throw new Error('Only client work, the documented personal products and the separated mockups should appear in the portfolio.');
}
const mockupIds = ['le-caviar', 'negro-palace', 'the-summit', 'cabane-du-pecheur', 'bidossessi'];
for (const id of mockupIds) {
  const project = catalog.find((item) => item.id === id);
  if (!project || project.type !== 'mockup' || project.image !== null || !project.demo) {
    throw new Error(`Mockup ${id} must be in the separate demo group and have no project screenshot.`);
  }
}
if (catalog.filter((project) => project.type === 'mockup').length !== mockupIds.length) {
  throw new Error('The mockup group should contain exactly five separate demonstration projects.');
}
const restaurantIds = ['beninfeast', 'the-eat-food'];
for (const id of restaurantIds) {
  const project = catalog.find((item) => item.id === id);
  if (!project || !['React', 'Django'].every((technology) => project.stack.includes(technology))) {
    throw new Error(`Restaurant project ${id} must list React and Django.`);
  }
}
for (const id of ['agencis', 'molah', 'beninfeast']) {
  const project = catalog.find((item) => item.id === id);
  if (project?.access !== 'client-hosted' || project.url) {
    throw new Error(`${id} must disclose that the client owns hosting and no public link is provided.`);
  }
}
for (const project of catalog) {
  if (project.url && new URL(project.url).protocol !== 'https:') {
    throw new Error(`${project.title} has an invalid or insecure public URL.`);
  }
  if (project.demo) {
    await access(path.resolve(root, project.demo));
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
if (missingLiveLinks.some((title) => !['Agencis', 'Molah', 'BéninFeast'].includes(title))) {
  throw new Error(`Unexpected project without public URL or demo: ${missingLiveLinks.join(', ')}.`);
}
console.log(`Client-hosted projects without public links are disclosed: ${missingLiveLinks.join(', ')}.`);
const cv = await readFile(path.join(root, 'documents/cv.html'), 'utf8');
if (!cv.includes('28 novembre 2026') || !cv.includes('QHSSE au quotidien') || /PUBWEK/i.test(cv)) {
  throw new Error('The CV must include the QHSSE certificate date and exclude the project withheld by its client.');
}
const pdf = await readFile(path.join(root, 'documents/CV_Avocevou_Mahoudjro_Cephace.pdf'));
if (pdf.subarray(0, 5).toString() !== '%PDF-' || (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length !== 2) {
  throw new Error('The downloadable CV must be a valid, two-page PDF.');
}
const englishCv = await readFile(path.join(root, 'documents/cv-en.html'), 'utf8');
if (!englishCv.includes('Certificate awarded') || !englishCv.includes('28 November 2026') || !englishCv.includes('Since 2022') || !englishCv.includes('Since 2023') || !englishCv.includes('Vue.js') || !englishCv.includes('DEV TRADE') || !englishCv.includes('MACDIOS') || !englishCv.includes('MACEVO Assist') || !englishCv.includes('QHSSE')) {
  throw new Error('The English CV must match the French CV experience, projects, technologies and certificate.');
}
const englishCvPdf = await readFile(path.join(root, 'documents/CV_Avocevou_Mahoudjro_Cephace_EN.pdf'));
if (englishCvPdf.subarray(0, 5).toString() !== '%PDF-' || (englishCvPdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length !== 2) {
  throw new Error('The downloadable English CV must be a valid, two-page PDF.');
}
const cataloguePdf = await readFile(path.join(root, 'documents/Catalogue_Projets_Avocevou_Cephace.pdf'));
if (cataloguePdf.subarray(0, 5).toString() !== '%PDF-' || (cataloguePdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length !== 6) {
  throw new Error('The downloadable project catalogue must be a valid, six-page PDF.');
}
const englishCataloguePdf = await readFile(path.join(root, 'documents/Catalogue_Projets_Avocevou_Cephace_EN.pdf'));
if (englishCataloguePdf.subarray(0, 5).toString() !== '%PDF-' || (englishCataloguePdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length !== 6) {
  throw new Error('The downloadable English project catalogue must be a valid, six-page PDF.');
}
const assetsIgnore = await readFile(path.join(root, '.assetsignore'), 'utf8');
for (const ignoredPath of ['.github/', 'scripts/', '.verify/', 'tmp/', 'documents/cv.html', 'documents/cv-en.html', 'documents/catalogue.html', 'documents/catalogue-en.html']) {
  if (!assetsIgnore.includes(ignoredPath)) {
    throw new Error(`Static asset publishing should exclude ${ignoredPath}.`);
  }
}
if (!html.includes('data-i18n="sendWhatsApp">Préparer un message WhatsApp')) {
  throw new Error('The contact button label must match the WhatsApp action.');
}
if (/PUBWEK/i.test(html) || /PUBWEK/i.test(await readFile(path.join(root, 'app.js'), 'utf8'))) {
  throw new Error('The portfolio must not reference PUBWEK.');
}
