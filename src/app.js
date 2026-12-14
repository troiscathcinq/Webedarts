/* WebéDarts — source moderne, compilée en ES5 pour Safari iOS 9 par build.js */
if(!Object.entries)Object.entries=function(o){return Object.keys(o).map(function(k){return [k,o[k]]})};
if(!Object.values)Object.values=function(o){return Object.keys(o).map(function(k){return o[k]})};
if(!Element.prototype.matches)Element.prototype.matches=Element.prototype.webkitMatchesSelector;
if(!Element.prototype.closest)Element.prototype.closest=function(s){let e=this;while(e&&e.nodeType===1){if(e.matches(s))return e;e=e.parentNode}return null};

new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;const h=c.closest('table').rows[0].cells[i];c.setAttribute('data-l',h?h.textContent:'')}}).observe(document,{childList:true,subtree:true});

(function(){
const app=document.getElementById('app'),toastEl=document.getElementById('toast');
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const COLORS=['#b8323a','#14935a','#2f6fd6','#b9740f','#8443a8','#0f817a','#a8366a','#566573'];
const CR=[20,19,18,17,16,15,25];
const TYPES={x501:{n:'501',d:'Partir de 501 et finir pile à zéro',min:1},x301:{n:'301',d:'Même règle, partie plus courte',min:1},cricket:{n:'Cricket',d:'Fermer 15 à 20 et le bull',min:2},atc:{n:"Tour de l'horloge",d:'Toucher 1 à 20 dans l’ordre',min:1},killer:{n:'Killer',d:'Devenir killer et éliminer les autres',min:2}};
const RULES={x:"Chaque joueur retire ses points de 501 (ou 301) et doit tomber pile sur zéro. En sortie double, la dernière fléchette doit être un double ou le bull 50. Dépasser zéro, ou rester à 1 en sortie double, est un bust : la volée est annulée.",cricket:"Il faut fermer 15, 16, 17, 18, 19, 20 et le bull en les touchant trois fois (un double compte pour deux, un triple pour trois). Un numéro fermé rapporte ensuite des points tant qu'un adversaire ne l'a pas fermé. Gagne celui qui a tout fermé avec au moins autant de points que les autres.",atc:"Toucher 1, puis 2, et ainsi de suite jusqu'à 20, puis le bull si l'option est active. Le premier arrivé gagne.",killer:"Chaque joueur reçoit un numéro au hasard. Toucher le double de son numéro le rend killer. Un killer qui touche le double d'un adversaire lui retire une vie. Le dernier joueur en vie gagne."};

let cache={players:LS.get('fl.c.players',[]),games:LS.get('fl.c.games',[])};
let ops=LS.get('fl.ops',[]);
let cur=LS.get('fl.current',null);
let view=cur?'game':'home',mod=1,statPid=null,setup=null,edit=null,ask=null,lastGame=null,PL=[];

/* Stockage local uniquement (pas de synchronisation claude.ai sur cette version). */
function list(col){const m={};const order=[];for(const d of (cache[col]||[])){if(!(d.id in m))order.push(d.id);m[d.id]=d}
  for(const o of ops)if(o.col===col){if(o.data){if(!(o.id in m))order.push(o.id);m[o.id]=Object.assign({},o.data,{id:o.id})}else delete m[o.id]}
  return order.filter(id=>id in m).map(id=>m[id])}
const players=()=>list('players').filter(p=>p&&typeof p.name==='string').sort((a,b)=>(a.created||0)-(b.created||0));
const games=()=>list('games').filter(g=>g&&Array.isArray(g.pids)).sort((a,b)=>(b.end||0)-(a.end||0));
function write(col,id,data){const arr=(cache[col]||[]).filter(d=>d.id!==id);if(data)arr.push(Object.assign({},data,{id}));cache[col]=arr;LS.set('fl.c.'+col,arr)}
function saveCur(){LS.set('fl.current',cur)}
function toast(t){toastEl.textContent=t;toastEl.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>toastEl.classList.remove('on'),2400)}

function pById(id){for(const p of PL)if(p.id===id)return p;return null}
function nameOf(id,g){const p=pById(id);return p?p.name:(g&&g.names&&g.names[id])||'Joueur'}
function initials(n){return String(n||'').trim().split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase()||'?'}
function colorOf(id){let h=0;const s=String(id);for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return COLORS[h%COLORS.length]}
function av(id,g,cls=''){const p=pById(id),ph=p&&typeof p.photo==='string'&&p.photo.indexOf('data:image/')===0?p.photo:'';const c=colorOf(id);return `<span class="av ${cls}" style="background:${c};--c:${c}">${ph?`<img alt="" src="${esc(ph)}">`:esc(initials(nameOf(id,g)))}</span>`}
function dl(d){const s=d[0],m=d[1];if(!s)return 'Raté';if(s===25)return m===2?'Bull':'25';return (m===3?'T':m===2?'D':'')+s}
const p2=n=>(n<10?'0':'')+n;
function fmtDate(ms){if(!ms)return '';const d=new Date(ms);return p2(d.getDate())+'/'+p2(d.getMonth()+1)+'/'+d.getFullYear()+' '+p2(d.getHours())+':'+p2(d.getMinutes())}
function parseEv(s){if(Array.isArray(s))return s;if(typeof s!=='string'||!s)return [];return s.split(',').map(x=>x.split('.').map(Number))}
function range(n){const a=[];for(let i=0;i<n;i++)a.push(i);return a}
function pickNums(n){const a=range(20).map(i=>i+1);for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a.slice(0,n)}
function fill(n,v){const a=[];for(let i=0;i<n;i++)a.push(v);return a}
function repeat(s,n){let r='';for(let i=0;i<n;i++)r+=s;return r}

/* ---------- moteur de jeu : rejoue toutes les fléchettes ---------- */
const FIN=[16,20,8,18,12,10,14,4,6,2,19,17,15,13,11,9,7,5,3,1].map(i=>[i,2]);FIN.push([25,2]);
const ALL=[];for(let i=20;i>=1;i--)ALL.push([i,3]);ALL.push([25,2],[25,1]);for(let i=20;i>=1;i--)ALL.push([i,1]);for(let i=20;i>=1;i--)ALL.push([i,2]);
const coCache={};
const dcost=d=>d[0]===25?(d[1]===2?4:3):d[1]===1?1:d[1]===3?2:3;
const dv=d=>d[0]*d[1];
/* Finition conseillée : le moins de fléchettes possible, puis les cibles les plus simples (simple < triple < double), en finissant de préférence par D20, D16, D8… */
function checkout(r,left,dout){const key=r+'_'+left+'_'+(dout?1:0);if(key in coCache)return coCache[key];let res=null,rc=1e9;
  const LAST=dout?FIN:ALL,lc=d=>dout?FIN.indexOf(d)*0.05+(d[0]===25?1.5:0):dcost(d);
  if(r>=2-(dout?0:1)&&r<=(dout?170:180)){
    for(let n=1;n<=left&&!res;n++){
      for(const f of LAST){const rest=r-dv(f);if(rest<0)continue;
        if(n===1){if(rest===0&&lc(f)<rc){res=[f];rc=lc(f)}continue}
        for(const a of ALL){const r2=rest-dv(a);if(r2<0)continue;
          if(n===2){if(r2===0){const c=dcost(a)+lc(f);if(c<rc){res=[a,f];rc=c}}continue}
          for(const b of ALL){if(r2-dv(b)!==0)continue;const c=dcost(a)+dcost(b)+lc(f);if(c<rc){res=dv(a)>=dv(b)?[a,b,f]:[b,a,f];rc=c}}}}}}
  return coCache[key]=res}
function nextP(S,p){for(let i=1;i<=S.n;i++){const q=(p+i)%S.n;if(!S.out[q])return q}return p}
function endTurn(S,bust){const p=S.cur;S.last[p]={d:S.turn,bust:!!bust};S.turn=[];S.cur=nextP(S,p);if(S.scores)S.ts=S.scores[S.cur]}
function finish(S,p){S.done=true;S.winner=p;S.last[p]={d:S.turn};S.turn=[]}
function turnStat(st,t){if(t===180)st.t180++;else if(t>=140)st.t140++;else if(t>=100)st.t100++}
function lose(S,q,p,o){S.lives[q]--;
  if(S.lives[q]<=0){S.out[q]=true;S.msg=['bad',S.names[q]+' est éliminé'];const alive=S.out.map((x,i)=>x?-1:i).filter(i=>i>=0);
    if(alive.length===1){finish(S,alive[0]);return}if(q===p)endTurn(S)}
  else S.msg=['bad',S.names[q]+' perd une vie']}
const STEP={
  x(S,o,p,s,m){const st=S.st[p];st.legDarts++;const b=S.scores[p],v=s*m;
    if(o.dout&&(b===50||(b<=40&&b%2===0)))st.coAtt++;
    const a=b-v;
    if(a<0||(o.dout&&(a===1||(a===0&&m!==2)))){st.pts-=S.ts-b;S.scores[p]=S.ts;S.msg=['bad','Bust'];endTurn(S,true);return}
    S.scores[p]=a;st.pts+=v;
    if(a===0){const tot=S.ts;if(o.dout)st.coHit++;if(tot>st.hiCo)st.hiCo=tot;turnStat(st,tot);
      if(!st.bestLeg||st.legDarts<st.bestLeg)st.bestLeg=st.legDarts;S.st.forEach(x=>x.legDarts=0);S.legs[p]++;
      if(S.legs[p]>=o.legs){finish(S,p);return}
      S.last=fill(S.n,null);S.turn=[];S.scores=fill(S.n,S.start);S.legStart=(S.legStart+1)%S.n;S.leg++;S.cur=S.legStart;S.ts=S.start;
      S.msg=['ok',`Manche pour ${S.names[p]} (finition ${tot}). ${S.names[S.cur]} engage la manche ${S.leg}.`];return}
    if(S.turn.length===3)turnStat(st,S.ts-a)},
  cricket(S,o,p,s,m){const st=S.st[p];if(s<15)return;st.marks+=m;const mk=S.marks[p];const use=Math.max(0,Math.min(m,3-mk[s]));mk[s]+=use;const ex=m-use;
    if(ex>0&&S.marks.some((x,q)=>q!==p&&x[s]<3))S.pts[p]+=ex*s;
    if(CR.every(c=>mk[c]>=3)&&S.pts.every((x,q)=>q===p||S.pts[p]>=x))finish(S,p)},
  atc(S,o,p,s,m){const st=S.st[p];if(s!==S.tg[S.pos[p]])return;st.hits++;const adv=(o.mult&&s!==25)?m:1;const cap=S.pos[p]<20?20:S.tg.length;const np=Math.min(S.pos[p]+adv,cap);S.pos[p]=np;
    if(np>=S.tg.length){st.fin=st.darts;finish(S,p)}},
  killer(S,o,p,s,m){const st=S.st[p];if(m!==2||!s||s===25)return;
    if(s===S.nums[p]){if(!S.killer[p]){S.killer[p]=true;S.msg=['ok',S.names[p]+' est killer']}else if(o.self)lose(S,p,p,o)}
    else if(S.killer[p]){let q=-1;S.nums.forEach((x,i)=>{if(q<0&&x===s&&!S.out[i])q=i});if(q>=0){st.kills++;lose(S,q,p,o)}}}
};
function play(g){const n=g.pids.length,o=g.opts||{};
  const S={n,cur:0,turn:[],last:fill(n,null),done:false,winner:null,msg:null,out:fill(n,false),names:g.pids.map(id=>nameOf(id,g)),
    st:g.pids.map(()=>({darts:0,pts:0,t180:0,t140:0,t100:0,hiCo:0,coAtt:0,coHit:0,bestLeg:0,legDarts:0,marks:0,hits:0,kills:0,fin:0,t20:0}))};
  const k=g.type==='x501'||g.type==='x301'?'x':g.type;
  if(k==='x'){S.start=g.type==='x501'?501:301;S.scores=fill(n,S.start);S.legs=fill(n,0);S.legStart=0;S.leg=1;S.ts=S.start}
  if(k==='cricket'){S.marks=g.pids.map(()=>({15:0,16:0,17:0,18:0,19:0,20:0,25:0}));S.pts=fill(n,0)}
  if(k==='atc'){S.tg=range(20).map(i=>i+1);if(o.bull)S.tg.push(25);S.pos=fill(n,0)}
  if(k==='killer'){S.nums=o.nums||pickNums(n);S.lives=fill(n,o.lives||3);S.killer=fill(n,false)}
  if(!STEP[k])return S;
  for(const e of g.ev){if(S.done)break;S.msg=null;const s=Number(e[0])||0,m=Number(e[1])||1,p=S.cur;S.st[p].darts++;if(s===20&&m===3)S.st[p].t20++;S.turn.push([s,m]);
    STEP[k](S,o,p,s,m);if(!S.done&&S.turn.length>=3&&S.cur===p)endTurn(S)}
  if(!g.ev.length&&n>1)S.msg=['ok','Ordre tiré au sort : '+S.names.map((x,i)=>(i+1)+'. '+x).join(', ')];
  return S}

/* ---------- statistiques ---------- */
function computeStats(){const A={};
  const ensure=id=>A[id]||(A[id]={played:0,won:0,t20:0,byType:{},x:{darts:0,pts:0,t180:0,t140:0,t100:0,hiCo:0,coAtt:0,coHit:0,bestAvg:0,best501:0,best301:0},c:{darts:0,marks:0,best:0},a:{best:0,darts:0,hits:0},k:{kills:0},h2h:{}});
  for(const g of games()){let S;try{S=play(Object.assign({},g,{ev:parseEv(g.ev)}))}catch(e){continue}const multi=g.pids.length>1;
    g.pids.forEach((id,i)=>{if(String(id).indexOf('guest:')===0)return;const P=ensure(id),st=S.st[i],w=g.winner===id;
      if(multi){P.played++;if(w)P.won++}P.t20+=st.t20;
      const bt=P.byType[g.type]||(P.byType[g.type]={p:0,w:0});bt.p++;if(multi&&w)bt.w++;
      if(g.type==='x501'||g.type==='x301'){const X=P.x;X.darts+=st.darts;X.pts+=st.pts;X.t180+=st.t180;X.t140+=st.t140;X.t100+=st.t100;X.hiCo=Math.max(X.hiCo,st.hiCo);X.coAtt+=st.coAtt;X.coHit+=st.coHit;
        if(st.darts>=9){const a=st.pts/st.darts*3;if(a>X.bestAvg)X.bestAvg=a}const bk=g.type==='x501'?'best501':'best301';if(st.bestLeg&&(!X[bk]||st.bestLeg<X[bk]))X[bk]=st.bestLeg}
      if(g.type==='cricket'){P.c.darts+=st.darts;P.c.marks+=st.marks;if(st.darts>=9){const r=st.marks/st.darts*3;if(r>P.c.best)P.c.best=r}}
      if(g.type==='atc'){P.a.darts+=st.darts;P.a.hits+=st.hits;if(st.fin&&(!P.a.best||st.fin<P.a.best))P.a.best=st.fin}
      if(g.type==='killer')P.k.kills+=st.kills;
      g.pids.forEach((oid,j)=>{if(j===i||String(oid).indexOf('guest:')===0)return;const H=P.h2h[oid]||(P.h2h[oid]={p:0,w:0,l:0,name:''});H.p++;if(w)H.w++;else if(g.winner===oid)H.l++;H.name=nameOf(oid,g)})})}
  return A}

/* ---------- vues ---------- */
function topBar(t,right=''){return `<div class="top"><button class="btn ghost" data-a="home">Accueil</button><h1>${t}</h1>${right}</div>`}
function boardSvg(){const O=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];const P=(r,a)=>{const t=a*Math.PI/180;return (r*Math.cos(t)).toFixed(2)+' '+(r*Math.sin(t)).toFixed(2)};
  const sg=(r1,r2,a1,a2,f)=>`<path fill="${f}" d="M${P(r1,a1)}L${P(r2,a1)}A${r2} ${r2} 0 0 1 ${P(r2,a2)}L${P(r1,a2)}A${r1} ${r1} 0 0 0 ${P(r1,a1)}Z"/>`;
  let s='';O.forEach((n,i)=>{const c=-90+i*18,a1=c-9,a2=c+9,ev=i%2===0,dk=ev?'#17191b':'#e8d9b8',cl=ev?'#d42f37':'#13965a';
    s+=sg(16,97,a1,a2,dk)+sg(97,107,a1,a2,cl)+sg(107,160,a1,a2,dk)+sg(160,170,a1,a2,cl);
    s+=`<text x="${(198*Math.cos(c*Math.PI/180)).toFixed(1)}" y="${(198*Math.sin(c*Math.PI/180)+9).toFixed(1)}" fill="#f2eee4" font-family="Barlow Condensed, Helvetica, sans-serif" font-weight="700" font-size="26" text-anchor="middle">${n}</text>`});
  return `<svg class="board" viewBox="-235 -235 470 470" role="img" aria-label="Cible de fléchettes"><defs><radialGradient id="lt" cx="32%" cy="28%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs><circle r="230" fill="#0b0c0d"/><circle r="226" fill="none" stroke="#2c3236" stroke-width="5"/><g stroke="#9aa0a4" stroke-width=".8">${s}</g><circle r="16" fill="#13965a" stroke="#9aa0a4" stroke-width=".8"/><circle r="6.4" fill="#d42f37"/><circle r="230" fill="url(#lt)"/></svg>`}
