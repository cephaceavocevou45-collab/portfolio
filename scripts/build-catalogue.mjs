import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const language = process.argv.includes('--en') ? 'en' : 'fr';
const source = await readFile(path.join(root, 'projects.js'), 'utf8');
const context = { window: {} };
runInNewContext(source, context);
const allProjects = context.window.PORTFOLIO_PROJECTS;
const clientWork = allProjects.filter((project) => project.type !== 'mockup');
const mockups = allProjects.filter((project) => project.type === 'mockup');

if (!Array.isArray(allProjects) || clientWork.length === 0 || mockups.length === 0) {
  throw new Error('The portfolio project catalogue could not be read.');
}

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));
const categoryLabels = {
  website: 'Site web',
  saas: 'SaaS',
  ecommerce: 'E-commerce',
  platform: 'Plateforme',
  management: 'Gestion',
  mockup: 'Maquette',
  webapp: 'Application web',
};
const copy = language === 'en' ? {
  category: { website: 'Website', saas: 'SaaS', ecommerce: 'E-commerce', platform: 'Platform', management: 'Management', mockup: 'Mockup', webapp: 'Web application' },
  clientHosted: 'Hosted by the client · public link not provided',
  openProject: 'View project', presented: 'Presented in the portfolio', personal: 'Personal product', client: 'Client project', project: 'Project',
  portfolio: 'PORTFOLIO · SELECTED WORK', workHeading: 'Client projects & personal product', workIntro: 'Selected work based on the information available. Public links and hosting are listed for each project.',
  mockupType: 'Independent prototype', mockupHeading: 'EXPLORATIONS · SEPARATE FROM CLIENT WORK', mockupTitle: 'Mockups & demonstrations',
  mockupIntro: 'Independent prototypes — not delivered to clients — are grouped separately from client projects and shown without interface screenshots.',
  mockupNote: 'Commercial details shown in some mockups, such as prices or a venue’s contact information, are demonstration content and should be confirmed with the relevant client.', city: 'Cotonou, Benin',
  coverEyebrow: 'PROJECT CATALOGUE', coverTitle: 'Digital solutions<br><span>built for real needs.</span>',
  coverLead: 'A selection of client projects and personal products, including MACDIOS and MACEVO Assist. Independent mockups — not delivered to clients — are shown separately without screenshots.',
  clientCount: 'Client projects & personal product', mockupCount: 'Independent mockups', totalCount: 'Documented projects in total',
  coverNote: 'Project details and technologies reflect information documented in the portfolio. No unverified metrics are added. Projects hosted by their clients are identified without public links.',
  perPage: 'PORTFOLIO · SELECTED WORK', locale: 'en', filename: 'catalogue-en.html', done: 'Generated English catalogue', separate: 'SEPARATE SECTION',
} : {
  category: categoryLabels,
  clientHosted: 'Hébergé par le client · lien public non communiqué', openProject: 'Ouvrir le projet', presented: 'Projet présenté dans le portfolio', personal: 'Produit personnel', client: 'Projet client', project: 'Projet',
  portfolio: 'PORTFOLIO · SÉLECTION', workHeading: 'Projets clients & produit personnel', workIntro: 'Réalisations présentées à partir des informations disponibles. Les liens publics et l’hébergement sont indiqués pour chaque projet.',
  mockupType: 'Prototype indépendant', mockupHeading: 'EXPLORATIONS · HORS PROJETS CLIENTS', mockupTitle: 'Maquettes & démonstrations',
  mockupIntro: 'Prototypes indépendants, non livrés à des clients, ils sont regroupés à part et présentés sans captures d’interfaces pour les distinguer des réalisations client.',
  mockupNote: 'Les éléments commerciaux visibles dans certaines maquettes, comme les prix ou les coordonnées d’un établissement, sont des contenus de démonstration et doivent être confirmés par le client concerné.', city: 'Cotonou, Bénin',
  coverEyebrow: 'CATALOGUE DE PROJETS', coverTitle: 'Des solutions numériques<br><span>pensées pour le terrain.</span>',
  coverLead: 'Une sélection de projets conçus pour des clients et de produits personnels, dont MACDIOS et MACEVO Assist. Les maquettes indépendantes — non livrées à des clients — sont présentées à part, sans captures.',
  clientCount: 'Projets clients & produit personnel', mockupCount: 'Maquettes indépendantes', totalCount: 'Projets documentés au total',
  coverNote: 'Les fiches reprennent les informations et technologies documentées dans le portfolio. Aucun résultat chiffré non vérifié n’est ajouté. Les projets hébergés par leurs clients sont signalés sans lien public.',
  perPage: 'PORTFOLIO · SÉLECTION', locale: 'fr', filename: 'catalogue.html', done: 'Generated French catalogue', separate: 'À PART',
};

