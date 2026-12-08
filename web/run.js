'use strict';

function beginRun(){
  wip={start:new Date().toISOString(),startMs:performance.now(),env:stamp(),logs:[],input:'',seq:0};
  if(test==='color'){
    wip.rows=C.hueRows();wip.initial=wip.rows.map(row=>row.slice());wip.selected=null;wip.drag=null;
  }else if(test==='contrast'){
    wip.calibration=photometry.method==='luminance-meter'?{method:'luminance-meter',unit:'cd/m²',sampling:'paper-grayscale-11',mapping:'piecewise-linear',points:meterPoints()}:{method:'srgb',mapping:'ideal-srgb'};
    wip.letterPx=68;
    wip.b=C.staircase(255,255,1,255*0.0001);newStimulus();
  }else{
    const dpr=wip.env.dpr,frame=document.createElement('div');frame.className='stimbox';main.append(frame);
    const short=Math.min(frame.clientWidth,frame.clientHeight);frame.remove();
    const stroke=setup.px*dpr/5;
    const max=Math.min(2*stroke,(short-4)*dpr/5);
    wip.b=C.staircase(max,stroke,8,stroke*0.001);newStimulus();
  }
  goto('run');
}
function newStimulus(){
  if(test==='acuity')wip.target=['right','down','left','up'][Math.floor(Math.random()*4)];
  else{
    const a=Math.floor(Math.random()*26);let b=Math.floor(Math.random()*25);if(b>=a)b++;
    wip.target=String.fromCharCode(65+a,65+b);
  }
  wip.input='';wip.seq++;wip.trialMs=performance.now();
}
function elapsed(){return Math.round(performance.now()-wip.startMs);}
function letterPair(){
  const cap=wip.letterPx,gray=255-wip.b.level;
  return `<div class="letters" aria-hidden="true" style="gap:${cap*.5}px">${Array.from(wip.target,c=>`<span class="letter" style="height:${cap}px;width:${cap*100/90}px;--gray:${gray};--glyph-x:${(c.charCodeAt(0)-65)*4}%"></span>`).join('')}</div>`;
}
function runView(){
  const heading=`<div class="testbar"><div>${bar('Measurement in progress','正在测量')}<h1>${title(test)}</h1></div>${btn('exit',t('End early','提前退出'),'textbtn')}</div>`;
  if(test==='color'){
    const groups=wip.rows.map((row,r)=>{
      const name=t(`Tray ${r+1}`,`第 ${r+1} 组`);
      return `<section class="hue-tray" aria-label="${name}"><h3>${name}</h3><div class="huetrack">${row.map((n,i)=>{
        const fixed=i===0||i===row.length-1;
        const label=t(`${name}, position ${i+1}`,`${name}，位置 ${i+1}`);
        return `<button type="button" class="cap${fixed?' anchor':''}" data-a="cap" data-v="${r}:${i}" style="background-color:${VSTPalette[n-1]}" ${fixed?'disabled':'draggable="true" aria-pressed="false"'} aria-label="${label}"></button>`;
      }).join('')}</div></section>`;
    }).join('');
    return heading+`<section class="panel hue-board"><h2>${t('Arrange all four trays','排列全部四组色块')}</h2><p class="sub">${t('Order each tray between its fixed ends. Read left to right, continuing on the next line. Tap a square, then its new position in the same tray, or drag it there.','每组首尾固定。从左到右按色相排列，换行后接着上一行。先点色块，再点同组目标位置，或直接拖动。')}</p>${groups}<div class="actions">${btn('score',t('Submit arrangement','提交排列'),'btn primary')}</div></section>`;
  }
  const level=wip.b.level,cs=test==='contrast';
  const symbol=cs?letterPair():optE(level*5/wip.env.dpr,wip.target);
  const label=t('Displayed test stimulus','测试视标');
  return heading+`<div class="inline small muted" style="margin-bottom:8px">${chars(viewing(setup))} · ${setup.distance} cm · ${t('Trial','试次')} <span id="trialNumber">${wip.seq}</span></div><div class="stimbox" role="img" aria-label="${label}">${symbol}</div><div class="response"><h2>${cs?t('Which two letters can you read?','你看到的两个字母是什么？'):t('Which way does the E open?','E 的开口朝向哪里？')}</h2>
  ${cs?`<form class="pairform" id="pairform"><input id="letters-input" class="pairinput" aria-label="${t('Two letters','两个字母')}" type="text" required minlength="2" maxlength="2" pattern="[A-Za-z]{2}" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" placeholder="A–Z" value="${chars(wip.input)}"><button class="btn primary">${t('Submit pair','提交字母')}</button></form>`:`<p class="muted small">${t('Use the arrow keys or the direction pad.','按键盘方向键或点击方向按钮。')}</p><div class="pad">${[['up','↑',2],['left','←',1],['down','↓',2],['right','→',3]].map(([d,icon,col])=>btn('dir',icon,'btn',d,`style="grid-column:${col}" aria-label="${({up:t('Up','上'),left:t('Left','左'),down:t('Down','下'),right:t('Right','右')})[d]}"`)).join('')}</div>`}
  <p class="small muted">${cs?t('If unsure, enter your best guess for both letters.','不确定时，请猜测并输入两个字母。'):t('If unsure, choose the direction you think is most likely.','不确定时，请选择你认为最可能的方向。')}</p></div>`;
}
function register(input){
  if(!wip||!C.validResponse(test,input)||!checkScale())return;
  const b=wip.b,level=b.level,dpr=wip.env.dpr,correct=input===wip.target;
  const physical=test==='acuity'?{eScale:5*level/(dpr*setup.px),strokeDevicePx:level,letterCssPx:level*5/dpr,...C.acuity(level,dpr,setup.px,setup.distance)}:{virtualContrast:level/255,digitalDecrement:level,letterHeightCssPx:wip.letterPx,...C.contrast(level,wip.calibration.points)};
  wip.logs.push({event:'response',trial:wip.seq,at:new Date().toISOString(),elapsedMs:elapsed(),responseMs:Math.round(performance.now()-wip.trialMs),target:wip.target,response:input,correct,level,failedLevel:b.fail,passedLevel:b.pass,streakBefore:b.streak,...physical});
  C.answer(b,correct);
  if(b.done){finish();return;}
  newStimulus();
  if(test==='contrast'){
    // Keep the same input mounted across trials so a soft keyboard can stay open.
    select('.stimbox').innerHTML=letterPair();select('#trialNumber').textContent=wip.seq;
    const input=select('#letters-input');input.value='';input.focus({preventScroll:true});
  }else render();
}
function refreshSelection(){
  for(const cap of main.querySelectorAll('.cap[draggable]')){
    const on=cap.dataset.v===wip.selected;
    cap.classList.toggle('selected',on);cap.setAttribute('aria-pressed',String(on));
  }
}
function moveCap(from,to){
  const [r,i]=from.split(':').map(Number),[s,j]=to.split(':').map(Number);
  const row=wip.rows[r];
  if(!row||r!==s||![i,j].every(x=>Number.isInteger(x)&&x>0&&x<row.length-1))return;
  if(i!==j){
    const [id]=row.splice(i,1);row.splice(j,0,id);
    wip.logs.push({event:'move',elapsedMs:elapsed(),tray:r+1,capId:id,fromPosition:i+1,toPosition:j+1});
    const cells=main.querySelectorAll('.hue-tray')[r].querySelectorAll('.cap');
    row.forEach((n,k)=>{cells[k].style.backgroundColor=VSTPalette[n-1];});
  }
  wip.selected=null;refreshSelection();
}
document.addEventListener('dragstart',e=>{
  if(screenPage!=='run'||test!=='color'||!e.target.matches('.cap[draggable]'))return;
  wip.drag=e.target.dataset.v;e.dataTransfer.setData('text/plain',wip.drag);e.dataTransfer.effectAllowed='move';
});
function validDrop(el){
  return screenPage==='run'&&test==='color'&&wip.drag&&el.matches('.cap[draggable]')&&wip.drag.split(':')[0]===el.dataset.v.split(':')[0];
}
document.addEventListener('dragover',e=>{if(validDrop(e.target))e.preventDefault();});
document.addEventListener('drop',e=>{if(validDrop(e.target)){e.preventDefault();moveCap(wip.drag,e.target.dataset.v);wip.drag=null;}});
document.addEventListener('dragend',()=>{if(wip)wip.drag=null;});
function handleRun(a,v){
  if(!wip)return;
  if(a==='exit'){navigate('home');return;}
  if(test==='color'){
    if(a==='cap'){
      if(wip.selected==null||wip.selected.split(':')[0]!==v.split(':')[0]){wip.selected=v;refreshSelection();}
      else moveCap(wip.selected,v);
    }
    if(a==='score')finish();
    return;
  }
  if(a==='answerPair'){const input=select('#letters-input');if(!input.reportValidity())return;register(input.value.toUpperCase());}
  if(a==='dir'&&test==='acuity')register(v);
}
function finish(){
  const color=test==='color',b=wip.b,metric=C.M[test];
  const summary=color?{value:C.scoreRows(wip.rows),initialOrder:wip.initial,finalOrder:wip.rows}:test==='acuity'?C.acuity(b.level,wip.env.dpr,setup.px,setup.distance):C.contrast(b.level,wip.calibration.points);
  const stop=color?null:b.bound;
  const calibration=color?{monitorChecked:true}:test==='contrast'?{...wip.calibration,letterHeightCssPx:wip.letterPx}:{scaleMethod:setup.scaleMethod,eHeightMm:C.eMm,eHeightCssPx:setup.px};
  if(test==='acuity' && checks.renderChoice){
    calibration.referenceDistanceCm = suggestedDistanceCm();
    calibration.referenceEHeightCssPx = C.normalEHeightCssPx(setup.px, calibration.referenceDistanceCm);
  }
  if(test==='acuity'&&setup.scaleMethod==='card')Object.assign(calibration,{orientation:setup.cardOrientation,cardShortEdgeMm:C.cardShortMm,cardLongEdgeMm:C.cardLongMm,cardShortEdgeCssPx:C.cardFromE(setup.px),cardLongEdgeCssPx:setup.px*C.cardLongMm/C.eMm});
  const recordedSetup={...setup};
  if(test!=='acuity'){delete recordedSetup.px;delete recordedSetup.scaleMethod;delete recordedSetup.cardOrientation;}
  result={schemaVersion:1,protocol:color?'vst-web-3':'vst-web-5',id:new Date().toISOString()+'-'+Math.random().toString(36).slice(2,7),test,metric,startedAt:wip.start,endedAt:new Date().toISOString(),durationMs:elapsed(),setup:recordedSetup,screen:wip.env,calibration,...summary,bound:stop,finalLevel:color?null:b.level,raw:wip.logs};
  if(!color)result.search={levelUnit:test==='acuity'?'device-pixel stroke':'gray decrement (0–255)',tolerance:b.tolerance,failedLevel:b.fail,passedLevel:b.pass};
  if(!storageFailed)historyRuns=read('history.v1',historyRuns);
  historyRuns.unshift(result);storageFailed=!write('history.v1',historyRuns);wip=null;openReport(result);
}

