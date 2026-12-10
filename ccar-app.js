/* CCAR 練習アプリ (CCAR-F / CCAR-P 共通)
   データは data-ccar-f.js / data-ccar-p.js の CCARF / CCARP。
   q = [domain, scenario, en, ja, [[en, ja, 選択肢の解説], ...], ポイント, 正解数k, 公式サンプルか,
        資料(省略可: {c:見出し, b:本文})] */
// 設定ファイル・ログ・トレース・評価結果などの資料を等幅で表示する。用語のハイライトはかけない。
const artBlock=a=>a?`<div class="art"><div class="artc">${esc(a.c)}</div><pre>${esc(a.b)}</pre></div>`:"";
const app=$("#app");
const EX={F:CCARF,P:CCARP};
const LS="ccar-quiz-v1";
let store;try{store=JSON.parse(localStorage.getItem(LS))}catch(e){}
if(!store)store={wrong:{},hist:[]};
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(store))}catch(e){}};
const LANGS=[["en","英語のみ"],["both","英語+日本語訳"],["ja","日本語のみ"]];
/* 全問を {id, exam, d, scen, en, ja, o, e, k, official} に展開 */
const Q=[];
Object.keys(EX).forEach(ex=>EX[ex].q.forEach((x,i)=>Q.push({
 id:ex+i,exam:ex,d:x[0],scen:x[1],en:x[2],ja:x[3],o:x[4],e:x[5],k:x[6]||1,official:!!x[7],art:x[8]||null
})));
let cfg={exam:"F",mode:"real",n:20,wrongOnly:false,domains:new Set(),pick:new Set(),lang:store.lang||"both",mock:store.mock!==0};
const allDom=ex=>new Set(EX[ex].dom.map((_,i)=>i+1));
// 本番形式で提示するシナリオ(本番は6つのうち4つ)。既定はランダムな4つ。
const shuffle0=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickDefault=ex=>new Set(EX[ex].scen.length?shuffle0(EX[ex].scen.map((_,i)=>i+1)).slice(0,4):[]);
cfg.domains=allDom(cfg.exam);
cfg.pick=pickDefault(cfg.exam);
let S=null;
function setLang(l){cfg.lang=l;store.lang=l;save();document.body.className="L-"+l}
setLang(cfg.lang);
setGlossaryEnabled(()=>!store.nogl);

const dname=q=>EX[q.exam].dom[q.d-1];
const scenOf=q=>q.scen?EX[q.exam].scen[q.scen-1]:null;
const langLabel=()=>({en:"訳: なし",both:"訳: 併記",ja:"訳: 日本語のみ"})[cfg.lang];
const base=()=>Q.filter(q=>q.exam===cfg.exam&&cfg.domains.has(q.d)&&(!cfg.wrongOnly||store.wrong[q.id]));

