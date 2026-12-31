/**
 * Render a static, accessible evidence grid from reviewed public project facts.
 * Nothing in this module calls GitHub, deployment APIs or an external service.
 * Publication review must independently confirm every metric and URL.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const START = '<!-- flagship-evidence:start -->';
export const END = '<!-- flagship-evidence:end -->';
const STATUS = Object.freeze({
  'source-audited': 'Source audited',
  'local-tested': 'Local tests verified',
  'ci-tested': 'CI verified',
  'deployed': 'Deployment verified',
});
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const requireText = (v, name, max=400) => {
  if (typeof v !== 'string' || !v.trim() || v.length > max || /\b(?:TBD|TODO|placeholder)\b/i.test(v)) throw new Error('Invalid '+name);
  return v.trim();
};
export function safeHref(value) {
  const url = requireText(value, 'link', 1000);
  if (/[\s\u0000-\u001f]/u.test(url)) throw new Error('Whitespace or controls in evidence link');
  if (/^\/[^/]/.test(url) && !url.includes('..') && !url.includes('\\')) return url;
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error('Invalid evidence link'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('Evidence links must be public HTTPS or root-relative URLs');
  if (/\b(?:access_token|token|api_key|password|secret)\b/i.test(parsed.search)) throw new Error('Evidence link may contain credentials');
  return parsed.href;
}

export function validateFlagships(data) {
  if (!Array.isArray(data) || data.length !== 4) throw new Error('Exactly four reviewed flagship records are required');
  const slugs = new Set();
  return data.map((project, index) => {
    if (!project || typeof project !== 'object' || Array.isArray(project)) throw new Error('Invalid project record '+index);
    const slug = requireText(project.slug, 'slug', 70);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slugs.has(slug)) throw new Error('Invalid or duplicate project slug');
    slugs.add(slug);
    if (!Object.hasOwn(STATUS,project.status)) throw new Error('Unsupported verification status');
    const publication = project.publication ?? 'public';
    if (!['public','local-only'].includes(publication) || (publication==='local-only' && project.status!=='local-tested')) throw new Error('Invalid source publication status');
    const links = project.links;
    if (!Array.isArray(links) || (publication==='public' && (links.length<2 || links.length>6)) || (publication==='local-only' && links.length!==0)) throw new Error('Public evidence needs distinct reviewed links; local-only evidence must not claim a public source');
    const urls = new Set();
    const reviewedLinks = links.map(item => {
      const label = requireText(item.label, 'link label', 90);
      const href = safeHref(item.href);
      if (urls.has(href)) throw new Error('Duplicate evidence link in '+slug);
      urls.add(href);
      return {label, href};
    });
    if (!Array.isArray(project.metrics) || project.metrics.length < 1 || project.metrics.length > 4) throw new Error('Each flagship needs scoped evidence, not a bare status claim');
    const metrics = project.metrics.map(item => ({
      label: requireText(item.label, 'evidence label', 95),
      value: requireText(item.value, 'verified evidence', 220),
    }));
    return {
      slug, title:requireText(project.title, 'title', 100),
      domain:requireText(project.domain, 'domain', 100),
      summary:requireText(project.summary, 'summary', 380),
      architecture:requireText(project.architecture, 'architecture', 460),
      status:project.status, publication,
      scope:requireText(project.scope, 'evidence scope', 500),
      metrics, links:reviewedLinks,
    };
  });
}

export function renderFlagships(data) {
  const projects = validateFlagships(data);
  return `${START}
<section id="flagships" class="flagship-evidence" aria-labelledby="flagshipsTitle">
  <header class="flagship-intro">
    <p class="kicker">FLAGSHIP ENGINEERING</p>
    <h3 id="flagshipsTitle">Four systems, inspectable <span>evidence.</span></h3>
    <p>Architecture, public source or case-study materials, and reproducible verification where available. Each card states what has actually been tested; local, CI, and production verification are distinct.</p>
  </header>
  <div class="flagship-grid">
    ${projects.map(p=>`<article id="flagship-${esc(p.slug)}" class="flagship-card" aria-labelledby="flagship-title-${esc(p.slug)}">
      <div class="flagship-meta"><span class="tag">${esc(p.domain)}</span><span class="flagship-status">${esc(STATUS[p.status])}</span></div>
      <h4 id="flagship-title-${esc(p.slug)}">${esc(p.title)}</h4>
      <p>${esc(p.summary)}</p>
      <p class="flagship-architecture"><b>Architecture</b> ${esc(p.architecture)}</p>
      <dl class="flagship-metrics">${p.metrics.map(e=>`<div><dt>${esc(e.label)}</dt><dd>${esc(e.value)}</dd></div>`).join('')}</dl>
      <p class="flagship-scope"><b>Evidence scope:</b> ${esc(p.scope)}</p>
      ${p.publication==='local-only'?'<p class="flagship-scope"><b>Source publication:</b> Public repository not yet available. These local results cannot yet be independently reproduced from public source.</p>':`<ul class="flagship-links" aria-label="${esc(p.title)} public sources">${p.links.map(l=>`<li><a class="text-link" href="${esc(l.href)}"${l.href.startsWith('https:')?' target="_blank" rel="noopener noreferrer"':''}>${esc(l.label)} <span aria-hidden="true">↗</span></a></li>`).join('')}</ul>`}
    </article>`).join('\n    ')}
  </div>
</section>
${END}`;
}

async function main() {
  const data = JSON.parse(await readFile('assets/data/flagships.json','utf8'));
  const index = await readFile('index.html','utf8');
  const generated = renderFlagships(data);
  const left = index.indexOf(START);
  const right = index.indexOf(END);
  if ((left < 0) !== (right < 0) || (left >= 0 && (right < left || index.indexOf(START,left+START.length)>=0 || index.indexOf(END,right+END.length)>=0))) throw new Error('Flagship markers missing, duplicated or out of order');
  if (process.argv.includes('--check')) {
    if (left < 0 || index.slice(left,right+END.length) !== generated) throw new Error('Flagship HTML does not match reviewed evidence data; run node scripts/flagship-evidence.mjs');
  } else {
    const marker = '<div id="featured" class="projects reveal">';
    if (left < 0) {
      if (!index.includes(marker)) throw new Error('Existing projects anchor missing');
      await writeFile('index.html',index.replace(marker,generated+'\n'+marker));
    } else await writeFile('index.html',index.slice(0,left)+generated+index.slice(right+END.length));
  }
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
