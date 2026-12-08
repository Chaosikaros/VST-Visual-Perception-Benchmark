const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
const {PNG}=require('playwright-core/lib/utilsBundle');
const out=process.env.VST_SCREENSHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
const url=process.env.VST_URL||require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href;
(async()=>{
const b=await chromium.launch({channel:process.env.VST_BROWSER_CHANNEL||'chrome'});
try{
for(const [width,height,touch] of [[1280,850,false],[390,844,true],[320,740,true],[740,360,true]]){
 const ctx=await b.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const act=(k,v)=>p.locator('[data-a="'+k+'"]'+(v===undefined?'':'[data-v="'+v+'"]')).first();
 const click=(k,v)=>act(k,v).click(),next=()=>p.locator('#next').click();
 const check=k=>p.locator('[data-check="'+k+'"]').check();
 await p.goto(url);if(touch)await click('lang','zh');
 await click('setup','acuity');await next();
 const cal=()=>p.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
 return {g:rect('#cardGauge img'),box:rect('#cardGauge'),e:rect('#cardGauge svg'),pad:rect('#calpad'),orient:setup.cardOrientation,px:setup.px,overflow:document.documentElement.scrollWidth-innerWidth};});
 for(let orientation=0;orientation<2;orientation++){
  for(const size of ['default','max']){
   if(size==='max'){const slider=p.locator('[data-f=scale]');await slider.fill(await slider.getAttribute('max'));}
   const {g,box,e,pad,overflow,orient}=await cal();
   assert(Math.abs(Math.max(g.w,g.h)/Math.min(g.w,g.h)-85.60/53.98)<.001);
   assert(Math.abs(Math.min(g.w,g.h)/e.h-53.98/24)<.001);
   assert(g.x>=pad.x&&g.right<=pad.right&&g.y>=pad.y&&g.bottom<=pad.bottom);
   assert(Math.abs(box.w-g.w)<.03&&Math.abs(box.h-g.h)<.03&&g.h<height);
   assert.equal(overflow,0);
   if(size==='default'&&orientation===0){
    assert.equal(orient,width<650?'portrait':'landscape');
    if(out&&width===390)await p.locator('#setupForm').screenshot({path:out+'/bank-card-mobile.png'});
   }
  }
  await check('scale'); await click('rotateCard');assert(await p.locator('#next').isDisabled());
 }
 await check('scale');assert(await p.locator('#next').isDisabled());
 await click('renderChoice','clear');await next();
 assert.equal(await p.locator('[data-f=distance]').inputValue(),'100');
 await click('back');
 await click('scaleMethod','ruler');assert.equal(await p.locator('#cardGauge').count(),0);
 const field=k=>p.locator('[data-f="'+k+'"]');
 const glyphs=p.locator('.reference-row svg'),ref=p.locator('#referenceDistance');
 assert.equal(await glyphs.count(),4);
 assert.equal(await act('renderChoice','clear').count(),0);
 await field('scale').fill('250');await check('scale');await click('renderChoice','enlarge');
 const slider=field('referenceDistance');
 await slider.fill(await slider.getAttribute('max'));
 const fits=await glyphs.evaluateAll(es=>{
   const box=es[0].parentElement.getBoundingClientRect(),rects=es.map(e=>e.getBoundingClientRect());
   return rects.every((r,i)=>r.left>=box.left && r.right<=box.right && r.top===rects[0].top && (!i || r.left>rects[i-1].right));
 });
 assert(fits,'All four Es must fit on the same line at maximum enlargement');
 await field('scale').fill('120');assert.equal(await slider.count(),0);
 const baseHeight=Number(await glyphs.first().getAttribute('height'));
 await check('scale');await click('renderChoice','enlarge');
 assert(await p.locator('[data-check=referenceClear]').isDisabled());
 await slider.fill('250');await check('referenceClear');await slider.fill('200');
 assert(await p.locator('#next').isDisabled());assert.equal(await ref.textContent(),'200 cm');
 for(const [i,g] of (await glyphs.all()).entries()){
   assert.equal(Number(await g.getAttribute('height')),2*baseHeight);
   const png=PNG.sync.read(await g.screenshot());
   // Read the centres of the 5 × 5 cells of each actual rasterized glyph.
   for(let y=0;y<5;y++)for(let x=0;x<5;x++){
     let u=x,v=y;
     for(let turn=0;turn<i;turn++)[u,v]=[v,4-u];
     const at=4*(Math.floor((y+.5)*png.height/5)*png.width+Math.floor((x+.5)*png.width/5));
     assert.equal(png.data[at]<128,v%2===0 || u===0,`glyph ${i} cell ${x},${y}`);
   }
 }
 await check('referenceClear');await next();
 assert.equal(await field('distance').inputValue(),'200');assert.equal(await p.locator('.bigmeasure').textContent(),'200 cm');
 await field('distanceMethod').selectOption('card-cord');
 assert(Math.abs(Number(await field('distance').inputValue())-200)<2.2);
 await field('distanceMethod').selectOption('tape');assert.equal(await field('distance').inputValue(),'200');
 await field('distance').fill('201');await check('distance');await next();
 while(await p.locator('.stimbox svg').count()){
   const angle=await p.locator('.stimbox svg').evaluate(e=>parseInt(e.style.transform.slice(7)));
   await click('dir',['right','down','left','up'][angle/90]);
 }
 await p.locator('#report').waitFor();
 const saved=p.waitForEvent('download');await click('json');
 const run=JSON.parse(fs.readFileSync(await (await saved).path(),'utf8'));
 assert.equal(run.calibration.referenceDistanceCm,200);assert.equal(run.setup.distance,201);
 assert.equal(run.calibration.referenceEHeightCssPx,baseHeight*2);
 const score=gap=>Math.log10(2*Math.atan(gap/(2*2010))*180/Math.PI*60);
 assert.ok(Math.abs(run.value-score(run.gapMm))<1e-10);
 assert(run.raw.every(r=>Math.abs(r.value-score(r.gapMm))<1e-10));
 await click('nav','home');await click('setup','color');await next();await check('scale');await next();await check('distance');await next();
 const groups=p.locator('.hue-tray'),caps=p.locator('.cap');
 assert.equal(await groups.count(),4);assert.equal(await caps.count(),88);assert.equal(await p.locator('.cap:disabled').count(),8);
 const geometry=await p.evaluate(()=>({maxDeviation:Math.max(...[...document.querySelectorAll('.cap')].map(el=>{const r=el.getBoundingClientRect();return Math.abs(r.width-r.height);})),width:document.querySelector('.cap').offsetWidth,lastBottom:document.querySelector('.hue-tray:last-of-type').getBoundingClientRect().bottom,submitBottom:document.querySelector('[data-a=score]').getBoundingClientRect().bottom,overflow:document.documentElement.scrollWidth-innerWidth}));
 console.log(width,height,geometry);assert(geometry.maxDeviation<=.02);assert.equal(geometry.overflow,0);assert(geometry.lastBottom<=height);assert(geometry.submitBottom<=height);
 if(out&&(width===390||width===1280))await p.locator('main').screenshot({path:out+'/100hue-'+(touch?'mobile':'desktop')+'.png'});
 const start=await p.evaluate(()=>wip.rows);
 if(width!==320){
  // A tap in a different tray starts a new selection. Keyboard Enter completes a move.
  await click('cap','0:2');await click('cap','1:3');await act('cap','1:5').press('Enter');
  if(!touch){
   await act('cap','0:4').dragTo(act('cap','3:7'));assert.equal(await p.evaluate(()=>wip.logs.length),1);
   await act('cap','0:4').dragTo(act('cap','0:8'));
  }else{await act('cap','0:4').tap();await act('cap','0:8').tap();}
  const after=await p.evaluate(()=>wip.rows);
  const expected=start.map(row=>row.slice());
  for(const [r,i,j] of [[1,3,5],[0,4,8]]){const [id]=expected[r].splice(i,1);expected[r].splice(j,0,id);}
  assert.deepEqual(after,expected);
 }
 let dialogs=0;p.on('dialog',d=>{dialogs++;return d.dismiss()});
 await click('score');await p.locator('#report').waitFor({timeout:5000});assert.equal(dialogs,0);
 const r=await p.evaluate(()=>result);assert.deepEqual(start,r.initialOrder);assert.equal(r.raw.length,width===320?0:2);assert.equal(r.protocol,'vst-web-3');
 const independent=r.finalOrder.flatMap(row=>row.slice(1,-1).map((n,i)=>Math.abs(n-row[i])+Math.abs(n-row[i+2])-2)).reduce((a,n)=>a+n,0);assert.equal(independent,r.value);
 if(!touch){
  for(const fmt of ['json','csv','png']){
   const received=p.waitForEvent('download');await click(fmt);const dl=await received;const contents=fs.readFileSync(await dl.path());
   if(fmt==='json'){const json=JSON.parse(contents);assert.deepEqual(json.finalOrder,r.finalOrder);assert(json.comparison.rank);}
   if(fmt==='csv')assert.equal((contents.toString().match(/"trayOrder"/g)||[]).length,4);
   if(fmt==='png')assert.equal(contents.readUInt32BE(),0x89504e47);
  }
 }
 assert.deepEqual(errors,[]);await ctx.close();
}
}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