function renderHome(){const G=games();
  return `<div class="wrap"><div class="home">${boardSvg()}<div class="menu"><h1>WebéDarts</h1><p class="status">Données enregistrées sur cet appareil</p>
  ${cur?`<button class="mbtn pri" data-a="resume">Reprendre la partie<small>${esc(TYPES[cur.type]?TYPES[cur.type].n:'')} · ${cur.pids.length} joueur(s)</small></button>`:''}
  <button class="mbtn ${cur?'':'pri'}" data-a="new">Nouvelle partie<small>501, 301, Cricket, Horloge, Killer</small></button>
  <button class="mbtn" data-a="players">Joueurs<small>${PL.length} profil(s)</small></button>
  <button class="mbtn" data-a="stats">Statistiques<small>Par joueur</small></button>
  <button class="mbtn" data-a="hist">Historique<small>${G.length} partie(s)</small></button></div></div></div>`}
function renderPlayers(){const cnt={};for(const g of games())for(const id of g.pids)cnt[id]=(cnt[id]||0)+1;
  return `<div class="wrap">${topBar('Joueurs','<button class="btn pri" data-a="addp">Ajouter un joueur</button>')}${PL.length?`<div class="flow grid">${PL.map(p=>`<button class="card pc" data-a="editp" data-v="${esc(p.id)}">${av(p.id,null,'l')}<div><b>${esc(p.name)}</b><span>${cnt[p.id]||0} partie(s)</span></div></button>`).join('')}</div>`:'<p class="empty">Aucun joueur pour l’instant. Ajoutez le profil de chacun, avec sa photo.</p>'}</div>`}
