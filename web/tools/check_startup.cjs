// Verify simultaneous cold starts and the failure/retry path on the preview server.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=process.env.VST_URL||'http://127.0.0.1:8000/';
(async()=>{const b=await chromium.launch({channel:process.env.VST_BROWSER_CHANNEL||'chrome'});
 try{
  for(let i=0;i<5;i++){
   await Promise.all([false,true].map(async mobile=>{
    const c=await b.newContext({isMobile:mobile,hasTouch:mobile}),p=await c.newPage(),errors=[];
    p.on('requestfailed',r=>errors.push(r.url()+' '+r.failure().errorText));p.on('pageerror',e=>errors.push(e.message));
    try{await p.goto(url);assert.deepEqual(errors,[]);assert.equal(await p.locator('[data-a=setup]').count(),3);}finally{await c.close();}
   }));
  }
  const p=await b.newPage(),palette=url=>url.pathname.endsWith('/data/palette.js');await p.route(palette,r=>r.abort());
  await p.goto(url);assert(await p.locator('#retry').isVisible());assert.equal(await p.locator('[data-a=setup]').count(),0);
  await p.unroute(palette);await p.locator('#retry').click();await p.locator('[data-a=setup]').first().waitFor();
  assert.equal(await p.locator('#startup').count(),0);console.log('10 simultaneous cold loads in 5 pairs passed. Missing asset and retry passed.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