/* ===== 出題セットの作成 ===== */
// 本番形式: F は6シナリオから4つを選びシナリオ順に、P はドメイン比率に沿って抽出する
function buildReal(){
 const d=EX[cfg.exam],p=base();
 if(d.scen.length){
  // 選んだシナリオから均等に取る(後ろのシナリオだけが削られないようにする)
  const pick=[...cfg.pick].sort((a,b)=>a-b);
  const per=Math.floor(d.items/pick.length);
  let rest=d.items-per*pick.length;
  const out=[];
  pick.forEach(si=>{
   const quota=per+(rest>0?1:0); if(rest>0)rest--;
   shuffle(p.filter(q=>q.scen===si)).slice(0,quota).forEach(q=>out.push(q));
  });
  return out.slice(0,d.items);
 }
 // ドメインごとの出題数。四捨五入だと合計が items を超えるので、
 // 小数部の大きい順に1問ずつ配って合計をちょうど items に合わせる
 const exact=d.dom.map((_,i)=>d.weight[i]/100*d.items);
 const want=exact.map(x=>Math.floor(x));
 let rest=d.items-want.reduce((a,b)=>a+b,0);
 exact.map((x,i)=>[x-want[i],i]).sort((a,b)=>b[0]-a[0]).forEach(([,i])=>{if(rest>0){want[i]++;rest--}});
 const out=[];
 d.dom.forEach((_,i)=>shuffle(p.filter(q=>q.d===i+1)).slice(0,want[i]).forEach(q=>out.push(q)));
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
 const pick=[...cfg.pick];
 const per=Math.floor(d.items/(pick.length||1));
 let rest=d.items-per*pick.length,n=0;
 pick.forEach(si=>{
  const quota=per+(rest>0?1:0); if(rest>0)rest--;
  n+=Math.min(quota,base().filter(q=>q.scen===si).length);
 });
 return Math.min(d.items,n);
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
 ${cfg.mode==="real"?`<p class="sub" style="margin:10px 0 4px;font-size:.82rem">採点のしかた(本番形式のみ):</p>
 <div class="row" id="mk"><button class="chip sm ${cfg.mock?'on':''}" data-v="1">最後にまとめて(模試)</button><button class="chip sm ${cfg.mock?'':'on'}" data-v="0">その場で採点</button></div>`:""}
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
 <small class="note">CCAR-F は${EX.F.q.length}問(公式サンプル12問を収録)、CCAR-P は${EX.P.q.length}問(公式サンプル3問を収録)。CCAR-F の本番形式は、本番と同じく6シナリオから4つを抽選して出題します(そのためドメインの比率はシナリオの抽選で変動します)。CCAR-P の本番形式は、ドメインの比率を本番のブループリントに合わせて抽出します。本番形式では制限時間を過ぎるとその場で終了して採点します。模試を選ぶと、正解と解説は最後にまとめて表示します。「Select 2」と書かれた問題は複数選択です。設定ファイル・ログ・トレース・評価結果などの資料を読ませる問題も収録しています。問題文と選択肢は英語の原文と日本語訳を収録し、採点後はすべての選択肢について正解・誤りの理由を表示します。選択肢の並びは毎回ランダムです。</small>`;
 $("#ex").onclick=e=>{const v=e.target.dataset.v;if(v){cfg.exam=v;cfg.domains=allDom(v);cfg.pick=pickDefault(v);home()}};
 $("#md").onclick=e=>{const v=e.target.dataset.v;if(v){cfg.mode=v;home()}};
 const sc=$("#sc");if(sc)sc.onclick=e=>{
  if(e.target.id==="sr"){cfg.pick=pickDefault(cfg.exam);home();return}
  const v=+e.target.dataset.v;
  if(v){cfg.pick.has(v)?cfg.pick.delete(v):cfg.pick.add(v);if(!cfg.pick.size)cfg.pick=pickDefault(cfg.exam);home()}
 };
 const nn=$("#nn");if(nn)nn.onclick=e=>{const v=+e.target.dataset.v;if(v){cfg.n=v;home()}};
 const mk=$("#mk");if(mk)mk.onclick=e=>{const v=e.target.dataset.v;if(v){cfg.mock=v==="1";store.mock=cfg.mock?1:0;save();home()}};
 $("#wo").onclick=()=>{cfg.wrongOnly=!cfg.wrongOnly;home()};
 $("#dm").onclick=e=>{const v=+e.target.dataset.v;if(v){cfg.domains.has(v)?cfg.domains.delete(v):cfg.domains.add(v);if(!cfg.domains.size)cfg.domains=allDom(cfg.exam);home()}};
 $("#lg").onclick=e=>{const v=e.target.dataset.v;if(v){setLang(v);home()}};
 const gt=$("#gt");if(gt)gt.onclick=e=>{const v=e.target.dataset.v;if(v){store.nogl=v==="0";save();home()}};
 $("#go").onclick=()=>start();
 const rs=$("#rs");if(rs)rs.onclick=()=>{if(rs.dataset.c){store={wrong:{},hist:[],lang:cfg.lang,nogl:store.nogl};save();home()}else{rs.dataset.c=1;rs.textContent="本当に削除する(もう一度タップ)"}};
 window.scrollTo(0,0);
}

/* ===== 出題 ===== */
// 模試モードでは採点と解説を最後にまとめる。本番形式では既定でオン。
function start(){
 const set=buildSet();
 if(!set.length)return;
 const items=set.map(q=>({q,opts:shuffle(q.o.map((x,i)=>({en:x[0],ja:x[1],why:x[2],ok:i<q.k}))),sel:new Set(),flag:false,graded:false}));
 S={items,i:0,score:0,res:[],mode:cfg.mode,exam:cfg.exam,
    mock:cfg.mode==="real"&&cfg.mock,
    limit:cfg.mode==="real"?EX[cfg.exam].minutes*60:0,t0:Date.now(),open:true,over:false};
 show();
}
const left=()=>S.limit-Math.floor((Date.now()-S.t0)/1000);
function clock(){
 if(!S||!S.limit)return"";
 const t=left();
 if(t<=0)return"時間切れ";
 return `残り ${Math.floor(t/60)}:${String(t%60).padStart(2,"0")}`;
}
let timer=null;
// 残り時間の更新。問題を切り替えるたびに呼ばれるので、前のタイマーは必ず止める。
// 0になったら本番と同じようにその場で終了して採点する。
function tick(){
 if(timer){clearTimeout(timer);timer=null}
 if(!S||!S.limit||S.over)return;
 if(left()<=0){S.over=true;finish(true);return}
 const el=$("#clk");
 if(!el)return;
 el.textContent=clock();
 timer=setTimeout(tick,1000);
}
// まだ採点していない問題をまとめて採点して結果画面へ進む。
// all=true は時間切れ・最後まで解答した場合(未回答は誤答)。false は途中終了。
function finish(all){
 if(timer){clearTimeout(timer);timer=null}
 const upto=all?S.items.length:S.i+(S.items[S.i].sel.size?1:0);
 for(let n=0;n<upto;n++){
  const it=S.items[n];
  if(it.graded)continue;
  it.graded=true;
  const answered=it.sel.size>0;
  const right=answered&&it.opts.every((o,j)=>o.ok===it.sel.has(j));
  if(right){S.score++;delete store.wrong[it.q.id]}else store.wrong[it.q.id]=1;
  S.res.push({q:it.q,right,it,answered});
 }
 save();
 S.res.length?result():home();
}

function show(){closePop();
 const it=S.items[S.i],q=it.q,multi=q.k>1,sc=scenOf(q),mock=S.mock;
 const prev=S.i>0?S.items[S.i-1].q:null;
 const newScen=sc&&(!prev||prev.scen!==q.scen||prev.exam!==q.exam);
 if(newScen)S.open=true;
 let done=false;
 const sel=it.sel;
 app.innerHTML=`
 <div class="top"><span>${S.i+1} / ${S.items.length}${S.limit?` · <span id="clk">${clock()}</span>`:""}</span><span class="row" style="gap:6px">${mock?`<button class="chip sm" id="fg">${it.flag?"🚩 あやしい":"あやしい"}</button>`:""}<button class="chip sm" id="tl">${langLabel()}</button><button class="chip sm" id="quit">終了</button></span></div>
 <div class="bar"><i style="width:${S.i/S.items.length*100}%"></i></div>
 ${sc?`<div class="card" id="sccard" style="padding:12px 14px">
   <button class="chip sm" id="sct" style="float:right">${S.open?"閉じる":"開く"}</button>
   <span class="tag">シナリオ${q.scen}</span>
   <div style="font-weight:700;font-size:.95rem;margin-bottom:${S.open?"8px":"0"}">${bi(sc.t,sc.tj)}</div>
   <div id="scbody" ${S.open?"":"hidden"} style="font-size:.92rem">${bi(sc.en,sc.ja)}</div>
  </div>`:""}
 <div class="card">
  <span class="tag">${EX[q.exam].code} · D${q.d} ${dname(q)}${q.official?" · 公式サンプル":""}</span>
  ${artBlock(q.art)}
  <div class="q">${bi(q.en,q.ja)}</div>
  ${multi?`<p class="hint">Select ${q.k}(${q.k}つ選択)</p>`:""}
  <div id="opts">${it.opts.map((o,i)=>`<button class="opt${sel.has(i)?" sel":""}" data-i="${i}"><b>${"ABCDEF"[i]}.</b><div class="ot">${bi(o.en,o.ja)}</div></button>`).join("")}</div>
  <div id="fb"></div>
  <button class="btn" id="act" ${mock?"":(multi?'disabled':'hidden')}>${mock?(S.i+1<S.items.length?"次へ":"採点する"):"回答する"}</button>
 </div>`;
 const act=$("#act"),opts=[...document.querySelectorAll(".opt")];
 $("#quit").onclick=()=>{S.res.length||S.items.some(x=>x.sel.size)?finish(false):home()};
 $("#tl").onclick=()=>{const order=["en","both","ja"];setLang(order[(order.indexOf(cfg.lang)+1)%3]);$("#tl").textContent=langLabel()};
 const sct=$("#sct");if(sct)sct.onclick=()=>{S.open=!S.open;$("#scbody").hidden=!S.open;sct.textContent=S.open?"閉じる":"開く"};
 const fg=$("#fg");if(fg)fg.onclick=()=>{it.flag=!it.flag;fg.textContent=it.flag?"🚩 あやしい":"あやしい"};
 if(S.limit)tick();
 // その場採点(模試モードではない場合)
 function grade(){
  done=true;it.graded=true;
  const right=it.opts.every((o,i)=>o.ok===sel.has(i));
  opts.forEach((b,i)=>{
   const o=it.opts[i];b.classList.add("dis");b.setAttribute("aria-disabled","true");b.classList.remove("sel");
   if(o.ok)b.classList.add("ok");else if(sel.has(i))b.classList.add("ng");
   b.querySelector(".ot").insertAdjacentHTML("beforeend",`<div class="why ${o.ok?'c':'w'}"><b>${o.ok?'✓ 正解':'✗ 誤り'}${sel.has(i)?'(あなたの回答)':''}</b>${hl(o.why)}</div>`);
  });
  if(right){S.score++;delete store.wrong[q.id]}else store.wrong[q.id]=1;
  S.res.push({q,right,it,answered:true});save();
  $("#fb").innerHTML=`<div class="exp"><b>${right?"✅ 正解":"❌ 不正解"}</b><br>ポイント:${hl(q.e)}</div>`;
  act.hidden=false;act.disabled=false;act.textContent=S.i+1<S.items.length?"次へ":"結果を見る";
  act.onclick=()=>{S.i++;S.i<S.items.length?show():finish(true)};
 }
 opts.forEach(b=>b.onclick=()=>{
  if(done)return;const i=+b.dataset.i;
  if(mock){
   // 模試モード: 採点も解説もせず、選択だけを記録して次へ進む
   if(multi){sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle("sel")}
   else{sel.clear();sel.add(i);opts.forEach(x=>x.classList.remove("sel"));b.classList.add("sel")}
  }
  else if(multi){sel.has(i)?sel.delete(i):sel.add(i);b.classList.toggle("sel");act.disabled=sel.size!==q.k}
  else{sel.clear();sel.add(i);grade()}
 });
 if(mock)act.onclick=()=>{S.i++;S.i<S.items.length?show():finish(true)};
 else if(multi)act.onclick=()=>{if(sel.size===q.k)grade()};
 window.scrollTo(0,0);
}

// 1問の復習表示。出題時に表示した並び順と自分の回答をそのまま再現する。
function review(r){
 const d=EX[r.q.exam],opts=r.it?r.it.opts:r.q.o.map((x,i)=>({en:x[0],ja:x[1],why:x[2],ok:i<r.q.k}));
 const sel=r.it?r.it.sel:new Set();
 return `<div class="card"><span class="tag">${d.code} D${r.q.d} ${dname(r.q)}${r.q.official?" · 公式サンプル":""}${r.it&&r.it.flag?" · 🚩あやしい":""}${r.answered===false?" · 未回答":""}</span>
  ${artBlock(r.q.art)}
  <div class="q" style="font-size:.95rem">${bi(r.q.en,r.q.ja)}</div>
  <ul class="rv">${opts.map((o,i)=>`<li class="${o.ok?'c':''}">${bi(o.en,o.ja)}<div class="why ${o.ok?'c':'w'}"><b>${o.ok?'✓ 正解':'✗ 誤り'}${sel.has(i)?'(あなたの回答)':''}</b>${hl(o.why)}</div></li>`).join("")}</ul>
  <div class="exp">ポイント:${hl(r.q.e)}</div></div>`;
}

function result(){closePop();
 if(timer){clearTimeout(timer);timer=null}
 const n=S.res.length,pct=Math.round(S.score/n*100),d=EX[S.exam];
 const mins=Math.floor((Date.now()-S.t0)/60000);
 const by={};S.res.forEach(r=>{(by[r.q.d]=by[r.q.d]||{d:r.q.d,c:0,t:0}).t++;if(r.right)by[r.q.d].c++});
 store.hist.push({date:new Date().toLocaleDateString("ja-JP"),exam:d.code,mode:S.mode,score:S.score,total:n});
 store.hist=store.hist.slice(-30);save();
 const wrong=S.res.filter(r=>!r.right);
 const flagged=S.res.filter(r=>r.right&&r.it&&r.it.flag);
 const unanswered=S.res.filter(r=>r.answered===false).length;
 app.innerHTML=`
 <h1>結果</h1>
 <div class="card"><p class="res">${S.score} / ${n} <small style="font-size:1rem">(${pct}%)</small></p>
 <p class="sub">${d.code}${S.mode==="real"?(S.mock?" 本番形式(模試)":" 本番形式"):""} · 所要 ${mins}分${S.limit?` / 制限 ${d.minutes}分${S.over?" ・時間切れで終了":""}`:""}${unanswered?` / 未回答 ${unanswered}問`:""}<br>
 ${pct>=72?"正答率72%を超えています 🎉":"まずは正答率72%を目安に、弱いドメインから復習しましょう。"}<br>
 <small>※実試験の合格は1000点換算で720点です。正答率72%とは一致しないので、この数字は目安として見てください。</small></p>
 <h2>ドメイン別</h2>
 ${Object.values(by).sort((a,b)=>a.d-b.d).map(x=>{const p=Math.round(x.c/x.t*100);return `<div class="dom"><span>D${x.d} ${d.dom[x.d-1]}</span><div class="bar"><i style="width:${p}%"></i></div><span>${x.c}/${x.t}</span></div>`}).join("")}</div>
 ${wrong.length?`<h2>間違えた問題の復習 (${wrong.length}問)</h2>${wrong.map(review).join("")}`:""}
 ${flagged.length?`<h2>正解したが「あやしい」と付けた問題 (${flagged.length}問)</h2>${flagged.map(review).join("")}`:""}
 <button class="btn" id="again">もう一度</button><div style="height:8px"></div><button class="btn ghost" id="hm">ホームへ</button>`;
 $("#again").onclick=()=>start();
 $("#hm").onclick=home;window.scrollTo(0,0);
}
home();
