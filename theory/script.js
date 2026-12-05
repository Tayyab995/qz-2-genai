// Generic behaviour: theme toggle, open dropdown from #hash, show/hide all.
function toggleTheme(){
  const r=document.documentElement;
  const dark = r.dataset.theme ? r.dataset.theme==="dark" : matchMedia('(prefers-color-scheme: dark)').matches;
  r.dataset.theme = dark ? "light" : "dark";
  try{localStorage.setItem('theme',r.dataset.theme)}catch(e){}
}
try{const t=localStorage.getItem('theme'); if(t) document.documentElement.dataset.theme=t;}catch(e){}
function openHash(){const el=location.hash&&document.querySelector(location.hash); if(el&&el.tagName==='DETAILS'){el.open=true; el.scrollIntoView();}}
addEventListener('hashchange',openHash); openHash();
function setAll(o){document.querySelectorAll('details.part').forEach(d=>d.open=o)}

/* ---- gradient lab: one neuron, forward -> loss -> gradient -> update ---- */
const sig=z=>1/(1+Math.exp(-z));
const ACT={
  sigmoid:{f:sig, d:z=>sig(z)*(1-sig(z)), dTxt:"ŷ(1−ŷ)"},
  tanh:{f:Math.tanh, d:z=>1-Math.tanh(z)**2, dTxt:"1−ŷ²"},
  relu:{f:z=>Math.max(0,z), d:z=>z>0?1:0, dTxt:"1 if z>0 else 0"},
  linear:{f:z=>z, d:()=>1, dTxt:"1"}
};
const LOSS={
  bce:{L:(p,y)=>-(y*Math.log(p)+(1-y)*Math.log(1-p)), d:(p,y)=>(p-y)/(p*(1-p)), txt:"−[y·ln ŷ + (1−y)·ln(1−ŷ)]", dTxt:"(ŷ−y) / (ŷ(1−ŷ))"},
  half:{L:(p,y)=>0.5*(p-y)**2, d:(p,y)=>p-y, txt:"½(ŷ−y)²", dTxt:"ŷ−y"},
  mse:{L:(p,y)=>(p-y)**2, d:(p,y)=>2*(p-y), txt:"(ŷ−y)²", dTxt:"2(ŷ−y)"}
};
const f4=v=>Number.isFinite(v)?(+v.toFixed(4)).toString():"undefined";
function lab(){
  const g=id=>parseFloat(document.getElementById(id).value)||0;
  const x1=g('x1'),x2=g('x2'),w1=g('w1'),w2=g('w2'),b=g('b'),y=g('y'),eta=g('eta');
  const a=ACT[document.getElementById('act').value], l=LOSS[document.getElementById('loss').value];
  const z=w1*x1+w2*x2+b, p=a.f(z), L=l.L(p,y), dLdp=l.d(p,y), fp=a.d(z), d=dLdp*fp;
  const gw1=d*x1, gw2=d*x2, gb=d;
  const n1=w1-eta*gw1, n2=w2-eta*gw2, nb=b-eta*gb, z2=n1*x1+n2*x2+nb, p2=a.f(z2);
  document.getElementById('labout').innerHTML=`
  <li><b>Forward</b> z = w₁x₁ + w₂x₂ + b = ${f4(w1)}·${f4(x1)} + ${f4(w2)}·${f4(x2)} + ${f4(b)} = <b>${f4(z)}</b></li>
  <li>ŷ = f(z) = <b>${f4(p)}</b></li>
  <li><b>Loss</b> L = ${l.txt} = <b>${f4(L)}</b></li>
  <li>∂L/∂ŷ = ${l.dTxt} = ${f4(dLdp)} &nbsp;·&nbsp; f′(z) = ${a.dTxt} = ${f4(fp)}</li>
  <li><b>δ</b> = ∂L/∂z = ∂L/∂ŷ · f′(z) = <b>${f4(d)}</b></li>
  <li><b>Gradients</b> ∂L/∂w₁ = δ·x₁ = ${f4(gw1)}, ∂L/∂w₂ = δ·x₂ = ${f4(gw2)}, ∂L/∂b = δ = ${f4(gb)}</li>
  <li><b>Update</b> w ← w − η·grad → w₁ = <b>${f4(n1)}</b>, w₂ = <b>${f4(n2)}</b>, b = <b>${f4(nb)}</b></li>
  <li>New guess ŷ = ${f4(p2)} (was ${f4(p)}, target ${f4(y)}) → new loss ${f4(l.L(p2,y))}</li>`;
  const bad=document.getElementById('act').value!=='sigmoid'&&document.getElementById('loss').value==='bce';
  document.getElementById('labnote').textContent=bad?"BCE needs ŷ strictly in (0,1), so pair it with sigmoid. Other activations can give ŷ ≤ 0 → log blows up.":"";
}
if(document.getElementById('labout')){document.querySelectorAll('.lab input,.lab select').forEach(e=>e.addEventListener('input',lab));lab();}

