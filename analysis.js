"use strict";

// Kept self-contained so it can run in a worker even when opened via file://.
function reviewEngine() {
  const record = v => !!v && typeof v === "object" && !Array.isArray(v);
  const hasId = v => typeof v === "string" && v.trim().length > 0;
  function dateOf(raw) {
    if (raw == null || (typeof raw !== "string" && typeof raw !== "number")) return null;
    if (typeof raw === "string") raw = raw.trim();
    let d;
    if (typeof raw === "number" || /^\d+(\.\d+)?$/.test(raw)) {
      const n = Number(raw);
      d = new Date(n >= 1e11 ? n : n * 1000);
    } else {
      const parts = /^(\d{4})-(\d\d)-(\d\d)T\d\d:\d\d/.exec(raw);
      if (!parts || +parts[3] < 1 || +parts[3] > new Date(Date.UTC(+parts[1], +parts[2], 0)).getUTCDate()) return null;
      d = new Date(raw);
    }
    return d.getFullYear() >= 2022 && d.getFullYear() <= 9999 ? d : null;
  }

  // Only created on an explicit request. No text enters the yearly aggregate.
  function reader(request) {
    const capsule=request.mode==="capsule";
    let first=null,last=null,count=0,all=0,missingTime=0;
    const lexicon=["Python","JavaScript","TypeScript","Rust","React","SQL","Excel","LaTeX","Markdown","Docker","GitHub","Linux","SwiftUI","Pandas","NumPy","PowerPoint","Photoshop","Figma","Blender","RStudio","机器学习","深度学习","神经网络","数据分析","统计学","数据可视化","编程","算法","微积分","概率论","线性代数","经济学","物理学","天文学","人工智能","英语","法语","日语","西班牙语","德语","翻译","写作","论文","文献","简历","面试","阅读","诗歌","小说","摄影","音乐","钢琴","吉他","绘画","设计","旅行","旅游","美食","食谱","园艺","跑步","徒步","游泳","骑行","健身","瑜伽","电影","咖啡","烘焙","游戏","数学","历史","地理","教育","教学","教案","英文","古诗"];
    const norm=new Map(lexicon.map(w=>[w.toLowerCase(),w]));
    const match=new RegExp(lexicon.map(w=>/^[A-Za-z]/.test(w)?"\\b"+w+"\\b":w).join("|"),"gi");
    const hits=new Map();
    function textOf(msg){
      const c=msg.content;
      if(!c||!["text","multimodal_text",undefined].includes(c.content_type))return "";
      const parts=Array.isArray(c.parts)?c.parts:[c.text];
      return parts.map(p=>typeof p==="string"?p:(p?.content_type==="text"&&typeof p.text==="string"?p.text:"")).filter(p=>p.trim()).join("\n").trim();
    }
    function capture(msg,date,key,day) {
      if(!date) {missingTime++;return;}
      if(date.getFullYear()!==request.year)return;
      all++;
      if(capsule){
        const at=date.getTime();
        if(first&&at>first.at&&at<last.at)return;
        const entry=()=>{const s=textOf(msg);return {at,text:s.slice(0,12000),cut:s.length>12000,tied:false};};
        if(!first||at<first.at)first=entry();
        else if(at===first.at)first.tied=true;
        if(!last||at>=last.at){
          const tied=last?.at===at;last=entry();last.tied=tied;
        }
      }else if(key){
        const s=textOf(msg);
        if(!s)return;
        count++;
        for(const m of s.matchAll(match)){
          const word=norm.get(m[0].toLowerCase());
          if(!word)continue;
          if(!hits.has(word))hits.set(word,{chats:new Set(),days:new Set()});
          const t=hits.get(word);t.chats.add(key);t.days.add(day);
        }
      }
    }
    function finish(){
      if(capsule)return {first,last:all===1?null:last,all,missingTime};
      const words=Array.from(hits,([word,h])=>({word,chats:h.chats.size,days:h.days.size}))
        .filter(h=>h.chats>=3&&h.days>=2).sort((a,b)=>b.chats-a.chats||b.days-a.days||a.word.localeCompare(b.word,"zh-CN")).slice(0,6);
      return {words,count,all,missingTime};
    }
    return {capture,finish};
  }

  function accumulator(request=null) {
    const local=request?reader(request):null;
    const years = {};
    const seenChats = new Map();
    const issues = {invalid:0, unknown:0, undated:0, duplicates:0, noId:0};
    let total = 0, valid = 0, users = 0;
    function add(chat) {
      total++;
      if (!record(chat) || !record(chat.mapping)) { issues.invalid++; return; }
      valid++;
      const id = [chat.conversation_id,chat.id].find(hasId);
      if (!id) issues.noId++;
      // Keep only identifiers and counters. Two snapshots may have overlapping messages.
      let tracked = seenChats.get(id);
      if (!tracked) {
        tracked = {messages:new Set(), months:new Set(), years:new Map()};
        if (id) seenChats.set(id, tracked);
      }
      for (const key in chat.mapping) {
        if (!Object.hasOwn(chat.mapping,key)) continue;
        const node = chat.mapping[key];
        if (!record(node) || !Object.hasOwn(node,"message")) {issues.unknown++;continue;}
        const msg = node.message;
        if (msg === null) continue; // empty root
        if (!record(msg) || typeof msg.author?.role !== "string" || !msg.author.role.trim()) {issues.unknown++; continue;}
        if (msg.author.role !== "user" || msg.metadata?.is_visually_hidden_from_conversation === true ||
          ["user_editable_context","model_editable_context"].includes(msg.content?.content_type) ||
          msg.metadata?.is_user_system_message === true) continue;
        const msgId = [msg.id,node.id,key].find(hasId);
        if (msgId && tracked.messages.has(msgId)) {issues.duplicates++; continue;}
        const date = dateOf(msg.create_time);
        if (!date) {issues.undated++;local?.capture(msg,null);continue;}
        if (msgId) tracked.messages.add(msgId);
        users++;
        const year = date.getFullYear(), month = date.getMonth(), hour = date.getHours();
        const day = Math.round((Date.UTC(year,month,date.getDate()) - Date.UTC(year,0,1))/86400000);
        if(local){local.capture(msg,date,id,day);continue;}
        const y = years[year] ||= {year, messages:0, chats:0, multiline:0, revisited:0, mostDays:0, mostMessages:0, hours:Array(24).fill(0),
          days:Array((Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000).fill(0),
          months:Array.from({length:12},()=>({messages:0,chats:0,days:0}))};
        const m = y.months[month];
        let thread = tracked.years.get(year);
        if (!thread) {
          thread={days:new Set(),count:0};
          tracked.years.set(year,thread);
          y.chats++;
        }
        if (++thread.count===2) y.multiline++;
        if (!thread.days.has(day)) {
          thread.days.add(day);
          if(thread.days.size===2) y.revisited++;
          y.mostDays=Math.max(y.mostDays,thread.days.size);
        }
        y.mostMessages=Math.max(y.mostMessages,thread.count);
        const ym = year*12+month;
        if (!tracked.months.has(ym)) {tracked.months.add(ym);m.chats++;}
        if (y.days[day]++ === 0) m.days++;
        y.hours[hour]++; y.messages++; m.messages++;
      }
    }
    function finish() {
      if(local)return local.finish();
      for (const y of Object.values(years)) {
        y.active = y.days.filter(Boolean).length;
        y.streak = 0;
        let run=0;
        y.days.forEach((count,i) => {
          run = count ? run+1 : 0;
          if (run>y.streak) {y.streak=run; y.end=i;}
        });
      }
      return {years,issues,total,valid,users};
    }
    return {add,finish};
  }

  // Stream an array of conversations. Parse each element separately so the whole
  // archive, including large embedded images, need not fit into one JS string.
  async function readFile(file,add,progress) {
    const reader = file.stream().getReader();
    const decoder = new TextDecoder("utf-8",{fatal:true});
    let bytes=0, state="start", depth=0, quoted=false, escaped=false, part="";
    const bad = () => {throw Error("syntax");};
    const accept = () => {
      if (!part.trim()) bad();
      let value;
      try { value=JSON.parse(part); } catch (_) {bad();}
      part=""; add(value);
    };
    while (true) {
      const {done,value}=await reader.read();
      let chunk;
      try {chunk=decoder.decode(value,{stream:!done});}catch(_){bad();}
      let start = state==="item" ? 0 : -1;
      for(let i=0;i<chunk.length;i++) {
        const c=chunk[i];
        if (state!=="item") {
          if (c===" " || c==="\n" || c==="\t" || c==="\r") continue;
          if(state==="start") {
            if(c!=="[") throw Error(c==="{"?"format":"syntax");
            state="first";continue;
          }
          if (state==="end") bad();
          if (state==="first" && c==="]") {state="end";continue;}
          state="item";start=i;
        }
        if(quoted) {
          if (escaped) escaped=false;
          else if(c==="\\") escaped=true;
          else if(c==='"') quoted=false;
        } else if (c==='"') quoted=true;
        else if(c==="{"||c==="[") depth++;
        else if(depth===0 && (c===","||c==="]")) {
          part+=chunk.slice(start,i);accept();start=-1;
          state=c==="]"?"end":"next";
        } else if (c==="}"||c==="]") {if(--depth<0) bad();}
      }
      if (start!==-1) part+=chunk.slice(start);
      if (done) break;
      bytes+=value.byteLength; progress(bytes);
    }
    if(state==="start") throw Error("emptyFile");
    if(state!=="end") bad();
  }
  function demo(request=null) {
    const a=accumulator(request);
    const examples=["怎样把旅行照片整理成一本摄影小册子？","帮我用 Python 绘制一张旅行地图。","这段钢琴旋律可以配什么样的摄影作品？","想把今年的旅行见闻写成短篇，怎样安排写作计划？","我在练习 Python 数据分析，可以从哪些例子入手？","给我一份周末徒步摄影的装备清单。","帮我列一个新年的阅读计划，给写作留出时间。"];
    let seed=1027, item=0;
    function rand(n) {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(n*seed/4294967296);}
    // Fictional activity, deliberately generated through the same counting code.
    for(const year of [2024,2025]) {
      const weights=year===2024?[3,5,2,6,4,7,5,8,6,8,7,9]:[7,5,9,8,6,10,7,8,10,6,11,8];
      weights.forEach((weight,month) => {
        const last=new Date(year,month+1,0).getDate();
        for(let day=1;day<=last;day++) {
          if(rand(13)>=weight+1) continue;
          const n=1+rand(3);
          for(let c=0;c<n;c++) {
            const chat={id:String(++item),mapping:{}};
            const turns=1+rand(weight+2);
            const hour=[0,8,9,10,10,11,13,14,16,18,19,20,21,21,22,23][rand(16)];
            for(let j=0;j<turns;j++) {
              chat.mapping[j]={message:{author:{role:"user"},create_time:new Date(year,month,day,hour,j*3).getTime()/1000}};
            }
            if(request)for(const node of Object.values(chat.mapping)) {
              const at=new Date(node.message.create_time*1000);
              const question=month===0&&day<=2?"怎样用摄影记录今年的第一场日出？":
                month===11&&day>=29?"怎样把这一年的旅行照片做成一本小书？":examples[(item+at.getMinutes())%examples.length];
              node.message.content={content_type:"text",parts:[question]};
            }
            a.add(chat);
          }
        }
      });
    }
    return a.finish();
  }
  async function process(files,notify=()=>{},request=null) {
    const a=accumulator(request);
    let base=0, current=0, last=-1;
    const size=files.reduce((s,f)=>s+f.size,0);
    try {
      for(const file of files) {
        current++;
        if (/\.zip$/i.test(file.name)) throw Error("zip");
        if (!/\.json$/i.test(file.name)) throw Error("type");
        await readFile(file,a.add,n=>{
          const pct=Math.floor((base+n)*100/size);
          if (pct!==last) {last=pct;notify(pct);}
        });
        base+=file.size;
      }
      return a.finish();
    } catch (e) {return {error:e.message,index:current};}
  }
  return {demo,process,accumulator};
}

function reviewWorker() {
  self.onmessage = async event => {
    const {files,request}=event.data;
    const data = await reviewEngine().process(files, progress => self.postMessage({progress}),request);
    self.postMessage({data});
  };
}
if(typeof module!=="undefined") module.exports=reviewEngine;
