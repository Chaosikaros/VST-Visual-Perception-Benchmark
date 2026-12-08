const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const c = require('../core.js');
require('../data/reference.js');
require('../data/palette.js');

test('a card and ruler set the same physical E size',()=>{
  for(const pxPerMm of [2,3.78,6,9]){
    const edge=pxPerMm*53.98,e=c.eFromCard(edge);
    assert.ok(Math.abs(e/pxPerMm-24)<1e-10);
    assert.ok(Math.abs(c.cardFromE(e)-edge)<1e-10);
    assert.ok(Math.abs(c.acuity(5,1,e,100).value-c.acuity(5,1,24*pxPerMm,100).value)<1e-12);
  }
  assert.equal(c.cardDistanceCm('acuity').toFixed(1),'99.6');
  assert.equal(c.cardDistanceCm('color').toFixed(1),'49.8');
});

test('only a direction or two letters count as a response',()=>{
  for(const d of ['up','down','left','right'])assert.ok(c.validResponse('acuity',d));
  for(const x of ['AA','BZ','XY'])assert.ok(c.validResponse('contrast',x));
  for(const mode of ['acuity','contrast'])for(const x of ['','unknown','A','123',null])
    assert.equal(c.validResponse(mode,x),false);
  assert.equal(c.validResponse('contrast','up'),false);
  assert.equal(c.validResponse('acuity','AB'),false);
});

test('virtual bisection refines fractional strokes and gray decrements and preserves one-sided limits', () => {
  for (const [max,first,required,tolerance] of [[36,18,8,.018],[255,255,1,.0255],[27.7,18,8,.018]]) {
    for (const threshold of [0,.38,.71,1.24,1.83,first,max-.002,max,max+1]) {
      const b=c.staircase(max,first,required,tolerance),shown=[];
      while(!b.done && shown.length<160){
        assert(b.level>0 && b.level<=max);shown.push(b.level);
        c.answer(b,b.level>=threshold);
      }
      assert(b.done);
      if(threshold===0 || threshold>max){
        assert.equal(b.bound,threshold===0?'best':'worst');
        assert.equal(b.level,threshold===0?Math.min(...shown):max);
        assert(shown.includes(b.level));
      }else{
        assert.equal(b.bound,null);
        assert(b.fail<threshold && b.pass>=threshold && b.pass-b.fail<tolerance);
        assert.equal(b.level,(b.fail+b.pass)/2);
        assert(shown.includes(b.fail) && shown.includes(b.pass));
      }
    }
  }
});

test('acuity needs eight consecutive responses at a given size',()=>{
  const b=c.staircase(32,16,8,.016);
  for(let i=0;i<7;i++){c.answer(b,true);assert.equal(b.level,16);}
  c.answer(b,false);assert.equal(b.streak,0);assert.equal(b.fail,16);assert.ok(b.level>16);
});

test('one arcminute gap gives zero logMAR, independent of device pixel ratio',()=>{
  const gap=2000*Math.tan(Math.PI/(180*60*2));
  for(const dpr of [1,1.5,3]){
    const a=c.acuity(4*dpr,dpr,24*4/gap,100);
    assert.ok(Math.abs(a.value)<1e-10);assert.ok(Math.abs(a.decimal-1)<1e-10);
  }
});

test('the normal E scales with distance and scores logMAR 0 at every calibrated density',()=>{
  assert.ok(Math.abs(c.normalEHeightCssPx(24,100)-1.45444)<0.00001);
  for(const px of [24,91,c.eFromCard(205),250]){
    for(const cm of [100,137,200,500]){
      const height=c.normalEHeightCssPx(px,cm);
      assert.ok(Math.abs(height/c.normalEHeightCssPx(px,100)-cm/100)<1e-10);
      for(const dpr of [1,1.25,2,3]){
        assert.ok(Math.abs(c.acuity(height*dpr/5,dpr,px,cm).value)<1e-10);
      }
    }
  }
});

test('contrast converts fractional virtual gray to inverse linear-light contrast',()=>{
  assert.equal(c.contrast(255).value,0);
  assert.equal(c.contrast(1).gray,254);
  assert.ok(Math.abs(c.contrast(16).nominalWeber-0.1368428)<1e-6);
  assert.equal(c.contrast(.625).gray,254.375);
  assert(c.contrast(.625).value>c.contrast(1).value);
  for(let i=2;i<=255;i++)assert.ok(c.contrast(i).value<c.contrast(i-1).value);
});

