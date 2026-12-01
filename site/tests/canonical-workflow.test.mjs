import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
test('Source-by-source workbook preserves source blocks, reviewed annotations and unreviewed proposals',()=>{
 const c={};vm.createContext(c);
 vm.runInContext(fs.readFileSync(new URL('../vendor/xlsx.full.min.js',import.meta.url),'utf8'),c);
 const bytes=fs.readFileSync(new URL('../../RDMO_about_coding_review.xlsx',import.meta.url));
 assert.deepEqual(bytes,fs.readFileSync(new URL('../data/language.xlsx',import.meta.url)));
 vm.runInContext(fs.readFileSync(new URL('../language-workbook.js',import.meta.url),'utf8'),c);
 const modern=c.XLSX.read(bytes,{type:'buffer'});
 assert.ok(c.LanguageWorkbook.isModern(c.XLSX,modern));assert.equal(modern.SheetNames[0],'Index');assert.ok(!modern.Sheets.Clauses);assert.ok(modern.Sheets.Codebook);
 const wb=c.LanguageWorkbook.unpack(c.XLSX,modern);
 const rows=(name,range=0)=>c.XLSX.utils.sheet_to_json(wb.Sheets[name],{range,defval:''});
 const index=rows('Index',1),inventory=rows('Source Inventory',1);
 assert.equal(index.length,23);assert.equal(inventory.length,41);
 const active=inventory.filter(r=>r.active_workbook_status.startsWith('Active source text'));
 assert.deepEqual([...active.map(r=>r.source_id)].sort(),[...index.map(r=>r.source_id)].sort());
 assert.equal(new Set(index.map(r=>r.region+':'+r.capture_timestamp.slice(0,4))).size,index.length);
 assert.equal(inventory.find(r=>r.source_id==='VI-H').retained_as_source_id,'VI-2002-01');
 assert.equal(inventory.find(r=>r.source_id==='KR-H').retained_as_source_id,'KR-1998-12');
 assert.equal(inventory.filter(r=>r.active_workbook_status.startsWith('Held: company-profile PDF')).length,11);
 const fields=['process_type','process','participants','voice','institutional_priority','represented_beneficiary','coding_provenance'];
 let total=0;
 for(const source of index){
  const records=rows(source.worksheet);
  assert.ok(records.length);
  for(const [i,r] of records.entries()){
   assert.equal(r.source_id,source.source_id);assert.equal(r.source_order,i+1);
   assert.ok(r.original_text.trim()&&!r.original_text.includes('\ufffd'));
   for(const field of fields)assert.equal(r[field],'',source.source_id+' '+field);
  }
  assert.equal(crypto.createHash('sha256').update(records.map(r=>r.original_text).join('\n')).digest('hex'),source.source_text_sha256);
  total+=records.length;
 }
 assert.equal(total,332);
 const suggestions=rows('Clauses');
 const publishedProposals=suggestions.filter(r=>r.coding_review_status==='suggested'&&r.coding_provenance==='machine_proposed');
 assert.ok(publishedProposals.length>0,'Canonical workbook includes machine-proposed annotations');
 assert.ok(suggestions.length>=16);
 assert.equal(new Set(suggestions.map(r=>r.clause_id)).size,suggestions.length);
 assert.deepEqual([...new Set(suggestions.map(r=>r.source_id))].sort(),[...index.map(r=>r.source_id)].sort());
 const blocks=new Map(index.flatMap(d=>rows(d.worksheet).map(r=>[r.block_id,r])));
 const headingProposal=suggestions.find(r=>r.clause_id==='TO-2009-04-B005:11:73');
 assert.ok(headingProposal);
 assert.equal(blocks.get(headingProposal.block_id).block_kind,'heading');
 assert.equal(headingProposal.process,'WILL NEED TO REGISTER');
 assert.equal(headingProposal.coding_provenance,'machine_proposed');
 assert.equal(headingProposal.coding_review_status,'suggested');
 for(const r of suggestions){
  const b=blocks.get(r.block_id);
  assert.ok(b&&b.source_id===r.source_id,r.clause_id+' source block');
  assert.equal((b.corrected_text||b.original_text).trim().slice(r.start_offset,r.end_offset),r.clause_text);
  // Source layout is not a grammatical classification. Codebook v0.9
  // excludes headings without a process, not full clauses in heading blocks.
  if(b.block_kind==='heading'&&r.boundary_review_status!=='rejected'){
   assert.ok(r.process_type&&r.process,r.clause_id+' heading needs a grammatical process');
   assert.ok(Number.isInteger(r.process_start)&&Number.isInteger(r.process_end)&&r.process_start>=0&&r.process_end>r.process_start&&r.process_end<=r.clause_text.length);
   assert.equal(r.clause_text.slice(r.process_start,r.process_end),r.process);
  }
  if(r.coding_review_status==='suggested'){
   assert.equal(r.boundary_provenance,'machine_proposed');
   assert.equal(r.boundary_review_status,'unreviewed');
   if(r.coding_provenance==='machine_proposed'){
    for(const field of fields)assert.ok(r[field],r.clause_id+' '+field);
    assert.ok(Number.isInteger(r.process_start)&&Number.isInteger(r.process_end)&&r.process_start>=0&&r.process_end>r.process_start&&r.process_end<=r.clause_text.length);
    assert.equal(r.clause_text.slice(r.process_start,r.process_end),r.process);
    const participants=JSON.parse(r.participants);
    assert.ok(Array.isArray(participants)&&participants.length);
   }else for(const field of fields)assert.equal(r[field],'');
  }
  if(r.coding_review_status==='coded')assert.ok(['human_original','human_accepted','human_edited'].includes(r.coding_provenance));
 }

 const rebuilt=c.LanguageWorkbook.pack(c.XLSX,wb,fs.readFileSync(new URL('../content/home/codebook.md',import.meta.url),'utf8'));
 const newCode=c.XLSX.utils.sheet_to_json(rebuilt.Sheets.Codebook).find(r=>r.code==='destination_region');
 assert.equal(newCode.label,'Destination / region');assert.equal(newCode.section,'Beneficiaries and social groups');
 const toSource=index.find(r=>r.source_id==='TO-H');
 const toBlock=rows(toSource.worksheet).find(r=>r.block_id==='TO-H-B017');
 assert.equal(toBlock.list_level,1);
 const starts=toBlock.list_marker.replace(/^inline-bullets:/,'').split(',').map(Number);
 const expectedItems=['Agriculture','Golfing','Business Travel','Outdoor & Adventure','Culture/History','Skiing','Festival and Events','Touring','Fishing','Wine'];
 assert.deepEqual(Array.from(starts,(start,i)=>toBlock.original_text.slice(start,starts[i+1]).trim()),expectedItems);
 const toPacked=c.XLSX.utils.sheet_to_json(rebuilt.Sheets['Thompson Okanagan 2002'],{defval:''});
 assert.equal(toPacked.find(r=>r.block_id==='TO-H-B017'&&r.record_type!=='clause').list_marker,toBlock.list_marker);
 const contextualRows=c.XLSX.utils.sheet_to_json(rebuilt.Sheets['Vancouver Island 2026'],{defval:''});
 assert.ok(contextualRows.some(r=>r.block_id==='VI-C-B014'&&r.record_type!=='clause'));
 assert.ok(contextualRows.every(r=>r.analysis_scope===(r.block_id==='VI-C-B014'?'contextual':'primary')));
 const derivedIndex=c.XLSX.utils.sheet_to_json(rebuilt.Sheets.Index,{range:1,defval:''}).find(r=>r.source_id==='VI-C');
 const eligible=contextualRows.filter(r=>r.record_type==='clause'&&r.analysis_scope==='primary');
 assert.equal(derivedIndex.candidate_clauses,eligible.length);
 assert.equal(derivedIndex.coded_clauses,eligible.filter(r=>r.coding_review_status==='coded'&&r.boundary_review_status!=='rejected'&&['human_original','human_accepted','human_edited'].includes(r.coding_provenance)).length);
 const round=c.LanguageWorkbook.unpack(c.XLSX,c.XLSX.read(c.XLSX.write(rebuilt,{type:'buffer',bookType:'xlsx',compression:true}),{type:'buffer'}));
 for(const name of wb.SheetNames){
  const values=s=>JSON.stringify(c.XLSX.utils.sheet_to_json(s,{header:1,defval:'',blankrows:true}));
  assert.equal(values(wb.Sheets[name]),values(round.Sheets[name]),name+' round trip');
 }
 const vi=rows(index.find(r=>r.source_id==='VI-2002-01').worksheet);
 assert.equal(vi.filter(r=>r.block_kind==='heading').length,1);
 assert.equal(vi.filter(r=>r.block_kind==='paragraph').length,5);
 assert.deepEqual([...vi.filter(r=>r.block_kind==='list_item').map(r=>r.list_marker)],['1','2','3']);
});
