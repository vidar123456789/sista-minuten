// Paketen: butik, öppning, hjul som snurrar, spelaren som kliver fram och korten. Laddas sist.
// Allt köps för poäng från matcher. Hjulen visar slumpade kort med paketets riktiga odds.
const Pack=(()=>{
const {RAR,PACKS,GROUP,POS}=Team,SKIN=[['#1f63d8','#0d2f78','#bfe0ff','KLUBB'],['#f0b41c','#8a5a08','#fff3c4','GULD'],['#3a1470','#12042c','#ff7ad9','STJÄRN']];
const Z=50,S={st:'off',k:0,t:0,hold:false,charge:0,got:[],reels:[],back:null,prev:'min',man:null,num:0};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},rgb=(c,k=1)=>L(c).multiplyScalar(k);

// ---------- Scenen: byggs första gången man öppnar butiken ----------
let V=null;
function foil(y0,y1,m){ // tunn påse som buktar på mitten och är hoppressad upptill och nertill
  const nx=26,ny=Math.max(3,Math.round((y1-y0)*22)),p=[],uv=[],ix=[],H=.71;
  for(const s of[1,-1]){const b=p.length/3;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=i/nx-.5,y=mix(y0,y1,j/ny),e=clamp((.62-Math.abs(y))/.24,0,1),t=.1*(1-Math.pow(Math.abs(x*2),3))*Math.sin(e*Math.PI/2),q=e<=0?.007*Math.sin(x*110):.004*Math.sin(x*31+y*17)*Math.sin(y*23-x*9);p.push(x,y,s*t+q+s*.002);uv.push(s>0?x+.5:.5-x,(y+H)/(2*H))}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=b+j*(nx+1)+i,c=a+nx+1;s>0?ix.push(a,a+1,c,a+1,c+1,c):ix.push(a,c,a+1,a+1,c,c+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return mesh(g,m)}
const art=([a,b,c,n])=>tex(512,728,(g,w,h)=>{let q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,w,h);
  g.save();g.translate(w/2,h*.43);for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillStyle=i%2?c+'30':c+'12';g.beginPath();g.moveTo(0,0);g.lineTo(-62,-700);g.lineTo(62,-700);g.fill()}g.restore();
  g.fillStyle=c;g.beginPath();g.arc(w/2,h*.4,138,0,7);g.fill();g.fillStyle=b;g.beginPath();g.arc(w/2,h*.4,126,0,7);g.fill();
  g.save();g.translate(w/2,h*.4);g.fillStyle=c;const pent=(x,y,r,o)=>{g.beginPath();for(let i=0;i<5;i++){const t=o+i*1.2566;g.lineTo(x+Math.sin(t)*r,y-Math.cos(t)*r)}g.fill()};g.beginPath();g.arc(0,0,112,0,7);g.clip();pent(0,0,44,0);g.strokeStyle=c;g.lineWidth=8;for(let i=0;i<5;i++){const t=i*1.2566,x=Math.sin(t),y=-Math.cos(t);g.beginPath();g.moveTo(x*42,y*42);g.lineTo(x*82,y*82);g.stroke();pent(x*112,y*112,40,t+Math.PI)}g.restore();
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.font=`800 132px ${FONT}`;g.fillText(n,w/2,h*.71,w-50);g.font=`800 50px ${FONT}`;g.fillText('SISTA MINUTEN',w/2,h*.142,w-80);g.fillText('3 SPELARE',w/2,h*.835,w-80);
  g.fillStyle='#ffffff38';g.fillRect(0,h*.066,w,4);g.fillRect(0,h*.93,w,4)});
