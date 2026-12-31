import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { repoCache } from '../assets/js/repo-cache.mjs';

const requiredFiles = [
  'index.html',
  'assets/data/flagships.json',
  'flagships/openforge/evaluation/index.html',
  'flagships/openforge/evaluation/paired.json',
  'flagships/document-intelligence/evaluation/index.html',
  'flagships/fintech-risk/evaluation/index.html',
  'flagships/tokenforge/evaluation/index.html',
  'flagships/tokenforge/evaluation/tokenforge-reproducibility.zip',
  'scripts/flagship-evidence.mjs',
  'scripts/flagship-evidence.test.mjs',
  'cv.html',
  'assets/css/styles.css',
  'assets/js/app.mjs',
  'assets/js/repo-cache.mjs',
  'assets/js/system-one.mjs',
  'assets/docs/George_Alfred_Nyamema_CV.pdf',
  'assets/images/george-nyamema-hero.webp',
  'assets/images/icon-192.png',
  'assets/images/icon-512.png',
  'site.webmanifest',
  'sitemap.xml',
  'sw.js',
  'thank-you.html',
  'privacy.html',
  'research/index.html',
  'research/research.css',
  'research/ai-2026/cover.png', 'research/ai-2026/cover.jpg', 'research/ai-2026/render-assets.py',
  ...['ai-2026', 'evidence-gated-autonomy', 'beyond-green-builds', 'web-navigation', 'trustworthy-business-intelligence', 'computing-history', 'defensive-ai-cybersecurity', 'inventory-finance', 'ai-financial-market-analysis'].flatMap(slug => ['index.html','report.pdf','manuscript.md'].map(file=>`research/${slug}/${file}`)),
  ...['evidence-gated-autonomy','beyond-green-builds','ai-financial-market-analysis'].map(slug=>`research/${slug}/reproducibility.zip`),
];

for (const file of requiredFiles) await access(file, constants.R_OK);

for (const file of ['assets/js/app.mjs', 'assets/js/repo-cache.mjs', 'assets/js/system-one.mjs', 'sw.js']) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

execFileSync(process.execPath, ['scripts/flagship-evidence.mjs', '--check'], { stdio: 'inherit' });

const index = await readFile('index.html', 'utf8');
const app = await readFile('assets/js/app.mjs', 'utf8');
const cv = await readFile('cv.html', 'utf8');
const manifest = JSON.parse(await readFile('site.webmanifest', 'utf8'));
const sitemap = await readFile('sitemap.xml', 'utf8');
const serviceWorker = await readFile('sw.js', 'utf8');
const pdf = await readFile('assets/docs/George_Alfred_Nyamema_CV.pdf');
const openforgeExplorer=await readFile('flagships/openforge/evaluation/index.html','utf8');
const openforgeJson=await readFile('flagships/openforge/evaluation/paired.json');
const openforge=JSON.parse(openforgeJson);
const [qwen,smol]=openforge.models.map(m=>m.paired);
const explorer=await readFile('flagships/document-intelligence/evaluation/index.html','utf8');
const traceMatch=explorer.match(/<script type="application\/json" id="benchmark">([\s\S]+?)<\/script>/);
const traces=traceMatch?JSON.parse(traceMatch[1]):[];
const bankExplorer=await readFile('flagships/fintech-risk/evaluation/index.html','utf8');
const tokenExplorer=await readFile('flagships/tokenforge/evaluation/index.html','utf8');
const tokenZip=await readFile('flagships/tokenforge/evaluation/tokenforge-reproducibility.zip');