function renderEdit(){const e=edit;
  return `<div class="wrap">${topBar(e.id?'Modifier le joueur':'Nouveau joueur')}<div class="form card">
  <div class="photo">${e.photo?`<span class="av xl"><img alt="" src="${esc(e.photo)}"></span>`:`<span class="av xl" style="background:#3a4348">${esc(initials(e.name||'?'))}</span>`}
  <div class="row"><label class="btn" for="ph">${e.photo?'Reprendre la photo':'Prendre une photo'}</label>${e.photo?'<button class="btn ghost" data-a="rmphoto">Retirer</button>':''}</div>
  <input id="ph" class="vh" type="file" accept="image/*"></div>
  <div class="field"><label for="pname">Nom</label><input id="pname" type="text" maxlength="24" value="${esc(e.name)}" autocomplete="off" autocorrect="off"></div>
  <div class="row"><button class="btn pri" data-a="savep">Enregistrer</button><button class="btn ghost" data-a="players">Annuler</button>${e.id?'<button class="btn dng" data-a="delp">Supprimer</button>':''}</div></div></div>`}
function renderSetup(){const s=setup,o=s.opts,gx={names:s.guests};
  const seg=(k,vals)=>`<div class="seg">${vals.map(v=>`<button class="${o[k]===v[0]?'on':''}" data-a="opt" data-v="${k}:${v[0]}">${v[1]}</button>`).join('')}</div>`;
  let opts='';
  if(s.type[0]==='x')opts=`<div class="row"><span class="lbl">Sortie</span>${seg('dout',[[true,'Double'],[false,'Simple']])}<span class="lbl">Manches à gagner</span>${seg('legs',[[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6']])}</div>`;
  if(s.type==='atc')opts=`<div class="row"><span class="lbl">Finir par le bull</span>${seg('bull',[[true,'Oui'],[false,'Non']])}<span class="lbl">Double et triple font avancer de 2 et 3 cases</span>${seg('mult',[[false,'Non'],[true,'Oui']])}</div>`;
  if(s.type==='killer')opts=`<div class="row"><span class="lbl">Vies</span>${seg('lives',[[3,'3'],[5,'5']])}<span class="lbl">Un killer qui touche son propre double perd une vie</span>${seg('self',[[true,'Oui'],[false,'Non']])}</div>`;
  const pick=(id,name,g)=>{const k=s.pids.indexOf(id);return `<button class="pick ${k>=0?'on':''}" data-a="pick" data-v="${esc(id)}">${av(id,g)}<b>${esc(name)}</b>${k>=0?'<span class="ord">✓</span>':''}</button>`};
  const T=TYPES[s.type],gk=Object.keys(s.guests);
  return `<div class="wrap">${topBar('Nouvelle partie')}
  <div class="sec"><h2>Jeu</h2><div class="flow types">${Object.keys(TYPES).map(k=>{const t=TYPES[k];return `<button class="opt ${s.type===k?'on':''}" data-a="type" data-v="${k}"><b>${t.n}</b><span>${t.d}</span></button>`}).join('')}</div></div>
  <div class="sec"><h2>Options</h2>${opts||'<p class="lbl">Aucune option pour ce jeu.</p>'}<p class="rules">${RULES[s.type[0]==='x'?'x':s.type]}</p></div>
  <div class="sec"><h2>Joueurs</h2><p class="rules" style="margin:0 0 12px">L'ordre de passage est tiré au sort au lancement de la partie.</p>${PL.length||gk.length?`<div class="flow picks">${PL.map(p=>pick(p.id,p.name,null)).join('')}${gk.map(id=>pick(id,s.guests[id]+' (invité)',gx)).join('')}</div>`:'<p class="empty">Aucun profil enregistré. Créez les joueurs dans « Joueurs » ou ajoutez un invité.</p>'}
  <div class="guest"><input id="gname" type="text" maxlength="24" placeholder="Nom d'un invité" value="${esc(s.gname||'')}" autocomplete="off" autocorrect="off"><button class="btn" data-a="guest">Ajouter</button></div></div>
  <div class="bar"><span class="lbl">${s.pids.length} joueur(s) sélectionné(s)${T.min>1?' · minimum 2':''}</span><button class="btn pri" data-a="start">Lancer la partie</button></div></div>`}
