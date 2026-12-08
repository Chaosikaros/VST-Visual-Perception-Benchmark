// Run on a clean browser profile. All answers use the rendered stimulus and normal UI events.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const os=require('node:os');
const out=path.resolve(process.argv[2]||'output/playwright/walkthrough'),url=process.env.VST_URL||require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'vst-record-'));fs.mkdirSync(out,{recursive:true});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const near=(x,y)=>assert(Math.abs(x-y)<1e-9,`${x} differs from ${y}`);
require('../data/palette.js');const palette=globalThis.VSTPalette;
async function record(browser,mobile){
 const slug=mobile?'mobile-zh':'desktop-en',v=mobile?{width:390,height:844}:{width:1366,height:864};
 const dir=path.join(out,'exports',slug);fs.mkdirSync(dir,{recursive:true});
 const context=await browser.newContext({viewport:v,screen:v,isMobile:mobile,hasTouch:mobile,locale:mobile?'zh-CN':'en-US',deviceScaleFactor:mobile?2:1,recordVideo:{dir:tmp,size:v}});
 const t0=Date.now(),p=await context.newPage(),marks=[],runs=[],errs=[];
 p.setDefaultTimeout(7500);p.on('pageerror',e=>errs.push(e.message));p.on('console',msg=>{if(msg.type()==='error')errs.push(msg.text());});
 p.on('requestfailed',r=>errs.push(`${r.url()} ${r.failure()?.errorText}`));
 p.on('response',r=>{if(r.status()>=400)errs.push(`${r.status()} ${r.url()}`);});
 const mark=title=>{marks.push({ms:Date.now()-t0,title});console.log(slug,title);};
 const loc=s=>p.locator(s);
 const act=(a,k)=>loc(`[data-a="${a}"]${k===undefined?'':`[data-v="${k}"]`}`).first();
 const press=async e=>{if(mobile)await e.tap();else await e.click();};
 const click=(a,k)=>press(act(a,k));
 const next=()=>press(loc('#next')),field=k=>loc(`[data-f="${k}"]`),check=k=>press(loc(`[data-check="${k}"]`));
 const show=async (el,ms=850)=>{await el.evaluate(e=>e.scrollIntoView({block:'center'}));await pause(ms);};
 const inWidth=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow');
 // Click markers only appear in the recording. They do not change layout, participate in hit testing, or appear in downloaded reports.
 await p.addInitScript(()=>{document.addEventListener('pointerdown',e=>{
   const d=document.createElement('div');d.setAttribute('data-html2canvas-ignore','');d.setAttribute('aria-hidden','true');
   Object.assign(d.style,{position:'fixed',pointerEvents:'none',zIndex:'2147483647',left:`${e.clientX-10}px`,top:`${e.clientY-10}px`,width:'20px',height:'20px',borderRadius:'50%',border:'2px solid #fb9135',boxShadow:'0 0 0 1px #522a0d'});
   document.body.append(d);const a=d.animate([{opacity:.95,transform:'scale(.65)'},{opacity:0,transform:'scale(1.7)'}],{duration:420});a.onfinish=()=>d.remove();
  },true);});
 try{
  await p.goto(url);mark('工作台');assert.equal(await loc('html').getAttribute('lang'),'en');
  if(mobile){await pause(750);await click('lang','zh');}await pause(1200);
  async function conditions(test,device){
   await click('setup',test);await inWidth();await pause(500);
   await field('device').selectOption(device);await field('ambient').selectOption('normal');
   await field('observer').fill('SIM-QA');await field('display').fill(mobile?'Simulated mobile display':'Simulated desktop display');
   await field('bright').fill('100');await field('lux').fill('572');
   await field('notes').fill(mobile?'模拟输入，仅用于流程测试。':'Simulated inputs for software testing.');
   await next();await inWidth();
  }
  async function distance(cord=false){
   if(cord)await field('distanceMethod').selectOption('card-cord');
   assert(await loc('#next').isDisabled());await show(loc('.bigmeasure'),700);await check('distance');await next();await inWidth();await pause(850);
  }
  async function report(stem,length){
   await loc('#report').waitFor();mark(`${stem.startsWith('cs')?'对比敏感度':stem==='acuity'?'视力':'100-Hue'} · 结果与导出`);
   await inWidth();await show(loc('.metrics'),1150);
   await press(loc('.board summary'));await show(loc('.board .mine'),680);await press(loc('.board summary'));
   await show(loc('.chart'),1250);
   for(const fmt of ['png','json','csv']){
    const event=p.waitForEvent('download');await click(fmt);const download=await event;assert.equal(await download.failure(),null);
    await download.saveAs(path.join(dir,stem+'.'+fmt));
   }
   const data=JSON.parse(fs.readFileSync(path.join(dir,stem+'.json'),'utf8'));assert.equal(data.raw.length,length);
   assert.equal(data.comparison.rank.total,13);assert.equal(data.bound,null);
   runs.push({file:stem,score:data.value,metric:data.metric,rank:data.comparison.rank.place,events:length,method:data.calibration.method||data.calibration.scaleMethod});
   await pause(600);await click('nav','home');return data;
  }
  mark('视力 · 银行卡校准与距离');await conditions('acuity','eyes');
  await show(loc('#cardGauge'));await click('rotateCard');await show(loc('#cardGauge'),700);await click('rotateCard');await click('nudge',1);
  await show(loc('#cardGauge'),700);
  const ePx=await loc('#cardGauge svg').evaluate(e=>e.getBoundingClientRect().height);
  const eHeight=Number(await loc('#cardGauge svg').getAttribute('height'));assert(Math.abs(ePx-eHeight)<.02);
  await check('scale');await click('renderChoice','clear');await next();await distance(mobile);
  mark('视力 · 逐题作答');let n=0;const dpr=mobile?2:1,th=mobile?4:2;
  while(await loc('.stimbox svg').count()){
   const [rot,stroke]=await loc('.stimbox svg').evaluate(e=>[Number(e.style.transform.match(/-?\d+/)[0])/90,Number(e.getAttribute('height'))*devicePixelRatio/5]);
   const ds=['right','down','left','up'],d=ds[(rot+(stroke>=th?0:1))%4];
   await pause(220);if(mobile)await click('dir',d);else await p.keyboard.press('Arrow'+d[0].toUpperCase()+d.slice(1));assert(++n<100);
  }
  const va=await report('acuity',n);
  assert(va.search.failedLevel<th && va.search.passedLevel>=th);
  const mm=va.finalLevel/dpr*24/eHeight,cm=mobile?99.6:100;
  near(va.value,Math.log10(2*Math.atan(mm/(2*cm*10))*180/Math.PI*60));
  for(const meter of [true,false]){
   mark(meter?'对比敏感度 · 使用亮度计（模拟读数）':'对比敏感度 · 跳过亮度计');
   await conditions('contrast','Quest 3');assert.equal(await loc('#cardGauge,[data-f=scale]').count(),0);
   if(meter){
    await click('photometry','luminance-meter');assert(await loc('#next').isDisabled());
    for(const [i,L] of [200,160,128,98,70,48,30,17,8,2,.5].entries()){
     await click('meterGray',(i/10).toFixed(1));await show(loc('#meterPatch'),420);await click('meterFull');
     const full=loc('.meter-full-field');await full.waitFor();await pause(700);
     if(mobile)await press(full);else await p.keyboard.press('Escape');await full.waitFor({state:'detached'});
     await field('meterReading').fill(String(L));await pause(280);
    }
   }else{await show(act('photometry','srgb'),1000);assert.equal(await act('photometry','srgb').getAttribute('aria-pressed'),'true');}
   await next();await distance();mark(meter?'对比敏感度 · 校准模式作答':'对比敏感度 · 估算模式作答');
   assert(await loc('#letters-input').count());let pairs=0;const threshold=16;
   while(await loc('#letters-input').count()){
    const letters=await loc('.letter').evaluateAll(els=>els.map(e=>({ch:String.fromCharCode(65+Math.round(parseFloat(e.style.getPropertyValue('--glyph-x'))/4)),gray:Number(e.style.getPropertyValue('--gray'))})));
    const ans=255-letters[0].gray>=threshold?letters.map(x=>x.ch).join(''):'AA';
    if(!pairs){await press(loc('#letters-input'));}else assert(await loc('#letters-input').evaluate(e=>e===document.activeElement),'Input lost focus after a trial');
    await pause(280);await p.keyboard.type(ans,{delay:130});await pause(180);
    if(mobile&&pairs%3===2)await press(loc('#pairform button'));else await p.keyboard.press('Enter');
    assert(++pairs<=16);
   }
   const r=await report(meter?'cs-meter':'cs-estimate',pairs);
   assert(r.search.failedLevel<threshold && r.search.passedLevel>=threshold);
   const expected=meter?-Math.log10((200-(160+(r.gray-230)*40/25))/200):-Math.log10(1-((r.gray/255+.055)/1.055)**2.4);
   near(r.value,expected);assert.equal(r.comparison.approximate,!meter);
  }
  mark('100-Hue · 显示设置与距离');await conditions('color','eyes');await check('scale');await next();await distance();
  const trays=loc('.hue-tray');assert.equal(await trays.count(),4);assert.equal(await loc('.cap:disabled').count(),8);
  assert(await loc('.cap').evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)<.05;})));
  const hex=rgb=>'#'+rgb.match(/\d+/g).slice(0,3).map(s=>Number(s).toString(16).padStart(2,'0')).join('');
  let moves=0;
  for(let t=0;t<4;t++){
   mark(`100-Hue · 排列第 ${t+1} 组`);const cells=trays.nth(t).locator('.cap');
   const row=(await cells.evaluateAll(es=>es.map(e=>e.style.backgroundColor))).map(hex);
   const goal=palette.slice(t*22,t*22+22);[goal[5],goal[6]]=[goal[6],goal[5]]; // A repeatable near-correct observer, one neighboring transposition per tray.
   for(let j=1;j<21;j++){
    const i=row.indexOf(goal[j],j);assert(i>0&&i<21);if(i===j)continue;
    if(!mobile&&j%3===1)await cells.nth(i).dragTo(cells.nth(j));
    else{await press(cells.nth(i));await pause(100);await press(cells.nth(j));}
    row.splice(j,0,row.splice(i,1)[0]);assert.deepEqual((await cells.evaluateAll(es=>es.map(e=>e.style.backgroundColor))).map(hex),row);
    moves++;await pause(110);
   }
   await pause(480);
  }
  await show(loc('.hue-board'),650);await click('score');
  const hue=await report('hue',moves);near(hue.value,16);assert.equal(hue.finalOrder.length,4);
  mark('历史记录与参考箱线图');await click('nav','history');assert.equal(await loc('.record').count(),4);await pause(1100);
  await p.reload();await click('nav','history');assert.equal(await loc('.record').count(),4);await press(loc('.record').first());await show(loc('.metrics'),700);
  await click('nav','reference');await loc('#refMetric').selectOption('logCS');await loc('#refLight').selectOption('low');await show(loc('.chart'),1100);await inWidth();assert.deepEqual(errs,[]);
  fs.writeFileSync(path.join(dir,'audit.json'),JSON.stringify({viewport:v,language:mobile?'zh-CN':'en',marks,runs,errors:errs},null,2));
  console.log(slug,runs);
 }finally{const video=p.video();await context.close();await video.saveAs(path.join(out,slug+'.webm'));await video.delete();}
}
(async()=>{const b=await chromium.launch({channel:process.env.VST_BROWSER_CHANNEL||'chrome'});try{
 const jobs=await Promise.allSettled((process.env.VST_PROFILE?[process.env.VST_PROFILE==='mobile-zh']:[false,true]).map(m=>record(b,m)));
 for(const j of jobs)if(j.status==='rejected'){console.error(j.reason);process.exitCode=1;}
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