const projectCard = (project, index) => {
  const projectCopy = project[language] || project.fr || {};
  const status = project.access === 'client-hosted'
    ? `<span class="card-status">${copy.clientHosted}</span>`
    : project.url
      ? `<a class="card-link" href="${escapeHtml(project.url)}">${copy.openProject} <span>↗</span></a>`
      : `<span class="card-status">${copy.presented}</span>`;
  const image = project.image
    ? `<div class="card-image"><img src="../${escapeHtml(project.image)}" alt="${escapeHtml(project.imageAlt || project.title)}"></div>`
    : '';
  const kind = project.type === 'personal' ? copy.personal : copy.client;
  return `<article class="work-card${index === 2 ? ' wide' : ''}">
    ${image}
    <div class="card-content">
      <div class="card-meta"><span>${escapeHtml(kind)}</span><span>${escapeHtml(copy.category[project.category] || copy.project)}</span></div>
      <h2>${escapeHtml(project.title)}</h2>
      <p>${escapeHtml(projectCopy.short || projectCopy.overview || '')}</p>
      <div class="stack">${(project.stack || []).map((technology) => `<span>${escapeHtml(technology)}</span>`).join('')}</div>
      <div class="card-footer">${status}</div>
    </div>
  </article>`;
};

const workPages = [];
for (let start = 0; start < clientWork.length; start += 3) {
  const pageProjects = clientWork.slice(start, start + 3);
  const pageNumber = Math.floor(start / 3) + 1;
  workPages.push(`<section class="catalog-page work-page">
    <div class="page-heading"><span class="eyebrow">${copy.portfolio}</span><span class="page-count">${String(pageNumber).padStart(2, '0')} / ${String(Math.ceil(clientWork.length / 3)).padStart(2, '0')}</span></div>
    <h1>${copy.workHeading}</h1>
    <p class="page-intro">${copy.workIntro}</p>
    <div class="work-grid">${pageProjects.map(projectCard).join('')}</div>
    <div class="page-footer"><span>AVOCEVOU MAHOUDJRO CEPHACE · MACEVO.DEV</span><a href="https://portfolio.cephacemacevo.workers.dev/">portfolio.cephacemacevo.workers.dev</a></div>
  </section>`);
}

const mockupRows = mockups.map((project, index) => `<article class="mockup-row">
  <span class="mockup-index">${String(index + 1).padStart(2, '0')}</span>
  <div><div class="card-meta"><span>${copy.mockupType}</span><span>HTML · CSS · JavaScript</span></div><h2>${escapeHtml(project.title)}</h2><p>${escapeHtml(project[language]?.short || project.fr?.short || '')}</p></div>
  <span class="mockup-mark" aria-hidden="true">M</span>
</article>`).join('');