function mark(n){if(!n)return '';const p='<path d="M7 25 25 7"/>',x=n>=2?'<path d="M7 7 25 25"/>':'',c=n>=3?'<circle cx="16" cy="16" r="13.5"/>':'';const col=n>=3?'#7ee0ad':'#e8d9b8';return `<svg class="${n>=3?'full':''}" viewBox="0 0 32 32" width="30" height="30" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round">${p}${x}${c}</svg>`}
function summary(g,S,i){const st=S.st[i];
  if(g.type[0]==='x')return `Moy. ${st.darts?(st.pts/st.darts*3).toFixed(1):'–'} · ${st.darts} fléchettes${g.opts.legs>1?` · ${S.legs[i]} manche(s)`:''}`;
  if(g.type==='cricket')return `${S.pts[i]} pts · ${st.darts?(st.marks/st.darts*3).toFixed(2):'–'} marques par volée`;
  if(g.type==='atc'){const t=S.tg[S.pos[i]];return st.fin?`Fini en ${st.fin} fléchettes`:`Arrêté au ${t===25?'bull':t}`}
  return `${st.kills} vie(s) retirée(s)`}
function renderGame(){const g=cur,S=play(g),n=g.pids.length,left=3-S.turn.length,x=g.type[0]==='x';
  let board='';
  if(g.type==='cricket'){
    board=`<table class="ct"><thead><tr><th></th>${g.pids.map((id,i)=>`<th class="${i===S.cur&&!S.done?'cur':''}">${av(id,g)}<div class="tn">${esc(S.names[i])}</div></th>`).join('')}</tr></thead><tbody>${CR.map(c=>`<tr><td class="n ${S.marks.every(m=>m[c]>=3)?'closed':''}">${c===25?'B':c}</td>${S.marks.map(m=>`<td>${mark(m[c])}</td>`).join('')}</tr>`).join('')}<tr class="pts"><td class="n">Pts</td>${S.pts.map(p=>`<td>${p}</td>`).join('')}</tr></tbody></table>
    <div class="turn"><span class="lbl">Volée en cours</span>${S.turn.map(d=>`<span class="chip">${dl(d)}</span>`).join('')}</div>`;
  }else board=g.pids.map((id,i)=>{const st=S.st[i],isC=i===S.cur&&!S.done,td=isC?S.turn:(S.last[i]?S.last[i].d:[]);
    let sub='',big='',info=td.map(d=>`<span class="chip">${dl(d)}</span>`).join('');
    if(x){sub=`Moy. ${st.darts?(st.pts/st.darts*3).toFixed(1):'–'}`+(g.opts.legs>1?` · Manches ${S.legs[i]}/${g.opts.legs}`:'');big=S.scores[i];
      if(td.length)info+=(!isC&&S.last[i]&&S.last[i].bust)?'<span class="chip bust">Bust</span>':`<span class="chip tot">= ${td.reduce((a,d)=>a+d[0]*d[1],0)}</span>`;
      if(isC){const co=checkout(S.scores[i],left,g.opts.dout);if(co)info+=`<span class="lbl">Finir</span>${co.map(d=>`<span class="chip co">${dl(d)}</span>`).join('')}`}}
    else if(g.type==='atc'){const t=S.tg[S.pos[i]];big=t===undefined?'Fini':(t===25?'Bull':t);sub=`${st.darts} fl. · ${st.darts?Math.round(st.hits/st.darts*100):0} % de réussite`;
      info=`<span class="prog"><i style="width:${(S.pos[i]/S.tg.length*100).toFixed(1)}%"></i></span>`+info}
    else{big=S.nums[i];sub=S.out[i]?'Éliminé':`<span class="lives">${repeat('●',Math.max(0,S.lives[i]))}${repeat('○',Math.max(0,(g.opts.lives||3)-S.lives[i]))}</span>${S.killer[i]?' · <span class="kl">Killer</span>':''}`}
    return `<div class="pl ${isC?'cur':''} ${S.out[i]?'out':''}">${av(id,g,'l')}<div class="mid"><div class="nm">${esc(S.names[i])}</div><div class="sub">${sub}</div></div><div class="big">${esc(big)}</div><div class="info">${info}</div></div>`}).join('');
  const hl={};
  if(g.type==='cricket')CR.forEach(c=>hl[c]=1);
  if(g.type==='atc'&&!S.done){const t=S.tg[S.pos[S.cur]];if(t)hl[t]=1}
  if(g.type==='killer'&&!S.done){if(!S.killer[S.cur])hl[S.nums[S.cur]]=1;else S.nums.forEach((v,i)=>{if(i!==S.cur&&!S.out[i])hl[v]=1})}
  const title=TYPES[g.type].n+(x?` · Manche ${S.leg}${g.opts.legs>1&&n>1?', '+esc(S.names[S.legStart])+' engage':''} · sortie ${g.opts.dout?'double':'simple'}`:'');
  const done=S.done?`<div class="ov"><div class="dlg">${av(g.pids[S.winner],g,'xl')}<h2>${n>1?esc(S.names[S.winner])+' gagne':'Partie terminée'}</h2><div class="sumr">${g.pids.map((id,i)=>`<div><span>${esc(S.names[i])}</span><span>${summary(g,S,i)}</span></div>`).join('')}</div><div class="row c"><button class="btn" data-a="undo">Annuler la dernière fléchette</button><button class="btn pri" data-a="save">Enregistrer la partie</button></div></div></div>`:'';
  const coNow=x&&!S.done?checkout(S.scores[S.cur],left,g.opts.dout):null;
  const coBar=coNow?`<div class="cobar"><span>Pour finir</span>${coNow.map(d=>`<b>${dl(d)}</b>`).join('')}</div>`:'';
  const nums=range(4).map(r=>`<div class="nr">${range(5).map(c=>{const v=r*5+c+1;return `<button class="k ${hl[v]?'hl':''}" data-a="k" data-v="${v}">${v}</button>`}).join('')}</div>`).join('');
  return `<div class="game"><div class="gl ${n>4?'many':''}"><div class="ghead"><h2>${title}</h2><button class="btn sm" data-a="gohome">Accueil</button><button class="btn sm dng" data-a="abandon">Abandonner</button></div>
  ${S.msg?`<div class="msg ${S.msg[0]}">${esc(S.msg[1])}</div>`:''}${board}</div>
  <div class="kp"><div class="who">${S.done?'Partie terminée':`À <b>${esc(S.names[S.cur])}</b> · fléchette ${S.turn.length+1} sur 3`}</div>${coBar}
  <div class="mods"><button class="k s ${mod===1?'on':''}" data-a="mod" data-v="1">Simple</button><button class="k d ${mod===2?'on':''}" data-a="mod" data-v="2">Double</button><button class="k t ${mod===3?'on':''}" data-a="mod" data-v="3">Triple</button></div>
  <div class="nums">${nums}</div>
  <div class="kb"><button class="k ${hl[25]?'hl':''} ${mod===3?'dim':''}" data-a="k" data-v="25">${mod===2?'Bull 50':'Bull 25'}</button><button class="k miss" data-a="miss">Raté</button><button class="k" data-a="undo">Annuler</button></div></div></div>${done}`}
