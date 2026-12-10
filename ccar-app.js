/* CCAR 練習アプリ (CCAR-F / CCAR-P 共通)
   データは data-ccar-f.js / data-ccar-p.js の CCARF / CCARP。
   q = [domain, scenario, en, ja, [[en, ja, 選択肢の解説], ...], ポイント, 正解数k, 公式サンプルか] */
const $=s=>document.querySelector(s), app=$("#app");
const EX={F:CCARF,P:CCARP};
const LS="ccar-quiz-v1";
let store;try{store=JSON.parse(localStorage.getItem(LS))}catch(e){}
if(!store)store={wrong:{},hist:[]};
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>s.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const LANGS=[["en","英語のみ"],["both","英語+日本語訳"],["ja","日本語のみ"]];
/* 全問を {id, exam, d, scen, en, ja, o, e, k, official} に展開 */
const Q=[];
Object.keys(EX).forEach(ex=>EX[ex].q.forEach((x,i)=>Q.push({
 id:ex+i,exam:ex,d:x[0],scen:x[1],en:x[2],ja:x[3],o:x[4],e:x[5],k:x[6]||1,official:!!x[7]
})));
let cfg={exam:"F",mode:"real",n:20,wrongOnly:false,domains:new Set(),pick:new Set(),lang:store.lang||"both"};
const allDom=ex=>new Set(EX[ex].dom.map((_,i)=>i+1));
// 本番形式で提示するシナリオ(本番は6つのうち4つ)。既定はランダムな4つ。
const shuffle0=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickDefault=ex=>new Set(EX[ex].scen.length?shuffle0(EX[ex].scen.map((_,i)=>i+1)).slice(0,4):[]);
cfg.domains=allDom(cfg.exam);
cfg.pick=pickDefault(cfg.exam);
let S=null;
function setLang(l){cfg.lang=l;store.lang=l;save();document.body.className="L-"+l}
setLang(cfg.lang);

/* ===== 用語のタップ説明 ===== */
const GD=typeof GLOSSARY!=="undefined"?GLOSSARY:null;
const GM={};let GRE=null;
if(GD){
 const al=[];GD.G.forEach((g,i)=>g[7].forEach(a=>{GM[a.toLowerCase()]=i;al.push(a)}));
 al.sort((a,b)=>b.length-a.length);
 GRE=new RegExp(al.map(a=>a.replace(/[.*+?^${}()|[\]\\\/]/g,"\\$&")).join("|"),"gi");
}
const WC=/[A-Za-z0-9_]/;
// テキストをエスケープし、用語集にある語(1ブロックにつき各用語の最初の1回)をタップ可能にする
function hl(s){
 if(!GRE||store.nogl)return esc(s);
 let out="",last=0,m;const seen=new Set();GRE.lastIndex=0;
 while((m=GRE.exec(s))){
  const a=m[0],i=m.index,j=i+a.length;
  if((WC.test(a[0])&&i>0&&WC.test(s[i-1]))||(WC.test(a[a.length-1])&&j<s.length&&WC.test(s[j]))){GRE.lastIndex=i+1;continue}
  const gi=GM[a.toLowerCase()];
  if(seen.has(gi))continue;
  seen.add(gi);
  out+=esc(s.slice(last,i))+`<span class="gl" data-g="${gi}">${esc(a)}</span>`;last=j;
 }
 return out+esc(s.slice(last));
}
const GLS="ccdv-glossary-v1";
let popEl=null;
function closePop(){$("#pop").hidden=true;$("#ov").hidden=true;if(popEl){popEl.classList.remove("on");popEl=null}}
function openPop(el){
 const gi=+el.dataset.g,g=GD.G[gi];
 let learned={};try{learned=JSON.parse(localStorage.getItem(GLS))||{}}catch(e){}
 closePop();popEl=el;el.classList.add("on");
 const pop=$("#pop");
 pop.innerHTML=`<div><span class="pt">${esc(g[1])}</span>${g[2]?`<span class="pr">${esc(g[2])}</span>`:""}</div>
 <div class="tgs"><span class="${g[3]}">${GD.ST[g[3]]}</span><span>${GD.EX[g[4]]}</span><span>${GD.CAT[g[0]]}</span></div>
 <p>${esc(g[5])}</p>${g[6]?`<div class="pp">試験のポイント:${esc(g[6])}</div>`:""}
 <div class="row"><button class="chip ${learned[g[1]]?'on':''}" id="pmk">${learned[g[1]]?'✓ 覚えた':'覚えた'}</button><a class="chip" href="glossary.html?q=${encodeURIComponent(g[1])}" target="_blank" rel="noopener">用語集で開く ↗</a><button class="chip" id="pcl">閉じる</button></div>`;
 pop.hidden=false;$("#ov").hidden=false;pop.scrollTop=0;
 $("#pcl").onclick=closePop;
 $("#pmk").onclick=()=>{learned[g[1]]?delete learned[g[1]]:learned[g[1]]=1;try{localStorage.setItem(GLS,JSON.stringify(learned))}catch(e){}openPop(el)};
}
// キャプチャ段階で拾い、選択肢ボタンのクリック(回答)より先に処理して止める
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest(".gl[data-g]");if(t&&GD){e.stopPropagation();e.preventDefault();openPop(t)}},true);
$("#ov").onclick=closePop;
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePop()});

