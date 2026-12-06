const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path');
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
 await click('scaleMethod','ruler');assert.equal(await p.locator('#cardGauge').count(),0);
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