const html = `<!doctype html>
<html lang="${copy.locale}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${language === 'en' ? 'Project catalogue — Avocevou Mahoudjro Cephace' : 'Catalogue de projets — Avocevou Mahoudjro Cephace'}</title>
  <style>
    @page{size:A4;margin:13mm 14mm}
    *{box-sizing:border-box}
    :root{color-scheme:light;--navy:#17233b;--blue:#1675ed;--muted:#52617c;--line:#dce5f1;--pale:#f3f7fc}
    html{font-family:Arial,Helvetica,sans-serif;color:var(--navy);font-size:9pt;line-height:1.42}
    body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    a{color:inherit;text-decoration:none}
    p,h1,h2{margin:0}
    .catalog-page{position:relative;min-height:270mm;page-break-after:always;break-after:page;padding-bottom:13mm}
    .catalog-page:last-child{page-break-after:auto;break-after:auto}
    .cover{display:flex;flex-direction:column;justify-content:space-between;padding:0;min-height:270mm}
    .cover-top{display:flex;justify-content:space-between;align-items:center;padding:0 0 7mm;border-bottom:1px solid var(--line)}
    .brand{display:flex;align-items:center;gap:9px;font-weight:700;font-size:10pt;letter-spacing:-.3px}
    .brand-mark{display:grid;place-items:center;width:33px;height:33px;border-radius:50%;background:var(--blue);color:#fff;font-size:15pt}
    .cover-label,.eyebrow,.page-count{font:700 7pt/1.2 Arial,sans-serif;letter-spacing:1px;color:var(--blue);text-transform:uppercase}
    .cover-main{padding:16mm 0 13mm}
    .cover-main .eyebrow{display:inline-block;padding:7px 10px;border:1px solid #c8dcf7;background:var(--pale)}
    .cover h1{max-width:165mm;margin:8mm 0 5mm;font-size:33pt;line-height:1.05;letter-spacing:-1.1px}
    .cover h1 span{color:var(--blue)}
    .cover-lead{max-width:145mm;color:var(--muted);font-size:12pt;line-height:1.55}
    .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin:13mm 0 11mm}
    .stat{padding:5mm;border:1px solid var(--line);background:var(--pale)}
    .stat strong{display:block;color:var(--blue);font-size:22pt;line-height:1}
    .stat span{display:block;margin-top:3mm;color:var(--muted);font-size:8pt}
    .cover-note{max-width:140mm;padding-left:4mm;border-left:2px solid var(--blue);color:var(--muted);font-size:9pt}
    .cover-bottom{border-top:1px solid var(--line);padding-top:5mm}
    .cover-contact{display:flex;flex-wrap:wrap;gap:3mm 8mm;color:var(--muted);font-size:8pt}
    .cover-contact a{color:var(--blue)}
    .cover-url{margin-top:4mm;color:var(--muted);font-size:7.5pt}
    .page-heading{display:flex;justify-content:space-between;align-items:center;padding-bottom:4mm;border-bottom:1px solid var(--line)}
    .work-page>h1,.mockup-page>h1{margin:6mm 0 2mm;font-size:20pt;letter-spacing:-.5px}
    .page-intro{margin-bottom:6mm;color:var(--muted);font-size:8.2pt}
    .work-grid{display:grid;grid-template-columns:1fr 1fr;gap:5mm;align-content:start}
    .work-card{display:flex;flex-direction:column;min-width:0;min-height:91mm;overflow:hidden;border:1px solid var(--line);background:#fff;break-inside:avoid}
    .card-image{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:16/9;overflow:hidden;border-bottom:1px solid var(--line);background:#f4f7fb}
    .card-image img{display:block;width:100%;height:100%;object-fit:contain;object-position:center}
    .card-content{display:flex;flex:1;flex-direction:column;padding:4mm}
    .card-meta{display:flex;justify-content:space-between;gap:3mm;color:var(--blue);font-size:6.4pt;font-weight:700;letter-spacing:.55px;text-transform:uppercase}
    .card-content h2,.mockup-row h2{margin:2mm 0;font-size:13pt;line-height:1.15;letter-spacing:-.2px}
    .card-content>p{color:var(--muted);font-size:8pt;line-height:1.4}
    .stack{display:flex;flex-wrap:wrap;gap:1.5mm;margin-top:3mm}
    .stack span{padding:1mm 2mm;background:var(--pale);color:var(--muted);font-size:6.6pt}
    .card-footer{margin-top:auto;padding-top:3mm}
    .card-link,.card-status{font-size:7pt;font-weight:700}
    .card-link{color:var(--blue)}
    .card-link span{font-size:10pt}
    .card-status{color:#465672}
    .work-card.wide{grid-column:1/-1;flex-direction:row;min-height:49mm}
    .work-card.wide .card-image{width:42%;height:auto;aspect-ratio:auto;border-right:1px solid var(--line);border-bottom:0}
    .work-card.wide .card-content{padding:5mm}
    .work-card.wide .card-content>p{max-width:112mm}
    .page-footer{position:absolute;right:0;bottom:0;left:0;display:flex;justify-content:space-between;padding-top:3mm;border-top:1px solid var(--line);color:var(--muted);font-size:6.6pt}
    .page-footer a{color:var(--blue)}
    .mockup-page .page-intro{max-width:160mm}
    .mockup-list{border-top:1px solid var(--line)}
    .mockup-row{display:grid;grid-template-columns:11mm 1fr 14mm;align-items:center;gap:4mm;min-height:36mm;padding:4mm 2mm;border-bottom:1px solid var(--line);break-inside:avoid}
    .mockup-index{color:var(--blue);font:700 9pt/1 Arial,sans-serif}
    .mockup-row h2{margin:1.5mm 0;font-size:12pt}
    .mockup-row p{max-width:145mm;color:var(--muted);font-size:8pt}
    .mockup-mark{display:grid;place-items:center;width:11mm;height:11mm;border:1px solid #c8dcf7;border-radius:50%;color:var(--blue);font-size:13pt;font-weight:700}
    .mockup-note{margin-top:7mm;padding:4mm;border-left:2px solid var(--blue);background:var(--pale);color:var(--muted);font-size:8pt}
    @media screen{body{max-width:900px;margin:28px auto;padding:0 25px;font-size:15px}.catalog-page{min-height:980px;margin-bottom:28px;padding:28px 12px;box-shadow:0 3px 22px #17233b1a}.cover{padding:28px 12px}.cover h1{font-size:44px}.cover-lead{font-size:17px}.stat strong{font-size:29px}.work-page>h1,.mockup-page>h1{font-size:27px}.work-card{min-height:355px}.card-content{padding:15px}.card-content h2{font-size:19px}.card-content>p{font-size:12px}.card-meta,.stack span,.card-link,.card-status{font-size:9px}.work-card.wide{min-height:180px}.mockup-row{min-height:110px}.mockup-row h2{font-size:18px}.mockup-row p{font-size:12px}}
  </style>
</head>
<body>
  <section class="catalog-page cover">
    <div class="cover-top"><div class="brand"><span class="brand-mark">M</span><span>MACEVO.Dev</span></div><span class="cover-label">PORTFOLIO · ${new Date().getFullYear()}</span></div>
    <div class="cover-main">
      <span class="eyebrow">${copy.coverEyebrow}</span>
      <h1>${copy.coverTitle}</h1>
      <p class="cover-lead">${copy.coverLead}</p>
      <div class="stats"><div class="stat"><strong>${clientWork.length}</strong><span>${copy.clientCount}</span></div><div class="stat"><strong>${mockups.length}</strong><span>${copy.mockupCount}</span></div><div class="stat"><strong>${allProjects.length}</strong><span>${copy.totalCount}</span></div></div>
      <p class="cover-note">${copy.coverNote}</p>
    </div>
    <div class="cover-bottom"><div class="cover-contact"><strong>AVOCEVOU MAHOUDJRO CEPHACE</strong><a href="tel:+2290157179683">+229 01 57 17 96 83</a><a href="mailto:macevopro@gmail.com">macevopro@gmail.com</a></div><p class="cover-url"><a href="https://portfolio.cephacemacevo.workers.dev/">portfolio.cephacemacevo.workers.dev</a> · ${copy.city}</p></div>
  </section>
  ${workPages.join('\n')}
  <section class="catalog-page mockup-page">
    <div class="page-heading"><span class="eyebrow">${copy.mockupHeading}</span><span class="page-count">${copy.separate}</span></div>
    <h1>${copy.mockupTitle}</h1>
    <p class="page-intro">${copy.mockupIntro}</p>
    <div class="mockup-list">${mockupRows}</div>
    <p class="mockup-note">${copy.mockupNote}</p>
    <div class="page-footer"><span>AVOCEVOU MAHOUDJRO CEPHACE · MACEVO.DEV</span><a href="https://portfolio.cephacemacevo.workers.dev/">portfolio.cephacemacevo.workers.dev</a></div>
  </section>
</body>
</html>`;

await writeFile(path.join(root, `documents/${copy.filename}`), html);
console.log(`${copy.done} source with ${clientWork.length} client and personal projects and ${mockups.length} separate mockups.`);
