const CATS={Food:"#e4572e",Rent:"#7b5cff",Transport:"#1f8ef1",Shopping:"#e83e8c",Bills:"#f2a900",Health:"#0f9d75",Fun:"#00b8d9",Other:"#8892a6"};
const EXP=Object.keys(CATS), $=id=>document.getElementById(id);
const inr=n=>"₹"+Math.round(n).toLocaleString("en-IN");
const ym=d=>d.slice(0,7);
const today=new Date(), iso=d=>d.toISOString().slice(0,10);
const thisM=iso(today).slice(0,7);
let S=null;

function load(){try{const r=localStorage.getItem("ledgerly3");if(r)return JSON.parse(r)}catch(e){}return {tx:[],budget:{},next:1,salary:0}}
function save(){try{localStorage.setItem("ledgerly3",JSON.stringify(S))}catch(e){}}
S=load();

const inScope=t=>ym(t.date)===thisM;
const sum=(a,f)=>a.reduce((s,x)=>s+(f(x)?x.amt:0),0);

function render(){
  const cur=S.tx.filter(inScope), sal=S.salary||0;
  const dep=sum(cur,x=>x.type==="in"), spent=sum(cur,x=>x.type==="out");
  const inc=sal+dep, sav=inc-spent, rate=inc?Math.round(sav/inc*100):0;
  $("sal").value=sal||"";
  $("dep").textContent=inr(dep); $("inc").textContent=inr(inc); $("spent").textContent=inr(spent);
  $("sav").textContent=(sav<0?"−":"")+inr(Math.abs(sav));
  $("sav").style.color=sav<0?"#ff8a6b":"#5df0c0";
  $("savNote").textContent=inc?(sav<0?"Overspent by "+inr(-sav)+" this month":"You kept "+rate+"% of your income"):"Enter your monthly salary to begin";
  $("mLbl").textContent=today.toLocaleString("en",{month:"long",year:"numeric"});
  donut(cur); bars(); budgets(); list(cur);
}

function donut(cur){
  const by={};cur.filter(x=>x.type==="out").forEach(x=>by[x.cat]=(by[x.cat]||0)+x.amt);
  const tot=Object.values(by).reduce((a,b)=>a+b,0);
  let off=25,h='<circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--chip)" stroke-width="4"/>',lg="";
  Object.entries(by).sort((a,b)=>b[1]-a[1]).forEach(([c,v])=>{
    const p=v/tot*100;
    h+=`<circle cx="18" cy="18" r="15.9" fill="none" stroke="${CATS[c]||CATS.Other}" stroke-width="4" stroke-dasharray="${p} ${100-p}" stroke-dashoffset="${off}"/>`;
    off-=p; lg+=`<div><span><i style="background:${CATS[c]||CATS.Other}"></i>${c}</span><b>${inr(v)}</b></div>`;
  });
  h+=`<text x="18" y="19" text-anchor="middle" font-size="4.2" font-weight="700" fill="var(--ink)">${tot?inr(tot):"No spend"}</text>`;
  $("donut").innerHTML=h; $("legend").innerHTML=lg||'<div class="empty">Add an expense to see the split.</div>';
}

function bars(){
  const ms=[];for(let k=5;k>=0;k--){const d=new Date(today.getFullYear(),today.getMonth()-k,1);ms.push(iso(d).slice(0,7))}
  const data=ms.map(m=>({m,i:(S.salary||0)+sum(S.tx.filter(x=>ym(x.date)===m),x=>x.type==="in"),o:sum(S.tx.filter(x=>ym(x.date)===m),x=>x.type==="out")}));
  const mx=Math.max(1,...data.flatMap(d=>[d.i,d.o])), H=130;let h="";
  data.forEach((d,k)=>{const x=10+k*48,hi=d.i/mx*H,ho=d.o/mx*H;
    h+=`<rect x="${x}" y="${H-hi+10}" width="17" height="${hi}" rx="4" fill="var(--in)"><title>${d.m} deposited ${inr(d.i)}</title></rect>`;
    h+=`<rect x="${x+19}" y="${H-ho+10}" width="17" height="${ho}" rx="4" fill="var(--out)"><title>${d.m} spent ${inr(d.o)}</title></rect>`;
    h+=`<text x="${x+18}" y="162" text-anchor="middle" font-size="10" fill="var(--mute)">${new Date(d.m+"-01").toLocaleString("en",{month:"short"})}</text>`;
  });
  $("bars").innerHTML=h;
}

