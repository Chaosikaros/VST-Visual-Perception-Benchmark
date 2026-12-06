const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{PNG}=require('playwright-core/lib/utilsBundle');
const JSZip=require('../vendor/jszip.min.js');
const url=process.env.VST_URL||require('node:url').pathToFileURL(path.resolve(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({channel:process.env.VST_BROWSER_CHANNEL||'chrome'});
  try{
    for(const mobile of [false,true]){
      const ctx=await browser.newContext({viewport:mobile?{width:320,height:740}:{width:1280,height:850},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
      const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
      const act=(a,v)=>p.locator(`[data-a="${a}"]`+(v===undefined?'':`[data-v="${v}"]`)).first();
      const openList=()=>act('nav','history').click(),all=p.locator('#pick-all'),boxes=p.locator('[data-run-id]'),del=act('deleteSelected'),exp=act('exportSelected');
      async function download(type){
        await p.locator('#history-format').selectOption(type);
        const [file]=await Promise.all([p.waitForEvent('download'),exp.click()]);
        assert(file.suggestedFilename().endsWith('.'+type));return fs.readFileSync(await file.path());
      }
      await p.goto(url);if(mobile)await act('lang','zh').click();
      const repo=p.locator('.hero a');assert(await repo.isVisible());assert.equal(await repo.getAttribute('href'),'https://github.com/Chaosikaros/VST-Visual-Perception-Benchmark');
      await openList();assert.equal(await boxes.count(),0);
      // Produce mixed records through the same scoring and persistence code as completed runs.
      const runs=await p.evaluate(()=>{
        for(const k of ['acuity','contrast','color']){
          startSetup(k);setup.ambient=k==='color'?'low':'normal';setup.device=k==='color'?'Quest 3':'eyes';setup.observer='=example';
          scaleStamp=stamp();beginRun();
          if(k==='color'){finish();continue;}
          while(wip)register(k==='acuity'?wip.target:(wip.b.level>=16?wip.target:'AA'));
        }
        return historyRuns;
      });
      await openList();
      assert(await exp.isDisabled());assert(await del.isDisabled());
      await all.check();assert.equal(await p.locator('[data-run-id]:checked').count(),3);
      await boxes.last().uncheck();assert(await all.evaluate(e=>e.indeterminate));
      const selected=runs.slice(0,2),ids=selected.map(r=>r.id);
      const data=JSON.parse(await download('json'));assert.deepEqual(data.map(x=>x.id),ids);
      for(const [i,r] of data.entries()){
        assert.deepEqual(r.raw,selected[i].raw);assert.deepEqual(r.calibration,selected[i].calibration);
        assert.equal(r.comparison.light,r.setup.ambient);assert.equal(r.comparison.device,r.setup.device);
      }
      const csv=(await download('csv')).toString();assert(ids.every(id=>csv.includes(id)));assert(!csv.includes(runs[2].id));
      assert.equal((csv.match(/"trayOrder"/g)||[]).length,4);assert(csv.includes("'=example"));
      const zip=await JSZip.loadAsync(await download('zip'));
      assert.equal(Object.keys(zip.files).length,2);
      for(const r of selected){
        const name=`vst-${r.test}-${r.id.replace(/[:.]/g,'-')}.png`,img=PNG.sync.read(await zip.file(name).async('nodebuffer'));
        assert(img.width>=800&&img.height>=500);const colors=new Set();
        for(let i=0;i<img.data.length;i+=64)colors.add(img.data.readUInt32BE(i));assert(colors.size>20);
      }
      assert.equal(await p.locator('.export-stage').count(),0);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      p.once('dialog',d=>{assert(d.message().includes('2'));return d.dismiss();});await del.click();assert.equal(await boxes.count(),3);
      p.once('dialog',d=>d.accept());await del.click();assert.equal(await boxes.count(),1);assert(await del.isDisabled());
      await p.reload();await openList();assert.equal(await boxes.first().getAttribute('data-run-id'),runs[2].id);
      await act('open',runs[2].id).click();await p.locator('#report .chart').waitFor();
      await openList();await all.check();
      await p.evaluate(()=>{window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('Simulated storage failure');};});
      p.once('dialog',d=>d.accept());await del.click();assert.equal(await boxes.count(),1);assert(await all.isChecked());
      await p.evaluate(()=>{Storage.prototype.setItem=window.originalSetItem;});
      p.once('dialog',d=>d.accept());await del.click();assert.equal(await boxes.count(),0);
      await p.reload();await openList();assert.equal(await boxes.count(),0);assert.deepEqual(errors,[]);
      console.log(mobile?'Mobile Chinese':'Desktop English','passed history selection, CSV/JSON/ZIP contents, deletion and persistence.');
      await ctx.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
