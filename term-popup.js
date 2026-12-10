/* 用語のタップ説明(index.html / ccar.html 共用)
   用語集 glossary-data.js の語を本文中で見つけて点線を付け、タップで説明を出す。
   ハイライトの有効・無効はページ側が setGlossaryEnabled() で渡す。 */
const $=s=>document.querySelector(s);
const esc=s=>s.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
// ページ側の設定(オフなら点線を付けない)を読むための関数。既定は常に有効
let glEnabled=()=>true;
function setGlossaryEnabled(fn){glEnabled=fn}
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
 if(!GRE||!glEnabled())return esc(s);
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