function build(){if(V)return;const add=(o={})=>new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide,...o});
  V={root:new THREE.Group(),arts:SKIN.map(art)};scene.add(V.root);
  V.foil=lit({map:V.arts[0],metalness:.55,roughness:.3,envMapIntensity:1.5,side:THREE.DoubleSide});V.pack=new THREE.Group();V.body=foil(-.71,.56,V.foil);V.top=foil(.56,.71,V.foil);V.pack.add(V.body,V.top);V.root.add(V.pack);
  const rayTex=tex(512,512,(g,w)=>{g.translate(w/2,w/2);for(let i=0;i<22;i++){const a=i/22*Math.PI*2+rnd(-.1,.1),d=rnd(.03,.1),q=g.createRadialGradient(0,0,10,0,0,w/2);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a-d)*w,Math.sin(a-d)*w);g.lineTo(Math.cos(a+d)*w,Math.sin(a+d)*w);g.fill()}});
  const floor=m=>{m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float wY;').replace('#include <begin_vertex>','#include <begin_vertex>\nwY=(modelMatrix*vec4(position,1.)).y;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float wY;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=smoothstep(.1,2.1,wY);')};return m}; // tonar ut mot gräset
  V.rays=[1,-1].map(s=>{const m=mesh(new THREE.PlaneGeometry(9,9),floor(add({map:rayTex})),0,1.5,Z-1.2,false);m.userData.s=s;V.root.add(m);return m});
  V.halo=mesh(new THREE.PlaneGeometry(1,1),floor(add({map:glow})),0,1.5,Z-.3,false);V.seam=mesh(new THREE.PlaneGeometry(1,1),add({map:glow}),0,0,.13,false);V.root.add(V.halo);V.pack.add(V.seam);
  const fade=tex(4,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,w,h)});
  V.beams=[-5,-2.4,2.4,5].map((x,i)=>{const c=new THREE.CylinderGeometry(.12,1.5,16,20,1,true);c.translate(0,-8,0);const m=mesh(c,add({map:fade,opacity:.13}),x*1.5,15,Z-7,false);m.userData.i=i;V.root.add(m);return m});
  const N=V.N=300,g=new THREE.BufferGeometry();V.pos=new Float32Array(N*3).fill(-50);V.col=new Float32Array(N*3);V.sp=[...Array(N)].map(()=>({l:0}));V.at=0;g.setAttribute('position',new THREE.BufferAttribute(V.pos,3));g.setAttribute('color',new THREE.BufferAttribute(V.col,3));
  V.pts=new THREE.Points(g,new THREE.PointsMaterial({map:glow,size:.16,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));V.pts.frustumCulled=false;V.root.add(V.pts)}
function spark(x,y,z,vx,vy,vz,c,l=1){const p=V.sp[V.at=(V.at+1)%V.N];Object.assign(p,{x,y,z,vx,vy,vz,c,l,m:l})}
function sparks(dt){V.sp.forEach((p,i)=>{if(p.l>0){p.l-=dt;p.vy-=5*dt;const d=1-dt*1.1;p.vx*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy*=-.4}const k=Math.max(0,p.l/p.m);V.pos.set([p.x,p.y,p.z],i*3);V.col.set([p.c.r*k,p.c.g*k,p.c.b*k],i*3)}else V.pos[i*3+1]=-50});V.pts.geometry.attributes.position.needsUpdate=V.pts.geometry.attributes.color.needsUpdate=true}

// ---------- Porträtt till korten: samma 3D-figur som i matchen ----------
let booth=null;
function model(c,show){const gk=c.g===0,kg=Team.keeper(),h=human({...(c.wear?c.wear:gk?{shirt:kg,shorts:'#22123a',sock:kg,ink:Team.inkOn(kg)}:Team.suit()),n:String(c.no||[1,4,8,10][c.g]),name:c.n,glove:gk,hd:!!show,...lookOf(c.id)});if(!show){scene.remove(h.r);bodies.splice(bodies.indexOf(h.r),1)}return h}
function portrait(c){const W=320;if(!booth){const s=new THREE.Scene(),a=new THREE.DirectionalLight('#fff4e4',.95),b=new THREE.DirectionalLight('#9fb4ff',.8);a.position.set(1.500,2.500,3);b.position.set(-3,2,-1.500);s.add(a,b,new THREE.HemisphereLight('#ffffff','#8a86a0',.3));booth={s,cam:new THREE.PerspectiveCamera(11.2,1,.1,20),rt:new THREE.WebGLRenderTarget(W,W,{format:THREE.RGBAFormat,encoding:THREE.sRGBEncoding})};booth.cam.position.set(.20,1.650,2.280);booth.cam.lookAt(0,1.622,0)}
  booth.s.environment=scene.environment;const h=model(c,false);h.ph=0;h.idle=0;h.off=0;pose(h,0,0);REAL.settle(h,true);h.r.rotation.y=-.06;h.r.scale.setScalar(1);h.r.position.x=.03;booth.s.add(h.r);const a=R.getClearAlpha(),ex=R.toneMappingExposure;R.setClearAlpha(0);R.toneMappingExposure=.7;R.setRenderTarget(booth.rt);R.clear();R.render(booth.s,booth.cam);const px=new Uint8Array(W*W*4);R.readRenderTargetPixels(booth.rt,0,0,W,W,px);R.setRenderTarget(null);R.setClearAlpha(a);R.toneMappingExposure=ex;booth.s.remove(h.r);Team.strip(h.r);
  const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=cv.height=W;const d=g.createImageData(W,W);for(let y=0;y<W;y++)d.data.set(px.subarray((W-1-y)*W*4,(W-y)*W*4),y*W*4);g.putImageData(d,0,0);const o=document.createElement('canvas');o.width=o.height=200;const q=o.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(cv,0,0,200,200);return o.toDataURL()}

