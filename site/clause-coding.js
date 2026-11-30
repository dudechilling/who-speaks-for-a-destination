/* Researcher-owned annotations. Suggested boundaries remain uncoded pending review. */
'use strict';
(() => {
const fields=['process_type','process','participants','voice','institutional_priority','represented_beneficiary'];
const headers=['clause_id','source_id','block_id','start_offset','end_offset','clause_text','block_fingerprint',...fields,'process_start','process_end','coding_provenance','coding_review_status','coding_review_note','boundary_provenance','boundary_review_status'];
const sections={process_type:'Process types',voice:'Voice',institutional_priority:'Institutional priorities',represented_beneficiary:'Beneficiaries and social groups'};
let catalog={},data=null,workspace=null,selected=null,candidate=null,enabled=false,notice='';
let lens='process_type',lensFilter='',reviewAll=false;
function parseBook(src){
 const out={};let section='';
 for(const line of src.split(/\r?\n/)){
  if(line.startsWith('## ')){section=line.slice(3);out[section]={};continue;}
  const m=line.match(/^\|\s*\x60([a-z_]+)\x60\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*$/);
  if(section&&m)out[section][m[1]]={id:m[1],label:m[2].trim(),tip:m[3].trim()};
 }return out;
}
const ready=getText('content/home/codebook.md').then(src=>{catalog=parseBook(src);if(!fields.every(f=>catalog['Coding fields']?.[f]))notice='Codebook unavailable. Reload before coding.';});
const entry=(s,k)=>catalog[s]?.[k],label=(s,k)=>entry(s,k)?.label||k||'Not selected';
function hash(v){
 let a=2166136261,b=0x9e3779b9;
 for(let i=0;i<v.length;i++){const x=typeof v==='string'?v.charCodeAt(i):v[i];a=Math.imul(a^x,16777619);b=Math.imul(b^x,2246822519);}
 return v.length+'-'+(a>>>0).toString(16)+'-'+(b>>>0).toString(16);
}
const txt=b=>String(b?.text||'').trim(),blockFor=r=>state.language?.clauses.find(b=>b.id===r.block_id&&b.source===r.source_id);
const array=v=>Array.isArray(v)?v:String(v||'').split(';').map(x=>x.trim()).filter(Boolean);
function decode(row){
 const r={};for(const h of headers)r[h]=String(row[h]??'');
 for(const k of ['start_offset','end_offset','process_start','process_end'])r[k]=row[k]===''||row[k]==null?null:Number(row[k]);
 try{r.participants=Array.isArray(row.participants)?row.participants:JSON.parse(row.participants||'[]');}catch{r.participants=[];}
 if(!Array.isArray(r.participants))r.participants=[];
 r.institutional_priority=array(row.institutional_priority);r.represented_beneficiary=array(row.represented_beneficiary);
 if(!r.boundary_provenance)r.boundary_provenance='human_original';
 if(!r.boundary_review_status)r.boundary_review_status=r.coding_review_status==='coded'?'confirmed':'selected';
 return r;
}
function valid(r,b){
 const t=txt(b);return !!b&&Number.isInteger(r.start_offset)&&Number.isInteger(r.end_offset)&&r.start_offset>=0&&r.end_offset>r.start_offset&&r.end_offset<=t.length&&t.slice(r.start_offset,r.end_offset)===r.clause_text&&hash(t)===r.block_fingerprint;
}
function ensure(){
 if(!state.language)return null;
 if(data===state.language)return workspace;
 data=state.language;selected=null;candidate=null;notice='';lens='process_type';lensFilter='';reviewAll=false;
 const fileHash=hash(new Uint8Array(data.workbookBytes));
 // Preserve browser work against the preceding, identical source workbook.
 const key='rdmo-manual-clauses-v1:'+((fileHash==='155765-ef26b43d-2301171d'||fileHash==='586864-850ec393-61e5bf8b')?'180426-bab46780-c70d2348':fileHash);
 const imported=Object.create(null),changes=Object.create(null),invalid=[],importedCompletion=Object.create(null),completionChanges=Object.create(null);
 let lastExport='';
 const rawBook=XLSX.read(data.workbookBytes,{type:'array'});
 const wb=window.LanguageWorkbook.unpack(XLSX,rawBook);
 if(wb.Sheets.Clauses)for(const row of XLSX.utils.sheet_to_json(wb.Sheets.Clauses,{defval:''})){
  const r=decode(row);if(!r.clause_id||!valid(r,blockFor(r))||Object.hasOwn(imported,r.clause_id))invalid.push(r.clause_id);else imported[r.clause_id]=r;
 }
 for(const row of XLSX.utils.sheet_to_json(wb.Sheets.Index,{range:1,defval:''})){
  if(row.coding_completed_at_utc&&row.coding_completion_fingerprint)
   importedCompletion[row.source_id]={at:String(row.coding_completed_at_utc),signature:String(row.coding_completion_fingerprint)};
 }
 try{const stored=JSON.parse(localStorage.getItem(key)||'{}');
 lastExport=typeof stored.lastExport==='string'?stored.lastExport:'';
 for(const [k,v] of Object.entries(stored.completionChanges||{}))if(data.docs.some(d=>d.id===k)&&(v===null||(typeof v?.at==='string'&&typeof v?.signature==='string')))completionChanges[k]=v;
 for(const [k,v] of Object.entries(stored.changes||{})){
  if(v===null&&Object.hasOwn(imported,k))changes[k]=null;
  else if(v&&k===v.clause_id&&valid(v,blockFor(v)))changes[k]=decode(v);
 }}catch{}
 workspace={key,imported,changes,invalid,importedCompletion,completionChanges,lastExport,storageFailed:false};
 if(invalid.length)notice=invalid.length+' imported annotation(s) no longer match source text. Export blocked to prevent loss.';
 return workspace;
}
function all(){
 const w=ensure();return w?(w.rows||(w.rows=Object.values({...w.imported,...w.changes}).filter(Boolean).filter(r=>valid(r,blockFor(r))))):[];
}
function store(w){
 try{
  localStorage.setItem(w.key,JSON.stringify({changes:w.changes,completionChanges:w.completionChanges,lastExport:w.lastExport}));
  w.storageFailed=false;return true;
 }catch{w.storageFailed=true;notice='Browser storage failed; export before leaving.';return false;}
}
function persist(r,id=r?.clause_id){
 const w=ensure();if(!w||!id)return false;
 const source=r?.source_id||(w.changes[id]||w.imported[id])?.source_id;
 if(source&&(w.completionChanges[source]||w.importedCompletion[source]))w.completionChanges[source]=null;
 if(r===null&&!Object.hasOwn(w.imported,id))delete w.changes[id];else w.changes[id]=r;w.rows=null;
 const saved=store(w);updateWorkflowStatus();return saved;
}
const excluded=r=>r.boundary_review_status==='rejected';
const suggested=r=>r.coding_review_status==='suggested';
const primary=b=>!!b&&readingSourceScope(b)==='primary';
const eligible=r=>primary(blockFor(r));
const reviewedCode=r=>!excluded(r)&&r.coding_review_status==='coded'&&['human_original','human_accepted','human_edited'].includes(r.coding_provenance);
const coded=r=>eligible(r)&&reviewedCode(r);
const sourceRecords=id=>all().filter(r=>r.source_id===id&&eligible(r));
const scopeAnnotationCount=b=>all().filter(r=>r.source_id===b.source&&r.block_id===b.id&&reviewedCode(r)).length;
const activeSource=()=>readingRecords(state.region,state.year).sources[0]?.id;
const records=()=>sourceRecords(activeSource()).filter(r=>!excluded(r)).sort((a,b)=>(blockFor(a)?.source_order||0)-(blockFor(b)?.source_order||0)||a.start_offset-b.start_offset);
const own=(o,k)=>Object.hasOwn(o,k);
function sourceFingerprint(id,rs){
 // Bind confirmation to source text, ordering and the actual reviewed records.
 const doc=data.docs.find(d=>d.id===id);
 const blocks=data.clauses.filter(b=>b.source===id).map(b=>{
  const local=state.visitor.overrides[b.id];
  const v=local?.fingerprint==='workbook:'+(doc?.source_text_sha256||'legacy')+':'+b.id?local.values:{};
  return [b.id,String(v?.source_order??b.source_order??''),String(v?.paragraph_id??b.block_id??''),String(own(v||{},'corrected_text')?(v.corrected_text||b.original_text):b.text)];
 });
 const annotations=rs.slice().sort((a,b)=>a.clause_id.localeCompare(b.clause_id)).map(r=>headers.map(k=>r[k]??''));
 return hash(JSON.stringify(['codebook-v0.9',blocks,annotations]));
}
function pageProgress(id){
 const w=ensure(),rs=sourceRecords(id),done=rs.filter(coded).length,rejected=rs.filter(excluded).length,pending=rs.length-done-rejected;
 const mark=own(w.completionChanges,id)?w.completionChanges[id]:w.importedCompletion[id];
 const complete=!!mark&&rs.length>0&&pending===0&&!w.invalid.length&&mark.signature===sourceFingerprint(id,rs);
 return {id,done,rejected,pending,total:rs.length,complete,mark:complete?mark:null,status:complete?'complete':rs.some(r=>!suggested(r)||excluded(r))?'progress':'pending',canComplete:rs.length>0&&pending===0&&!w.invalid.length};
}
const pageLabels={complete:'Complete — researcher confirmed',progress:'In progress',pending:'Pending coding'};
function localDelta(){
 const w=ensure();if(!w)return {changed:false,signature:''};
 const edits=Object.entries(w.changes).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(w.imported[k]??null)).sort(([a],[b])=>a.localeCompare(b));
 const completion=Object.entries(w.completionChanges).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(w.importedCompletion[k]??null)).sort(([a],[b])=>a.localeCompare(b));
 const source=workbookRows().flatMap(r=>{
  const local=state.visitor.overrides[r.row_id];
  if(local?.fingerprint!==r.fingerprint)return [];
  const values=Object.entries(local.values||{}).filter(([k,v])=>String(r[k]??'')!==String(v??'')).sort(([a],[b])=>a.localeCompare(b));
  return values.length?[[r.row_id,values]]:[];
 }).sort(([a],[b])=>a.localeCompare(b));
 const changed=!!(edits.length||completion.length||source.length);
 return {changed,signature:hash(JSON.stringify([edits,completion,source]))};
}
function updateWorkflowStatus(){
 if(state.route!=='language'||!state.language)return;
 const w=ensure(),delta=localDelta(),menu=document.querySelector('.reading-workbook-details');
 if(menu){
  const summary=menu.querySelector('summary'),origin=data.origin==='imported'?'Imported':'GitHub';
  const mode=w.storageFailed?'storage-error':delta.changed?(w.lastExport===delta.signature?'exported':'dirty'):'baseline';
  const title={baseline:origin,dirty:'Local changes',exported:'Export started', 'storage-error':'Storage failed'}[mode];
  summary.dataset.workbookState=mode;
  summary.textContent='Workbook · '+title;
  summary.setAttribute('aria-label','Language workbook settings: '+title);
  let detail=menu.querySelector('.workbook-change-status');
  if(!detail){detail=document.createElement('p');detail.className='workbook-change-status';detail.setAttribute('role','status');menu.querySelector('strong')?.after(detail);}
  detail.dataset.workbookState=mode;
  detail.textContent=mode==='dirty'?'Unsaved to XLSX. Export to retain edits.':mode==='exported'?'Check your download. Not published.':mode==='storage-error'?'Storage failed. Export immediately.':'Using '+(origin==='Imported'?'imported':'GitHub')+' workbook.';
 }
 for(const button of document.querySelectorAll('.reading-date-strip [data-year]')){
  if(!enabled){delete button.dataset.pageStatus;button.removeAttribute('title');button.removeAttribute('aria-label');continue;}
  const doc=data.docs.find(d=>d.region===state.region&&d.year===Number(button.dataset.year));if(!doc)continue;
  const progress=pageProgress(doc.id);
  const description=button.dataset.year+' — '+pageLabels[progress.status]+'; '+progress.done+' coded, '+progress.rejected+' excluded, '+progress.pending+' awaiting review';
  button.dataset.pageStatus=progress.status;button.title=description;button.setAttribute('aria-label',description);
 }
 const strip=document.querySelector('.reading-date-strip');
 let legend=strip?.querySelector('.coding-progress-legend');
 if(enabled&&strip&&!legend){legend=document.createElement('div');legend.className='coding-progress-legend';legend.innerHTML='<span data-page-status="complete">Complete</span><span data-page-status="progress">In progress</span><span data-page-status="pending">Pending</span>';strip.append(legend);}
 else if(!enabled)legend?.remove();
}
function setPageCompletion(){
 const id=activeSource();if(!id||!enabled)return;
 const w=ensure(),progress=pageProgress(id);
 if(progress.complete){w.completionChanges[id]=null;notice='Page reopened for coding.';}
 else {
  if(!progress.canComplete){status('Review or exclude every remaining proposed boundary before confirming completion.');return;}
  if(!confirm('Confirm you have reviewed the complete source document, including text outside the proposed clauses, and resolved all eligible clauses?'))return;
  w.completionChanges[id]={at:new Date().toISOString(),signature:sourceFingerprint(id,sourceRecords(id))};
  notice='Page completion confirmed locally. Export the workbook to retain it.';
 }
 store(w);refresh(true);
}
function exportStarted(){
 const w=ensure();if(!w)return;
 w.lastExport=localDelta().signature;
 store(w);updateWorkflowStatus();
}
const current=()=>records().find(r=>r.clause_id===selected&&(enabled||coded(r)));
function rangeFor(b,a,z){
 if(!primary(b))return null;
 const t=txt(b);while(a<z&&/\s/.test(t[a]))a++;while(z>a&&/\s/.test(t[z-1]))z--;
 return a<z?{source_id:b.source,block_id:b.id,start_offset:a,end_offset:z,clause_text:t.slice(a,z),block_fingerprint:hash(t)}:null;
}
function makeClause(){
 if(!candidate||!eligible(candidate)||!valid(candidate,blockFor(candidate)))return;
 const r=all().find(r=>!excluded(r)&&r.block_id===candidate.block_id&&r.source_id===candidate.source_id&&r.start_offset===candidate.start_offset&&r.end_offset===candidate.end_offset);
 if(r)selected=r.clause_id;else{
  const fresh={...candidate,clause_id:candidate.block_id+':'+candidate.start_offset+':'+candidate.end_offset,process_type:'',process:'',process_start:null,process_end:null,participants:[],voice:'',institutional_priority:[],represented_beneficiary:[],coding_provenance:'',coding_review_status:'draft',coding_review_note:'',boundary_provenance:'human_original',boundary_review_status:'selected'};
  persist(fresh);selected=fresh.clause_id;
 }
 candidate=null;getSelection()?.removeAllRanges();notice='';refresh(true);focusEditor();
}
const dimensions=[
 ['represented_beneficiary','Represented beneficiaries','Beneficiaries and social groups','Beneficiaries'],
 ['institutional_priority','Institutional priorities','Institutional priorities','Priorities'],
 ['process_type','Processes','Process types','Processes'],
 ['agency','Material actors','Beneficiaries and social groups','Actors']
];
const hues={material:'#479782',relational:'#a58bc5',verbal:'#ca9250',behavioural:'#7d97bf',mental:'#d081a5',existential:'#9aa55e',
 tourism_industry:'#bd884d',rdmo:'#519888',residents_communities:'#7297c3',destination_region:'#477d9c',members:'#ac89bd',visitors_travellers:'#aa9d48',indigenous_peoples_nations:'#c47763',government:'#73838f',non_social:'#89965d',
 destination_marketing:'#479782',economic_development:'#bc884b',industry_development:'#a58bc5',community_development:'#7297c3',environmental_stewardship:'#769954',indigenous_tourism:'#c47763',coordination_partnerships:'#ac89bd',
 organizational_governance_accountability:'#7e8eaf',resource_acquisition_management:'#b19255',organizational_development_administration:'#8d81a5',general_stewardship:'#5a9290',social_equity_inclusion:'#b875a0',indigenous_self_determination_reconciliation:'#b96d60',natural_environment_wildlife:'#69975d',current_future_generations:'#927fba',
 not_expressed:'#9a9f91',unclear:'#9a9f91',other:'#89928e'};