function renderAfter(){const g=lastGame;if(!g)return renderHome();const S=play(Object.assign({},g,{ev:parseEv(g.ev)}));const wi=g.pids.indexOf(g.winner);
  return `<div class="wrap"><div class="dlg" style="margin:8vh auto">${av(g.winner,g,'xl')}<h2>${g.pids.length>1?esc(nameOf(g.winner,g))+' gagne':'Partie terminée'}</h2><p>${esc(TYPES[g.type].n)} enregistrée dans l'historique.</p>
  <div class="sumr">${g.pids.map((id,i)=>`<div><span>${i===wi&&g.pids.length>1?'<b>'+esc(nameOf(id,g))+'</b>':esc(nameOf(id,g))}</span><span>${summary(g,S,i)}</span></div>`).join('')}</div>
  <div class="row c"><button class="btn pri" data-a="rematch">Revanche</button><button class="btn" data-a="new">Nouvelle partie</button><button class="btn ghost" data-a="home">Accueil</button></div></div></div>`}
function renderStats(){const A=computeStats();if(!statPid||!pById(statPid))statPid=PL[0]?PL[0].id:null;
  const k=(v,l)=>`<div class="kpi"><b class="num">${v}</b><span>${l}</span></div>`,pc=(a,b)=>b?Math.round(a/b*100)+' %':'–';
  let body='';const P=statPid&&A[statPid];
  if(!PL.length)body='<p class="empty">Ajoutez des joueurs pour voir leurs statistiques.</p>';
  else if(!P)body=`<div class="phead">${av(statPid,null,'xl')}<h2>${esc(nameOf(statPid))}</h2></div><p class="empty">Aucune partie enregistrée pour ce joueur.</p>`;
  else{body+=`<div class="phead">${av(statPid,null,'xl')}<h2>${esc(nameOf(statPid))}</h2></div>`;
    body+=`<div class="sec"><h2>Général</h2><div class="flow kpis">${k(P.played,'Parties à plusieurs')}${k(P.won,'Victoires')}${k(P.played-P.won,'Défaites')}${k(pc(P.won,P.played),'Taux de victoire')}${k(P.t20,'Triples 20 touchés, tous jeux confondus')}</div></div>`;
    if(P.byType.x501||P.byType.x301){const X=P.x;body+=`<div class="sec"><h2>501 et 301</h2><div class="flow kpis">${k(X.darts?(X.pts/X.darts*3).toFixed(1):'–','Moyenne par volée de 3')}${k(X.bestAvg?X.bestAvg.toFixed(1):'–','Meilleure moyenne sur une partie')}${k(X.t180,'180')}${k(X.t140,'Volées de 140 à 179')}${k(X.t100,'Volées de 100 à 139')}${k(X.hiCo||'–','Plus haute finition')}${k(pc(X.coHit,X.coAtt),`Doubles de sortie réussis (${X.coHit} sur ${X.coAtt})`)}${k(X.best501||'–','Manche de 501 la plus courte, en fléchettes')}${X.best301?k(X.best301,'Manche de 301 la plus courte, en fléchettes'):''}</div></div>`}
    if(P.byType.cricket){const C=P.c;body+=`<div class="sec"><h2>Cricket</h2><div class="flow kpis">${k(C.darts?(C.marks/C.darts*3).toFixed(2):'–','Marques par volée')}${k(C.best?C.best.toFixed(2):'–','Meilleure partie, marques par volée')}</div></div>`}
    if(P.byType.atc){const T=P.a;body+=`<div class="sec"><h2>Tour de l'horloge</h2><div class="flow kpis">${k(T.best||'–','Record, en fléchettes')}${k(pc(T.hits,T.darts),'Fléchettes sur la bonne cible')}</div></div>`}
    if(P.byType.killer)body+=`<div class="sec"><h2>Killer</h2><div class="flow kpis">${k(P.k.kills,'Vies retirées aux adversaires')}</div></div>`;
    body+=`<div class="sec"><h2>Par jeu</h2><table class="t stack"><thead><tr><th>Jeu</th><th class="r">Parties</th><th class="r">Victoires</th></tr></thead><tbody>${Object.keys(TYPES).filter(t=>P.byType[t]).map(t=>`<tr><td>${TYPES[t].n}</td><td class="r">${P.byType[t].p}</td><td class="r">${P.byType[t].w}</td></tr>`).join('')}</tbody></table></div>`;
    const H=Object.values(P.h2h).sort((a,b)=>b.p-a.p);
    if(H.length)body+=`<div class="sec"><h2>Face-à-face</h2><table class="t stack"><thead><tr><th>Adversaire</th><th class="r">Parties ensemble</th><th class="r">Gagnées</th><th class="r">Perdues contre lui</th></tr></thead><tbody>${H.map(h=>`<tr><td>${esc(h.name)}</td><td class="r">${h.p}</td><td class="r">${h.w}</td><td class="r">${h.l}</td></tr>`).join('')}</tbody></table></div>`}
  return `<div class="wrap">${topBar('Statistiques')}<div class="chips">${PL.map(p=>`<button class="chipbtn ${p.id===statPid?'on':''}" data-a="sp" data-v="${esc(p.id)}">${av(p.id)}<span>${esc(p.name)}</span></button>`).join('')}</div>${body}</div>`}
