'use strict';

const C=VSTCore,R=VSTReport,main=document.getElementById('main'),keys=['acuity','contrast','color'];
const devs=['eyes','Quest 3','Quest Pro','Vision Pro','other'];
const select=(q)=>document.querySelector(q);
const chars=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('vstlab.'+key))??fallback;}catch{return fallback;}};
const write=(key,val)=>{try{localStorage.setItem('vstlab.'+key,JSON.stringify(val));return true;}catch{return false;}};
let lang=read('lang','en')==='zh'?'zh':'en',historyRuns=read('history.v1',[]);
if(!Array.isArray(historyRuns))historyRuns=[];
let screenPage='home',test='acuity',stage=1,lastPage='',wip=null,result=null,refMetric='logMAR',refLight='normal',rankDevice='eyes',warn='',storageFailed=false;
const defaults={device:'eyes',other:'',observer:'',display:'',ambient:'unknown',bright:'',lux:'',notes:'',px:91,cardOrientation:innerWidth<650?'portrait':'landscape',scaleMethod:'card',distanceMethod:'tape',distance:100};
let setup={...defaults},checks={},scaleStamp=null;
const t=(en,zh)=>lang==='zh'?zh:en;
const desc=k=>({acuity:t('Identify the open side of a shrinking E.','辨认逐渐缩小的 E 的开口方向。'),contrast:t('Read letter pairs as they fade into white.','辨认与白色背景越来越接近的字母组合。'),color:t('Arrange color caps into a smooth hue sequence.','排列色块，让相邻颜色的色相平滑过渡。')})[k];
const title=k=>({acuity:t('Visual acuity','视力'),contrast:t('Contrast sensitivity','对比敏感度'),color:t('Color discrimination','色觉辨别')})[k];
const devName=d=>d==='eyes'?t('Naked eye','裸眼'):d==='other'?t('Other headset','其他头显'):d;
const lightName=l=>l==='normal'?t('Normal light','常规光照'):l==='low'?t('Low light','低光照'):t('Unmeasured / other','未测量／其他');
const viewing=s=>s.device==='other'?(s.other||devName('other')):devName(s.device);
const stamp=()=>({dpr:devicePixelRatio||1,width:innerWidth,zoom:window.visualViewport?.scale||1,screenWidth:screen.width,screenHeight:screen.height});
const stampGood=(s)=>s&&Object.entries(stamp()).every(([k,v])=>Math.abs(v-s[k])<.01);
const fmt=(v,m)=>m==='TES'?String(v):Number(v).toFixed(2);
const btn=(action,label,cls='btn',value='',extra='')=>`<button type="button" class="${cls}" data-a="${action}" data-v="${chars(value)}" ${extra}>${label}</button>`;
const opt=(v,label,current)=>`<option value="${chars(v)}" ${v===current?'selected':''}>${chars(label)}</option>`;
const optE=(px=60,dir='right')=>`<svg aria-hidden="true" class="optotype" width="${px}" height="${px}" viewBox="0 0 5 5" style="transform:rotate(${({right:0,down:90,left:180,up:270})[dir]}deg)"><path d="M0 0h5v1H1v1h4v1H1v1h4v1H0z"/></svg>`;
const bar=(en,zh)=>`<div class="eyebrow">${t(en,zh)}</div>`;
function goto(p,focus=true){if(screenPage==='history'&&p!=='history')resetHistory();screenPage=p;render();if(focus){scrollTo(0,0);main.focus({preventScroll:true});}}
function navigate(p){
  if(screenPage==='run'&&!confirm(t('Leave this test? Responses from this unfinished run will be discarded.','离开测试？本轮未完成的作答将被舍弃。')))return;
  wip=null;warn='';goto(p);
}
function startSetup(k){
  test=k;stage=1;checks={};photometry=newPhotometry();scaleStamp=null;warn='';const prior={...defaults,...read('setup.v1',{}),...setup};
  setup={...prior,distanceMethod:'tape',distance:k==='color'?50:100};
  if(k==='acuity'&&setup.scaleMethod==='card')setup.px=C.eFromCard(Math.round(C.cardFromE(setup.px)));
  goto('setup');
}
function render(){
  document.documentElement.lang=lang==='zh'?'zh-CN':'en';document.title=t('VST Lab · Visual perception benchmark','VST Lab · 视觉感知基准测试');
  const nav=(id,s)=>btn('nav',s,((screenPage==='home'||screenPage==='setup'||screenPage==='run')&&id==='home'||screenPage==='reference'&&id==='reference'||['history','report'].includes(screenPage)&&id==='history')?'active':'',id);
  select('#mast').innerHTML=`<div class="wrap mast">${btn('nav','<img src="assets/mark.svg" alt="">VST Lab','brand','home')}<span class="divider"></span><nav aria-label="${t('Main navigation','主导航')}">${nav('home',t('Workbench','工作台'))}${nav('reference',t('Reference data','参考数据'))}${nav('history',t('My results','我的结果')+' <span class="count">'+historyRuns.length+'</span>')}</nav><div class="language" aria-label="${t('Language','语言')}">${btn('lang','EN',lang==='en'?'active':'','en','lang="en" aria-pressed="'+(lang==='en')+'"')}${btn('lang','中文',lang==='zh'?'active':'','zh','lang="zh-CN" aria-pressed="'+(lang==='zh')+'"')}</div></div>`;
  select('#foot').innerHTML=`<div class="wrap footer"><span>VST Lab <span aria-hidden="true">/</span> ${t('Visual perception benchmark','视觉感知基准测试')}</span><span>${t('Research use','研究用途')} · <a href="https://doi.org/10.1109/ISMAR70079.2026.00088" target="_blank" rel="noreferrer">ISMAR 2026</a></span></div>`;
  main.innerHTML=({home:homeView,setup:setupView,run:runView,history:historyView,reference:referenceView,report:reportView})[screenPage]();
  if(screenPage==='setup'){syncCardFrame();fitReferenceSlider();}
  if(screenPage==='history')syncHistoryControls();
  if(screenPage==='run'&&test==='color')refreshSelection();
  if(screenPage==='report'||screenPage==='reference')drawChart();
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('button[data-a]');if(!el||el.disabled)return;
  const a=el.dataset.a,v=el.dataset.v;
  if(a==='lang'){if(screenPage==='history')resetHistory(false);lang=v;write('lang',lang);render();return;}
  if(a==='nav'){navigate(v);return;}
  if(a==='setup'){startSetup(v);return;}
  if(screenPage==='setup')handleSetup(a,v);
  else if(screenPage==='run')handleRun(a,v);
  else if(screenPage==='history'||screenPage==='report'||screenPage==='reference')await handleReport(a,v);
});
document.addEventListener('input',e=>{
  if(screenPage==='setup' && e.target.dataset.f)changeSetup(e.target);
  if(screenPage==='run'&&e.target.id==='letters-input'&&wip)wip.input=e.target.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,2);
});
document.addEventListener('change',e=>{
  if(screenPage==='history')historyChange(e.target);
  if(screenPage==='setup' && e.target.dataset.check){
    const key = e.target.dataset.check;
    checks[key] = e.target.checked;
    if(test==='acuity' && key==='scale'){
      resetReferenceCheck();
      scaleStamp = checks.scale ? stamp() : null;
      refreshReferenceView();
    }
    select('#next').disabled = stage===2 ? !displayReady() : !checks.distance;
  }
  if(screenPage==='report'||screenPage==='reference'){
    if(e.target.id==='refLight')refLight=e.target.value;
    else if(e.target.id==='refMetric')refMetric=e.target.value;
    else if(e.target.id==='rankDevice')rankDevice=e.target.value;
    else return;
    render();
  }
});
document.addEventListener('submit',e=>{if(e.target.id==='pairform'){e.preventDefault();handleRun('answerPair','');}if(e.target.id==='setupForm'){e.preventDefault();handleSetup('next','');}});
document.addEventListener('keydown',e=>{
  if(screenPage!=='run'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(test==='acuity'&&['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();handleRun('dir',e.key.slice(5).toLowerCase());}
  if(test==='contrast' && /^[a-z]$/i.test(e.key)&&e.target.id!=='letters-input'){
    e.preventDefault();const input=select('#letters-input');input.focus();input.value=(input.value+e.key).slice(0,2).toUpperCase();wip.input=input.value;
  }
});
function checkScale(){
  if(screenPage==='setup'&&test==='contrast'&&stage===2&&meterOverlay)return true;
  if(test==='contrast'&&screenPage==='setup'&&stage===2&&photometry.stamp&&!stampGood(photometry.stamp)){
    photometry.readings={};photometry.stamp=null;warn=t('Screen settings changed. Take new readings on this display.','显示设置已变化，请在当前屏幕重新测量亮度。');render();return false;
  }
  const inspectingE=screenPage==='setup'&&stage===2&&test==='acuity'&&checks.scale;
  if((screenPage==='run'||screenPage==='setup'&&stage===3||inspectingE)&&test!=='color'&&!stampGood(scaleStamp)){
    wip=null;if(test==='contrast'){photometry.readings={};photometry.stamp=null;}
    warn=test==='contrast'?t('Screen or zoom changed. Check your display settings and optional luminance readings before restarting.','屏幕或缩放已变化。请重新检查显示设置，使用亮度计时请重新测量，再开始测试。'):t('Screen size or zoom changed. Repeat the display calibration before starting a new run.','屏幕尺寸或缩放已变化。请重新校准显示尺寸，再开始新一轮测试。');
    if(test==='acuity')resetReferenceCheck();
    stage=2;checks.scale=false;checks.distance=false;goto('setup');return false;
  }return true;
}
window.addEventListener('resize',()=>{if(screenPage==='setup')syncCardFrame();if(checkScale()&&['reference','report'].includes(screenPage))drawChart();});
window.visualViewport?.addEventListener('resize',checkScale);
window.addEventListener('beforeunload',e=>{if(screenPage==='run'){e.preventDefault();e.returnValue='';}});
window.addEventListener('storage',e=>{
  if(storageFailed||(e.key!==null&&e.key!=='vstlab.history.v1'))return;
  historyRuns=read('history.v1',[]);
  const ids=new Set(historyRuns.map(r=>r.id));
  for(const id of pickedRuns)if(!ids.has(id))pickedRuns.delete(id);
  if(screenPage==='history'){render();return;}
  if(screenPage==='report'&&!ids.has(result.id)){result=null;goto('history');return;}
  const count=select('#mast .count');if(count)count.textContent=historyRuns.length;
});
window.addEventListener('DOMContentLoaded',()=>{if(document.documentElement.dataset.assetError)return;setup={...defaults,...read('setup.v1',{})};render();});

