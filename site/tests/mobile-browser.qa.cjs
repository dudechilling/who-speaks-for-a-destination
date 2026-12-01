/* Real-browser mobile regression. Requires Playwright and a local site on port 8844. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.MOBILE_QA_BASE||'http://127.0.0.1:8844';
const screenshots=path.resolve('mobile-screenshots');
fs.mkdirSync(screenshots,{recursive:true});
const selectors={
 home:'.carousel-wrap',profiles:'.profile-body',language:'.reading-language',
 governance:'.governance-layout',
 corpus:'.corpus-area','ai-disclosure':'.ai-disclosure-content'
};
const sizes=[{width:320,height:700},{width:390,height:844},{width:768,height:1024}];
async function check(page,size,route){
 await page.goto(base+'/#'+route,{waitUntil:'domcontentloaded'});
 await page.locator('#view '+selectors[route]).first().waitFor({timeout:25000});
 await page.waitForTimeout(120);
 const result=await page.evaluate(()=>{
   const rect=x=>document.querySelector(x)?.getBoundingClientRect();
   const view=document.querySelector('#view');
   const footer=rect('.bottom-shell');
   const nav=[...document.querySelectorAll('#dock a')].map(n=>n.getBoundingClientRect());
   const strip=document.querySelector('#view .rdmo-tabs');
   const active=strip?.querySelector('[aria-pressed="true"]');
   const source=rect('.reading-about'),annotations=rect('.reading-annotations');
   const profile=rect('.profile-copy'),map=rect('.map-box');
   const text=document.querySelector('.slide-text');
   return {
     route:location.hash,windowWidth:innerWidth,
     overflow:Math.round(Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth),
     overflowY:getComputedStyle(view).overflowY,
     canvasScroll:view.scrollHeight-view.clientHeight,
     footerTop:Math.round(footer.top),footerBottom:Math.round(footer.bottom),
     navTargets:nav.map(r=>[Math.round(r.width),Math.round(r.height)]),
     activeVisible:!active||!strip||(active.getBoundingClientRect().right>strip.getBoundingClientRect().left+5 &&
                                  active.getBoundingClientRect().left<strip.getBoundingClientRect().right-5),
     stacked:!source||!annotations||annotations.top>=source.bottom-2,
     mapStacked:!profile||!map||map.top>=profile.bottom-2,
     mapWidth:map?.width||0,
     slideTextClient:text?.clientHeight||0,slideTextScroll:text?.scrollHeight||0
   };
 });
 console.log('MOBILE_QA',JSON.stringify({viewport:size.width+'x'+size.height,...result}));
 assert.ok(result.overflow<=3,route+': body horizontally overflows '+result.overflow+'px');
 assert.ok(result.footerTop>=0 && result.footerBottom<=size.height+3,route+': dock leaves viewport');
 assert.equal(result.overflowY,'auto',route+': page is not vertically scrollable');
 assert.ok(result.navTargets.every(([w,h])=>w>=39&&h>=44),route+': small dock tap targets');
 assert.ok(result.activeVisible,route+': current region not in visible part of navigation');
 assert.ok(result.stacked,route+': reading cards overlap instead of stacking');
 assert.ok(result.mapStacked,route+': map and description do not stack');
 if(['language','governance'].includes(route)){
   const slider=await page.locator('#view input[type="range"]').first().evaluate(n=>({
     height:n.getBoundingClientRect().height,disabled:n.disabled
   }));
   if(!slider.disabled)assert.ok(slider.height>=40,route+': timeline slider touch area is too small ('+slider.height+'px)');
 }
 if(route==='profiles')assert.ok(result.mapWidth>=size.width*.7,'Profile map too small');
 if(route==='home')assert.ok(result.slideTextScroll<=result.slideTextClient+3,'Home description clipped');
 if(size.width!==320)await page.screenshot({path:path.join(screenshots,size.width+'-'+route+'.png')});
}

async function checkHomeBlurbs(browser,size){
 const mobile=size.width<=820;
 const ctx=await browser.newContext({viewport:size,reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile});
 try{
  const page=await ctx.newPage();
  // Emulate a stale cached response at the old, unversioned URL. The
  // released entry point must load the fingerprinted canonical content.
  let staleRequests=0;
  await page.route(/\/content\/home\/rdmos\.md(?:\?.*)?$/,route=>{
   staleRequests++;
   return route.fulfill({contentType:'text/markdown',body:"# B.C.'s RDMOs\n\nSources: stale reference"});
  });
  await page.goto(base+'/#home',{waitUntil:'domcontentloaded'});
  await page.locator('.home-blurb').waitFor();
  for(const [index,title] of [[0,'Project'],[1,"B.C.'s RDMOs"]]){
   const tab=page.locator('[data-slide="'+index+'"]');
   if(await tab.getAttribute('aria-pressed')!=='true')await tab.click();
   const panel=page.locator('.home-blurb[aria-label="'+title+' slide"]'),copy=panel.locator('.slide-text');
   await panel.getByRole('heading',{name:title,exact:true}).waitFor({state:'visible'});
   await page.evaluate(async()=>{await document.fonts.ready;});
   // Resolve the active panel on every attempt: route rendering may replace
   // an earlier element between locator resolution and geometry measurement.
   const measured=await page.waitForFunction(title=>{
    const el=[...document.querySelectorAll('.home-blurb')].find(n=>n.getAttribute('aria-label')===title+' slide');
    if(!el||!el.isConnected||!el.clientWidth||!el.clientHeight)return false;
    const copy=el.querySelector('.slide-text'),heading=copy.querySelector('h1'),counter=el.querySelector('.slide-counter'),arrows=el.querySelector('.carousel-arrows');
    if(!copy?.clientWidth||!copy.clientHeight||!heading||!counter||!arrows)return false;
    const p=el.getBoundingClientRect(),c=copy.getBoundingClientRect(),h=heading.getBoundingClientRect(),n=counter.getBoundingClientRect(),a=arrows.getBoundingClientRect();
    const s=getComputedStyle(copy);
    return {bodyFont:parseFloat(s.fontSize),overflow:copy.scrollHeight-copy.clientHeight,horizontal:copy.scrollWidth-copy.clientWidth,headingVisible:h.top>=p.top-1&&h.bottom<=p.bottom+1&&h.top>=c.top-1,inside:c.top>=p.top-1&&c.bottom<=p.bottom+1,controlsClear:innerWidth<=820||c.bottom<=n.top+1&&c.right<=a.left+1,sourceCount:copy.querySelectorAll('.slide-sources').length,scrollable:s.overflowY==='auto',panelWidth:p.width,panelHeight:p.height,copyHeight:c.height};
   },title);
   const layout=await measured.jsonValue();
   await measured.dispose();
   console.log('HOME BLURB QA',JSON.stringify({viewport:size,title,...layout}));
   assert.ok(layout.headingVisible&&layout.inside&&layout.controlsClear&&layout.horizontal<=2,JSON.stringify(layout));
   if(!mobile){
    assert.ok(layout.bodyFont>=17&&layout.bodyFont<=18.1,'Desktop blurb typography outside approved scale');
    assert.ok(layout.scrollable,'Longer desktop text must be scrollable');
    if(size.width>=1440&&size.height>=840)assert.ok(layout.overflow<=2,'Standard desktop must fit complete blurb: '+JSON.stringify(layout));
   }else assert.ok(layout.overflow<=2,'Mobile blurb must expand naturally rather than clip');
   assert.equal(layout.sourceCount,0,'No Home reference list');
   assert.doesNotMatch(await copy.innerText(),/^Sources:/m);
   assert.equal(await panel.locator('.slide-credit a').count(),1,'Keep photograph attribution');
   // Even when compact desktop geometry requires scrolling, the final
   // paragraph must remain accessible without horizontal overflow.
   // Initial rendering may replace the active slide after the first geometry
   // check. Resolve the live DOM on each attempt and test the same visibility
   // conditions within the same browser evaluation.
   const reachable=await page.waitForFunction(title=>{
    const panel=[...document.querySelectorAll('.home-blurb')].find(n=>n.getAttribute('aria-label')===title+' slide');
    const c=panel?.querySelector('.slide-text'),el=c?.querySelector('p:last-of-type'),view=document.querySelector('#view');
    if(!el?.isConnected||!view)return false;
    el.scrollIntoView({block:'end',inline:'nearest',behavior:'instant'});
    const r=el.getBoundingClientRect(),v=view.getBoundingClientRect(),b=c.getBoundingClientRect();
    return r.bottom<=Math.min(v.bottom,b.bottom)+2&&r.bottom>=Math.max(v.top,b.top)-2&&r.left>=v.left-2&&r.right<=v.right+2;
   },title,{timeout:12000});
   assert.ok(await reachable.jsonValue(),'Final paragraph must be reachable');
   await reachable.dispose();
   const reset=await page.waitForFunction(title=>{
    const panel=[...document.querySelectorAll('.home-blurb')].find(n=>n.getAttribute('aria-label')===title+' slide');
    const c=panel?.querySelector('.slide-text'),h=c?.querySelector('h1');
    if(!h?.isConnected)return false;
    c.scrollTop=0;h.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    return c.scrollTop<=2;
   },title,{timeout:12000});
   await reset.dispose();
   await page.screenshot({path:path.join(screenshots,'home-'+(index?'rdmos':'project')+'-'+size.width+'x'+size.height+'.png')});
   if(index===1){
    assert.equal(staleRequests,0,'The release must not request stale unversioned RDMO Markdown');
    const path=await page.locator('meta[name="atlas-text:content/home/rdmos.md"]').getAttribute('content');
    assert.match(path,/rdmos\.[a-f0-9]{16}\.md$/);
   }
  }
 }finally{await ctx.close();}
}

async function checkGovernance(browser,size){
 const ctx=await browser.newContext({viewport:size,reducedMotion:'reduce',isMobile:size.width<=820,hasTouch:size.width<=820});
 try{
  const page=await ctx.newPage();let stale=0;
  await page.route(/\/data\/governance\.xlsx(?:\?.*)?$/,route=>{stale++;return route.abort();});
  await page.goto(base+'/#governance');
  await page.locator('.gov-snapshot-layout[data-governance-sample]').waitFor();
  const select=async(region,year,count,status)=>{
   await page.locator('[data-region="'+region+'"]').first().click();
   const expectedYears={island:[2002,2008,2021,2026],thompson:[2002,2004,2006,2009,2017,2024,2026],kootenay:[1998,2004,2009,2026],northern:[2000,2005,2006,2012,2022,2026],cariboo:[2001,2026]};
   await page.locator('#governance-year-slider').waitFor();
   await page.waitForFunction(expected=>JSON.stringify([...document.querySelectorAll('.governance-date-strip [data-year]')].map(n=>Number(n.dataset.year)))===JSON.stringify(expected),expectedYears[region]);
   await page.locator('.governance-date-strip [data-year="'+year+'"]').click();
   const panel=page.locator('[data-governance-sample="'+region+'|'+year+'"]');await panel.waitFor();
   assert.equal(await page.locator('.gov-member').count(),count);
   if(status)assert.match(await panel.getAttribute('data-coverage'),status);
   assert.equal(await panel.locator('.gov-roster-panel h3').innerText().then(s=>s.startsWith('Reported board members')),true);
   assert.equal(await panel.locator('.gov-snapshot,.gov-method,.gov-member-notes,.gov-source-details,.gov-publication-note').count(),0,'No research administration boxes or record notes');
   const disclosure=panel.locator('.gov-disclosure');
   assert.match(await disclosure.innerText(),/compiled by Codex with support from ChatGPT and have not been fully verified by the researcher/);
   assert.match(await disclosure.innerText(),/incomplete or conflicting/);
   const geometry=await panel.evaluate(n=>{
    const columns=n.querySelector('.gov-snapshot-columns'),footer=n.querySelector('.gov-footer'),c=columns.getBoundingClientRect(),f=footer.getBoundingClientRect(),v=document.querySelector('#view').getBoundingClientRect();
    return {below:f.top>=c.bottom-1,within:innerWidth<=820||f.bottom<=v.bottom+2,width:f.width,contentFits:footer.scrollWidth<=footer.clientWidth+2};
   });
   assert.ok(geometry.below&&geometry.within&&geometry.contentFits,JSON.stringify(geometry));
   const sectors=await page.locator('.gov-sector-row').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.count)));
   assert.equal(sectors.reduce((a,b)=>a+b,0),count);
   assert.equal(await page.locator('.gov-snapshot-columns').evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
   assert.equal(await page.locator('.gov-footer a').count(),1);
   return panel;
  };
  await select('island',2002,28,/Published list/);
  const revisedCounts=await page.locator('.gov-sector-row').evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>[n.dataset.sector,Number(n.dataset.count)])));
  assert.deepEqual(revisedCounts,{"Accommodation":2,"Food and beverage":0,"Transportation":1,"Recreation and culture":4,"Tourism services":7,"Business associations":6,"Government":5,"Indigenous governance":0,"Community organizations":0,"Other economic activities":2,"Unknown":1});
  const nanaimo=page.locator('.gov-member').filter({hasText:'Tourism Nanaimo'});
  assert.equal(await nanaimo.locator('.gov-member-sector').innerText(),'Tourism services');
  assert.match(await page.locator('.gov-disclosure').innerText(),/IRTS 2008 \/ ISIC Rev\. 4/);
  await page.screenshot({path:path.join(screenshots,'governance-island-2002-'+size.width+'.png')});
  await select('island',2026,7,/Conflicting published lists/);
  assert.equal(await page.locator('.gov-coverage').innerText(),'Conflicting sources');
  assert.match(await page.locator('.gov-dates').innerText(),/2026-11-09[\s\S]*2026-10-20/);
  await page.screenshot({path:path.join(screenshots,'governance-island-2026-'+size.width+'.png')});
  await page.locator('.gov-footer [data-open-sources]').click();
  await page.locator('#sources-modal').waitFor({state:'visible'});
  assert.ok(await page.locator('#modal-body .source-item').count()>0);
  await page.locator('#sources-modal .close-modal').click();
  await page.locator('#sources-modal').waitFor({state:'hidden'});
  await select('kootenay',1998,25,/Published term list/);
  assert.equal(await page.locator('.gov-coverage').count(),0);
  assert.match(await page.locator('.gov-dates').innerText(),/1998-12-05[\s\S]*1999-02-04/);
  await select('northern',2026,7,/Published separate observation/);
  assert.match(await page.locator('.board-roster').innerText(),/Sean Martin/);
  assert.doesNotMatch(await page.locator('.board-roster').innerText(),/Blair Mirau/);
  await select('northern',2022,0,/Unavailable/);
  assert.equal(await page.locator('.gov-coverage').innerText(),'Unavailable');
  assert.match(await page.locator('.gov-composition-panel').innerText(),/Missing evidence is not a zero-member board/);
  await page.screenshot({path:path.join(screenshots,'governance-unavailable-'+size.width+'.png')});
  await select('cariboo',2026,7,/Published list/);
  assert.doesNotMatch(await page.locator('.board-roster').innerText(),/Nicholas Ning/);
  assert.equal(stale,0,'Published workbook must use its fingerprinted URL');
  await page.locator('[data-region="island"]').first().click();
  await page.locator('[data-gov-view="composition"]').click();
  await page.locator('.gov-area-panel').waitFor();
  assert.equal(await page.locator('#governance-year-slider').count(),0);
  assert.deepEqual(await page.locator('[data-gov-sample]').evaluateAll(ns=>ns.map(n=>Number(n.dataset.govSample))),[2002,2008,2021,2026]);
  const first=page.locator('[data-gov-sample="2002"]');
  await first.click();
  assert.match(await page.locator('.gov-area-detail-heading').innerText(),/2002 · 28 listed/);
  const category=page.locator('[data-gov-detail-category="Tourism services"]');
  assert.equal(await category.getAttribute('data-count'),'7');
  assert.equal(await category.locator('.gov-legend-number b').innerText(),'25%');
  assert.equal(await category.locator('.gov-legend-number>span').innerText(),'7/28');
  assert.equal(await page.locator('.gov-area-legend').count(),1,'One legend only');
  assert.equal(await page.locator('.gov-area-values').count(),0,'No repeated category breakdown');
  const key=await page.locator('.gov-area-legend [data-gov-detail-category]').evaluateAll(ns=>ns.map(n=>n.dataset.govDetailCategory));
  assert.equal(key.length,new Set(key).size,'Every category appears only once');
  assert.equal(await page.locator('[data-gov-mark="2002"] [data-gov-segment]').evaluateAll(ns=>ns.reduce((n,r)=>n+Number(r.dataset.count),0)),28);
  await page.locator('[data-gov-measure="count"]').click();
  assert.match(await page.locator('.gov-area-header').innerText(),/Number of listed board members/);
  assert.equal(await category.locator('.gov-legend-number b').innerText(),'7');
  assert.equal(await category.locator('.gov-legend-number>span').innerText(),'25%');
  const marker=page.locator('[data-gov-plot-year="2026"]');
  if(size.width>820)await marker.hover();else await page.locator('[data-gov-sample="2026"]').click();
  assert.match(await page.locator('.gov-area-detail-heading').innerText(),/2026 · 7 listed/);
  assert.match(await page.locator('.gov-area-detail-heading').innerText(),/Conflicting sources/);
  const fit=await page.locator('.gov-area-panel').evaluate(n=>{const p=n.querySelector('.gov-area-plot'),s=p.querySelector('svg');return {fit:n.scrollWidth<=n.clientWidth+2&&p.scrollWidth<=p.clientWidth+2,chart:Math.abs(s.getBoundingClientRect().width-p.clientWidth)<=2,plotHeight:p.clientHeight};});
  assert.ok(fit.fit&&fit.chart&&fit.plotHeight>=175,JSON.stringify(fit));
  await page.locator('.gov-area-panel').scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(screenshots,'governance-composition-count-'+size.width+'.png')});
  await page.locator('[data-gov-measure="share"]').click();
  assert.match(await page.locator('.gov-area-header').innerText(),/Share of listed board members/);
  await page.screenshot({path:path.join(screenshots,'governance-composition-share-'+size.width+'.png')});
  await page.locator('[data-gov-open-roster="2026"]').click();
  await page.locator('[data-governance-sample="island|2026"]').waitFor();
  assert.equal(await page.locator('.gov-member').count(),7);
  await page.locator('[data-gov-view="composition"]').click();
  await page.locator('[data-region="northern"]').first().click();
  await page.locator('[data-gov-sample="2022"]').focus();
  await page.locator('[data-gov-sample="2022"]').click();
  assert.match(await page.locator('.gov-area-detail').innerText(),/No qualifying board roster/);
  assert.ok(await page.locator('.gov-area-legend [data-gov-detail-category]').count()>0,'Unavailable sample retains category key');
  assert.equal(await page.locator('.gov-area-legend [data-count]').count(),0,'Unavailable sample has no fabricated counts');
  assert.ok((await page.locator('.gov-area-legend .gov-legend-number b').allTextContents()).every(s=>s==='—'));
  assert.equal(await page.locator('[data-gov-mark="2022"] [data-gov-segment]').count(),0);
  assert.equal(await page.locator('[data-gov-span]').evaluateAll(ns=>ns.some(n=>{const [a,b]=n.dataset.govSpan.split('-').map(Number);return a<=2022&&b>=2022;})),false);
  await page.screenshot({path:path.join(screenshots,'governance-composition-gap-'+size.width+'.png')});
  console.log('GOVERNANCE COMPOSITION QA PASS',size.width);
  console.log('GOVERNANCE QA PASS',size.width);
 }finally{await ctx.close();}
}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const size of [{width:1240,height:1000},{width:1440,height:900},{width:390,height:844}])await checkGovernance(browser,size);
  for(const size of [{width:1666,height:840},{width:1440,height:900},{width:1024,height:700},...sizes])await checkHomeBlurbs(browser,size);
  for(const size of sizes){
   const ctx=await browser.newContext({viewport:size,deviceScaleFactor:1,isMobile:true,hasTouch:true});
   if(process.env.QA_BASELINE_XLSX)await ctx.route(/\/data\/language\.xlsx(?:\?.*)?$/,r=>r.fulfill({path:process.env.QA_BASELINE_XLSX,contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
   const page=await ctx.newPage();
   for(const route of Object.keys(selectors))await check(page,size,route);
   // Exercise the current workbook coding mode without changing research annotations.
   await page.goto(base+'/#language');
   await page.locator('.reading-language .reading-annotations h2').waitFor();
   assert.match(await page.locator('.reading-annotations').innerText(),/Not coded yet|Represented beneficiaries/);
   const dockRoutes=await page.locator('#dock a').evaluateAll(nodes=>nodes.map(node=>node.dataset.route));
   assert.deepEqual(dockRoutes,['profiles','language','governance','corpus','home']);
   assert.deepEqual(await page.locator('[data-language-view]').allTextContents(),['Captures','Trends','Tables']);
   await page.locator('[data-region="island"]').first().click();
   await page.locator('[data-year="2002"]').first().click();
   await page.locator('.reading-workbook-details summary').click();
   await page.getByRole('button',{name:'Code clauses',exact:true}).click();
   await page.locator('.page-coding-progress').waitFor();
   await page.locator('[data-manual-clause]').first().waitFor();
   await page.screenshot({path:path.join(screenshots,size.width+'-coding-mode.png')});
   await page.locator('.reading-workbook-details summary').click();
   await page.getByRole('button',{name:'Exit coding mode',exact:true}).click();
   await page.locator('.analysis-overview').waitFor();
   assert.equal(await page.locator('.reading-workbook-details summary').getAttribute('data-workbook-state'),'baseline');
   await page.goto(base+'/#home');
   await page.locator('.slide-tab').first().waitFor();
   assert.equal(await page.locator('.slide-tab').count(),3);
   const orientation=await page.locator('.slide-tab-label').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).writingMode));
   assert.ok(orientation.length===3&&orientation.every(mode=>mode==='horizontal-tb'));
   await page.locator('[data-slide="2"]').click();
   await page.locator('.slide-panel.codebook table').first().waitFor();
   assert.equal(await page.locator('.slide-panel.codebook table').count(),8);
   await page.locator('.slide-panel.codebook table').last().scrollIntoViewIfNeeded();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),size.width);
   await page.screenshot({path:path.join(screenshots,size.width+'-codebook.png')});
   await page.locator('[data-next-slide]').click();
   await page.locator('[data-slide="0"][aria-pressed="true"]').waitFor();
   await page.locator('[data-prev-slide]').click();
   await page.locator('[data-slide="2"][aria-pressed="true"]').waitFor();
   if(size.width===390){
     await page.goto(base+'/#language');
     await page.locator('.reading-language .reading-flow').waitFor();
     await page.locator('[data-region="island"]').first().click();
     await page.locator('[data-year="2002"]').first().click();
     assert.equal(await page.locator('.reading-language [data-excerpt]').count(),0);
     assert.ok((await page.locator('.reading-flow').innerText()).trim().length>20);
     assert.match(await page.locator('.reading-annotations').innerText(),/Not coded yet|Represented beneficiaries/);
     assert.equal(await page.locator('.reading-source-picker').count(),0);
     await page.locator('[data-language-view="table"]').click();
     const scroll=page.locator('.comparison-scroll');
     await page.locator('.comparison-table').waitFor();
     assert.equal(await page.locator('.comparison-section').count(),4);
     await scroll.first().waitFor();
     const tables=await scroll.evaluateAll(nodes=>nodes.map(n=>[n.clientWidth,n.scrollWidth,getComputedStyle(n).overflowX]));
     assert.ok(tables.length>0&&tables.every(table=>table[1]>=table[0]&&table[2]==='auto'),'Language tables have no local horizontal scroll');
     await page.screenshot({path:path.join(screenshots,'390-language-table.png')});
     await scroll.evaluate(n=>{n.scrollLeft=n.scrollWidth;});
     assert.ok(await scroll.evaluate(n=>n.scrollLeft>0),'Year columns must scroll on a phone');
     assert.equal(await scroll.locator('.comparison-footnote').count(),0,'Table note belongs outside the scroll container');
     const note=page.locator('.comparison-footnote');
     await note.scrollIntoViewIfNeeded();
     assert.ok(await note.evaluate(n=>{const r=n.getBoundingClientRect(),v=document.querySelector('#view').getBoundingClientRect();return r.bottom<=v.bottom+2&&r.top>=v.top-2;}),'Last comparison content must be reachable');
     assert.ok(await scroll.evaluate(n=>n.scrollHeight>n.clientHeight),'Mobile comparison must have a bounded vertical scroll area');
     const noteTop=await note.evaluate(n=>n.getBoundingClientRect().top);
     await scroll.evaluate(n=>{n.scrollTop=n.scrollHeight;});
     assert.ok(await scroll.evaluate(n=>n.scrollTop>0),'Mobile comparison must scroll vertically');
     assert.ok(Math.abs(await note.evaluate(n=>n.getBoundingClientRect().top)-noteTop)<2,'Footnote must not move when the mobile table scrolls');
     await page.screenshot({path:path.join(screenshots,'390-language-table-footer.png')});
   }
   await ctx.close();
  }
  console.log('MOBILE_QA_RESULT PASS');
 }finally{await browser.close();}
})().catch(e=>{console.error('MOBILE_QA_RESULT FAIL',e);process.exitCode=1;});
