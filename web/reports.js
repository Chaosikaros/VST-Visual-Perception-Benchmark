'use strict';
(function(){
  function draw(canvas,groups,run,t,device,metric){
    const w=Math.max(230,Math.floor(canvas.getBoundingClientRect().width)),h=256;
    const dpr=Math.max(1,Math.min(3,window.devicePixelRatio||1));
    canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
    const g=canvas.getContext('2d'); g.scale(dpr,dpr);g.fillStyle='#fff';g.fillRect(0,0,w,h);
    const left=w<480?76:104,right=w-18,top=19,bottom=203;
    const values=groups.flatMap(a=>[a.low,a.high,...a.outliers]);
    if(run)values.push(run.value);
    const min=Math.min(...values),max=Math.max(...values);
    const rough=(max-min||1)/(w<480?3:5),mag=10**Math.floor(Math.log10(rough));
    const step=([1,2,2.5,5,10].find(v=>v>=rough/mag)||10)*mag;
    const lo=Math.floor(min/step)*step,hi=Math.max(lo+step,Math.ceil(max/step)*step);
    const x=v=>left+(v-lo)/(hi-lo)*(right-left);
    const line=(x1,y1,x2,y2,color,width=1)=>{g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();};
    const font='13px system-ui,"Microsoft YaHei",sans-serif';
    g.font=font;g.textBaseline='middle';
    for(let i=0;i<=Math.round((hi-lo)/step);i++){
      const v=lo+i*step,px=x(v);line(px,top,px,bottom,'#dfe7e0');g.textAlign='center';g.fillStyle='#48605a';g.fillText(Number(v.toFixed(3)).toString(),px,bottom+16);
    }
    groups.forEach((a,i)=>{
      const y=top+22+i*45;
      g.textAlign='right';g.fillStyle='#203c36';g.fillText(device(a.device),left-10,y, left-11);
      line(x(a.low),y,x(a.high),y,'#427c6e',1.6);
      for(const v of [a.low,a.high])line(x(v),y-5,x(v),y+5,'#427c6e',1.5);
      const width=Math.max(1,x(a.q3)-x(a.q1));g.fillStyle='#b4d4c0';g.fillRect(x(a.q1),y-10,width,20);
      g.strokeStyle='#568571';g.lineWidth=1;g.strokeRect(x(a.q1),y-10,width,20);
      line(x(a.median),y-11,x(a.median),y+11,'#124838',2.5);
      for(const v of a.outliers){g.beginPath();g.arc(x(v),y,3,0,2*Math.PI);g.fillStyle='#fff';g.fill();g.strokeStyle='#447562';g.stroke();}
    });
    if(run){
      const at=x(run.value);g.setLineDash([5,4]);line(at,top,at,bottom,'#a04725',2);g.setLineDash([]);
      g.fillStyle='#a04725';g.beginPath();g.moveTo(at,top+3);g.lineTo(at-5,top-3);g.lineTo(at,top-9);g.lineTo(at+5,top-3);g.closePath();g.fill();
    }
    g.textAlign='center';g.fillStyle='#425d56';g.fillText(metric+'  ·  '+(metric==='logCS'?t('Higher is better','越高越好'):t('Lower is better','越低越好')),(left+right)/2,243);
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function screenshot(node,name){
    const chart=node.querySelector('canvas');
    // Embed the already drawn plot so its device-pixel backing store survives DOM cloning.
    const data=chart.toDataURL('image/png');
    const c=await html2canvas(node,{scale:Math.min(2,Math.max(1,devicePixelRatio)),backgroundColor:'#ffffff',logging:false,
      onclone:doc=>{const ch=doc.querySelector('#report canvas');const img=doc.createElement('img');img.src=data;img.className=ch.className;ch.replaceWith(img);}});
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG encoding failed');download(blob,name);
  }
  globalThis.VSTReport={draw,download,screenshot};
})();