// ---------- Butiken ----------
const parts={shop:['pkShop','pkTop'],hold:['pkTip'],burst:[],reel:['reels'],walk:['pkWalk'],sum:['pkSum']};
function go(st){S.st=st;S.t=0;for(const i of['pkShop','pkTop','pkTip','reels','pkWalk','pkSum'])$(i).hidden=!parts[st].includes(i)}
const tabs=PACKS.map((p,i)=>{const b=el('button','',p.n.replace('paket',''));b.type='button';b.onclick=()=>{S.k=i;S.pop=1;sound('touch');shop()};$('pkTabs').append(b);return b});
const pct=p=>(p>=.0995?Math.round(p*100):(p*100).toFixed(1).replace('.',','))+' %';
function shop(){const k=S.k,p=PACKS[k],D=Team.data,why=Team.canBuy(k);V.foil.map=V.arts[k];V.foil.needsUpdate=true;V.pack.visible=true;V.top.position.set(0,0,0);V.top.rotation.set(0,0,0);V.pack.scale.setScalar(1);if(S.st!=='shop')go('shop');
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===k));$('pkPts').textContent=D.pts;$('pkTxt').textContent='Tre spelare.'+['',' Minst en är guld.',' Minst en är elit.'][k];
  $('pkOdds').textContent='';Team.chances(k).forEach((q,i)=>{const d=el('div');d.style.setProperty('--r',RAR[i].c);d.append(el('dt','',RAR[i].n),el('dd','',q?pct(q):'0 %'));$('pkOdds').append(d)});
  const b=$('pkBuy');b.disabled=!!why;b.textContent=why==='full'?'Bänken är full, sälj någon först':D.pk[k]?`Öppna gratis (${D.pk[k]})`:why?`${p.price} p, du behöver ${p.price-D.pts} till`:`Öppna för ${p.price} p`}
function open(back,k){S.prev=MODE;S.back=back;build();MODE='pack';document.body.classList.add('packing');$('panel').hidden=true;$('pk').hidden=false;V.root.visible=true;bodies.forEach(r=>r.visible=false);B.m.visible=ring.visible=aimer.visible=false;trail.forEach(t=>t.visible=false);cp.forEach(c=>c.y=-9);S.k=k??Math.max(0,Team.data.pk.findIndex(n=>n>0));S.snap=true;S.charge=0;S.hot=0;G.near=G.cheer=0;shop()}
function close(){dropMan();MODE=S.prev;document.body.classList.remove('packing');$('pk').hidden=true;V.root.visible=false;B.m.visible=true;R.toneMappingExposure=LOOK.exposure;sun.intensity=LOOK.key;sun.color.set(LOOK.tint);FX.focus=0;S.st='off';cp.forEach(c=>c.y=-9);const b=S.back;S.back=null;if(MODE==='min')mainMenu();else Team.apply();b?.()}
function dropMan(){if(S.man){Team.strip(S.man.r);S.man=null}}
function buy(){const got=Team.buy(S.k);if(!got)return shop();document.activeElement?.blur?.();S.got=got;S.best=got[got.length-1];S.pics=got.map(portrait);S.charge=0;S.hold=false;S.hot=0;$('pkTip').textContent=touch?'Håll in på paketet för att öppna':'Håll in musen eller mellanslag för att öppna';go('hold');sound('coin')}

