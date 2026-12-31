import test from 'node:test';
import assert from 'node:assert/strict';
import { renderFlagships, safeHref, validateFlagships } from './flagship-evidence.mjs';

// Synthetic records are test-only; none of these replace production evidence.
const fixtures=()=>Array.from({length:4},(_,i)=>({
 slug:'synthetic-'+i,title:'Synthetic & <safe> '+i,domain:'Test fixture',status:'local-tested',
 summary:'Test-only input',architecture:'Test-only architecture',scope:'Not portfolio evidence',
 metrics:[{label:'Fixture assertion',value:'Pass (synthetic)'}],
 links:[{label:'Source',href:'https://example.test/source/'+i},{label:'Research',href:'/research/report/'+i}],
}));
test('renders four accessible, static cards with escaped text and scoped evidence',()=>{
 const html=renderFlagships(fixtures());
 assert.equal((html.match(/<article id="flagship-/g)||[]).length,4);
 assert.ok(html.includes('Synthetic &amp; &lt;safe&gt;'));
 assert.ok(!html.includes('<safe>'));
 assert.ok(html.includes('aria-labelledby="flagship-title-synthetic-0"'));
 assert.ok(html.includes('Evidence scope:'));
 assert.ok(html.includes('Local tests verified'));
 assert.ok(html.includes('rel="noopener noreferrer"'));
 assert.ok(!html.includes('<script'));
});
test('rejects invalid shape, duplicate slug, missing metric and unsupported status',()=>{
 assert.throws(()=>validateFlagships(fixtures().slice(0,3)));
 let f=fixtures();f[1].slug=f[0].slug;assert.throws(()=>validateFlagships(f));
 f=fixtures();f[0].metrics=[];assert.throws(()=>validateFlagships(f));
 f=fixtures();f[0].status='production probably';assert.throws(()=>validateFlagships(f));
 f=fixtures();f[0].status='toString';assert.throws(()=>validateFlagships(f));
 f=fixtures();f[0].scope='TBD';assert.throws(()=>validateFlagships(f));
 f=fixtures();f[0].links[1].href=f[0].links[0].href;assert.throws(()=>validateFlagships(f));
});
test('rejects credential links, non-HTTPS URLs and unsafe relative URLs',()=>{
 for(const bad of ['javascript:alert(1)','http://example.test','https://x:y@example.test','https://example.test/?token=secret','//example.test','/../secret','/\n/example.test','/\\example.test']) assert.throws(()=>safeHref(bad),bad);
 assert.equal(safeHref('/research/evidence-gated-autonomy/'),'/research/evidence-gated-autonomy/');
 assert.equal(safeHref('https://example.test/commit/123'),'https://example.test/commit/123');
});

test('local-only verification never manufactures public source links',()=>{
 const f=fixtures();f[0].publication='local-only';f[0].links=[];
 const html=renderFlagships(f);
 assert.ok(html.includes('Public repository not yet available.'));
 assert.ok(!html.includes('https://example.test/source/0'));
 f[0].links=[{label:'Unverified',href:'https://example.test/guess'}];
 assert.throws(()=>renderFlagships(f));
});
