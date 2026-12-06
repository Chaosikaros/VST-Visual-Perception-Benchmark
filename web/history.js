'use strict';

const pickedRuns = new Set();
let historyFormat = 'csv', historyMessage = ['', ''], historyTask = null;

function resetHistory(clearSelection=true){
  if(historyTask)historyTask.cancelled=true;
  historyTask=null;historyMessage=['',''];
  if(clearSelection)pickedRuns.clear();
}
function historyView(){
  const head=`<div class="pagehead">${bar('Local records','本地记录')}<h1>${t('My results','我的结果')}</h1><p class="sub">${t('Open a run to see its report. Select runs to export or delete them from this browser.','打开记录可查看报告。勾选记录后可批量导出，或从本浏览器删除。')}</p></div>`;
  const status=`<p id="history-status" class="small" role="status">${chars(t(...historyMessage))}</p>`;
  if(!historyRuns.length)return head+status+`<div class="panel empty"><h2>${t('No completed runs yet','还没有完成的测试')}</h2><p class="muted">${t('Choose a test and finish the setup to record your first result.','选择一项测试并完成准备，记录你的第一份结果。')}</p>${btn('nav',t('Choose a test','选择测试'),'btn primary','home')}</div>`;
  return head+`<div class="panel history-tools"><div class="history-pick"><label><input id="pick-all" type="checkbox"> ${t('Select all','全选')}</label><span id="pick-count" class="small muted" aria-live="polite"></span></div>
    <div class="history-actions"><label class="field">${t('Export format','导出格式')}<select id="history-format">${[['csv',t('Raw data · CSV','原始数据 · CSV')],['json',t('Raw data · JSON','原始数据 · JSON')],['zip',t('PNG reports · ZIP','PNG 报告 · ZIP')]].map(([v,label])=>opt(v,label,historyFormat)).join('')}</select></label>
    ${btn('exportSelected',t('Export selected','导出所选'),'btn primary')}${btn('deleteSelected',t('Delete selected','删除所选'),'btn danger')}</div>${status}</div>
    <div class="stack history-list">${historyRuns.map(r=>{
      const label=[title(r.test),viewing(r.setup),dateText(r.endedAt)].join(' · ');
      return `<div class="history-row"><label class="row-pick"><input type="checkbox" data-run-id="${chars(r.id)}" aria-label="${chars(t('Select ','选择 ')+label)}" ${pickedRuns.has(r.id)?'checked':''}></label><button type="button" class="record" data-a="open" data-v="${chars(r.id)}"><span><b>${title(r.test)}</b><small>${chars(viewing(r.setup))} · ${chars(lightName(r.setup.ambient))} · ${dateText(r.endedAt)}</small></span><b>${scoreText(r)} <small>${scoreLabel(r)}</small></b></button></div>`;
    }).join('')}</div>`;
}
function syncHistoryControls(){
  const all=select('#pick-all');
  if(!all)return;
  const count=pickedRuns.size,total=historyRuns.length;
  all.checked=count===total;all.indeterminate=count>0&&count<total;
  select('#pick-count').textContent=t(`${count} of ${total} selected`,`已选 ${count} / ${total} 条`);
  for(const el of main.querySelectorAll('#pick-all, [data-run-id], #history-format'))el.disabled=!!historyTask;
  for(const el of main.querySelectorAll('[data-a=exportSelected],[data-a=deleteSelected]'))el.disabled=!count||!!historyTask;
}
function historyChange(el){
  if(el.id==='history-format'){historyFormat=el.value;return;}
  if(el.id==='pick-all'){
    pickedRuns.clear();
    for(const box of main.querySelectorAll('[data-run-id]')){
      box.checked=el.checked;if(box.checked)pickedRuns.add(box.dataset.runId);
    }
  }else if(el.hasAttribute('data-run-id')){
    if(el.checked)pickedRuns.add(el.dataset.runId);else pickedRuns.delete(el.dataset.runId);
  }else return;
  historyNote('','');syncHistoryControls();
}
function historyNote(en,zh){
  historyMessage=[en,zh];
  const status=select('#history-status');if(status)status.textContent=t(en,zh);
}
async function historyZip(runs,task){
  const zip=new JSZip(),host=document.createElement('div');
  host.className='export-stage';host.setAttribute('aria-hidden','true');host.inert=true;
  document.body.append(host);
  try{
    for(const [i,r] of runs.entries()){
      if(task.cancelled)return null;
      historyNote(`Preparing report ${i+1} of ${runs.length}…`,`正在生成第 ${i+1} / ${runs.length} 份报告…`);
      const {light,device}=defaultReference(r);
      host.innerHTML=reportCard(r,light,device);
      R.draw(host.querySelector('canvas'),group(light,r.metric),r,t,devName,r.metric);
      const png=await R.screenshot(host.firstElementChild);
      zip.file(runFilename(r)+'.png',await png.arrayBuffer());
    }
    return task.cancelled?null:await zip.generateAsync({type:'blob',compression:'STORE'});
  }finally{host.remove();}
}
async function handleHistory(action,id){
  if(action==='open'){const r=historyRuns.find(x=>x.id===id);if(r)openReport(r);return;}
  if(historyTask||!pickedRuns.size)return;
  const runs=historyRuns.filter(r=>pickedRuns.has(r.id)),n=runs.length;
  if(!n)return;
  if(action==='deleteSelected'){
    if(!confirm(t(`Permanently delete ${n} selected ${n===1?'run':'runs'} from this browser? This cannot be undone.`,`永久删除本浏览器中选中的 ${n} 条记录？删除后无法撤销。`)))return;
    // Keep runs saved by another tab since this list was opened.
    const latest=storageFailed?historyRuns:read('history.v1',historyRuns);
    const remaining=latest.filter(r=>!pickedRuns.has(r.id));
    if(!write('history.v1',remaining)){historyNote('Could not save the change. Your records are still here.','无法保存更改，记录仍然保留。');return;}
    if(result&&pickedRuns.has(result.id))result=null;
    historyRuns=remaining;storageFailed=false;pickedRuns.clear();
    historyNote(`Deleted ${latest.length-remaining.length} local runs.`,`已删除 ${latest.length-remaining.length} 条本地记录。`);render();return;
  }
  if(action!=='exportSelected')return;
  const task={cancelled:false};historyTask=task;syncHistoryControls();
  try{
    let blob;
    if(historyFormat==='zip'){
      blob=await historyZip(runs,task);if(task.cancelled)return;
    }else{
      const data=runs.map(r=>({...r,comparison:comparisonFor(r,defaultReference(r))}));
      blob=historyFormat==='csv'
        ?new Blob([C.csv(data.flatMap(r=>csvRows(r,r.comparison)))],{type:'text/csv;charset=utf-8'})
        :new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    }
    R.download(blob,`vst-results-${n}-${new Date().toISOString().replace(/[:.]/g,'-')}.${historyFormat}`);
    historyNote(`Prepared a download for ${n} selected ${n===1?'run':'runs'}.`,`已为所选的 ${n} 条记录生成下载文件。`);
  }catch(error){
    if(!task.cancelled){console.error(error);historyNote('Export failed. Try fewer runs or export raw JSON.','导出失败，请减少所选记录或导出原始 JSON。');}
  }finally{
    if(historyTask===task){historyTask=null;syncHistoryControls();}
  }
}
