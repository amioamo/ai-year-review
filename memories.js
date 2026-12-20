"use strict";
// Private views are rendered outside the report, never cached or serialized.
const memories=(()=>{
  let selected=[];
  const modes=["午夜航班","晨间电台","午后列车","晚风电台"];
  const slots=["凌晨","上午","下午","晚上"];
  const ranges=["00–06","06–12","12–18","18–24"];
  const pct=n=>(100*n).toFixed(1)+"%";
  function rhythm(y){
    const counts=slots.map((_,i)=>y.hours.slice(i*6,i*6+6).reduce((a,b)=>a+b,0));
    const order=[0,1,2,3].sort((a,b)=>counts[b]-counts[a]);
    const [first,second]=order, lead=counts[first]-counts[second];
    const enough=y.active>=5&&y.messages>=20;
    const strong=counts[first]*10>=4*y.messages&&lead*10>=y.messages;
    const name=enough?(strong?modes[first]:"混音磁带"):"记录较少";
    const reason=!enough?"目前有 "+fmt(y.messages)+" 条消息、"+y.active+" 个活跃日，暂不归类。":
      (lead===0?"有多个时段并列第一。":slots[first]+"占 "+pct(counts[first]/y.messages)+"，领先第二名 "+(100*lead/y.messages).toFixed(1)+" 个百分点。")+
      (strong?"":"没有时段同时达到两项标准。");
    return {counts,name,reason,enough,strong,first,lead};
  }
  function explain(y){
    const r=rhythm(y);
    dialog(r.enough?"你的节奏 · "+r.name:"暂不归类",
      '<p>'+y.year+' 年，'+fmt(y.messages)+' 条消息分布在 '+y.active+' 天里。</p>'+
      '<div class="rhythm-list">'+r.counts.map((n,i)=>'<div><span>'+slots[i]+' '+ranges[i]+'</span><b>'+fmt(n)+' 条</b><strong>'+pct(n/y.messages)+'</strong></div>').join('')+'</div>'+
      '<p>'+r.reason+'</p><h3>怎么选出类型？</h3><p>至少 20 条消息、5 个活跃日才归类。最活跃时段占比达到 40%，且领先第二名至少 10 个百分点，就按该时段命名。其余为「混音磁带」。</p>');
  }
  function add(tag,txt,cls="",parent=body){
    const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el;
  }
  function reveal(r){
    if(!r.first){add("p","这一年没有时间有效的用户消息。");return;}
    const write=(entry,name)=>{
      const d=new Date(entry.at);
      const t=d.toLocaleString("zh-CN",{month:"long",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false});
      const item=add("div","","letter");
      add("h3",name+" · "+t,"",item);
      const q=add("blockquote",entry.text||"这条消息没有可读取的文字，可能只包含附件。","",item);
      q.dir="auto";q.setAttribute("translate","no");
      if(entry.cut)add("small","仅展示前 12,000 个字符。","",item);
    };
    write(r.first,r.last?"第一条":"这一年仅一条");
    if(r.last)write(r.last,"最后一条");
    if(r.first.tied||r.last?.tied)add("p","有相同的发送时间，首末顺序按文件中的读取顺序展示。","fine");
  }
  function starMap(r){
    if(r.words.length<2){
      add("h3","重复词语还不够");
      add("p","符合“至少 2 天、3 段对话”的词不足两个。");return;
    }
    const sky=add("div","","word-sky");
    const positions=[[23,24],[78,32],[39,54],[77,75],[22,84],[52,13]];
    const points=positions.slice(0,r.words.length);
    const lines=[[0,1],[1,2],[2,3],[3,4],[0,5],[1,5]].filter(([a,b])=>b<points.length);
    const mask=points.map(([x,y])=>'<rect x="'+(x-15)+'" y="'+(y+3.3)+'" width="30" height="14" rx="3" fill="black"/>').join("");
    const paths=lines.map(([a,b])=>'<path d="M'+points[a].join(' ')+' L'+points[b].join(' ')+'"/>').join("");
    sky.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="stars-clear" maskUnits="userSpaceOnUse"><rect width="100" height="100" fill="white"/>'+mask+'</mask></defs><g transform="translate(0,-5.5)" mask="url(#stars-clear)" stroke="#c1c5ff" stroke-width=".32" stroke-dasharray="1 1.1" fill="none">'+paths+'</g></svg>';
    r.words.forEach(({word,chats},i)=>{
      const t=add("span",word,"",sky);
      t.style.left=points[i][0]+"%";t.style.top=points[i][1]+"%";
      add("small",fmt(chats)+" 段对话","",t);
    });
    add("p","本地匹配 · 至少 2 天、3 段对话中出现的词","fine");
  }
  function open(mode){
    if(!result||popup.open)return;
    const target=Number(year.value), request={year:target,mode};
    const name=mode==="capsule"?"时光胶囊":"话题星图";
    const current=++sequence;
    dialog((demo?"演示数据 · ":"")+target+" 年 · "+name,'<p>正在本地读取，请稍候…</p><progress max="100" aria-label="读取进度"></progress><button class="link" data-cancel>取消</button>');
    popup.dataset.private=mode;
    const accept=r=>{
      if(current!==sequence||!popup.open||+year.value!==target)return;
      stop();body.replaceChildren();
      if(r.error||r.all!==result.years[target].messages) {
        add("p","文件已更改或无法重新读取，请返回首页，重新选择原始文件。");return;
      }
      if(r.missingTime)add("p","已跳过 "+fmt(r.missingTime)+" 条用户消息，因缺少发送时间。","fine");
      if(mode==="capsule")reveal(r);else starMap(r);
      add("button","合上并隐藏","primary conceal").onclick=dismiss;
      popup.scrollTop=0;
    };
    if(demo)accept(reviewEngine().demo(request));
    else analyse(selected,request,n=>{if(current===sequence&&$("progress"))$("progress").value=n;},accept);
  }
  function conceal(){if(popup.dataset.private)dismiss();}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)conceal();});
  window.addEventListener("beforeprint",conceal);
  return {source:files=>{selected=files;},rhythm,explain,open,conceal};
})();
