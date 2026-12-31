import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';

const root = resolve(process.env.PORTFOLIO_TEST_ROOT || '.');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.pdf': 'application/pdf', '.zip': 'application/zip', '.md': 'text/markdown; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = resolve(file,'index.html');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Content-Length': data.length, 'Cache-Control': 'no-store' }).end(data);
  } catch { res.writeHead(404).end('Not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = process.env.PORTFOLIO_TEST_URL || `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined, headless: true, args: ['--no-sandbox','--disable-dev-shm-usage'] });
let assertions = 0;
const check = (value, msg) => { assert.ok(value, msg); assertions++; };
const publicRepo = i => ({ name:`repo-${i}`, description: i % 2 ? 'Python data' : 'React system', html_url:`https://github.com/GAN-007/repo-${i}`, language:i%2?'Python':'TypeScript', fork:i%3===0, private:false, visibility:'public' });
const fakeRepos = Array.from({length:25},(_,i)=>publicRepo(i));
fakeRepos.push({...publicRepo(999), private:true, visibility:'private'},{...publicRepo(998),html_url:'https://bad.example/repo-998'});
async function contextWith(opts={}, mode='success') {
  const context = await browser.newContext({ serviceWorkers:'block', ...opts });
  await context.route('https://gc.zgo.at/**',r=>r.fulfill({status:200,contentType:'text/javascript',body:''}));
  await context.route('https://api.github.com/**',async r=>{
    if(mode==='offline') return r.abort();
    if(mode==='delay') await new Promise(resolve=>setTimeout(resolve,1100));
    return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(fakeRepos)});
  });
  return context;
}
async function assertAnchor(page, link, id) {
  await link.click();
  await page.waitForFunction(id => location.hash === '#'+id,id);
  await page.waitForFunction(id=> {const r=document.getElementById(id).getBoundingClientRect();return r.top<innerHeight&&r.bottom>70;},id);
  check(await page.locator('#'+id).isVisible(), id+' target not visible');
}
try {
  for (const [width,height,deviceScaleFactor] of [[1440,900,1],[1024,768,1],[768,1024,2],[390,844,3],[320,640,2]]) {
    const context = await contextWith({viewport:{width,height},deviceScaleFactor,reducedMotion:'reduce'});
    const page=await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/index.html');
    await page.locator('#repoStatus').getByText(/live GitHub/).waitFor();
    const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,elements:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2).map(e=>[e.tagName,e.className?.toString().slice(0,60),Math.round(e.getBoundingClientRect().right)]).slice(0,15)})); check(overflow.scroll<=width+1,'horizontal overflow '+JSON.stringify(overflow));
    check(await page.locator('.portrait img').evaluate(img=>img.complete&&img.naturalWidth>0),'portrait not loaded '+width);
    await assertAnchor(page,page.getByRole('link',{name:/View My Work/}),'projects');
    check(await page.locator('#featured article').count()>=6,'featured projects absent');
    check(await page.locator('#flagships .flagship-card').count()===4,'flagship cards missing');
    check(await page.locator('#flagships .flagship-status').count()===4,'verification status missing');
    check(await page.locator('#flagships .flagship-card').evaluateAll(cards=>cards.every(card=>Boolean(document.getElementById(card.getAttribute('aria-labelledby')))&&card.querySelector('.flagship-scope')&&card.querySelector('dl'))),'flagship accessible labels and scoped evidence missing');
    check(await page.locator('#research .flagship-research article').count()===3,'research reproduction downloads absent');
    check(await page.locator('#repos article').count()===18,'first page not limited');
    await page.locator('#repoMore').click();
    check(await page.locator('#repos article').count()===25,'show more or public filter failed');
    await page.getByRole('button',{name:'Forks',exact:true}).click();
    check(await page.locator('#repos article .tag').allTextContents().then(a=>a.length===9&&a.every(x=>x==='Fork')),'fork filter failed');
    await page.getByRole('button',{name:'Originals',exact:true}).click();
    check(await page.locator('#repos article .tag').allTextContents().then(a=>a.length===16&&a.every(x=>x==='Original')),'original filter failed');
    await page.locator('#repoSearch').fill('no-such-repository');
    check(await page.getByText('No repositories match this search or filter.').isVisible(),'empty state failed');
    await page.locator('#repoSearch').fill('Python');
    check(await page.locator('#repos article').count()>0,'search failed');
    if(width<=1000){
      await page.locator('#menu').click(); check(await page.locator('#mobile').isVisible(),'mobile menu failed');
      await assertAnchor(page,page.locator('#mobile a[href="#experience"]'),'experience');
      check(await page.locator('#menu').getAttribute('aria-expanded')==='false','mobile menu did not close');
    }else await assertAnchor(page,page.locator('.nav nav a[href="#experience"]'),'experience');
    const detail=page.locator('.timeline details').first(); const wasOpen=await detail.evaluate(el=>el.open); await detail.locator('summary').click();
    check(await detail.evaluate(el=>el.open)!==wasOpen,'experience detail did not toggle');
    await page.locator('#assistantToggle').click();
    check(await page.locator('#assistantPanel').isVisible(),'assistant toggle failed');
    await page.getByRole('button',{name:'Core skills',exact:true}).click();
    await page.locator('#assistantMessages .msg.bot').last().getByText(/Python/).waitFor();
    await page.locator('#assistantInput').fill('How do I download the CV?');
    await page.getByRole('button',{name:'Send question'}).click();
    await page.locator('#assistantMessages .msg.bot').last().getByText(/Download CV/).waitFor();
    await page.keyboard.press('Escape');check(!await page.locator('#assistantPanel').isVisible(),'assistant escape failed');
    check(errors.length===0,'JavaScript exceptions '+errors.join(';'));
    console.log(`PASS responsive navigation, repo controls, accordion, assistant at ${width}×${height}`);
    await context.close();
  }
  // Initial cache available while network waits, selected filter survives refresh.
  const slow=await contextWith({},'delay'); const p=await slow.newPage();await p.goto(origin+'/');
  await p.getByRole('button',{name:'Forks',exact:true}).click();
  await p.locator('#repoStatus').getByText(/live GitHub/).waitFor();
  check(await p.locator('#repos .tag').allTextContents().then(a=>a.every(x=>x==='Fork')),'network reset filter');
  await slow.close();
  const offline=await contextWith({},'offline'); const o=await offline.newPage();await o.goto(origin+'/');
  await o.locator('#repoStatus').getByText(/live GitHub unavailable/).waitFor();
  check(await o.locator('#repos article').count()===8,'cached repository fallback missing');
  await o.getByRole('button',{name:'Forks',exact:true}).click();check(await o.locator('#repos article').count()===2,'cached fork filter broken');
  await offline.close();
  // Native no-JS navigation, project work, and downloadable CV.
  const nojs=await contextWith({javaScriptEnabled:false,viewport:{width:390,height:844},reducedMotion:'reduce'});
  const n=await nojs.newPage();await n.goto(origin+'/index.html');
  await assertAnchor(n,n.getByRole('link',{name:/View My Work/}),'projects');
  check(await n.locator('#featured article').count()===6,'no-JS featured projects missing');
  check(await n.locator('#flagships .flagship-card').count()===4,'no-JS flagship evidence missing');
  const firstFlagshipId=await n.locator('#flagships .flagship-card').first().getAttribute('id');
  await n.goto(origin+'/index.html#'+firstFlagshipId);
  check(await n.locator('#'+firstFlagshipId).isVisible(),'direct flagship deep link unavailable');
  check(await n.locator('#research .flagship-research a[download]').count()===3,'no-JS research artifact downloads missing');
  check(await n.locator('#mobile a[href="#contact"]').isVisible(),'no-JS navigation hidden');
  await n.locator('a[href="ops-intelligence-demo.html"]').click();check(await n.getByText('ILLUSTRATIVE · SYNTHETIC DATA').isVisible(),'case study navigation failed');
  await n.getByRole('link',{name:/Back to portfolio work/}).click();check(n.url().endsWith('#projects'),'case study back link failed');
  await nojs.close();
  // Verify scholarly reading and download journeys at desktop and mobile widths, even without JS.
  for (const width of [1440, 390, 320]) {
    const ctx = await contextWith({javaScriptEnabled:false, viewport:{width,height:900}});
    const r = await ctx.newPage(); await r.goto(origin+'/index.html');
    await r.getByRole('link',{name:/Explore research reports/}).click();
    check(r.url().endsWith('/research/'),'research index navigation failed');
    check(await r.getByRole('heading',{level:1,name:'Research & technical reports'}).isVisible(),'research index heading absent');
    check(await r.locator('.report-card').count()===9,'research index does not contain nine reports');
    check(await r.locator('.note').innerText()==="These are self-published independent technical reports, not peer-reviewed papers or institutional dissertations. Each article describes its evidence, methodology and limitations.",'research index overview mismatches approved text');
    check(!(await r.locator('.note').innerText()).includes('AI drafting assistance'),'research index overview contains article-only disclosure');
    for (const slug of ['ai-2026', 'evidence-gated-autonomy', 'beyond-green-builds', 'web-navigation', 'trustworthy-business-intelligence', 'computing-history', 'defensive-ai-cybersecurity', 'inventory-finance', 'ai-financial-market-analysis']) {
      const originalDates={'web-navigation':'2023-01-23','trustworthy-business-intelligence':'2023-02-15','computing-history':'2023-02-22','defensive-ai-cybersecurity':'2023-04-28','ai-financial-market-analysis':'2023-04-29','inventory-finance':'2026-11-24'};
      const archivedDois = {'evidence-gated-autonomy':'25836972','beyond-green-builds':'25837005','web-navigation':'25837041','trustworthy-business-intelligence':'25837057','computing-history':'25837072','defensive-ai-cybersecurity':'25837076','ai-financial-market-analysis':'25837097','inventory-finance':'25837105'};
      const doi=archivedDois[slug] ? '10.5281/zenodo.'+archivedDois[slug] : null;
      const card=r.locator('.report-card').filter({has:r.locator('h2 a[href="/research/'+slug+'/"]')});
      check(await card.locator('.meta time').count()===1,'card must have exactly one visible date');
      check(await card.locator('.meta time').getAttribute('datetime')===(originalDates[slug]||'2026-12-31'),'card date incorrect');
      const metaText=await card.locator('.meta').innerText();
      check(!/Original|Expanded/.test(metaText),'card contains prominent provenance labels');
      if(originalDates[slug]) check(metaText.endsWith('· LinkedIn'),'LinkedIn date source missing in card');
      const cardArchive=card.locator('a.archive-doi');
      check(await cardArchive.count()===(doi?1:0),'archive link count incorrect on card: '+slug);
      if(doi) check(await cardArchive.getAttribute('href')==='https://doi.org/'+doi,'wrong card DOI: '+slug);
      await r.locator('.report-card h2 a[href="/research/'+slug+'/"]').click();
      check(r.url().endsWith('/research/'+slug+'/'),'canonical research page navigation failed');
      const title=await r.locator('h1').innerText();
      check(await r.locator('meta[name=citation_title]').getAttribute('content')===title,'citation title mismatches article');
      check(await r.locator('meta[name=citation_author]').getAttribute('content')==='George Alfred Nyamema','citation author absent');
      check(await r.locator('meta[name=citation_publication_date]').getAttribute('content')==='2026/12/31','citation date absent');
      check(await r.locator('link[rel=canonical]').getAttribute('href')==='https://gan-007.github.io/research/'+slug+'/','canonical URL wrong');
      check(await r.locator('meta[name=citation_pdf_url]').getAttribute('content')==='https://gan-007.github.io/research/'+slug+'/report.pdf','citation PDF URL wrong');
      const articleArchive=r.locator('.top-actions a.archive-doi');
      const doiMeta=r.locator('meta[name=citation_doi]');
      check(await articleArchive.count()===(doi?1:0),'archive link count incorrect on article: '+slug);
      check(await doiMeta.count()===(doi?1:0),'citation DOI metadata presence incorrect: '+slug);
      if (doi) {
        check(await articleArchive.isVisible(),'archive link not visible');
        check(await articleArchive.getAttribute('href')==='https://doi.org/'+doi,'archive DOI mismatch: '+slug);
        check(await doiMeta.getAttribute('content')===doi,'citation DOI mismatch: '+slug);
        const ld=JSON.parse(await r.locator('script[type="application/ld+json"]').textContent());
        check(ld.identifier?.value===doi && ld.sameAs==='https://doi.org/'+doi,'structured DOI mismatch: '+slug);
      }
      check(await r.getByRole('heading',{name:'Abstract',exact:true}).isVisible(),'abstract inaccessible');
      check(await r.getByText('Not peer-reviewed',{exact:false}).first().isVisible(),'publication status absent');
      check(await r.locator('.byline img').evaluate(i=>i.complete&&i.naturalWidth>0),'author photo unavailable');
      check(await r.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'research horizontal overflow '+width);
      if (slug==='ai-2026') {
        check(await r.locator('meta[property="og:image"]').getAttribute('content')==='https://gan-007.github.io/research/ai-2026/cover.jpg','editorial social preview missing');
        check(await r.locator('.prose figure img').evaluate(i=>i.complete&&i.naturalWidth===1200),'editorial evidence figure missing');
        check(await r.getByRole('link',{name:'Share on LinkedIn'}).getAttribute('href')==='https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fgan-007.github.io%2Fresearch%2Fai-2026%2F','incorrect LinkedIn share URL');
        check(await r.locator('.prose a[href="https://doi.org/10.1787/ab2795bf-en"]').count()===1,'primary source absent');
        check(await r.getByRole('link',{name:'Evidence-Gated Autonomy',exact:true}).count()>=1,'related research link absent');
      }
      const pdf = await r.request.get(origin+'/research/'+slug+'/report.pdf');
      check(pdf.ok()&&(await pdf.body()).subarray(0,5).toString()==='%PDF-','research PDF invalid');
      const zipReports=['evidence-gated-autonomy','beyond-green-builds','ai-financial-market-analysis'];
      if (zipReports.includes(slug)) {
        const zip = await r.request.get(origin+'/research/'+slug+'/reproducibility.zip');
        check(zip.ok()&&(await zip.body()).subarray(0,2).toString()==='PK','reproducibility ZIP invalid');
      } else {
        check(await r.locator('a[href="reproducibility.zip"]').count()===0,'unexpected reproducibility ZIP link for qualitative report');
      }

      if (originalDates[slug]) {
        check(await r.locator('.original-publication time').getAttribute('datetime')===originalDates[slug],'original publication date missing or changed');
        check((await r.locator('.original-publication a').getAttribute('href')).startsWith('https://www.linkedin.com/'),'original article link missing');
        check(await r.locator('.byline time[datetime="2026-12-31"]').count()===1,'distinct expanded edition date absent');
        check((await r.locator('.original-publication').innerText()).includes('· LinkedIn'),'simple source date and LinkedIn link absent');
        check((await r.locator('.collection-date').innerText()).startsWith('Prepared for this collection: 31 December 2026'),'accurate collection provenance absent');
        check(!/Original LinkedIn publication:|Expanded research edition:/.test(await r.locator('.byline').innerText()),'prominent duplicate provenance labels remain');
        check(!(await r.locator('article').innerText()).match(/author review copy|draft prepared for author review|draft for author review/ig),'stale draft label');
      }
      check((await r.locator('#abstract + p').innerText()).length>200,'full abstract missing');
      check(await r.locator('.prose').getByText(/AI assistance|AI-assisted|AI drafting assistance/i).count()>0,'AI disclosure absent');
      await r.getByRole('link',{name:/All research reports/}).click();
    }
    await ctx.close();
  }
  // The public evaluation explorer is a read-only snapshot, not a hosted RAG backend.
  for (const width of [1440,390,320]) {
    const ec=await contextWith({viewport:{width,height:900},reducedMotion:'reduce'});
    const op=await ec.newPage();
    const openforgeExternal=[];
    op.on('request',request=>{if(!request.url().startsWith('data:')&&new URL(request.url()).origin!==origin)openforgeExternal.push(request.url())});
    await op.goto(origin+'/flagships/openforge/evaluation/');
    check(await op.getByRole('heading',{name:/OpenForge/}).first().isVisible(),'OpenForge paired benchmark missing');
    check(await op.getByText(/100 identical cases per model, 200 genuine local model executions/).isVisible(),'paired case coverage missing');
    check(await op.locator('a[href="paired.json"][download]').count()===1,'OpenForge paired JSON download missing');
    check(await op.locator('script,form,iframe,object,embed').count()===0,'OpenForge snapshot not static');
    check(await op.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'OpenForge benchmark horizontal overflow '+width);
    check(openforgeExternal.length===0,'OpenForge snapshot loaded external resources');
    await op.getByRole('link',{name:/Back to flagship evidence/}).click();
    check(op.url().endsWith('#flagship-openforge'),'OpenForge snapshot back navigation failed');
    const ep=await ec.newPage();
    const externalRequests=[];
    ep.on('request',request=>{if(new URL(request.url()).origin!==origin)externalRequests.push(request.url())});
    await ep.goto(origin+'/flagships/document-intelligence/evaluation/');
    check(await ep.getByRole('heading',{name:/Evaluation Explorer/}).isVisible(),'evaluation explorer missing');
    check(await ep.locator('#rows article').count()===200,'evaluation explorer traces missing');
    check(await ep.locator('#count').innerText()==='200 of 200 recorded cases','evaluation count incorrect');
    await ep.locator('#category').selectOption('miss');
    check(await ep.locator('#rows article').count()===10,'false abstention filter incorrect');
    await ep.locator('#category').selectOption('');
    await ep.locator('#search').fill('no-such-query-fixture');
    check(await ep.locator('#rows article').count()===0,'evaluation search incorrect');
    check(await ep.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'evaluation explorer horizontal overflow '+width);
    check(externalRequests.length===0,'evaluation explorer loaded external network resources');
    await ep.getByRole('link',{name:/Back to flagship evidence/}).click();
    check(ep.url().endsWith('#flagship-ai-document-assistant'),'evaluation explorer back navigation failed');
    const bp=await ec.newPage();
    const bankExternal=[];
    bp.on('request',request=>{if(new URL(request.url()).origin!==origin)bankExternal.push(request.url())});
    await bp.goto(origin+'/flagships/fintech-risk/evaluation/');
    check(await bp.getByRole('heading',{name:'Explainable fintech risk laboratory'}).isVisible(),'bank snapshot missing');
    check(await bp.getByText('SYNTHETIC BENCHMARK ONLY.').isVisible(),'bank synthetic scope missing');
    check(await bp.getByText(/zero-vulnerability dependency audit/).isVisible(),'bank release limitation missing');
    check(await bp.locator('script').count()===0,'bank snapshot not static');
    check(await bp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'bank snapshot horizontal overflow '+width);
    check(bankExternal.length===0,'bank snapshot loaded external resources');
    await bp.getByRole('link',{name:/Back to flagship evidence/}).click();
    check(bp.url().endsWith('#flagship-bank-now'),'bank snapshot back navigation failed');
    const tp=await ec.newPage();
    const tokenExternal=[];
    tp.on('request',request=>{if(!request.url().startsWith('data:')&&new URL(request.url()).origin!==origin)tokenExternal.push(request.url())});
    await tp.goto(origin+'/flagships/tokenforge/evaluation/');
    check(await tp.getByRole('heading',{name:'TokenForge Lab',exact:true}).isVisible(),'TokenForge benchmark missing');
    check(await tp.getByRole('heading',{name:'Independent reproduction'}).isVisible(),'TokenForge reproduction method missing');
    check(await tp.locator('a[href="tokenforge-reproducibility.zip"]').count()===1,'TokenForge reproduction archive link missing');
    check(await tp.locator('img').evaluateAll(imgs=>imgs.length>0&&imgs.every(img=>img.complete&&img.naturalWidth>0)),'TokenForge loss curve missing');
    check(await tp.locator('script,form').count()===0,'TokenForge snapshot not static');
    check(await tp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'TokenForge benchmark horizontal overflow '+width);
    check(tokenExternal.length===0,'TokenForge benchmark loaded external resources');
    await tp.getByRole('link',{name:/Back to flagship evidence/}).click();
    check(tp.url().endsWith('#flagship-tokenforge-lab'),'TokenForge back navigation failed');
    await ec.close();
  }
  // All local pages, anchor targets, assets, CV and safe intercepted form submission.
  const c=await contextWith();const page=await c.newPage();await page.goto(origin+'/');
  const localLinks=new Set();
  for (const file of ['index.html','flagships/openforge/evaluation/','flagships/document-intelligence/evaluation/','flagships/fintech-risk/evaluation/','flagships/tokenforge/evaluation/','cv.html','services.html','operations-diagnostic.html','ops-intelligence-demo.html','credit-intelligence-sample.html','privacy.html','thank-you.html','research/','research/ai-2026/','research/ai-2026/cover.png','research/evidence-gated-autonomy/','research/beyond-green-builds/','research/web-navigation/','research/trustworthy-business-intelligence/','research/computing-history/','research/defensive-ai-cybersecurity/','research/inventory-finance/','research/ai-financial-market-analysis/']) {
    await page.goto(origin+'/'+file);
    for (const raw of await page.locator('a[href],img[src],script[src],link[href]').evaluateAll(nodes=>nodes.map(x=>x.getAttribute('href')||x.getAttribute('src')).filter(Boolean))) {
      const link=new URL(raw,page.url()); if(link.origin!==new URL(origin).origin)continue;
      if(link.hash&&link.pathname===new URL(page.url()).pathname)check(await page.locator('[id]').evaluateAll((els,id)=>els.some(e=>e.id===id),decodeURIComponent(link.hash.slice(1))),`broken anchor ${file}:${raw}`);
      link.hash=''; localLinks.add(link.href);
    }
  }
  for(const url of localLinks){const response=await page.request.get(url);check(response.ok(),'local link or asset failed '+url);}
  const pdf=await page.request.get(origin+'/assets/docs/George_Alfred_Nyamema_CV.pdf');check((await pdf.body()).subarray(0,5).toString()==='%PDF-','CV PDF invalid');
  await page.goto(origin+'/index.html');
  // Never transmit real contact email in tests; verify browser sends expected POST to real endpoint intercepted.
  let posted='';
  await page.route('https://formsubmit.co/**',async route=>{posted=route.request().postData()||'';await route.fulfill({status:200,contentType:'text/html',body:'<h1>Test submission intercepted</h1>'});});
  await page.locator('#contactForm button[type="submit"]').click();
  check(!posted,'invalid form submitted');
  await page.locator('#contactForm input[name="name"]').fill('Portfolio test');
  await page.locator('#contactForm input[name="email"]').fill('test@example.com');
  await page.locator('#contactForm textarea').fill('QA test - intercepted locally');
  await page.locator('#contactForm button[type="submit"]').click();
  await page.getByText('Test submission intercepted').waitFor();
  check(posted.includes('test%40example.com')&&posted.includes('QA+test'),'form payload invalid');
  await c.close();
  // Live service worker must cache each exact page/module and keep working offline.
  const swContext=await browser.newContext({serviceWorkers:'allow',reducedMotion:'reduce'});
  await swContext.route('https://api.github.com/**',r=>r.abort());
  await swContext.route('https://gc.zgo.at/**',r=>r.abort());
  const swPage=await swContext.newPage();await swPage.goto(origin+'/index.html');
  await swPage.evaluate(()=>navigator.serviceWorker.ready);
  await swPage.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  check(await swPage.evaluate(async()=> (await caches.keys()).includes('gan-portfolio-v13')),'service worker cache unavailable');
  await swPage.goto(origin+'/services.html');
  await swContext.setOffline(true);await swPage.goto(origin+'/index.html');
  check(await swPage.getByRole('link',{name:/View My Work/}).isVisible(),'offline home broken');
  await assertAnchor(swPage,swPage.getByRole('link',{name:/View My Work/}),'projects');
  check(await swPage.locator('#flagships .flagship-card').count()===4,'offline flagship evidence missing');
  await swPage.goto(origin+'/flagships/openforge/evaluation/');check(await swPage.getByRole('heading',{name:/OpenForge/}).first().isVisible(),'offline OpenForge paired benchmark broken');
  await swPage.goto(origin+'/flagships/document-intelligence/evaluation/');check(await swPage.locator('#rows article').count()===200,'offline evaluation explorer broken');
  await swPage.goto(origin+'/flagships/fintech-risk/evaluation/');check(await swPage.getByRole('heading',{name:'Explainable fintech risk laboratory'}).isVisible(),'offline bank snapshot broken');
  await swPage.goto(origin+'/flagships/tokenforge/evaluation/');check(await swPage.getByRole('heading',{name:'TokenForge Lab',exact:true}).isVisible(),'offline TokenForge benchmark broken');
  await swPage.goto(origin+'/research/');check(await swPage.getByRole('heading',{name:'Research & technical reports'}).isVisible(),'offline research index broken');
  check(await swPage.locator('.archive-doi').count()===8,'offline research citations missing');
  await swPage.goto(origin+'/research/beyond-green-builds/');check(await swPage.getByRole('heading',{name:'Abstract',exact:true}).isVisible(),'offline research article broken');
  check(await swPage.locator('.top-actions .archive-doi').getAttribute('href')==='https://doi.org/10.5281/zenodo.25837005','offline article citation missing');
  for (const slug of ['ai-2026', 'web-navigation', 'trustworthy-business-intelligence', 'computing-history', 'defensive-ai-cybersecurity', 'inventory-finance', 'ai-financial-market-analysis']) {await swPage.goto(origin+'/research/'+slug+'/');check(await swPage.getByRole('heading',{name:'Abstract',exact:true}).isVisible(),'offline expanded report broken: '+slug);}
  await swPage.goto(origin+'/ops-intelligence-demo.html');check(await swPage.getByText('ILLUSTRATIVE · SYNTHETIC DATA').isVisible(),'offline work sample broken');
  await swContext.close();
  console.log(`PASS: ${assertions} assertions across browser journeys (no actual contact email sent).`);
} finally {
  await browser.close(); await new Promise(resolve=>server.close(resolve));
}