function renderHist(){const G=games();
  return `<div class="wrap">${topBar('Historique')}${G.length?`<table class="t stack"><thead><tr><th>Date</th><th>Jeu</th><th>Joueurs (vainqueur en gras)</th><th class="r"></th></tr></thead><tbody>${G.map(g=>`<tr><td>${fmtDate(g.end)}</td><td>${esc(TYPES[g.type]?TYPES[g.type].n:'')}</td><td>${g.pids.map(id=>id===g.winner&&g.pids.length>1?`<b>${esc(nameOf(id,g))}</b>`:esc(nameOf(id,g))).join(', ')}</td><td class="r"><button class="btn ghost sm" data-a="hdel" data-v="${esc(g.id)}">Supprimer</button></td></tr>`).join('')}</tbody></table>`:'<p class="empty">Aucune partie enregistrée.</p>'}</div>`}
const ASK={delp:"Supprimer ce joueur ? Ses parties restent dans l'historique.",hdel:'Supprimer cette partie ? Les statistiques seront recalculées sans elle.',abandon:'Abandonner la partie en cours ? Elle ne sera pas enregistrée.',replace:'Une partie est en cours. L’abandonner pour en lancer une nouvelle ?'};
function render(){PL=players();if(view==='game'&&!cur)view='home';
  const V={home:renderHome,players:renderPlayers,edit:renderEdit,setup:renderSetup,game:renderGame,after:renderAfter,stats:renderStats,hist:renderHist}[view]||renderHome;
  let h;try{h=V()}catch(e){if(window.console)console.error(e);view='home';h=renderHome()}
  app.innerHTML=h+(ask?`<div class="ov"><div class="dlg"><p style="color:#f2eee4;font-size:19px">${ASK[ask.k]}</p><div class="row c"><button class="btn ghost" data-a="no">Non</button><button class="btn dng" data-a="yes">Oui</button></div></div></div>`:'')}

