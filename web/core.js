'use strict';
(function(){
  const M={acuity:'logMAR',contrast:'logCS',color:'TES'};
  const cardShortMm=53.98, cardLongMm=85.60, eMm=24;
  const eFromCard=edgePx=>edgePx*eMm/cardShortMm;
  const cardFromE=ePx=>ePx*cardShortMm/eMm;
  const cardDistanceCm=test=>(11*cardLongMm+cardShortMm)/(test==='color'?20:10);
  const validResponse=(test,value)=>typeof value==='string'&&(test==='acuity'?['up','down','left','right'].includes(value):test==='contrast'&&/^[A-Z]{2}$/.test(value));
  // An integer level is a device-pixel stroke width, or an 8-bit grayscale decrement.
  function staircase(max, first, required){
    return {max,level:Math.max(1,Math.min(max,first)),required,fail:0,pass:max+1,streak:0,done:false,bound:null};
  }
  function answer(b,correct){
    if(b.done)throw Error('Completed staircase');
    if(correct && ++b.streak<b.required)return;
    if(correct)b.pass=b.level; else b.fail=b.level;
    b.streak=0;
    if(b.pass-b.fail<=1){
      b.done=true;
      b.bound=b.pass===1?'best':b.pass>b.max?'worst':null;
      b.level=Math.min(b.max,b.pass);
    }else b.level=Math.floor((b.pass+b.fail)/2);
  }
  function acuity(stroke, dpr, calibratedPx, distanceCm){
    const gapMm=stroke/dpr*24/calibratedPx;
    const mar=2*Math.atan(gapMm/(2*distanceCm*10))*180/Math.PI*60;
    return {value:Math.log10(mar),mar,decimal:1/mar,gapMm};
  }
  function normalEHeightCssPx(calibratedPx, distanceCm){
    // At logMAR 0 each of the five strokes/gaps spans one arcminute.
    const strokeMm = 2 * distanceCm * 10 * Math.tan(Math.PI / (180 * 60 * 2));
    return 5 * strokeMm * calibratedPx / eMm;
  }
  // The paper's Grayscale is the amount of black mixed into white. Use integer
  // tenths before rounding to the nearest 8-bit code to avoid floating-point ties.
  const meterSteps=Object.freeze(Array.from({length:11},(_,i)=>
    Object.freeze({paperGray:i/10,gray:Math.round(255*(10-i)/10)})));
  function paperCurveIssue(points){
    if(!Array.isArray(points)||points.length!==meterSteps.length)return 'coverage';
    if(!points.every((p,i)=>p?.gray===meterSteps[10-i].gray&&p.paperGray===meterSteps[10-i].paperGray))return 'coverage';
    return curveIssue(points);
  }
  function curveIssue(points){
    if(!Array.isArray(points)||points.length<3||points[0]?.gray!==0||points.at(-1)?.gray!==255)return 'coverage';
    for(let i=0;i<points.length;i++){
      const p=points[i];
      if(!p||!Number.isInteger(p.gray)||p.gray<0||p.gray>255||!Number.isFinite(p.cdM2)||p.cdM2<0)return 'range';
      if(i&&(p.gray<=points[i-1].gray||p.cdM2<=points[i-1].cdM2))return 'order';
    }
    return '';
  }
  function contrast(level,points=null){
    if(!Number.isInteger(level)||level<1||level>255)throw RangeError('Invalid grayscale decrement');
    const gray=255-level;
    if(points!=null){
      if(curveIssue(points))throw RangeError('Invalid luminance calibration');
      const hi=points.findIndex(p=>p.gray>=gray),right=points[hi],left=points[Math.max(0,hi-1)];
      const exact=right.gray===gray;
      const white=points.at(-1).cdM2,target=exact?right.cdM2:left.cdM2+(right.cdM2-left.cdM2)*(gray-left.gray)/(right.gray-left.gray);
      const weberMagnitude=(white-target)/white;
      return {value:weberMagnitude===1?0:-Math.log10(weberMagnitude),gray,weberMagnitude,backgroundCdM2:white,targetCdM2:target,targetLuminanceSource:exact?'measured':'interpolated'};
    }
    const s=gray/255,y=s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4;
    return {value:y===0?0:-Math.log10(1-y),gray,nominalWeber:1-y,weberMagnitude:1-y};
  }
  function hueRows(){
    return Array.from({length:4},(_,r)=>{
      const row=Array.from({length:22},(_,i)=>22*r+i+1);
      for(let i=20;i>1;i--){const j=1+Math.floor(Math.random()*i);[row[i],row[j]]=[row[j],row[i]];}
      return row;
    });
  }
  function scoreRows(rows){
    return rows.reduce((sum,row)=>sum+row.slice(1,-1).reduce((s,x,i)=>s+Math.abs(x-row[i])+Math.abs(x-row[i+2])-2,0),0);
  }
  function rank(values,score,metric){
    const better=values.filter(v=>metric==='logCS'?v>score:v<score).length;
    return {place:better+1,total:values.length+1,ties:values.filter(v=>v===score).length};
  }
  function csv(records){
    const headers=[...new Set(records.flatMap(r=>Object.keys(r)))];
    const cell=v=>{
      if(v==null)return '';
      if(typeof v==='object')v=JSON.stringify(v);
      if(typeof v==='string' && /^[=+\-@\t\r]/.test(v))v="'"+v;
      return '"'+String(v).replace(/"/g,'""')+'"';
    };
    return '\uFEFF'+[headers,...records.map(r=>headers.map(k=>r[k]))].map(a=>a.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  const api={M,cardShortMm,cardLongMm,eMm,eFromCard,cardFromE,cardDistanceCm,validResponse,staircase,answer,acuity,normalEHeightCssPx,contrast,meterSteps,paperCurveIssue,curveIssue,hueRows,scoreRows,rank,csv};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else globalThis.VSTCore=api;
})();

