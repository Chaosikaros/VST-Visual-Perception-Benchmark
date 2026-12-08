'use strict';

function openReport(r){
  const ref=defaultReference(r);result=r;refMetric=r.metric;refLight=ref.light;rankDevice=ref.device;goto('report');
}
function boundPrefix(r){
  if(!r.bound)return '';return (r.bound==='best')===(r.metric==='logCS')?'≥ ':'≤ ';
}
function scoreText(r){return boundPrefix(r)+fmt(r.value,r.metric);}
function scoreLabel(r){if(r.metric!=='logCS')return r.metric;return meterUsed(r)?t('Meter-calibrated logCS','亮度计校准 logCS'):t('Estimated logCS','估算 logCS');}
function dateText(v){return new Date(v).toLocaleString(lang==='en'?'en-GB':'zh-CN',{dateStyle:'medium',timeStyle:'short'});}
function resultMeaning(r){
  if(r.metric==='logMAR'&&r.search){
    const stroke=Number(r.finalLevel.toFixed(4));
    return t(`The estimated E stroke is ${stroke} device pixels, or ${r.mar.toFixed(3)} arcmin at ${r.setup.distance} cm. Small strokes use antialiasing. Lower logMAR means finer detail.`,`估算的 E 笔画宽度为 ${stroke} 个设备像素，在 ${r.setup.distance} 厘米处对应 ${r.mar.toFixed(3)} 角分。小 E 使用抗锯齿绘制。logMAR 越低，表示能辨认的细节越精细。`);
  }
  const gray=Number(r.gray?.toFixed(4));
  if(r.metric==='logMAR')return t(`A complete E stroke subtended ${r.mar.toFixed(2)} arcmin at ${r.setup.distance} cm at the reported level. Smaller logMAR values mean finer detail was resolved.`,`在 ${r.setup.distance} 厘米处，报告级别的 E 单笔视角为 ${r.mar.toFixed(2)} 角分。logMAR 越小，表示可分辨的细节越精细。`);
  if(r.metric==='logCS'&&meterUsed(r)){
    const f=x=>Number(x.toPrecision(6)),exact=r.targetLuminanceSource==='measured';
    return t(`At threshold, white measured ${f(r.backgroundCdM2)} cd/m². The luminance curve gives gray ${gray} a value of ${f(r.targetCdM2)} cd/m² (${exact?'meter reading':'interpolated from meter readings'}). This gives a Weber contrast magnitude of ${f(100*r.weberMagnitude)}%. Higher logCS means fainter letters could be read.`,`阈值处的白底实测亮度为 ${f(r.backgroundCdM2)} cd/m²，亮度曲线上灰阶 ${gray} 对应 ${f(r.targetCdM2)} cd/m²（${exact?'直接测量':'由相邻实测点插值'}），对应的韦伯对比度绝对值为 ${f(100*r.weberMagnitude)}%。logCS 越高，表示能读出的字母对比度越低。`);
  }
  if(r.metric==='logCS')return t(`The reported letter level was gray ${gray} on white (255). Its estimated Weber contrast magnitude is ${(r.nominalWeber*100).toFixed(2)}% under an ideal sRGB response. Higher logCS means fainter letters could be read.`,`报告级别的字母灰阶为 ${gray}，白色背景为 255。按理想 sRGB 响应估算，韦伯对比度绝对值为 ${(r.nominalWeber*100).toFixed(2)}%。logCS 越高，表示能读出对比度越低的字母。`);
  return t('TES sums the ordering errors between neighboring caps across all four trays. Zero is a completely ordered sequence. Lower scores indicate closer hue ordering.','TES 是四组色块相邻位置的排列错误总分。完全正确的色序得 0 分，分数越低，说明排列越接近目标色序。');
}
function limitText(r){
  if(!r.bound)return '';
  if(r.search&&r.bound==='best')return t('You passed every tested level. The score marks the hardest virtual stimulus you passed. A rank requires a bracketed threshold.','你通过了所有测试级别。此分数标记已通过的最难虚拟刺激。确定阈值两侧的级别后才能排名。');
  return r.bound==='best'?t('You passed the finest level this setup can display. The value is a display limit. Your threshold may be better, so an exact rank is unavailable.','你通过了当前设置能显示的最精细一级。数值代表显示极限，真实阈值可能更好，因此不提供确切排名。'):t('The easiest level was not passed. The value marks the limit of the tested range. An exact threshold and rank are unavailable.','未通过最容易的一级。该数值仅标记测试范围的边界，无法确定确切阈值与排名。');
}
function studyWarning(metric,r=null){
  if(metric==='logCS'&&meterUsed(r))return t('This score uses your screen luminance readings. When comparing with the study, also match viewing distance, letter size, display settings and room lighting.','本次分数使用实体屏幕亮度计读数。与研究比较时，还应匹配观看距离、字母大小、显示设置和环境光。');
  if(metric==='logCS'&&!r)return t('The study used a luminance meter. Browser runs without meter readings use an ideal sRGB estimate.','研究使用亮度计校准屏幕。网页测试若跳过亮度测量，分数将按理想 sRGB 估算。');
  return metric==='logCS'?t('Browser logCS assumes ideal sRGB luminance. The study measured screen luminance with a meter. The overlay and rank are approximate and depend on the display.','浏览器按理想 sRGB 亮度估算 logCS，研究使用亮度计校准了屏幕。叠加位置和排名仅供近似参考，会随屏幕变化。'):t('Use these distributions as a research reference. Differences in the observer, screen, room light, distance and protocol can change the comparison.','这些分布用于研究对照。观察者、屏幕、环境光、距离及测试流程的差异都可能影响比较。');
}
function filters(forReport){
  return `<div class="inline small"><label class="field">${t('Reference lighting','参考光照')}<select id="refLight">${['normal','low'].map(v=>opt(v,lightName(v),refLight)).join('')}</select></label>${forReport?`<label class="field">${t('Rank against','排名参照设备')}<select id="rankDevice">${devs.slice(0,4).map(v=>opt(v,devName(v),rankDevice)).join('')}</select></label>`:`<label class="field">${t('Reference metric','参考指标')}<select id="refMetric">${keys.map(k=>opt(C.M[k],title(k)+' · '+C.M[k],refMetric)).join('')}</select></label>`}</div>`;
}
const group=(light=refLight,metric=refMetric)=>VSTReference.groups[light][metric];
function chartBlock(r,light=refLight){
  const g=group(light,r?.metric??refMetric);
  return `<div class="chartwrap"><div class="reporthead"><div>${bar('Study distribution','研究分布')}<h3>${t('Reference boxplots','参考箱线图')}</h3></div><span class="pill">${lightName(light)} · n = ${g[0].n} / ${t('device','设备')}</span></div>
  <canvas class="chart" aria-label="${t('Boxplots for four viewing devices. Numerical values follow.','四种观看设备的箱线图，数值见下表。')}" role="img"></canvas>
  <div class="legend"><span class="sample">▰ ${t('Middle 50% and median','中间 50% 与中位数')}</span><span>○ ${t('Outlier','离群值')}</span>${r?`<span class="userkey">◆ ${r.bound?t('Your range limit','本次测量边界'):t('Your result','本次结果')}</span>`:''}</div><p class="small muted" style="margin-top:8px">${t('Whiskers reach the furthest observations within 1.5 × IQR. Each box uses 12 participants from the selected lighting group.','箱须延伸至 1.5 倍四分位距范围内最远的观测值。每个箱体来自所选光照组的 12 名参与者。')}</p>
  <details data-html2canvas-ignore><summary>${t('View numerical values','查看各组数值')}</summary><div class="tablewrap"><table><thead><tr>${[t('Device','设备'),'n',t('Lower whisker','下须'),'Q1',t('Median','中位数'),'Q3',t('Upper whisker','上须'),t('Outliers','离群值')].map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${g.map(a=>`<tr><td>${devName(a.device)}</td><td>${a.n}</td>${[a.low,a.q1,a.median,a.q3,a.high].map(v=>'<td>'+Number(v.toFixed(3))+'</td>').join('')}<td>${a.outliers.map(v=>Number(v.toFixed(3))).join(', ')||'—'}</td></tr>`).join('')}</tbody></table></div></details></div>`;
}
function referenceView(){
  return `<div class="pagehead">${bar('Study dataset · ISMAR 2026','研究数据 · ISMAR 2026')}<h1>${t('Reference data','参考数据')}</h1><p class="sub">${t('24 participants viewed the tests with three headsets and their own eyes. Twelve participants tested in normal light and a separate twelve tested in low light.','24 名参与者分别通过三种头显和裸眼完成测试。常规光照与低光照各有 12 名不同的参与者。')}</p></div><div class="panel">${filters(false)}<hr class="line">${chartBlock(null)}<hr class="line"><p>${studyWarning(refMetric)}</p><p class="small muted" style="margin-top:12px"><a href="https://github.com/Chaosikaros/VST-Visual-Perception-Benchmark/blob/main/Dataset/summary.csv" target="_blank" rel="noreferrer">${t('Study source CSV','研究原始 CSV')}</a> · <a href="https://arxiv.org/html/2601.02805v2" target="_blank" rel="noreferrer">${t('Study methods','研究方法')}</a></p></div>`;
}
function setupSummary(s){
  return [viewing(s),lightName(s.ambient),(s.distanceMethod==='card-cord'?'≈ ':'')+s.distance+' cm',s.bright!==''&&s.bright!=null?t('brightness ','亮度 ')+s.bright+'%':null,s.lux!==''&&s.lux!=null?s.lux+' lux':null,s.display,s.observer?t('Observer ','观察者 ')+s.observer:null].filter(Boolean).join(' · ');
}
function leaderboard(r,cohort){
  if(r.bound)return '';
  const list=cohort.values.map((value,i)=>({value,label:t('Study observation','研究记录')+' '+String(i+1).padStart(2,'0')}));
  list.push({value:r.value,label:t('Your run','本次测试'),mine:true});
  list.sort((a,b)=>r.metric==='logCS'?b.value-a.value:a.value-b.value);
  let place=0;
  const rows=list.map((x,i)=>{
    if(!i||x.value!==list[i-1].value)place=i+1;
    return '<tr'+(x.mine?' class="mine"':'')+'><td>#'+place+'</td><td>'+x.label+'</td><td>'+fmt(x.value,r.metric)+'</td></tr>';
  });
  return '<details class="board" data-html2canvas-ignore><summary>'+t('See the reference leaderboard','查看参考组排行榜')+'</summary><p class="small muted">'+t('Rank uses unrounded values. Observation numbers label the displayed study scores and do not identify participants.','排名使用未舍入数值。研究记录编号仅用于区分显示的分数，不代表参与者身份。')+'</p><table><thead><tr><th>'+t('Rank','名次')+'</th><th>'+t('Entry','记录')+'</th><th>'+r.metric+'</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></details>';
}
function personal(r){
  const previous=historyRuns.filter(x=>x.id!==r.id&&x.protocol===r.protocol&&x.test===r.test&&x.setup.observer===r.setup.observer&&['ambient','distance','distanceMethod','bright','lux','display','notes'].every(k=>String(x.setup[k])===String(r.setup[k]))&&(r.test==='color'||(r.test==='contrast'&&['vst-web-4','vst-web-5'].includes(r.protocol)?x.calibration.method===r.calibration.method&&JSON.stringify(x.calibration.points)===JSON.stringify(r.calibration.points)&&x.calibration.letterHeightCssPx===r.calibration.letterHeightCssPx:x.setup.px===r.setup.px))&&x.screen.dpr===r.screen.dpr && x.screen.screenWidth===r.screen.screenWidth&&x.screen.screenHeight===r.screen.screenHeight);
  if(!previous.length)return '';
  return `<section class="panel"><h3>${t('Other runs with the same recorded setup','相同记录条件下的其他测试')}</h3><p class="sub small">${t('Check that the observer, physical screen and lighting actually stayed the same. Blank fields cannot verify a match.','请确认实际观察者、屏幕和照明保持一致。留空的记录项无法验证条件相同。')}</p><div class="tablewrap"><table><thead><tr><th>${t('Device','设备')}</th><th>${scoreLabel(r)}</th><th>${t('Date','时间')}</th></tr></thead><tbody>${previous.map(p=>`<tr><td>${chars(viewing(p.setup))}</td><td>${scoreText(p)}</td><td>${dateText(p.endedAt)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function reportCard(r,light,device){
  const selected=group(light,r.metric).find(x=>x.device===device),rank=C.rank(selected.values,r.value,r.metric);
  const approximate=r.metric==='logCS'&&!meterUsed(r),cohort=devName(device)+' · '+lightName(light);
  const interpretation=r.bound?limitText(r):t(`Placed ${rank.place} of ${rank.total} when inserted among the ${selected.n} study scores for ${cohort}. ${rank.ties?rank.ties+' reference score(s) tied. ':''}Equal scores share a place.`, `本次成绩与「${cohort}」的 ${selected.n} 条研究记录合并后，位列第 ${rank.place} 名（共 ${rank.total} 个成绩）。${rank.ties?'其中有 '+rank.ties+' 条参考记录同分。':''}同分并列。`);
  const notes=chars(r.setup.notes);
  const sameLight=r.setup.ambient===light,sameDevice=r.setup.device===device;
  const caveat=sameLight&&sameDevice?'':t('The selected reference group differs from your recorded conditions or your lighting was unmeasured. Treat this rank as exploratory.','所选参照组与实际记录条件不同，或本次光照未测量。此排名仅供探索性参考。');
  return `<article class="paper"><div class="reporthead"><div>${bar('VST Lab / result record','VST Lab / 测试记录')}<h2>${title(r.test)}</h2></div><span class="small muted">${dateText(r.endedAt)}</span></div><p class="sub small">${chars(setupSummary(r.setup))}</p>${notes?`<p class="small muted">${notes}</p>`:''}<div class="metrics"><div><strong>${scoreText(r)}</strong><small>${scoreLabel(r)}</small></div><div><strong>${r.bound?'—':'#'+rank.place+' / '+rank.total}</strong><small>${approximate?t('Approximate reference rank','估算参考排名'):t('Reference rank','参考组排名')} · ${cohort}</small></div></div>
  <p>${resultMeaning(r)}</p>${r.search&&r.metric==='logCS'?`<p class="small">${t('The score uses the requested virtual gray. Nearby requests can produce the same luminance on your screen.','分数按请求的虚拟灰阶计算。屏幕可能把相邻的请求显示为相同亮度。')}</p>`: ''}<p class="small" style="margin-top:8px">${interpretation}</p>${caveat?`<p class="small notice" style="margin-top:10px">${caveat}</p>`:''}${leaderboard(r,selected)}<hr class="line">${chartBlock(r,light)}<hr class="line"><p class="small">${studyWarning(r.metric,r)}</p><p class="small muted" style="margin-top:7px">${t('Research use only. Reference data from Wang et al., ISMAR 2026 · Dataset/summary.csv.','仅供研究使用。参考来源为 Wang 等人的 ISMAR 2026 研究及 Dataset/summary.csv。')}</p></article>`;
}
function reportView(){
  const r=result;
  return `<div class="pagehead">${bar('Completed run','已完成测试')}<h1>${t('Your result','本次结果')}</h1></div><div class="stack"><div class="panel">${filters(true)}<p class="small muted" style="margin-top:8px">${t('Choose the study group for the chart and rank. The recorded run stays unchanged.','选择用于箱线图与排名的研究参照组，原始测试记录保持不变。')}</p></div>
  <div id="report">${reportCard(r,refLight,rankDevice)}</div>
  <div>${storageFailed?`<p class="notice">${t('Browser storage is unavailable or full. Download this run before leaving.','浏览器存储不可用或空间不足，请在离开前下载本次记录。')}</p>`:''}<div class="toolbar">${btn('png',t('Download screenshot','下载结果截图'),'btn primary')}${btn('json',t('Raw JSON','原始 JSON'))}${btn('csv',t('Raw CSV','原始 CSV'))}${btn('setup',t('Test another device','测试另一台设备'),'btn',r.test)}</div><p id="downloadStatus" class="small" aria-live="polite"></p></div>${personal(r)}</div>`;
}
function drawChart(){const canvas=select('.chart');if(canvas)R.draw(canvas,group(),screenPage==='report'?result:null,t,devName,refMetric);}
function defaultReference(r){
  return {light:r.setup.ambient==='low'?'low':'normal',device:devs.slice(0,4).includes(r.setup.device)?r.setup.device:'eyes'};
}
function comparisonFor(r,{light,device}){
  const cohort=group(light,r.metric).find(x=>x.device===device);
  return {reference:'Dataset/summary.csv',light,device,metric:r.metric,referenceCount:cohort.n,rank:r.bound?null:C.rank(cohort.values,r.value,r.metric),approximate:r.metric==='logCS'&&!meterUsed(r)};
}
function csvRows(r,comparison){
  const meta={protocol:r.protocol,run:r.id,test:r.test,metric:r.metric,finalScore:r.value,rangeLimit:r.bound,startedAt:r.startedAt,endedAt:r.endedAt,durationMs:r.durationMs,...r.setup,...r.calibration,...r.screen,referenceLight:comparison.light,referenceDevice:comparison.device,referenceRank:comparison.rank?.place,rankDenominator:comparison.rank?.total,referenceRankApproximate:comparison.approximate};
  if(r.search)Object.assign(meta,{finalLevel:r.finalLevel,levelUnit:r.search.levelUnit,searchTolerance:r.search.tolerance,finalFailedLevel:r.search.failedLevel,finalPassedLevel:r.search.passedLevel});
  if(r.metric==='logCS')Object.assign(meta,{thresholdGray:r.gray,thresholdWeberMagnitude:r.weberMagnitude??r.nominalWeber,thresholdBackgroundCdM2:r.backgroundCdM2,thresholdTargetCdM2:r.targetCdM2,thresholdLuminanceSource:r.targetLuminanceSource});
  const raw=[...r.raw];
  if(r.test==='color')for(let i=0;i<4;i++)raw.push({event:'trayOrder',tray:i+1,initialOrder:r.initialOrder[i],finalOrder:r.finalOrder[i]});
  return raw.map(row=>({...meta,...row}));
}
const runFilename=r=>'vst-'+r.test+'-'+r.id.replace(/[:.]/g,'-');
async function handleReport(a,v){
  if(screenPage==='history'){await handleHistory(a,v);return;}
  const r=result;if(!r||!['png','csv','json'].includes(a))return;
  const file=runFilename(r),status=select('#downloadStatus');
  const comparison=comparisonFor(r,{light:refLight,device:rankDevice});
  try{
    if(a==='png'){status.textContent=t('Preparing screenshot…','正在生成截图…');R.download(await R.screenshot(select('#report .paper')),file+'.png');}
    if(a==='json')R.download(new Blob([JSON.stringify({...r,comparison},null,2)],{type:'application/json'}),file+'.json');
    if(a==='csv')R.download(new Blob([C.csv(csvRows(r,comparison))],{type:'text/csv;charset=utf-8'}),file+'.csv');
    status.textContent=t('Download prepared.','已生成下载文件。');
  }catch(error){console.error(error);status.textContent=t('Download failed. Try again or save the raw JSON.','下载失败，请重试或保存原始 JSON。');}
}
