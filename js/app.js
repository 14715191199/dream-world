/* Dream World 核心应用：本地存储、路由、各功能页面 */
(function(){
'use strict';
const D=window.DW_DATA, K=window.DW_KNOWLEDGE||[];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fmtDate=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日';};

const DEFAULT={dreams:[],rc:{},rcSettings:{enabled:false,times:5,start:'09:00',end:'21:00',method:'nose',goal:5},
 trainings:[],plans:{},stabilizeLogs:[],explore:{},controlGoals:{},
 affirm:{custom:[],fav:[],tonight:'',experiments:[]},xp:0,daily:{date:'',done:[]},
 read:[],rituals:[],bedtime:{goal:'',text:''},mildGoal:null,imageryLog:[]};
let S;
try{S=Object.assign(JSON.parse(JSON.stringify(DEFAULT)),JSON.parse(localStorage.getItem('dreamworld')||'{}'));}
catch(e){S=JSON.parse(JSON.stringify(DEFAULT));}
function save(){try{localStorage.setItem('dreamworld',JSON.stringify(S));}catch(e){toast('存储空间不足，请导出备份后清理');}}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add('hidden'),2400);}
function gainXP(n,why){S.xp+=n;save();if(why)toast('+'+n+' XP · '+why);}
function levelInfo(){const lv=Math.min(30,Math.floor(Math.sqrt(S.xp/60))+1);const cur=60*(lv-1)*(lv-1),next=lv>=30?cur:60*lv*lv;return{lv,name:D.levels[lv-1],cur,next,pct:lv>=30?100:Math.round((S.xp-cur)/(next-cur)*100)};}
function streak(){const days=new Set();S.dreams.forEach(d=>days.add(d.date));S.trainings.forEach(t=>days.add(t.date));Object.keys(S.rc).forEach(d=>days.add(d));let n=0;const d=new Date();for(;;){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(days.has(k)){n++;d.setDate(d.getDate()-1);}else if(n===0){d.setDate(d.getDate()-1);const k2=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(days.has(k2)){n++;d.setDate(d.getDate()-1);}else break;}else break;}return n;}
function stats(){const rcTotal=Object.values(S.rc).reduce((a,o)=>a+Object.values(o).reduce((x,y)=>x+y,0),0);
 const trainingCount={};S.trainings.forEach(t=>trainingCount[t.type]=(trainingCount[t.type]||0)+1);
 return{dreams:S.dreams,lucid:S.dreams.filter(d=>d.lucid).length,rcTotal,trainingCount,
  exploreDone:Object.keys(S.explore).filter(k=>S.explore[k].status==='done'),
  readKnowledge:S.read.length,rituals:S.rituals.length,favorites:S.dreams.filter(d=>d.fav).length,
  stabilizeLogs:S.stabilizeLogs.length,streak:streak(),
  plan30done:!!(S.plans.p30&&Object.keys(S.plans.p30.done||{}).length>=30)};}
function splitTags(s){return String(s||'').split(/[,，、\s]+/).map(x=>x.trim()).filter(Boolean);}
function freq(items){const m={};items.forEach(x=>{if(x)m[x]=(m[x]||0)+1;});return Object.entries(m).sort((a,b)=>b[1]-a[1]);}

/* 路由 */
let stack=[{page:'home'}];
const TITLES={home:['Dream World','梦境探索与清明梦训练'],diary:['梦境日记','记住每一个梦'],training:['训练中心','觉察 · 清明 · 稳定'],explore:['梦境探索','地图 · 任务 · 知识'],mine:['我的','成长 · 统计 · 数据']};
function go(page,params){stack.push(Object.assign({page},params||{}));render();}
function back(){if(stack.length>1)stack.pop();render();}
function tab(page){stack=[{page}];render();}
function render(){const cur=stack[stack.length-1];const v=$('#view');
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===cur.page||(stack[0].page===t.dataset.tab&&stack.length>1)));
 $('#backBtn').classList.toggle('hidden',stack.length<=1);
 const tt=TITLES[cur.page]||[cur.title||'Dream World',''];
 $('#pageTitle').textContent=tt[0];$('#pageSub').textContent=tt[1]||'';
 const fn=PAGES[cur.page]||PAGES.home;v.innerHTML=fn(cur);window.scrollTo(0,0);
 if(fn.after)fn.after(cur);}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>tab(t.dataset.tab));
$('#backBtn').onclick=back;
$('#quickBtn').onclick=()=>go('quick');
function modal(html){$('#modalCard').innerHTML=html;$('#modal').classList.remove('hidden');}
function closeModal(){$('#modal').classList.add('hidden');}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});

/* 首页 */
function dailyState(){if(S.daily.date!==today()){S.daily={date:today(),done:[]};save();}return S.daily;}
const PAGES={};
PAGES.home=function(){const li=levelInfo(),st=stats(),ds=dailyState();
 const last=[...S.dreams].sort((a,b)=>b.date.localeCompare(a.date))[0];
 const rcToday=Object.values(S.rc[today()]||{}).reduce((a,b)=>a+b,0);
 const goal=S.rcSettings.goal||5;
 const tips=assistantTips();
 return `
 <div class="card gold"><div class="row"><div><div class="muted">${fmtDate(today())}</div>
 <div style="font-size:19px;font-weight:700;margin-top:2px">今晚，做个好梦 🌙</div></div><div class="spacer"></div>
 <div class="center"><div style="font-size:26px">🔥</div><b>${st.streak} 天</b><div class="muted">连续记录</div></div></div>
 <div class="row" style="margin-top:12px"><button class="btn gold" onclick="DW.go('quick')">⚡ 快速记梦</button>
 <button class="btn ghost" onclick="DW.go('dreamEdit',{title:'记录梦境'})">✍️ 完整记录</button>
 <button class="btn ghost" onclick="DW.go('bedtime',{title:'睡前仪式'})">🛏️ 睡前仪式</button></div></div>

 <div class="card"><div class="row"><b>Lv.${li.lv} ${li.name}</b><div class="spacer"></div><span class="muted">${S.xp} XP</span></div>
 <div class="progress"><i style="width:${li.pct}%"></i></div>
 <div class="muted">${li.lv>=30?'已达最高等级':'距离 Lv.'+(li.lv+1)+' 还差 '+(li.next-S.xp)+' XP'} · 游戏等级不代表真实清明梦水平</div></div>

 <h2 class="sec">📋 今日任务 <small>完成得经验</small></h2>
 <div class="card">${D.dailyTasks.map(t=>`<div class="list-item" onclick="DW.toggleDaily('${t.id}',${t.xp})">
   <div class="check ${ds.done.includes(t.id)?'done':''}">✓</div><div><b>${t.icon} ${t.name}</b><small>+${t.xp} XP</small></div></div>`).join('')}</div>

 <h2 class="sec">🎯 今日训练</h2>
 <div class="grid2">
  <button class="tile" onclick="DW.go('rcList',{title:'现实检验'})"><span class="ic">👃</span><b>现实检验</b><small>今日 ${rcToday}/${goal} 次</small></button>
  <button class="tile" onclick="DW.go('guide',{type:'mild',title:'MILD 训练'})"><span class="ic">🎯</span><b>MILD 诱导</b><small>睡前意图练习</small></button>
  <button class="tile" onclick="DW.go('affirm',{title:'梦境暗示'})"><span class="ic">💬</span><b>睡前暗示</b><small>${S.affirm.tonight?esc(S.affirm.tonight.slice(0,18))+'…':'选择今晚的暗示语'}</small></button>
  <button class="tile" onclick="DW.go('imagery',{title:'意象排演'})"><span class="ic">🕊️</span><b>意象排演</b><small>预演梦中场景</small></button>
 </div>
 <div class="card"><div class="row"><b>现实检验进度</b><div class="spacer"></div><span class="muted">${rcToday}/${goal}</span></div>
 <div class="progress"><i style="width:${Math.min(100,rcToday/goal*100)}%"></i></div></div>

 <h2 class="sec">🌙 昨夜梦境</h2>
 ${last?dreamCard(last):'<div class="card center"><span class="big-emoji">🌌</span><p class="muted">还没有梦境记录。醒来后先写几个关键词，<br>梦就不会溜走。</p><br><button class="btn" onclick="DW.go(\'quick\')">记录第一个梦</button></div>'}

 <h2 class="sec">🤖 梦境助手 <small>本地规则推荐</small></h2>
 <div class="card">${tips.map(t=>`<div class="list-item" onclick="DW.go('${t.page}',{title:'${t.title}'})"><div class="ic">${t.icon}</div><div><b>${t.head}</b><small>${t.body}</small></div></div>`).join('')}</div>

 <div class="grid3">
  <div class="card stat"><b>${S.dreams.length}</b><small>累计梦境</small></div>
  <div class="card stat"><b>${st.lucid}</b><small>清明梦</small></div>
  <div class="card stat"><b>${st.rcTotal}</b><small>现实检验</small></div>
 </div>`;};

function dreamCard(d){return `<div class="card dream-item" onclick="DW.go('dreamDetail',{id:'${d.id}',title:'梦境详情'})">
 <h3>${d.fav?'⭐ ':''}${esc(d.title||'无标题的梦')}</h3>
 <div class="meta">${fmtDate(d.date)}${d.wakeTime?' · '+esc(d.wakeTime)+' 醒来':''} · 清晰度 ${d.clarity||'-'}/5 · 完整度 ${d.completeness||'-'}/5</div>
 <div>${d.lucid?'<span class="badge lucid">✨ 清明梦</span>':''}${d.aware?'<span class="badge">👁️ 意识到在做梦</span>':''}${(d.tags||[]).slice(0,4).map(t=>'<span class="badge">'+esc(t)+'</span>').join('')}</div>
 <p style="margin-top:6px">${esc(d.content||(d.keywords||[]).join('、')||'（只有关键词，点开补充）')}</p></div>`;}

