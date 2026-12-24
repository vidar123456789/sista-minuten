// Tröjskärmen: garderoben med lagets matchställ, och ritbordet där man designar och köper nya. Laddas sist.
const Wardrobe=(()=>{
const {PAT,COLORS}=Shirt,Z=50,num=n=>n.toLocaleString('sv-SE'),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e};
const PART=[['shirt','Tröja'],['c2','Mönster'],['ink','Siffror'],['shorts','Byxor'],['sock','Strumpor']];
let man=null,make=false,tab=0,part=0,pick=0,yaw=0,want=0,grab=null,won=0,t=0,prev='min',back=null,sure=0,late=0,snap=false;
let D=null; // designen på ritbordet. Den sparas i telefonen även om man inte har råd än.
const START={pat:2,col:0,shirt:'#e0263c',c2:'#ffffff',ink:'#22123a',shorts:'#22123a',sock:'#e0263c',brand:'KAFFE NORR'};
const shown=()=>make?D:Team.kits()[pick]||Team.kits()[0];
function wear(){const n={...shown(),n:'10',name:Team.names(9)};if(man)man.dress(n);else{man=human({...n,hd:true,...Team.look(9)});man.r.position.set(0,0,Z)}}
const pic=(o,s=132)=>{const c=el('canvas');c.width=c.height=s;return Shirt.icon(c,o)};

// ---------- Garderoben ----------
function closet(){const box=$('ksList'),K=Team.kits(),T=Team.data;box.textContent='';
  K.forEach((o,i)=>{const b=el('button','kt'+(i===T.kit?' here':''));b.append(pic(o),el('span','',i<Team.FREE?Team.freeName(i):PAT[o.pat].n));b.setAttribute('aria-pressed',i===pick);b.setAttribute('aria-label',`${i<Team.FREE?Team.freeName(i):PAT[o.pat].n+', egen design'}${i===T.kit?', används nu':''}`);b.onclick=()=>{if(i===pick)return;pick=i;sound('touch');wear();render()};box.append(b)})}

// ---------- Ritbordet ----------
const tabs=['Mönster','Färger','Text'].map((n,i)=>{const b=el('button','',n);b.onclick=()=>{if(tab===i)return;tab=i;sound('touch');want=0;render()};$('ksTabs').append(b);return b});
const pats=PAT.map((p,i)=>{const b=el('button','kt'),c=el('canvas');c.width=c.height=132;b.append(c,el('span','',p.n),el('small','',p.price+' p'));b.onclick=()=>{set({pat:i});want=0};$('ksPat').append(b);return{b,c}});
const parts=PART.map(([k,n],i)=>{const b=el('button'),d=el('i'),s=el('span','',n);b.append(d,s);b.onclick=()=>{part=i;sound('touch');want=k==='ink'?Math.PI:0;render()};$('ksParts').append(b);return{b,d,s}});
const inks=COLORS.map(([c,n])=>{const b=el('button');b.style.background='#'+c;b.setAttribute('aria-label',n);b.onclick=()=>set({[PART[part][0]]:'#'+c});$('ksInks').append(b);return b});
const cols=['Rund krage','V-ringad'].map((n,i)=>{const b=el('button','',n);b.onclick=()=>{set({col:i});want=0};$('ksCol').append(b);return b});
function set(q){Object.assign(D,q);sound('touch');keep();wear();render()}
function keep(){store.kitDraft=Shirt.code(D);save()}
$('ksBrand').oninput=()=>{D.brand=Shirt.clean($('ksBrand').value)||'KAFFE NORR';keep();clearTimeout(late);late=setTimeout(()=>{if(man){wear();render()}},160)};
$('ksBrand').onfocus=()=>want=0;$('ksBrand').onblur=()=>{if(D)$('ksBrand').value=D.brand};$('ksBrand').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};

function render(){const T=Team.data,g=$('ksGo'),x=$('ksDrop');$('ksPts').textContent=num(T.pts);$('ksList').hidden=make;$('ksMake').hidden=!make;$('ksBack').textContent=make?'Garderob':'Tillbaka';
  $('ksName').textContent=make?'Designa tröja':'Matchtröjor';
  $('ksNew').hidden=make;g.classList.toggle('alt',!make);if(!make){closet();const own=pick>=Team.FREE;x.hidden=!own;x.textContent=sure?'Säker?':'Släng';x.classList.toggle('sure',!!sure);g.disabled=pick===T.kit;g.textContent=pick===T.kit?'Används nu':'Använd';return}
  x.hidden=true;tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));$('ksPat').hidden=tab!==0;$('ksCols').hidden=tab!==1;$('ksText').hidden=tab!==2;
  if(tab===0)pats.forEach(({b,c},i)=>{Shirt.icon(c,{...D,pat:i});b.setAttribute('aria-pressed',i===D.pat)});
  if(tab===1){parts.forEach(({b,d,s},i)=>{d.style.background=D[PART[i][0]];b.setAttribute('aria-pressed',i===part);if(i===1)s.textContent=D.pat?'Mönster':'Kanter'});const c=D[PART[part][0]];inks.forEach((b,i)=>b.setAttribute('aria-pressed','#'+COLORS[i][0]===c))}
  if(tab===2){cols.forEach((b,i)=>b.setAttribute('aria-pressed',i===D.col));if(document.activeElement!==$('ksBrand'))$('ksBrand').value=D.brand}
  const p=PAT[D.pat].price,why=Team.canKit(D);g.disabled=!!why;g.textContent=why==='own'?'Den har du redan':why==='full'?'Garderoben är full, släng en först':why?`${num(p)} p, du behöver ${num(p-T.pts)} till`:`Köp för ${num(p)} p`}