const bi=(en,ja)=>`<span class="en">${hl(en)}</span><span class="ja">${hl(ja)}</span>`;
const dname=q=>EX[q.exam].dom[q.d-1];
const scenOf=q=>q.scen?EX[q.exam].scen[q.scen-1]:null;
const langLabel=()=>({en:"訳: なし",both:"訳: 併記",ja:"訳: 日本語のみ"})[cfg.lang];
const base=()=>Q.filter(q=>q.exam===cfg.exam&&cfg.domains.has(q.d)&&(!cfg.wrongOnly||store.wrong[q.id]));

/* ===== 出題セットの作成 ===== */
// 本番形式: F は6シナリオから4つを選びシナリオ順に、P はドメイン比率に沿って抽出する
function buildReal(){
 const d=EX[cfg.exam],p=base();
 if(d.scen.length){
  const out=[];
  [...cfg.pick].sort((a,b)=>a-b).forEach(si=>shuffle(p.filter(q=>q.scen===si)).forEach(q=>out.push(q)));
  return out.slice(0,d.items);
 }
 const out=[];
 d.dom.forEach((_,i)=>{
  const want=Math.round(d.weight[i]/100*d.items);
  shuffle(p.filter(q=>q.d===i+1)).slice(0,want).forEach(q=>out.push(q));
 });
 return shuffle(out).slice(0,d.items);
}
function buildSet(){
 if(cfg.mode==="real")return buildReal();
 const p=shuffle(base());
 return cfg.n===999?p:p.slice(0,cfg.n);
}
const realCount=()=>{
 const d=EX[cfg.exam];
 if(!d.scen.length)return Math.min(d.items,base().length);
 return Math.min(d.items,base().filter(q=>cfg.pick.has(q.scen)).length);
};