function assistantTips(){const st=stats(),tips=[];
 const quick=S.dreams.filter(d=>!d.content&&(d.keywords||[]).length);
 if(quick.length)tips.push({icon:'✍️',head:'补充快速记录',body:'有 '+quick.length+' 个梦只有关键词，趁记忆还在补全它。',page:'diary',title:'梦境日记'});
 const tried=Object.keys(st.trainingCount);
 const untried=['mild','wbtb','wild','ssild'].filter(t=>!tried.includes(t));
 if(untried.length)tips.push({icon:'🎯',head:'试试新训练',body:'你还没试过 '+D.trainings[untried[0]].name+'，今晚可以体验一次。',page:'training',title:'训练中心'});
 const rep=freq(S.dreams.flatMap(d=>d.places||[])).filter(x=>x[1]>=2);
 if(rep.length)tips.push({icon:'📍',head:'重复出现的地点',body:'「'+rep[0][0]+'」已在 '+rep[0][1]+' 个梦中出现，下次留意它。',page:'map',title:'梦境地图'});
 if(!S.affirm.tonight)tips.push({icon:'💬',head:'设定今晚暗示',body:'睡前选一句暗示语，带着意图入睡。',page:'affirm',title:'梦境暗示'});
 if(tips.length<3)tips.push({icon:'📖',head:'读一篇知识',body:'了解梦境记忆的原理，记梦会更完整。',page:'knowledge',title:'知识图书馆'});
 return tips.slice(0,3);}

/* 记梦 */
let diaryFilter={q:'',tag:'',fav:false,view:'list'};
PAGES.diary=function(){const tags=freq(S.dreams.flatMap(d=>d.tags||[])).slice(0,12);
 let list=[...S.dreams].sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0));
 if(diaryFilter.fav)list=list.filter(d=>d.fav);
 if(diaryFilter.tag)list=list.filter(d=>(d.tags||[]).includes(diaryFilter.tag));
 if(diaryFilter.q){const q=diaryFilter.q.toLowerCase();list=list.filter(d=>JSON.stringify(d).toLowerCase().includes(q));}
 return `<div class="row"><button class="btn gold" onclick="DW.go('quick')">⚡ 快速记梦</button>
 <button class="btn" onclick="DW.go('dreamEdit',{title:'记录梦境'})">✍️ 完整记录</button>
 <button class="btn ghost" onclick="DW.go('calendar',{title:'梦境日历'})">📅 日历</button></div>
 <div class="card"><input type="text" id="dq" placeholder="🔍 搜索梦境内容、人物、地点…" value="${esc(diaryFilter.q)}" oninput="DW.diarySearch(this.value)">
 <div style="margin-top:10px"><span class="chip ${diaryFilter.fav?'on':''}" onclick="DW.diaryFav()">⭐ 收藏</span>
 ${tags.map(t=>`<span class="chip ${diaryFilter.tag===t[0]?'on':''}" onclick="DW.diaryTag('${esc(t[0])}')">${esc(t[0])} ${t[1]}</span>`).join('')}</div></div>
 <h2 class="sec">🕰️ 梦境时间线 <small>${list.length} 个梦境</small></h2>
 ${list.length?list.map(dreamCard).join(''):'<div class="card center"><span class="big-emoji">🌌</span><p class="muted">没有符合条件的梦境。</p></div>'}
 <div class="card"><b>🔁 重复元素分析</b><p class="muted" style="margin:6px 0">基于本地标签统计，识别反复出现的人物、地点、物品、事件、情绪与主题。</p>
 <button class="btn ghost small" onclick="DW.go('repeat',{title:'重复元素'})">查看分析</button></div>`;};

PAGES.quick=function(){return `<div class="card gold center"><span class="big-emoji">⚡</span>
 <h2>快速记梦</h2><p class="muted">刚醒来先抓住关键词，之后再补全。<br>例如：森林、河流、陌生人、飞行、学校、追逐</p></div>
 <div class="card"><label class="f">关键词（空格或逗号分隔）</label>
 <input type="text" id="qk" placeholder="森林 河流 飞行" autofocus>
 <label class="f">一句话印象（可选）</label><input type="text" id="qt" placeholder="例如：在发光的森林里飞">
 <label class="f">梦境正文（长文，可选）<span class="muted" id="q_wordcount"></span></label>
 <textarea id="qc" class="longtext" rows="12" placeholder="趁还记得，像写小说一样完整描写这个梦：开头在哪里、看见了什么、谁出现了、发生了什么、你的感受…写得越长记得越牢。" oninput="document.getElementById('q_wordcount').textContent=' · '+this.value.replace(/\\s/g,'').length+' 字'"></textarea>
 <div class="row" style="margin-top:14px"><button class="btn gold" onclick="DW.saveQuick()">保存梦境</button>
 <button class="btn ghost" id="voiceBtn" onclick="DW.voice('qc')">🎙️ 语音输入正文</button></div>
 <p class="muted" style="margin-top:10px">语音输入取决于设备浏览器支持；不支持时会提示。</p></div>`;};

const EMOTIONS=['喜悦','平静','好奇','兴奋','紧张','恐惧','悲伤','愤怒','惊奇','怀念','自由','困惑'];
PAGES.dreamEdit=function(p){const d=p.id?S.dreams.find(x=>x.id===p.id):null;const v=d||{date:today(),clarity:3,completeness:3,emotions:[],tags:[],people:[],places:[],items:[],events:[]};
 return `<div class="card">
 <label class="f">梦境标题</label><input type="text" id="f_title" value="${esc(v.title||'')}" placeholder="给这个梦起个名字">
 <div class="grid2"><div><label class="f">日期</label><input type="date" id="f_date" value="${v.date||today()}"></div>
 <div><label class="f">醒来时间</label><input type="time" id="f_wake" value="${esc(v.wakeTime||'')}"></div></div>
 <label class="f">梦境正文（长文）<span class="muted" id="f_wordcount"></span></label>
 <textarea id="f_content" class="longtext" rows="16" placeholder="像写小说一样，完整描写这个梦：\n\n开头在哪里、看见了什么、谁出现了、发生了什么转折、你的感受、梦是怎么结束的…\n\n不用管文笔，先把细节都写下来，写得越长，记得越牢。" oninput="DW.wordCount()">${esc(v.content||'')}</textarea>
 <div class="row"><button class="btn ghost small" onclick="DW.voice('f_content')">🎙️ 语音输入</button>
 <button class="btn ghost small" onclick="DW.fullWrite()">⛶ 全屏写作</button>
 <button class="btn ghost small" onclick="DW.insertPara()">＋ 新段落</button></div>
 <p class="muted" style="margin-top:6px">正文支持长文分段，边写边自动暂存草稿，不怕手滑丢失。</p>
 <script>setTimeout(()=>DW.wordCount(),50)</script>
 <label class="f">关键词</label><input type="text" id="f_keywords" value="${esc((v.keywords||[]).join(' '))}" placeholder="森林 河流 飞行">
 <div class="grid2"><div><label class="f">人物</label><input type="text" id="f_people" value="${esc((v.people||[]).join(' '))}"></div>
 <div><label class="f">地点</label><input type="text" id="f_places" value="${esc((v.places||[]).join(' '))}"></div>
 <div><label class="f">物品</label><input type="text" id="f_items" value="${esc((v.items||[]).join(' '))}"></div>
 <div><label class="f">事件</label><input type="text" id="f_events" value="${esc((v.events||[]).join(' '))}"></div></div>
 <label class="f">颜色</label><input type="text" id="f_colors" value="${esc(v.colors||'')}" placeholder="例如：深蓝、金色">
 <label class="f">环境氛围</label><input type="text" id="f_env" value="${esc(v.env||'')}" placeholder="例如：夜晚、雾气、安静">
 <label class="f">情绪（可多选）</label><div id="f_emotions">${EMOTIONS.map(e=>`<span class="chip ${(v.emotions||[]).includes(e)?'on':''}" data-e="${e}" onclick="this.classList.toggle('on')">${e}</span>`).join('')}</div>
 <label class="f">标签</label><input type="text" id="f_tags" value="${esc((v.tags||[]).join(' '))}" placeholder="飞行 学校 追逐">
 <label class="f">清晰程度 <span id="clarityVal">${v.clarity||3}</span>/5</label>
 <input type="range" id="f_clarity" min="1" max="5" value="${v.clarity||3}" oninput="document.getElementById('clarityVal').textContent=this.value">
 <label class="f">记忆完整程度 <span id="compVal">${v.completeness||3}</span>/5</label>
 <input type="range" id="f_comp" min="1" max="5" value="${v.completeness||3}" oninput="document.getElementById('compVal').textContent=this.value">
 <div class="list-item"><div><b>意识到自己在做梦</b><small>梦中曾觉察这是梦</small></div><div class="spacer"></div>
 <label class="switch"><input type="checkbox" id="f_aware" ${v.aware?'checked':''}><i></i></label></div>
 <div class="list-item"><div><b>清明梦体验</b><small>意识清醒并能主动探索</small></div><div class="spacer"></div>
 <label class="switch"><input type="checkbox" id="f_lucid" ${v.lucid?'checked':''}><i></i></label></div>
 <button class="btn gold block" onclick="DW.saveDream('${p.id||''}')">保存梦境</button></div>`;};

PAGES.dreamDetail=function(p){const d=S.dreams.find(x=>x.id===p.id);if(!d)return '<div class="card">梦境不存在</div>';
 const row=(k,v)=>v?`<div class="list-item"><div><small>${k}</small><b>${esc(v)}</b></div></div>`:'';
 return `<div class="card gold"><h2 style="font-size:21px">${esc(d.title||'无标题的梦')}</h2>
 <p class="muted" style="margin-top:4px">${fmtDate(d.date)}${d.wakeTime?' · '+esc(d.wakeTime)+' 醒来':''}</p>
 <div style="margin-top:8px">${d.lucid?'<span class="badge lucid">✨ 清明梦</span>':''}${d.aware?'<span class="badge">👁️ 意识到在做梦</span>':''}${(d.tags||[]).map(t=>'<span class="badge">'+esc(t)+'</span>').join('')}</div></div>
 <div class="card"><div class="article"><p>${esc(d.content||'（尚未补全内容）').replace(/\n/g,'<br>')}</p></div>
 ${d.keywords&&d.keywords.length?'<p class="muted">关键词：'+d.keywords.map(esc).join('、')+'</p>':''}</div>
 <div class="card">${row('人物',(d.people||[]).join('、'))}${row('地点',(d.places||[]).join('、'))}${row('物品',(d.items||[]).join('、'))}${row('事件',(d.events||[]).join('、'))}${row('情绪',(d.emotions||[]).join('、'))}${row('颜色',d.colors)}${row('环境',d.env)}${row('清晰程度',(d.clarity||'-')+'/5')}${row('记忆完整度',(d.completeness||'-')+'/5')}</div>
 <div class="row"><button class="btn" onclick="DW.go('dreamEdit',{id:'${d.id}',title:'编辑梦境'})">✏️ 编辑</button>
 <button class="btn ghost" onclick="DW.toggleFav('${d.id}')">${d.fav?'⭐ 已收藏':'☆ 收藏'}</button>
 <button class="btn danger" onclick="DW.delDream('${d.id}')">删除</button></div>`;};

