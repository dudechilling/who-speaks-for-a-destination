import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx={window:{},console,TextDecoder,TextEncoder,Uint8Array,ArrayBuffer,Buffer,setTimeout,clearTimeout};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../vendor/xlsx.full.min.js',import.meta.url),'utf8'),ctx);
vm.runInContext(fs.readFileSync(new URL('../language-workbook.js',import.meta.url),'utf8'),ctx);
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
vm.runInContext(app.slice(0,app.indexOf('function activeData')),ctx);
const {parseLanguage,parseGovernance}=ctx.window.AtlasParse;
test('Phase 01A workbook has all recovered source blocks, uncoded, and mapped regional evidence',()=>{const b=fs.readFileSync(new URL('../data/language.xlsx',import.meta.url));const x=parseLanguage(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'canonical.xlsx');assert.equal(x.docs.length,23);assert.equal(x.rows,332);assert.equal(new Set(x.docs.map(d=>d.region+":"+d.year)).size,x.docs.length);assert.ok(x.clauses.every(r=>r.source_only));assert.ok(x.years.every(Number.isInteger));assert.ok(x.clauses.every(r=>r.process==='Not coded'));assert.ok(x.clauses.filter(r=>r.region==='northern'&&r.year===2000).length>=1);assert.ok(x.clauses.some(r=>r.region==='island'&&r.year===2002));assert.ok(x.clauses.some(r=>r.region==='island'&&r.year>=2026));});
test('future language year is indexed dynamically',()=>{const w=ctx.XLSX.utils.book_new(),s=ctx.XLSX.utils.aoa_to_sheet([['row_id','about_id','source_url','publication_date','capture_date','verbatim_text','process_type','actor','agency_voice','modality','review_status'],['a1','future','https://example.org','', '2034-04-01','A test-only source','material','we','active','none','pending_human_review']]);ctx.XLSX.utils.book_append_sheet(w,s,'Northern BC');const a=ctx.XLSX.write(w,{type:'array',bookType:'xlsx'}),x=parseLanguage(a,'test.xlsx');assert.deepEqual([...x.years],[2034]);});
test('Excel serial dates are not interpreted as 1970',()=>{const w=ctx.XLSX.utils.book_new(),s=ctx.XLSX.utils.aoa_to_sheet([['row_id','about_id','source_url','publication_date','capture_date','verbatim_text'],['a1','NB-H','https://example.org','',45658,'A test-only source']]);ctx.XLSX.utils.book_append_sheet(w,s,'NB_2000');const a=ctx.XLSX.write(w,{type:'array',bookType:'xlsx'}),x=parseLanguage(a,'serial.xlsx');assert.equal(x.clauses[0].region,'northern');assert.notEqual(x.years[0],1970);});
test('governance indexes dates but only verified supports findings',()=>{const w=ctx.XLSX.utils.book_new(),b=ctx.XLSX.utils.aoa_to_sheet([['record_id','organization','record_date','member_name','role','affiliation','sector','source_id','source_url','verification_status','notes'],['1','Northern BC','2035-01-01','Verified','Chair','','Government','s','https://example.org','verified',''],['2','Northern BC','2035-01-01','Pending','Member','','Other','s','https://example.org','pending','']]),s=ctx.XLSX.utils.aoa_to_sheet([['source_id','organization','title','document_date','capture_date','source_url','publisher','verification_status','notes'],['s','Northern BC','Test','2035-01-01','','https://example.org','','verified','']]);ctx.XLSX.utils.book_append_sheet(w,b,'Board');ctx.XLSX.utils.book_append_sheet(w,s,'Sources');const a=ctx.XLSX.write(w,{type:'array',bookType:'xlsx'}),x=parseGovernance(a,'test.xlsx');assert.deepEqual([...x.years],[2035]);assert.equal(x.board.filter(r=>r.verification_status==='verified').length,1);});
test('browser adjudication uses a single canonical XLSX and no private API',()=>{
 const browser=fs.readFileSync(new URL('../canonical-workflow.js',import.meta.url),'utf8');
 assert.match(browser,/XLSX\.write\(/);
 assert.match(browser,/RDMO_about_coding_review\.xlsx/);
 assert.match(browser,/human_review_status/);
 assert.doesNotMatch(app,/tail41f62a|\/api\/bootstrap|\/api\/approve|X-CSRF-Token/);
 assert.doesNotMatch(browser,/\/api\//);
 assert.match(app,/localStorage\.getItem\('rdmo-visitor-v1'\)/);
});
test('Codebook v0.7 coding fields and browser review controls exist',()=>{
 const workflow=fs.readFileSync(new URL('../canonical-workflow.js',import.meta.url),'utf8');
 assert.match(app,/process_type:\['material','mental','relational','verbal'/);
 assert.match(app,/represented_beneficiary/);
 for(const label of ['data-review-prev','data-review-next','data-export-xlsx','data-approve','data-reject'])
   assert.ok(workflow.includes(label),label);
 assert.doesNotMatch(workflow,/data-connect|data-import-json|data-export-json/);
});

test('the render loop selects all dock links and sets the active route correctly',()=>{
  assert.match(app,/\$\$\('#dock a'\)\.forEach/);
  assert.match(app,/setAttribute\('aria-current','page'\)/);
  assert.doesNotMatch(app,/(?<!\$)\$\('#dock a'\)\.forEach/);
});

test('2026 contextual scope applies only to the fingerprinted 4VI footer, not the primary corpus',()=>{
 const b=fs.readFileSync(new URL('../data/language.xlsx',import.meta.url));
 const x=parseLanguage(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'canonical.xlsx');
 const d=x.docs.find(d=>d.id==='VI-C'),footer=x.clauses.find(r=>r.id==='VI-C-B014');
 assert.ok(d&&footer);assert.match(footer.text,/territor|traditional|land|Indigenous/i);
 const scope=ctx.window.LanguageWorkbook.sourceScope;
 assert.equal(scope(d,footer),'contextual');
 assert.equal(scope({...d,source_text_sha256:'changed'},footer),'primary');
 assert.ok(x.clauses.filter(r=>r.source==='VI-C'&&r.id!==footer.id).every(r=>scope(d,r)==='primary'));
});

test('paired governance observations use snapshot source IDs and preserve gaps and affiliation counts',()=>{
 const b=fs.readFileSync(new URL('../data/governance.xlsx',import.meta.url));
 const g=parseGovernance(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'governance.xlsx');
 const {governanceSample,governanceRegionYears}=ctx.window.AtlasParse;
 const l=fs.readFileSync(new URL('../data/language.xlsx',import.meta.url));
 const language=parseLanguage(l.buffer.slice(l.byteOffset,l.byteOffset+l.byteLength),'canonical.xlsx');
 assert.equal(g.snapshots.length,language.docs.length);
 const regions={'Vancouver Island':'island','Thompson Okanagan':'thompson','Kootenay Rockies':'kootenay','Northern BC':'northern','Cariboo Chilcotin Coast':'cariboo'};
 let total=0,gaps=0,unknown=0;
 const expected={"Accommodation":58,"Food and beverage":11,"Transportation":22,"Recreation and culture":60,"Tourism services":41,"Business associations":9,"Government":19,"Indigenous governance":4,"Community organizations":0,"Other economic activities":28,"Unknown":34}, totals=Object.fromEntries(Object.keys(expected).map(k=>[k,0]));
 assert.equal(g.legacySectors,false);assert.equal(g.board.length,289);assert.ok(g.board.every(r=>Object.hasOwn(expected,r.sector)));
 for(const s of g.snapshots){
  const region=regions[s.organization],year=Number(s.sample_year),d=language.docs.find(d=>d.id===s.about_source_id);
  assert.ok(d&&d.region===region&&d.year===year,'About-page pairing '+s.about_source_id);
  const sample=governanceSample(g,region,year);
  assert.equal(sample.source.source_id,s.source_id);
  assert.ok(sample.verified.every(r=>r.source_id===s.source_id&&r.verification_status==='verified'));
  assert.equal(sample.counts.reduce((sum,c)=>sum+c.count,0),sample.verified.length);
  if(sample.unavailable){gaps++;assert.equal(sample.verified.length,0);}
  total+=sample.verified.length;unknown+=sample.counts.find(c=>c.label==='Unknown').count;
  for(const c of sample.counts){assert.ok(Object.hasOwn(expected,c.label));totals[c.label]+=c.count;}
 }
 assert.equal(total,286);assert.equal(gaps,3);assert.equal(unknown,34);assert.deepEqual(totals,expected);
 const early=governanceSample(g,'island',2002);
 assert.deepEqual(Object.fromEntries(early.counts.map(c=>[c.label,c.count])),{"Accommodation":2,"Food and beverage":0,"Transportation":1,"Recreation and culture":4,"Tourism services":7,"Business associations":6,"Government":5,"Indigenous governance":0,"Community organizations":0,"Other economic activities":2,"Unknown":1});
 assert.equal(early.verified.find(r=>r.affiliation==='Tourism Nanaimo').sector,'Tourism services');
 assert.ok(early.verified.filter(r=>/Chamber/.test(r.affiliation)).every(r=>r.sector==='Business associations'));
 assert.deepEqual([...governanceRegionYears(g,'northern')],[2000,2005,2006,2012,2022,2026]);
 const vi=governanceSample(g,'island',2026);assert.equal(vi.verified.length,7);assert.equal(vi.snapshot.coverage_status,'Conflicting published lists');
 assert.equal(governanceSample(g,'kootenay',1998).snapshot.board_observation_date,'1999-02-04');
 const nb=governanceSample(g,'northern',2026);assert.equal(nb.verified.length,7);assert.ok(nb.verified.some(r=>r.member_name==='Sean Martin'));assert.ok(!nb.verified.some(r=>r.member_name==='Blair Mirau'));
 assert.equal(governanceSample(g,'northern',2006).verified.length,8);
 assert.equal(governanceSample(g,'cariboo',2026).verified.length,7);
});

test('governance composition uses selected observations, chronological spacing and no fabricated gap values',()=>{
 const b=fs.readFileSync(new URL('../data/governance.xlsx',import.meta.url));
 const g=parseGovernance(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'governance.xlsx');
 const {governanceComposition,governanceSample,governanceRegionYears}=ctx.window.AtlasParse;
 for(const region of ['island','thompson','kootenay','northern','cariboo']){
  for(const measure of ['share','count']){
   const model=governanceComposition(g,region,measure),{samples,categories,spans,max}=model;
   assert.deepEqual(Array.from(samples,s=>s.year),Array.from(governanceRegionYears(g,region)));
   assert.ok(categories.every(c=>samples.some(s=>s.counts.some(r=>r.label===c.label&&r.count>0))));
   for(const s of samples){
    const roster=governanceSample(g,region,s.year);
    assert.equal(s.n,roster.verified.length);
    if(!s.available){assert.equal(s.bands.length,0);continue;}
    assert.equal(s.bands.reduce((n,b)=>n+b.count,0),s.n);
    assert.ok(Math.abs(s.bands.at(-1).upper-(measure==='share'?100:s.n))<1e-8);
    assert.ok(s.bands.every(b=>b.count===roster.counts.find(c=>c.label===b.label).count));
    assert.ok(s.bands.at(-1).upper<=max+1e-8);
   }
   for(const span of spans){
    assert.ok(span.a.available&&span.b.available);
    assert.equal(samples.indexOf(span.b)-samples.indexOf(span.a),1);
   }
   if(samples.length>1)assert.ok(samples.every(s=>Math.abs(s.x-(40+920*(s.year-samples[0].year)/(samples.at(-1).year-samples[0].year)))<1e-8));
  }
 }
 const island=governanceComposition(g,'island','share');
 assert.equal(island.samples.find(s=>s.year===2002).n,28);
 assert.equal(island.samples.find(s=>s.year===2026).n,7);
 assert.equal(island.samples.find(s=>s.year===2026).warning,'Conflicting sources');
 assert.equal(island.samples.find(s=>s.year===2002).bands.find(b=>b.label==='Tourism services').count,7);
 const north=governanceComposition(g,'northern','count');
 assert.equal(north.samples.find(s=>s.year===2022).available,false);
 assert.ok(north.spans.every(s=>s.a.year!==2022&&s.b.year!==2022));
});