const hue=k=>hues[k]||'#7f9285';
function categories(r,k){
 if(k==='agency')return [...new Set(r.participants.filter(p=>p.role==='actor'&&p.group).map(p=>p.group))];
 return [...new Set((Array.isArray(r[k])?r[k]:[r[k]]).filter(Boolean))];
}
function ink(keys){return colourInk(keys.map(hue));}
function colourInk(cs){
 if(!cs.length)return '';
 if(cs.length===1)return 'background-color:'+cs[0]+'55';
 return 'background-image:linear-gradient(to bottom,'+cs.map((c,i)=>c+'55 '+100*i/cs.length+'% '+100*(i+1)/cs.length+'%').join(',')+')';
}
// Reuse the stored grammatical spans; never infer a role from neighbouring words.
const participantHues={actor:'#589e83',goal:'#d3a05d',recipient:'#6c9dc6',client:'#c78380',
 carrier:'#589e83',attribute:'#d3a05d',token:'#589e83',value:'#d3a05d',
 senser:'#589e83',phenomenon:'#d3a05d',sayer:'#589e83',receiver:'#6c9dc6',verbiage:'#d3a05d',target:'#c78380',
 behaver:'#589e83',behaviour:'#d3a05d',existent:'#589e83',scope:'#d3a05d',range:'#d3a05d'};
