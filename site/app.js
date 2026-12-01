/* Power & Language rebuild: workbook-backed research prototype. */
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>{try{const u=new URL(String(s));return /^(https?):$/.test(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}};
const asset=p=>new URL(p,new URL('.',document.baseURI)).href;
const R=[['island','Vancouver Island'],['thompson','Thompson Okanagan'],['kootenay','Kootenay Rockies'],['northern','Northern BC'],['cariboo','Cariboo Chilcotin Coast']];
const DB={regions:[...R.map(([id,name])=>({id,name})),{id:'vcm',name:'Vancouver, Coast & Mountains'}],credits:[],map:null,fallbackOutline:null};
const rid=value=>{const s=String(value||'').trim().toLowerCase().replace(/\s+/g,' ');const prefix=s.match(/^(nb|cc|to|kr|vi)(?:[-_ ]|$)/)?.[1];return ({nb:'northern',cc:'cariboo',to:'thompson',kr:'kootenay',vi:'island'})[prefix]||(/northern/.test(s)?'northern':/(cariboo|chilcotin)/.test(s)?'cariboo':/(thompson|okanagan)/.test(s)?'thompson':/kootenay/.test(s)?'kootenay':/(island|vancouver island)/.test(s)?'island':null)};
const CODE=['process_type','process','participants','voice','institutional_priority','represented_beneficiary'];
const SELECT={process_type:['material','mental','relational','verbal','behavioural','existential','unclear'],voice:['active','passive','not_applicable','unclear'],institutional_priority:['destination_marketing','economic_development','industry_development','community_development','environmental_stewardship','indigenous_tourism','coordination_partnerships','other','not_expressed','unclear'],represented_beneficiary:['tourism_industry','members','residents_communities','destination_region','visitors_travellers','indigenous_peoples_nations','government','rdmo','other','not_expressed','non_social','unclear']};
const DEFINITION={process_type:'What kind of action, experience or state is represented?',process:'Which words express the process?',participants:'Who or what is involved, and in what role?',voice:'Is the process expressed in active or passive voice?',institutional_priority:'What objective or area of work is expressed?',represented_beneficiary:'Who or what is presented as receiving a benefit or support?'};
const PARTICIPANT_ROLES={material:['actor','goal','recipient','client','scope'],mental:['senser','phenomenon'],relational:['carrier','attribute','token','value','possessor','possessed'],verbal:['sayer','receiver','verbiage','target'],behavioural:['behaver','behaviour'],existential:['existent'],unclear:['other_role','unclear_role']};
const plain=x=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const text=(x,max=12000)=>typeof x==='string'&&x.length<=max?x:'';
const unsafeKey=k=>['__proto__','prototype','constructor'].includes(k);
function freshWorkspace(){return {version:1,overrides:{},customRows:[]}}
function cleanWorkspace(raw){const w=freshWorkspace();if(!plain(raw))return w;if(plain(raw.overrides))for(const [id,entry] of Object.entries(raw.overrides)){if(unsafeKey(id)||!text(id,160)||!plain(entry))continue;const values={};for(const k of [...CODE,'verbatim_text','text','annotations','corrected_text','status','reviewed_at_utc','heading_before','paragraph_id','source_order','source_review_status'])if(typeof entry.values?.[k]==='string'&&entry.values[k].length<=12000)values[k]=entry.values[k];w.overrides[id]={fingerprint:text(entry.fingerprint,300),values}}const source=Array.isArray(raw.customRows)?raw.customRows:Array.isArray(raw.rows)?raw.rows:[];w.customRows=source.map(x=>cleanAdjudicatorRow(x,true)).filter(Boolean).slice(0,1000);return w}
function visitorWorkspace(){try{return cleanWorkspace(JSON.parse(localStorage.getItem('rdmo-visitor-v1')||'{}'))}catch{return freshWorkspace()}}
function saveWorkspace(){try{localStorage.setItem('rdmo-visitor-v1',JSON.stringify(state.visitor))}catch{state.adjudicatorNotice='Browser storage is unavailable; export your work before leaving.'}}
const state={route:'home',languageMode:'analysis',slide:0,region:'island',year:null,language:null,governance:null,selected:null,query:'',corpusRegion:'all',corpusYear:'all',owner:false,edits:{},ownerRows:[],csrf:'',adjudicatorNotice:'',visitor:visitorWorkspace()};
const iconPaths={map:'<path d="M4 7 15 4l8 3 11-3v25l-11 3-8-3-11 3V7Z"/><path d="M15 4v25M23 7v25"/><circle cx="20" cy="16" r="3"/>',speech:'<path d="M4 6h28v18H17l-7 8v-8H4z" fill="currentColor" stroke="none"/>',governance:'<rect x="5" y="4" width="27" height="21"/><path d="M10 29h17M18 25v4M18 9v5M11 16h14M11 16v4M25 16v4"/><rect x="8" y="20" width="6" height="4" fill="currentColor" stroke="none"/><rect x="21" y="20" width="6" height="4" fill="currentColor" stroke="none"/>',performance:'<rect x="4" y="4" width="28" height="22"/><path d="M18 26v6M9 32h18M18 10v10l7 0a7 7 0 0 0-7-10Z"/><path d="M15 11a9 9 0 0 0-2 16" stroke-width="3"/>',document:'<path d="M8 3h16l7 7v25H8z"/><path d="M24 3v8h7M13 17h13M13 22h13M13 27h13"/><path d="M3 9v28h22"/>',home:'<path d="m3 16 15-13 15 13v18H22V23h-8v11H3z" fill="currentColor" stroke="none"/>'};
const svgIcon=(id,cls='')=>'<svg class="'+cls+'" viewBox="0 0 36 39" role="img" aria-label="'+esc(id)+'" focusable="false">'+(iconPaths[id]||'')+'</svg>';
function dateYear(v){if(v instanceof Date&&!Number.isNaN(+v))return v.getUTCFullYear();if(typeof v==='number'&&Number.isFinite(v)){const p=XLSX.SSF.parse_date_code(v);return p?.y||null}const d=new Date(v);if(!Number.isNaN(+d))return d.getUTCFullYear();const match=String(v??'').match(/\b(?:19|20)\d{2}\b/);return match?Number(match[0]):null}
let codebookRequest=null;
async function getText(file){
 try{
  if(file==='content/home/codebook.md'){
   if(!codebookRequest){
    const versioned=document.querySelector('meta[name="atlas-codebook"]')?.content;
    codebookRequest=fetch(asset(versioned||file),{cache:versioned?'default':'no-cache'}).then(r=>{if(!r.ok)throw new Error('Codebook unavailable');return r.text();}).catch(error=>{codebookRequest=null;throw error;});
   }
   return await codebookRequest;
  }
  const versioned=document.querySelector('meta[name="atlas-text:'+file+'"]')?.content;
  const r=await fetch(asset(versioned||file),{cache:versioned?'default':'no-cache'});return r.ok?await r.text():'';
 }catch{return ''}
}
function md(source){let out='',buffer=[];const flush=()=>{if(buffer.length){out+='<p>'+esc(buffer.join(' '))+'</p>';buffer=[]}};for(const line of source.replace(/\r/g,'').split('\n')){const s=line.trim(),m=s.match(/^(#{1,3})\s+(.+)$/);if(!s)flush();else if(m){flush();out+='<h'+m[1].length+'>'+esc(m[2])+'</h'+m[1].length+'>'}else buffer.push(s)}flush();return out}
function credit(id){return DB.credits.find(x=>x.id===id)||{}} function imageFor(id){const a=credit(id);return a.public_url||asset('assets/images/'+(a.filename||'terrain.svg'))} function creditLabel(id){const a=credit(id);return '<span class="slide-credit">'+(a.link?'<a target="_blank" rel="noopener noreferrer" href="'+esc(a.link)+'">'+esc(a.credit)+' ↗</a>':esc(a.credit||'Image source pending'))+'</span>'}
function rows(sheet,headerRow){const raw=XLSX.utils.sheet_to_json(sheet,{header:1,defval:''});const h=(raw[headerRow]||[]).map(x=>String(x).trim());return raw.slice(headerRow+1).filter(r=>r.some(x=>String(x).trim())).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))}
function parseLanguage(ab,name='language.xlsx'){
 const rawBook=XLSX.read(ab,{type:'array'}), wb=window.LanguageWorkbook?.unpack(XLSX,rawBook)||rawBook, index=wb.Sheets.Index, docs=[], clauses=[];
 if(index)for(const r of rows(index,1)){
   if(!r.source_id||!r.worksheet)continue;
   const date=String(r.capture_timestamp||r.capture_or_retrieval_date||'');
   docs.push({id:String(r.source_id),sheet:String(r.worksheet),region:rid(r.worksheet)||rid(r.source_id),url:String(r.source_url||''),original_url:String(r.original_url||''),date,capture_timestamp:date,year:dateYear(date)||dateYear(r.publication_date)||dateYear(r.source_id),status:String(r.source_verification_status||'pending_human_review'),title:String(r.page_title||r.worksheet),source_text_status:String(r.source_text_status||''),source_text_sha256:String(r.source_text_sha256||'')});
 }
 for(const n of wb.SheetNames){
   if(n==='Index'||n==='Source Decisions'||n==='Source Inventory'||n==='Clauses')continue;
   const sh=wb.Sheets[n],raw=XLSX.utils.sheet_to_json(sh,{header:1,defval:''});
   let hr=raw.findIndex(r=>String(r[0]).trim()==='clause_id');
   if(hr<0)hr=raw.findIndex(r=>String(r[0]).trim()==='row_id');
   if(hr<0)hr=raw.findIndex(r=>String(r[0]).trim()==='block_id');
   if(hr<0)continue;
   for(const r of rows(sh,hr)){
     const sourceOnly='block_id'in r,modern='row_id'in r,id=String(sourceOnly?r.block_id:(modern?r.row_id:r.clause_id)||''); if(!id)continue;
     const source=String(sourceOnly?r.source_id:(modern?r.about_id:r.source_id)||'');let d=docs.find(x=>x.id===source);
     if(!d){const date=String(modern?r.capture_date:'');d={id:source||n,sheet:n,region:rid(n),url:String(r.source_url||''),date,year:dateYear(date),status:String(modern?r.review_status:r.review_state||'pending_human_review'),title:n};docs.push(d)}
     clauses.push({id,source,region:d.region||rid(n),year:d.year,text:String(sourceOnly?(r.corrected_text||r.original_text):(modern?r.verbatim_text:r.original_clause)||''),process:String(sourceOnly?r.process_type:'Not coded')||'Not coded',process_words:String(sourceOnly?r.process:''),participants:String(sourceOnly?r.participants:''),voice:String(sourceOnly?r.voice:'Not coded')||'Not coded',institutional_priority:String(sourceOnly?r.institutional_priority:'Not coded')||'Not coded',represented_beneficiary:String(sourceOnly?r.represented_beneficiary:'Not coded')||'Not coded',actor:'Not coded',affected_participant:'Not coded',agency:'Not coded',modality:'Not coded',social_actor_representation:'Not coded',annotations:String(sourceOnly?(r.coding_review_note||r.source_review_note):(r.annotations||r.coding_note||'')),status:String(sourceOnly?(r.coding_review_status||r.source_review_status):(modern?r.review_status:r.review_state)||'Awaiting researcher review'),type:String(sourceOnly?r.block_kind:(r.text_type||'clause')),section:String(sourceOnly?r.heading_text:(modern?r.page_section:r.source_location)||''),block_id:String(sourceOnly?r.paragraph_id:(r.paragraph_id||r.block_id)||''),block_kind:String(sourceOnly?r.block_kind:(r.block_kind||'')),source_only:sourceOnly,heading_level:Number(r.heading_level)||null,list_marker:String(r.list_marker||''),source_review_status:String(r.source_review_status||''),source_review_note:String(r.source_review_note||''),original_text:String(r.original_text||''),corrected_text:String(r.corrected_text||''),heading_before:'',join_after:' ',source_order:Number(r.source_order)||null,url:String(r.source_url||d.url||'')});
   }
 }
 if(!clauses.length)throw Error('No recognized language rows. Expected legacy Index/document sheets or region sheets.');
 const structure={};
 for(const row of clauses){
   const item=structure[row.source]||(structure[row.source]={blocks:{},before:{},styles:{},separators:{}});
   if(row.block_id)item.blocks[row.id]=row.block_id;
   if(row.heading_before)item.before[row.id]=row.heading_before.split(/\n/).map(line=>{
     const match=line.match(/^(#{2,3})\s+(.+)$/);
     return {level:match?.[1]?.length||3,text:match?.[2]||line};
   });
   if(row.block_kind==='lead')item.styles[row.id]='lead';
   if(row.join_after!==undefined)item.separators[row.id]=row.join_after;
 }
 window.SourceStructure=structure;
 return {name,docs,clauses,workbookBytes:ab,years:[...new Set(docs.map(d=>d.year).filter(Number.isFinite))].sort((a,b)=>a-b),rows:clauses.length};
}
const GOVERNANCE_SECTORS=[
 ['Accommodation','#728eb2'],
 ['Food and beverage','#b48951'],
 ['Transportation','#8178a9'],
 ['Recreation and culture','#5f955f'],
 ['Tourism services','#438b83'],
 ['Business associations','#ab774e'],
 ['Government','#416b8b'],
 ['Indigenous governance','#967443'],
 ['Community organizations','#b76f64'],
 ['Other economic activities','#657c73'],
 ['Unknown','#a4ada0']
];
const LEGACY_GOVERNANCE_SECTORS=[
 ['Food and Beverage','#b48951'],
 ['Accommodations','#728eb2'],
 ['Recreation','#5f955f'],
 ['Transportation','#8178a9'],
 ['Services','#438b83'],
 ['Community','#b76f64'],
 ['First Nations and Indigenous Peoples','#967443'],
 ['Unknown','#a4ada0']
];
function parseGovernance(ab,name='governance.xlsx'){
 const wb=XLSX.read(ab,{type:'array'}),b=wb.Sheets.Board,s=wb.Sheets.Sources,t=wb.Sheets.Snapshots;
 if(!b||!s)throw Error('Governance workbook requires Board and Sources sheets.');
 const fields=['record_id','organization','record_date','member_name','role','affiliation','sector','source_id','source_url','verification_status','notes'];
 const sourceFields=['source_id','organization','title','document_date','capture_date','source_url','publisher','verification_status','notes'];
 const snapshotFields=['organization','sample_year','about_source_id','about_capture_date','board_observation_date','board_observation_basis','coverage_status','source_id','publication_note'];
 const has=(sheet,required)=>{const header=(XLSX.utils.sheet_to_json(sheet,{header:1,defval:''})[0]||[]).map(x=>String(x).trim());return required.every(k=>header.includes(k));};
 if(!has(b,fields)||!has(s,sourceFields))throw Error('Governance Board or Sources schema is not recognized.');
 if(t&&!has(t,snapshotFields))throw Error('Governance Snapshots schema is not recognized.');
 const board=rows(b,0),sources=rows(s,0),snapshots=t?rows(t,0):null;
 // Imported earlier workbooks retain their own taxonomy; never reinterpret
 // the old Community/Services labels as revised institutional categories.
 const currentLabels=new Set(GOVERNANCE_SECTORS.map(([label])=>label));
 const legacyLabels=new Set(LEGACY_GOVERNANCE_SECTORS.map(([label])=>label));
 const legacy=board.some(r=>legacyLabels.has(r.sector)&&!currentLabels.has(r.sector));
 const revised=board.some(r=>currentLabels.has(r.sector)&&!legacyLabels.has(r.sector));
 if(legacy&&revised)throw Error('Governance workbook mixes earlier and revised affiliation categories. Use one classification scheme.');
 const legacySectors=legacy&&!revised;
 const sourceMap=new Map(sources.map(r=>[String(r.source_id),r]));
 if(snapshots){
  const keys=new Set(),ids=new Set();
  if(sourceMap.size!==sources.length)throw Error('Duplicate governance source IDs.');
  for(const r of board){
   const id=String(r.record_id);
   if(!id||ids.has(id)||!sourceMap.has(String(r.source_id)))throw Error('Invalid or duplicate governance Board record: '+id);
   ids.add(id);
  }
  for(const x of snapshots){
   const region=rid(x.organization),year=Number(x.sample_year),source=sourceMap.get(String(x.source_id)),key=region+'|'+year;
   if(!region||!Number.isInteger(year)||year<1000||year>9999||keys.has(key)||!source||rid(source.organization)!==region||!x.about_source_id||!x.about_capture_date||!x.coverage_status||!x.publication_note)
    throw Error('Invalid or duplicate governance sample: '+key);
   const available=String(x.coverage_status).toLowerCase()!=='unavailable';
   if(available&&(!x.board_observation_date||String(source.verification_status).toLowerCase()!=='verified'))throw Error('Missing verified observation for governance sample: '+key);
   keys.add(key);
  }
 }
 const years=[...new Set((snapshots?snapshots.map(r=>Number(r.sample_year)):[...board.map(r=>dateYear(r.record_date)),...sources.map(r=>dateYear(r.document_date)||dateYear(r.capture_date))]).filter(Number.isFinite))].sort((a,b)=>a-b);
 return {name,board,sources,snapshots,years,legacySectors,rows:board.length};
}
function governanceRegionYears(g,region){
 if(!g)return [];
 const values=g.snapshots?g.snapshots.filter(x=>rid(x.organization)===region).map(x=>Number(x.sample_year)):[...g.board.filter(x=>rid(x.organization)===region).map(x=>dateYear(x.record_date)),...g.sources.filter(x=>rid(x.organization)===region).map(x=>dateYear(x.document_date)||dateYear(x.capture_date))];
 return [...new Set(values.filter(Number.isFinite))].sort((a,b)=>a-b);
}
function governanceSample(g,region,year){
 const snapshot=g?.snapshots?.find(x=>rid(x.organization)===region&&Number(x.sample_year)===year)||null;
 const source=snapshot?g.sources.find(x=>String(x.source_id)===String(snapshot.source_id)):null;
 const unavailable=!!snapshot&&String(snapshot.coverage_status).toLowerCase()==='unavailable';
 const entries=!g||unavailable?[]:g.snapshots?(snapshot?g.board.filter(r=>rid(r.organization)===region&&String(r.source_id)===String(snapshot.source_id)):[]):g.board.filter(r=>rid(r.organization)===region&&dateYear(r.record_date)===year);
 const verified=entries.filter(r=>String(r.verification_status).toLowerCase()==='verified');
 const palette=g?.legacySectors?LEGACY_GOVERNANCE_SECTORS:GOVERNANCE_SECTORS;
 const sectorFor=r=>palette.some(([label])=>label===r.sector)?r.sector:'Unknown';
 const counts=palette.map(([label,color])=>({label,color,count:verified.filter(r=>sectorFor(r)===label).length}));
 return {snapshot,source,unavailable,entries,verified,counts,sectorFor};
}
// One composition model serves the chart, observation details and tests.
// X positions refer to paired About-page sample years, not board tenure.
function governanceComposition(g,region,measure='share'){
 const years=governanceRegionYears(g,region);
 const samples=years.map(year=>{
  const sample=governanceSample(g,region,year),n=sample.verified.length;
  const coverage=sample.snapshot?.coverage_status||'Unpaired observation';
  const warning=sample.unavailable||!n?'Unavailable':/conflict/i.test(coverage)?'Conflicting sources':/partial|incomplete/i.test(coverage)?'Partial list':!sample.snapshot?'Unpaired observation':'';
  return {year,n,available:!sample.unavailable&&n>0,coverage,warning,snapshot:sample.snapshot,counts:sample.counts};
 });
 const palette=g?.legacySectors?LEGACY_GOVERNANCE_SECTORS:GOVERNANCE_SECTORS;
 const categories=palette.filter(([label])=>samples.some(s=>s.available&&s.counts.some(c=>c.label===label&&c.count>0))).map(([label,color])=>({label,color}));
 const max=measure==='count'?Math.max(4,Math.ceil(Math.max(0,...samples.map(s=>s.n))/4)*4):100;
 const first=years[0],last=years.at(-1);
 for(const s of samples){
  s.x=first===last?500:40+920*(s.year-first)/(last-first);
  let lower=0;
  s.bands=s.available?categories.map(c=>{
   const count=s.counts.find(r=>r.label===c.label)?.count||0,share=100*count/s.n,upper=lower+(measure==='count'?count:share);
   const band={...c,count,share,lower,upper};
   lower=upper;return band;
  }):[];
 }
 const spans=samples.slice(1).flatMap((b,i)=>samples[i].available&&b.available?[{a:samples[i],b}]:[]);
 return {samples,categories,spans,max,measure};
}
window.AtlasParse={parseLanguage,parseGovernance,governanceSample,governanceRegionYears,governanceComposition};
function activeData(){return state.route==='governance'?state.governance:state.language}
function years(){return activeData()?.years||[]}
function regionYears(){let list=[];if(state.route==='governance'){return governanceRegionYears(state.governance,state.region)}else list=(state.language?.docs||[]).filter(d=>d.region===state.region).map(d=>d.year);return [...new Set(list.filter(Number.isFinite))].sort((a,b)=>a-b)}
function chooseYear(preferRegion=false){const y=years();if(!y.length){state.year=null;return}const regional=regionYears();if(!y.includes(state.year)||(preferRegion&&regional.length&&!regional.includes(state.year)))state.year=regional[0]??y[0]}
function timeline(){const y=state.route==='language'?regionYears():years();if(!y.length)return '<section class="timeline"><p class="empty">No dated source records are available. The timeline is disabled.</p></section>';const i=Math.max(0,y.indexOf(state.year)), p=y.length>1?i/(y.length-1)*100:0;return `<section class="timeline" aria-label="Source chronology"><div class="timeline-labels">${y.map((v,n)=>`<button type="button" data-year="${v}" style="left:${y.length>1?n/(y.length-1)*100:50}%" aria-current="${v===state.year}">${v}</button>`).join('')}</div><div class="timeline-track" style="--progress:${p}%"><div class="timeline-notches">${y.map((_,n)=>`<span style="left:${y.length>1?n/(y.length-1)*100:50}%"></span>`).join('')}</div><input id="time-slider" type="range" min="0" max="${y.length-1}" step="1" value="${i}" aria-label="Select source year"></div><div class="timeline-caption"><span>OBSERVED SOURCE DATES</span><span>SELECTED ${state.year}</span></div></section>`}
function tabs(){return `<div class="rdmo-tabs" role="group" aria-label="Choose a B.C. tourism region">${R.map(([id,n])=>`<button class="region-button" data-region="${id}" aria-pressed="${id===state.region}">${n}</button>`).join('')}</div>`}
function head(t,s){return `<div class="page-head"><div><h1 class="page-title">${t}</h1><p class="page-subtitle">${esc(s)}</p></div></div>`}
function toolbar(kind){const d=kind==='language'?state.language:state.governance, label=kind[0].toUpperCase()+kind.slice(1),origin=d?.origin==='imported'?'Imported workbook':'Repository workbook';return `<div class="corpus-toolbar workbook-toolbar"><div class="field"><label>${label} source</label><span class="chip">${d?.origin==='imported'?'Imported: '+esc(d?.name||'unknown'):('GitHub: '+(kind==='language'?'RDMO_about_coding_review.xlsx':'governance.xlsx'))}</span></div><div class="field"><label for="${kind}-import">Import ${label} XLSX</label><input id="${kind}-import" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></div><button class="plain-btn" data-restore="${kind}">Restore repository version</button><span class="micro">${d?.rows??0} rows · ${d?.years.join(', ')||'no observed dates'} · ${kind==='language'?'pending human review':'verified rows only count'}</span></div>`}
function panel(title,sub,content){return `<section class="panel"><header class="panel-head"><h2 class="panel-title">${esc(title)}</h2></header><p class="panel-subtitle">${esc(sub)}</p>${content}</section>`}
function language(){chooseYear();const d=state.language;if(!d)return head('The language <br>of a destination','Loading workbook…');const all=d.clauses.filter(x=>x.region===state.region&&x.year===state.year), selected=all.find(x=>x.id===state.selected)||all[0];const count=k=>all.reduce((a,x)=>{const key=x[k]||'Not coded';a[key]=(a[key]||0)+1;return a},{}), proc=count('process');const bars=Object.entries(proc).map(([k,v])=>`<div class="theme-item"><div class="theme-label"><span>${esc(k)}</span><span>${v}</span></div><div class="bar-bg"><div class="bar-fill" style="width:${all.length?v/all.length*100:0}%">${all.length?Math.round(v/all.length*100):0}%</div></div></div>`).join('')||'<p class="empty">No source for this organization and year.</p>';
 const excerpts=all.map(x=>`<button class="excerpt" data-excerpt="${esc(x.id)}" aria-pressed="${x.id===selected?.id}"><div class="excerpt-meta"><span>${esc(x.source)} · ${state.year}</span><span>${esc(x.status)}</span></div><p>${esc(x.text)}</p><div class="excerpt-doc">${safeUrl(x.url)?'Source link available':'Source URL unavailable'}</div></button>`).join('')||'<p class="empty">No source for this organization and year.</p>';
 const tags=selected?['process','actor','agency','modality'].map(k=>`<div class="metric"><div class="metric-head"><span>${k}</span></div><p>${esc(selected[k])}</p></div>`).join(''):'<p class="empty">Choose a passage when one is available.</p>';
 return `<div class="corner-meta">CMNS 3500 · WORKBOOK READER</div>${head('The language <br>of a destination','Model-proposed coding shown as pending human review.')}${toolbar('language')}${tabs()}<div class="selected-region"><span>${R.find(x=>x[0]===state.region)[1]}</span><span class="selected-period">${state.year||'NO DATE'} / SOURCE OBSERVATION</span></div>${timeline()}<div class="analytics-panels">${panel('Coded processes','Counts of model proposals; denominator is the selected source sample.',`<div class="scroll-pane">${bars}</div><div class="panel-foot">${all.length} PROPOSED CLAUSES / PENDING HUMAN REVIEW</div>`)}${panel('Authentic passages','Exact workbook excerpts; select one to inspect.',`<div class="scroll-pane excerpt-list">${excerpts}</div><div class="panel-foot"><button class="panel-action" data-open-sources>VIEW SELECTED SOURCE DOCUMENTS ↗</button></div>`)}${panel('Categorical tags','No certainty, obligation, or 0–100 score is inferred.',`<div class="metrics">${tags}</div><div class="panel-foot">${selected?'SELECTED PASSAGE / PENDING':'NO PASSAGE SELECTED'}</div>`)}</div>`}
function governance(){chooseYear();const g=state.governance;if(!g)return head('Who speaks for<br>a destination?','Loading governance schema…');const org=R.find(x=>x[0]===state.region)[1], rows=g.board.filter(x=>rid(x.organization)===state.region&&dateYear(x.record_date)===state.year), verified=rows.filter(x=>String(x.verification_status).toLowerCase()==='verified');const sectors={};verified.forEach(x=>sectors[x.sector||'Unknown']=(sectors[x.sector||'Unknown']||0)+1);const roster=verified.map(x=>`<article class="member"><div class="avatar"><span aria-hidden="true">○</span></div><b>${esc(x.member_name||'Name withheld')}</b><span>${esc(x.role)}</span><span>${esc(x.affiliation||'Affiliation not stated')}</span></article>`).join('')||'<p class="empty">No verified board records yet.</p>';const links=[...new Set(rows.map(x=>safeUrl(x.source_url)).filter(Boolean))].map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">SOURCE ↗</a>`).join(' · ');return `<div class="corner-meta">CMNS 3500 · GOVERNANCE REGISTER</div>${head('Who speaks for<br>a destination?','Board composition uses independently verified observations only.')}${toolbar('governance')}${tabs()}<div class="selected-region"><span>${org}</span><span class="selected-period">${state.year||'NO DATE'} / DOCUMENTED OBSERVATION</span></div>${timeline()}<div class="governance-layout"><div class="board-roster">${roster}</div><div><div class="board-legend">${Object.entries(sectors).map(([k,v])=>`<span><i></i>${esc(k)} · ${v}/${verified.length}</span>`).join('')||'<span>Pending and excluded records are not composition findings.</span>'}</div><div class="board-footnote">${rows.length-verified.length} pending/excluded records are shown only as uncertainty or citation. Board dates do not establish continuous tenure. ${links} <button class="panel-action" data-open-sources>VIEW SOURCE DOCUMENTS ↗</button></div></div></div>`}
const slides=[{label:'Project',md:'home/project.md',image:'project-photo'},{label:"B.C.'s RDMOs",md:'home/rdmos.md',image:'rdmo-photo'},{label:'Codebook',md:'home/codebook.md',image:'project-photo'}];
let carouselDirection='next';
async function home(){const slide=slides[state.slide],body=md(await getText('content/'+slide.md)),isCodebook=slide.label==='Codebook';return '<div class="corner-meta">THOMPSON RIVERS UNIVERSITY | CMNS 3500 | FALL 2026</div><div class="home-head"><h1 class="page-title">Who speaks for<br>a destination?</h1><p class="page-subtitle">A historical study of the language, leadership and stated priorities of<br>British Columbia’s regional tourism organizations</p></div><div class="carousel-wrap"><div class="slide-tabs">'+slides.map((s,i)=>'<button type="button" class="slide-tab" data-slide="'+i+'" aria-pressed="'+(i===state.slide)+'"><span class="slide-tab-label">'+esc(s.label)+'</span></button>').join('')+'</div><section class="slide-panel slide-enter-'+carouselDirection+' '+(isCodebook?'codebook':'home-blurb')+'" aria-label="'+esc(slide.label)+' slide">'+(slide.label==='Codebook'?'':'<img class="hero-background" alt="" src="'+esc(imageFor(slide.image))+'"><div class="slide-cover"></div>')+'<div class="slide-text prose"'+(isCodebook?'':' tabindex="0" role="region" aria-label="'+esc(slide.label)+' text"')+'>'+(isCodebook?body:body.replace(/<p>Sources: /g,'<p class="slide-sources">Sources: '))+'</div><div class="carousel-arrows"><button data-prev-slide aria-label="Previous slide">←</button><button data-next-slide aria-label="Next slide">→</button></div><span class="slide-counter">'+(state.slide+1)+' / '+slides.length+'</span>'+(slide.label==='Codebook'?'':creditLabel(slide.image))+'</section></div>'}
const TOURISM_ARCGIS_LAYER='https://delivery.maps.gov.bc.ca/arcgis/rest/services/whse/bcgw_pub_whse_legal_admin_boundaries/MapServer/26',TOURISM_ARCGIS_QUERY=TOURISM_ARCGIS_LAYER+'/query',TOURISM_CATALOGUE='https://catalogue.data.gov.bc.ca/dataset/ffb86efe-f74a-4e8d-acde-cbd7298bbc27';
const xy=(lon,lat)=>[(Number(lon)+140)*24.4+12,(60.4-Number(lat))*37.5+12];
function polygonPaths(coordinates){return coordinates.map(polygon=>{const rings=Array.isArray(polygon[0]?.[0])?polygon:[polygon];return rings.map(ring=>ring.map((pt,i)=>{const [x,y]=xy(pt[0],pt[1]);return(i?'L':'M')+x.toFixed(1)+','+y.toFixed(1)}).join(' ')+'Z').join(' ')}).join(' ')}
const tourismRegionId=name=>{const k=String(name||'').toLowerCase();return k.includes('vancouver island')?'island':(k.includes('thompson')||k.includes('okanagan'))?'thompson':k.includes('kootenay')?'kootenay':k.includes('northern')?'northern':(k.includes('cariboo')||k.includes('chilcotin'))?'cariboo':(k.includes('vancouver')||k.includes('coast mountains'))?'vcm':null};
function polygonLabelPoint(g){const rings=(g.type==='MultiPolygon'?g.coordinates[0]:g.coordinates)[0];const points=rings.map(p=>xy(p[0],p[1]));return points.reduce((a,p)=>[a[0]+p[0]/points.length,a[1]+p[1]/points.length],[0,0])}
function officialTourismFeatures(payload){if(payload?.type!=='FeatureCollection'||payload.features?.length!==6)throw Error('Expected exactly six B.C. Tourism Region features');const ids=new Set();const features=payload.features.map(feature=>{const id=tourismRegionId(feature.properties?.TOURISM_REGION_NAME);if(!id||ids.has(id))throw Error('Unknown or repeated official tourism region');ids.add(id);return{id,name:feature.properties.TOURISM_REGION_NAME,geometry:feature.geometry,labelPoint:polygonLabelPoint(feature.geometry)}});if(ids.size!==6)throw Error('Official tourism regions incomplete');return features}
function mapPins(){return DB.regions.map((r,i)=>{const p=DB.map?.features?.find(f=>f.id===r.id)?.labelPoint||[325,250];return '<g class="map-pin" data-map-select="'+esc(r.id)+'" role="button" tabindex="0" aria-label="Select '+esc(r.name)+'" aria-pressed="'+(state.region===r.id)+'" transform="translate('+p[0].toFixed(1)+','+p[1].toFixed(1)+')"><circle r="13"/><text dy="4">'+(i+1)+'</text></g>'}).join('')}
function mapSvg(){if(DB.map?.status!=='official')return '<div class="map-box"><div class="map-loading" role="status">Retrieving six official B.C. tourism region boundaries…</div></div>';const fills={island:'#a8b9a7',thompson:'#95ad9a',kootenay:'#b3c0aa',northern:'#b7c8b7',cariboo:'#a4b5a1',vcm:'#b2c5b4'};const outlines=DB.map.features.map(f=>'<path data-map-select="'+esc(f.id)+'" class="map-region '+(state.region===f.id?'selected':'')+'" style="--region-fill:'+fills[f.id]+'" d="'+polygonPaths(f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates])+'" role="button" tabindex="0" aria-pressed="'+(state.region===f.id)+'" aria-label="Select '+esc(f.name)+'"></path>').join('');return '<div class="map-box"><div class="map-figure-heading"><span>BC / TOURISM REGIONS</span><span>01—06</span></div><svg data-map-source="bc-tourism-regions" viewBox="0 0 650 500" role="group" aria-label="Six official B.C. Tourism Region boundaries">'+outlines+mapPins()+'</svg><div class="map-caption">Approximate Tourism Regions of B.C. · <a href="'+TOURISM_ARCGIS_LAYER+'" target="_blank" rel="noopener noreferrer">Source ↗</a></div></div>'}
function readTourismCache(){try{const r=JSON.parse(localStorage.getItem('power-language:tourism-regions:cache:v1')||'null');return r?.payload?officialTourismFeatures(r.payload):null}catch{return null}}
async function loadOfficialTourismMap(){const cached=readTourismCache();if(cached){DB.map={status:'official',features:cached};render();return}try{const q=new URLSearchParams({where:'1=1',outFields:'TOURISM_REGION_ID,TOURISM_REGION_NAME',returnGeometry:'true',outSR:'4326',f:'geojson'});const response=await fetch(TOURISM_ARCGIS_QUERY+'?'+q);const payload=await response.json();DB.map={status:'official',features:officialTourismFeatures(payload)};localStorage.setItem('power-language:tourism-regions:cache:v1',JSON.stringify({payload}));render()}catch(error){DB.map={status:'error'};console.warn('Official B.C. tourism map unavailable',error);render()}}
async function profiles(){const current=R.find(x=>x[0]===state.region)||['vcm','Vancouver, Coast & Mountains'],body=md(await getText('content/profiles/'+state.region+'.md'));return '<div class="corner-meta">THOMPSON RIVERS UNIVERSITY | CMNS 3500 | FALL 2026</div>'+head("B.C.'s Regional Destination <br>Marketing Organizations",'Regional profiles and official tourism-region geography.')+tabs()+'<div class="profile-body"><section class="profile-copy"><span class="profile-index">'+(state.region==='vcm'?'OUT OF SCOPE':'REGION '+String(R.findIndex(x=>x[0]===state.region)+1).padStart(2,'0')+' / 05')+'</span><h2 class="profile-name">'+esc(current[1])+'</h2><div class="prose">'+body+'</div></section>'+mapSvg()+'</div>'}
function docs(){const l=state.language?.docs||[],g=state.governance?.sources||[];return [...l.map(x=>({id:x.id,region:x.region,year:x.year,type:'Language source',title:x.sheet,url:x.url,date:x.date,basis:'capture/retrieval'})),...g.map(x=>({id:x.source_id,region:rid(x.organization),year:dateYear(x.document_date)||dateYear(x.capture_date),type:'Governance source',title:x.title,url:x.source_url,date:x.document_date||x.capture_date,basis:x.document_date?'document date':'capture date'}))]}
function corpus(){return ''; /* Replaced by canonical-workflow.js */}
function cleanAdjudicatorRow(raw,custom=false){if(!plain(raw)||!text(raw.row_id||raw.id,160))return null;const r={row_id:text(raw.row_id||raw.id,160),about_id:text(raw.about_id||raw.source,180),source_url:text(raw.source_url||raw.url,2000),verbatim_text:text(raw.verbatim_text||raw.text),text:text(raw.text||raw.verbatim_text),fingerprint:text(raw.fingerprint,300),annotations:text(raw.annotations),status:text(raw.status,80)||'Pending',type:text(raw.text_type||raw.type,70)||'clause',section:text(raw.page_section||raw.section,600),source_order:Number(raw.source_order)||null,capture_date:text(raw.capture_date,100),publication_date:text(raw.publication_date,100),corrected_text:text(raw.corrected_text??raw.decisions?.source?.data?.corrected_text),review:plain(raw.review)?{accepted:raw.review.accepted===true,source:text(raw.review.source,80),code:text(raw.review.code,80)}:null,original:{},draft:{}};for(const f of CODE){const v=text(raw[f]??(f==='process_type'?raw.process:f==='agency_voice'?raw.agency:''),600);r.original[f]=v;r.draft[f]=text(raw.draft?.[f]??raw.decisions?.code?.data?.codes?.[f]??v,600)}if(custom)r.custom=true;return r}
function workbookRows(){return []}
function currentRows(){return []}
function currentRow(){const a=currentRows();return a.find(r=>r.row_id===state.selected)||a[0]}
function rowStatus(r){return r?.status||'Pending'}
function putVisitor(r,values){if(r.custom)Object.assign(r,values);else{const old=state.visitor.overrides[r.row_id];const prior=old?.fingerprint===r.fingerprint?old:{fingerprint:r.fingerprint,values:{}};state.visitor.overrides[r.row_id]={...prior,values:{...prior.values,...values}}}saveWorkspace()}
function codeField(field,r){const original=r.original?.[field]??'',value=r.draft?.[field]??r[field]??'',id='code-'+field,label=field.replaceAll('_',' '),tip=DEFINITION[field];if(field==='participants'){const process=r.draft?.process_type||r.process_type||'unclear',roles=PARTICIPANT_ROLES[process]||PARTICIPANT_ROLES.unclear;return `<div class="field adjudicator-code"><label for="${id}" title="${esc(tip)}">Participants <span aria-hidden="true">ⓘ</span></label><input id="${id}" data-code="${field}" list="participant-roles" value="${esc(value)}" placeholder="role: original words" title="${esc(tip)}"><datalist id="participant-roles">${roles.map(role=>`<option value="${esc(role)}: ">${esc(role)}</option>`).join('')}</datalist><span class="micro">Use Codebook v0.8 role options for the selected process type.</span></div>`}if(SELECT[field]){const options=SELECT[field].includes(value)?SELECT[field]:[value,...SELECT[field]];return `<div class="field adjudicator-code"><label for="${id}" title="${esc(tip)}">${esc(label)} <span aria-hidden="true">ⓘ</span></label><select id="${id}" data-code="${field}" title="${esc(tip)}">${options.map(v=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(v===value&&!SELECT[field].includes(v)?'Other current value: '+v:v)}</option>`).join('')}</select><span class="micro">${value!==original?'EDITED · ':''}Original AI proposal: ${esc(original||'not coded')}</span></div>`}return `<div class="field adjudicator-code"><label for="${id}" title="${esc(tip)}">${esc(label)} <span aria-hidden="true">ⓘ</span></label><input id="${id}" data-code="${field}" value="${esc(value)}" title="${esc(tip)}"><span class="micro">${value!==original?'EDITED · ':''}Original AI proposal: ${esc(original||'not coded')}</span></div>`}
function adjudicator(){return ''}
function modal(){const list=state.route==='governance'?(state.governance?.sources||[]):(state.language?.docs||[]);$('#modal-title').textContent='Loaded source register';$('#modal-body').innerHTML=list.length?list.map(d=>`<div class="source-item"><div class="source-title">${esc(d.title||d.id)}</div><p>${esc(d.date||d.document_date||d.capture_date||'Date unavailable')} · ${esc(d.status||d.verification_status||'pending')}</p>${safeUrl(d.url||d.source_url)?`<a target="_blank" rel="noopener" href="${esc(safeUrl(d.url||d.source_url))}">OPEN SOURCE ↗</a>`:''}</div>`).join(''):'<p class="empty">No source records.</p>';$('#sources-modal').hidden=false;}
let renderId=0;async function render(){const id=++renderId;let v=state.route==='home'?await home():state.route==='profiles'?await profiles():state.route==='language'?(state.languageMode==='review'?adjudicator():language()):state.route==='governance'?governance():state.route==='corpus'?corpus():state.route==='ai-disclosure'?await aiDisclosure():adjudicator();if(id!==renderId)return;$('#view').innerHTML=v;$$('#dock a').forEach(a=>{if(a.dataset.route===state.route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});$$('[data-icon]').forEach(el=>el.innerHTML=svgIcon(el.dataset.icon))}
async function load(kind,file,name){if(file.size>10*1024*1024)throw Error('Import exceeds the 10 MB limit.');const ab=await file.arrayBuffer();const data=kind==='language'?parseLanguage(ab,name):parseGovernance(ab,name);if(data.rows>50000)throw Error('Import exceeds the 50,000-row limit.');data.origin='imported';state[kind]=data;chooseYear();render()}
async function restore(kind){const f=kind==='language'?'data/language.xlsx':'data/governance.xlsx';const versioned=kind==='governance'?document.querySelector('meta[name="atlas-governance"]')?.content:null;const r=await fetch(asset(versioned||f),kind==='governance'?{cache:versioned?'default':'no-cache'}:{});if(!r.ok)throw Error(`${f} is unavailable; import a local workbook to continue.`);const ab=await r.arrayBuffer();const data=kind==='language'?parseLanguage(ab,f):parseGovernance(ab,f);data.origin='repository';state[kind]=data;chooseYear()}
function download(name,data,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function visitorValues(r){const values={};for(const f of CODE)values[f]=$('#code-'+f)?.value||'';values.annotations=$('#adjudicator-note')?.value||'';values.corrected_text=$('#corrected-text')?.value||'';if(r.custom){values.verbatim_text=values.text=r.verbatim_text||r.text||''}return values}
async function adjudicate(kind){return window.CanonicalWorkbook?.exportCanonical?.()}
function exportWorkspace(){return exportOwner()}
async function exportOwner(){
 if(window.CanonicalWorkbook?.exportCanonical)return window.CanonicalWorkbook.exportCanonical();
 if(!state.language?.workbookBytes)return;
 download('RDMO_about_coding_review.xlsx',state.language.workbookBytes,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
document.addEventListener('click',async e=>{const q=e.target.closest.bind(e.target);if(q('#dock a'))return;if(q('[data-language-mode]')){
  const mode=q('[data-language-mode]').dataset.languageMode;
  if(state.route!=='language'||!['analysis','review'].includes(mode))return;
  state.languageMode=mode;
  if(mode==='analysis' && window.LanguageMatrix?.ui)window.LanguageMatrix.ui.view='timeline';
  state.adjudicatorNotice='';
  render();
}else if(q('[data-region]')){state.region=q('[data-region]').dataset.region;state.selected=null;chooseYear(true);render()}else if(q('[data-map-select]')){state.region=q('[data-map-select]').dataset.mapSelect;state.selected=null;chooseYear(true);render()}else if(q('[data-year]')){state.year=+q('[data-year]').dataset.year;state.selected=null;render()}else if(q('[data-slide]')){const next=+q('[data-slide]').dataset.slide;carouselDirection=next<state.slide?'prev':'next';state.slide=next;render()}else if(q('[data-prev-slide]')){carouselDirection='prev';state.slide=(state.slide+slides.length-1)%slides.length;render()}else if(q('[data-next-slide]')){carouselDirection='next';state.slide=(state.slide+1)%slides.length;render()}else if(q('[data-excerpt]')){state.selected=q('[data-excerpt]').dataset.excerpt;render()}else if(q('[data-open-sources]'))modal();else if(q('.close-modal')||e.target.id==='sources-modal'){$('#sources-modal').hidden=true}else if(q('[data-restore]')){try{await restore(q('[data-restore]').dataset.restore);render()}catch(err){alert(err.message)}}else if(q('[data-export-csv]')){const cell=v=>`"${String(v??'').replaceAll('"','""').replace(/^[=+\-@\t]/,"'$&")}"`;download('research-corpus.csv',['id,year,region,type,title,source_url,date_basis',...docs().map(x=>[x.id,x.year,x.region,x.type,x.title,x.url,x.basis].map(cell).join(','))].join('\r\n'),'text/csv')}else if(q('[data-approve]'))await adjudicate('approve');else if(q('[data-reject]'))await adjudicate('reject');else if(q('[data-export-json]'))exportWorkspace();else if(q('[data-export-xlsx]'))await exportOwner();else if(q('[data-row-prev]')||q('[data-row-next]')){const a=currentRows(),i=Math.max(0,a.findIndex(x=>x.row_id===currentRow()?.row_id));if(a.length){const id=a[(i+(q('[data-row-prev]')?a.length-1:1))%a.length].row_id;(state.selected=id,render())}}});
document.addEventListener('change',async e=>{if(e.target.matches('#language-import,#governance-import')){try{const f=e.target.files[0];if(f)await load(e.target.id.split('-')[0],f,f.name)}catch(err){alert(err.message);render()} }if(e.target.id==='time-slider'){state.year=years()[+e.target.value];state.selected=null;render()}if(['corpus-region','corpus-year'].includes(e.target.id)){state[{ 'corpus-region':'corpusRegion','corpus-year':'corpusYear'}[e.target.id]]=e.target.value;render()}});
document.addEventListener('input',e=>{if(e.target.id==='corpus-search'){  const caret=e.target.selectionStart;state.query=e.target.value;  render().then(()=>{const input=$('#corpus-search');if(input){input.focus();if(caret!==null)input.setSelectionRange(caret,caret);}});}if(e.target.dataset.code||e.target.dataset.adjudicatorText||e.target.dataset.adjudicatorNote||e.target.dataset.verbatimText){const r=currentRow();if(!r||state.owner)return;const values={};if(e.target.dataset.code)values[e.target.dataset.code]=e.target.value;if(e.target.dataset.adjudicatorText)values.corrected_text=e.target.value;if(e.target.dataset.adjudicatorNote)values.annotations=e.target.value;if(e.target.dataset.verbatimText)values.verbatim_text=values.text=e.target.value;putVisitor(r,values)}});
function routeFromHash(){
  const path=location.hash.slice(1)||'home';
  state.languageMode=path==='adjudicator'?'review':'analysis';
  state.route=['home','profiles','language','governance','corpus','ai-disclosure'].includes(path)?path:path==='adjudicator'?'language':'home';
  if(state.route==='home'){state.slide=0;carouselDirection='next';}
  if(state.route==='profiles'){state.region='island';state.selected=null;}
  if(path==='adjudicator')history.replaceState(null,'',location.pathname+location.search+'#language');
}
window.addEventListener('hashchange',()=>{routeFromHash();chooseYear(true);render()});
(async()=>{try{const credits=await fetch(asset('assets/images/attributions.csv')).then(r=>r.text());DB.credits=credits.trim().split(/\r?\n/).slice(1).map(line=>{const q=line.match(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)||[];const a=q.map(x=>x.replace(/^,?"?|"$/g,''));return{id:a[0],filename:a[1],public_url:a[2],credit:a[3],link:a[4]}});await Promise.all([restore('language'),restore('governance')]);routeFromHash();render();loadOfficialTourismMap()}catch(e){$('#view').innerHTML=`<p class="empty">Workbook load error: ${esc(e.message)}. Local import remains available on the relevant page.</p>`;state.route='language';render()}})();