let calMonth=new Date();calMonth.setDate(1);
PAGES.calendar=function(){const y=calMonth.getFullYear(),m=calMonth.getMonth();
 const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 const byDate={};S.dreams.forEach(d=>{(byDate[d.date]=byDate[d.date]||[]).push(d);});
 let cells=['日','一','二','三','四','五','六'].map(d=>`<div class="dow">${d}</div>`).join('');
 for(let i=0;i<first;i++)cells+='<div></div>';
 for(let d=1;d<=days;d++){const k=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  const list=byDate[k]||[];const lucid=list.some(x=>x.lucid);
  cells+=`<div class="day ${list.length?'has':''} ${lucid?'lucid':''} ${k===today()?'today':''}" onclick="DW.calDay('${k}')">${d}${list.length?'<small>'+list.length+' 梦</small>':''}</div>`;}
 const monthDreams=S.dreams.filter(d=>d.date&&d.date.startsWith(y+'-'+String(m+1).padStart(2,'0')));
 const weekAgo=new Date();weekAgo.setDate(weekAgo.getDate()-6);
 const weekDreams=S.dreams.filter(d=>new Date(d.date)>=weekAgo);
 return `<div class="card"><div class="row"><button class="btn ghost small" onclick="DW.calMove(-1)">‹ 上月</button>
 <div class="spacer center"><b>${y} 年 ${m+1} 月</b></div>
 <button class="btn ghost small" onclick="DW.calMove(1)">下月 ›</button></div>
 <div class="cal" style="margin-top:12px">${cells}</div>
 <p class="muted" style="margin-top:10px">紫色=有梦境记录，金色=含清明梦。点击日期查看当天梦境。</p></div>
 <div class="grid2"><div class="card stat"><b>${weekDreams.length}</b><small>近 7 天梦境</small></div>
 <div class="card stat"><b>${monthDreams.length}</b><small>本月梦境</small></div></div>
 <div id="calDayList"></div>`;};

PAGES.repeat=function(){const cats=[['地点','places'],['人物','people'],['物品','items'],['事件','events'],['标签/主题','tags']];
 const emo=freq(S.dreams.flatMap(d=>d.emotions||[]));
 return `<div class="card"><p class="muted">基于本地标签与关键词统计（非 AI 分析）。出现次数越多，越可能是你的梦境信号——下次在梦中遇到它时，记得做现实检验。你可以在编辑梦境时手动修正这些元素。</p></div>`+
 cats.map(c=>{const f=freq(S.dreams.flatMap(d=>d[c[1]]||[])).filter(x=>x[1]>=1).slice(0,10);
  return `<h2 class="sec">📍 重复${c[0]}</h2><div class="card">${f.length?f.map(x=>`<div class="list-item"><div><b>${esc(x[0])}</b></div><div class="spacer"></div><span class="badge ${x[1]>=3?'lucid':''}">${x[1]} 次</span></div>`).join(''):'<p class="muted">暂无数据，记录梦境时填写'+c[0]+'即可统计。</p>'}</div>`;}).join('')+
 `<h2 class="sec">💗 重复情绪</h2><div class="card">${emo.length?emo.map(x=>`<div class="list-item"><div><b>${esc(x[0])}</b></div><div class="spacer"></div><span class="badge">${x[1]} 次</span></div>`).join(''):'<p class="muted">暂无情绪数据。</p>'}</div>`;};

/* 训练 */
PAGES.training=function(){const rcToday=Object.values(S.rc[today()]||{}).reduce((a,b)=>a+b,0);
 return `<div class="card gold"><b>训练闭环</b><p class="muted" style="margin-top:4px">记住梦 → 认识信号 → 白天觉察 → 睡前意图 → 梦中稳定与探索。每一步都为下一步打基础。</p></div>
 <h2 class="sec">👃 现实检验 <small>今日 ${rcToday} 次</small></h2>
 <div class="grid2">${D.realityChecks.map(r=>`<button class="tile" onclick="DW.go('rc',{id:'${r.id}',title:'${r.name}'})"><span class="ic">${r.icon}</span><b>${r.name}</b><small>累计 ${Object.values(S.rc).reduce((a,o)=>a+(o[r.id]||0),0)} 次</small></button>`).join('')}
 <button class="tile" onclick="DW.go('rcSettings',{title:'提醒设置'})"><span class="ic">🔔</span><b>提醒设置</b><small>${S.rcSettings.enabled?'已开启 · 每日目标 '+S.rcSettings.goal+' 次':'未开启'}</small></button></div>
 <h2 class="sec">🎯 清明梦诱导</h2>
 <div class="grid2">${Object.entries(D.trainings).map(([k,t])=>`<button class="tile" onclick="DW.go('guide',{type:'${k}',title:'${t.name}'})"><span class="ic">${t.icon}</span><b>${t.name}</b><small>已练习 ${S.trainings.filter(x=>x.type===k).length} 次</small></button>`).join('')}</div>
 <h2 class="sec">🕊️ 意象与计划</h2>
 <div class="grid2">
 <button class="tile" onclick="DW.go('imagery',{title:'意象排演'})"><span class="ic">🎬</span><b>睡前意象排演</b><small>预演希望实现的梦境场景</small></button>
 <button class="tile" onclick="DW.go('plans',{title:'训练计划'})"><span class="ic">📅</span><b>训练计划</b><small>7 / 14 / 21 / 30 日</small></button>
 <button class="tile" onclick="DW.go('stabilize',{title:'梦境稳定'})"><span class="ic">🙌</span><b>梦境稳定</b><small>让清明梦持续更久</small></button>
 <button class="tile" onclick="DW.go('affirm',{title:'梦境暗示'})"><span class="ic">💬</span><b>暗示中心</b><small>暗示语库与倒计时</small></button></div>`;};

PAGES.rcList=PAGES.training;
PAGES.rc=function(p){const r=D.realityChecks.find(x=>x.id===p.id);
 const todayN=(S.rc[today()]||{})[r.id]||0;
 const total=Object.values(S.rc).reduce((a,o)=>a+(o[r.id]||0),0);
 const last7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.toISOString().slice(0,10);last7.push((S.rc[k]||{})[r.id]||0);}
 return `<div class="card center"><span class="big-emoji">${r.icon}</span><h2>${r.name}</h2>
 <p class="muted" style="text-align:left;margin-top:8px"><b>原理：</b>${r.principle}</p></div>
 <div class="card"><b>训练步骤</b>${r.steps.map((s,i)=>`<div class="list-item"><div class="ic">${i+1}</div><div>${s}</div></div>`).join('')}
 <p class="muted" style="margin-top:8px">⚠️ ${r.safety}</p></div>
 <div class="grid3"><div class="card stat"><b>${todayN}</b><small>今日次数</small></div>
 <div class="card stat"><b>${total}</b><small>累计次数</small></div>
 <div class="card stat"><b>${last7.reduce((a,b)=>a+b,0)}</b><small>近7天</small></div></div>
 <button class="btn gold block" onclick="DW.doRC('${r.id}')">✓ 我完成了这次检验</button>
 <div class="card"><b>训练建议</b><p class="muted" style="margin-top:4px">把检验和日常锚点绑定：开门、看手机、喝水时各做一次，并真心问自己“我在做梦吗”。认真程度比次数更重要。</p></div>`;};

PAGES.rcSettings=function(){const s=S.rcSettings;
 return `<div class="card"><div class="list-item"><div><b>开启提醒</b><small>在设定时间段内温和提醒（应用内）</small></div><div class="spacer"></div>
 <label class="switch"><input type="checkbox" id="rs_enabled" ${s.enabled?'checked':''}><i></i></label></div>
 <label class="f">每日提醒次数</label><input type="number" id="rs_times" min="1" max="20" value="${s.times}">
 <div class="grid2"><div><label class="f">开始时间</label><input type="time" id="rs_start" value="${s.start}"></div>
 <div><label class="f">结束时间</label><input type="time" id="rs_end" value="${s.end}"></div></div>
 <label class="f">默认检验方式</label><select id="rs_method">${D.realityChecks.map(r=>`<option value="${r.id}" ${s.method===r.id?'selected':''}>${r.icon} ${r.name}</option>`).join('')}</select>
 <label class="f">每日完成目标</label><input type="number" id="rs_goal" min="1" max="30" value="${s.goal}">
 <p class="muted" style="margin-top:10px">建议从每天 3–5 次开始，不要过于频繁以免影响日常生活。提醒间隔约 ${s.times>1?'按时间段均分':'—'}。</p>
 <button class="btn gold block" onclick="DW.saveRCSettings()">保存设置</button></div>`;};