const roleHue=role=>participantHues[role]||'#829a88';
function grammaticalSpans(r){
 const spans=[],t=r.clause_text;
 const add=(start,end,title,colour,kind)=>{
  if(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=t.length&&start<end)
   spans.push({start:r.start_offset+start,end:r.start_offset+end,title,colour,kind});
 };
 add(r.process_start,r.process_end,'Process · '+label('Process types',r.process_type),hue(r.process_type),'process');
 for(const item of r.participants)if(item.presence==='explicit')
  add(item.start,item.end,label('Participant roles',item.role),roleHue(item.role),'participant');
 return spans;
}
// A source block may contain a list which is part of one grammatical clause.
// The workbook stores item starts, not replacement text; DOM text and UTF-16
// offsets remain identical, including the original spaces between list items.
function inlineListStarts(b,t,start,end){
 if(start!==0||end!==t.length||!String(b.list_marker||'').startsWith('inline-bullets:'))return [];
 const marker=String(b.list_marker);
 if(!/^inline-bullets:\d+(?:,\d+)+$/.test(marker))return [];
 const starts=marker.slice('inline-bullets:'.length).split(',').map(Number);
 if(starts.length>100||!t.slice(0,starts[0]).trimEnd().endsWith(':'))return [];
 if(!starts.every((x,i)=>Number.isInteger(x)&&x>0&&x<t.length&&/\s/.test(t[x-1])&&!/\s/.test(t[x])&&(i===0||x>starts[i-1])))return [];
 return starts;
}
function blockMarkup(b,visible){
 if(!primary(b))return esc(visible);
 const t=txt(b),start=t.indexOf(visible);if(start<0)return esc(visible);
 const end=start+visible.length,rs=all().filter(r=>r.block_id===b.id&&r.source_id===b.source&&!excluded(r)&&(enabled||coded(r)));
 const limit=x=>Math.max(start,Math.min(end,x));
 const selectedRecord=!enabled?rs.find(r=>r.clause_id===selected&&coded(r)):null;
 const grammar=selectedRecord?grammaticalSpans(selectedRecord):[];
 const endpoints=r=>[r.start_offset,r.end_offset,...(!enabled&&coded(r)&&lens==='process_type'&&Number.isInteger(r.process_start)&&Number.isInteger(r.process_end)?[r.start_offset+r.process_start,r.start_offset+r.process_end]:[]),...(r===selectedRecord?grammar.flatMap(x=>[x.start,x.end]):[])];
 const listStarts=inlineListStarts(b,t,start,end);
 const pts=[...new Set([start,end,...listStarts,...rs.flatMap(r=>endpoints(r).map(limit))])].sort((a,b)=>a-b);
 let out='';
 for(let i=0;i<pts.length-1;i++){
  const a=pts[i],z=pts[i+1],cover=rs.filter(r=>r.start_offset<=a&&r.end_offset>=z),pick=cover.find(r=>r.clause_id===selected);
  if(listStarts.includes(a))out+=a===listStarts[0]?'<span class="reading-inline-list" role="list" aria-label="Tourism products"><span role="listitem">':'</span><span role="listitem">';
  const matching=lensFilter?cover.filter(r=>categories(r,lens).includes(lensFilter)):cover;
  const r=pick||matching.slice().sort((x,y)=>(x.end_offset-x.start_offset)-(y.end_offset-y.start_offset))[0]||cover.slice().sort((x,y)=>(x.end_offset-x.start_offset)-(y.end_offset-y.start_offset))[0];
  let keys=[];
  if(r&&!enabled&&!selected&&coded(r)){
   const inProcess=lens!=='process_type'||(Number.isInteger(r.process_start)&&Number.isInteger(r.process_end)&&a>=r.start_offset+r.process_start&&z<=r.start_offset+r.process_end);
   if(inProcess)keys=categories(r,lens).filter(k=>!lensFilter||k===lensFilter);
  }
  const selectedReading=!!pick&&!enabled,marks=selectedReading?grammar.filter(x=>x.start<=a&&x.end>=z):[];
  const style=selectedReading?colourInk([...new Set(marks.map(m=>m.colour))]):ink(keys),words=esc(t.slice(a,z));
  if(r){
   const description=selectedReading?marks.map(m=>m.title).join(' · '):keys.map(k=>label(dimensions.find(d=>d[0]===lens)?.[2],k)).join(', ');
   const selection=pick?(enabled?' manual-selected reading-highlight--'+esc(entry('Process types',r.process_type)?r.process_type:'other'):' manual-selected selected-grammar'+(marks.length?' grammar-mark':' grammar-context')):'';
   out+='<span role="button" tabindex="0" class="manual-annotation'+(suggested(r)?' manual-suggestion':'')+selection+(style&&!selectedReading?' lens-mark':'')+'" data-manual-clause="'+esc(r.clause_id)+'" aria-pressed="'+!!pick+'"'+(style?' style="'+esc(style)+'"':'')+(description?' title="'+esc(description)+'" aria-label="'+esc(t.slice(a,z)+' · '+description)+'"':'')+(marks.length?' data-grammar="'+esc(marks.map(m=>m.kind).join(' '))+'"':'')+'>'+words+'</span>';
  }else out+=words;
 }
 if(listStarts.length)out+='</span></span>';
 return '<span class="manual-source-block" data-source-block="'+esc(b.id)+'" data-base-offset="'+start+'"'+(enabled?' tabindex="0" aria-label="Source block. Select text, or press Enter to choose a clause."':'')+'>'+out+'</span>';
}
function lensToolbar(){
 const header=document.querySelector('.reading-language .reading-about>header');if(!header)return;
 let bar=header.parentElement.querySelector('.manual-lens-toolbar');
 if(enabled||!records().some(coded)){bar?.remove();return;}
 if(!bar){bar=document.createElement('div');bar.className='manual-lens-toolbar';header.after(bar);}
 const r=current(),dim=dimensions.find(d=>d[0]===lens),countsFor=dim?counts(records(),lens):{};
 const selectedLegend=r?Array.from(new Map(grammaticalSpans(r).map(x=>[x.title,x])).values()):[];
 bar.innerHTML='<div class="manual-lens-buttons" role="group" aria-label="Source annotation lens">'+dimensions.map(([id,,,name])=>'<button type="button" data-manual-lens="'+id+'" aria-pressed="'+(lens===id)+'">'+name+'</button>').join('')+'</div>'+
 (r?'<div class="manual-lens-legend selected-grammar-legend" aria-label="Selected clause structure">'+selectedLegend.map(x=>'<span><i aria-hidden="true" style="background:'+x.colour+'"></i>'+esc(x.title)+'</span>').join('')+'<button type="button" data-manual-action="overview">Clear selection</button></div>':dim?'<div class="manual-lens-legend" aria-label="Colour legend">'+Object.keys(countsFor).map(k=>'<button type="button" data-manual-filter="'+esc(k)+'" data-manual-dimension="'+lens+'" aria-pressed="'+(lensFilter===k)+'"><i style="background:'+hue(k)+'"></i>'+esc(label(dim[2],k))+'</button>').join('')+(lensFilter?'<button type="button" data-manual-clear>Clear filter</button>':'')+'</div>':'');
}
function updateButtons(){document.querySelectorAll('[data-manual-action="use"]').forEach(b=>{b.disabled=!candidate;b.textContent=candidate?'Code selected text':'Select text to code';});}
function capture(){
 if(!enabled||state.route!=='language'||state.languageMode!=='analysis')return;
 const s=getSelection();if(!s||s.isCollapsed||!s.rangeCount)return;
 const r=s.getRangeAt(0),node=n=>n.nodeType===1?n:n.parentElement,a=node(r.startContainer)?.closest('[data-source-block]'),z=node(r.endContainer)?.closest('[data-source-block]');
 if(!a||a!==z||!a.closest('.reading-about')){if(a||z){candidate=null;updateButtons();}return;}
 const b=data.clauses.find(b=>b.id===a.dataset.sourceBlock),pre=document.createRange();if(!b)return;
 pre.selectNodeContents(a);pre.setEnd(r.startContainer,r.startOffset);const x=Number(a.dataset.baseOffset)+pre.toString().length;
 pre.setEnd(r.endContainer,r.endOffset);candidate=rangeFor(b,x,Number(a.dataset.baseOffset)+pre.toString().length);updateButtons();
}function tip(s,k,id=''){
 return '<button type="button" class="manual-help" data-manual-help="'+esc(s)+'" data-key="'+esc(k)+'" data-select="'+esc(id)+'" aria-expanded="false" aria-label="Explain '+esc(label(s,k))+'">?</button>';
}
const helpArea=()=>'<div class="manual-tip" popover="manual" hidden tabindex="0" role="region" aria-label="Coding guidance"></div>';
// Recognition cues supplement the canonical codebook. They never assign or change a code.
const GUIDE_FIELDS={
 process_type:['Process type','What kind of happening, thought, relationship or communication does the verb express?'],
 process:['Process','Select the exact verb phrase, including relevant auxiliaries. Exclude its participants.'],
 participants:['Participants','Who or what takes part in this process? Assign the grammatical role before the social group.'],
 voice:['Voice','Does the Actor perform the action, or is the affected participant placed first?'],
 institutional_priority:['Institutional priority','What objective or area of work is expressed by this process?'],
 represented_beneficiary:['Represented beneficiary','Who or what is represented as benefiting, rather than merely mentioned?'],
 presence:['Participant presence','Explicit words occur here; implicit participants are recoverable; omitted participants are unknown.'],
 actor_group:['Actor group','Classify the actual Actor. A strategy, event or abstract idea is normally Non-social Actor.'],
 boundary:['Clause boundary','Isolate one distinct process. Overlap only for an embedded interruption; record why.'],
 note:['Evidence note','Explain contextual recovery, uncertainty, necessary overlap or why Other is needed.']
};
const GUIDE_CUES={
 'Process types':{
 material:['Doing or happening?','Develop, support, create, change. Compare Mental when the verb expresses an intention rather than action.'],
 mental:['Thinking, wanting, feeling or perceiving?','Believe, aim, value, recognize. Separate eligible actions expressed in a projected or dependent clause.'],
 relational:['Being, having or becoming?','Be, become, have. Compare Existential when the clause simply presents existence.'],
 verbal:['Saying or communicating?','Announce, inform, report. Identify the Sayer, communication and recipient if expressed.'],
 behavioural:['Physiological or psychological behaviour?','Watch, listen, laugh. Routine institutional work is not behavioural merely because people perform it.'],
 existential:['Is something presented as existing?','There is / there are. The Existent is what exists, not the word there.'],
 unclear:['Is more context needed?','Use Unclear rather than guessing from a verb alone.']
 },
 'Participant roles':{
 actor:['Who or what performs the action?','An abstract entity can act grammatically; classify it as Non-social Actor.'],
 goal:['Who or what is affected or acted upon?','“We develop a plan” — a plan. Contrast Scope: the extent or kind of action.'],
 recipient:['Who receives a transferred good, service or benefit?','“We give members grants” — members. A funding source is not a Recipient.'],
 client:['For whom is the action performed?','“We prepare materials for operators” — operators.'],
 scope:['What specifies the action without being affected?','“We conduct a survey” — a survey. Contrast Goal for an affected entity.'],
 senser:['Who thinks, wants, feels or perceives?','A pronoun is explicit even when its referent occurs elsewhere.'],
 phenomenon:['What is thought, wanted, felt or perceived?','A projected action may be separately coded under the clause boundary rules.'],
 carrier:['What is described?','“Our region is diverse” — Our region.'],
 attribute:['What quality, class or status is assigned?','“Our region is diverse” — diverse.'],
 token:['What is being identified?','“Our mission is promotion” — Our mission.'],
 value:['What supplies the identifying meaning?','“Our mission is promotion” — promotion.'],
 possessor:['Who or what has something?','“It has members” — It.'],
 possessed:['What is possessed?','“It has members” — members.'],
 sayer:['Who or what communicates?','“We announce programs” — We.'],
 receiver:['Who receives the communication?','“We inform members” — members.'],
 verbiage:['What is communicated?','“We announce programs” — programs.'],
 target:['Who or what is addressed by a directed verbal action?','“We thank operators” — operators.'],
 behaver:['Who performs the behaviour?','“Visitors watch the parade” — Visitors.'],
 behaviour:['What behaviour is expressed by an additional participant?','“Visitors breathe a sigh of relief” — a sigh of relief.'],
 existent:['What exists?','“There are visitor centres” — visitor centres.'],
 other_role:['Does no defined role fit?','Explain the specific role in the evidence note.'],
 unclear_role:['Is the role genuinely uncertain?','Compare the applicable roles and note the uncertainty.']
 },
 'Voice':{
 active:['Does the subject perform the process?','“We develop programs.” An implicit Actor can also occur in an active clause.'],
 passive:['Is the subject affected by the process?','“Programs are developed.” Check for an expressed, recoverable or omitted Actor.'],
 not_applicable:['Is the active/passive distinction inapplicable?','Project convention for relational and existential processes.'],
 unclear:['Does the wording leave voice uncertain?','Review auxiliaries and grammatical participants.']
 },
 'Institutional priorities':{
 destination_marketing:['Is the objective promotion or attracting/retaining visitors?','Contrast Economic development: spending, revenue or employment.'],
 economic_development:['Is the stated objective economic activity or growth?','Contrast Social equity and inclusion when the concern is equitable distribution.'],
 industry_development:['Does the work support tourism enterprises or industry capacity?','Contrast Organizational development and administration: the RDMO’s own capacity.'],
 community_development:['Does the objective improve community well-being or capacity?','A community mentioned as a location is not sufficient.'],
 environmental_stewardship:['Is an environmental protection or restoration objective specified?','Contrast General stewardship when the object of stewardship is unspecified.'],
 indigenous_tourism:['Does the objective support Indigenous-led tourism?','Contrast Indigenous self-determination and reconciliation: authority, rights or protocols.'],
 coordination_partnerships:['Is collaboration or coordination itself expressed?','Receipt of funding alone is Resource acquisition and management, not necessarily partnership.'],
 organizational_governance_accountability:['Is governance, oversight, ethical decision-making or accountability expressed?','Contrast routine program administration.'],
 resource_acquisition_management:['Is securing, allocating or managing resources expressed?','Receipt of funding alone does not establish collaboration.'],
 organizational_development_administration:['Is the RDMO’s own capacity or program administration expressed?','Do not add merely because the RDMO performs another substantive activity.'],
 general_stewardship:['Is stewardship expressed without a specific objective?','Use the specific priority when environmental, community or economic work is stated.'],
 social_equity_inclusion:['Is inequity, inclusion or a barrier to participation addressed?','Economic equity is distinct from aggregate economic growth.'],
 indigenous_self_determination_reconciliation:['Are Indigenous rights, authority, reconciliation or protocols expressed?','Do not equate self-determination with Indigenous tourism enterprise support.'],
 other:['Is the expressed objective outside every defined category?','Explain the residual priority in the evidence note.'],
 not_expressed:['Is no objective or area of work expressed?','Do not infer likely downstream consequences.'],
 unclear:['Is an objective expressed but difficult to classify?','Record the uncertainty rather than treating it as absent.']
 },
 'Beneficiaries and social groups':{
 tourism_industry:['Are tourism businesses or operators the relevant group?','A mention of tourism activity alone does not establish an industry beneficiary.'],
 members:['Is the group identified through organizational membership?','Do not substitute businesses for members without source support.'],
 residents_communities:['Are local people or communities represented as benefiting?','Contrast Destination / region: the place or destination brand itself.'],
 destination_region:['Is the place or destination brand itself represented as benefiting?','“We strengthen the region’s competitiveness” qualifies; “We attract visitors to the region” alone does not. Beneficiary only.'],
 visitors_travellers:['Are visitors or travellers the relevant group?','Attracting visitors does not automatically imply a benefit to them.'],
 indigenous_peoples_nations:['Are Indigenous peoples, communities or Nations the relevant group?','Do not infer a group solely from a reference to Indigenous tourism.'],
 government:['Is the group a government or public-sector authority?','Funding from government alone does not make government a beneficiary.'],
 rdmo:['Is the regional organization itself the relevant group?','Owning or administering a program alone does not make the RDMO a beneficiary.'],
 natural_environment_wildlife:['Is nature, habitat or wildlife represented as benefiting?','Distinct from a place or destination brand. Beneficiary only; use Non-social Actor for an inanimate Actor.'],
 current_future_generations:['Are present or future generations explicitly represented as benefiting?','A long-term objective alone does not establish this group.'],
 other:['Is an identified group outside the defined categories?','Explain the residual identity in the evidence note.'],
 not_expressed:['Is no beneficiary identifiable?','A grammatical participant or location is not automatically a beneficiary.'],
 non_social:['Is the actual Actor an object, event or abstract concept?','“Feedback drives change” — feedback. Actor only, never a beneficiary.'],
 unclear:['Is the group or its role genuinely ambiguous?','“Stakeholders” may not identify a specific group.']
 }
};
function guideContext(el){
 if(!el)return null;
 const id=el.id||'',k=el.dataset?.manualField||el.dataset?.manualAdd;
 if(el.dataset?.manualHelp){
  const section=el.dataset.manualHelp,key=el.dataset.key,sel=el.dataset.select,control=sel&&document.getElementById(sel);
  const field=sel==='manual-actor-group'?'actor_group':sel==='manual-role'?'participants':section==='Coding fields'?key:section==='Institutional priorities'?'institutional_priority':section==='Beneficiaries and social groups'?'represented_beneficiary':key;
  const sub=sel==='manual-role'?'Participant roles':sel==='manual-actor-group'?'Beneficiaries and social groups':sections[key];
  return {field,section:sub||section,key:sub?(control?.value||''):section==='Coding fields'?'':key,control};
 }
 if(k&&GUIDE_FIELDS[k])return {field:k,section:sections[k],key:el.value,control:el};
 if(id==='manual-role')return {field:'participants',section:'Participant roles',key:el.value,control:el};
 if(id==='manual-presence'||id==='manual-implicit')return {field:'presence'};
 if(id==='manual-actor-group')return {field:'actor_group',section:'Beneficiaries and social groups',key:el.value,control:el};
 if(id==='manual-process'||el.dataset?.manualAction==='process'||id==='manual-evidence')return {field:'process'};
 if(el.dataset?.manualAction==='adjust'||id==='manual-block-selector')return {field:'boundary'};
 if(id==='manual-note')return {field:'note'};
 if(el.dataset?.manualAction==='participant')return {field:'participants'};
 return null;
}
function guideInfo(ctx){
 const field=GUIDE_FIELDS[ctx?.field]||['Coding guide','Choose the process, select its exact words, then identify participants and purpose.'];
 const choice=ctx?.section&&ctx.key&&entry(ctx.section,ctx.key),cue=choice&&GUIDE_CUES[ctx.section]?.[ctx.key];
 return {title:choice?.label||field[0],question:cue?.[0]||field[1],contrast:cue?.[1]||'',definition:choice?.tip||''};
}
const wideGuide=()=>matchMedia('(min-width:1280px)').matches;
function renderGuideContext(ctx){
 if(!ctx)return;
 const info=guideInfo(ctx);
 const pane=document.querySelector('.coding-guide-panel');
 if(pane){
  pane.querySelector('.guide-current-title').textContent=info.title;
  const content=pane.querySelector('.guide-content');
  content.innerHTML=guideDetails(ctx);
  pane.querySelector('.reading-scroll').scrollTop=0;
  return;
 }
 const line=document.querySelector('.manual-guide');if(!line)return;
 line.querySelector('strong').textContent=info.title+': ';
 line.querySelector('span').textContent=info.question;
}
function syncGuidePanel(){
 const layout=document.querySelector('.reading-language'),panels=layout?.querySelector('.reading-panels');
 if(!panels)return;
 const show=enabled&&wideGuide();
 layout.classList.toggle('coding-guide-layout',show);
 let pane=panels.querySelector('.coding-guide-panel');
 if(!show){pane?.remove();return;}
 if(!pane){
  pane=document.createElement('aside');pane.className='reading-card coding-guide-panel';pane.id='coding-guide-panel';pane.setAttribute('aria-label','Coding assistance');
  pane.innerHTML='<header><h2>Coding assistance</h2><span>v0.9</span></header><div class="reading-scroll"><p class="guide-context-label">Current field</p><h3 class="guide-current-title">Clause boundary</h3><div class="guide-content"></div></div>';
  panels.append(pane);
 }
 // Keep the title on one line in the workspace without altering the public title.
 const br=layout.querySelector('.reading-heading .page-title br');
 if(br&&!br.previousSibling?.textContent.endsWith(' '))br.before(document.createTextNode(' '));
 for(const b of layout.querySelectorAll('[data-manual-help]'))b.setAttribute('aria-controls','coding-guide-panel');
 const r=current(),control=document.getElementById('manual-process-type');
 renderGuideContext(r&&control?{field:'process_type',section:'Process types',key:r.process_type,control}:{field:'boundary'});
}
function updateCodingGuide(el){
 const ctx=guideContext(el);
 if(ctx)renderGuideContext(ctx);
}

