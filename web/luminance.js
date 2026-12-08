'use strict';

const newPhotometry=()=>({method:'srgb',step:C.meterSteps[0],readings:{},stamp:null});
let photometry=newPhotometry();
let meterOverlay=null;
function showFullPatch(){
  if(meterOverlay)return;
  const opener=select('[data-a="meterFull"]'),patch=select('#meterPatch');
  const dialog=document.createElement('dialog'),field=document.createElement('button');
  dialog.className='meter-overlay';
  dialog.setAttribute('aria-label',t('Luminance measurement','亮度测量'));
  field.type='button';field.className='meter-full-field';
  field.style.backgroundColor=patch.style.backgroundColor;
  field.setAttribute('aria-label',stepLabel(photometry.step)+t('. Exit full screen','，退出全屏'));
  dialog.append(field);document.body.append(dialog);meterOverlay=dialog;
  // The modal also covers the page when the browser denies or lacks native fullscreen.
  dialog.showModal();field.focus({preventScroll:true});
  let closing=false;
  async function close(){
    if(closing)return;
    closing=true;
    if(document.fullscreenElement===field){try{await document.exitFullscreen();}catch{/* Browser may already be exiting. */}}
    document.removeEventListener('fullscreenchange',onFullscreen);
    dialog.close();dialog.remove();opener.focus({preventScroll:true});
    // Fullscreen can temporarily change the viewport width. Validate the restored
    // window so toggling the patch preserves readings, while real display changes still invalidate them.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{meterOverlay=null;checkScale();}));
  }
  function onFullscreen(){if(document.fullscreenElement!==field)close();}
  field.addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
  if(document.fullscreenEnabled&&field.requestFullscreen&&!document.fullscreenElement){
    document.addEventListener('fullscreenchange',onFullscreen);
    field.requestFullscreen().catch(()=>{/* Keep the page-filling modal. */});
  }
}
function meterPoints(){
  // Scoring reads the calibration in ascending RGB code order (black to white).
  return C.meterSteps.filter(p=>Object.hasOwn(photometry.readings,p.gray)).reverse().map(p=>({...p,cdM2:photometry.readings[p.gray]}));
}
const meterUsed=r=>r?.calibration?.method==='luminance-meter';
function lastMeterRun(){
  return historyRuns.find(r=>r.test==='contrast'&&meterUsed(r)&&!C.paperCurveIssue(r.calibration.points)&&stampGood(r.screen)&&
    ['display','bright','ambient','lux'].every(k=>String(r.setup[k])===String(setup[k])));
}
function meterMessage(){
  const pts=meterPoints(),count=pts.filter(p=>Number.isFinite(p.cdM2)&&p.cdM2>=0).length;
  const issue=C.paperCurveIssue(pts);
  if(issue==='coverage')return t(`${count} of 11 readings entered. Measure every swatch to continue.`,`已填写 ${count}/11 档。测完色带上全部灰阶即可继续。`);
  if(issue)return t('Check your readings. Luminance must be nonnegative and decrease from white (0.0) to black (1.0).','请检查读数。亮度必须非负，且从白色（0.0）到黑色（1.0）逐档降低。');
  return t('All 11 readings are ready. Other gray levels use linear interpolation between measured points.','11 档读数已齐。其余灰阶的亮度在相邻实测点之间做线性插值。');
}
function stepLabel(p){
  return t('Paper grayscale ','论文灰阶 ')+p.paperGray.toFixed(1)+(p.gray===255?t(' (white)','（白）'):p.gray===0?t(' (black)','（黑）'):'');
}
function meterBand(){
  return `<div class="meter-band" role="group" aria-label="${t('Select a paper grayscale','选择论文灰阶')}">${C.meterSteps.map(p=>{
    const value=p.paperGray.toFixed(1),g=p.gray,done=Number.isFinite(photometry.readings[g])&&photometry.readings[g]>=0;
    return btn('meterGray',`<span class="meter-swatch" aria-hidden="true" style="background:rgb(${g},${g},${g})"></span><span>${value}</span><span class="meter-done">${done?'✓':''}</span>`,'meter-stop',value,`aria-pressed="${photometry.step===p}" aria-label="${stepLabel(p)}${done?t(', reading entered','，已填写'):''}"`);
  }).join('')}</div>`;
}
function photometryView(){
  const isMeter=photometry.method==='luminance-meter',p=photometry.step,g=p.gray;
  const choice=(method,label)=>btn('photometry',label,'btn',method,'aria-pressed="'+(photometry.method===method)+'"');
  return `<h2>${t('Screen luminance','屏幕亮度')}</h2><p class="sub">${t('Letters stay the same size as their contrast changes. Keep the physical screen, brightness and room lighting fixed. Turn off automatic brightness.','测试中字母大小固定，仅改变灰阶。请固定实体屏幕、亮度设置和环境光，关闭自动亮度。')}</p>
  <div class="cal-methods" role="group" aria-label="${t('Luminance calibration','屏幕亮度校准')}">${choice('srgb',t('Continue without a meter','不使用亮度计'))}${choice('luminance-meter',t('Use a luminance meter','使用屏幕亮度计'))}</div>
  ${isMeter?`<p>${t('Select a gray level below and aim the meter at the center of the patch. Keep the measuring spot inside it and enter the stable reading in cd/m². For headset tests, measure the same physical screen.','选择下方灰阶，将亮度计对准色块中心，确保测量光斑完全落在色块内。读数稳定后以 cd/m² 填入。比较裸眼和头显时，始终测量同一块实体屏幕。')}</p>
  <div class="meter-range"><span>${t('0.0 · White','0.0 · 白色')}</span><span>${t('1.0 · Black','1.0 · 黑色')}</span></div>
  ${meterBand()}
  <div class="meter-caption"><strong>${t('Measuring','正在测量')} · ${stepLabel(p)}</strong><small>RGB (${g}, ${g}, ${g})</small></div>
  <div class="meter-field"><div id="meterPatch" role="img" aria-label="${stepLabel(p)}" style="background-color:rgb(${g},${g},${g})"></div></div>
  <div class="meter-expand">${btn('meterFull',t('Show patch full screen','全屏显示色块'),'btn','','aria-haspopup="dialog" aria-describedby="meterFullHint"')}<p class="small muted" id="meterFullHint">${t('Tap anywhere or press Esc to return and enter the reading. Use the same patch size for every gray level.','轻点屏幕任意位置或按 Esc 返回并填写读数。各灰阶请使用相同的色块大小。')}</p></div>
  <div class="fields"><label>${stepLabel(p)} · cd/m²<input type="number" data-f="meterReading" value="${chars(photometry.readings[g])}" step="any" min="0" inputmode="decimal"></label></div>
  <div class="meter-paging">${btn('meterMove',t('← Previous shade','← 上一灰阶'),'btn','-1',g===255?'disabled':'')}${btn('meterMove',t('Next shade →','下一灰阶 →'),'btn','1',g===0?'disabled':'')}</div>
  <p class="small" id="meterStatus" aria-live="polite">${meterMessage()}</p>
  ${lastMeterRun()?btn('reuseMeter',t('Same screen and settings · reuse last readings','屏幕和设置均未更改，沿用上次读数'),'textbtn'):''}`:
  `<p class="note small">${t('No meter is required. The test saves the threshold gray level and estimates logCS using ideal sRGB. The score and reference rank will be labeled as estimates.','无需仪器即可测试。网页会保存阈值灰阶，并按理想 sRGB 估算 logCS。分数和参考排名都会标明为估算值。')}</p>`}
  <p class="small muted"><a href="https://arxiv.org/html/2601.02805v2#S2.SS4.SSS1" target="_blank" rel="noreferrer">${t('Study calibration method (§2.4.1)','论文校准方法（第 2.4.1 节）')}</a></p>`;
}
function displayReady(){
  if(test==='acuity')return checks.scale && (checks.renderChoice==='clear' || (checks.renderChoice==='enlarge' && checks.referenceDistanceCm>100 && checks.referenceClear));
  return test==='contrast'?photometry.method==='srgb'||!C.paperCurveIssue(meterPoints()):checks.scale;
}
function recordMeterReading(el){
  const p=photometry.step,g=p.gray;
  if(el.value===''&&!el.validity.badInput)delete photometry.readings[g];
  else photometry.readings[g]=el.valueAsNumber;
  photometry.stamp=stamp();checks.distance=false;
  const swatch=select('[data-a="meterGray"][aria-pressed="true"]'),done=Number.isFinite(photometry.readings[g])&&photometry.readings[g]>=0;
  swatch.querySelector('.meter-done').textContent=done?'✓':'';
  swatch.setAttribute('aria-label',stepLabel(p)+(done?t(', reading entered','，已填写'):''));
  select('#meterStatus').textContent=meterMessage();select('#next').disabled=!displayReady();
}
function meterAction(a,v){
  if(test!=='contrast'||stage!==2)return false;
  if(a==='meterFull'&&photometry.method==='luminance-meter'){showFullPatch();return true;}
  if(a==='photometry'&&['srgb','luminance-meter'].includes(v)){photometry.method=v;checks.distance=false;}
  else if(a==='meterMove'){
    const p=C.meterSteps[C.meterSteps.indexOf(photometry.step)+Number(v)];if(!p)return true;
    photometry.step=p;render();
    const move=select('[data-a="meterMove"][data-v="'+v+'"]');
    (move.disabled?select('[data-f="meterReading"]'):move).focus({preventScroll:true});return true;
  }
  else if(a==='meterGray'){
    const p=C.meterSteps.find(p=>p.paperGray.toFixed(1)===v);if(!p)return false;
    photometry.step=p;render();select('[data-a="meterGray"][aria-pressed="true"]').focus({preventScroll:true});return true;
  }
  else if(a==='reuseMeter'){
    const past=lastMeterRun();if(!past)return true;
    photometry.readings=Object.fromEntries(past.calibration.points.map(p=>[p.gray,p.cdM2]));photometry.stamp=stamp();checks.distance=false;
  }else return false;
  render();return true;
}

