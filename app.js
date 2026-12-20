"use strict";
const $ = selector => document.querySelector(selector);
const icons = {
  card:'<rect x="4.5" y="2.5" width="15" height="19" rx="2"/><path d="M5 16l4-4 3.5 3.5 2-2 5 5M9 7h.1"/>',
  reset:'<path d="M3 11a9 9 0 1 1 2 6M3 4v7h7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
  chart:'<path d="M3 4v16h18M8 15v-5m5 5V4m5 11V8"/>',
  shield:'<path d="M12 2Q8 5 3.5 5.5V11Q4 18 12 22q8-4 8.5-11V5.5Q16 5 12 2Z"/><path d="m8.5 11.5 2.5 2.6 4.7-5"/>',
  lock:'<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/>',
  upload:'<path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M12 15V3m-5 5 5-5 5 5"/>',
  download:'<path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M12 15V3m-5 7 5 5 5-5"/>',
  play:'<circle cx="12" cy="12" r="9.5"/><path d="m10 8 6 4-6 4Z" stroke-width="1.3" fill="currentColor"/>',
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back:'<path d="M21 12H4m7-7-7 7 7 7"/>',
  spark:'<path d="M12 0Q13 11 23 12 13 13 12 24 11 13 1 12 11 11 12 0Z" fill="currentColor" stroke="none"/>',
  x:'<path d="M6 6l12 12M6 18 18 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  printer:'<path d="M6 8V3h12v5M6 17H3V9a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v8h-3M6 14h12v7H6ZM17 11h1"/>',
  chat:'<path d="M21 11.5a9 9 0 0 1-12.8 8.2l-5.7 1.5L4 16A9 9 0 1 1 21 11.5Z"/><path d="M8 10h8m-8 4h5"/>',
  send:'<path d="m2 10 20-8-8 20-3-9ZM11 13 22 2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-13 5h.1m3.9 0h.1"/>',
  bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7Z"/>'
};
function icon(key) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icons[key]+'</svg>';
}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
const popup=$("#popup"), body=$("#body"), file=$("#file"), paper=$("#paper"), year=$("#year");
const title=document.title;
const fmt=n=>n.toLocaleString("zh-CN");
let result=null, demo=false, worker=null, metric="messages", sequence=0, lastFocus;
function dialog(name,content) {
  $("#popup-title").textContent=name;
  body.innerHTML=content;
  if (!popup.open) {lastFocus=document.activeElement;popup.showModal();}
  popup.scrollTop=0;
  $("#close").focus({preventScroll:true});
}
function stop() { sequence++; if(worker) worker.terminate(); worker=null; }
function dismiss() {
  stop(); popup.close();file.value="";body.replaceChildren();delete popup.dataset.private;$("#popup-title").textContent="";
  if(lastFocus?.isConnected && !lastFocus.closest('[hidden]')) lastFocus.focus({preventScroll:true});
}
$("#close").onclick=dismiss;
popup.oncancel=e=>{e.preventDefault();dismiss();};
popup.onclick=e=>{
  const r=popup.getBoundingClientRect();
  if(e.target===popup && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) dismiss();
};
function home(){
  annualStory.clear();
  memories.source([]);
  if(popup.open) dismiss();
  stop();result=null;demo=false;paper.replaceChildren();year.replaceChildren();file.value="";
  $("#welcome").hidden=false;$("#review").hidden=true;document.title=title;
  window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const b=e.target.closest("button"); if(!b)return;
  if(b.hasAttribute("data-home")) home();
  if(b.dataset.open) {
    const id=b.dataset.open;
    dialog({guide:"如何获取聊天记录？",privacy:"隐私说明",method:"统计说明"}[id],$("#"+id).innerHTML);
  }
  if(b.hasAttribute("data-pick")){
    if(popup.open) dismiss();
    file.value="";file.click();
  }
  if(b.hasAttribute("data-cancel")) dismiss();
});
$("#demo").onclick=()=>show(reviewEngine().demo(),true);
file.onchange=()=>load(Array.from(file.files));
const drop=$(".drop");
document.addEventListener("dragover",e=>{
  if(!Array.from(e.dataTransfer.types).includes("Files")) return;
  e.preventDefault();e.dataTransfer.dropEffect="copy";
  if(!popup.open)drop.hidden=false;
});
document.addEventListener("dragleave",e=>{if(!e.relatedTarget)drop.hidden=true;});
document.addEventListener("drop",e=>{
  e.preventDefault();drop.hidden=true;
  if (popup.open) return;
  load(Array.from(e.dataTransfer.files));
});
window.addEventListener("blur",()=>drop.hidden=true);
function problem(name,text) {
  dialog(name,'<p>'+text+'</p><div class="dialog-actions"><button class="link" data-open="guide">查看导出指引</button><button class="primary" data-pick>重新选择文件</button></div>');
}
const errors = {
  zip:"请先解压 ZIP，再选择其中的 conversations.json 或所有编号的对话 JSON 文件。",
  type:"请选择解压后的 conversations.json 文件。暂不支持 HTML、图片或其他格式。",
  syntax:"文件不是完整、有效的 JSON。请确认文件已下载并解压完成，或重新导出。",
  emptyFile:"文件为空，请检查解压后的文件大小或重新下载。",
  format:"没有找到 ChatGPT 对话列表。请选择 conversations.json 或编号的对话文件。"
};
function notes(d) {
  const q=d.issues, out=[];
  if(q.undated) out.push(fmt(q.undated)+" 条用户消息缺少有效时间，无法归入年份");
  if(q.invalid) out.push(fmt(q.invalid)+" 条记录缺少对话结构，已跳过");
  if(q.unknown) out.push(fmt(q.unknown)+" 个节点缺少消息或角色信息，已跳过");
  if(q.duplicates) out.push(fmt(q.duplicates)+" 条重复用户消息已去重");
  if(q.noId) out.push(fmt(q.noId)+" 条对话缺少标识，按独立记录处理");
  return out.length?"本次导入中，"+out.join("。")+"。":"";
}
function load(files){
  if(!files.length) return;
  stop();file.value="";const current=sequence;
  dialog("正在本地分析",'<p>正在读取 '+files.length+' 个文件。请保持页面打开。</p><progress max="100" aria-label="读取进度"></progress><button class="link" data-cancel>取消分析</button>');
  const finish=d=>{
    if(sequence!==current)return;
    stop();
    if(d.error) {
      const prefix=files.length>1&&d.index?"第 "+d.index+" 个文件无法读取。本次没有合并任何数据。<br>":"";
      return problem(d.error==="zip"?"请先解压文件":"无法导入文件",prefix+(Object.hasOwn(errors,d.error)?errors[d.error]:"读取失败，请确认文件可访问，或尝试分批导入。"));
    }
    if(!d.total) return problem("没有找到对话","文件中的对话列表为空。请检查导出的个人账号，或选择其他对话文件。");
    if(!d.valid) return problem("无法识别对话",errors.format);
    if(!d.users) return problem("暂无可统计的消息","没有找到带有效发送时间的用户消息，无法生成年份统计。"+notes(d));
    dismiss();memories.source(files);show(d,false);
  };
  const progress=p=>{if(sequence===current) $("progress").value=p;};
  analyse(files,null,progress,finish);
}
function analyse(files,request,progress,finish){
  try {
    const url=URL.createObjectURL(new Blob([reviewEngine.toString(),"\n",reviewWorker.toString(),"\nreviewWorker();"],{type:"text/javascript"}));
    try {worker=new Worker(url);} finally {URL.revokeObjectURL(url);}
    worker.onmessage=e=>{if(e.data.data)finish(e.data.data);else progress(e.data.progress);};
    worker.onerror=()=>finish({error:"worker"});
    worker.postMessage({files,request});
  } catch(_) {reviewEngine().process(files,progress,request).then(finish);}
}
const labels={messages:"用户消息",chats:"对话数",days:"活跃天数"};
const units={messages:"条",chats:"个",days:"天"};
const localZone=Intl.DateTimeFormat().resolvedOptions().timeZone || "本地时区";
function show(data,isDemo) {
  if(isDemo)memories.source([]);
  demo=isDemo;result=data;metric="messages";
  const list=Object.keys(data.years).sort((a,b)=>b-a);
  year.replaceChildren(...list.map(y=>new Option(y+" 年",y)));
  $("#welcome").hidden=true;$("#review").hidden=false;
  $("#again button").lastChild.textContent=demo?"导入自己的聊天记录":"重新导入聊天记录";
  render();annualStory.start();
}
function heading(i,label,value) {
  return '<div class="number"><div><i>'+icon(i)+'</i>'+label+'</div><b>'+fmt(value)+'</b></div>';
}
function render() {
  const y=result.years[year.value];
  const date=i=>{const d=new Date(Date.UTC(y.year,0,i+1));return (d.getUTCMonth()+1)+" 月 "+d.getUTCDate()+" 日";};
  const first=y.days.findIndex(Boolean), last=y.days.findLastIndex(Boolean), peak=y.days.indexOf(Math.max(...y.days));
  const timeLabels=["凌晨","上午","下午","晚上"];
  const counts=timeLabels.map((_,i)=>y.hours.slice(i*6,i*6+6).reduce((a,b)=>a+b,0));
  const top=Math.max(...counts), period=timeLabels[counts.indexOf(top)];
  const peakMonth=Math.max(...y.months.map(m=>m.messages));
  const peaks=y.months.flatMap((m,i)=>m.messages===peakMonth?[i+1]:[]);
  const monthStory=peaks.length===1?
    '<b>'+peaks[0]+' 月</b>是你发消息最多的月份，共发出 <b>'+fmt(peakMonth)+'</b> 条。':
    peaks.length===2?'<b>'+peaks[0]+' 月</b>和<b>'+peaks[1]+' 月</b>并列第一，每月发出 <b>'+fmt(peakMonth)+'</b> 条消息。':
    '有 <b>'+peaks.length+' 个月</b>并列达到全年最高值，每月发出 <b>'+fmt(peakMonth)+'</b> 条消息。';
  const story=y.active===1?
    '这份记录中，你在 <b>'+date(first)+'</b> 与 ChatGPT 进行了 <b>'+fmt(y.chats)+'</b> 次对话。':
    monthStory+
      (counts.filter(n=>n===top).length===1 ? "<span class='period-story'>你最常在<b>"+period+"</b>与 AI 对话。</span>":'');
  const details=notes(result);
  const basename=(demo?"演示数据 · ":"")+y.year+" 年 ChatGPT 年度回顾";
  document.title=basename+" | AI 年鉴";
  const timeline=[
    ["年内首次发言",date(first)],
    ["年内最后发言",date(last)],
    ["消息最多的一天"+(y.days.filter(v=>v===y.days[peak]).length>1?"（并列）":""),date(peak)+" · "+fmt(y.days[peak])+" 条"],
    ["最长连续活跃",y.streak===1?"1 天":date(y.end-y.streak+1)+" – "+date(y.end)]
  ];
  paper.innerHTML=`
    <div class="cover">
      <div><div class="edition"><span class="kicker">CHATGPT YEAR IN REVIEW</span><span class="source ${demo?'sim':''}">${demo?'演示数据':'本地导入'}</span></div>
      <h1><span>${y.year}</span>，你与 AI 的对话</h1><p class="story">${story}</p></div>
      <img src="${$(".art").getAttribute("src")}" alt="" class="mini-art">
    </div>
    ${details?'<p class="warning">'+details+'</p>':''}
    <section aria-label="年度总览" class="totals">
      ${heading("chat","对话数",y.chats)}${heading("send","用户消息数",y.messages)}${heading("calendar","活跃天数",y.active)}${heading("bolt","最长连续活跃天数",y.streak)}
    </section>
    <section class="panel trend">
      <div class="row"><h2>每月趋势</h2>
      <div class="switch" role="group" aria-label="选择趋势指标">${Object.keys(labels).map(key=>'<button data-metric="'+key+'">'+labels[key]+'</button>').join('')}</div>
      <span class="print-label"></span></div>
      <div class="chart" aria-live="polite"></div>
    </section>
    <section class="panel activity">
      <div class="row"><h2>年度足迹</h2>
        <div class="key">少 ${[0,1,2,3,4].map(level=>'<span class="cell l'+level+'"></span>').join('')} 多</div>
      </div>
      <div class="heat" aria-label="每天的用户消息数，颜色越深消息越多"></div>
      <div class="caption" aria-live="polite"></div>
    </section>
    <div class="pair">
      <section class="panel"><h2>活跃时段</h2><div class="periods">
        ${counts.map((v,i)=>`<div><span>${timeLabels[i]} <small>${["00–06","06–12","12–18","18–24"][i]}</small></span><div class="rail"><div style="width:${100*v/top}%" class="${v===top?'best':''}"></div></div><b>${fmt(v)} 条</b></div>`).join("")}
      </div></section>
      <section class="panel"><h2>这一年的日子</h2>
        <div class="dates">${timeline.map(([label,v])=>'<div class="row"><span>'+label+'</span><b>'+v+'</b></div>').join('')}</div>
      </section>
    </div>
    <p class="footnote">统计时区 · <span id="zone"></span></p>
  `;
  $("#zone").textContent=localZone;
  drawTrend(y);
  const max=y.days[peak];
  const jan=(new Date(Date.UTC(y.year,0,1)).getUTCDay()+6)%7;
  const weeks=Math.ceil((jan+y.days.length)/7);
  const heat=$(".heat");
  const cell=(col,row,content,cl)=>'<span class="'+cl+'" style="grid-column:'+col+';grid-row:'+row+'">'+content+'</span>';
  heat.style.setProperty("--weeks",weeks);
  heat.innerHTML=Array.from({length:12},(_,i)=>{
    const offset=(Date.UTC(y.year,i,1)-Date.UTC(y.year,0,1))/86400000;
    return cell(Math.floor((offset+jan)/7)+1,1,(i+1)+"月","month");
  }).join("")+y.days.map((n,i)=>{
    const level=n?Math.ceil(4*Math.sqrt(n/max)):0;
    const desc=date(i)+" · "+fmt(n)+" 条用户消息";
    return '<span class="cell l'+level+'" data-day="'+i+'" title="'+desc+'" style="grid-column:'+(Math.floor((jan+i)/7)+1)+';grid-row:'+((jan+i)%7+2)+'"></span>';
  }).join("");
  const caption=$(".caption"),hint=caption.textContent;
  function pickDay(e){
    const t=e.target.closest("[data-day]");
    if(t)caption.textContent=t.title;
  }
  heat.onpointerover=pickDay;heat.onclick=pickDay;
  heat.onpointerleave=e=>{if(e.pointerType==="mouse")caption.textContent=hint;};
}
function drawTrend(y) {
  const values=y.months.map(m=>m[metric]), max=Math.max(...values);
  $(".print-label").textContent=labels[metric]+"（"+units[metric]+"）";
  document.querySelectorAll("[data-metric]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.metric===metric)));
  $(".chart").innerHTML=values.map((n,i)=>`
    <div class="column ${n===max?"high":""}" aria-label="${i+1} 月，${labels[metric]} ${fmt(n)} ${units[metric]}">
      <div class="bar" style="height:${n?Math.max(n/max*100,1):0}%"><span>${fmt(n)}</span></div>
      <small>${i+1}月</small>
    </div>`).join("");
  $(".chart").classList.toggle("large-labels",max>=1000);
}
paper.addEventListener("click",e=>{
  const b=e.target.closest("[data-metric]");
  if(!b)return;
  metric=b.dataset.metric;drawTrend(result.years[year.value]);
});
year.onchange=()=>{if(popup.open)dismiss();render();annualStory.mirrorYear();};
$("#print").onclick=()=>window.print();
$("#save").onclick=()=>{
  const y=result.years[year.value];
  const clone=paper.cloneNode(true);
  clone.removeAttribute("tabindex");
  clone.querySelector(".switch").remove();
  clone.querySelector(".mini-art").remove();
  clone.querySelector(".caption").remove();
  // Only derived numbers, the year and controlled labels are included in this
  // offline copy. It deliberately contains no script, account data or file names.
  const rows=Object.keys(labels).map(k=>'<tr><th>'+labels[k]+'</th>'+y.months.map(m=>'<td>'+fmt(m[k])+'</td>').join("")+'</tr>').join("");
  const table='<div class="tableWrap"><table><caption>逐月统计</caption><thead><tr><th>指标</th>'+y.months.map((_,i)=>'<th>'+(i+1)+'月</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
  clone.querySelector(".trend").insertAdjacentHTML("beforeend",table);
  const styles=$("style").textContent.replaceAll('url(assets/steps.svg)','none');
  const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:;style-src 'unsafe-inline';base-uri 'none';form-action 'none'"><title>${document.title}</title><style>${styles}</style></head><body class="offline"><main class="wrap">${clone.outerHTML}</main></body></html>`;
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([html],{type:"text/html;charset=utf-8"}));
  link.download="AI年鉴-ChatGPT-"+y.year+(demo?"-演示数据":"")+".html";
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
window.addEventListener("pagehide",home);