function home(){closePop();
 const d=EX[cfg.exam],p=base(),cnt=cfg.mode==="real"?realCount():(cfg.n===999?p.length:Math.min(cfg.n,p.length));
 app.innerHTML=`
 <h1>Claude認定 アーキテクト 練習問題</h1>
 <p class="sub">CCAR-F / CCAR-P の公式 Exam Guide (v1.1) のブループリント・シナリオ・公式サンプル問題に沿って作成した練習問題です(非公式・実試験とは無関係)。</p>
 <div class="row" style="margin-bottom:14px"><a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="index.html">📝 Developer版 (CCDV) の練習問題</a><a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="glossary.html">📖 用語集</a><a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="guide-ccar-f.html">📘 CCAR-F 試験ガイド(日本語訳)</a><a class="chip" style="text-decoration:none;display:inline-flex;align-items:center" href="guide-ccar-p.html">📕 CCAR-P 試験ガイド(日本語訳)</a></div>
 <div class="card"><h2 style="margin-top:0">試験</h2><div class="row" id="ex">
  ${Object.keys(EX).map(v=>`<button class="chip ${cfg.exam===v?'on':''}" data-v="${v}">${EX[v].code}</button>`).join("")}</div>
 <p class="sub" style="margin:8px 0 0">${d.name}<br>本番: ${d.items}問 / ${d.minutes}分${d.scen.length?` / 6シナリオ中4つが出題`:""} / 合格スコア 720/1000</p>
 <h2>出題形式</h2><div class="row" id="md">
  <button class="chip ${cfg.mode==="real"?'on':''}" data-v="real">本番形式 (${realCount()}問)</button>
  <button class="chip ${cfg.mode==="free"?'on':''}" data-v="free">問題数を指定</button></div>
 ${cfg.mode==="free"?`<div class="row" id="nn" style="margin-top:8px">
  ${[10,20,40,999].map(v=>`<button class="chip ${cfg.n===v?'on':''}" data-v="${v}">${v===999?'全問':v+'問'}</button>`).join("")}</div>`:""}
 ${cfg.mode==="real"&&d.scen.length?`<p class="sub" style="margin:10px 0 6px;font-size:.82rem">本番では6シナリオのうち4つが出題されます。出題するシナリオ:</p>
 <div class="row" id="sc">${d.scen.map((s,i)=>`<button class="chip sm ${cfg.pick.has(i+1)?'on':''}" data-v="${i+1}">${i+1}. ${s.tj}</button>`).join("")}
 <button class="chip sm" id="sr">🔀 4つ選び直す</button></div>`:""}
 <div class="row" style="margin-top:8px"><button class="chip ${cfg.wrongOnly?'on':''}" id="wo">間違えた問題だけ (${Object.keys(store.wrong).filter(k=>k[0]===cfg.exam).length})</button></div>
 <h2>ドメイン</h2><div class="row" id="dm">
  ${d.dom.map((n,i)=>`<button class="chip ${cfg.domains.has(i+1)?'on':''}" data-v="${i+1}">D${i+1} ${n} ${d.weight[i]}%</button>`).join("")}</div>
 <h2>表示言語</h2><div class="row" id="lg">
  ${LANGS.map(([v,l])=>`<button class="chip ${cfg.lang===v?'on':''}" data-v="${v}">${l}</button>`).join("")}</div>
 ${GD?`<h2>用語のタップ説明</h2><div class="row" id="gt"><button class="chip ${store.nogl?'':'on'}" data-v="1">オン</button><button class="chip ${store.nogl?'on':''}" data-v="0">オフ</button></div>`:""}</div>
 <button class="btn" id="go" ${cnt?'':'disabled'}>スタート (${cnt}問)</button>
 ${store.hist.length?`<h2>最近の結果</h2><div class="card">${store.hist.slice(-6).reverse().map(h=>`<div class="dom"><span>${h.date} ${h.exam}${h.mode==="real"?" 本番形式":""}</span><div class="bar"><i style="width:${Math.round(h.score/h.total*100)}%"></i></div><span>${h.score}/${h.total}</span></div>`).join("")}<button class="btn ghost" id="rs" style="margin-top:8px">履歴・間違いをリセット</button></div>`:""}
 <small class="note">CCAR-F は${EX.F.q.length}問(公式サンプル12問を収録)、CCAR-P は${EX.P.q.length}問(公式サンプル3問を収録)。ドメインの比率は本番のブループリントに合わせています。問題文と選択肢は英語の原文と日本語訳を収録し、回答後はすべての選択肢について正解・誤りの理由を表示します。選択肢の並びは毎回ランダムです。</small>`;
 $("#ex").onclick=e=>{const v=e.target.dataset.v;if(v){cfg.exam=v;cfg.domains=allDom(v);cfg.pick=pickDefault(v);home()}};
 $("#md").onclick=e=>{const v=e.target.dataset.v;if(v){cfg.mode=v;home()}};
 const sc=$("#sc");if(sc)sc.onclick=e=>{
  if(e.target.id==="sr"){cfg.pick=pickDefault(cfg.exam);home();return}
  const v=+e.target.dataset.v;
  if(v){cfg.pick.has(v)?cfg.pick.delete(v):cfg.pick.add(v);if(!cfg.pick.size)cfg.pick=pickDefault(cfg.exam);home()}
 };
 const nn=$("#nn");if(nn)nn.onclick=e=>{const v=+e.target.dataset.v;if(v){cfg.n=v;home()}};
 $("#wo").onclick=()=>{cfg.wrongOnly=!cfg.wrongOnly;home()};
 $("#dm").onclick=e=>{const v=+e.target.dataset.v;if(v){cfg.domains.has(v)?cfg.domains.delete(v):cfg.domains.add(v);if(!cfg.domains.size)cfg.domains=allDom(cfg.exam);home()}};
 $("#lg").onclick=e=>{const v=e.target.dataset.v;if(v){setLang(v);home()}};
 const gt=$("#gt");if(gt)gt.onclick=e=>{const v=e.target.dataset.v;if(v){store.nogl=v==="0";save();home()}};
 $("#go").onclick=()=>start();
 const rs=$("#rs");if(rs)rs.onclick=()=>{if(rs.dataset.c){store={wrong:{},hist:[],lang:cfg.lang,nogl:store.nogl};save();home()}else{rs.dataset.c=1;rs.textContent="本当に削除する(もう一度タップ)"}};
 window.scrollTo(0,0);
}