let guideStep=0;
PAGES.guide=function(p){const t=D.trainings[p.type];guideStep=Math.min(guideStep,t.steps.length-1);
 const s=t.steps[guideStep];
 return `<div class="card"><div class="row"><span style="font-size:34px">${t.icon}</span><div><b style="font-size:18px">${t.name}</b><div class="muted">${t.en}</div></div></div>
 <p class="muted" style="margin-top:10px">${t.intro}</p></div>
 <div class="card gold center"><div class="muted">第 ${guideStep+1} / ${t.steps.length} 步</div>
 <h2 style="margin:10px 0">${s.t}</h2><p style="line-height:1.8">${s.d}</p>
 <div class="step-dots">${t.steps.map((_,i)=>`<i class="${i===guideStep?'on':''}"></i>`).join('')}</div>
 ${p.type==='ssild'&&guideStep===3?`<label class="f">练习轮次</label><input type="number" id="ssildRounds" value="4" min="1" max="12">
 <div class="timer" id="ssildTimer">--</div><button class="btn ghost" onclick="DW.ssildTimer()">▶ 开始感官循环计时</button>`:''}
 ${p.type==='mild'&&guideStep===5?`<label class="f">今晚的训练目标</label><input type="text" id="mildGoal" placeholder="例如：看到学校就意识到在做梦" value="${esc(S.mildGoal||'')}">`:''}
 ${p.type==='wbtb'&&guideStep===1?`<label class="f">自定义清醒时长（分钟）</label><input type="number" id="wbtbMin" value="20" min="5" max="60">`:''}
 <div class="row" style="justify-content:center;margin-top:16px">
 ${guideStep>0?`<button class="btn ghost" onclick="DW.guideMove(-1,'${p.type}')">上一步</button>`:''}
 ${guideStep<t.steps.length-1?`<button class="btn gold" onclick="DW.guideMove(1,'${p.type}')">下一步</button>`
 :`<button class="btn gold" onclick="DW.finishGuide('${p.type}')">✓ 完成训练</button>`}</div></div>
 <div class="card"><b>次日记录</b><p class="muted" style="margin-top:4px">明天醒来后记录实际体验：是否记得梦、是否意识到做梦、感受如何。无论结果如何，都是有效数据。</p>
 <button class="btn ghost small" onclick="DW.go('dreamEdit',{title:'记录梦境'})">记录昨夜体验</button></div>`;};

PAGES.imagery=function(){return `<div class="card"><p class="muted">选择一个希望在梦中实现的场景，睡前闭眼跟随文字引导排演一遍，并把意图带进睡眠。</p></div>
 <div class="grid2">${D.imageryScenes.map(s=>`<button class="tile" onclick="DW.imageryDetail('${s.id}')"><span class="ic">${s.icon}</span><b>${s.name}</b></button>`).join('')}</div>
 <div id="imageryBox"></div>`;};

PAGES.plans=function(){return D.plans.map(pl=>{const st=S.plans[pl.id];const done=st?Object.keys(st.done||{}).length:0;
 return `<div class="card dream-item" onclick="DW.go('planDetail',{id:'${pl.id}',title:'${pl.name}'})">
 <div class="row"><b style="font-size:17px">📅 ${pl.name}</b><div class="spacer"></div><span class="badge">${done}/${pl.days} 天</span></div>
 <p class="muted" style="margin-top:6px">${pl.desc}</p>
 <div class="progress"><i style="width:${done/pl.days*100}%"></i></div></div>`;}).join('')+
 `<div class="card"><p class="muted">计划可自由选择，不必每天完成所有项目；中断后从当前进度继续即可。</p></div>`;};

PAGES.planDetail=function(p){const pl=D.plans.find(x=>x.id===p.id);const st=S.plans[pl.id]||{done:{}};
 const done=Object.keys(st.done).length;
 return `<div class="card gold"><b style="font-size:18px">${pl.name}</b><p class="muted" style="margin-top:4px">${pl.desc}</p>
 <div class="progress"><i style="width:${done/pl.days*100}%"></i></div>
 <div class="muted">已完成 ${done}/${pl.days} 天 · 完成率 ${Math.round(done/pl.days*100)}%</div>
 ${!S.plans[pl.id]?`<button class="btn gold" style="margin-top:10px" onclick="DW.startPlan('${pl.id}')">开始这个计划</button>`:''}</div>
 <div class="card">${pl.tasks.map((t,i)=>`<div class="list-item" onclick="DW.togglePlanDay('${pl.id}',${i})">
 <div class="check ${st.done[i]?'done':''}">✓</div><div><b>第 ${i+1} 天</b><small>${t}</small></div></div>`).join('')}</div>
 ${done>=pl.days?'<div class="card gold center"><span class="big-emoji">🏆</span><b>计划完成！</b><p class="muted">回顾这段时间的梦境记录，看看记忆与觉察的变化。</p></div>':''}`;};

PAGES.stabilize=function(){const counts={};S.stabilizeLogs.forEach(l=>counts[l.method]=(counts[l.method]||0)+1);
 return `<div class="card"><p class="muted">意识到做梦后，兴奋或紧张容易让人醒来。稳定技术的核心是把注意力锚定在梦境感官上。没有哪种方法保证有效，记录自己的体验差异最重要。</p></div>
 <div class="grid2">${D.stabilize.map(s=>`<button class="tile" onclick="DW.go('stabilizeDetail',{id:'${s.id}',title:'${s.name}'})"><span class="ic">${s.icon}</span><b>${s.name}</b><small>已记录 ${counts[s.id]||0} 次</small></button>`).join('')}</div>
 <h2 class="sec">📝 稳定记录</h2>
 <div class="card"><label class="f">使用的方法</label><select id="st_method">${D.stabilize.map(s=>`<option value="${s.id}">${s.icon} ${s.name}</option>`).join('')}</select>
 <div class="list-item"><div><b>梦境成功稳定</b></div><div class="spacer"></div><label class="switch"><input type="checkbox" id="st_ok"><i></i></label></div>
 <div class="list-item"><div><b>出现画面模糊</b></div><div class="spacer"></div><label class="switch"><input type="checkbox" id="st_blur"><i></i></label></div>
 <div class="list-item"><div><b>有即将醒来的感觉</b></div><div class="spacer"></div><label class="switch"><input type="checkbox" id="st_wake"><i></i></label></div>
 <label class="f">梦境持续情况 / 备注</label><input type="text" id="st_note" placeholder="例如：稳定后又探索了约几分钟">
 <button class="btn gold block" onclick="DW.saveStabilize()">保存记录</button></div>
 ${S.stabilizeLogs.length?`<div class="card"><b>个人效果统计</b>${D.stabilize.map(s=>{const logs=S.stabilizeLogs.filter(l=>l.method===s.id);if(!logs.length)return'';const ok=logs.filter(l=>l.ok).length;return `<div class="list-item"><div>${s.icon} ${s.name}</div><div class="spacer"></div><span class="badge">${ok}/${logs.length} 次稳定</span></div>`;}).join('')}</div>`:''}`;};

PAGES.stabilizeDetail=function(p){const s=D.stabilize.find(x=>x.id===p.id);
 return `<div class="card center"><span class="big-emoji">${s.icon}</span><h2>${s.name}</h2>
 <p style="text-align:left;line-height:1.8;margin-top:10px">${s.desc}</p></div>
 <div class="card"><b>练习步骤（清醒时意象排演）</b>${s.steps.map((x,i)=>`<div class="list-item"><div class="ic">${i+1}</div><div>${x}</div></div>`).join('')}</div>
 <button class="btn gold block" onclick="DW.go('stabilize',{title:'梦境稳定'})">去记录一次练习</button>`;};

/* 探索 */
PAGES.explore=function(){const done=Object.values(S.explore).filter(e=>e.status==='done').length;
 return `<div class="grid2">
 <button class="tile" onclick="DW.go('map',{title:'梦境地图'})"><span class="ic">🗺️</span><b>梦境地图</b><small>元素关联网络</small></button>
 <button class="tile" onclick="DW.go('knowledge',{title:'知识图书馆'})"><span class="ic">📚</span><b>知识图书馆</b><small>${K.length} 篇梦境知识</small></button>
 <button class="tile" onclick="DW.go('controlList',{title:'梦境控制'})"><span class="ic">🌌</span><b>梦境控制</b><small>飞行 · 场景 · 召唤</small></button>
 <button class="tile" onclick="DW.go('bedtime',{title:'睡前仪式'})"><span class="ic">🛏️</span><b>睡前中心</b><small>仪式 · 呼吸 · 倒计时</small></button></div>
 <h2 class="sec">🧭 自由探索任务 <small>已完成 ${done}/${D.exploreTasks.length}</small></h2>
 <div class="card">${D.exploreTasks.map(t=>{const e=S.explore[t.id]||{};
  return `<div class="list-item"><div class="ic">${t.icon}</div><div style="flex:1"><b>${t.name}</b><small>${t.desc}${e.report?'<br>📝 '+esc(e.report):''}</small></div>
  ${e.status==='done'?'<span class="badge lucid">✓ 已完成</span>':e.status==='active'?`<button class="btn small gold" onclick="DW.exploreReport('${t.id}')">填写报告</button>`
  :`<button class="btn small ghost" onclick="DW.exploreStart('${t.id}')">领取</button>`}</div>`;}).join('')}</div>
 <div class="card"><p class="muted">这些是梦境体验目标，不是保证能够控制梦境的承诺。选一个今晚的目标，睡前意象排演一遍。</p></div>`;};

PAGES.controlList=function(){return `<div class="card"><p class="muted">梦境控制训练知识库与目标系统。每个方向都有循序渐进的目标，在清明梦中尝试，醒来后记录体验。</p></div>
 <div class="grid2">${D.control.map(c=>{const done=(S.controlGoals[c.id]||[]).length;
 return `<button class="tile" onclick="DW.go('controlDetail',{id:'${c.id}',title:'${c.name}'})"><span class="ic">${c.icon}</span><b>${c.name}</b><small>目标 ${done}/${c.goals.length}</small></button>`;}).join('')}</div>`;};

PAGES.controlDetail=function(p){const c=D.control.find(x=>x.id===p.id);const done=S.controlGoals[c.id]||[];
 return `<div class="card center"><span class="big-emoji">${c.icon}</span><h2>${c.name}</h2>
 <p style="text-align:left;line-height:1.8;margin-top:10px">${c.desc}</p></div>
 <div class="card"><b>训练目标</b>${c.goals.map((g,i)=>`<div class="list-item" onclick="DW.toggleControlGoal('${c.id}',${i})">
 <div class="check ${done.includes(i)?'done':''}">✓</div><div>${g}</div></div>`).join('')}</div>
 <div class="card"><b>意象练习</b><p class="muted" style="margin:6px 0">睡前闭眼想象自己在梦中完成下一个未达成的目标，感受细节与情绪，并设定意图。</p>
 <button class="btn ghost small" onclick="DW.go('imagery',{title:'意象排演'})">去意象排演</button></div>`;};