/* ---------- actions ---------- */
function newSetup(){const sv=LS.get('fl.setup',null);setup={type:(sv&&sv.type)||'x501',opts:Object.assign({dout:true,legs:1,bull:true,mult:false,lives:3,self:true},(sv&&sv.opts)||{}),pids:[],guests:{},gname:''};view='setup'}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}
function start(){const s=setup,T=TYPES[s.type];if(s.pids.length<T.min){toast('Choisissez au moins '+T.min+' joueur'+(T.min>1?'s':''));return}if(s.pids.length>8){toast('8 joueurs maximum');return}
  const o=s.opts;let opts={};if(s.type[0]==='x')opts={dout:o.dout,legs:o.legs};if(s.type==='atc')opts={bull:o.bull,mult:o.mult};if(s.type==='killer')opts={lives:o.lives,self:o.self,nums:pickNums(s.pids.length)};
  const names={};s.pids.forEach(id=>{names[id]=s.guests[id]||nameOf(id)});
  const order=shuffle(s.pids.slice());
  cur={id:uid(),type:s.type,opts,pids:order,names,ev:[],start:Date.now()};LS.set('fl.setup',{type:s.type,opts:s.opts});saveCur();mod=1;view='game'}
function dart(s,m){if(!cur)return;if(play(cur).done)return;if(s===25&&m===3){toast('Pas de triple au bull');return}cur.ev.push([s,m]);mod=1;saveCur()}
function saveGame(){const g=cur,S=play(g);if(!S.done)return;const names={};g.pids.forEach(id=>names[id]=nameOf(id,g));
  const doc={type:g.type,opts:g.opts,pids:g.pids,names,winner:g.pids[S.winner],start:g.start,end:Date.now(),ev:g.ev.map(e=>e[0]+'.'+e[1]).join(',')};
  write('games',g.id,doc);lastGame=Object.assign({},doc,{id:g.id});cur=null;saveCur();view='after';toast('Partie enregistrée')}