function budgets(){
  const cur=S.tx.filter(x=>x.type==="out"&&ym(x.date)===thisM);
  $("bud").innerHTML=EXP.map(c=>{
    const used=sum(cur,x=>x.cat===c), lim=S.budget[c]||0, p=lim?Math.min(used/lim*100,100):0, over=lim&&used>lim;
    const col=over?"var(--out)":p>80?"#f2a900":"var(--in)";
    return `<div><div class="top"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;background:${CATS[c]}"></i>${c}</span>
    <span class="${over?"warn":""}">${inr(used)} of <input type="number" min="0" value="${lim}" data-c="${c}" aria-label="${c} budget"></span></div>
    <div class="track"><div style="width:${p}%;background:${col}"></div></div></div>`}).join("");
  document.querySelectorAll("#bud input").forEach(i=>i.onchange=()=>{S.budget[i.dataset.c]=Math.max(0,+i.value||0);save();budgets()});
}

function list(cur){
  const rows=[...cur].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).slice(0,40);
  $("list").innerHTML=rows.length?rows.map(t=>{
    const c=t.type==="in"?"var(--in)":(CATS[t.cat]||CATS.Other);
    return `<div class="tx"><div class="ic" style="background:${c}">${t.type==="in"?"+":t.cat[0]}</div>
    <div><div>${esc(t.note||t.cat)}</div><small>${t.cat} · ${new Date(t.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</small></div>
    <div class="amt ${t.type}">${t.type==="in"?"+":"−"}${inr(t.amt)}</div>
    <button class="del" data-id="${t.id}" aria-label="Delete transaction">×</button></div>`}).join(""):'<div class="empty">No transactions yet. Add your first deposit or expense.</div>';
  document.querySelectorAll(".del").forEach(b=>b.onclick=()=>{S.tx=S.tx.filter(x=>x.id!=b.dataset.id);save();render()});
}
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function cats(){
  const t=document.querySelector('input[name=t]:checked').value;
  $("c").innerHTML=(t==="in"?["Deposit"]:EXP).map(c=>`<option>${c}</option>`).join("");
}
document.querySelectorAll("input[name=t]").forEach(r=>r.onchange=cats);
$("d").value=iso(today); cats();
$("f").onsubmit=e=>{e.preventDefault();
  S.tx.push({id:S.next++,type:document.querySelector('input[name=t]:checked').value,amt:+$("a").value,cat:$("c").value,note:$("n").value.trim(),date:$("d").value});
  save();$("a").value="";$("n").value="";render()};
const rowHTML=()=>`<div class="qrow"><input placeholder="Expense name (e.g. Mobile recharge)" maxlength="40" aria-label="Expense name"><input type="number" min="0" step="0.01" placeholder="Amount ₹" aria-label="Amount"><select aria-label="Category">${EXP.map(c=>`<option>${c}</option>`).join("")}</select></div>`;
const resetRows=()=>{$("qr").innerHTML=rowHTML().repeat(3);qtot()};
function qtot(){
  const t=[...document.querySelectorAll("#qr .qrow input[type=number]")].reduce((a,i)=>a+(+i.value>0?+i.value:0),0);
  const cur=S.tx.filter(inScope),left=(S.salary||0)+sum(cur,x=>x.type==="in")-sum(cur,x=>x.type==="out")-t;
  $("qt").innerHTML='Total of these expenses: <span style="color:var(--out)">'+inr(t)+'</span><br>Money left after saving them: <span style="color:'+(left<0?'var(--out)':'var(--in)')+'">'+(left<0?"−":"")+inr(Math.abs(left))+'</span>';
}
resetRows();
$("qa").onclick=()=>$("qr").insertAdjacentHTML("beforeend",rowHTML());
$("qr").addEventListener("input",qtot);
$("sal").addEventListener("change",qtot);
$("qd").value=iso(today);
$("q").onsubmit=e=>{e.preventDefault();
  document.querySelectorAll("#qr .qrow").forEach(r=>{const [n,a,c]=r.children,v=+a.value;
    if(v>0)S.tx.push({id:S.next++,type:"out",amt:v,cat:c.value,note:n.value.trim()||c.value,date:$("qd").value})});
  resetRows();save();render()};
let rs=0;$("reset").onclick=()=>{
  if(!rs){rs=1;$("reset").textContent="Click again to confirm";setTimeout(()=>{rs=0;$("reset").textContent="Reset all data"},4000);return}
  S={tx:[],budget:{},next:1,salary:0};save();rs=0;$("reset").textContent="Reset all data";render()};
$("sal").onchange=()=>{S.salary=Math.max(0,+$("sal").value||0);save();render()};
render();