/* ===== 出題 ===== */
function start(){
 const set=buildSet();
 if(!set.length)return;
 const items=set.map(q=>({q,opts:shuffle(q.o.map((x,i)=>({en:x[0],ja:x[1],why:x[2],ok:i<q.k})))}));
 S={items,i:0,score:0,res:[],mode:cfg.mode,exam:cfg.exam,
    limit:cfg.mode==="real"?EX[cfg.exam].minutes*60:0,t0:Date.now(),open:true};
 show();
}
function clock(){
 if(!S||!S.limit)return"";
 const left=S.limit-Math.floor((Date.now()-S.t0)/1000);
 if(left<=0)return"時間切れ";
 return `残り ${Math.floor(left/60)}:${String(left%60).padStart(2,"0")}`;
}
let timer=null;
// 残り時間の更新。問題を切り替えるたびに呼ばれるので、前のタイマーは必ず止める
function tick(){
 if(timer)clearTimeout(timer);
 const el=$("#clk");
 if(!el)return;
 el.textContent=clock();
 timer=setTimeout(tick,1000);
}

function show(){closePop();
 const it=S.items[S.i],q=it.q,multi=q.k>1,sc=scenOf(q);
 const prev=S.i>0?S.items[S.i-1].q:null;
 const newScen=sc&&(!prev||prev.scen!==q.scen||prev.exam!==q.exam);
 if(newScen)S.open=true;
 let sel=new Set(),done=false;
 app.innerHTML=`
 <div class="top"><span>${S.i+1} / ${S.items.length}${S.limit?` · <span id="clk">${clock()}</span>`:""}</span><span class="row" style="gap:6px"><button class="chip sm" id="tl">${langLabel()}</button><button class="chip sm" id="quit">終了</button></span></div>
 <div class="bar"><i style="width:${S.i/S.items.length*100}%"></i></div>
 ${sc?`<div class="card" id="sccard" style="padding:12px 14px">
   <button class="chip sm" id="sct" style="float:right">${S.open?"閉じる":"開く"}</button>
   <span class="tag">シナリオ${q.scen}</span>
   <div style="font-weight:700;font-size:.95rem;margin-bottom:${S.open?"8px":"0"}">${bi(sc.t,sc.tj)}</div>
   <div id="scbody" ${S.open?"":"hidden"} style="font-size:.92rem">${bi(sc.en,sc.ja)}</div>
  </div>`:""}
 <div class="card">
  <span class="tag">${EX[q.exam].code} · D${q.d} ${dname(q)}${q.official?" · 公式サンプル":""}</span>
  <div class="q">${bi(q.en,q.ja)}</div>
  ${multi?`<p class="hint">Select ${q.k}(${q.k}つ選択)</p>`:""}
  <div id="opts">${it.opts.map((o,i)=>`<button class="opt" data-i="${i}"><b>${"ABCDEF"[i]}.</b><div class="ot">${bi(o.en,o.ja)}</div></button>`).join("")}</div>
  <div id="fb"></div>
  <button class="btn" id="act" ${multi?'disabled':'hidden'}>回答する</button>
 </div>`;
 const act=$("#act"),opts=[...document.querySelectorAll(".opt")];
 $("#quit").onclick=()=>{if(S.res.length)result();else home()};
 $("#tl").onclick=()=>{const order=["en","both","ja"];setLang(order[(order.indexOf(cfg.lang)+1)%3]);$("#tl").textContent=langLabel()};
 const sct=$("#sct");if(sct)sct.onclick=()=>{S.open=!S.open;$("#scbody").hidden=!S.open;sct.textContent=S.open?"閉じる":"開く"};
 if(S.limit)tick();
 function grade(){
  done=true;
  const right=it.opts.every((o,i)=>o.ok===sel.has(i));
  opts.forEach((b,i)=>{
   const o=it.opts[i];b.classList.add("dis");b.setAttribute("aria-disabled","true");b.classList.remove("sel");
   if(o.ok)b.classList.add("ok");else if(sel.has(i))b.classList.add("ng");
   b.querySelector(".ot").insertAdjacentHTML("beforeend",`<div class="why ${o.ok?'c':'w'}"><b>${o.ok?'✓ 正解':'✗ 誤り'}${sel.has(i)?'(あなたの回答)':''}</b>${hl(o.why)}</div>`);
  });
  if(right){S.score++;delete store.wrong[q.id]}else store.wrong[q.id]=1;
  S.res.push({q,right});save();
  $("#fb").innerHTML=`<div class="exp"><b>${right?"✅ 正解":"❌ 不正解"}</b><br>ポイント:${hl(q.e)}</div>`;
  act.hidden=false;act.disabled=false;act.textContent=S.i+1<S.items.length?"次へ":"結果を見る";
  act.onclick=()=>{S.i++;S.i<S.items.length?show():result()};
 }
 opts.forEach(b=>b.onclick=()=>{
  if(done)return;const i=+b.dataset.i;
  if(multi){sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle("sel");act.disabled=sel.size!==q.k}
  else{sel=new Set([i]);grade()}
 });
 if(multi)act.onclick=()=>{if(sel.size===q.k)grade()};
 window.scrollTo(0,0);
}

