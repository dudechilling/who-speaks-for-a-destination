/* One source per worksheet. The legacy view exists only in memory for the
   established reader/editor; it is never maintained as a second dataset. */
(function(root){
 'use strict';
 const indexFields=['source_id','worksheet','region','page_title','genre','source_url','original_url','capture_timestamp','publication_date','source_verification_status','source_text_status','source_text_sha256','matching_capture_ids','included_sections','excluded_sections','rights_and_provenance_note','archival_reference'];
 const completionFields=['coding_completed_at_utc','coding_completion_fingerprint'];
 const blockFields=['block_id','source_id','source_order','block_kind','heading_level','heading_text','paragraph_id','list_level','list_marker','original_text','corrected_text','source_review_status','source_review_note','process_type','process','participants','voice','institutional_priority','represented_beneficiary','coding_provenance','coding_review_status','coding_review_note'];
 const clauseFields=['clause_id','source_id','block_id','start_offset','end_offset','clause_text','block_fingerprint','process_type','process','participants','voice','institutional_priority','represented_beneficiary','process_start','process_end','coding_provenance','coding_review_status','coding_review_note','boundary_provenance','boundary_review_status'];
 const columns=['record_type','source_order','text','source_url','process_type','process','participant_summary','voice','institutional_priority','represented_beneficiary','coding_provenance','coding_review_status','boundary_provenance','boundary_review_status','coding_review_note','corrected_text','source_review_status','source_review_note','source_id','block_id','clause_id','start_offset','end_offset','block_fingerprint','process_start','process_end','participants','block_kind','heading_level','heading_text','paragraph_id','list_level','list_marker','clause_order'];
 const sheetRows=(X,s)=>X.utils.sheet_to_json(s,{header:1,defval:'',blankrows:true});
 const objectRows=(X,s,header=0)=>{if(!s)throw Error('Missing required worksheet.');const raw=sheetRows(X,s);return raw.slice(header+1).filter(r=>r.some(v=>v!==''&&v!=null)).map(r=>Object.fromEntries(raw[header].map((k,i)=>[k,r[i]??''])));};
 const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
 const makeSheet=(X,headers,records)=>X.utils.aoa_to_sheet([headers,...records.map(r=>headers.map(h=>r[h]??''))]);
 const isModern=(X,w)=>!!w.Sheets.Index&&sheetRows(X,w.Sheets.Index)[1]?.includes('legacy_worksheet');
 function indexCompletionFields(X,w){
  return completionFields.filter(k=>sheetRows(X,w.Sheets.Index)[1]?.includes(k));
 }
 function writeCompletion(X,w,completed){
  const original=sheetRows(X,w.Sheets.Index),header=original[1];
  if(!completed.size&&!indexCompletionFields(X,w).length)return;
  for(const k of completionFields)if(!header.includes(k))header.push(k);
  for(const row of original.slice(2)){
   const record=completed.get(row[header.indexOf('source_id')]);
   row[header.indexOf(completionFields[0])]=record?.at||'';
   row[header.indexOf(completionFields[1])]=record?.signature||'';
  }
  w.Sheets.Index=X.utils.aoa_to_sheet(original);
 }
 // Scope rules identify exact source blocks without changing text or clause IDs.
 const VI_2026_SOURCE_HASH='a2851a28abcc7748f887c04ed8d4fca904ce4221fba65cf23ccb0065550635dc';
 const contextualScopeNote='Contextual discourse: site-wide 4VI land acknowledgement; excluded from comparative About-page clause analysis. Original source and any earlier annotations retained.';
 function sourceScope(source,block){
  return (source?.id||source?.source_id)==='VI-C'&&source.source_text_sha256===VI_2026_SOURCE_HASH&&
   (block?.id||block?.block_id)==='VI-C-B014'?'contextual':'primary';
 }
 function appendNote(value,note){const s=String(value||'');return s.includes(note)?s:s?s+'; '+note:note;}
 const human=s=>String(s||'').replace(/_/g,' ').replace(/^./,x=>x.toUpperCase());
 function participantSummary(v){
  if(!v)return '';
  try{return JSON.parse(v).map(p=>human(p.role)+': '+(p.words||p.presence)+(p.presence==='explicit'?'':' ('+p.presence+')')+(p.group?' ['+human(p.group)+']':'')).join('; ');}catch{return String(v);}
 }
 function codebookSheet(X,md){
  let section='';const rows=[];
  for(const l of String(md||'').split(/\r?\n/)){
   if(l.startsWith('## '))section=l.slice(3);
   const m=l.match(/^\|\s*\x60([a-z_]+)\x60\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*$/);
   if(m)rows.push({section,code:m[1],label:m[2].trim(),definition:m[3].trim()});
  }
  assert(rows.length>0,'Codebook definitions unavailable.');
  const s=makeSheet(X,['section','code','label','definition'],rows);
  s['!cols']=[{wch:30},{wch:29},{wch:34},{wch:95}];s['!autofilter']={ref:s['!ref']};return s;
 }
 function pack(X,w,codebook){
  if(isModern(X,w))w=unpack(X,w);
  const idx=objectRows(X,w.Sheets.Index,1),clauses=objectRows(X,w.Sheets.Clauses||makeSheet(X,clauseFields,[]));
  const out=X.utils.book_new(), plans=[],used=new Set();
  const blockIds=new Set(),clauseIds=new Set();
  const codes=clauses.map((r,i)=>({...r,clause_order:i+1}));
  for(const c of codes){assert(c.clause_id&&!clauseIds.has(c.clause_id),'Duplicate clause ID '+c.clause_id);clauseIds.add(c.clause_id);}
  for(const source of idx){
   const old=String(source.worksheet),blocks=objectRows(X,w.Sheets[old]),year=String(source.capture_timestamp).slice(0,4);
   let name=(source.region+' '+year).replace(/[\\/:?*\[\]]/g,' ').slice(0,31);
   assert(name&&!used.has(name),'Duplicate source worksheet '+name);used.add(name);
   const records=[],groups=[],matches=codes.filter(c=>c.source_id===source.source_id);
   const contextIds=new Set(blocks.filter(b=>sourceScope(source,b)==='contextual').map(b=>b.block_id));
   const eligibleMatches=matches.filter(c=>!contextIds.has(c.block_id));
   if(contextIds.size)source.excluded_sections=appendNote(source.excluded_sections,contextualScopeNote);
   for(const b of blocks){
    assert(b.block_id&&b.source_id===source.source_id&&!blockIds.has(b.block_id),'Invalid source block '+b.block_id);blockIds.add(b.block_id);
    const note=contextIds.has(b.block_id)?appendNote(b.source_review_note,contextualScopeNote):b.source_review_note;
    records.push({...b,source_review_note:note,record_type:b.block_kind,text:b.original_text,source_url:source.source_url,participant_summary:participantSummary(b.participants)});
    groups.push({hpt:Math.min(180,Math.max(30,15*Math.ceil(String(b.original_text).length/72)))});
    for(const c of matches.filter(c=>c.block_id===b.block_id)){
     records.push({...c,record_type:'clause',source_order:b.source_order,text:c.clause_text,source_url:source.source_url,participant_summary:participantSummary(c.participants)});
     groups.push({hpt:Math.min(120,Math.max(30,15*Math.ceil(String(c.clause_text).length/72))),level:1});
    }
   }
   const sheet=makeSheet(X,columns,records);
   const widths=[14,12,86,20,20,25,60,18,37,37,23,22,24,24,48,65,28,48];
   sheet['!cols']=columns.map((_,i)=>i<widths.length?{wch:widths[i]}:{wch:24,hidden:true,level:1});
   sheet['!rows']=[{hpt:28},...groups];sheet['!outline']={above:true,left:true};
   sheet['!autofilter']={ref:sheet['!ref']};
   records.forEach((r,i)=>{if(/^https?:\/\//.test(r.source_url)){const cell=sheet[X.utils.encode_cell({r:i+1,c:3})];if(cell)cell.l={Target:r.source_url,Tooltip:'Open source capture'};}});
   const coded=eligibleMatches.filter(c=>c.coding_review_status==='coded'&&['human_original','human_accepted','human_edited'].includes(c.coding_provenance)&&c.boundary_review_status!=='rejected').length;
   const reviewed=eligibleMatches.filter(c=>c.boundary_review_status==='rejected').length+coded;
   const confirmed=source.coding_completed_at_utc&&source.coding_completion_fingerprint&&eligibleMatches.length>0&&reviewed===eligibleMatches.length;
   const status=confirmed?'Researcher confirmed complete':reviewed||eligibleMatches.some(c=>c.coding_review_status!=='suggested')?'In progress':'Not coded';
   plans.push({source:{...source,worksheet:name,legacy_worksheet:old,coded_clauses:coded,candidate_clauses:eligibleMatches.length,coding_status:status},sheet});
  }
  assert(codes.every(c=>blockIds.has(c.block_id)&&idx.some(s=>s.source_id===c.source_id)),'Clause refers to unknown source or block.');
  const ih=[...indexFields,'coded_clauses','candidate_clauses','coding_status',...indexCompletionFields(X,w),'legacy_worksheet'];
  const index=X.utils.aoa_to_sheet([['RDMO About-page corpus — source text and clause annotations'],ih,...plans.map(({source:s})=>ih.map(k=>s[k]??''))]);
  index['!cols']=ih.map((k,i)=>({wch:k==='worksheet'?31:k==='region'?28:k==='source_url'||k==='original_url'?24:k==='page_title'?43:k==='capture_timestamp'?25:k==='coding_status'?34:22,...(k==='legacy_worksheet'?{hidden:true}: {})}));
  index['!autofilter']={ref:'A2:'+X.utils.encode_cell({r:plans.length+1,c:ih.length-1})};
  index['!rows']=[{hpt:26},{hpt:26}];
  for(const [i,{source:s}] of plans.entries()){
   const row=i+2,cell=index[X.utils.encode_cell({r:row,c:1})];cell.l={Target:"#'"+s.worksheet.replace(/'/g,"''")+"'!A1",Tooltip:'Open source worksheet'};
   for(const k of ['source_url','original_url'])if(/^https?:\/\//.test(s[k]))index[X.utils.encode_cell({r:row,c:ih.indexOf(k)})].l={Target:s[k]};
  }
  X.utils.book_append_sheet(out,index,'Index');
  for(const {source,sheet} of plans)X.utils.book_append_sheet(out,sheet,source.worksheet);
  X.utils.book_append_sheet(out,codebookSheet(X,codebook),'Codebook');
  assert(w.Sheets['Source Inventory'],'Missing source inventory');
  X.utils.book_append_sheet(out,w.Sheets['Source Inventory'],'Source Inventory');
  return out;
 }
 function unpack(X,w){
  if(!isModern(X,w))return w;
  const idx=objectRows(X,w.Sheets.Index,1),out=X.utils.book_new(),clauses=[],seen=new Set(),blocks=new Map(),names=new Set();
  const ih=[...indexFields,...indexCompletionFields(X,w)];
  const index=X.utils.aoa_to_sheet([['RDMO About-page corpus — source text and coding'],ih,...idx.map(s=>ih.map(k=>k==='worksheet'?s.legacy_worksheet:s[k]??''))]);
  X.utils.book_append_sheet(out,index,'Index');
  assert(w.Sheets['Source Inventory'],'Missing source inventory');
  X.utils.book_append_sheet(out,w.Sheets['Source Inventory'],'Source Inventory');
  for(const s of idx){
   assert(/^SRC_\d+$/.test(s.legacy_worksheet)&&!names.has(s.legacy_worksheet),'Invalid or duplicate legacy source identity');
   names.add(s.legacy_worksheet);
   const sh=w.Sheets[s.worksheet];assert(sh,'Missing source sheet '+s.worksheet);
   const headers=sheetRows(X,sh)[0];assert(columns.every(h=>headers.includes(h)),'Missing columns in '+s.worksheet);
   const records=objectRows(X,sh),source=[];
   for(const r of records){
    assert(r.source_id===s.source_id&&r.block_id,'Source identity mismatch in '+s.worksheet);
    if(r.record_type==='clause'){
     assert(r.clause_id&&!seen.has(r.clause_id),'Missing or duplicate clause ID');seen.add(r.clause_id);
     clauses.push({...r,clause_text:r.text});
    }else{
     assert(r.record_type===r.block_kind&&!blocks.has(r.block_id),'Invalid or duplicate source block');
     const b={...r,original_text:r.text};blocks.set(r.block_id,b);source.push(b);
    }
   }
   source.sort((a,b)=>Number(a.source_order)-Number(b.source_order));
   assert(source.length&&source.every((b,i)=>Number(b.source_order)===i+1),'Source block order invalid: '+s.worksheet);
   X.utils.book_append_sheet(out,makeSheet(X,blockFields,source),s.legacy_worksheet);
  }
  assert(clauses.every(c=>blocks.get(c.block_id)?.source_id===c.source_id),'Clause refers to missing or wrong source block');
  clauses.sort((a,b)=>Number(a.clause_order)-Number(b.clause_order));
  X.utils.book_append_sheet(out,makeSheet(X,clauseFields,clauses),'Clauses');
  return out;
 }
 root.LanguageWorkbook={pack,unpack,isModern,columns,writeCompletion,sourceScope};
})(typeof window==='object'?window:globalThis);