test('meter readings set the Weber threshold in cd/m², including measured black',()=>{
  const points=[{gray:0,cdM2:0.5},{gray:200,cdM2:100},{gray:255,cdM2:200}];
  assert.equal(c.curveIssue(points),'');
  const exact=c.contrast(55,points);
  assert.equal(exact.targetCdM2,100);assert.equal(exact.weberMagnitude,.5);
  assert.equal(exact.value,Math.log10(2));assert.equal(exact.targetLuminanceSource,'measured');
  assert.equal(exact.nominalWeber,undefined);
  assert.equal(c.contrast(255,points).targetCdM2,.5);
  const middle=c.contrast(30,points);assert.equal(middle.gray,225);
  assert.equal(middle.targetLuminanceSource,'interpolated');assert.equal(middle.backgroundCdM2,200);
  assert.ok(Math.abs(middle.targetCdM2-(100+100*25/55))<1e-10);
  assert.ok(Math.abs(middle.value+Math.log10((200-middle.targetCdM2)/200))<1e-10);
  assert.notEqual(middle.value,c.contrast(30).value);
  assert.equal(c.contrast(30,points.map(p=>({...p,cdM2:p.cdM2*2}))).value,middle.value);
  const nearWhite=c.contrast(.5,points);
  assert.equal(nearWhite.gray,254.5);
  assert.equal(nearWhite.targetLuminanceSource,'interpolated');
  assert.ok(Math.abs(nearWhite.targetCdM2-(100+100*54.5/55))<1e-10);
});

test('incomplete, nonnumeric or non-increasing meter readings cannot produce a score',()=>{
  for(const values of [[],[[0,0],[255,200]],[[0,0],[128,-1],[255,10]],[[0,0],[128,10],[255,10]],[[0,1],[128,11],[255,10]],[[0,0],[128,NaN],[255,10]],[[1,0],[120,4],[255,6]],[[0,0],[128,2],[128,3],[255,5]]]){
    const points=values.map(([gray,cdM2])=>({gray,cdM2}));assert(c.curveIssue(points));assert.throws(()=>c.contrast(30,points),RangeError);
  }
});

test('study sampling uses eleven decimal steps from white to black with the nearest 8-bit color',()=>{
  assert.deepEqual(c.meterSteps.map(p=>p.paperGray.toFixed(1)),['0.0','0.1','0.2','0.3','0.4','0.5','0.6','0.7','0.8','0.9','1.0']);
  assert.deepEqual(c.meterSteps.map(p=>p.gray),[255,230,204,179,153,128,102,77,51,26,0]);
  const pts=c.meterSteps.map(p=>({...p,cdM2:p.gray})).reverse();
  assert.equal(c.paperCurveIssue(pts),'');
  assert.equal(c.paperCurveIssue(pts.slice(1)),'coverage');
  assert.equal(c.paperCurveIssue(pts.map(({gray,cdM2})=>({gray,cdM2}))),'coverage');
  assert.equal(c.paperCurveIssue(pts.map((p,i)=>i===1?{...p,cdM2:0}:p)),'order');
});

test('hue test preserves fixed caps and matches the Unity neighbour scoring',()=>{
  const ordered=Array.from({length:4},(_,r)=>Array.from({length:22},(_,i)=>r*22+i+1));
  assert.equal(c.scoreRows(ordered),0);
  [ordered[0][1],ordered[0][2]]=[ordered[0][2],ordered[0][1]];
  assert.equal(c.scoreRows(ordered),3);
  for(const [i,row] of c.hueRows().entries()){
    assert.equal(row[0],i*22+1);assert.equal(row[21],i*22+22);
    assert.equal(new Set(row).size,22);
  }
  const palette=JSON.parse(fs.readFileSync(path.join(__dirname,'../../Assets/StreamingAssets/colors.json')));
  assert.deepEqual(globalThis.VSTPalette,Array.from({length:88},(_,i)=>palette[i+1]));
});

test('ranking uses unrounded values, metric direction and competition ties',()=>{
  assert.deepEqual(c.rank([1,2,2,4],2,'TES'),{place:2,total:5,ties:2});
  assert.deepEqual(c.rank([1,2,2,4],2,'logCS'),{place:2,total:5,ties:2});
  assert.equal(c.rank([1,2,3],2.001,'logMAR').place,3);
  assert.equal(c.rank([1,2,3],2.001,'logCS').place,2);
  for(const g of Object.values(VSTReference.groups)) for(const groups of Object.values(g))
    for(const s of groups){assert.equal(s.values.length,12);assert.ok(s.q1<=s.median&&s.median<=s.q3);}
});

test('CSV retains all raw columns and escapes free-text fields',()=>{
  const x=c.csv([{raw:'a,"b"',observer:'=1+2',score:-0.12},{order:[1,2]}]);
  assert.ok(x.includes('"a,""b"""'));assert.ok(x.includes('"\'=1+2"'));assert.ok(x.includes('"-0.12"'));assert.ok(x.includes('"[1,2]"'));
});
