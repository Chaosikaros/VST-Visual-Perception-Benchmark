const {chromium}=require('playwright');
const {PNG}=require('playwright-core/lib/utilsBundle');
const assert=require('node:assert/strict');
const url=process.env.VST_URL||require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'../index.html')).href;
(async()=>{
  const b=await chromium.launch({channel:process.env.VST_BROWSER_CHANNEL||'chrome'});
  try{
    for(const dpr of [1,1.25,1.5,2,2.625,3]){
      const p=await b.newPage({viewport:{width:801,height:751},deviceScaleFactor:dpr});
      await p.goto(url);
      for(const gray of [0,128,239,254]){
        await p.evaluate(gray=>{
          // T and Y have ink at the baseline only on their central stem.
          wip={letterPx:68,b:{level:255-gray},target:'TY'};
          main.innerHTML=`<div class="stimbox" style="position:absolute;left:5.25px;top:7.25px;width:699.5px;height:305px">${letterPair()}</div>`;
        },gray);
        const img=PNG.sync.read(await p.screenshot());
        const red=(x,y)=>img.data[4*(y*img.width+x)];
        for(const letter of await p.locator('.letter').all()){
          const r=await letter.boundingBox(),bottom=r.y+r.height;
          assert.equal(red(Math.round((r.x+r.width/2)*dpr),Math.round((bottom-5)*dpr)),gray);
          for(let y=Math.round((bottom-5)*dpr);y<(bottom+2)*dpr;y++){
            for(const dx of [7,15,r.width-15,r.width-7]){
              assert.equal(red(Math.round((r.x+dx)*dpr),y),255,`Stray baseline at DPR ${dpr}, gray ${gray}`);
            }
          }
        }
      }
      await p.close();
    }
    console.log('T and Y baseline and ink verified at six device scales and four contrast levels.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