function rematch(){const g=lastGame;if(!g)return;const pids=g.pids.slice(1).concat(g.pids[0]);const opts=Object.assign({},g.opts);if(g.type==='killer')opts.nums=pickNums(pids.length);
  cur={id:uid(),type:g.type,opts,pids,names:g.names||{},ev:[],start:Date.now()};saveCur();mod=1;view='game'}
function act(a,v){
  switch(a){
    case 'home':view='home';break;
    case 'resume':view='game';break;
    case 'new':if(cur){ask={k:'replace'};break}newSetup();break;
    case 'players':edit=null;view='players';break;
    case 'stats':view='stats';break;
    case 'hist':view='hist';break;
    case 'addp':edit={id:null,name:'',photo:''};view='edit';break;
    case 'editp':{const p=pById(v);if(!p)return;edit={id:p.id,name:p.name,photo:p.photo||'',created:p.created};view='edit';break}
    case 'rmphoto':edit.photo='';break;
    case 'savep':{const n=(edit.name||'').trim().slice(0,24);if(!n){toast('Indiquez un nom');return}write('players',edit.id||uid(),{name:n,photo:edit.photo||'',created:edit.created||Date.now()});edit=null;view='players';break}
    case 'delp':ask={k:'delp',id:edit.id};break;
    case 'no':ask=null;break;
    case 'yes':{const q=ask;ask=null;
      if(q.k==='delp'){write('players',q.id,null);edit=null;view='players'}
      if(q.k==='hdel')write('games',q.id,null);
      if(q.k==='abandon'){cur=null;saveCur();view='home'}
      if(q.k==='replace'){cur=null;saveCur();newSetup()}break}
    case 'type':setup.type=v;break;
    case 'opt':{const i=v.indexOf(':'),key=v.slice(0,i),val=v.slice(i+1);setup.opts[key]=val==='true'?true:val==='false'?false:Number(val);break}
    case 'pick':{const i=setup.pids.indexOf(v);if(i>=0)setup.pids.splice(i,1);else setup.pids.push(v);break}
    case 'guest':{const n=(setup.gname||'').trim().slice(0,24);if(!n){toast("Indiquez le nom de l'invité");return}const id='guest:'+uid();setup.guests[id]=n;setup.pids.push(id);setup.gname='';break}
    case 'start':start();break;
    case 'mod':{const m=Number(v);mod=mod===m&&m!==1?1:m;break}
    case 'k':dart(Number(v),mod);break;
    case 'miss':dart(0,1);break;
    case 'undo':if(cur&&cur.ev.length){cur.ev.pop();mod=1;saveCur()}break;
    case 'gohome':view='home';break;
    case 'abandon':ask={k:'abandon'};break;
    case 'save':saveGame();break;
    case 'rematch':rematch();break;
    case 'sp':statPid=v;break;
    case 'hdel':ask={k:'hdel',id:v};break;
    default:return}
  render();if(a!=='k'&&a!=='miss'&&a!=='undo'&&a!=='mod'&&a!=='sp')window.scrollTo(0,0)}
function readPhoto(file,done,fail){const r=new FileReader();r.onerror=fail;r.onload=()=>{const im=new Image();im.onerror=fail;im.onload=()=>{try{const c=document.createElement('canvas'),S=220;c.width=c.height=S;const k=Math.min(im.width,im.height);c.getContext('2d').drawImage(im,(im.width-k)/2,(im.height-k)/2,k,k,0,0,S,S);done(c.toDataURL('image/jpeg',.8))}catch(e){fail(e)}};im.src=r.result};r.readAsDataURL(file)}
document.addEventListener('click',e=>{const b=e.target.closest?e.target.closest('[data-a]'):null;if(b)act(b.getAttribute('data-a'),b.getAttribute('data-v'))});
document.addEventListener('input',e=>{if(e.target.id==='pname'&&edit)edit.name=e.target.value;if(e.target.id==='gname'&&setup)setup.gname=e.target.value});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.keyCode===13)&&e.target.id==='gname'){if(setup)setup.gname=e.target.value;act('guest')}});
document.addEventListener('change',e=>{if(e.target.id==='ph'&&edit&&e.target.files&&e.target.files[0]){readPhoto(e.target.files[0],ph=>{edit.photo=ph;render()},()=>toast('Photo illisible'))}});

render();
})();