function result(){closePop();
 const n=S.res.length,pct=Math.round(S.score/n*100),d=EX[S.exam];
 const mins=Math.floor((Date.now()-S.t0)/60000);
 const by={};S.res.forEach(r=>{(by[r.q.d]=by[r.q.d]||{d:r.q.d,c:0,t:0}).t++;if(r.right)by[r.q.d].c++});
 store.hist.push({date:new Date().toLocaleDateString("ja-JP"),exam:d.code,mode:S.mode,score:S.score,total:n});
 store.hist=store.hist.slice(-30);save();
 const wrong=S.res.filter(r=>!r.right);
 app.innerHTML=`
 <h1>結果</h1>
 <div class="card"><p class="res">${S.score} / ${n} <small style="font-size:1rem">(${pct}%)</small></p>
 <p class="sub">${d.code} ${S.mode==="real"?"本番形式":""} · 所要 ${mins}分${S.mode==="real"?` / 本番は${d.minutes}分`:""}<br>
 ${pct>=72?"合格ライン(約72%)を超えています 🎉":"実試験の合格スコアは720/1000。弱いドメインから復習しましょう。"}(※目安であり、実際のスケールドスコアとは異なります)</p>
 <h2>ドメイン別</h2>
 ${Object.values(by).sort((a,b)=>a.d-b.d).map(x=>{const p=Math.round(x.c/x.t*100);return `<div class="dom"><span>D${x.d} ${d.dom[x.d-1]}</span><div class="bar"><i style="width:${p}%"></i></div><span>${x.c}/${x.t}</span></div>`}).join("")}</div>
 ${wrong.length?`<h2>間違えた問題の復習 (${wrong.length}問)</h2>${wrong.map(r=>`<div class="card"><span class="tag">${d.code} D${r.q.d} ${dname(r.q)}</span><div class="q" style="font-size:.95rem">${bi(r.q.en,r.q.ja)}</div>
  <ul class="rv">${r.q.o.map((x,i)=>`<li class="${i<r.q.k?'c':''}">${bi(x[0],x[1])}<div class="why ${i<r.q.k?'c':'w'}"><b>${i<r.q.k?'✓ 正解':'✗ 誤り'}</b>${hl(x[2])}</div></li>`).join("")}</ul>
  <div class="exp">ポイント:${hl(r.q.e)}</div></div>`).join("")}`:""}
 <button class="btn" id="again">もう一度</button><div style="height:8px"></div><button class="btn ghost" id="hm">ホームへ</button>`;
 $("#again").onclick=()=>start();
 $("#hm").onclick=home;window.scrollTo(0,0);
}
home();
