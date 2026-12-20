"use strict";
const annualStory=(()=>{
  const root=$("#journey"), stage=$(".stage"), when=$("#story-year"), track=$(".progress");
  const previous=$("#previous"), next=$("#next-page");
  const topics=["第一条消息","点亮的日子","对话的山峰","年度节奏","还有下文","时光胶囊","年度分享卡"];
  const colors=[["晴空蓝","#2048d2","#fffaf0","#ffdb71"],["松石绿","#075849","#fff9e5","#ffdb83"],["石榴红","#a43041","#fff6eb","#ffd193"]];
  const art=engravingFiles.map(url=>{const img=new Image();img.src=url;return img;});
  const current=()=>result.years[year.value];
  let index=0, tint=0, minimal=false, version=0, swipe=null;
  const pad=n=>String(n).padStart(2,"0");
  const point=(cx,cy,r,angle)=>[cx+Math.sin(angle)*r,cy-Math.cos(angle)*r];
  const tau=Math.PI*2;
  const peaks=v=>v.flatMap((n,i)=>n===Math.max(...v)?[i]:[]);
  const star=(x,y,r,fill="currentColor")=>`<path transform="translate(${x} ${y}) scale(${r})" fill="${fill}" d="M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1Z"/>`;
  const svg=(content,label)=>`<svg class="data-art" viewBox="0 0 600 600" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  function line(x,y,a,b,stroke,width=1,attr=""){
    return `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${stroke}" stroke-width="${width}" ${attr}/>`;
  }
  function circle(x,y,r,fill,stroke="none",width=1){
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  }
  function textAt(x,y,t,size=21,color="currentColor"){
    return `<text text-anchor="middle" x="${x}" y="${y}" font-family="Georgia,serif" font-size="${size}" fill="${color}">${t}</text>`;
  }
  function calendar(y) {
    let s='';
    const max=Math.max(...y.days);
    // Each spoke represents a single calendar day, clockwise from January 1.
    for(let i=0;i<y.days.length;i++){
      const a=tau*i/y.days.length;
      const n=y.days[i],span= n ? 44+107*Math.sqrt(n/max) : 9;
      const c=n?'var(--loud)':'#acb9c4';
      s+=line(...point(300,300,100,a),...point(300,300,100+span,a),c,n?1.9:1.35);
      if(n) s+=circle(...point(300,300,106+span,a),1.8,c);
    }
    s+=circle(300,300,89,"none","currentColor",1.4)+circle(300,300,70,"#ffbd45");
    for(let j=0;j<12;j++){
      const a=(Date.UTC(y.year,j,1)-Date.UTC(y.year,0,1))/86400000*tau/y.days.length;
      const p=point(300,300,280,a);
      s+=textAt(p[0],p[1]+7,pad(j+1),20)+line(...point(300,300,78,a),...point(300,300,96,a),"currentColor",2);
    }
    s+=star(300,300,46)+star(333,269,10)+star(264,330,7)+star(78,107,13)+star(530,478,19);
    return svg(s,"从一月起顺时针排列，每条蓝色光线代表一个活跃日。共 "+y.active+" 天。");
  }

  function mountains(y) {
    const months=y.months.map(m=>m.messages),max=Math.max(...months),high=peaks(months);
    const heights=months.map(n=>456-n/max*253);
    let s='';
    const x=i=>36+48*i;
    // The upper contour passes through the measured value of each month.
    const curve=(depth)=>{
      const yy=i=>(1-depth)*heights[i]+depth*(481+9*Math.sin(i*1.6+depth));
      let d="M"+x(0)+" "+yy(0);
      for(let i=1;i<12;i++)d+=" C"+(x(i)-24)+" "+yy(i-1)+" "+(x(i)-24)+" "+yy(i)+" "+x(i)+" "+yy(i);
      return d;
    };
    const sun=high.length===1?Math.max(101,Math.min(499,x(high[0]))):300;
    for(let a=0;a<116;a++){
      s+=line(...point(sun,173,88,tau*a/116),...point(sun,173,93+(a%4===0?25:6),tau*a/116),'var(--sun)',1.6);
    }
    s+=circle(sun,173,80,"var(--sun)");
    s+=`<path d="${curve(0)} L564 493 L36 493Z" fill="var(--ground)"/>`;
    for(let d=0;d<=48;d++)s+=`<path d="${curve(d/48)}" fill="none" stroke="currentColor" stroke-width="${d===0?3.4:1.55}"/>`;
    for(let i=0;i<12;i++){
      const hot=months[i]===max;
      s+=circle(x(i),heights[i],hot?8:4.5,hot?"var(--sun)":"var(--ground)","currentColor",2);
      s+=textAt(x(i),530,i+1,21);
    }
    const bx=sun<300?410:111;
    s+=`<g transform="translate(${bx} 130)" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M0 0q19-2 30 13Q43-3 66-6 M70 40q11 0 21 9 7-13 22-16 M2 60q12 1 19 8 7-12 20-13"/></g>`;
    return svg(s,months.map((v,i)=>i+1+" 月 "+v+" 条").join("，"));
  }
  function clockface(y,best){
    const max=Math.max(...y.hours);
    let s=circle(300,300,231,'none','currentColor')+circle(300,300,240,'none','currentColor');
    for(let j=0;j<96;j++){
      const a=tau*j/96;
      s+=line(...point(300,300,j%4?222:213,a),...point(300,300,230,a),"currentColor",j%4?1:3);
    }
    for(let i=0;i<24;i++){
      const a=tau*i/24, h=y.hours[i];
      if(i%3===0) {
        const p=point(300,300,270,a);
        s+=textAt(p[0],p[1]+8,pad(i),22);
      }
      if(!h)continue;
      const r=89+h/max*111;
      for(let j=-4;j<=4;j++){
        const theta=a+j*.021;
        s+=line(...point(300,300,82,theta),...point(300,300,r,theta),best.includes(Math.floor(i/6))?'var(--loud)':'#a6b7fa',2.1);
      }
    }
    s+=circle(300,300,72,'none','currentColor',1);
    if(best.every(i=>i===0||i===3)){
      s+=circle(300,300,49,'var(--loud)')+circle(323,279,47,'var(--ground)')+star(315,282,17,'var(--loud)')+star(337,302,7);
    }else{
      s+=circle(300,300,36,'var(--loud)');
      for(let i=0;i<24;i++)s+=line(...point(300,300,43,i*tau/24),...point(300,300,54+i%2*7,i*tau/24),'var(--loud)',2);
    }
    s+=star(64,81,21)+star(536,522,28,'var(--loud)')+star(564,489,8)+star(538,82,11)+star(61,502,9);
    return svg(s,"24 小时消息数量，从午夜顺时针排列。金色为消息最多的六小时时段。");
  }

  function chapter(y) {
    const date=i=>{const d=new Date(Date.UTC(y.year,0,i+1));return (d.getUTCMonth()+1)+" 月 "+d.getUTCDate()+" 日";};
    const start=date(y.days.findIndex(Boolean)), maxMonth=Math.max(...y.months.map(m=>m.messages));
    const months=peaks(y.months.map(m=>m.messages));
    const time=["凌晨","上午","下午","晚上"], slots=["零点到早上 6 点","早上 6 点到中午","中午到傍晚 6 点","傍晚 6 点到午夜"];
    const counts=time.map((_,i)=>y.hours.slice(i*6,i*6+6).reduce((a,b)=>a+b));
    const top=peaks(counts);
    const h=top[0],m=months[0];
    const group=v=>v.length===2?v.map(i=>time[i]).join("和"):"";
    switch(index){
      case 0:return ["这一年，你发出了",fmt(y.messages),"条消息",
        y.messages===1?`这一年唯一的消息，发在 ${start}。`:
        `从 ${start} 的第一条消息开始，<br>你和 ChatGPT 聊了 <b>${fmt(y.chats)}</b> 段对话。`,0,""];
      case 1:return ["这一年，你点亮了",fmt(y.active),"天",
        y.streak>1?`从 ${date(y.end-y.streak+1)} 到 ${date(y.end)}，<br>你连续 <b>${y.streak}</b> 天都和 ChatGPT 说了话。`:
        y.active===1?`在 ${start} 这一天，<br>你一共发出了 <b>${fmt(y.messages)}</b> 条消息。`:
        `第一天是 ${start}，<br>最后一天是 ${date(y.days.findLastIndex(Boolean))}。`,
        calendar(y),"每日消息量"];
      case 2:return [months.length===1?(y.months.filter(v=>v.messages).length===1?"这些消息都落在":"对话的高峰，出现在"):"同样的高峰，出现了",months.length===1?String(m+1):String(months.length),months.length===1?"月":"个月",
        months.length===1?`这个月，你活跃了 <b>${y.months[m].days}</b> 天，<br>发出了 <b>${fmt(maxMonth)}</b> 条消息。`:
        `${months.length<=3?months.map(i=>i+1+" 月").join("、"):"这些月份"}并列最多，<br>每个月都发出了 <b>${fmt(maxMonth)}</b> 条消息。`,
        mountains(y),"每月消息量"];
      case 3:{
        const beat=memories.rhythm(y);
        if(beat.enough)return ["你的年度使用节奏",beat.name,"",
          beat.strong?slots[h]+"的消息最多，共 <b>"+fmt(counts[h])+"</b> 条。<br>占全年消息的 <b>"+(100*counts[h]/y.messages).toFixed(1)+"%</b>。":
          "消息分布在不同时段，<br>最活跃的时段共发出 <b>"+fmt(counts[h])+"</b> 条消息。",
          clockface(y,top),"每小时消息量"];
        return [top.length===1?(y.active<3?"消息最多的时段是":"你最常在这个时段发消息"):"一天里，并列的高峰",top.length===1?time[h]:String(top.length),top.length===1?"":"个时段",
        top.length===1?`${slots[h]}，<br>你一共发出了 <b>${fmt(counts[h])}</b> 条消息。`:
        `${group(top)||"按每六小时划分，有 "+top.length+" 个时段"}并列最多，<br>各有 <b>${fmt(counts[h])}</b> 条消息。`,
        clockface(y,top),"每小时消息量"];
      }
      case 4:if(y.revisited)return ["你曾在不同日子回到",fmt(y.revisited),"段对话",
        `其中有一段对话，<br>你在 <b>${y.mostDays}</b> 个不同的日子里都发过消息。`,1,""];
        if(y.multiline)return ["说完第一句，还有下文",fmt(y.multiline),"段对话",
          `每段里你都发了不止一条。<br>最多的一段，写下了 <b>${fmt(y.mostMessages)}</b> 条。`,1,""];
        return ["一段对话，一条消息",fmt(y.chats),"段对话",
          y.chats===1?"这是这一年留下的一次对话。<br>故事从一条消息开始。":"在这一年里，<br>你在每段对话里都只发了一条消息。",1,""];
    }
  }
  function letterPage(y){
    stage.innerHTML=`
      <div class="story-copy">
        <div class="chapter-no"><i>${icon("spark")}</i>06 &nbsp;/&nbsp; 07 <span></span> 时光胶囊</div>
        <h1>还记得这一年，<br>你最先问了什么？</h1>
        <p class="description">仅在本机显示，不进入分享卡或报告。</p>
        <div class="letter-buttons">
          <button id="unseal"><i>${icon("lock")}</i>查看首末提问</button>
          <button id="constellation"><i>${icon("spark")}</i>话题星图</button>
        </div>
      </div>
      <figure class="story-image mail-art">
        <svg viewBox="0 0 540 464" aria-hidden="true">
          <defs>
            <pattern id="stripe" width="30" height="12" patternTransform="rotate(42)" patternUnits="userSpaceOnUse"><path d="M0 0V12" stroke="#bf453e" stroke-width="12"/><path d="M15 0V12" stroke="#324896" stroke-width="6"/></pattern>
            <pattern id="shade" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4 4 0" stroke="#484084" stroke-width=".8"/></pattern>
          </defs>
          <g transform="rotate(-10 270 238)">
            <rect x="74" y="114" width="409" height="269" rx="8" fill="#443a7c"/>
            <rect x="64" y="103" width="409" height="269" rx="7" fill="#fff6da" stroke="currentColor" stroke-width="3"/>
            <rect x="70" y="109" width="397" height="257" rx="4" fill="url(#stripe)"/>
            <rect x="80" y="119" width="377" height="237" rx="2" fill="#fffaeb" stroke="currentColor"/>
            <path d="M80 356l167-137q21-16 43 0l167 137" stroke="currentColor" stroke-width="2" fill="#fff4d0"/>
            <path d="M80 119v15l172 153q17 15 34 0L457 134v-15Z" fill="url(#shade)"/>
            <path d="M80 119l170 146q18 15 36 0l171-146Z" fill="#fffbed" stroke="currentColor" stroke-width="2"/>
            <circle cx="268" cy="258" r="39" fill="#a93438"/><circle cx="268" cy="254" r="37" fill="#e45241"/>
            <circle cx="268" cy="254" r="30" stroke="#922e3b" stroke-width="2" fill="none"/>
            ${star(268,254,23,"#ffdc80")}
            <text x="268" y="191" font-family="Georgia,serif" fill="currentColor" font-size="42" text-anchor="middle" font-weight="bold" font-style="italic">${y.year}</text>
            <path d="M237 199h62" stroke="currentColor"/>
          </g>
          ${star(66,95,30)}${star(113,64,12)}${star(498,342,21)}${star(416,411,12)}${star(303,36,12)}
          <g fill="none" stroke="currentColor" stroke-width="2"><path d="M45 334C-6 375 7 421 78 430S228 408 204 383 151 430 292 440" stroke-dasharray="4 6"/></g>
        </svg>
      </figure>`;
    $("#unseal").onclick=()=>memories.open("capsule");
    $("#constellation").onclick=()=>memories.open("sky");
  }
  function details(){
    root.hidden=true;document.body.classList.remove("in-story");swipe=null;
    window.scrollTo(0,0);$("#to-story").focus({preventScroll:true});
  }
  function clear(){
    version++;root.hidden=true;stage.replaceChildren();when.replaceChildren();
    document.body.classList.remove("in-story");index=tint=0;minimal=false;swipe=null;
  }
  function mirrorYear(){
    when.value=year.value;
    index=0;version++;stage.replaceChildren();
  }
  function start(){
    index=tint=0;minimal=false;
    when.replaceChildren(...Array.from(year.options,o=>o.cloneNode(true)));
    when.value=year.value;
    $(".fiction").hidden=!demo;
    $(".source-warning").hidden=!notes(result);
    go(0,true);
  }
  function go(n,focus=false){
    if(n<0||n>=topics.length||!result||popup.open)return;
    const wasHidden=root.hidden;
    const y=current(), backwards=n<index;
    index=n;version++;swipe=null;
    root.hidden=false;
    document.body.classList.add("in-story");
    root.dataset.step=n;
    track.querySelectorAll("button").forEach((b,i)=>{
      b.classList.toggle('done',i<=n);
      b.setAttribute("aria-current",i===n?"step":"false");
    });
    previous.disabled=!n;
    next.hidden=n===6;$("#to-card").hidden=n>=5;$("#restart").hidden=n!==6;
    next.innerHTML=(n===5?"制作分享卡":n===4?"时光胶囊":"下一页")+"<i>"+icon("arrow")+"</i>";
    if(n===6)setupCard(y);
    else if(n===5)letterPage(y);
    else {
      const [above,big,unit,copy,picture,caption]=chapter(y);
      const compact=big.length>5?" compact":"";
      const phrase=typeof picture==="number";
      stage.innerHTML=`
        <div class="story-copy">
          <div class="chapter-no"><i>${icon('spark')}</i>${pad(n+1)} &nbsp;/&nbsp; 07 <span></span> ${topics[n]}</div>
          <h1 class="page-title">${above}<span class="hero-number${compact}"><strong class="${/[一-龥]/.test(big)?'han':''}" style="--figures:${Math.max(6,big.length)}">${big}</strong>${unit?'<small>'+unit+'</small>':''}</span></h1>
          <p class="description">${copy}</p>
        </div>
        <figure class="story-image ${phrase?'etched':''}">${phrase?'':picture}${caption?'<figcaption>'+caption+'</figcaption>':''}</figure>`;
      if(n===3){
        const why=document.createElement("button");
        why.id="why-type";why.textContent=memories.rhythm(y).enough?"分类依据":"记录较少，暂不归类";
        why.onclick=()=>memories.explain(y);$(".story-copy").append(why);
      }
      if(phrase){art[picture].alt="";art[picture].draggable=false;$(".story-image").append(art[picture]);}
    }
    stage.classList.toggle('backwards',backwards);
    window.scrollTo(0,0);
    if(wasHidden||focus||document.activeElement?.hidden||document.activeElement?.disabled)stage.focus({preventScroll:true});
  }
  track.innerHTML=topics.map((t,i)=>'<button aria-label="第 '+(i+1)+' 页，'+t+'" data-page="'+i+'"></button>').join('');
  track.onclick=e=>{const b=e.target.closest("button");if(b)go(Number(b.dataset.page));};
  previous.onclick=()=>go(index-1);
  next.onclick=()=>go(index+1);
  $(".details").onclick=details;
  $("#to-story").onclick=()=>go(index);
  $("#report-card").onclick=$("#to-card").onclick=()=>go(6);
  $("#report-memory").onclick=()=>go(5);
  $("#restart").onclick=()=>go(0);
  $(".source-warning").onclick=()=>dialog("导入说明","<p>"+notes(result)+"</p>");
  when.onchange=()=>{if(popup.open)dismiss();year.value=when.value;render();go(0);};
  document.addEventListener("keydown",e=>{
    if(root.hidden||popup.open||e.target.tagName==="SELECT"||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();go(index+(e.key==="ArrowRight"?1:-1),true);
    }else if(e.key==="Escape")details();
  });
  root.addEventListener("touchstart",e=>{
    swipe=e.touches.length!==1||e.target.closest("select,button,label")?null:[e.touches[0].clientX,e.touches[0].clientY];
  },{passive:true});
  root.addEventListener("touchcancel",()=>swipe=null);
  root.addEventListener("touchend",e=>{
    if(!swipe)return;
    const dx=e.changedTouches[0].clientX-swipe[0],dy=e.changedTouches[0].clientY-swipe[1];swipe=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35)go(index+(dx<0?1:-1),true);
  },{passive:true});
  // The drawing routine receives no records, titles, original file names or identifiers.
  function paintCard({year,days,chats,messages,streak,fiction,plain,theme},illustration){
    const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1440;
    const ctx=canvas.getContext("2d");
    const [,ink,paper,gold]=colors[theme];
    const sans='"PingFang SC","Microsoft YaHei",sans-serif';
    const song='"Songti SC","Noto Serif CJK SC",serif';
    const roman='"Times New Roman",Georgia,serif';
    const write=(t,x,y,font,color=paper,align="center",max=930)=>{
      ctx.fillStyle=color;ctx.textAlign=align;ctx.font=font;ctx.fillText(t,x,y,max);
    };
    const cross=(x,y,s,color=gold)=>{
      ctx.save();ctx.fillStyle=color;ctx.translate(x,y);ctx.scale(s,s);
      ctx.fill(new Path2D('M0-1 Q.11-.11 1 0 Q.11.11 0 1 Q-.11.11-1 0 Q-.11-.11 0-1Z'));ctx.restore();
    };
    const rule=(x,y,w,h=2)=>{ctx.fillStyle=paper;ctx.globalAlpha=.5;ctx.fillRect(x,y,w,h);ctx.globalAlpha=1;};
    ctx.fillStyle=ink;ctx.fillRect(0,0,1080,1440);
    ctx.strokeStyle=paper;ctx.globalAlpha=.62;ctx.lineWidth=2;ctx.strokeRect(34,34,1012,1372);ctx.globalAlpha=1;
    for(let x of [34,1046])for(let y of [34,1406])cross(x,y,15);
    cross(100,109,25);cross(122,90,8);
    write("AI 年鉴",144,121,'650 38px '+sans,paper,"left");
    write(String(year),990,126,'italic bold 64px '+roman,gold,'right');
    if(fiction){
      ctx.fillStyle=gold;ctx.fillRect(411,75,258,64);
      write('演 示 数 据',540,120,'bold 36px '+sans,ink);
    }
    rule(85,162,910);
    write("我和 ChatGPT 有对话的日子",540,259,"bold 56px "+song);
    const str=fmt(days);ctx.font="italic bold 215px "+roman;
    const w=ctx.measureText(str).width, start=(1080-w-108)/2;
    write(str,start,463,ctx.font,gold,"left");
    write("天",start+w+20,452,"bold 81px "+song,gold,"left");
    ctx.save();ctx.globalCompositeOperation="screen";
    const side=plain?716:654;
    ctx.drawImage(illustration,(1080-side)/2,479,side,side);
    ctx.restore();
    cross(137,735,16);cross(124,766,6);cross(909,960,16);cross(956,633,8);
    if(!plain){
      rule(85,1148,910);
      [[chats,"段对话"],[messages,"条消息"],[streak,"最长连续天数"]].forEach(([value,label],i)=>{
        const x=235+305*i;
        write(fmt(value),x,1256,"bold 91px "+roman,gold,"center",265);
        write(label,x,1328,"500 37px "+sans);
        if(i>0)rule(x-152,1203,2,113);
      });
    }else{
      rule(85,1226,910);
      write("下一页，继续好奇。",540,1335,"bold 54px "+song);
    }
    return canvas.toDataURL("image/png");
  }
  function setupCard(y){
    stage.innerHTML=`
      <div class="poster"><img id="preview" alt="分享卡预览"></div>
      <div class="customize">
        <div class="chapter-no"><i>${icon("spark")}</i>07 &nbsp;/&nbsp; 07 <span></span> 年度分享卡</div>
        <h1>留一张，给这一年。</h1>
        <div class="choice" role="group" aria-label="选择卡片内容">
          <button data-content="full">年度汇总</button><button data-content="days">仅活跃天数</button>
        </div>
        <div class="swatches" role="group" aria-label="选择分享卡配色">
          ${colors.map(([name,col],i)=>`<button style="--swatch:${col}" aria-label="${name}" title="${name}" data-color="${i}"></button>`).join("")}
          <span class="swatch-name"></span>
        </div>
        <button id="download-card" disabled><i>${icon("download")}</i>保存分享卡</button>
        <p class="safety" role="status"></p>
      </div>`;
    const preview=$("#preview"),save=$("#download-card"),safety=$(".safety");
    async function repaint(){
      const v=++version;
      const plain=minimal, theme=tint;
      const data={year:y.year,days:y.active,fiction:demo,plain,theme};
      if(!plain) Object.assign(data,{chats:y.chats,messages:y.messages,streak:y.streak});
      save.disabled=true;safety.textContent="正在本地绘制…";
      stage.querySelectorAll("[data-color]").forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.color===theme)));
      stage.querySelectorAll("[data-content]").forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.content==="days")===plain)));
      $(".swatch-name").textContent=colors[theme][0];
      try{
        const picture=art[plain?1:0];
        if(!picture.complete||!picture.naturalWidth)await picture.decode();
        await document.fonts.ready;
        if(v!==version)return;
        const url=paintCard(data,picture);
        preview.src=url;
        preview.alt=(data.fiction?"演示数据，":"")+y.year+" 年，活跃 "+y.active+" 天"+(plain?"":"，"+fmt(y.chats)+" 段对话，"+fmt(y.messages)+" 条消息，最长连续活跃 "+y.streak+" 天");
        safety.textContent="仅保存到本机，不会自动发布。";
        save.disabled=false;
        save.onclick=()=>{
          const link=document.createElement("a");
          link.download="AI年鉴-"+data.year+(data.fiction?"-演示数据":"")+(plain?"-活跃天数":"-年度汇总")+".png";
          link.href=url;document.body.appendChild(link);link.click();link.remove();
          safety.textContent="若未下载，可长按或右键保存图片。";
        };
      }catch(e){
        if(v===version){preview.removeAttribute("src");safety.textContent="本次未能绘制卡片，请重新选择配色，或用新版浏览器打开。";}
      }
    }
    stage.querySelectorAll("[data-color]").forEach(b=>b.onclick=()=>{tint=+b.dataset.color;repaint();});
    stage.querySelectorAll("[data-content]").forEach(b=>b.onclick=()=>{minimal=b.dataset.content==="days";repaint();});
    repaint();
  }
  return {clear,mirrorYear,start};
})();