PAGES.map=function(){const nodes=[];const seen={};
 const add=(name,type)=>{if(!name)return;const k=type+':'+name;if(seen[k]){seen[k].count++;}else{seen[k]={name,type,count:1};nodes.push(seen[k]);}};
 S.dreams.forEach(d=>{(d.places||[]).forEach(x=>add(x,'地点'));(d.people||[]).forEach(x=>add(x,'人物'));
  (d.items||[]).forEach(x=>add(x,'物品'));(d.events||[]).forEach(x=>add(x,'事件'));
  (d.tags||[]).forEach(x=>add(x,'主题'));(d.emotions||[]).forEach(x=>add(x,'情绪'));});
 nodes.sort((a,b)=>b.count-a.count);
 const top=nodes.slice(0,24);
 const colors={'地点':'#6fd3e7','人物':'#f2a7c3','物品':'#f5c86b','事件':'#8b7cf6','主题':'#7fe0b2','情绪':'#ffb37f'};
 const favs=S.dreams.filter(d=>d.fav);
 const goals=freq(S.dreams.flatMap(d=>d.places||[])).filter(x=>x[1]>=2).slice(0,3);
 return `<div class="card"><b>🌌 个人梦境元素图谱</b>
 <p class="muted" style="margin:6px 0">节点大小代表出现次数。${top.length?'':'记录梦境并填写人物/地点/标签后，这里会生成你的梦境星图。'}</p>
 <div id="mapBox"></div>
 <div>${Object.entries(colors).map(([k,v])=>`<span class="chip" style="border-color:${v};color:${v}">${k}</span>`).join('')}</div></div>
 <h2 class="sec">⭐ 梦境收藏空间</h2>
 ${favs.length?favs.map(dreamCard).join(''):'<div class="card"><p class="muted">在梦境详情里点收藏，最难忘的梦会出现在这里。</p></div>'}
 <h2 class="sec">🎯 探索目标建议</h2>
 <div class="card">${goals.length?goals.map(g=>`<div class="list-item"><div class="ic">📍</div><div><b>再次探索「${esc(g[0])}」</b><small>已出现 ${g[1]} 次，留意它的变化（记忆工具，不预测未来梦境）</small></div></div>`).join('')
 :'<p class="muted">当某个地点反复出现时，这里会生成探索目标。</p>'}</div>`;
};
PAGES.map.after=function(){const box=$('#mapBox');if(!box)return;
 const nodes=[];const seen={};
 const add=(name,type)=>{if(!name)return;const k=type+':'+name;if(seen[k])seen[k].count++;else{seen[k]={name,type,count:1};nodes.push(seen[k]);}};
 S.dreams.forEach(d=>{(d.places||[]).forEach(x=>add(x,'地点'));(d.people||[]).forEach(x=>add(x,'人物'));(d.items||[]).forEach(x=>add(x,'物品'));(d.events||[]).forEach(x=>add(x,'事件'));(d.tags||[]).forEach(x=>add(x,'主题'));(d.emotions||[]).forEach(x=>add(x,'情绪'));});
 nodes.sort((a,b)=>b.count-a.count);const top=nodes.slice(0,24);
 if(!top.length){box.innerHTML='<div class="center" style="padding:30px"><span class="big-emoji">🌌</span></div>';return;}
 const colors={'地点':'#6fd3e7','人物':'#f2a7c3','物品':'#f5c86b','事件':'#8b7cf6','主题':'#7fe0b2','情绪':'#ffb37f'};
 const W=680,H=460,cx=W/2,cy=H/2;
 top.forEach((n,i)=>{if(i===0){n.x=cx;n.y=cy;}else{const ring=i<7?110:185;const a=(i-1)/(Math.min(top.length,7)-1||1)*Math.PI*2+(i>=7?0.4:0);
  const aa=i<7?a:(i-7)/Math.max(1,top.length-7)*Math.PI*2;n.x=cx+Math.cos(aa)*ring*1.45;n.y=cy+Math.sin(aa)*ring;}});
 let svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
 top.slice(1).forEach(n=>{svg+=`<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;});
 top.forEach(n=>{const r=13+Math.min(20,n.count*5);
  svg+=`<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${colors[n.type]}" fill-opacity=".28" stroke="${colors[n.type]}" stroke-width="1.5"/>
  <text x="${n.x}" y="${n.y+4}" text-anchor="middle" fill="#fff" font-size="12">${esc(n.name.slice(0,6))}</text>
  <text x="${n.x}" y="${n.y+r+14}" text-anchor="middle" fill="#b9b3d9" font-size="10">${n.count} 次</text>`;});
 box.innerHTML=svg+'</svg>';};

/* 暗示 */
PAGES.affirm=function(){const cats=Object.keys(D.affirmations);
 return `<div class="card gold"><b>🌙 今晚暗示</b>
 <div class="affirm">${S.affirm.tonight?esc(S.affirm.tonight):'尚未设定，从下方选择或自定义'}</div>
 ${S.affirm.tonight?`<div class="row" style="justify-content:center"><button class="btn gold" onclick="DW.go('affirmTimer',{title:'暗示倒计时'})">▶ 开始睡前引导</button></div>`:''}</div>
 <h2 class="sec">💬 暗示语库</h2>
 ${cats.map(c=>`<div class="card"><b>${c}</b>${D.affirmations[c].map(a=>`<div class="list-item">
   <div style="flex:1">${a}</div>
   <button class="btn small ${S.affirm.fav.includes(a)?'gold':'ghost'}" onclick="DW.affirmFav('${esc(a)}')">${S.affirm.fav.includes(a)?'⭐':'☆'}</button>
   <button class="btn small ghost" onclick="DW.setTonight('${esc(a)}')">设为今晚</button></div>`).join('')}</div>`).join('')}
 <h2 class="sec">✍️ 自定义暗示</h2>
 <div class="card"><input type="text" id="customAffirm" placeholder="写下你的暗示语">
 <div class="row" style="margin-top:10px"><button class="btn" onclick="DW.addCustomAffirm()">添加</button></div>
 ${S.affirm.custom.map((a,i)=>`<div class="list-item"><div style="flex:1">${esc(a)}</div>
 <button class="btn small ghost" onclick="DW.setTonight('${esc(a)}')">设为今晚</button>
 <button class="btn small danger" onclick="DW.delCustomAffirm(${i})">删</button></div>`).join('')}</div>
 <h2 class="sec">🧪 暗示实验记录</h2>
 <div class="card"><p class="muted">比较不同暗示方案的主观体验。注意：记录到的是相关性，不是科学证明的因果关系。</p>
 <label class="f">方案名称</label><input type="text" id="expName" placeholder="例如：方案A 增强梦境记忆">
 <label class="f">使用后体验</label><input type="text" id="expNote" placeholder="例如：记住了两个梦，细节较多">
 <button class="btn ghost block" onclick="DW.addExperiment()">记录实验</button>
 ${S.affirm.experiments.map(e=>`<div class="list-item"><div><b>${esc(e.name)}</b><small>${e.date} · ${esc(e.note)}</small></div></div>`).join('')}</div>`;};

let affirmTimerInt=null;
PAGES.affirmTimer=function(){return `<div class="card gold center"><div class="muted">今晚的训练目标</div>
 <div class="affirm">${esc(S.affirm.tonight||'我在梦中保持觉察')}</div>
 <div class="breath" id="breathCircle">呼吸</div>
 <div class="timer" id="affirmClock">03:00</div>
 <label class="f">重复阅读次数目标</label>
 <div class="row" style="justify-content:center"><span class="chip" onclick="DW.setAffirmMin(1)">1 分钟</span>
 <span class="chip on" onclick="DW.setAffirmMin(3)">3 分钟</span><span class="chip" onclick="DW.setAffirmMin(5)">5 分钟</span></div>
 <div class="row" style="justify-content:center;margin-top:14px">
 <button class="btn gold" id="affirmStart" onclick="DW.startAffirmTimer()">▶ 开始引导</button></div>
 <p class="muted" style="margin-top:12px">跟随圆圈的胀缩呼吸，在心里重复暗示语。结束后带着意图入睡。</p></div>`;};

/* 知识库 */
PAGES.knowledge=function(){const cats=[...new Set(K.map(k=>k.category))];
 return `<div class="card"><p class="muted">区分研究证据、经验方法与个人观点；不编造科学结论。已读 ${S.read.length}/${K.length} 篇。</p></div>`+
 cats.map(c=>`<h2 class="sec">📚 ${c}</h2><div class="card">${K.filter(k=>k.category===c).map(k=>`
 <div class="list-item" onclick="DW.go('article',{id:'${k.id}',title:'${esc(k.title)}'})"><div class="ic">${k.icon}</div>
 <div style="flex:1"><b>${esc(k.title)}</b><small>${esc(k.body.slice(0,42))}…</small></div>
 ${S.read.includes(k.id)?'<span class="badge lucid">已读</span>':''}</div>`).join('')}</div>`).join('');};

PAGES.article=function(p){const k=K.find(x=>x.id===p.id);if(!k)return '<div class="card">文章不存在</div>';
 if(!S.read.includes(k.id)){S.read.push(k.id);gainXP(10,'阅读知识');}
 const linkMap={training:['training','训练中心'],explore:['explore','梦境探索'],diary:['diary','记梦'],bedtime:['bedtime','睡前仪式']};
 const lk=linkMap[k.link]||linkMap.training;
 return `<div class="card"><span class="badge">${esc(k.category)}</span>
 <h2 style="font-size:22px;margin:10px 0">${k.icon} ${esc(k.title)}</h2>
 <div class="article">${k.body.split('\n\n').map(x=>'<p>'+esc(x)+'</p>').join('')}</div></div>
 <div class="card"><b>具体步骤</b>${(k.steps||[]).map((s,i)=>`<div class="list-item"><div class="ic">${i+1}</div><div>${esc(s)}</div></div>`).join('')}</div>
 <div class="card"><b>💡 使用建议</b><p class="muted" style="margin-top:6px">${esc(k.tips||'')}</p>
 <b style="display:block;margin-top:12px">⚠️ 注意事项</b><p class="muted" style="margin-top:6px">${esc(k.caution||'')}</p>
 <button class="btn gold" style="margin-top:14px" onclick="DW.go('${lk[0]}',{title:'${lk[1]}'})">关联训练：${lk[1]} →</button></div>`;};

/* 睡前中心 */
PAGES.bedtime=function(){const done=S.rituals.includes(today());
 const checks=['放下手机，调暗灯光','回顾今天的一个梦境片段','设定今晚梦境目标','选择今晚暗示语','放松呼吸 1 分钟','床边放好记录工具'];
 return `<div class="card gold center"><span class="big-emoji">🛏️</span><h2>睡前仪式</h2>
 <p class="muted">安静的收尾，是梦境探索的开始。不用夜间通知打断睡眠。</p></div>
 <div class="card"><b>✅ 睡前准备清单</b>
 ${checks.map((c,i)=>`<div class="list-item" onclick="this.querySelector('.check').classList.toggle('done')">
 <div class="check">✓</div><div>${c}</div></div>`).join('')}</div>
 <div class="card"><label class="f">今日梦境目标</label>
 <input type="text" id="bt_goal" value="${esc(S.bedtime.goal||'')}" placeholder="例如：在梦中飞行 / 意识到在做梦">
 <label class="f">今日暗示语</label><input type="text" id="bt_affirm" value="${esc(S.affirm.tonight||'')}" placeholder="下次我做梦时，我会意识到自己在做梦">
 <label class="f">自定义睡前文字</label><input type="text" id="bt_text" value="${esc(S.bedtime.text||'')}" placeholder="写给今晚的自己一句话">
 <button class="btn gold block" onclick="DW.saveBedtime()">保存今晚设置</button></div>
 <div class="card center"><b>🌬️ 放松呼吸</b><div class="breath" id="breathCircle2">呼吸</div>
 <button class="btn ghost" onclick="DW.breathExercise('breathCircle2')">开始 1 分钟呼吸练习</button></div>
 <div class="grid2">
 <button class="tile" onclick="DW.go('affirmTimer',{title:'暗示倒计时'})"><span class="ic">⏳</span><b>暗示倒计时</b><small>柔和引导界面</small></button>
 <button class="tile" onclick="DW.go('imagery',{title:'意象排演'})"><span class="ic">🎬</span><b>意象练习</b><small>预演梦境场景</small></button></div>
 <button class="btn gold block" onclick="DW.finishRitual()">${done?'✓ 今日仪式已完成':'完成今日睡前仪式'}</button>
 <div class="card"><p class="muted">明日记梦提醒：醒来后先别看手机，闭眼回忆 30 秒，再打开快速记梦写关键词。</p></div>`;};

/* 我的 / 成长 / 统计 / 数据 */
PAGES.mine=function(){const li=levelInfo(),st=stats();
 const unlocked=D.achievements.filter(a=>{try{return a.check(st);}catch(e){return false;}});
 return `<div class="card gold center"><span class="big-emoji">☾</span>
 <h2>Lv.${li.lv} ${li.name}</h2><p class="muted">${S.xp} XP · 连续记录 ${st.streak} 天</p>
 <div class="progress"><i style="width:${li.pct}%"></i></div>
 <p class="muted">游戏等级用于激励坚持，不代表真实清明梦水平</p></div>
 <div class="grid3">
 <div class="card stat"><b>${S.dreams.length}</b><small>累计梦境</small></div>
 <div class="card stat"><b>${S.trainings.length}</b><small>训练次数</small></div>
 <div class="card stat"><b>${st.lucid}</b><small>清明梦</small></div>
 <div class="card stat"><b>${st.exploreDone.length}</b><small>探索任务</small></div>
 <div class="card stat"><b>${unlocked.length}/${D.achievements.length}</b><small>成就徽章</small></div>
 <div class="card stat"><b>${S.read.length}</b><small>已读知识</small></div></div>
 <div class="card">
 <div class="list-item" onclick="DW.go('stats',{title:'数据统计'})"><div class="ic">📊</div><div><b>数据统计</b><small>趋势 · 分布 · 热力图</small></div></div>
 <div class="list-item" onclick="DW.go('achievements',{title:'成就徽章'})"><div class="ic">🏅</div><div><b>成就徽章</b><small>已解锁 ${unlocked.length} 个</small></div></div>
 <div class="list-item" onclick="DW.go('levels',{title:'成长等级'})"><div class="ic">⭐</div><div><b>成长等级</b><small>30 个梦境等级</small></div></div>
 <div class="list-item" onclick="DW.go('weekly',{title:'每周总结'})"><div class="ic">🤖</div><div><b>梦境助手周报</b><small>本地规则生成</small></div></div>
 <div class="list-item" onclick="DW.go('dataManage',{title:'数据管理'})"><div class="ic">💾</div><div><b>数据管理</b><small>导出 · 导入 · 备份 · 清空</small></div></div></div>
 <div class="card"><b>成长报告</b><p class="muted" style="margin-top:6px">
 最常训练：${(()=>{const f=freq(S.trainings.map(t=>D.trainings[t.type]?D.trainings[t.type].name:t.type));return f.length?f[0][0]+'（'+f[0][1]+' 次）':'暂无';})()}<br>
 现实检验累计 ${st.rcTotal} 次 · 睡前仪式 ${st.rituals} 次 · 收藏梦境 ${st.favorites} 个</p></div>`;};

PAGES.levels=function(){const li=levelInfo();
 return `<div class="card">${D.levels.map((n,i)=>`<div class="list-item">
 <div class="ic">${i+1===li.lv?'⭐':i+1<li.lv?'✓':'🔒'}</div>
 <div><b>Lv.${i+1} ${n}</b><small>需要 ${60*i*i} XP</small></div>
 ${i+1===li.lv?'<div class="spacer"></div><span class="badge lucid">当前</span>':''}</div>`).join('')}</div>`;};

PAGES.achievements=function(){const st=stats();
 return `<div class="grid2">${D.achievements.map(a=>{let ok=false;try{ok=a.check(st);}catch(e){}
 return `<div class="card center" style="${ok?'':'opacity:.45'}"><span style="font-size:38px">${ok?a.icon:'🔒'}</span>
 <b style="display:block;margin-top:6px">${a.name}</b><small class="muted">${a.desc}</small></div>`;}).join('')}</div>`;};

PAGES.weekly=function(){const weekAgo=new Date();weekAgo.setDate(weekAgo.getDate()-6);
 const wd=S.dreams.filter(d=>new Date(d.date)>=weekAgo);
 const wt=S.trainings.filter(t=>new Date(t.date)>=weekAgo);
 const rcWeek=Object.entries(S.rc).filter(([k])=>new Date(k)>=weekAgo).reduce((a,[,o])=>a+Object.values(o).reduce((x,y)=>x+y,0),0);
 const rep=freq(S.dreams.flatMap(d=>d.places||[])).filter(x=>x[1]>=2);
 const tips=assistantTips();
 return `<div class="card gold"><b>🤖 本周梦境总结</b><p class="muted" style="margin-top:6px">由本地规则生成，不联网、不上传你的梦境。</p></div>
 <div class="grid3"><div class="card stat"><b>${wd.length}</b><small>本周梦境</small></div>
 <div class="card stat"><b>${wt.length}</b><small>本周训练</small></div>
 <div class="card stat"><b>${rcWeek}</b><small>现实检验</small></div></div>
 <div class="card"><b>观察</b><p class="muted" style="margin-top:6px">
 ${wd.length?'本周记录了 '+wd.length+' 个梦，平均记忆完整度 '+(wd.reduce((a,d)=>a+(d.completeness||0),0)/wd.length).toFixed(1)+'/5。':'本周还没有梦境记录，醒来先写关键词。'}
 ${rep.length?'<br>重复地点「'+esc(rep[0][0])+'」出现 '+rep[0][1]+' 次，可作为梦境信号。':''}
 ${wd.some(d=>d.lucid)?'<br>本周有清明梦记录，恭喜！记得复盘稳定方法。':''}</p></div>
 <h2 class="sec">下一步建议</h2>
 <div class="card">${tips.map(t=>`<div class="list-item" onclick="DW.go('${t.page}',{title:'${t.title}'})"><div class="ic">${t.icon}</div><div><b>${t.head}</b><small>${t.body}</small></div></div>`).join('')}</div>`;};

function lastNDays(n){const out=[];for(let i=n-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);out.push(d.toISOString().slice(0,10));}return out;}
PAGES.stats=function(){const st=stats();
 const planRates=D.plans.map(pl=>{const s=S.plans[pl.id];return s?Math.round(Object.keys(s.done||{}).length/pl.days*100):0;});
 return `<div class="card"><b>📈 每日梦境记录（近14天）</b><canvas class="chart" id="chDaily" width="680" height="240"></canvas></div>
 <div class="card"><b>📊 每周梦境记录（近8周）</b><canvas class="chart" id="chWeekly" width="680" height="240"></canvas></div>
 <div class="card"><b>🌙 记忆完整度趋势</b><canvas class="chart" id="chComp" width="680" height="240"></canvas></div>
 <div class="grid2"><div class="card"><b>💗 情绪分布</b><canvas class="chart" id="chEmo" width="330" height="260"></canvas></div>
 <div class="card"><b>✨ 清明梦占比</b><canvas class="chart" id="chLucid" width="330" height="260"></canvas></div></div>
 <div class="card"><b>🗓️ 记录热力图（近98天）</b><div class="heat" id="heat" style="margin-top:10px"></div>
 <p class="muted" style="margin-top:8px">颜色越亮，当天记录/训练越多。</p></div>
 <div class="card"><b>📍 场景出现频率</b>${freq(S.dreams.flatMap(d=>d.places||[])).slice(0,8).map(x=>`<div class="list-item"><div>${esc(x[0])}</div><div class="spacer"></div><span class="badge">${x[1]} 次</span></div>`).join('')||'<p class="muted">暂无数据</p>'}</div>
 <div class="card"><b>👤 人物出现频率</b>${freq(S.dreams.flatMap(d=>d.people||[])).slice(0,8).map(x=>`<div class="list-item"><div>${esc(x[0])}</div><div class="spacer"></div><span class="badge">${x[1]} 次</span></div>`).join('')||'<p class="muted">暂无数据</p>'}</div>
 <div class="card"><b>🎯 训练计划完成率</b>${D.plans.map((pl,i)=>`<div class="row" style="margin-top:8px"><span style="flex:1">${pl.name}</span><b>${planRates[i]}%</b></div><div class="progress"><i style="width:${planRates[i]}%"></i></div>`).join('')}</div>
 <div class="grid3"><div class="card stat"><b>${st.rcTotal}</b><small>现实检验</small></div>
 <div class="card stat"><b>${st.lucid}</b><small>清明梦</small></div>
 <div class="card stat"><b>${st.exploreDone.length}</b><small>探索完成</small></div></div>
 <p class="muted center">所有图表均来自你的真实记录，无虚构数据。</p>`;};
PAGES.stats.after=function(){
 const days=lastNDays(14);
 barChart('chDaily',days.map(d=>S.dreams.filter(x=>x.date===d).length),days.map(d=>d.slice(8)));
 const weeks=[];for(let w=7;w>=0;w--){let n=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-w*7-i);n+=S.dreams.filter(x=>x.date===d.toISOString().slice(0,10)).length;}weeks.push(n);}
 barChart('chWeekly',weeks,weeks.map((_,i)=>'W'+(i+1)));
 const sorted=[...S.dreams].sort((a,b)=>a.date.localeCompare(b.date)).slice(-14);
 lineChart('chComp',sorted.map(d=>d.completeness||0),5);
 pieChart('chEmo',freq(S.dreams.flatMap(d=>d.emotions||[])).slice(0,6));
 pieChart('chLucid',[['清明梦',S.dreams.filter(d=>d.lucid).length],['普通梦',S.dreams.filter(d=>!d.lucid).length]]);
 const heat=$('#heat');if(heat){heat.innerHTML=lastNDays(98).map(d=>{
  const n=S.dreams.filter(x=>x.date===d).length+S.trainings.filter(x=>x.date===d).length+Object.values(S.rc[d]||{}).reduce((a,b)=>a+b,0);
  const c=n===0?'rgba(255,255,255,.07)':n<3?'rgba(139,124,246,.45)':n<6?'rgba(139,124,246,.75)':'#f5c86b';
  return `<i title="${d}: ${n}" style="background:${c}"></i>`;}).join('');}
};
function chartCtx(id){const c=document.getElementById(id);return c?c.getContext('2d'):null;}
function barChart(id,data,labels){const x=chartCtx(id);if(!x)return;const W=680,H=240,max=Math.max(1,...data);
 x.clearRect(0,0,W,H);const bw=W/data.length;
 data.forEach((v,i)=>{const h=(H-50)*v/max;const g=x.createLinearGradient(0,H-30-h,0,H-30);
 g.addColorStop(0,'#f5c86b');g.addColorStop(1,'#8b7cf6');x.fillStyle=g;
 x.beginPath();x.roundRect(i*bw+8,H-30-h,bw-16,Math.max(h,3),6);x.fill();
 x.fillStyle='#b9b3d9';x.font='20px sans-serif';x.textAlign='center';
 x.fillText(labels[i]||'',i*bw+bw/2,H-6);if(v)x.fillText(v,i*bw+bw/2,H-38-h);});}
function lineChart(id,data,max){const x=chartCtx(id);if(!x)return;const W=680,H=240;
 x.clearRect(0,0,W,H);if(!data.length){x.fillStyle='#b9b3d9';x.font='22px sans-serif';x.textAlign='center';x.fillText('暂无数据',W/2,H/2);return;}
 x.strokeStyle='rgba(255,255,255,.15)';for(let i=0;i<=max;i++){const y=20+(H-60)*(1-i/max);x.beginPath();x.moveTo(30,y);x.lineTo(W-20,y);x.stroke();}
 x.strokeStyle='#6fd3e7';x.lineWidth=3;x.beginPath();
 data.forEach((v,i)=>{const px=40+i*(W-80)/Math.max(1,data.length-1),py=20+(H-60)*(1-v/max);i?x.lineTo(px,py):x.moveTo(px,py);});
 x.stroke();data.forEach((v,i)=>{const px=40+i*(W-80)/Math.max(1,data.length-1),py=20+(H-60)*(1-v/max);
 x.fillStyle='#f5c86b';x.beginPath();x.arc(px,py,6,0,7);x.fill();});}
function pieChart(id,pairs){const x=chartCtx(id);if(!x)return;const W=330,H=260;
 const total=pairs.reduce((a,p)=>a+p[1],0);x.clearRect(0,0,W,H);
 if(!total){x.fillStyle='#b9b3d9';x.font='20px sans-serif';x.textAlign='center';x.fillText('暂无数据',W/2,H/2);return;}
 const colors=['#f5c86b','#8b7cf6','#6fd3e7','#f2a7c3','#7fe0b2','#ffb37f'];let a=-Math.PI/2;
 pairs.forEach((p,i)=>{const sweep=p[1]/total*Math.PI*2;x.fillStyle=colors[i%6];
 x.beginPath();x.moveTo(110,120);x.arc(110,120,92,a,a+sweep);x.closePath();x.fill();a+=sweep;});
 x.font='19px sans-serif';x.textAlign='left';
 pairs.forEach((p,i)=>{x.fillStyle=colors[i%6];x.fillRect(218,42+i*36,16,16);
 x.fillStyle='#f2efff';x.fillText(p[0]+' '+p[1],242,57+i*36);});}

PAGES.dataManage=function(){return `<div class="card"><b>🔒 本地优先</b>
 <p class="muted" style="margin-top:6px">无需注册、无需登录、无需联网。所有梦境只保存在这台设备的浏览器本地存储中，不会上传。</p></div>
 <div class="card"><b>导出 / 备份</b><p class="muted" style="margin:6px 0">导出完整 JSON 备份文件，可用于换设备恢复。</p>
 <button class="btn gold" onclick="DW.exportData()">⬇️ 导出备份</button></div>
 <div class="card"><b>导入 / 恢复</b><p class="muted" style="margin:6px 0">选择之前导出的备份文件，将覆盖当前数据。</p>
 <input type="file" id="importFile" accept=".json,application/json">
 <button class="btn" style="margin-top:10px" onclick="DW.importData()">⬆️ 导入恢复</button></div>
 <div class="card"><b>清空数据</b><p class="muted" style="margin:6px 0">删除全部梦境与训练记录，此操作不可恢复（建议先导出备份）。</p>
 <button class="btn danger" onclick="DW.clearData()">🗑️ 清空全部数据</button></div>`;};

/* 操作 */
let affirmMinutes=3;
window.DW={
 go,back,tab,
 wordCount(){const el=document.getElementById('f_content');if(!el)return;
  const n=el.value.replace(/\s/g,'').length;const w=document.getElementById('f_wordcount');
  if(w)w.textContent=' · '+n+' 字';
  try{localStorage.setItem('dw_draft',el.value)}catch(e){}},
 insertPara(){const el=document.getElementById('f_content');if(!el)return;
  el.value=el.value.replace(/\n*$/,'')+'\n\n';el.focus();
  el.setSelectionRange(el.value.length,el.value.length);this.wordCount();},
 fullWrite(){const el=document.getElementById('f_content');if(!el)return;
  el.classList.toggle('fullscreen-write');el.focus();},
 toggleDaily(id,xp){const ds=dailyState();const i=ds.done.indexOf(id);
  if(i>=0)ds.done.splice(i,1);else{ds.done.push(id);gainXP(xp,'每日任务');}save();render();},
 diarySearch(v){diaryFilter.q=v;const pos=$('#dq').selectionStart;render();const el=$('#dq');el.focus();el.setSelectionRange(pos,pos);},
 diaryFav(){diaryFilter.fav=!diaryFilter.fav;render();},
 diaryTag(t){diaryFilter.tag=diaryFilter.tag===t?'':t;render();},
 saveQuick(){const kw=splitTags($('#qk').value);const body=($('#qc')||{}).value?$('#qc').value.trim():'';
  if(!kw.length&&!body){toast('先写几个关键词或正文');return;}
  S.dreams.unshift({id:uid(),title:$('#qt').value.trim()||kw.slice(0,3).join(' · ')||'无标题的梦',date:today(),keywords:kw,
   content:body,tags:kw.slice(0,3),people:[],places:[],items:[],events:[],emotions:[],clarity:3,completeness:body?4:2,created:Date.now()});
  gainXP(15,'快速记梦');save();tab('diary');toast('已保存，稍后记得补全 🌙');},
 voice(id){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('当前浏览器不支持语音输入');return;}
  const r=new SR();r.lang='zh-CN';r.interimResults=false;toast('正在聆听…');
  r.onresult=e=>{const t=e.results[0][0].transcript;const el=document.getElementById(id);
   el.value=(el.value?el.value+' ':'')+t;};
  r.onerror=()=>toast('语音识别失败，请手动输入');r.start();},
 saveDream(id){const g=x=>document.getElementById(x).value.trim();
  const data={title:g('f_title')||'无标题的梦',date:g('f_date')||today(),wakeTime:g('f_wake'),
   content:g('f_content'),keywords:splitTags(g('f_keywords')),people:splitTags(g('f_people')),
   places:splitTags(g('f_places')),items:splitTags(g('f_items')),events:splitTags(g('f_events')),
   colors:g('f_colors'),env:g('f_env'),tags:splitTags(g('f_tags')),
   emotions:[...document.querySelectorAll('#f_emotions .chip.on')].map(c=>c.dataset.e),
   clarity:+document.getElementById('f_clarity').value,completeness:+document.getElementById('f_comp').value,
   aware:document.getElementById('f_aware').checked,lucid:document.getElementById('f_lucid').checked};
  if(id){Object.assign(S.dreams.find(d=>d.id===id),data);toast('梦境已更新');}
  else{S.dreams.unshift(Object.assign({id:uid(),created:Date.now()},data));gainXP(25,'记录梦境');}
  save();stack.pop();render();},
 toggleFav(id){const d=S.dreams.find(x=>x.id===id);d.fav=!d.fav;save();render();},
 delDream(id){modal(`<h3>删除这个梦境？</h3><p class="muted" style="margin:10px 0">删除后无法恢复。</p>
  <div class="row"><button class="btn danger" onclick="DW.confirmDel('${id}')">确认删除</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 confirmDel(id){S.dreams=S.dreams.filter(d=>d.id!==id);save();closeModal();stack.pop();render();toast('已删除');},
 closeModal,
 calMove(n){calMonth.setMonth(calMonth.getMonth()+n);render();},
 calDay(k){const list=S.dreams.filter(d=>d.date===k);
  $('#calDayList').innerHTML='<h2 class="sec">'+fmtDate(k)+'</h2>'+(list.length?list.map(dreamCard).join(''):'<div class="card"><p class="muted">这天没有梦境记录。</p></div>');},
 doRC(id){S.rc[today()]=S.rc[today()]||{};S.rc[today()][id]=(S.rc[today()][id]||0)+1;
  gainXP(5,'现实检验');save();render();toast('完成一次现实检验 👁️');},
 saveRCSettings(){S.rcSettings={enabled:document.getElementById('rs_enabled').checked,
  times:+document.getElementById('rs_times').value||5,start:document.getElementById('rs_start').value,
  end:document.getElementById('rs_end').value,method:document.getElementById('rs_method').value,
  goal:+document.getElementById('rs_goal').value||5};save();toast('提醒设置已保存');back();},
 guideMove(n,type){guideStep+=n;render();},
 finishGuide(type){const g=document.getElementById('mildGoal');if(g&&g.value.trim())S.mildGoal=g.value.trim();
  S.trainings.push({type,date:today(),ts:Date.now()});guideStep=0;gainXP(30,'完成训练');save();
  toast('训练完成，今晚好梦 🌙');back();},
 ssildTimer(){const rounds=+document.getElementById('ssildRounds').value||4;
  const senses=['👁️ 视觉：留意眼前的光影','👂 听觉：留意远近的声音','🖐️ 身体：留意呼吸与触感'];
  let step=0;const total=rounds*3;const el=document.getElementById('ssildTimer');
  clearInterval(affirmTimerInt);
  const tick=()=>{if(step>=total){el.textContent='✓ 完成';clearInterval(affirmTimerInt);toast('感官循环完成，放松入睡');return;}
   el.textContent=senses[step%3]+' · 第'+(Math.floor(step/3)+1)+'/'+rounds+'轮';step++;};
  tick();affirmTimerInt=setInterval(tick,15000);},
 imageryDetail(id){const s=D.imageryScenes.find(x=>x.id===id);
  $('#imageryBox').innerHTML=`<div class="card gold center"><span class="big-emoji">${s.icon}</span>
  <h3>${s.name}</h3><p style="line-height:1.9;text-align:left;margin-top:10px">${s.script}</p>
  <button class="btn gold" style="margin-top:14px" onclick="DW.finishImagery('${id}')">✓ 排演完成，带着意图入睡</button></div>`;
  $('#imageryBox').scrollIntoView({behavior:'smooth'});},
 finishImagery(id){S.imageryLog.push({id,date:today()});gainXP(20,'意象排演');save();toast('意象已植入，晚安 🌙');},
 startPlan(id){S.plans[id]={start:today(),done:{}};save();render();toast('计划已开始');},
 togglePlanDay(id,i){if(!S.plans[id])S.plans[id]={start:today(),done:{}};
  const d=S.plans[id].done;if(d[i])delete d[i];else{d[i]=today();gainXP(15,'计划任务');}save();render();},
 saveStabilize(){S.stabilizeLogs.push({method:document.getElementById('st_method').value,
  ok:document.getElementById('st_ok').checked,blur:document.getElementById('st_blur').checked,
  wake:document.getElementById('st_wake').checked,note:document.getElementById('st_note').value.trim(),date:today()});
  gainXP(15,'稳定记录');save();render();toast('稳定记录已保存');},
 exploreStart(id){S.explore[id]={status:'active',date:today()};save();render();toast('任务已领取，今晚试试');},
 exploreReport(id){modal(`<h3>填写体验报告</h3>
  <label class="f">发生了什么？</label><textarea id="expReport" placeholder="记录梦中的体验…"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="DW.saveExploreReport('${id}')">完成任务</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 saveExploreReport(id){S.explore[id]={status:'done',report:document.getElementById('expReport').value.trim(),date:today()};
  gainXP(40,'探索任务');save();closeModal();render();},
 toggleControlGoal(id,i){S.controlGoals[id]=S.controlGoals[id]||[];const a=S.controlGoals[id];
  const ix=a.indexOf(i);if(ix>=0)a.splice(ix,1);else{a.push(i);gainXP(30,'梦境控制目标');}save();render();},
 affirmFav(a){const i=S.affirm.fav.indexOf(a);if(i>=0)S.affirm.fav.splice(i,1);else S.affirm.fav.push(a);save();render();},
 setTonight(a){S.affirm.tonight=a;save();render();toast('已设为今晚暗示 🌙');},
 addCustomAffirm(){const v=document.getElementById('customAffirm').value.trim();if(!v)return;
  S.affirm.custom.push(v);save();render();},
 delCustomAffirm(i){S.affirm.custom.splice(i,1);save();render();},
 addExperiment(){const n=document.getElementById('expName').value.trim();if(!n){toast('先写方案名称');return;}
  S.affirm.experiments.unshift({name:n,note:document.getElementById('expNote').value.trim(),date:today()});
  gainXP(10,'暗示实验');save();render();},
 setAffirmMin(m){affirmMinutes=m;document.getElementById('affirmClock').textContent=String(m).padStart(2,'0')+':00';},
 startAffirmTimer(){let sec=affirmMinutes*60;const clock=document.getElementById('affirmClock');
  const circle=document.getElementById('breathCircle');clearInterval(affirmTimerInt);
  let big=false;const breathe=()=>{big=!big;circle.style.transform=big?'scale(1.25)':'scale(1)';
   circle.textContent=big?'吸气…':'呼气…';};breathe();
  const breathInt=setInterval(breathe,4000);
  affirmTimerInt=setInterval(()=>{sec--;clock.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
   if(sec<=0){clearInterval(affirmTimerInt);clearInterval(breathInt);clock.textContent='✓ 完成';
    gainXP(20,'睡前暗示');toast('暗示完成，带着意图入睡 🌙');}},1000);},
 breathExercise(id){const circle=document.getElementById(id);let n=0,big=false;
  const iv=setInterval(()=>{big=!big;circle.style.transform=big?'scale(1.25)':'scale(1)';
   circle.textContent=big?'吸气…':'呼气…';if(++n>=16){clearInterval(iv);circle.textContent='✓ 放松';gainXP(10,'放松呼吸');}},4000);
  toast('跟随圆圈呼吸约 1 分钟');},
 saveBedtime(){S.bedtime.goal=document.getElementById('bt_goal').value.trim();
  S.affirm.tonight=document.getElementById('bt_affirm').value.trim();
  S.bedtime.text=document.getElementById('bt_text').value.trim();save();toast('今晚设置已保存 🌙');},
 finishRitual(){if(!S.rituals.includes(today())){S.rituals.push(today());gainXP(25,'睡前仪式');}
  save();render();toast('仪式完成，晚安 🌙');},
 exportData(){const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='dream-world-backup-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);toast('备份已导出');},
 importData(){const f=document.getElementById('importFile').files[0];
  if(!f){toast('先选择备份文件');return;}
  modal(`<h3>确认导入？</h3><p class="muted" style="margin:10px 0">导入将覆盖当前全部数据。</p>
  <div class="row"><button class="btn gold" onclick="DW.confirmImport()">确认覆盖导入</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 confirmImport(){const f=document.getElementById('importFile').files[0];closeModal();
  const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(r.result);
   if(!data||!Array.isArray(data.dreams))throw new Error('bad');
   S=Object.assign(JSON.parse(JSON.stringify(DEFAULT)),data);save();tab('home');toast('数据恢复成功 ✓');}
   catch(e){toast('文件格式不正确，导入失败');}};r.readAsText(f);},
 clearData(){modal(`<h3>⚠️ 清空全部数据？</h3><p class="muted" style="margin:10px 0">全部梦境与训练记录将被删除，不可恢复。建议先导出备份。</p>
  <div class="row"><button class="btn danger" onclick="DW.confirmClear()">确认清空</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 confirmClear(){S=JSON.parse(JSON.stringify(DEFAULT));save();closeModal();tab('home');toast('数据已清空');}
};

/* 星空背景 */
(function(){const c=$('#stars'),x=c.getContext('2d');let stars=[];
 function resize(){c.width=innerWidth;c.height=innerHeight;
  stars=Array.from({length:Math.min(220,innerWidth/4)},()=>({x:Math.random()*c.width,y:Math.random()*c.height,r:Math.random()*1.4+.3,p:Math.random()*Math.PI*2}));}
 resize();addEventListener('resize',resize);
 (function draw(t){x.clearRect(0,0,c.width,c.height);
  stars.forEach(s=>{const a=.35+.65*Math.abs(Math.sin(t/1400+s.p));
   x.fillStyle='rgba(255,248,220,'+a+')';x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();});
  requestAnimationFrame(draw);})(0);})();

/* 现实检验应用内提醒 */
setInterval(()=>{const s=S.rcSettings;if(!s.enabled)return;
 const now=new Date(),hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 if(hm<s.start||hm>s.end)return;
 const done=Object.values(S.rc[today()]||{}).reduce((a,b)=>a+b,0);
 if(done>=s.goal)return;
 if(now.getMinutes()===0)toast('🔔 现实检验时间：问问自己，我在做梦吗？');},60000);

render();
})();