// Fictional teaching examples, not annotations of the research corpus.
// Participants use the exact source words, except explicitly marked recoverable/omitted roles.
const GUIDE_EXAMPLES=[
 ['material','We attract visitors to the region.','attract','active',[['actor','We','rdmo'],['goal','visitors']],'destination_marketing','not_expressed','The region is a destination of movement; neither residents nor the place is necessarily represented as benefiting.'],
 ['material','Tourism revenue supports local jobs.','supports','active',[['actor','Tourism revenue','non_social'],['goal','local jobs']],'economic_development','not_expressed','Revenue is a Non-social Actor; do not substitute businesses or government.'],
 ['material','We train tourism operators.','train','active',[['actor','We','rdmo'],['goal','tourism operators']],'industry_development','tourism_industry','The training is directed to the operators.'],
 ['material','We give members grants.','give','active',[['actor','We','rdmo'],['recipient','members'],['goal','grants']],'resource_acquisition_management','members','Membership, not industry identity, is the stated relationship.'],
 ['material','We prepare marketing materials for operators.','prepare','active',[['actor','We','rdmo'],['goal','marketing materials'],['client','operators']],'industry_development','tourism_industry','The Client is the group for whom the materials are prepared.'],
 ['material','We conduct a tourism survey.','conduct','active',[['actor','We','rdmo'],['scope','a tourism survey']],'not_expressed','not_expressed','The survey specifies the action; its intended objective is not stated.'],
 ['material','We improve residents’ quality of life.','improve','active',[['actor','We','rdmo'],['goal','residents’ quality of life']],'community_development','residents_communities','The benefit is explicit.'],
 ['material','We restore wildlife habitat.','restore','active',[['actor','We','rdmo'],['goal','wildlife habitat']],'environmental_stewardship','natural_environment_wildlife','The habitat is a Goal and its protection expresses an environmental benefit.'],
 ['material','We support Indigenous-led tourism enterprises.','support','active',[['actor','We','rdmo'],['goal','Indigenous-led tourism enterprises']],'indigenous_tourism','tourism_industry','The stated beneficiaries are enterprises; this alone does not establish a benefit for all Indigenous peoples.'],
 ['material','We support First Nations’ authority over tourism protocols.','support','active',[['actor','We','rdmo'],['goal','First Nations’ authority over tourism protocols']],'indigenous_self_determination_reconciliation','indigenous_peoples_nations','Authority and protocols distinguish this from enterprise support.'],
 ['material','We work with local tourism associations.','work','active',[['actor','We','rdmo']],'coordination_partnerships','not_expressed','With local tourism associations describes accompaniment; partnership does not establish a beneficiary.'],
 ['verbal','We announce our annual decisions publicly.','announce','active',[['sayer','We'],['verbiage','our annual decisions']],'organizational_governance_accountability','not_expressed','Public reporting expresses transparency.'],
 ['material','We administer regional programs.','administer','active',[['actor','We','rdmo'],['goal','regional programs']],'organizational_development_administration','not_expressed','Administration is explicitly expressed; ownership alone would not identify a beneficiary.'],
 ['material','We uphold stewardship values.','uphold','active',[['actor','We','rdmo'],['goal','stewardship values']],'general_stewardship','not_expressed','No specific environmental or community objective is identified.'],
 ['material','We reduce barriers for low-income residents.','reduce','active',[['actor','We','rdmo'],['goal','barriers'],['client','low-income residents']],'social_equity_inclusion','residents_communities','The clause identifies barriers and the group affected.'],
 ['material','We provide municipalities with tourism data.','provide','active',[['actor','We','rdmo'],['recipient','municipalities'],['goal','tourism data']],'not_expressed','government','A service is directed to a public-sector group; its ultimate purpose is not stated.'],
 ['material','Our campaign strengthens the destination brand.','strengthens','active',[['actor','Our campaign','non_social'],['goal','the destination brand']],'destination_marketing','destination_region','The destination brand is explicitly improved; this does not establish benefit to residents.'],
 ['material','The program strengthens our association.','strengthens','active',[['actor','The program','non_social'],['goal','our association']],'organizational_development_administration','rdmo','The program acts grammatically; the organization is the represented beneficiary.'],
 ['material','We provide travel advice to visitors.','provide','active',[['actor','We','rdmo'],['goal','travel advice'],['recipient','visitors']],'not_expressed','visitors_travellers','The recipients are explicit; do not infer a broader priority.'],
 ['material','We conserve natural resources for future generations.','conserve','active',[['actor','We','rdmo'],['goal','natural resources'],['client','future generations']],'environmental_stewardship','current_future_generations;natural_environment_wildlife','Both the protection of resources and the intergenerational purpose are explicit.'],
 ['mental','We value community partnerships.','value','active',[['senser','We'],['phenomenon','community partnerships']],'coordination_partnerships','not_expressed','The clause represents an attitude toward partnerships, not an accomplished collaboration.'],
 ['relational','We are one of three associations.','are','not_applicable',[['carrier','We'],['attribute','one of three associations']],'not_expressed','not_expressed','Keep the meaningful quantifier in the Attribute.'],
 ['relational','Our mission is destination promotion.','is','not_applicable',[['token','Our mission'],['value','destination promotion']],'destination_marketing','not_expressed','The identifying Value supplies the mission’s content.'],
 ['relational','Our association has 200 members.','has','not_applicable',[['possessor','Our association'],['possessed','200 members']],'not_expressed','not_expressed','Membership alone does not express a benefit.'],
 ['verbal','We inform members about changes.','inform','active',[['sayer','We'],['receiver','members']],'not_expressed','members','The topic is about changes; members receive the information.'],
 ['verbal','We thank local tourism operators.','thank','active',[['sayer','We'],['target','local tourism operators']],'not_expressed','not_expressed','Recognition is not necessarily a benefit or service.'],
 ['behavioural','Visitors breathe a sigh of relief.','breathe','active',[['behaver','Visitors'],['behaviour','a sigh of relief']],'not_expressed','not_expressed','An observable response, not a routine institutional activity.'],
 ['existential','There are five visitor centres in the region.','are','not_applicable',[['existent','five visitor centres']],'not_expressed','not_expressed','There is not a participant; in the region is a circumstance.'],
 ['material','We preserve historic artifacts.','preserve','active',[['actor','We','rdmo'],['goal','historic artifacts']],'other','not_expressed','Evidence note: heritage preservation is not covered by the defined priorities in this example.'],
 ['material','Our campaign supports local charities.','supports','active',[['actor','Our campaign','non_social'],['goal','local charities']],'unclear','other','Evidence note: the recipient is charities, not an established beneficiary category; the nature of support is unspecified.'],
 ['material','We support stakeholders.','support','active',[['actor','We','rdmo'],['goal','stakeholders']],'unclear','unclear','Support is expressed, but the objective and identity of the supported group are unspecified.'],
 ['material','Tourism operators are trained.','are trained','passive',[['goal','Tourism operators'],['actor','omitted — identity unknown','']],'industry_development','tourism_industry','The Actor is omitted; do not infer the RDMO from the topic alone.'],
 ['material','to train operators','to train','active',[['actor','implicit — We (RDMO)','rdmo'],['goal','operators']],'industry_development','tourism_industry','Context: “We intend to train operators.” The non-finite process is separate from intend; the Actor is recoverable from its immediate context.'],
 ['material','We appoint Lee chair.','appoint','active',[['actor','We','rdmo'],['goal','Lee'],['other_role','chair']],'organizational_governance_accountability','not_expressed','Review case: chair is a resultative role complement, not another Goal. Other requires an explanatory evidence note.'],
 ['material','We support development.','support','active',[['actor','We','rdmo'],['unclear_role','development']],'unclear','not_expressed','Review case: inspect surrounding wording before resolving Goal versus Scope or the kind of development.'],
 ['unclear','We see opportunities.','see','active',[['unclear_role','We'],['unclear_role','opportunities']],'unclear','not_expressed','Review case: determine whether see denotes perception or recognition in context before finalizing roles.'],
 ['unclear','Our work is supported.','is supported','unclear',[['unclear_role','Our work']],'unclear','unclear','Review case: context may distinguish a passive action from a description of support; do not guess the agent.'],
 ['material','Members develop services for visitors.','develop','active',[['actor','Members','members'],['goal','services'],['client','visitors']],'not_expressed','visitors_travellers','The Actor is identified through membership.'],
 ['material','Residents restore local trails.','restore','active',[['actor','Residents','residents_communities'],['goal','local trails']],'unclear','not_expressed','The actor is residents; the purpose of trail restoration is not stated.'],
 ['material','Visitors fund wildlife conservation.','fund','active',[['actor','Visitors','visitors_travellers'],['goal','wildlife conservation']],'resource_acquisition_management;environmental_stewardship','natural_environment_wildlife','Visitors act; wildlife is the explicitly protected beneficiary.'],
 ['material','First Nations set their own tourism protocols.','set','active',[['actor','First Nations','indigenous_peoples_nations'],['goal','their own tourism protocols']],'indigenous_self_determination_reconciliation','indigenous_peoples_nations','The wording establishes control over their own protocols.'],
 ['material','Municipalities allocate tourism funding.','allocate','active',[['actor','Municipalities','government'],['goal','tourism funding']],'resource_acquisition_management','not_expressed','The funding authority is the Actor, not automatically a beneficiary.'],
 ['material','Tourism operators create visitor services.','create','active',[['actor','Tourism operators','tourism_industry'],['goal','visitor services']],'not_expressed','visitors_travellers','The service is directed to visitors.'],
 ['material','Future generations will shape tourism policy.','will shape','active',[['actor','Future generations','current_future_generations'],['goal','tourism policy']],'organizational_governance_accountability','not_expressed','Fictional future-oriented statement; agency is not itself a benefit.'],
 ['material','A local charity organizes a fundraising event.','organizes','active',[['actor','A local charity','other'],['goal','a fundraising event']],'resource_acquisition_management','not_expressed','Evidence note: the Actor is a charity, outside the specified social groups.']
];
function workedExamples(ctx){
 const key=ctx?.key,field=ctx?.field;
 const has=(value)=>String(value).split(';').includes(key);
 const matches=GUIDE_EXAMPLES.filter(([type,clause,process,voice,parts,priority,beneficiary,note])=>{
  if(field==='process_type')return !key||type===key;
  if(field==='voice')return !key||voice===key;
  if(field==='participants')return !key||parts.some(p=>p[0]===key);
  if(field==='actor_group')return parts.some(p=>p[0]==='actor'&&p[2]&&(!key||p[2]===key));
  if(field==='institutional_priority')return !key||has(priority);
  if(field==='represented_beneficiary')return !key||has(beneficiary);
  if(field==='presence'||field==='boundary')return note.startsWith('Context:')||parts.some(p=>/^(implicit|omitted)/.test(p[1]));
  if(field==='note')return /^(Evidence note|Review case|Context):/.test(note);
  return true;
 });
 const list=(section,values)=>String(values).split(';').map(v=>label(section,v)).join('; ');
 if(!matches.length)return '';
 return '<section class="guide-worked-examples"><h4>Worked examples</h4><p>Fictional practice clauses; not corpus evidence. “We” refers to an RDMO in these examples.</p>'+matches.map(([type,clause,process,voice,parts,priority,beneficiary,note],i)=>
  '<details class="guide-worked-example"'+(i===0?' open':'')+'><summary>'+esc('“'+clause+'”')+'</summary><dl>'+
  '<dt>Process type</dt><dd>'+esc(label('Process types',type))+'</dd>'+
  '<dt>Process</dt><dd>'+esc(process)+'</dd>'+
  '<dt>Participants</dt><dd>'+parts.map(([role,words,group])=>'<div>'+esc(label('Participant roles',role)+': '+words+(group?' ('+label('Beneficiaries and social groups',group)+')':''))+'</div>').join('')+'</dd>'+
  '<dt>Voice</dt><dd>'+esc(label('Voice',voice))+'</dd>'+
  '<dt>Institutional priority</dt><dd>'+esc(list('Institutional priorities',priority))+'</dd>'+
  '<dt>Represented beneficiary</dt><dd>'+esc(list('Beneficiaries and social groups',beneficiary))+'</dd></dl><p>'+esc(note)+'</p></details>').join('')+'</section>';
}
function guideDetails(ctx){
 const info=guideInfo(ctx);
 const item=(title,body)=>'<div class="guide-example"><b>'+esc(title)+'</b><span>'+esc(body)+'</span></div>';
 let out='<div class="guide-question">'+esc(info.question)+'</div>';
 if(info.definition)out+=item('Codebook',info.definition);
 if(info.contrast)out+=item('Distinguish',info.contrast);
 if(!ctx.key&&ctx.section&&GUIDE_CUES[ctx.section]){
  const allowed=ctx.control?.tagName==='SELECT'?new Set([...ctx.control.options].map(o=>o.value)):null;
  out+=Object.entries(GUIDE_CUES[ctx.section]).filter(([id])=>entry(ctx.section,id)&&(!allowed||allowed.has(id))).map(([id,cue])=>item(label(ctx.section,id),cue[0]+' '+cue[1])).join('');
 }else if(!info.definition&&ctx.field){
  const def=entry('Coding fields',ctx.field)?.tip;if(def)out+=item('Codebook',def);
 }
 return out+workedExamples(ctx);
}
let guidePopup=null,guideTrigger=null;
function closeCodingHelp(restore=false){
 const popup=guidePopup,trigger=guideTrigger;
 guidePopup=null;guideTrigger=null;
 if(popup){
  if(typeof popup.hidePopover==='function'&&popup.matches(':popover-open'))popup.hidePopover();
  popup.hidden=true;
 }
 if(trigger){trigger.setAttribute('aria-expanded','false');if(restore&&trigger.isConnected)trigger.focus({preventScroll:true});}
}
function openCodingHelp(area,trigger,ctx){
 if(document.querySelector('.coding-guide-panel')){
  closeCodingHelp();renderGuideContext(ctx);return;
 }
 closeCodingHelp();
 guidePopup=area;guideTrigger=trigger;
 area.innerHTML='<div class="guide-heading"><strong>'+esc(guideInfo(ctx).title)+'</strong><button type="button" data-guide-close aria-label="Close coding help">×</button></div>'+guideDetails(ctx);
 area.hidden=false;trigger.setAttribute('aria-expanded','true');
 if(typeof area.showPopover==='function'){
  const panel=trigger.closest('.reading-annotations')?.getBoundingClientRect(),anchor=trigger.getBoundingClientRect();
  const vw=document.documentElement.clientWidth,vh=window.innerHeight;
  const w=Math.min(420,vw-16,panel?Math.max(250,panel.width-24):420);
  area.style.width=w+'px';
  area.style.left=Math.max(8,Math.min(vw-w-8,panel?panel.right-w-12:anchor.right-w))+'px';
  area.style.top='8px';
  area.showPopover();
  const h=area.getBoundingClientRect().height;
  const y=anchor.bottom+8+h<=vh-8?anchor.bottom+8:anchor.top-8-h>=8?anchor.top-8-h:Math.max(8,Math.min(vh-h-8,anchor.bottom+8));
  area.style.top=y+'px';
 }
 area.focus({preventScroll:true});
}
document.addEventListener('pointerdown',e=>{
 if(guidePopup&&!guidePopup.contains(e.target)&&!e.target.closest('[data-manual-help]'))closeCodingHelp();
},true);
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&guidePopup){e.preventDefault();e.stopImmediatePropagation();closeCodingHelp(true);}
},true);
document.addEventListener('focusin',e=>{
 if(guidePopup&&e.target!==guideTrigger&&!guidePopup.contains(e.target))closeCodingHelp();
 // A help button must not shift between pointerdown and click on a phone.
 // Its explicit activation opens the contextual help; ordinary field focus
 // can still update the inline recognition question.
 if(e.target.closest('.manual-coding-form')&&!e.target.closest('[data-manual-help]'))updateCodingGuide(e.target);
});
document.addEventListener('change',e=>{
 if(!e.target.id?.startsWith('manual-'))return;
 const ctx=guideContext(e.target);
 queueMicrotask(()=>{if(ctx)renderGuideContext(ctx);});
});
window.addEventListener('resize',()=>{closeCodingHelp();syncGuidePanel();});