/* ---- activation explorer ---- */
function actx(){
  const z=parseFloat(document.getElementById('zs').value);
  document.getElementById('zv').textContent=z.toFixed(1);
  const W=520,H=200,X=v=>(v+6)/12*W,Y=v=>H-(v+1.2)/3.4*H;
  const path=f=>{let s="";for(let i=0;i<=120;i++){const t=-6+i/10;s+=(i?"L":"M")+X(t).toFixed(1)+","+Y(Math.min(2.2,f(t))).toFixed(1)}return s};
  const C={s:"var(--accent)",t:"var(--blue)",r:"var(--green)"};
  document.getElementById('plot').innerHTML=`
   <line x1="0" x2="${W}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line)"/><line x1="${X(0)}" x2="${X(0)}" y1="0" y2="${H}" stroke="var(--line)"/>
   <line x1="0" x2="${W}" y1="${Y(1)}" y2="${Y(1)}" stroke="var(--line)" stroke-dasharray="4"/><line x1="0" x2="${W}" y1="${Y(-1)}" y2="${Y(-1)}" stroke="var(--line)" stroke-dasharray="4"/>
   <path d="${path(sig)}" fill="none" stroke="${C.s}" stroke-width="2.5"/>
   <path d="${path(Math.tanh)}" fill="none" stroke="${C.t}" stroke-width="2.5"/>
   <path d="${path(t=>Math.max(0,t))}" fill="none" stroke="${C.r}" stroke-width="2.5"/>
   <line x1="${X(z)}" x2="${X(z)}" y1="0" y2="${H}" stroke="var(--muted)" stroke-dasharray="3"/>
   <circle cx="${X(z)}" cy="${Y(sig(z))}" r="5" fill="${C.s}"/><circle cx="${X(z)}" cy="${Y(Math.tanh(z))}" r="5" fill="${C.t}"/><circle cx="${X(z)}" cy="${Y(Math.min(2.2,Math.max(0,z)))}" r="5" fill="${C.r}"/>
   <text x="4" y="${Y(1)-4}" font-size="11" fill="var(--muted)">1</text><text x="4" y="${Y(-1)+12}" font-size="11" fill="var(--muted)">−1</text>`;
  const s=sig(z),t=Math.tanh(z);
  document.getElementById('avals').innerHTML=`
   <div style="color:var(--accent)">σ(z) = ${s.toFixed(4)}<br>σ′ = ${(s*(1-s)).toFixed(4)}</div>
   <div style="color:var(--blue)">tanh(z) = ${t.toFixed(4)}<br>tanh′ = ${(1-t*t).toFixed(4)}</div>
   <div style="color:var(--green)">ReLU(z) = ${Math.max(0,z).toFixed(4)}<br>ReLU′ = ${z>0?1:0}</div>`;
}
if(document.getElementById('zs')){document.getElementById('zs').addEventListener('input',actx);actx();}