// ---------- Hjulen ----------
function tile(r,g,n){const t=el('div','tile'),d=el('div');t.style.setProperty('--r',RAR[r].c);d.append(el('b','',n),el('span','',GROUP[g]));t.append(d);return t}
function reels(){go('reel');const box=$('reels'),odds=PACKS[S.k].odds;box.textContent='';box.style.opacity=1;S.done=0;
  S.reels=S.got.map((c,i)=>{const w=el('div','reel'),s=el('div','strip'),last=i===S.got.length-1,slow=last&&c.r>1,n=slow?46:[16,24,34][i];w.style.setProperty('--r',RAR[c.r].c);
    for(let j=0;j<n+3;j++){if(j===n)s.append(tile(c.r,c.g,Team.rateOf(c.lv)));else{let x=Math.random(),r=0;while(r<4&&(x-=odds[r])>=0)r++;const f=Team.make(r);s.append(tile(r,f.g,Team.rateOf(f.lv)))}}
    w.append(s);box.append(w);return{w,s,n,c,T:still?.01:slow?5.600:[1.500,2.300,3.200][i],on:-1,stop:false}});S.h=box.firstChild.firstChild.firstChild.offsetHeight;if(!S.h)S.h=100}
function spin(){for(const r of S.reels){if(r.stop)continue;const k=clamp(S.t/r.T,0,1),e=1-Math.pow(1-k,r.T>4?4.2:3.2),p=r.n*e;r.s.style.transform=`translateY(${(-(p-.65)*S.h).toFixed(1)}px)`;const i=Math.round(p);if(i!==r.on){r.on=i;const now=performance.now();if(now-(S.tk||0)>38){S.tk=now;sound('tick')}}
    if(k>=1){r.stop=true;r.w.classList.add('hit');S.done++;S.wait=S.t;sound(r.c.r>1?'win'+r.c.r:'stop');if(r.c.r>1)S.hot=1}}
  if(S.done===S.reels.length&&S.t-S.wait>(still?.3:1.100))S.best.r>1&&!still?walk():sum()}

// ---------- Spelaren kliver fram ----------
function walk(){go('walk');const c=S.best;dropMan();S.man=model(c,true);S.man.r.visible=false;S.man.ph=0;S.step=0;$('wHint').className='';$('wName').className='';$('wName').textContent=c.n;const s=el('small','',`${Team.rateOf(c.lv)} ${RAR[c.r].n}`);$('wName').style.setProperty('--r',RAR[c.r].c);$('wName').append(s);V.pack.visible=false;sound('heart')}
const say2=(t,c)=>{const h=$('wHint');h.textContent=t;h.style.color=c||'#fff';h.classList.remove('on');void h.offsetWidth;h.classList.add('on');sound('stop')};
const ON=3.300; // då tänds ljuset
function walking(dt){const c=S.best,t=S.t,h=S.man,col=RAR[c.r].c;
  if(S.step===0&&t>.35){S.step=1;say2(POS[c.pos][0])}if(S.step===1&&t>1.350){S.step=2;say2(Team.rateOf(c.lv),col)}if(S.step===2&&t>2.250){S.step=3;$('wHint').className='';h.r.visible=true}
  if(S.step===3&&t>=ON){S.step=4;flash(.7);sound('win'+c.r);if(c.r>2)sound('goal');G.cheer=.5+c.r*.12;$('wName').classList.add('on');party({x:0,z:Z});burst(c.r*60,1.200)}
  const z=Math.min(Z+.5,Z-3.900+Math.max(0,t-2.250)*2.300),v=z<Z+.5?2.300:0;h.r.position.set(0,0,z);h.r.rotation.set(0,0,0);pose(h,v,dt);if(S.step>3){const q=t-ON+(z<Z+.5?1.500:2.500);Match.joy(h,h.r,v,[0,0,2,0,2][c.r],Math.max(q,z<Z+.5?0:2.600+(t-ON-.7)))}
  if(S.step>3&&t<ON+3)for(const s of[-1,1])for(let i=0;i<2;i++)spark(s*1.500,.05,Z-.4,s*rnd(-.2,.5),rnd(4,6.500),rnd(-.4,.4),rgb(i?'#ffd9a0':col,1.500),rnd(.6,1.100));
  if(t>ON+4.500)sum()}