function options(s,value,filter=()=>true,placeholder='Choose…'){
 return '<option value="">'+esc(placeholder)+'</option>'+Object.values(catalog[s]||{}).filter(e=>filter(e.id)).map(e=>'<option value="'+esc(e.id)+'"'+(e.id===value?' selected':'')+'>'+esc(e.label)+'</option>').join('');
}
const voiceNotApplicable=r=>['relational','existential'].includes(r.process_type);
function codingIssues(r){
 const issues=[];
 if(voiceNotApplicable(r)&&r.voice!=='not_applicable')issues.push('Voice: choose Not applicable for relational or existential clauses.');
 const permitted=[...(PARTICIPANT_ROLES[r.process_type]||[]),'other_role','unclear_role'];
 for(const p of r.participants){
  if(!permitted.includes(p.role))issues.push('Participants: revise roles to match the process type.');
  if(p.presence==='explicit'&&(!Number.isInteger(p.start)||!Number.isInteger(p.end)||p.start<0||p.end>r.clause_text.length||p.start>=p.end||r.clause_text.slice(p.start,p.end)!==p.words))issues.push('Participants: reselect exact explicit words.');
  if(p.presence==='implicit'&&!String(p.words||'').trim())issues.push('Participants: identify the recoverable implicit participant.');
  if(p.role==='actor'&&p.presence!=='omitted'&&(!entry('Beneficiaries and social groups',p.group)||['not_expressed','destination_region','natural_environment_wildlife'].includes(p.group)))issues.push('Actor: choose the applicable social group or Non-social Actor.');
 }
 for(const [field,section] of [['institutional_priority','Institutional priorities'],['represented_beneficiary','Beneficiaries and social groups']]){
  const v=r[field]||[];
  if(v.some(x=>!entry(section,x)||x==='non_social')||(v.length>1&&v.some(x=>x==='not_expressed'||x==='unclear')))issues.push(label('Coding fields',field)+': use valid categories; Not expressed and Unclear are exclusive.');
 }
 const needsOtherNote=r.institutional_priority.includes('other')||r.represented_beneficiary.includes('other')||r.participants.some(p=>p.role==='other_role'||p.group==='other');
 if(needsOtherNote&&!String(r.coding_review_note||'').trim())issues.push('Other: identify the residual category and explain why no existing code fits in the evidence note.');
 if(Number.isInteger(r.process_start)&&Number.isInteger(r.process_end)&&r.process_end>r.process_start){
  const overlaps=records().filter(x=>coded(x)&&x.clause_id!==r.clause_id&&x.block_id===r.block_id&&x.start_offset<r.end_offset&&x.end_offset>r.start_offset);
  const start=r.start_offset+r.process_start,end=r.start_offset+r.process_end;
  for(const x of overlaps){
   if(Number.isInteger(x.process_start)&&Number.isInteger(x.process_end)&&start<x.start_offset+x.process_end&&end>x.start_offset+x.process_start)issues.push('Process overlaps another coded process: resolve the duplicate or adjust the selection.');
  }
  if(overlaps.length&&!String(r.coding_review_note||'').trim())issues.push('Overlapping boundaries: explain why the interruption requires overlapping selections in the evidence note.');
  if(r.participants.some(p=>p.presence==='explicit'&&p.start===r.process_start&&p.end===r.process_end))issues.push('Process and participant use the same words: reselect the grammatical process or participant.');
 }
 return [...new Set(issues)];
}
function category(k,r){
 const id='manual-'+k.replaceAll('_','-');
 const constrained=k==='voice'&&voiceNotApplicable(r);
 return '<div class="manual-field"><label for="'+id+'">'+esc(label('Coding fields',k))+'</label>'+tip('Coding fields',k,id)+'<select id="'+id+'" data-manual-field="'+k+'"'+(constrained&&r.voice!=='not_applicable'?' aria-invalid="true"':'')+'>'+options(sections[k],r[k],x=>!constrained||x==='not_applicable'||x===r[k])+'</select>'+helpArea()+'</div>';
}
function multi(k,r){
 const id='manual-'+k.replaceAll('_','-'),s=sections[k],values=r[k]||[];
 return '<div class="manual-field"><label for="'+id+'">'+esc(label('Coding fields',k))+'</label>'+tip('Coding fields',k,id)+'<select id="'+id+'" data-manual-add="'+k+'">'+options(s,'',x=>!values.includes(x)&&x!=='non_social','Add category…')+'</select><div class="manual-chips">'+values.map(x=>'<span>'+esc(label(s,x))+tip(s,x)+'<button type="button" data-manual-remove="'+k+'" data-value="'+esc(x)+'" aria-label="Remove '+esc(label(s,x))+'">×</button></span>').join('')+'</div>'+helpArea()+'</div>';
}
function participantEditor(r){
 const roles=[...(PARTICIPANT_ROLES[r.process_type]||[]),'other_role','unclear_role'];
 return '<div class="manual-field manual-wide manual-participant-field"><label for="manual-role">Participants</label>'+tip('Coding fields','participants','manual-role')+'<div class="manual-participant-controls"><select id="manual-role" aria-label="Participant role">'+options('Participant roles','',x=>roles.includes(x),'Choose role…')+'</select><select id="manual-presence" aria-label="Participant presence"><option value="explicit">Explicit (incl. pronouns)</option><option value="implicit">Implicit</option><option value="omitted">Omitted</option></select><button type="button" data-manual-action="participant" aria-label="Add participant">Add</button></div><input id="manual-implicit" hidden placeholder="Recoverable participant (from context)" aria-label="Implicit participant recoverable from context"><div id="manual-actor-wrap" hidden><label for="manual-actor-group">Actor group</label>'+tip('Beneficiaries and social groups','rdmo','manual-actor-group')+'<select id="manual-actor-group">'+options('Beneficiaries and social groups','',x=>!['not_expressed','destination_region','natural_environment_wildlife'].includes(x))+'</select></div><div class="manual-participants">'+r.participants.map((p,i)=>'<div><span><b>'+esc(label('Participant roles',p.role))+'</b> '+esc(p.words||p.presence)+(p.group?' · '+esc(label('Beneficiaries and social groups',p.group)):'')+'</span><button type="button" data-manual-remove-participant="'+i+'" aria-label="Remove participant">×</button></div>').join('')+'</div>'+helpArea()+'</div>';
}
function editor(r){
 const previous=records().findIndex(x=>x.clause_id===r.clause_id)>0;
 const issues=codingIssues(r);
 const message=notice||issues.join(' ');
 return '<div class="manual-editor manual-coding-form"><div class="manual-evidence"><div class="manual-editor-top"><label for="manual-evidence" class="coding-evidence-label">Selected clause</label><div class="manual-editor-nav"><button type="button" data-manual-action="previous" aria-label="Previous clause" title="Previous clause in source order" '+(previous?'':'disabled')+'>←</button><button type="button" data-manual-action="adjust">Adjust boundary</button><button type="button" data-manual-action="overview">All clauses</button><button type="button" data-manual-action="save">Save</button><button type="button" class="manual-primary" data-manual-action="save-next" title="'+(reviewAll?'Save and advance in source order':'Save and advance to the next unreviewed clause')+'">Save &amp; next</button></div></div><textarea readonly id="manual-evidence" aria-label="Selected clause. Highlight words to assign the process or participants." rows="'+Math.min(3,Math.max(2,Math.ceil(r.clause_text.length/95)))+'">'+esc(r.clause_text)+'</textarea><p class="manual-status" role="status">'+esc(message)+'</p><p class="manual-guide" aria-live="polite"><strong>Coding guide: </strong><span>Focus a field for a recognition question. Use ? for examples.</span></p></div><div class="manual-coding-fields">'+category('process_type',r)+category('voice',r)+'<div class="manual-field manual-wide"><label for="manual-process">Process</label>'+tip('Coding fields','process')+'<div class="manual-span-row"><input readonly id="manual-process" value="'+esc(r.process)+'" placeholder="Select process words in clause"><button type="button" data-manual-action="process">Use selected words</button></div>'+helpArea()+'</div>'+participantEditor(r)+multi('institutional_priority',r)+multi('represented_beneficiary',r)+'</div><div class="manual-coding-footer"><details class="manual-note"'+(r.coding_review_note||issues.some(x=>/Other:|Overlapping boundaries:/.test(x))?' open':'')+'><summary>Evidence / uncertainty note (required for Other or necessary overlap)</summary><label class="manual-note-label" for="manual-note">Contextual evidence, referent or coding uncertainty</label><textarea id="manual-note" rows="2" data-manual-field="coding_review_note">'+esc(r.coding_review_note)+'</textarea></details><div class="manual-actions"><button type="button" data-manual-action="delete">'+(suggested(r)?'Exclude suggestion':'Delete clause')+'</button></div></div></div>';
}
function readout(r){
 const p=r.participants;
 const chips=(k,s)=>r[k].length?r[k].map(x=>'<span class="analysis-chip" style="--analysis-colour:'+hue(x)+'">'+esc(label(s,x))+'</span>').join(''):'<span>Not coded</span>';
 const overlapping=records().filter(x=>coded(x)&&x.clause_id!==r.clause_id&&x.block_id===r.block_id&&x.start_offset<r.end_offset&&x.end_offset>r.start_offset);
 const related=overlapping.length?'<details class="analysis-related"><summary>Overlapping clauses ('+overlapping.length+')</summary>'+overlapping.map(x=>'<button type="button" data-manual-open="'+esc(x.clause_id)+'">'+esc(x.clause_text)+'</button>').join('')+'</details>':'';
 const parts=p.map(x=>'<div class="participant-evidence"><b><i class="grammar-swatch" aria-hidden="true" style="background:'+roleHue(x.role)+'"></i>'+esc(label('Participant roles',x.role))+'</b><span>'+esc(x.words||x.presence)+(x.presence==='explicit'?'':' <small>('+esc(x.presence)+')</small>')+(x.group?' <small>· '+esc(label('Beneficiaries and social groups',x.group))+'</small>':'')+'</span></div>').join('');
 return '<div class="manual-editor manual-reading-detail">'+
 '<section class="analysis-dimension"><h3>Represented beneficiary</h3><div class="analysis-chips">'+chips('represented_beneficiary','Beneficiaries and social groups')+'</div></section>'+
 '<section class="analysis-dimension"><h3>Institutional priority</h3><div class="analysis-chips">'+chips('institutional_priority','Institutional priorities')+'</div></section>'+
 '<section class="analysis-grammar"><h3>Grammatical structure</h3><dl class="manual-read"><div><dt>Process type</dt><dd><span class="analysis-chip" style="--analysis-colour:'+hue(r.process_type)+'">'+esc(label('Process types',r.process_type))+'</span></dd></div><div><dt>Process</dt><dd>'+esc(r.process)+'</dd></div><div><dt>Voice</dt><dd>'+esc(label('Voice',r.voice))+'</dd></div></dl>'+
 '<h4>Participants</h4>'+parts+'</section><p class="manual-provenance">'+esc(label('Coding provenance',r.coding_provenance))+'</p>'+(r.coding_review_note?'<p class="analysis-review-note">'+esc(r.coding_review_note)+'</p>':'')+related+'</div>';
}
function counts(rs,k){
 const m=Object.create(null);for(const r of rs.filter(coded))for(const v of categories(r,k))m[v]=(m[v]||0)+1;
 return m;
}
function overview(){
 const rs=records(),done=rs.filter(coded);
 if(enabled){
  const page=pageProgress(activeSource());
  const summary='<div class="page-coding-progress"><div><b data-page-status="'+page.status+'">'+esc(pageLabels[page.status])+'</b><span>'+page.done+' coded · '+page.rejected+' excluded · '+page.pending+' to review</span></div><div class="page-coding-track" role="progressbar" aria-label="Candidate boundaries reviewed" aria-valuemin="0" aria-valuemax="'+Math.max(1,page.total)+'" aria-valuenow="'+(page.done+page.rejected)+'"><i style="width:'+(page.total?100*(page.done+page.rejected)/page.total:0)+'%"></i></div><button type="button" data-manual-action="page-completion" '+(!page.complete&&!page.canComplete?'disabled':'')+'>'+ (page.complete?'Reopen page':'Confirm page complete')+'</button>'+(!page.complete&&!page.canComplete?'<small>Resolve every proposed boundary before confirming.</small>':'')+'</div>';
  const out=summary+'<p class="coding-overview-instructions">Select a clause below, or select text in the source to code it. Use Review all in order to revisit existing codes under codebook v0.9.</p><div class="coding-start-actions"><button type="button" class="manual-primary" data-manual-action="review-all" '+(rs.length?'':'disabled')+'>Review all in order</button><button type="button" data-manual-action="use" '+(candidate?'':'disabled')+'>Select text to code</button></div><p class="manual-status" role="status">'+esc(notice)+'</p>';
  return out+(rs.length?'<h3>Clauses to review</h3><div class="manual-clause-list">'+rs.map((r,i)=>'<button type="button" data-manual-open="'+esc(r.clause_id)+'"><span><b>Clause '+(i+1)+' · </b>'+esc(r.clause_text)+'</span><small>'+esc(coded(r)?label('Process types',r.process_type):suggested(r)?'Suggested · uncoded':'Draft')+'</small></button>').join('')+'</div>':'');
 }
 if(!done.length)return '<p class="lm-empty">Not coded yet. Clause analysis will appear after researcher coding.</p>';
 let out='<div class="analysis-overview">';
 for(const [k,title,s] of dimensions){
  const m=counts(done,k),keys=Object.keys(m).sort((a,b)=>m[b]-m[a]||label(s,a).localeCompare(label(s,b)));
  if(!keys.length)continue;
  out+='<section class="analysis-dimension"><h3>'+title+'</h3><div class="analysis-bars">'+keys.map(v=>'<button type="button" class="analysis-bar" data-manual-filter="'+esc(v)+'" data-manual-dimension="'+k+'" aria-pressed="'+(lens===k&&lensFilter===v)+'" aria-label="'+esc(label(s,v)+': '+m[v]+' of '+done.length+' coded clauses')+'"><span>'+esc(label(s,v))+'</span><b>'+m[v]+' / '+done.length+'</b><span class="analysis-track"><span style="width:'+100*m[v]/done.length+'%;background:'+hue(v)+'"></span></span></button>').join('')+'</div></section>';
 }
 const provenance=Object.entries(done.reduce((m,r)=>(m[r.coding_provenance]=(m[r.coding_provenance]||0)+1,m),{}));
 return out+'<footer class="analysis-footer"><p>Reviewed clauses only. Priorities and beneficiaries may have multiple codes per clause. Select a category to highlight its clauses.</p><p class="manual-provenance">'+provenance.map(([k,n])=>esc(label('Coding provenance',k))+': '+n).join(' · ')+'</p></footer></div>';
}
function annotations(){const r=current();return r?(enabled?editor(r):readout(r)):overview();}
function refresh(left=false){
 closeCodingHelp();
 const panel=document.querySelector('.reading-language .reading-annotations'),body=panel?.querySelector('.reading-scroll');if(!body)return;
 const y=body.scrollTop;body.innerHTML=annotations();body.scrollTop=y;
 const heading=panel.querySelector('header h2');if(heading){let number=heading.querySelector('.clause-position');const r=current(),rs=records();if(enabled&&r){if(!number){number=document.createElement('small');number.className='clause-position';heading.append(number);}number.textContent='Clause '+(rs.findIndex(x=>x.clause_id===r.clause_id)+1)+' of '+rs.length;}else number?.remove();}
 const h=panel.querySelector('header>span');if(h){h.classList.toggle('analysis-detail-nav',!enabled&&!!current());if(!enabled&&current())h.innerHTML='<button type="button" class="analysis-back" data-manual-action="overview" aria-label="Return to clause analysis overview">Overview</button>';else h.textContent=enabled?'Coding mode':'Overview';}
 if(left){const l=document.querySelector('.reading-language .reading-about .reading-scroll');if(l){const top=l.scrollTop;const rec=readingRecords(state.region,state.year);l.innerHTML=readingHighlightRows(rec.clauses,null,false);l.scrollTop=top;}}
 syncGuidePanel();lensToolbar();updateButtons();updateWorkflowStatus();
}
function showOverview(){
 selected=null;candidate=null;notice='';if(!enabled)lensFilter='';refresh(true);
 const body=document.querySelector('.reading-annotations .reading-scroll');if(body)body.scrollTop=0;
}
const hasReadingSelection=()=>!enabled&&!!selected&&!!document.querySelector('.reading-language .manual-reading-detail');
function focusEditor(){
 const panel=document.querySelector('.reading-annotations');const body=panel?.querySelector('.reading-scroll');if(body)body.scrollTop=0;
 if(matchMedia('(max-width:820px)').matches)panel?.scrollIntoView({block:'start'});
}
function mutate(r,c){persist({...r,...c,coding_review_status:'draft'});}
function status(s){notice=s;const p=document.querySelector('.manual-status');if(p)p.textContent=s;}
function evidence(id='manual-evidence'){
 const box=document.getElementById(id);if(!box)return null;let a=box.selectionStart,z=box.selectionEnd,t=box.value;
 while(a<z&&/\s/.test(t[a]))a++;while(z>a&&/\s/.test(t[z-1]))z--;
 return a<z?{start:a,end:z,words:t.slice(a,z)}:null;
}
function save(r,advance=false){
 const missing=[];
 if(!entry('Process types',r.process_type))missing.push('process type');
 if(!r.process||r.process!==r.clause_text.slice(r.process_start,r.process_end))missing.push('process words');
 if(!r.participants.length)missing.push('participant');
 if(!entry('Voice',r.voice))missing.push('voice');
 if(!r.institutional_priority.length)missing.push('priority');
 if(!r.represented_beneficiary.length)missing.push('beneficiary');
 if(missing.length){status('Complete '+missing.join(', ')+'. Your draft is retained.');return;}
 const issues=codingIssues(r);if(issues.length){status(issues.join(' ')+' Your draft is retained.');return;}
 const prior=workspace.imported[r.clause_id],machine=prior?.coding_provenance==='machine_proposed';
 const changed=machine&&fields.some(k=>JSON.stringify(prior[k])!==JSON.stringify(r[k]));
 const provenance=machine?(changed?'human_edited':'human_accepted'):(r.coding_provenance||'human_original');
 const saved=persist({...r,coding_review_status:'coded',coding_provenance:provenance,boundary_review_status:r.boundary_review_status==='adjusted'?'adjusted':'confirmed'});
 if(saved){
  notice='Clause saved locally. Export XLSX to retain your work.';
  if(advance){
   const rs=records(),i=rs.findIndex(x=>x.clause_id===r.clause_id);
   const next=reviewAll?rs[i+1]:[...rs.slice(i+1),...rs.slice(0,i)].find(x=>!coded(x));
   selected=next?.clause_id||null;candidate=null;
   if(!next){notice=reviewAll?'Reached the end of the source. Check any remaining candidates and the full text before confirming completion.':'Clause saved locally. All proposed boundaries reviewed; confirm the page after checking the full source.';reviewAll=false;}
  }
 }
 refresh(true);
 if(saved&&advance){
  const panel=document.querySelector('.reading-about .reading-scroll');
  const mark=[...document.querySelectorAll('.reading-about [data-manual-clause]')].find(n=>n.dataset.manualClause===selected);
  if(panel&&mark&&!matchMedia('(max-width:820px)').matches){
   const a=mark.getBoundingClientRect(),b=panel.getBoundingClientRect();
   if(a.top<b.top||a.bottom>b.bottom)panel.scrollTop+=a.top-b.top-20;
  }
  focusEditor();
 }
}
function chooseBlock(b,adjust=null){
 const body=document.querySelector('.reading-language .reading-annotations .reading-scroll');if(!enabled||!body)return;
 body.innerHTML='<div class="manual-editor"><label for="manual-block-selector">Select the exact clause within this source block.</label><textarea readonly id="manual-block-selector" rows="6">'+esc(txt(b))+'</textarea><button type="button" class="manual-primary" data-manual-use-block="'+esc(b.id)+'">'+(adjust?'Use adjusted boundary':'Code selected text')+'</button><button type="button" data-manual-action="cancel-boundary">Cancel</button><p class="manual-status" role="status"></p></div>';
 const input=document.querySelector('#manual-block-selector');input.focus();if(adjust)input.setSelectionRange(adjust.start_offset,adjust.end_offset);
 if(matchMedia('(max-width:820px)').matches)document.querySelector('.reading-annotations')?.scrollIntoView({block:'start'});
}
function writeToWorkbook(wb){
 const w=ensure();if(!w)return;
 if(w.invalid.length)throw Error('Some imported annotations do not match source text. Repair the workbook before exporting.');
 const rs=all(),blocks=new Map();
 if(!rs.length&&!wb.Sheets.Clauses)return;
 for(const n of wb.SheetNames.filter(n=>n.startsWith('SRC_'))){
  for(const b of XLSX.utils.sheet_to_json(wb.Sheets[n],{defval:''}))blocks.set(String(b.block_id),{text:b.corrected_text||b.original_text,source:b.source_id});
 }
 for(const r of rs){const b=blocks.get(r.block_id);if(!valid(r,b)||b.source!==r.source_id)throw Error('A source correction conflicts with a selected clause. Export after resolving the correction or clause.');}
 const values=rs.map(r=>headers.map(h=>h==='participants'?(r[h].length?JSON.stringify(r[h]):''):Array.isArray(r[h])?r[h].join('; '):r[h]??''));
 const sheet=XLSX.utils.aoa_to_sheet([headers,...values]);
 sheet['!cols']=headers.map(h=>({wch:h==='clause_text'?75:h==='participants'?65:h==='coding_review_note'?48:24}));
 sheet['!autofilter']={ref:sheet['!ref']};
 if(wb.Sheets.Clauses)wb.Sheets.Clauses=sheet;else XLSX.utils.book_append_sheet(wb,sheet,'Clauses');
 const completed=new Map(data.docs.map(d=>pageProgress(d.id)).filter(p=>p.complete).map(p=>[p.id,p.mark]));
 window.LanguageWorkbook.writeCompletion(XLSX,wb,completed);
}
const comparisonSort=new Map();
let trendDimension='represented_beneficiary';
const trendSelections=new Map();
function comparisonData(){
 const years=regionYears(),regional=all().filter(r=>blockFor(r)?.region===state.region),rs=regional.filter(coded);
 const byYear=new Map(years.map(y=>[y,rs.filter(r=>blockFor(r)?.year===y)]));
 return {years,rs,byYear,reviewByYear:new Map(years.map(y=>[y,regional.filter(r=>blockFor(r)?.year===y)]))};
}
function comparisonGroup(model,k,section){
 const totals=counts(model.rs,k),group=Object.values(catalog[section]||{}).filter(e=>totals[e.id]);
 const annual=new Map(model.years.map(y=>[y,counts(model.byYear.get(y),k)]));
 const sort=comparisonSort.get(state.region)||'codebook';
 const [year,direction]=sort.split(':');
 if(sort==='name'||sort==='name:desc')group.sort((a,b)=>(sort==='name'?1:-1)*a.label.localeCompare(b.label));
 else if(model.years.includes(Number(year))&&model.byYear.get(Number(year)).length){
  const m=annual.get(Number(year)),sign=direction==='asc'?1:-1;
  group.sort((a,b)=>sign*((m[a.id]||0)-(m[b.id]||0))||a.label.localeCompare(b.label));
 }
 return {group,annual,sort};
}
const reviewTypes=[
 ['human_original','Human original','#477e64'],
 ['human_accepted','Human accepted','#7285ad'],
 ['human_edited','Human edited','#aa793c'],
 ['machine_proposed','Machine proposed','#8e9b8a']
];
function reviewStack(rs){
 const m=Object.fromEntries(reviewTypes.map(([id])=>[id,0]));
 for(const r of rs){if(coded(r))m[r.coding_provenance]++;else if(eligible(r)&&!excluded(r)&&r.coding_provenance==='machine_proposed')m.machine_proposed++;}
 const total=Object.values(m).reduce((a,b)=>a+b,0);
 if(!total)return '';
 const summary=reviewTypes.map(([id,label])=>label+': '+m[id]).join('; ');
 return '<div class="comparison-provenance"><div class="review-stack" role="img" aria-label="'+esc(summary)+'" title="'+esc(summary)+'">'+reviewTypes.filter(([id])=>m[id]).map(([id,label,color])=>'<span style="width:'+100*m[id]/total+'%;background:'+color+'" title="'+esc(label+': '+m[id])+'"></span>').join('')+'</div><small class="review-counts">'+reviewTypes.filter(([id])=>m[id]).map(([id,label,color])=>'<span title="'+esc(label)+'" aria-label="'+esc(label+': '+m[id])+'"><i style="background:'+color+'" aria-hidden="true"></i>'+m[id]+'</span>').join('')+'</small></div>';
}
function tables(){
 const model=comparisonData(),{years,byYear,reviewByYear}=model,sort=comparisonSort.get(state.region)||'codebook';
 const cols='<colgroup><col class="lm-theme-column">'+years.map(()=>'<col class="lm-year-column">').join('')+'</colgroup>';
 const direction=id=>sort===id+':desc'?'descending':sort===id+':asc'||(id==='name'&&sort==='name')?'ascending':'none';
 const header=(id,label,enabled=true)=>!enabled?'<span class="comparison-year">'+label+'</span>':'<button type="button" class="comparison-header-sort" data-comparison-header="'+id+'" aria-label="'+esc('Sort groups by '+label+'. Current: '+direction(id)+'. Activate to cycle sort order.')+'">'+label+' <span aria-hidden="true">'+(direction(id)==='descending'?'↓':direction(id)==='ascending'?'↑':'↕')+'</span></button>';
 const head='<thead><tr><th scope="col" aria-sort="'+direction('name')+'">'+header('name','Category')+'</th>'+years.map(y=>'<th scope="col" aria-sort="'+direction(String(y))+'">'+header(String(y),String(y),!!byYear.get(y).length)+'<small class="comparison-sample">'+(byYear.get(y).length?byYear.get(y).length+' reviewed':'Not coded')+'</small>'+reviewStack(reviewByYear.get(y))+'</th>').join('')+'</tr></thead>';
 let body='';
 for(const [k,title,section] of dimensions){
  const {group,annual}=comparisonGroup(model,k,section);
  if(!group.length)continue;
  body+='<tbody class="comparison-group"><tr class="comparison-section"><th scope="rowgroup" colspan="'+(years.length+1)+'">'+esc(title)+'</th></tr>'+
   group.map(e=>'<tr><th scope="row"><span class="comparison-category"><i aria-hidden="true" style="background:'+hue(e.id)+'"></i><span>'+esc(e.label)+'</span></span></th>'+years.map(y=>{
    const n=byYear.get(y).length;
    if(!n)return '<td class="comparison-missing"><span aria-label="Not coded">—</span></td>';
    const value=annual.get(y)[e.id]||0,pct=100*value/n;
    return '<td class="comparison-value" title="'+esc(e.label+': '+value+' of '+n+' reviewed clauses ('+Math.round(pct)+'%)')+'"><div class="comparison-number"><b>'+Math.round(pct)+'%</b><span>'+value+' / '+n+'</span></div><div class="comparison-track" aria-hidden="true"><span style="width:'+pct+'%;background:'+hue(e.id)+'"></span></div></td>';
   }).join('')+'</tr>').join('')+'</tbody>';
 }
 if(!body)body='<tbody><tr><td colspan="'+(years.length+1)+'" class="comparison-empty">Not coded yet. Reviewed clauses will appear here.</td></tr></tbody>';
 const legend='<div class="review-legend"><b>Coding provenance</b>'+reviewTypes.map(([id,label,color])=>'<span><i style="background:'+color+'" aria-hidden="true"></i>'+esc(label)+'</span>').join('')+'</div>';
 return legend+'<div class="lm-table-scroll comparison-scroll" tabindex="0" role="region" aria-label="Language comparison, scroll to see all categories and years"><table class="lm-table lm-table--regional comparison-table" style="--comparison-min:'+Math.max(340,210+years.length*112)+'px"><caption class="comparison-sr">Counts and share of reviewed clauses by capture year</caption>'+cols+head+body+'</table></div><p class="comparison-note comparison-key comparison-footnote">Share of reviewed clauses · count / reviewed · bars use the same 0–100% scale. Categories may overlap. Percentages use reviewed clauses only; the provenance bar represents annotation origin.</p>';
}
function trendGroup(model,k,section){
 const totals=counts(model.rs,k);
 return Object.values(catalog[section]||{}).filter(e=>e.id!=='not_expressed'&&totals[e.id]>0);
}
function trendChartData(){
 const model=comparisonData(),{years:captures,byYear}=model;
 const [k,title,section]=dimensions.find(d=>d[0]===trendDimension)||dimensions[0];
 const group=trendGroup(model,k,section),{annual}=comparisonGroup(model,k,section),observed=captures.filter(y=>byYear.get(y).length);
 const hidden=trendSelections.get(state.region+'|'+k)||new Set();
 const series=group.filter(e=>!hidden.has(e.id));
 const corpusYears=data.docs.map(d=>d.year).filter(Number.isInteger);
 const min=corpusYears.length?Math.min(...corpusYears):null,max=corpusYears.length?Math.max(...corpusYears):null;
 const years=min===null?[]:Array.from({length:max-min+1},(_,i)=>min+i);
 return {k,title,group,hidden,series,observed,annual,byYear,captures,years,min,max};
}
function trendSvg(model,w,h){
 const {title,series,observed,annual,byYear,captures,years,min,max}=model;
 const left=44,right=w-20,top=18,bottom=h-58,statusY=bottom+38;
 const x=yr=>min===max?(left+right)/2:left+(right-left)*(yr-min)/(max-min),y=p=>bottom-(bottom-top)*p/100;
 const step=min===max?40:(right-left)/(max-min);
 // Preserve an annual scale. Prefer observed years over round-number ticks,
 // then omit labels only when they would collide at the actual viewport width.
 const labelled=[];
 for(const yr of [...new Set([min,max,...captures,...years.filter(yr=>yr%5===0)])]){
  if(labelled.every(other=>Math.abs(x(other)-x(yr))>=32))labelled.push(yr);
 }
 let svg='<svg class="trend-svg" viewBox="0 0 '+w+' '+h+'" role="group" aria-label="'+esc(title+' as a percentage of reviewed clauses by year. Focus or hover points and capture markers for details.')+'"><title>'+esc(title)+'</title>';
 for(const p of [0,25,50,75,100])svg+='<path class="trend-grid" d="M'+left+' '+y(p)+'H'+right+'"/><text class="trend-axis" x="'+(left-9)+'" y="'+(y(p)+4)+'" text-anchor="end">'+p+'%</text>';
 years.forEach(yr=>{
  const xx=x(yr),captured=byYear.has(yr),n=byYear.get(yr)?.length||0;
  const status=n?n+' reviewed':captured?'Not coded':'Not captured',kind=n?'reviewed':captured?'uncoded':'uncaptured';
  svg+='<path class="trend-tick'+(captured?' trend-tick-captured':'')+'" d="M'+xx+' '+bottom+'v'+(captured?5:3)+'"/>';
  if(labelled.includes(yr))svg+='<text class="trend-axis trend-year-label'+(captured?' trend-year-captured':'')+'" data-axis-year="'+yr+'" x="'+xx+'" y="'+(bottom+18)+'" text-anchor="middle">'+yr+'</text>';
  // Glyphs convey the three capture states without repeating text or
  // implying that missing observations are zero-valued data points.
  svg+='<g class="trend-sample" data-trend-status data-trend-year="'+yr+'" data-capture-status="'+kind+'" transform="translate('+xx+' '+statusY+')" tabindex="0" role="img" aria-label="'+esc(yr+': '+status)+'"><circle r="'+Math.min(9,Math.max(3,step/2))+'" fill="transparent"/>';
  svg+=kind==='reviewed'?'<circle r="4" class="trend-status-reviewed"/>':kind==='uncoded'?'<circle r="3.8" class="trend-status-uncoded"/>':'<path d="M-2 0H2" class="trend-status-uncaptured"/>';
  svg+='</g>';
 });
 const points=new Map();
 series.forEach(e=>{
  const color=hue(e.id),pts=observed.map(yr=>({yr,n:byYear.get(yr).length,count:annual.get(yr)[e.id]||0})).map(p=>({...p,pct:100*p.count/p.n}));
  for(let j=1;j<pts.length;j++){
   const a=pts[j-1],b=pts[j],gap=b.yr-a.yr>1;
   svg+='<path class="trend-series-link'+(gap?' trend-gap-link':'')+'" fill="none" stroke="'+color+'" stroke-linecap="round" d="M'+x(a.yr)+' '+y(a.pct)+'L'+x(b.yr)+' '+y(b.pct)+'"/>';
  }
  pts.forEach(p=>{
   const id=p.yr+'|'+p.pct;let point=points.get(id);
   if(!point){point={...p,color,labels:[]};points.set(id,point);}
   point.labels.push(e.label+': '+p.count+'/'+p.n+' reviewed ('+Math.round(p.pct)+'%)');
  });
 });
 for(const p of points.values()){
  const detail=p.yr+'\n'+p.labels.join('\n');
  svg+='<circle class="trend-point" data-trend-point tabindex="0" role="img" aria-label="'+esc(detail)+'" cx="'+x(p.yr)+'" cy="'+y(p.pct)+'" r="4.5" fill="'+p.color+'" stroke="#f5f3e7" stroke-width="1.4"></circle>';
 }
 return svg+'</svg>';
}
function trends(model){
 const {k,title,group,hidden,series,observed,years}=model;
 const controls='<div class="trend-controls"><div class="trend-measures" role="group" aria-label="Trend measure">'+dimensions.map(([v,l,,short])=>'<button type="button" data-trend-dimension="'+esc(v)+'" aria-pressed="'+(v===k)+'" title="'+esc(l)+'">'+esc(short||l)+'</button>').join('')+'</div><div class="trend-series-controls"><button type="button" data-trend-select="all">All series</button><button type="button" data-trend-select="none">Clear</button></div></div>';
 if(!years.length)return controls+'<p class="lm-empty">No dated captures are available.</p>';
 const legend='<div class="trend-legend" role="group" aria-label="Visible series">'+group.map(e=>'<label><input type="checkbox" data-trend-series="'+esc(e.id)+'"'+(!hidden.has(e.id)?' checked':'')+'><i style="background:'+hue(e.id)+'" aria-hidden="true"></i><span>'+esc(e.label)+'</span></label>').join('')+(!group.length?'<p class="lm-empty">No categories coded for this measure yet.</p>':'')+'</div>';
 const empty=!observed.length?'No reviewed clauses for this region yet.':!series.length&&group.length?'Select series to display.':'';
 const statusKey='<div class="trend-status-key" aria-label="Capture status"><b>Capture status</b><span><i class="trend-key-reviewed" aria-hidden="true"></i>Coded</span><span><i class="trend-key-uncoded" aria-hidden="true"></i>Not coded</span><span><i class="trend-key-uncaptured" aria-hidden="true"></i>Not captured</span></div>';
 const note='<p class="comparison-note comparison-key comparison-footnote trend-footnote">Share of reviewed clauses. Dashed links span gaps in the evidence, not estimated values. Hover or focus a point for exact counts, or a capture marker for its status.</p>';
 return controls+'<div class="trend-layout">'+legend+'<div class="trend-plot" role="region" aria-label="Trend chart">'+trendSvg(model,1000,340)+(empty?'<p class="trend-empty">'+esc(empty)+'</p>':'')+'</div>'+statusKey+'</div>'+note;
}
let trendObserver=null;
function fitTrendPlot(plot,model){
 if(!plot)return;
 let size='';
 const draw=()=>{
  if(!plot.isConnected)return;
  const w=plot.clientWidth,h=plot.clientHeight;
  if(w<180||h<120||size===w+'x'+h)return;
  size=w+'x'+h;
  const active=document.activeElement,svg=plot.querySelector('svg'),focused=svg?.contains(active)?active.getAttribute('aria-label'):null;
  const template=document.createElement('template');template.innerHTML=trendSvg(model,w,h);
  svg?.replaceWith(template.content.firstElementChild);
  hideTrendPoint();
  if(focused)[...plot.querySelectorAll('[data-trend-point],[data-trend-status]')].find(n=>n.getAttribute('aria-label')===focused)?.focus({preventScroll:true});
 };
 draw();
 trendObserver=new ResizeObserver(draw);trendObserver.observe(plot);
}
// Render outside the chart's clipped/animated ancestors, then measure
// at natural width before positioning in viewport coordinates.
let trendTooltip=null;
function showTrendPoint(point){
 if(!point?.isConnected)return;
 const detail=point.getAttribute('aria-label');if(!detail)return;
 if(!trendTooltip?.isConnected){
  trendTooltip=document.createElement('div');
  trendTooltip.className='trend-tooltip';trendTooltip.setAttribute('role','tooltip');
  trendTooltip.hidden=true;document.body.append(trendTooltip);
 }
 const tip=trendTooltip,lines=detail.split('\n'),title=document.createElement('strong');
 const status=lines.length===1?lines[0].match(/^(\d{4}): (.+)$/):null;
 title.textContent=status?status[1]:lines.shift();
 tip.replaceChildren(title);
 if(status){const line=document.createElement('div');line.textContent=status[2];tip.append(line);}
 else for(const text of lines){
  const row=document.createElement('div'),match=text.match(/^(.*): (\d+\/\d+ reviewed \(\d+%\))$/);
  row.className='trend-tooltip-row';
  if(match){const label=document.createElement('span'),value=document.createElement('span');label.textContent=match[1];value.className='trend-tooltip-value';value.textContent=match[2];row.append(label,value);}
  else row.textContent=text;
  tip.append(row);
 }
 const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight,pad=10,gap=10;
 tip.style.left='0px';tip.style.top='0px';
 tip.style.visibility='hidden';tip.hidden=false;
 const r=point.getBoundingClientRect(),t=tip.getBoundingClientRect(),panel=point.closest('.lm-surface')?.getBoundingClientRect();
 const cardLeft=Math.max(pad,(panel?.left??0)+pad),cardRight=Math.min(vw-pad,(panel?.right??vw)-pad);
 const leftBound=cardRight-cardLeft>=t.width?cardLeft:pad,rightBound=cardRight-cardLeft>=t.width?cardRight:vw-pad;
 const left=Math.max(leftBound,Math.min(rightBound-t.width,r.left+r.width/2-t.width/2));
 const above=r.top-gap-t.height,below=r.bottom+gap;
 const top=above>=pad?above:below+t.height<=vh-pad?below:Math.max(pad,Math.min(vh-t.height-pad,above));
 tip.style.left=Math.round(left)+'px';tip.style.top=Math.round(top)+'px';
 tip.style.visibility='visible';
}
function hideTrendPoint(){if(trendTooltip)trendTooltip.hidden=true;}
const trendTarget='[data-trend-point],[data-trend-status]';
document.addEventListener('pointerover',e=>{const p=e.target.closest?.(trendTarget);if(p)showTrendPoint(p);});
document.addEventListener('pointerout',e=>{const p=e.target.closest?.(trendTarget);if(p&&e.relatedTarget?.closest?.(trendTarget)!==p)hideTrendPoint();});
document.addEventListener('focusin',e=>{const p=e.target.closest?.(trendTarget);if(p)showTrendPoint(p);});
document.addEventListener('focusout',e=>{if(e.target.closest?.(trendTarget))hideTrendPoint();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTrendPoint();});
document.addEventListener('scroll',hideTrendPoint,true);
window.addEventListener('resize',hideTrendPoint);
window.addEventListener('hashchange',hideTrendPoint);
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.(trendTarget))hideTrendPoint();});
function refreshComparison(focusSelector){
 hideTrendPoint();
 trendObserver?.disconnect();trendObserver=null;
 const panel=document.querySelector('.lm-table-view .lm-surface-body');if(!panel)return;
 const scroller=panel.querySelector('.comparison-scroll,.trend-layout'),top=scroller?.scrollTop||0,left=scroller?.scrollLeft||0;
 const trend=window.LanguageMatrix?.ui.view==='trends';
 panel.classList.add('comparison-body');panel.classList.toggle('trend-body',trend);
 const model=trend?trendChartData():null;
 panel.innerHTML=trend?trends(model):tables();
 const next=panel.querySelector('.comparison-scroll,.trend-layout');if(next){next.scrollTop=top;next.scrollLeft=left;}
 if(trend)fitTrendPlot(panel.querySelector('.trend-plot'),model);
 if(focusSelector)panel.querySelector(focusSelector)?.focus({preventScroll:true});
}
document.addEventListener('change',event=>{
 const el=event.target;if(state.route!=='language')return;
 if(el.matches('[data-trend-series]')){
  const k=state.region+'|'+trendDimension,hidden=trendSelections.get(k)||new Set();
  if(el.checked)hidden.delete(el.dataset.trendSeries);else hidden.add(el.dataset.trendSeries);
  trendSelections.set(k,hidden);refreshComparison('[data-trend-series="'+el.dataset.trendSeries+'"]');
 }
});
document.addEventListener('click',event=>{
 const sortButton=event.target.closest('[data-comparison-header]');if(sortButton&&state.route==='language'){
  const id=sortButton.dataset.comparisonHeader,old=comparisonSort.get(state.region)||'codebook';
  const sequence=id==='name'?['name','name:desc','codebook']:[id+':desc',id+':asc','codebook'];
  comparisonSort.set(state.region,sequence[(sequence.indexOf(old)+1)%sequence.length]);refreshComparison('[data-comparison-header="'+id+'"]');return;
 }
 const point=event.target.closest(trendTarget);if(point){showTrendPoint(point);return;}
 const measure=event.target.closest('[data-trend-dimension]');
 if(measure&&state.route==='language'){
  trendDimension=measure.dataset.trendDimension;refreshComparison('[data-trend-dimension="'+trendDimension+'"]');return;
 }
 const b=event.target.closest('[data-trend-select]');if(!b||state.route!=='language')return;
 const [k,,section]=dimensions.find(d=>d[0]===trendDimension)||dimensions[0],key=state.region+'|'+k;
 const group=trendGroup(comparisonData(),k,section);
 trendSelections.set(key,new Set(b.dataset.trendSelect==='none'?group.map(e=>e.id):[]));refreshComparison('[data-trend-select="'+b.dataset.trendSelect+'"]');
});
document.addEventListener('selectionchange',capture);
document.addEventListener('mouseup',capture);
document.addEventListener('keyup',capture);
document.addEventListener('click',event=>{
 const target=event.target;
 const t=target.closest('button,[data-manual-clause]');
 const filterControl=target.closest('[data-manual-filter],[data-manual-lens],[data-manual-clear]');
 const interactive=target.closest('button,a,summary,input,select,textarea,label,[role="button"],[contenteditable],dialog,[role="dialog"],.reading-workbook-details');
 // A click outside a category selection clears only the category, not its lens.
 // Do not replace controls before their native click/change handlers have run.
 if(!enabled&&lensFilter&&!filterControl&&!getSelection()?.toString()){
  lensFilter='';
  if(!interactive&&!t){showOverview();return;}
  if(!target.closest('[data-manual-clause],[data-manual-open],[data-manual-action="overview"]'))
   setTimeout(()=>{if(!enabled&&!lensFilter&&state.route==='language')refresh(true);},0);
 }
 // Preserve links, menus, text selection and the research editor.
 if(!t){
  if(hasReadingSelection()&&!interactive&&!getSelection()?.toString())showOverview();
  return;
 }
 const action=t.dataset.manualAction,open=t.dataset.manualOpen||t.dataset.manualClause;
 if(t.dataset.manualLens||t.dataset.manualFilter||t.hasAttribute('data-manual-clear')){
  event.preventDefault();event.stopImmediatePropagation();
  const prev=lens,filter=lensFilter;selected=null;
  if(t.dataset.manualLens){lens=t.dataset.manualLens;lensFilter='';}
  else if(t.hasAttribute('data-manual-clear'))lensFilter='';
  else{lens=t.dataset.manualDimension;lensFilter=prev===lens&&filter===t.dataset.manualFilter?'':t.dataset.manualFilter;}
  refresh(true);const target=[...document.querySelectorAll('[data-manual-lens],[data-manual-filter]')].find(b=>t.dataset.manualLens?b.dataset.manualLens===lens:b.dataset.manualFilter===lensFilter&&b.dataset.manualDimension===lens);target?.focus({preventScroll:true});return;
 }
 if(open){if(t.dataset.manualClause&&getSelection()?.toString()&&candidate)return;event.preventDefault();event.stopImmediatePropagation();selected=open;candidate=null;if(!enabled)lensFilter='';getSelection()?.removeAllRanges();notice='';refresh(true);focusEditor();return;}
 if(t.hasAttribute('data-guide-close')){event.preventDefault();closeCodingHelp(true);return;}
 if(t.dataset.manualHelp){
  event.preventDefault();const field=t.closest('.manual-field'),area=field?.querySelector('.manual-tip');if(!area)return;
  const ctx=guideContext(t);
  if(!ctx)return;
  if(guidePopup===area&&guideTrigger===t){closeCodingHelp(true);return;}
  openCodingHelp(area,t,ctx);return;
 }
 if(t.dataset.manualUseBlock){
  const b=data.clauses.find(x=>x.id===t.dataset.manualUseBlock),e=evidence('manual-block-selector');
  if(!e||!b){status('Select the clause words first.');return;}
  const r=current(),next=rangeFor(b,e.start,e.end);
  if(!next)return;
  if(r&&r.block_id===b.id){
   if(r.start_offset===next.start_offset&&r.end_offset===next.end_offset){refresh();focusEditor();return;}
   const existing=records().find(x=>x.clause_id!==r.clause_id&&x.block_id===b.id&&x.start_offset===next.start_offset&&x.end_offset===next.end_offset);
   if(existing){status('This exact boundary already exists. Cancel and select it from the list.');return;}
   if(!suggested(r)&&!confirm('Changing a boundary clears codes for this clause. Continue?'))return;
   persist({...r,...next,process_type:'',process:'',process_start:null,process_end:null,participants:[],voice:'',institutional_priority:[],represented_beneficiary:[],coding_provenance:'',coding_review_status:'draft',coding_review_note:'',boundary_review_status:'adjusted'});
   notice='Boundary adjusted. Code the selected words.';refresh(true);focusEditor();
  }else{candidate=next;makeClause();}
  return;
 }
 if(t.hasAttribute('data-manual-mode')){
  event.preventDefault();event.stopImmediatePropagation();enabled=!enabled;selected=null;candidate=null;reviewAll=false;lensFilter='';state.sourceReview=false;state.languageMode='analysis';if(window.LanguageMatrix?.ui)window.LanguageMatrix.ui.view='timeline';render();return;
 }
 if(t.hasAttribute('data-source-review')){enabled=false;return;}
 const r=current();
 if(t.dataset.manualRemoveParticipant!==undefined&&r){mutate(r,{participants:r.participants.filter((_,i)=>i!==Number(t.dataset.manualRemoveParticipant))});refresh();return;}
 if(t.dataset.manualRemove&&r){const k=t.dataset.manualRemove;mutate(r,{[k]:r[k].filter(x=>x!==t.dataset.value)});refresh();return;}
 if(!action)return;event.preventDefault();event.stopImmediatePropagation();
 if(action==='use'){makeClause();return;}
 if(action==='overview'){showOverview();return;}
 if(action==='cancel-boundary'){refresh();focusEditor();return;}
 if(action==='page-completion'){setPageCompletion();return;}
 if(action==='review-all'&&enabled){const first=records()[0];if(first){reviewAll=true;selected=first.clause_id;candidate=null;notice='Reviewing in source order under codebook v0.9.';refresh(true);focusEditor();}return;}
 if(!r)return;
 if(action==='save'||action==='save-next'){save(r,action==='save-next');return;}
 if(action==='previous'&&enabled){const rs=records(),i=rs.findIndex(x=>x.clause_id===r.clause_id);if(i>0){selected=rs[i-1].clause_id;notice='';refresh(true);focusEditor();}return;}
 if(action==='adjust'){chooseBlock(blockFor(r),r);return;}
 if(action==='delete'){
  if(confirm(suggested(r)?'Exclude this suggested boundary? Source text remains unchanged.':'Remove this clause annotation? The source text will not change.')){
   if(r.boundary_provenance==='machine_proposed')persist({...r,process_type:'',process:'',process_start:null,process_end:null,participants:[],voice:'',institutional_priority:[],represented_beneficiary:[],coding_provenance:'',coding_review_status:'excluded',coding_review_note:'',boundary_review_status:'rejected'});
   else persist(null,r.clause_id);
   selected=null;notice='Clause removed.';refresh(true);
  }return;
 }
 if(action==='process'){const e=evidence();if(!e){status('Select the process words in the clause first.');return;}mutate(r,{process:e.words,process_start:e.start,process_end:e.end});refresh();return;}
 if(action==='participant'){
  const role=document.getElementById('manual-role').value,presence=document.getElementById('manual-presence').value,e=evidence();
  const group=role==='actor'?document.getElementById('manual-actor-group').value:'';
  if(!role){status('Choose a participant role.');return;}
  if(presence==='explicit'&&!e){status('Select the participant words in the clause first.');return;}
  if(role==='actor'&&!group&&presence!=='omitted'){status('Choose the Actor group.');return;}
  const words=presence==='explicit'?e.words:presence==='implicit'?document.getElementById('manual-implicit').value.trim():'';
  if(presence==='implicit'&&!words){status('Identify the implicit participant.');return;}
  const p={role,presence,words,group,start:presence==='explicit'?e.start:null,end:presence==='explicit'?e.end:null};
  if(r.participants.some(x=>JSON.stringify(x)===JSON.stringify(p))){status('This participant is already recorded.');return;}
  mutate(r,{participants:[...r.participants,p]});refresh();return;
 }
},true);
document.addEventListener('change',event=>{
 const el=event.target,r=current();
 if(el.id==='manual-role'){document.getElementById('manual-actor-wrap').hidden=el.value!=='actor';return;}
 if(el.id==='manual-presence'){document.getElementById('manual-implicit').hidden=el.value!=='implicit';return;}
 if(!r)return;
 const k=el.dataset.manualField,a=el.dataset.manualAdd;
 if(k&&k!=='coding_review_note'){
  if(k==='process_type'&&r.participants.length&&el.value!==r.process_type){if(!confirm('Changing the process type removes the current participant roles. Continue?')){el.value=r.process_type;return;}mutate(r,{process_type:el.value,participants:[]});}
  else mutate(r,{[k]:el.value});
  refresh();document.getElementById(el.id)?.focus({preventScroll:true});
 }else if(a&&el.value){
  const v=el.value,exclusive=['not_expressed','unclear'];
  mutate(r,{[a]:exclusive.includes(v)?[v]:[...r[a].filter(x=>!exclusive.includes(x)),v]});refresh();document.getElementById(el.id)?.focus({preventScroll:true});
 }
});
document.addEventListener('input',event=>{const r=current();if(r&&event.target.id==='manual-note')mutate(r,{coding_review_note:event.target.value});});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&(hasReadingSelection()||(!enabled&&!!lensFilter))&&event.target.closest('.reading-language')&&!event.target.closest('dialog,[role="dialog"],.reading-workbook-details')){
  event.preventDefault();
  const id=selected;
  showOverview();
  [...document.querySelectorAll('.reading-about [data-manual-clause]')].find(n=>n.dataset.manualClause===id)?.focus({preventScroll:true});
  return;
 }
 if(event.key!=='Enter'&&event.key!==' ')return;
 const t=event.target;if(t.matches('[data-manual-clause]')){event.preventDefault();t.click();return;}
 if(enabled&&t.matches('[data-source-block]')){event.preventDefault();const b=data.clauses.find(b=>b.id===t.dataset.sourceBlock);if(b){selected=null;chooseBlock(b);}}
},true);
const oldAnnotations=readingAnnotations;
readingAnnotations=function manualAnnotations(row,source){return state.language?.clauses.some(b=>b.source_only)?annotations():oldAnnotations(row,source);};
const oldTools=readingSourceTools;
readingSourceTools=function manualWorkbookTools(mode){
 const h=oldTools(mode);if(mode==='governance'||!state.language?.clauses.some(b=>b.source_only))return h;
 return h.replace(/<button type="button" class="reading-action" data-source-review>Review source text<\/button>/,'').replace(/<p class="micro">Source-only phase — coding is not enabled\.<\/p>/,'').replace('<p>Imports remain in this browser. Available years and annotations update from the selected file.</p>','<button type="button" class="reading-action" data-manual-mode>'+(enabled?'Exit coding mode':'Code clauses')+'</button><p>Edits and imports stay in this browser.</p>').replace('Download complete XLSX','Export XLSX').replace('Import language XLSX','Import XLSX').replace('Restore GitHub workbook','Restore GitHub version');
};
const oldRender=render;let lastKey='';
render=async function manualRender(){
 await ready;if(state.language)ensure();
 const key=state.route+':'+state.region+':'+state.year+':'+state.languageMode;
 if(key!==lastKey){selected=null;candidate=null;lensFilter='';reviewAll=false;lastKey=key;}
 await oldRender();
 if(state.route==='language'&&state.languageMode==='analysis'&&state.language?.clauses.some(b=>b.source_only)){
  const header=document.querySelector('.reading-language .reading-about>header');
  if(enabled&&header){const b=document.createElement('button');b.type='button';b.className='manual-use';b.dataset.manualAction='use';b.textContent='Select text to code';b.disabled=true;header.append(b);}
  refresh(false);
  refreshComparison();
 }
 updateWorkflowStatus();
};
window.ClauseCoding={parseBook,blockMarkup,writeToWorkbook,reportError:status,exportStarted,updateWorkflowStatus,scopeAnnotationCount};
})();