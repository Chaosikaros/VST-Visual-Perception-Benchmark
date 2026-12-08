const {chromium}=require('playwright');
const {PNG}=require('playwright-core/lib/utilsBundle');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const url=process.env.VST_URL||require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const out=process.env.VST_SCREENSHOTS;
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:process.env.VST_BROWSER_CHANNEL||'chrome'});
 try{
  for(const touch of [false,true]){
   const ctx=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:850},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   const loc=(a,v)=>p.locator(`[data-a="${a}"]${v===undefined?'':`[data-v="${v}"]`}`).first(),click=(a,v)=>loc(a,v).click(),next=()=>p.locator('#next').click();
   await p.goto(url);if(touch)await click('lang','zh');
   const begin=async()=>{await click('setup','contrast');await next();assert.equal(await p.locator('#cardGauge,[data-f=scale],[data-check=scale]').count(),0);};
   // Different pre-existing acuity scales cannot determine contrast letter size.
   await p.evaluate(px=>{setup.px=px;},touch?242:40);
   const scores=[];
   for(const meter of [false,true]){
    await begin();
    if(meter){
     await click('photometry','luminance-meter');assert(await p.locator('#next').isDisabled());
     const read=p.locator('[data-f=meterReading]');
     const steps=['0.0','0.1','0.2','0.3','0.4','0.5','0.6','0.7','0.8','0.9','1.0'];
     const codes=[255,230,204,179,153,128,102,77,51,26,0],readings=[200,160,128,98,70,48,30,17,8,2,.5];
     assert.deepEqual(await p.locator('.meter-stop').evaluateAll(els=>els.map(e=>e.dataset.v)),steps);
     await click('meterMove','1');assert.equal(await loc('meterGray','0.1').getAttribute('aria-pressed'),'true');
     await click('meterMove','-1');assert(await loc('meterMove','-1').isDisabled());
     const put=async(i,reading)=>{
      const g=codes[i],key=steps[i];await click('meterGray',key);const patch=p.locator('#meterPatch');
      assert.equal(await patch.evaluate(el=>getComputedStyle(el).backgroundColor),`rgb(${g}, ${g}, ${g})`);
      assert.equal(await loc('meterGray',key).locator('.meter-swatch').evaluate(el=>getComputedStyle(el).backgroundColor),`rgb(${g}, ${g}, ${g})`);
      assert((await p.locator('.meter-caption').innerText()).includes(key));
      assert.equal(await p.locator('.meter-stop[aria-pressed=true]').count(),1);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      const rect=await patch.boundingBox();assert(rect.width>=120&&Math.abs(rect.width-rect.height)<1);
      const trigger=loc('meterFull'),field=p.locator('.meter-full-field'),before=await read.inputValue();
      // Exercise denied native fullscreen on the phone as well as the real browser API.
      const fallback=touch&&g===230;
      if(fallback)await p.evaluate(()=>{const native=Element.prototype.requestFullscreen;Element.prototype.requestFullscreen=function(){Element.prototype.requestFullscreen=native;return Promise.reject(new Error('Denied'));};});
      if(touch)await trigger.tap();else await trigger.click();
      if(!fallback)await p.waitForFunction(()=>document.fullscreenElement?.classList.contains('meter-full-field'));
      else assert.equal(await p.evaluate(()=>!!document.fullscreenElement),false);
      assert.deepEqual(await field.evaluate(e=>[e.clientWidth,e.clientHeight]),await p.evaluate(()=>[innerWidth,innerHeight]));
      const img=PNG.sync.read(await p.screenshot());
      for(let i=0;i<img.data.length;i+=4)if(img.data[i]!==g||img.data[i+1]!==g||img.data[i+2]!==g||img.data[i+3]!==255)assert.fail('Measurement field must be uniform, including all edges');
      if(g===0&&!touch)await p.evaluate(()=>document.exitFullscreen());
      else if(touch)await field.tap();else await p.keyboard.press('Escape');
      await field.waitFor({state:'detached'});
      await p.waitForFunction(()=>meterOverlay===null);
      assert.equal(await read.inputValue(),before);
      assert.equal(await loc('meterGray',key).getAttribute('aria-pressed'),'true');
      assert(await trigger.evaluate(e=>e===document.activeElement));
      if(g!==255)assert((await loc('meterGray','0.0').innerText()).includes('✓'));
      await read.fill(String(reading));
     };
     for(let i=0;i<steps.length;i++){assert(await p.locator('#next').isDisabled());await put(i,readings[i]);}
     assert(await p.locator('#next').isEnabled());assert(await loc('meterMove','1').isDisabled());
     await put(1,201);assert(await p.locator('#next').isDisabled());
     await read.fill('160');assert(await p.locator('#next').isEnabled());
     await put(5,48);assert.equal(await read.inputValue(),'48');assert(await p.locator('#next').isEnabled());
     if(out)await p.locator('#setupForm').screenshot({path:path.join(out,`cs-meter-${touch?'mobile':'desktop'}.png`)});
    }else assert(await p.locator('#next').isEnabled());
    await next();await p.locator('[data-check=distance]').check();await next();
    let n=0;
    while(await p.locator('#pairform').count()){
     assert(++n<=16);
     const level=await p.evaluate(()=>wip.b.level);
     const h=await p.locator('.letter').first().boundingBox();assert.equal(h.height,68);
     if(n<=2||n===10){
      const gray=255-level,img=PNG.sync.read(await p.locator('.letters').screenshot());
      let low=255,hi=0;for(let i=0;i<img.data.length;i+=4){low=Math.min(low,img.data[i]);hi=Math.max(hi,img.data[i]);}
      assert(Math.abs(low-gray)<=1,`raster gray ${low} vs requested ${gray}`);assert.equal(hi,255);
     }
     const response=await p.evaluate(()=>wip.b.level>=.75?wip.target:'AA');await p.locator('#letters-input').fill(response);await p.locator('#pairform button').click();
    }
    const r=await p.evaluate(()=>result);assert.equal(r.test,'contrast');assert.equal(r.protocol,'vst-web-5');
    assert(r.search.failedLevel<.75 && r.search.passedLevel>=.75 && r.search.passedLevel-r.search.failedLevel<.0255);
    assert.equal(r.finalLevel,(r.search.failedLevel+r.search.passedLevel)/2);assert.equal(r.gray,255-r.finalLevel);
    const expected=meter?-Math.log10((200-(160+40*(r.gray-230)/(255-230)))/200):-Math.log10(1-((r.gray/255+.055)/1.055)**2.4);
    assert.ok(Math.abs(r.value-expected)<1e-10);scores.push(r.value);
    assert.equal(r.calibration.letterHeightCssPx,68);assert.equal(r.calibration.method,meter?'luminance-meter':'srgb');
    const label=await p.locator('#report .metrics').innerText();
    assert(label.includes(meter?(touch?'亮度计校准 logCS':'Meter-calibrated logCS'):(touch?'估算 logCS':'Estimated logCS')));
    for(const key of ['scaleMethod','px','cardOrientation'])assert(!(key in r.setup));assert(!('eHeightMm' in r.calibration));
    assert.equal(r.raw.length,n);assert(r.raw.every(row=>row.letterHeightCssPx===68&&row.gray===255-row.level));
    if(meter){
     assert.equal(r.backgroundCdM2,200);assert.equal(r.targetLuminanceSource,'interpolated');assert.equal(r.calibration.sampling,'paper-grayscale-11');
     assert.deepEqual(r.calibration.points.map(p=>p.paperGray),[1,.9,.8,.7,.6,.5,.4,.3,.2,.1,0]);assert.equal(r.calibration.points[9].gray,230);
     assert(r.raw.every(row=>row.targetCdM2>=0&&row.backgroundCdM2===200));assert(!('nominalWeber' in r));
     if(out)await p.locator('#report').screenshot({path:path.join(out,`cs-calibrated-${touch?'mobile':'desktop'}.png`)});
    }else{assert(!('targetCdM2' in r));assert(r.nominalWeber>0);}
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    for(const fmt of ['json','csv','png']){
     const received=p.waitForEvent('download');await click(fmt);const download=await received,bytes=fs.readFileSync(await download.path());
     if(fmt==='png')assert.equal(bytes.readUInt32BE(),0x89504e47);
     if(fmt==='json'){const data=JSON.parse(bytes);assert.deepEqual(data.raw,r.raw);assert.equal(data.comparison.approximate,!meter);assert.equal(data.comparison.rank.total,13);assert.deepEqual(data.calibration,r.calibration);}
     if(fmt==='csv'){const csv=bytes.toString();assert(csv.includes('"thresholdGray"')&&csv.includes('"digitalDecrement"'));if(meter)assert(csv.includes('"points"')&&csv.includes('interpolated')&&csv.includes('160'));}
    }
    await click('nav','home');
   }
   assert.notEqual(scores[0],scores[1]);
   await begin();await click('photometry','luminance-meter');assert(await p.locator('#next').isDisabled());
   await click('reuseMeter');assert(await p.locator('#next').isEnabled());await click('back');await p.locator('[data-f=bright]').fill('50');await next();
   assert(await p.locator('#next').isDisabled());assert.equal(await loc('reuseMeter').count(),0);
   // A genuine resize while the fallback is open must still invalidate readings on return.
   await p.locator('[data-f=meterReading]').fill('90');
   await p.evaluate(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
   await click('meterFull');await p.setViewportSize({width:touch?370:1000,height:730});
   await p.locator('.meter-full-field').click();await p.waitForFunction(()=>!meterOverlay);
   assert.equal(await p.locator('[data-f=meterReading]').inputValue(),'');assert(await p.locator('#setupForm .notice').isVisible());
   assert.deepEqual(errors,[]);console.log(touch?'mobile zh':'desktop en',`fractional gray, sRGB ${scores[0]}, meter ${scores[1]}, downloads OK`);await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

