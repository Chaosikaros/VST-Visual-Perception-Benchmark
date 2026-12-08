'use strict';

function art(k){
  const inside=k==='acuity'?`<g fill="#284b3b"><path d="M52 19h44v9H61v9h35v9H61v9h35v9H52z"/><path d="M112 28h27v6h-21v5h21v5h-21v5h21v6h-27z" transform="rotate(90 125 42)"/><path d="M152 33h17v4h-13v3h13v3h-13v3h13v4h-17z" transform="rotate(180 160 41)"/></g><path d="M46 13h10m-10 0v10m53 46h-10m10 0v-10" fill="none" stroke="#638171"/>`:k==='contrast'?`<defs><linearGradient id="fade"><stop stop-color="#273b43"/><stop offset="1" stop-color="#bac5cb"/></linearGradient></defs><g fill="url(#fade)"><path d="M46 21h9v15h15V21h9v42h-9V45H55v18h-9z M94 21h12l16 29V21h9v42h-12l-16-29v29h-9z M146 21h35v9l-23 24h23v9h-35v-9l23-24h-23z"/></g>`:`${['#b7776c','#b38852','#89965c','#639480','#608fa0','#9285a0','#ab7e90'].map((c,i)=>`<rect x="${24+i*24}" y="${27+Math.abs(3-i)*2}" width="27" height="27" rx="1" fill="${c}" stroke="#fff" stroke-width="1.2" transform="rotate(${(i-3)*5} ${37+i*24} 62)"/>`).join('')}`;
  return `<svg aria-hidden="true" viewBox="0 0 220 84">${inside}</svg>`;
}
function homeView(){
  return `<section class="hero"><div>${bar('Perception research · ISMAR 2026','感知研究 · ISMAR 2026')}<h1>${t('Visual perception benchmark','视觉感知基准测试')}</h1><p class="lede">${t('Measure what you see through a passthrough headset or with your own eyes. Compare your result with the study dataset.','测量透视头显与裸眼下的视觉表现，将你的结果与研究数据进行对照。')}</p><a class="repo-link" href="https://github.com/Chaosikaros/VST-Visual-Perception-Benchmark" target="_blank" rel="noopener noreferrer">${t('View project on GitHub','在 GitHub 查看项目')} <span aria-hidden="true">↗</span></a></div><figure><img src="assets/optics.svg" alt=""><figcaption>${t('OPTICAL PATH / VST','光路示意 / VST')}</figcaption></figure></section>
  <div class="sectionhead"><div>${bar('Test library','测试项目')}<h2>${t('Choose a test','选择测试')}</h2></div><span class="code">${t('3 protocols  /  keyboard & touch','3 项测试  /  键盘与触控')}</span></div><div class="cards">${keys.map((k,i)=>`<article class="testcard"><div class="plate ${k}"><span class="tag">${['VA','CS','HUE'][i]} / 0${i+1}</span>${art(k)}</div><div class="cardbody"><h3>${title(k)}</h3><p>${desc(k)}</p><div class="cardfoot"><span class="tag">${C.M[k]} · ${k==='color'?'50 cm':k==='acuity'?t('from 1 m','1 米起'):'1 m'}</span>${btn('setup',t('Set up test','设置测试'),'textbtn',k,`aria-label="${t('Set up','设置')} ${title(k)}"` )}</div></div></article>`).join('')}</div>
  <div class="note home-note"><span aria-hidden="true" class="noteicon">i</span><div><strong>${t('Before you begin','开始前的准备')}</strong><p class="small">${t('For visual acuity, have a bank card or ruler ready. For contrast sensitivity, a screen luminance meter is optional. A tape measure helps set the viewing distance. Use the same screen, brightness, room lighting and viewing distance for each device you compare.','视力测试需要银行卡或直尺。对比敏感度测试可选用屏幕亮度计。观看距离可用卷尺测量。比较不同设备时，请保持屏幕、亮度、环境光和观看距离一致。')}</p></div></div>`;
}
function textfield(key,label,type='text',attrs=''){
  return `<label>${label}<input data-f="${key}" type="${type}" value="${chars(setup[key])}" ${attrs}></label>`;
}
function scalePreview(){
  if(setup.scaleMethod==='ruler')return optE(setup.px);
  const short=C.cardFromE(setup.px),long=setup.px*C.cardLongMm/C.eMm,vertical=setup.cardOrientation==='portrait';
  return `<div class="card-gauge" id="cardGauge" style="width:${vertical?short:long}px;height:${vertical?long:short}px"><img alt="" src="assets/card-outline.png" style="width:${long}px;height:${short}px;transform:translate(-50%,-50%) rotate(${vertical?90:0}deg)">${optE(setup.px)}</div>`;
}
function suggestedDistanceCm(){
  if(test==='color')return 50;
  return test==='acuity' ? (checks.referenceDistanceCm || 100) : 100;
}
function cordMeasurement(){
  const target = suggestedDistanceCm();
  if(target===100 || test==='color'){
    const hint = t('Mark eleven long card edges and one short edge on a non-stretch cord (99.6 cm).','在无弹性的绳子上依次标出 11 条银行卡长边和 1 条短边（99.6 厘米）。');
    return {cm:Number(C.cardDistanceCm(test).toFixed(1)),hint:hint+(test==='color'?t(' Fold it in half for 49.8 cm.','对折后为 49.8 厘米。'):'')};
  }
  const halfEdges = Math.round(target * 10 / (C.cardLongMm / 2));
  const whole = Math.floor(halfEdges / 2);
  const cm = Number((halfEdges * C.cardLongMm / 20).toFixed(1));
  const extra = halfEdges % 2 ? t(' plus half a long edge','，再加半条长边') : '';
  return {cm,hint:t(`On a non-stretch cord, mark ${whole} long card edges${extra} for approximately ${cm} cm.`,`在无弹性的绳子上沿银行卡长边标记 ${whole} 次${extra}，全长约 ${cm} 厘米。`)};
}
function resetReferenceCheck(){
  checks.renderChoice = '';
  checks.referenceClear = false;
  checks.referenceDistanceCm = 100;
  checks.distance = false;
}
function acuityReferenceView(){
  const distance = suggestedDistanceCm();
  const size = C.normalEHeightCssPx(setup.px, distance);
  const adjusting = checks.renderChoice==='enlarge';
  return `<section class="acuity-reference" aria-labelledby="referenceTitle">
    <h3 id="referenceTitle">${t('Normal vision · logMAR 0 (20/20)','正常视力 · logMAR 0（视力 1.0）')}</h3>
    <p class="small">${t('At 1 m each E is 1.45 mm tall. After matching the card or ruler, look closely at the screen. Check all four openings and the two white gaps in each E.','在 1 米处，每个 E 应高 1.45 毫米。对齐银行卡或直尺后，请凑近屏幕观察四个方向的开口，检查每个 E 的两条白色间隙是否完整。')}</p>
    <div class="reference-row" role="img" aria-label="${t('E openings facing right, down, left and up','E 的开口依次朝右、下、左、上')}">${['right','down','left','up'].map(dir=>optE(size,dir)).join('')}</div>
    <p class="reference-measure"><span>${t('Test distance','测试距离')}</span> <strong id="referenceDistance" aria-live="polite">${distance} cm</strong></p>
    ${checks.scale?`${adjusting?'':`<p>${t('Looking up close, are all four Es drawn completely at the 1 m size?','凑近看，1 米对应的四个小 E 都能完整显示吗？')}</p>`}
      <div class="cal-methods">${btn('renderChoice',t('Yes, use 1 m','可以，使用 1 米'),'btn','clear',`aria-pressed="${checks.renderChoice==='clear'}"`)}${btn('renderChoice',t('No, enlarge the Es','不能，放大 E'),'btn','enlarge',`aria-pressed="${adjusting}"`)}</div>`:''}
    ${adjusting?`<label class="reference-adjust" for="referenceScale"><span>${t('Enlarge until all strokes and gaps are distinct','放大到所有笔画和间隙都能完整显示')} · <strong id="referenceFactor">${(distance/100).toFixed(2)}×</strong></span>
      <input id="referenceScale" type="range" min="100" max="500" step="1" value="${distance}" data-f="referenceDistance" aria-valuetext="${(distance/100).toFixed(2)}× · ${distance} cm"></label>
      <p class="small muted">${t('Doubling the E size doubles the test distance. Move to the indicated distance for the test.','E 放大到两倍，测试距离也增加到两倍。正式测试时请退到标示的距离。')}</p>
      <label class="check"><input type="checkbox" data-check="referenceClear" ${checks.referenceClear?'checked':''} ${distance===100?'disabled':''}><span>${t('All four enlarged Es now have distinct strokes and gaps.','放大后，四个 E 的笔画和间隙都能完整显示。')}</span></label>`:''}
  </section>`;
}
function refreshReferenceView(){
  select('.acuity-reference').outerHTML = acuityReferenceView();
  fitReferenceSlider();
  select('#next').disabled = !displayReady();
}
function fitReferenceSlider(){
  const slider = select('#referenceScale');
  if(!slider)return;
  // Keep all four physical-size glyphs visible with space between them.
  const row = select('.reference-row');
  const available = row.clientWidth - 3 * parseFloat(getComputedStyle(row).columnGap) - 4;
  const maxCm = Math.floor(available / (4 * C.normalEHeightCssPx(setup.px, 1)));
  slider.max = Math.max(100,Math.min(500,maxCm));
  if(suggestedDistanceCm()>Number(slider.max)){
    slider.value = slider.max;
    changeSetup(slider);
  }
}
// Limit the adjustable scale itself. A scaled-down preview would invalidate the measurement.
function syncCardFrame(){
  const pad=select('.card-pad');
  if(!pad)return;
  const vertical=setup.cardOrientation==='portrait',ratio=C.cardLongMm/C.cardShortMm;
  const max=Math.floor(Math.min(562,(pad.clientWidth-12)/(vertical?1:ratio),(innerHeight-28)/(vertical?ratio:1)));
  const slider=select('[data-f="scale"]');
  const size=Math.round(C.cardFromE(setup.px));
  slider.max=Math.max(54,max);
  if(size>Number(slider.max)){slider.value=slider.max;changeSetup(slider);return;}
  select('#frameLimit').hidden=size<max;
  const fits=max>=54;
  select('#cardGauge').hidden=!fits;
  const match=select('[data-check="scale"]');match.disabled=!fits;
  if(!fits&&checks.scale){checks.scale=false;resetReferenceCheck();match.checked=false;refreshReferenceView();}
}
function scaleView(chk){
  const card=setup.scaleMethod==='card',size=card?Math.round(C.cardFromE(setup.px)):Math.round(setup.px);
  const choices=[['card',t('Bank card · quick setup','银行卡 · 快速校准')],['ruler',t('Ruler','直尺')]];
  const vertical=setup.cardOrientation==='portrait';
  const orient=vertical?t('Hold your card vertically','请竖放银行卡'):t('Hold your card horizontally','请横放银行卡');
  const axis=vertical?t('Long edge up and down','长边朝上下'):t('Long edge left to right','长边朝左右');
  const prompt=card?t('Place a standard bank card against the screen. Adjust the frame until all four outer edges and rounded corners match your card.','将标准银行卡贴近屏幕。调节卡框大小，让四条外边与四个圆角都和实体卡重合。'):t('Hold a ruler against the screen. Align zero with the top of the E and adjust until the bottom reaches 24 mm.','将直尺贴近屏幕，零刻线对齐 E 的顶边，调节至底边恰好位于 24 毫米。');
  const orientation=card?`<div class="card-orientation"><div><strong>${orient}</strong><small>${axis} · 85.60 × 53.98 mm</small></div>${btn('rotateCard',t('Rotate frame 90°','旋转卡框 90°'),'btn')}</div>`:'';
  const label=card?t('Card frame size','银行卡框大小'):t('E height','E 高度');
  return `<h2>${t('Calibrate the E to 24 mm','将 E 校准至 24 毫米')}</h2><div class="cal-methods" role="group" aria-label="${t('Calibration method','校准方式')}">${choices.map(([v,n])=>btn('scaleMethod',n,'btn',v,'aria-pressed="'+(v===setup.scaleMethod)+'"')).join('')}</div>${orientation}<p class="sub">${prompt}</p>
  <div class="slider">${btn('nudge','−','btn','-1','aria-label="'+t('Smaller','缩小')+'"')}<input type="range" min="${card?54:24}" max="${card?562:250}" step="1" data-f="scale" value="${size}" aria-label="${label}">${btn('nudge','+','btn','1','aria-label="'+t('Larger','放大')+'"')}</div>
  <div class="calpad ${card?'card-pad':''}" id="calpad">${scalePreview()}</div>${card?`<p hidden id="frameLimit" class="small notice">${t('If the frame is still too small, rotate it or switch to the ruler.','如果卡框仍比实体卡小，请旋转卡框或改用直尺。')}</p>`:''}<p class="small muted">${t('The whole E will be 24 mm tall, with 4.8 mm strokes and gaps. Keep screen scaling and browser zoom unchanged.','校准后整个 E 高 24 毫米，每一笔及间隙均为 4.8 毫米。请保持系统和浏览器缩放不变。')}</p>${chk('scale',card?t('All four edges match my card.','四条外边均已与实体卡对齐。'):t('I measured 24 mm with a ruler.','我已用直尺确认 E 高 24 毫米。'))}${acuityReferenceView()}`;
}
function setupView(){
  const sel=(key,label,opts)=>`<label>${label}<select data-f="${key}">${opts.map(([v,n])=>opt(v,n,setup[key])).join('')}</select></label>`;
  const chk=(key,label)=>`<label class="check"><input type="checkbox" data-check="${key}" ${checks[key]?'checked':''}><span>${label}</span></label>`;
  const steps=[t('Conditions','测试条件'),test==='contrast'?t('Luminance','屏幕亮度'):t('Display','显示校准'),t('Distance','观看距离')];
  const distance=suggestedDistanceCm();
  let content='';
  if(stage===1){
    content=`<h2>${t('Record the viewing conditions','记录观看条件')}</h2><p class="sub">${t('Use both eyes. For headset runs, look at the physical screen through video passthrough. Keep the same vision correction for all runs.','请用双眼观看。测试头显时，请通过视频透视观察同一块实体屏幕。各轮保持相同的视力矫正方式。')}</p><div class="fields">
    ${sel('device',t('Viewing device','观看设备'),devs.map(d=>[d,devName(d)]))}
    ${sel('ambient',t('Room lighting','环境光照'),['unknown','normal','low'].map(d=>[d,lightName(d)]))}
    ${setup.device==='other'?textfield('other',t('Headset name','头显名称'),'text','required maxlength="50"'):''}
    ${textfield('observer',t('Observer code (optional)','观察者代号（选填）'),'text','maxlength="40"')}
    ${textfield('display',t('Physical display (optional)','实体屏幕型号（选填）'),'text','maxlength="60"')}
    ${textfield('bright',t('Brightness setting (%)','屏幕亮度设置（%）'),'number','min="0" max="100" step="1" placeholder="0–100"')}
    ${textfield('lux',t('Measured illuminance (lux, optional)','实测照度（勒克斯，选填）'),'number','min="0" max="200000" step="any"')}
    <label class="full">${t('Setup notes (optional)','条件备注（选填）')}<input data-f="notes" value="${chars(setup.notes)}" maxlength="240" placeholder="${t('Screen mode, room, vision correction…','屏幕模式、房间、视力矫正方式等')}"></label></div>
    <div class="note small">${t('The study used about 572 lux in normal light and 117 lux in low light, measured at eye level. Select “Unmeasured / other” if unsure.','研究在眼睛高度测得常规光照约 572 勒克斯，低光照约 117 勒克斯。不确定时请选择“未测量／其他”。')}</div>`;
  }else if(stage===2 && test==='contrast'){
    content=photometryView();
  }else if(stage===2 && test==='acuity'){
    content=scaleView(chk);
  }else if(stage===2){
    content=`<h2>${t('Check the color display','检查色彩显示')}</h2><p class="sub">${t('Use a color-calibrated monitor for comparison with the study. Switch off night mode, adaptive color, HDR enhancements and color filters. Phone results depend on the panel and color mode.','与研究对照时请使用经过色彩校准的显示器。关闭夜间模式、自适应色温、HDR 增强及滤色功能。手机结果会受到面板和色彩模式的影响。')}</p>${chk('scale',t('I checked the display settings.','我已检查显示设置。'))}`;
  }else{
    const cord=setup.distanceMethod==='card-cord';
    const distanceChoice=sel('distanceMethod',t('How will you measure?','选择测距方式'),[['tape',t('Tape measure','卷尺')],['card-cord',t('Bank card and cord (approximate)','银行卡和绳子（估测）')]]);
    const cordHint=cordMeasurement().hint;
    content=`<h2>${t('Set the eye-to-screen distance','测量眼睛到屏幕的距离')}</h2><div class="bigmeasure">${distance} cm</div><div class="fields">${distanceChoice}</div><p class="sub">${cord?cordHint:t('Use a tape measure to set the distance from your eyes to the physical screen.','用卷尺测量眼睛到实体屏幕的距离。')} ${t('Fix the screen at eye level and mark your viewing position. Use a helper or external keyboard to stay at that mark.','固定屏幕，标记眼睛的位置。可请同伴或用外接键盘录入，避免作答时前移。')}</p>
    <div class="fields">${textfield('distance',cord?t('Estimated viewing distance (cm)','估算观看距离（厘米）'):t('Actual measured distance (cm)','实际测量距离（厘米）'),'number',cord?'readonly':'required min="10" max="500" step="0.1"')}</div><p class="small muted">${test==='color'?t('The study used a calibrated monitor at 50 cm.','研究使用经校准的显示器，距离为 50 厘米。'):t('The study fixed its phone at 100% brightness and 100 cm. Disable automatic brightness and keep room light stable.','研究使用固定的手机屏幕，亮度为 100%，距离为 100 厘米。请关闭自动亮度，保持环境光稳定。')}</p>${chk('distance',t('I set my eye-to-screen distance and fixed the screen and lighting.','我已按所选方式设置观看距离，并固定了屏幕和照明条件。'))}`;
  }
  return `<div class="pagehead">${bar('Protocol setup','测试准备')}<h1>${title(test)}</h1></div><ol class="steps">${steps.map((s,i)=>`<li class="${i+1===stage?'current':''}" ${i+1===stage?'aria-current="step"':''}>0${i+1}　${s}</li>`).join('')}</ol><div class="grid"><form id="setupForm" class="panel">${warn?`<p class="notice">${chars(warn)}</p>`:''}${content}<div class="actions">${btn('back',t('Back','上一步'))}<button id="next" class="btn primary" type="submit" ${(stage===2&&!displayReady()||stage===3&&!checks.distance)?'disabled':''}>${stage===3?t('Start test','开始测试'):t('Continue','继续')}</button></div></form><aside class="panel aside">${bar('Comparison guide','对照说明')}<h3>${t('Change one thing at a time','每次只改变一个条件')}</h3><p class="small">${t('For your own comparison, switch between naked eye and VST devices on the same physical setup. Holding light, brightness and distance fixed reduces their influence on the difference.','自己做对照时，在同一套实体设备上切换裸眼和不同的透视头显。固定光照、亮度和距离，可以减少这些条件对差值的影响。')}</p><hr class="line"><p class="small">${t('To compare people or labs, match the screen, physical stimulus size, luminance, room light and viewing distance. Headset exposure, display processing and fatigue can still affect results.','跨人或跨实验室比较时，请匹配屏幕、视标物理尺寸、屏幕亮度、环境光和距离。头显曝光、显示处理及疲劳仍会影响结果。')}</p></aside></div>`;
}
function changeSetup(el){
  const k=el.dataset.f;
  if(k==='meterReading'){recordMeterReading(el);return;}
  if(test==='contrast'&&['display','bright','ambient','lux'].includes(k)&&el.value!==setup[k]){photometry.readings={};photometry.stamp=null;checks.distance=false;}
  if(k==='scale'){
    setup.px=setup.scaleMethod==='card'?C.eFromCard(Number(el.value)):Number(el.value);
    select('#calpad').innerHTML=scalePreview();
    checks.scale=false;resetReferenceCheck();select('[data-check="scale"]').checked=false;refreshReferenceView();syncCardFrame();return;
  }
  if(k==='referenceDistance'){
    const distance = el.valueAsNumber;
    checks.referenceDistanceCm = distance;
    checks.referenceClear = false;
    checks.distance = false;
    const height = C.normalEHeightCssPx(setup.px, distance);
    for(const glyph of main.querySelectorAll('.reference-row svg')){
      glyph.setAttribute('width',height);
      glyph.setAttribute('height',height);
    }
    select('#referenceDistance').textContent = distance+' cm';
    const factor = (distance/100).toFixed(2)+'×';
    select('#referenceFactor').textContent = factor;
    el.setAttribute('aria-valuetext',factor+' · '+distance+' cm');
    const confirm = select('[data-check="referenceClear"]');
    confirm.checked = false;
    confirm.disabled = distance===100;
    select('#next').disabled = true;
    return;
  }
  setup[k]=el.value;
  if(k==='device'){render();return;}
  if(k==='distanceMethod'){setup.distance=el.value==='card-cord'?cordMeasurement().cm:suggestedDistanceCm();checks.distance=false;render();return;}
  if(k==='distance'){
    checks.distance=false;select('[data-check="distance"]').checked=false;select('#next').disabled=true;
  }
}
function handleSetup(a,v){
  if(meterAction(a,v))return;
  if(a==='renderChoice' && checks.scale){
    if(v!==checks.renderChoice){
      resetReferenceCheck();
      checks.renderChoice = v;
      refreshReferenceView();
      select('[data-a="renderChoice"][aria-pressed="true"]').focus({preventScroll:true});
    }
    return;
  }
  if(a==='rotateCard'){setup.cardOrientation=setup.cardOrientation==='portrait'?'landscape':'portrait';checks.scale=false;resetReferenceCheck();render();return;}
  if(a==='scaleMethod'&&['card','ruler'].includes(v)&&v!==setup.scaleMethod){
    setup.scaleMethod=v;setup.px=v==='card'?C.eFromCard(Math.round(C.cardFromE(setup.px))):Math.round(setup.px);
    checks.scale=false;resetReferenceCheck();warn='';render();return;
  }
  if(a==='nudge'){const el=select('[data-f="scale"]');el.value=Number(el.value)+Number(v);changeSetup(el);return;}
  if(a==='back'){if(stage===1){goto('home');return;}stage--;warn='';goto('setup');return;}
  if(a!=='next'||!select('#setupForm').reportValidity())return;
  if(stage===2&&!checkScale())return;
  if(stage===2&&!displayReady()||stage===3&&!checks.distance)return;
  if(stage===2&&test==='acuity'&&Math.abs(stamp().zoom-1)>.01){
    checks.scale=false;resetReferenceCheck();warn=t('Reset pinch zoom to 100%, then repeat the display calibration.','请先将双指缩放恢复至 100%，再重新校准显示尺寸。');render();return;
  }
  if(stage===2&&test==='acuity'&&!checks.distance){
    setup.distance = setup.distanceMethod==='card-cord' ? cordMeasurement().cm : suggestedDistanceCm();
  }
  if(stage===2)scaleStamp=stamp();
  warn='';
  if(stage<3){stage++;goto('setup');return;}
  if(!checkScale())return;
  setup.distance=Number(setup.distance);write('setup.v1',setup);beginRun();
}