function party(p){for(const c of cp)Object.assign(c,{x:p.x+rnd(-4,4),y:rnd(3,8),z:p.z+rnd(-5,2),vx:rnd(-1,1),vy:rnd(-1,2),vz:rnd(-1,1),r:rnd(0,6)})}
function burst(n,y,z=Z){const c=RAR[S.best.r].c;for(let i=0;i<n;i++){const a=rnd(0,6.283),b=rnd(-.4,1),v=rnd(1.500,6);spark(0,y,z,Math.cos(a)*v*Math.sqrt(1-Math.min(.9,b*b)),b*v+1,Math.sin(a)*v*.5+1,rgb(i%3?c:'#ffffff',1.400),rnd(.7,1.600))}}
let fl=0;const flash=v=>{fl=still?0:v};

// ---------- Korten ----------
function sum(){dropMan();go('sum');V.pack.visible=false;S.hot=1;const box=$('cards');box.textContent='';$('wName').className='';
  S.got.forEach((c,i)=>{const o=el('div','pc'),d=el('div','card'+(c.r>1?' shine':'')),im=el('img'),p=el('p'),note=el('small'),two=el('div','two'),b=el('button','','Byt in');d.style.setProperty('--r',RAR[c.r].c);d.style.animationDelay=still?'0s':i*.16+'s';im.src=S.pics[i];im.alt='';const info=el('div');info.append(el('strong','',c.n),el('em','',POS[c.pos][0]));Team.facts(c).forEach(f=>p.append(el('span','',f)));d.append(el('b','',Team.rateOf(c.lv)),im,info,p);
    const w=Team.target(c),D=Team.data,at=Team.rateAt(c,w),up=at>Team.rating(w);note.textContent=up?Team.loss(c.pos,w)?`${at} som ${Team.posName(w).toLowerCase()}, bättre än ${D.names[w]}, ${Team.rating(w)}`:`Bättre än ${D.names[w]}, ${Team.rating(w)}`:'Hamnar på bänken';b.type='button';if(up)b.className='in';b.setAttribute('aria-label',`Byt in ${c.n} mot ${D.names[w]}`);
    const paid=Team.sellPrice(c),sell=Team.sellBtn(c,()=>{two.hidden=true;note.textContent=`Såld för ${paid} poäng`;d.style.opacity=.35;foot()});b.onclick=()=>{if(b.disabled)return;const j=Team.target(c),old=Team.data.names[j];if(Team.swap(j,c.id)){sound('win1');b.disabled=true;b.className='';b.textContent='Inbytt';sell.hidden=true;note.textContent=`Ersätter ${old}`;Team.apply()}};
    two.append(b,sell);o.append(d,note,two);box.append(o)});foot()}
function foot(){const D=Team.data,k=S.k,why=Team.canBuy(k),b=$('again');b.disabled=!!why;b.textContent=why==='full'?'Bänken är full':D.pk[k]?`Öppna nästa (${D.pk[k]} gratis)`:why?`${PACKS[k].n} kostar ${PACKS[k].price} p`:`Öppna en till, ${PACKS[k].price} p`}