function go(m){clearTimeout(sure);sure=0;make=m;want=0;document.activeElement?.blur?.();if(m){D=D||Shirt.read(store.kitDraft)||{...START};tab=0}else pick=Team.data.kit;wear();render();(m?$('ksPat').querySelector('[aria-pressed=true]'):$('ksList').querySelector('.here'))?.scrollIntoView({inline:'center',block:'nearest'})}
$('ksGo').onclick=()=>{$('ksGo').blur();if(!make){if(Team.useKit(pick)){sound('coin');render()}return}
  if(!Team.buyKit(D))return render();won=3.200;t=0;sound('win2');sound('coin');party({x:0,z:Z});go(false)};
$('ksNew').onclick=()=>{sound('touch');go(true)};
$('ksDrop').onclick=()=>{if(!sure){sure=setTimeout(()=>{sure=0;if(MODE==='kit')render()},2500);return render()}clearTimeout(sure);sure=0;Team.dropKit(pick);pick=Team.data.kit;wear();render()};
function party(p){for(const c of cp)Object.assign(c,{x:p.x+rnd(-3,3),y:rnd(3,7),z:p.z+rnd(-4,1),vx:rnd(-1,1),vy:rnd(-1,2),vz:rnd(-1,1),r:rnd(0,6)})}

// ---------- Öppna och stänga ----------
function open(b){prev=MODE;back=b||null;MODE='kit';document.body.classList.add('packing');$('panel').hidden=true;$('ks').hidden=false;bodies.forEach(r=>r.visible=false);B.m.visible=ring.visible=aimer.visible=false;trail.forEach(q=>q.visible=false);cp.forEach(c=>c.y=-9);G.near=G.cheer=0;won=t=yaw=0;snap=true;go(false)}
function close(){if(make)return go(false);clearTimeout(sure);clearTimeout(late);sure=0;document.activeElement?.blur?.();if(man){Team.strip(man.r);man=null}MODE=prev;document.body.classList.remove('packing');$('ks').hidden=true;B.m.visible=true;cp.forEach(c=>c.y=-9);G.cheer=0;FX.focus=0;R.toneMappingExposure=LOOK.exposure;const b=back;back=null;if(MODE==='min')mainMenu();else Team.apply();b?.()}

// ---------- En bildruta: spelaren i provrummet, som är den egna arenan ----------
function frame(dt){if(!man)return;t+=dt;won-=dt;man.r.visible=true;G.cheer=Math.max(won>0?.4:0,G.cheer-dt*.16);
  if(!grab){yaw=mix(yaw,want+(still||make&&tab?0:Math.sin(t*.55)*.5),ease(4,dt))}man.r.position.set(0,0,Z);man.r.rotation.set(0,yaw,0);man.cheer=won>0;pose(man,0,dt);
  const asp=innerWidth/innerHeight,wide=innerHeight<=480||asp>1.150,tall=!wide,legs=make&&tab===1&&part>2,k=ease(5,dt);
  // figuren hamnar i den fria delen: ovanför rutan på höjden, till vänster om den på bredden
  const near=tall&&make,d=near?3.600:legs?4.500:tall?4.300:3.900;e3.set(wide?.62*Math.min(asp,2.200)/1.600:0,legs?1:1.250,Z+d);l3.set(e3.x,near?(legs?-.05:.680):legs?.72:tall?.52:1.030,Z);R.toneMappingExposure=LOOK.exposure*.66;
  if(snap){eye3.copy(e3);look.copy(l3);snap=false}else{eye3.lerp(e3,k);look.lerp(l3,k)}cam.fov=fov=tall?44:36;cam.position.copy(eye3);cam.updateProjectionMatrix();cam.lookAt(look);
  sun.target.position.set(0,.8,Z);sun.position.set(5,12,Z+13);ambience(dt);FX.soft=1;FX.focus=d;FX.draw(dt)}
const pad=$('ksPad');pad.onpointerdown=e=>{grab={x:e.clientX,y:yaw,id:e.pointerId};pad.setPointerCapture?.(e.pointerId)};pad.onpointermove=e=>{if(grab&&grab.id===e.pointerId)yaw=want=grab.y+(e.clientX-grab.x)*.012};pad.onpointerup=pad.onpointercancel=()=>{if(!grab)return;grab=null;const r=Math.PI*2;yaw=((yaw+Math.PI)%r+r)%r-Math.PI;want=yaw};
for(const i of['ksList','ksPat'])$(i).addEventListener('wheel',e=>{if(!e.deltaX){$(i).scrollLeft+=e.deltaY;e.preventDefault()}},{passive:false});
$('go7').onclick=()=>{$('go7').blur();open()};$('ksBack').onclick=close;$('ks').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
return{open,close,frame,get man(){return man}}
})();