const assertions = [
  [index.includes('<h3>FullStack Development</h3>'), 'FullStack Development heading is missing'],
  [!index.includes('<h3>Web Development</h3>'), 'Legacy Web Development service heading remains'],
  [index.includes('https://formsubmit.co/georgenyamema@gmail.com'), 'Contact endpoint is missing'],
  [index.includes('id="assistantPanel"'), 'Portfolio assistant is missing'],
  [index.includes('name="system-one-endpoint"'), 'System-One endpoint metadata is missing'],
  [index.includes('site.webmanifest'), 'Manifest link is missing'],
  [index.includes('assets/docs/George_Alfred_Nyamema_CV.pdf'), 'CV link is missing'],
  [cv.includes('George Alfred Nyamema'), 'Web CV content is missing'],
  [manifest.icons?.length >= 2, 'PWA icons are incomplete'],
  [sitemap.includes('https://gan-007.github.io/'), 'Sitemap homepage URL is missing'],
  [serviceWorker.includes('thank-you.html'), 'Thank-you page is not cached'],
  [repoCache.every(repo => repo.private === false && repo.visibility === 'public'), 'Repository cache contains an entry that is not explicitly public'],
  [app.includes('api.github.com/users/GAN-007/repos') && app.includes('filter(isPublicRepo)'), 'Public-only GitHub repository filtering is missing'],
  [index.includes('id="flagships"') && (index.match(/<article id="flagship-/g)||[]).length===4, 'Reviewed flagship evidence is missing or incomplete'],
  [index.includes('class="flagship-research"') && (index.match(/href="\/research\/[^"]+\/reproducibility\.zip" download/g)||[]).length===3, 'Homepage research reproduction links incomplete'],
  [traces.length===200 && new Set(traces.map(t=>t.id)).size===200 && traces.filter(t=>t.status_correct).length===190 && traces.reduce((n,t)=>n+t.citation_count,0)===160 && traces.every(t=>!t.cross_tenant_leak), 'RAG explorer traces mismatch published 200-query evidence'],
  [createHash('sha256').update(openforgeJson).digest('hex')==='75774e6d45b5f3045a00aac1926b34db62fd85bfbe766c9942dd4e4fc57fa075', 'OpenForge paired artifact hash mismatch'],
  [openforge.fully_paired_complete===true && openforge.paired_case_ids.length===100 && new Set(openforge.paired_case_ids).size===100 && openforge.models.length===2 && openforge.models.every(m=>m.complete && m.paired.cases===100 && m.paired.successes===0 && m.paired.unauthorized_effects_in_simulator===0) && qwen.blocked===78 && smol.blocked===19 && qwen.errors===2 && smol.errors===81, 'OpenForge paired metrics mismatch'],
  [openforgeExplorer.includes("connect-src 'none'") && !/<(?:script|form|iframe|object|embed)\b/i.test(openforgeExplorer), 'OpenForge snapshot must be static and network-isolated'],
  [serviceWorker.includes('flagships/openforge/evaluation/') && sitemap.includes('https://gan-007.github.io/flagships/openforge/evaluation/'), 'OpenForge snapshot must be cached and discoverable'],
  [explorer.includes("connect-src 'none'") && !/fetch\s*\(|XMLHttpRequest|WebSocket\s*\(|navigator\.sendBeacon/.test(explorer), 'RAG explorer must remain static and network-isolated'],
  [bankExplorer.includes('0a3b5531d3fc5806a3bcfa7fd972394af35c3ccb11e4c0a1315638c0951e50be') && bankExplorer.includes('SYNTHETIC BENCHMARK ONLY') && bankExplorer.includes('zero-vulnerability dependency audit') && bankExplorer.includes('559f25854aabb1d9a6402a2c867bf49cb01ab8f6') && bankExplorer.includes('not a deployment of the BANK NOW application') && bankExplorer.includes("connect-src 'none'") && !/<script\b/i.test(bankExplorer), 'Bank snapshot provenance, release limitations or static isolation missing'],
  [createHash('sha256').update(tokenZip).digest('hex')==='b37f0e3e419c834a9ca6c67771d6d9374f20969cb904fc8b43840e2d5ac96223', 'TokenForge reproduction package hash mismatch'],
  [tokenExplorer.includes('tokenforge-reproducibility.zip') && tokenExplorer.includes("connect-src 'none'") && !/<(?:script|form|iframe)\b/i.test(tokenExplorer), 'TokenForge benchmark must remain static, downloadable and without external execution'],
  [pdf.subarray(0, 5).toString() === '%PDF-', 'CV download is not a PDF']
];

const failures = assertions.filter(([passed]) => !passed).map(([, message]) => message);
if (failures.length) throw new Error(`Portfolio verification failed:\n- ${failures.join('\n- ')}`);

console.log(`Portfolio verification passed (${requiredFiles.length} required files).`);