// ---------- En bildruta ----------
function frame(dt){
  S.t+=dt;ambience(dt);G.cheer=Math.max(0,G.cheer-dt*.16);const asp=innerWidth/innerHeight,tall=asp<.8,wide=innerHeight<=480,st=S.st,col=S.best&&st!=='shop'?RAR[S.best.r].c:SKIN[S.k][2],P=V.pack;
  if(st==='hold'){const was=S.charge;S.charge=clamp(S.charge+(S.hold?dt/1.500:-dt*1.500),0,1);if(S.hold&&Math.floor(S.charge*9)>Math.floor(was*9)){sound('tick');navigator.vibrate?.(12)}if(S.charge>=1){go('burst');flash(.9);sound('burst');navigator.vibrate?.(60);burst(170,1.900);S.charge=0;S.hot=1}}
  else if(st==='burst'){if(S.t>(still?.1:.95))reels()}else if(st==='reel')spin();else if(st==='walk')walking(dt);
  // paketet
  S.pop=mix(S.pop||0,0,ease(9,dt));const c=S.charge,j=still?0:c*c*.035,open=st==='burst'?S.t:st==='shop'||st==='hold'?0:9;P.position.set(rnd(-j,j),1.500+(still?0:Math.sin(time*1.700)*.035)+rnd(-j,j)-open*open*3,Z);P.rotation.set(-.04+rnd(-j,j),(st==='shop'&&!still?Math.sin(time*.7)*.42:0)*(1-c)+S.pop*2.500,rnd(-j,j)*1.500);P.scale.setScalar(1+c*.1-S.pop*.15);P.visible=open<.9;
  V.top.position.set(open*1.500,open*4.500,open*.8);V.top.rotation.set(open*2,0,-open*5);
  const hue=c>.62||st!=='hold'?col:'#ffffff';V.seam.position.y=.56;V.seam.scale.set(1.500+c*1.500,.12+c*.9,1);V.seam.material.color.copy(rgb(hue,c*2.200));V.seam.visible=c>.02;
  // ljus
  S.hot=mix(S.hot||0,st==='walk'?(S.step>3?.36:.62):st==='sum'?.35:st==='reel'?.4:st==='burst'?1:.16+c*.6,ease(4,dt));
  V.rays.forEach(m=>{m.position.z=st==='walk'?Z-4.500:Z-1.200;m.rotation.z=still?0:time*.12*m.userData.s;m.scale.setScalar(st==='walk'?1.300:1);m.material.color.copy(rgb(hue,S.hot*(st==='walk'?.8:.6)))});
  V.halo.position.z=st==='walk'?Z-4.400:Z-.3;V.halo.scale.setScalar(3.500+S.hot*3);V.halo.material.color.copy(rgb(hue,S.hot*.8));V.beams.forEach(m=>{const i=m.userData.i;m.rotation.z=still?0:Math.sin(time*(.7+i*.13)+i*2)*.34;m.rotation.x=.12;m.material.color.copy(rgb(i%2?hue:'#ffffff',.6+S.hot))});sparks(dt);
  const dark=st==='walk'&&S.step<4,ex=dark?.12:st==='walk'?.62:.5;R.toneMappingExposure=dark&&S.t<.05?ex:mix(R.toneMappingExposure,ex,ease(dark?6:14,dt));sun.intensity=mix(sun.intensity,dark?.15:3,ease(12,dt));
  sun.target.position.set(0,.8,Z);sun.position.set(3.500,10,Z+13);
  // kamera
  const d=st==='walk'?(tall?5.300:4.600)-clamp(S.t-ON,0,3)*.12:tall?4.300:3.300-c*.35,y=st==='walk'?1.150:1.500,sx=st==='shop'&&wide?.95:0,sy=st==='shop'&&tall?-.62:0;e3.set(sx+(st==='walk'&&!still?Math.sin(S.t*.5)*.35:0),y,Z+.5+d);l3.set(sx,(st==='walk'?1.020:1.500)+sy,Z);
  if(S.snap){eye3.copy(e3);look.copy(l3);S.snap=false}else{eye3.lerp(e3,ease(5,dt));look.lerp(l3,ease(6,dt))}cam.fov=fov=tall?48:40;cam.position.copy(eye3);if(fl>.3)cam.position.x+=rnd(-.03,.03);cam.updateProjectionMatrix();cam.lookAt(look);
  fl=Math.max(0,fl-dt*1.800);$('pkFlash').style.opacity=fl;FX.soft=1;FX.focus=d+.5;FX.draw(dt)}

// ---------- Styrning ----------
function tap(){if(S.st==='reel'){for(const r of S.reels)if(!r.stop&&S.t<r.T*.8)r.T=Math.max(S.t+.05,Math.min(r.T,S.t/.8))}else if(S.st==='walk'){if(S.t<2.250)S.t=2.250;else if(S.t>ON+1)sum()}}
$('pk').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;if(S.st==='hold'){S.hold=true;audioOn()}else tap()});for(const t of['pointerup','pointercancel','blur'])addEventListener(t,()=>S.hold=false);
const audioOn=()=>{if(!store.mute)try{audio();ac.resume()}catch{}};
document.addEventListener('keydown',e=>{if(MODE!=='pack')return;if(e.key==='Escape'&&(S.st==='shop'||S.st==='sum'))return S.st==='shop'?close():shop();if((e.key===' '||e.key==='Enter')&&!e.target.closest?.('button')){e.preventDefault();if(S.st==='hold')S.hold=true;else if(!e.repeat)tap()}});document.addEventListener('keyup',()=>S.hold=false);
$('pkBack').onclick=close;$('pkBuy').onclick=buy;$('again').onclick=()=>{V.top.position.set(0,0,0);V.pack.visible=true;buy()};$('pkDone').onclick=shop;$('go4').onclick=()=>open(null);
return{open,close,frame,S,portrait,buy,tap,sum}
})();
