// Matchläge: 11 mot 11. Lag 0 är spelarens (gult, anfaller mot z = 0), lag 1 är datorns (lila, anfaller mot z = LEN).
// Bygger på scenen, figurerna, bollen och styrningen i index.html.
const Match=(()=>{
// ---------- Inställningar att skruva på ----------
const HALF=120;                 // sekunder per halvlek, visas som 45 minuter
const SLIDE=.5;                 // bollens rullmotstånd
const USER={ball:7.1,free:7.6}; // spelarens fart med och utan boll
// finter: andel av farten man redan har. Aldrig över 1, så en fint byter riktning och lurar motståndaren men ger ingen fart
const TRICK={step:.94,cut:.96,spin:.85,min:4.2,safe:.3,rest:.65}; // safe: så länge efter finten missar en tackling
const LV=[                      // motståndet: fart, beslutstid, tacklingsvila, siktfel, målvakt, finter
  {run:6.250,think:.62,rest:2.100,err:1.500,react:.25,pow:.88,trick:.6},
  {run:7,think:.5,rest:1.250,err:1.400,react:.23,pow:.92,trick:1.300},
  {run:7.150,think:.32,rest:1,err:1.050,react:.17,pow:1.020,trick:2.200}];
const MATE={run:6.700,think:.4,rest:2.200,err:1,react:.16,pow:1.120,trick:1.200};
// Motståndarnas 4-3-3: sida (-1..1) och djup från eget mål (0..1). Det egna lagets formation väljs under Mitt lag.
const FORM=[[0,.02],[-.64,.2],[-.22,.16],[.22,.16],[.64,.2],[-.36,.4],[0,.34],[.36,.4],[-.62,.63],[0,.66],[.62,.63]];


// försvaret. cost, gain, calm: hur mycket fart man tappar på tvära svängar med boll, hur fort det byggs på och hur fort det går över
const DEF={feint:.7,cost:.42,gain:5,calm:.9,lead:.8,cover:3.2,reach:1.200,poke:1.100,long:.18,air:.6};
// de lättaste motståndarna (nytt lag i lägsta divisionen) försvarar slappare. Full skärpa från nivå 0.4
const SOFT={feint:.35,cost:.25,lead:.3,cover:4.600,reach:1.040,poke:.45},sharp=(p,k)=>p.team?mix(SOFT[k],DEF[k],clamp(M.level/.4,0,1)):DEF[k];
const hyp=Math.hypot,all=[],teams=[[],[]];
const M={st:'off',own:null,ctl:null,recv:null,shot:null,kicker:null,kt:0,touch:0,score:[0,0],clock:0,half:0,t:0,yaw:Math.PI,swap:0,volley:0,head:0,wantPass:0,set:null,paused:false,stats:{shots:[0,0],poss:[0,0]},auto:false,pa:null,queue:null,label:0,target:null,off:[],line:[0,0],so:null,setT:0,penCam:false};
const sight={ax:0,ay:1},READ=.05; // målvaktens kortaste reaktionstid när han hunnit läsa skottet
const att=t=>t?1:-1,goalZ=t=>t?LEN:0,lvl=t=>t&&!M.duo?M.lv:MATE;
const SOL={id:0,n:'Solhamn',c:'#8a4bf0',c2:'#ffd21f',pat:5,col:1,ink:'#ffffff'},between=x=>{const a=LV[Math.floor(x)],b=LV[Math.ceil(x)],k=x%1;return Object.fromEntries(Object.keys(a).map(i=>[i,mix(a[i],b[i],k)]))};Object.assign(M,{lv:LV[0],level:0,foe:{...SOL,kit:{pat:5,col:1,shirt:SOL.c,c2:SOL.c2,ink:SOL.ink,shorts:'#ffffff',sock:SOL.c,brand:'SOLHAMN'}},lg:null});
const gap=(a,b)=>hyp(a.x-b.x,a.z-b.z);
// ---------- Match mot en kompis (online.js) ----------
// M.duo är null i vanliga matcher. Hos värden: {host,flip,u,send,touch}, där u är kompisens styrning med samma fält som M har för dig. Hos gästen: {guest}.
// Allt som en spelare kan göra är skrivet för lag 0. as1 vänder därför planen ett halvt varv och byter lagen, kör, och vänder tillbaka.
let windT=[false,false];const duo=()=>!!M.duo?.host,vu=p=>p.team&&duo()?M.duo.u:M,vi=p=>p.team&&duo()?M.duo.u.inp:inp;
const isCtl=p=>{const d=M.duo;if(!d?.host)return p===M.ctl;return p===M.ctl&&!(d.flip&&d.u.off)||p===d.u.ctl&&!(!d.flip&&d.u.off)};
const TURN=['vx','vz','bx','bz','lx','lz','px','pz','ox','oz'],OWNED=['ctl','swap','volley','head','wantPass','queue','pa'];
function flip(){const d=M.duo,u=d.u;d.flip=!d.flip;const s=d.flip?Math.PI:-Math.PI;
  for(const p of all){p.team^=1;p.x=-p.x;p.z=LEN-p.z;for(const k of TURN)p[k]=-p[k];p.dir+=s;p.hx=-p.hx;if(p.gk)p.side=-p.side}teams.reverse();windT.reverse();
  B.x=-B.x;B.z=LEN-B.z;B.vx=-B.vx;B.vz=-B.vz;M.sx=-(M.sx||0);M.sz=-(M.sz||0);M.rx=-(M.rx||0);M.rz=LEN-(M.rz||0);M.touch^=1;if(M.shot)M.shot.team^=1;
  for(const a of[M.score,M.stats.shots,M.stats.poss,...Object.values(M.calls),...(M.so?[M.so.s,M.so.k]:[])])a.reverse();if(M.so)M.so.turn^=1;for(const k of OWNED)[M[k],u[k]]=[u[k],M[k]];[inp.x,u.inp.x]=[-u.inp.x,-inp.x];[inp.z,u.inp.z]=[-u.inp.z,-inp.z]}
function as1(f){if(M.duo.flip){flip();try{return f()}finally{flip()}}
  const k={snap:M.snap,yaw:M.yaw,own:M.own,t:M.t,ax:sight.ax,ay:sight.ay},aiming=M.st==='aim';if(aiming)M.st='play';flip();
  try{return f()}finally{flip();M.yaw=k.yaw;M.snap=k.snap;sight.ax=k.ax;sight.ay=k.ay;if(M.st==='play')M.t=k.t;if(aiming){if(M.st==='play'&&M.own===k.own)M.st='aim';else{aimPtr=null;M.snap=true;say('')}}buttons()}}
const ctlTo=o=>{if(!o.team)setCtl(o);else if(duo()){M.duo.u.ctl=o;M.duo.u.swap=0}};
const rival=v=>v^(M.duo?.flip?1:0)?M.duo.me:M.foe.n,finger=v=>v^(M.duo?.flip?1:0)?M.duo.touch:touch; // vad motståndaren heter, och om spelaren v har pekskärm
const sound=k=>{if(duo()&&/^(kick|touch|post|whistle)$/.test(k))M.duo.send({k:'s',s:k});window.sound(k)};
// ett kommando från kompisens enhet. Läget kan ha hunnit ändras på vägen, så allt kontrolleras igen
function remote(m){if(!live())return;as1(()=>{const p=M.ctl;if(!p)return;
  if(m.c==='sw'){if(!mine()&&(M.own||M.recv?.team!==0))passDown()}else if(m.c==='t')trick();
  else if(m.c==='a'){if(!(mine()&&!p.gk&&M.set!=='kick'&&hyp(p.x,p.z)<=36))aim()}
  else if(m.c==='s'){if(!mine()||p.gk||M.set==='kick')return;sight.ax=m.ax;sight.ay=m.ay;M.from=m.tap?[m.ax,m.ay]:[99,99];M.st='aim';M.t=m.t;shoot2()}
  else if(m.c==='p'){const q={lob:m.lob,drag:false,to:m.i<0?null:m};if(mine())userPass(m.lob,q);else if(!M.own&&M.recv?.team===0){M.wantPass=1.2;M.queue=q}}})}
const foes=p=>teams[1-p.team];
const nearest=(list,x,z,ok=()=>true)=>{let b=null,d=1e9;for(const p of list)if(ok(p)){const q=hyp(p.x-x,p.z-z);if(q<d){d=q;b=p}}return b};
const press=p=>{const n=nearest(foes(p),p.x,p.z,o=>!o.gk&&o.st!=='down');return n?gap(n,p):99};

const circle=(a,b,c,o)=>{const m=mesh(new THREE.RingGeometry(a,b,32),new THREE.MeshBasicMaterial({color:L(c),transparent:true,opacity:o,depthWrite:false}),0,.025,0,false);m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m};
const RED=L('#ff2b45'),WHITE=L('#ffffff');
const ctlRing=circle(.5,.64,'#ffd21f',1),passRing=circle(.55,.66,'#ffffff',.85),warn=circle(.62,.84,'#ff2b45',.9),land=circle(.75,1.05,'#ffd21f',1),landDot=circle(0,.22,'#ffd21f',1);
const line=mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:WHITE,transparent:true,opacity:.45,depthWrite:false}),0,.022,0,false);line.rotation.order='YXZ';line.visible=false;scene.add(line);

// hur mycket bättre än nivå 3 spelaren är på något: 0 på nivå 3 och 7 på nivå 10.
// De första stegen ger mest, så att varje uppgradering märks redan i början.
// Ork: 1 är pigg, 0 är slut. drain: hur fort den sjunker, from: när det börjar märkas, slow: så mycket fart man som mest tappar, skill: hur mycket sämre man blir på allt, rest: vad man får tillbaka i halvtid
const TIRED={drain:.0042,from:.6,slow:.17,skill:1.500,rest:.12},fat=p=>clamp((TIRED.from-(p.en??1))/TIRED.from,0,1);
const curve=v=>v<0?v*1.500:7*(1-Math.exp(-v/5))/(1-Math.exp(-1.400)),ab=(p,k)=>M.auto?0:curve((p.a?.[k]??3)-3)-fat(p)*TIRED.skill;
const passErr=p=>Math.max(.05,.4-ab(p,'pass')*.05),grip=p=>Math.max(.4,1-ab(p,'drib')*.07); // grip: hur lätt det är att ta bollen av spelaren, lägre är svårare
// Motståndarnas stjärnor: en per lag i de två lägsta divisionerna, två högre upp. k är styrkan, k2 det han också är bra på.
const STAR=[{k:'pace',k2:'drib',n:'snabb ytter',at:[8,10]},{k:'shot',k2:'pace',n:'farlig anfallare',at:[9]},{k:'drib',k2:'pace',n:'teknisk ytter',at:[10,8]},{k:'pass',k2:'drib',n:'spelskicklig mittfältare',at:[5,6,7]},{k:'def',k2:'pace',n:'stark mittback',at:[2,3]},{k:'react',k2:'reach',n:'reflexsnabb målvakt',at:[0]}];
function starsOf(id,level=0){const dv=id?(id-1)/7|0:0,top=id?5+dv:[5,6,8][Math.round(level)],a=id?(id*5+dv)%6:2,list=dv>1?[a,(a+2+id%3)%6]:[a],used=[];
  return list.map(j=>{const s=STAR[j],i=s.at.map((_,q)=>s.at[(q+id)%s.at.length]).find(i=>!used.includes(i));used.push(i);return{i,what:s.n,name:foeName(i,id),a:{[s.k]:top,[s.k2]:top-2}}})}
// de andra är lite olika efter plats: backar försvarar, mittfältare passar, yttrar springer. Farten jämnar ut sig i laget.
// hela laget blir bättre för varje division, från Division 4 till Elitligan. Farten ökar lite mindre än resten.
const TOUGH=[0,.6,1.200,1.500,1.700];
function foeSkills(){const st=starsOf(M.foe.id,M.level);for(const p of teams[1]){p.star=st.find(s=>s.i===p.i)||null;p.a=foeA(p.i,p.star)}}
function foeA(i,s){const up=M.foe.id?TOUGH[(M.foe.id-1)/7|0]:0,a=i?{pace:3+[0,1,-1][(i+M.foe.id)%3]-up*.4,shot:3,pass:3,def:3,drib:3,...(i<5?{def:4,shot:2}:i<8?{pass:4}:i===9?{shot:4,def:2}:{drib:4,def:2})}:{react:3,reach:3};for(const k in a)a[k]=Math.max(a[k]+up,s?.a[k]||0);return a}
const RIVALS=['Moreau','Costa','Lund','Novak','Brandt','Silva','Okoro','Wolf','Rossi','Kane','Haas'];
const skins=['#f2c39b','#c98a5e','#8a5636','#ffdcbc'],hairs=['#1b1326','#7a4a22','#d9a441','#5a2d14','#1b1326'],nm=i=>M.sq?.[i]?.n??Team.names(i),noOf=(t,i)=>teams[t][i]?.no??i+1,sign=i=>Team.kitId()+nm(i)+'/'+M.sq[i].id+'/'+noOf(0,i);
const foeName=(i,id=M.foe.id)=>id?Team.FOUND[(id*13+i*5)%Team.FOUND.length]:RIVALS[i],fn=i=>{if(M.foe.names)return M.foe.names[i];const k=teams[1][i]?.alt;return k?Team.FOUND[(M.foe.id*13+k*5)%Team.FOUND.length]:foeName(i)},foeSign=()=>M.foe.id+Shirt.code(M.foe.kit)+(M.foe.names||'')+(M.foe.sq?.map(c=>c.id)||''),foeKeeper=()=>League.keeperOf(M.foe.kit);
function suit(t,i){const gk=i===0,g=t?foeKeeper():Team.keeper();return human({shirt:g,shorts:'#22123a',sock:g,skin:skins[(i*3+t)%4],hair:hairs[(i*2+t)%5],ink:t?Shirt.inkFor(g):Team.inkOn(g),...(gk?{}:t?M.foe.kit:Team.suit()),n:String(noOf(t,i)),glove:gk,team:t,seed:t*11+i,name:t?fn(i):nm(i),...(t?M.foe.id?{brand:M.foe.n.toUpperCase(),...lookOf(100+M.foe.id*137+(teams[1][i]?.alt||i)*29)}:M.foe.sq?lookOf(M.foe.sq[i].id):{}:lookOf(M.sq[i].id))})}
const even=gk=>gk?{react:5,reach:5}:{pace:5,shot:5,pass:5,def:5,drib:5}; // lika bra lag
function dress(){foeSkills();for(const p of teams[1])if(p.worn!==foeSign()){Team.strip(p.h.r);p.h=suit(1,p.i);p.worn=foeSign()}
  const lay=Team.layout();for(const p of teams[0]){[p.u,p.v]=lay[p.i];p.a=Team.skillsOf(M.sq[p.i],p.i);const w=sign(p.i);if(p.worn!==w){if(p.worn){Team.strip(p.h.r);p.h=suit(0,p.i)}p.worn=w}}
  // mot en kompis: kompisens egen formation och egna spelare. "Lika bra lag" ger alla samma egenskaper
  const f=M.foe,own=f.sq&&!M.duo?.eq;for(const p of teams[1]){[p.u,p.v]=f.sq?Team.FORMS[f.fo].f[p.i]:FORM[p.i];if(M.duo){p.star=null;if(own)p.a=Team.skillsOf(f.sq[p.i],p.i,f.fo)}}
  if(M.duo&&!own)for(const p of all)p.a=even(p.gk)}
function build(){
  if(all.length)return;
  for(let t=0;t<2;t++)FORM.forEach(([u,v],i)=>{const gk=i===0;
    const h=suit(t,i);
    const p={team:t,i,gk,u,v,h,worn:t?foeSign():sign(i),x:0,z:0,vx:0,vz:0,dir:0,st:'run',t:0,ready:0,burst:0,wait:0,bx:0,bz:0,trick:'',safe:0,jump:0,push:0,hit:null,px:0,pz:0,kick:0,ox:0,oz:0,ot:0,think:0,prog:0,side:1,hx:0,hy:0,hold:0,lx:0,lz:0,en:1,yc:0,out:false,no:i+1,alt:0,heavy:0};all.push(p);teams[t].push(p)})}
const show=v=>all.forEach(p=>p.h.r.visible=v);
function hideMinute(){for(const p of[P,...D,K])p.h.r.visible=false;ring.visible=aimer.visible=false}
const home=(p,k=1)=>({x:p.u*HW*(p.team?-1:1),z:p.team?p.v*k*LEN:LEN-p.v*k*LEN});

// ---------- Matchens gång ----------
// spelaren på plats i, eller den som är närmast i tur om han är utvisad
const man=(t,i,not)=>teams[t].filter(p=>!p.gk&&!p.out&&p!==not).sort((a,b)=>Math.abs(a.i-i)-Math.abs(b.i-i))[0];
function reset(p,x,z){REC.n=0;if(p.out)return;Object.assign(p,{x,z,vx:0,vz:0,dir:p.team?0:Math.PI,st:'run',t:0,ready:rnd(.4,1),burst:0,safe:0,push:0,hit:null,wait:0,kick:0,prog:0,hold:0,think:.4})}
function kickoff(team){endReplay();changes();
  // alla på egen planhalva, motståndarna utanför mittcirkeln. Matchen startar med första passningen.
  all.forEach(p=>{const h=home(p,.7);reset(p,h.x,h.z)});const a=att(team),c=man(team,9),m=man(team,5,c);M.mate=m;
  reset(c,-.68,LEN/2);c.dir=Math.PI/2;reset(m,2.100,LEN/2);m.dir=-Math.PI/2; // två spelare mitt emot varandra med bollen på mittpunkten
  clearRoom(0,LEN/2,team,9.400);
  Object.assign(B,{x:0,y:BR,z:LEN/2,vx:0,vy:0,vz:0});Object.assign(M,{st:'play',shot:null,recv:null,set:null,off:[],penCam:false,volley:0,wantPass:0});cp.forEach(c=>c.y=-9);bulge(0,0,0);bulge(0,0,0,net2);G.net=0;
  give(c);M.set='kick';teams[1-team].forEach(p=>p.ready=1.800);if(team)setCtl(man(0,9));else if(duo())M.duo.u.ctl=man(1,9);M.yaw=Math.PI;M.snap=true;sound('whistle');buttons();note(v=>v!==team?`Avspark för ${rival(v)}`:finger(v)?'Avspark. Passa för att starta':'Avspark. Passa med E för att starta',3)}
function enter(fx){
  M.duo=fx?.duo||null;M.lg=M.duo?null:fx||null;M.level=fx?fx.level:store.lv??0;M.lv=between(M.level);const c0=fx?fx.club:SOL,kit=c0.kit?Shirt.visit(c0.kit,Team.mainly()):League.strip(c0,Team.mainly()),c={...c0,kit,c:kit.shirt};M.foe=c; // bortaställ om färgerna krockar
  M.sq=Subs.eleven(!!M.lg);all.forEach(p=>Object.assign(p,{en:1,yc:0,out:false,no:p.i+1,alt:0,tip:false,heavy:0}));Object.assign(M,{gone:new Set(),subs:[0,0],plan:[],inc:[],inj:null,hurt:null,red:null,hold:0});away(c);MODE='match';build();dress();hideMinute();show(true);$('board').hidden=false;Object.assign(M,{log:{g:{},a:{},on:M.sq.map(c=>c.id)},help:null,score:[0,0],clock:0,half:0,paused:false,so:null,set:null,off:[],calls:{off:[0,0],foul:[0,0],pen:[0,0],yel:[0,0],red:[0,0]},stats:{shots:[0,0],poss:[0,0]}});$('panel').hidden=true;$('radar').hidden=$('pause').hidden=false;score();if(M.duo?.guest){all.forEach(p=>{const h=home(p,.7);reset(p,h.x,h.z)});Object.assign(B,{x:0,y:BR,z:LEN/2,vx:0,vy:0,vz:0});Object.assign(M,{st:'dead',after:null,own:null,recv:null,shot:null,penCam:false,pa:null,ctl:teams[0][9],yaw:Math.PI,snap:true});buttons();say('')}else kickoff(0);const ill=M.sq.filter(c=>c.for);if(ill.length)note(`${ill.map(c=>c.n).join(' och ')} spelar i stället för ${ill.map(c=>c.for).join(' och ')}`,4)}
const away=c=>{$('awayName').textContent=c.n.slice(0,3).toUpperCase();$('awayName').style.borderRightColor=c.c};
function leave(){if(M.duo){Online.gone();M.duo=null}endReplay();$('kort').hidden=true;$('byt').textContent='';$('shoot').textContent='Skjut';away(SOL);$('me').hidden=$('tag').hidden=$('star').hidden=true;M.st='off';M.so=M.set=null;M.penCam=false;M.paused=false;show(false);for(const r of[ctlRing,passRing,warn,land,landDot,line])r.visible=false;$('to').hidden=true;M.pa=M.queue=null;$('radar').hidden=$('pause').hidden=true;$('fade').classList.remove('on')}
const score=()=>{$('score').textContent=M.score.join('–')+(M.so?` (${M.so.s.join('–')})`:'')};
// en text visas för den som styr just nu. En funktion ger var sin text åt båda: t(0) för lag 0 och t(1) för lag 1
function note(t,s=1.800){const d=M.duo,two=typeof t==='function',o=d?.flip?1:0;if(d?.host&&(two||o))d.send({k:'n',t:two?t(1-o):t,s});if(two||!o){say(two?t(o):t);M.label=s}}
const stats=()=>{const a=M.stats,s=a.poss[0]+a.poss[1]||1;return`Skott ${a.shots.join('–')}. Bollinnehav ${Math.round(a.poss[0]/s*100)} %. Offside ${M.calls.off.join('–')}. Regelbrott ${M.calls.foul.join('–')}.${M.calls.yel[0]+M.calls.yel[1]?` Gula kort ${M.calls.yel.join('–')}.`:''}${M.calls.red[0]+M.calls.red[1]?` Röda kort ${M.calls.red.join('–')}.`:''}`};
const prize=n=>(n?` +${n} poäng.`:"")+Team.gift();
const real=()=>!M.auto&&!M.bot&&!M.duo,teamBtn={c:"Mitt lag",cf:()=>Team.open()};
const giveUp=()=>{const s=League.finish(0,3,true);M.st='full';openPanel({head:'Förlust',txt:`Du lämnade matchen, så ${M.foe.n} vinner med 3–0.${s}`,a:'Till tabellen',af:League.open})},quit=()=>M.lg?{b:'Ge upp (0–3)',bf:giveUp}:{b:'Avsluta',bf:mainMenu};
function whistleOff(){
  aimPtr=null;stick(null);sound('whistle');M.st=M.half?'full':'half';buttons();if(M.duo)return Online.report();
  if(!M.half)openPanel({head:'Halvtid',txt:`${M.score.join('–')}. ${stats()}`,a:'Andra halvlek',af:second,...subBtn(),...quit()});
  else if(M.lg&&real()){const[a,b]=M.score,s=League.finish(a,b);if(a>b){G.cheer=1;party(M.ctl)}openPanel({head:a>b?'Seger!':a<b?'Förlust':'Oavgjort',txt:`${a}–${b} mot ${M.foe.n}.${s} ${stats()}`,a:'Till tabellen',af:League.open})}
  else{const[a,b]=M.score,won=prize(real()?Team.award(a>b?'w':a<b?'l':'d'):0);if(a===b)return openPanel({head:'Oavgjort',txt:`${a}–${b}.${won} ${stats()}`,a:'Avgör på straffar',af:shootout,b:'Meny',bf:mainMenu});if(a>b){G.cheer=1;party(M.ctl)}openPanel({head:a>b?'Seger!':a<b?'Förlust':'Oavgjort',txt:`${a}–${b}.${won} ${stats()}`,a:'Ny match',af:enter,b:'Meny',bf:mainMenu,...teamBtn})}}
function second(){M.half=1;M.clock=0;for(const p of all)p.en=Math.min(1,p.en+TIRED.rest);$('panel').hidden=true;kickoff(1)}
function pause(){if(M.duo){if(MODE==='match'&&M.st!=='half'&&M.st!=='full')Online.menu();return}if(!live()||M.paused)return;M.paused=true;aimPtr=null;stick(null);if(M.st==='aim')M.st='play';openPanel({head:'Paus',txt:`${M.score.join('–')}. ${stats()}`,a:'Fortsätt',af:()=>{M.paused=false;$('panel').hidden=true},...subBtn(),...quit()});$('keys').hidden=false;gfxUi()}
const left=()=>SUBS-M.subs[0]-M.plan.length,subBtn=()=>({c:`Byten (${left()} kvar)`,cf:()=>{$('panel').hidden=true;Subs.open({done:()=>{if(M.duo?.guest||M.set&&M.st==='play'){changes();buttons()}$('go3').textContent=subBtn().c;$('panel').hidden=false}})}});
const live=()=>MODE==='match'&&(M.st==='play'||M.st==='aim')&&!M.paused;
function dead(label,fn){M.hold=0;if(M.st==='aim'){aimPtr=null}M.st='dead';M.off=[];M.t=0;M.after=M.duo?.flip?()=>as1(fn):fn;M.shot=null;M.recv=null;note(()=>label);sound('whistle');buttons()}
function clearRoom(x,z,team,r=8){for(const p of all)if(p.team!==team&&!p.gk){const d=hyp(p.x-x,p.z-z)||1;if(d<r){p.x=clamp(x+(p.x-x)/d*r,-HW+1,HW-1);p.z=clamp(z+(p.z-z)/d*r,1,LEN-1)}}}
function outOfPlay(){
  if(M.so)return missed('Utanför!');
  const last=M.touch,to=1-last;
  if(Math.abs(B.x)>HW){const s=Math.sign(B.x),z=clamp(B.z,2,LEN-2);dead('Inkast',()=>{const p=nearest(teams[to],s*HW,z,o=>!o.gk);reset(p,s*(HW-.5),z);p.dir=-s*Math.PI/2;ballTo(p);clearRoom(p.x,p.z,to);give(p);M.set='kast';M.setT=0})}
  else{const end=B.z<0?0:LEN,def=end===0?1:0,s=Math.sign(B.x)||1;
    if(last===def)dead('Hörna',()=>{const a=1-def,o=end?-1:1,T=teams[a],E=teams[def],taker=man(a,s>0?7:5);
      [[8,-5,7],[9,1,9],[10,4,6],[6,-1,14],[s>0?5:7,8,17]].forEach(([i,x,d])=>{reset(T[i],x+rnd(-1,1),end+o*d)});
      [[1,-4,5],[2,-1,4],[3,2.500,5],[4,5,4],[6,0,11]].forEach(([i,x,d])=>{reset(E[i],x+rnd(-.8,.8),end+o*d)});
      reset(taker,s*(HW-.6),end+o*.8);taker.dir=-s*Math.PI/2;ballTo(taker);clearRoom(taker.x,taker.z,a);give(taker);M.set='corner';taker.think=.9;if(!a||duo())note(v=>v===a?'Hörna. Passa för att slå inlägg':'Hörna',3)});
    else dead('Inspark',()=>{all.forEach(p=>{if(!p.gk){const h=home(p,p.team===def?.95:.8);reset(p,h.x,h.z)}});const k=teams[def][0];reset(k,0,end?LEN-5:5);ballTo(k);give(k);M.set='in'})}}
function ballTo(p){Object.assign(B,{x:p.x+Math.sin(p.dir)*.6,z:p.z+Math.cos(p.dir)*.6,y:BR,vx:0,vy:0,vz:0})}
function goal(team){
  let p=M.kicker;if(p&&p.team!==team&&M.hit?.by===p&&M.hit.p?.team===team)p=M.hit.p; // skott som målvakten eller en back bara nuddade är skyttens mål
  const own=p&&p.team!==team;if(M.so){M.so.s[team]++;M.so.k[team]++}else M.score[team]++;score();M.penCam=false;M.st='goal';M.t=0;M.goalTeam=team;M.scorer=own||!p?nearest(teams[team],B.x,B.z,o=>!o.gk):p;M.cut=false;M.shot=null;M.recv=null;aimPtr=null;REC.goal=REC.t;REC.own=own;celebrate(M.scorer);if(team===0&&!own&&!M.so){const add=(o,q)=>{const id=M.sq[q.i].id;o[id]=(o[id]||0)+1};add(M.log.g,M.scorer);if(M.help&&p===M.scorer)add(M.log.a,M.help)}
  const min=Math.floor(M.clock/HALF*45)+M.half*45+1;
  if(team===0){G.cheer=1;G.shake=.5;sound('goal');party(M.scorer)}else sound('groan');note(v=>v===team?M.so?'Mål!':own?`Självmål! Minut ${min}`:`MÅL! ${who(M.scorer)}, minut ${min}`:M.so?`Mål för ${rival(v)}`:own?'Självmål':`Mål för ${rival(v)}, minut ${min}`,3.500);buttons()}
function party(p){const z=p?p.z:50,x=p?p.x:0;for(const c of cp)Object.assign(c,{x:x+rnd(-8,8),y:rnd(3,9),z:z+rnd(-8,5),vx:rnd(-1,1),vy:rnd(-1,2),vz:rnd(-1,1),r:rnd(0,6)})}

// ---------- Domaren: offside, frispark och straff ----------
const FOUL={behind:.2,front:.08,trick:.08};  // risk att en glidtackling blir frispark: bakifrån, framifrån, mot en fint
const LINE=[21,18,15]; // så många meter bakom bollen står backlinjen, per svårighetsgrad
const waiting=()=>M.set==='kick'||M.set==='free'||M.set==='pen'||M.set==='corner'; // den som slår står still
const frozen=()=>M.set==='kick'||M.set==='free'||M.set==='pen'||!!M.so;            // alla andra också
// offsidelinjen: näst sista försvararen, bollen eller mittlinjen, räknat i anfallsriktningen
function offLine(t){const a=att(t);let x=-1e9,y=-1e9;for(const o of teams[1-t]){const d=o.z*a;if(d>x){y=x;x=d}else if(d>y)y=d}return Math.max(y,B.z*a,LEN/2*a)}
const isOff=p=>p.z*att(p.team)>offLine(p.team)+.25;
function offside(p){const t=1-p.team,x=p.x,z=p.z;M.off=[];M.own=null;B.vx*=.3;B.vz*=.3;M.calls.off[p.team]++;dead('Offside',()=>freeKick(t,x,z))}
function foul(d,o){
  const t=o.team,gz=goalZ(t),x=o.x,z=o.z,pen=Math.abs(x)<20.150&&Math.abs(z-gz)<16.500;M.own=null;M.off=[];M.kicker=o;M.kt=0;B.vx=d.lx*.3;B.vz=d.lz*.3;B.vy=.5;
  o.st='down';o.t=1.600;o.burst=o.safe=0;o.lx=d.lx;o.lz=d.lz;d.st='rest';d.t=1.600;aimPtr=null;M.calls.foul[d.team]++;if(pen)M.calls.pen[t]++;G.shake=.12;sound('groan');dead(pen?'Straff!':'Frispark',()=>pen?penalty(t):freeKick(t,x,z));judge(d,o,pen);if(!M.inj&&!M.duo&&Math.random()<HURT.foul)harm(o)}
// ---------- Kort, skador och byten ----------
// HURT: risk för skada när man blir fälld med frispark, tacklad eller springer helt slut (per sekund). CARD: risk för gult kort.
const SUBS=5,HURT={foul:.16,tackle:.025,tired:.004},CARD={behind:.6,front:.3,pushBehind:.35,push:.12,red:.06};
const who=p=>p.team?fn(p.i):nm(p.i),outs=t=>teams[t].filter(p=>p.out).length;
function judge(d,o,pen){ // domaren väljer kort: bakifrån är värst, och den som hindrar ett friläge blir oftast utvisad
  if(M.so||d.gk||M.duo)return;const l=hyp(d.lx,d.lz)||1,hard=l>6,behind=(d.lx*Math.sin(o.dir)+d.lz*Math.cos(o.dir))/l>.55,gz=goalZ(o.team),far=Math.abs(o.z-gz);
  const free=far<32&&Math.abs(o.x)<18&&!teams[d.team].some(p=>p!==d&&!p.gk&&!p.out&&Math.abs(p.z-gz)<far+1),r=Math.random();
  if(free&&!pen&&r<.5||hard&&behind&&r<CARD.red)return book(d,true);if(free||r<(hard?behind?CARD.behind:CARD.front:behind?CARD.pushBehind:CARD.push))book(d,false)}
function book(p,direct){const full=outs(p.team)>=4;if(full&&(direct||p.yc))return;const second=!direct&&p.yc>0,red=direct||second;p.yc++;M.calls[red?'red':'yel'][p.team]++;M.hold=1.500;
  if(red){M.red=p;if(!p.team)M.inc.push({id:M.sq[p.i].id,n:direct?2:1,k:'a'})}
  const e=$('kort');e.style.setProperty('--k',red?'#e0263c':'#ffd21f');e.children[1].textContent=who(p);e.children[2].textContent=second?'Andra gula, utvisad':red?'Rött kort, utvisad':'Gult kort';e.hidden=true;void e.offsetWidth;e.hidden=false}
function harm(p){if(p.gk||p.out||M.so)return;M.inj=p;p.st='down';p.t=3;M.hold=Math.max(M.hold,.6)}
function stopFor(p){M.hurt=null;if(p.out||p.gk)return;const t=M.own?M.own.team:M.touch,x=p.x,gz=goalZ(t),z=Math.abs(p.z-gz)<22?gz+(gz?-22:22):p.z;M.own=null;B.vx*=.2;B.vz*=.2;aimPtr=null;dead(`${who(p)} är skadad`,()=>{freeKick(t,x,z);note(t?`${M.foe.n} fortsätter`:'Din boll. Passa för att fortsätta',2.500)});harm(p)}
function sendOff(p){Object.assign(p,{out:true,st:'out',x:500,z:LEN/2,vx:0,vz:0,burst:0,push:0,hit:null,safe:0});p.h.r.visible=false;if(M.recv===p)M.recv=null;if(M.ctl===p)setCtl(nearest(teams[0],B.x,B.z,o=>!o.gk&&!o.out))}
function toast(t,out,inn){const e=document.createElement('p'),s=document.createElement('s'),b=document.createElement('b');e.style.setProperty('--c',t?M.foe.c:Team.kit()[0]);s.textContent=out+' ut';b.textContent=inn?inn+' in':'ingen in';e.append(s,', ',b);$('byt').append(e);setTimeout(()=>e.remove(),4200)}
const fresh=p=>{Object.assign(p,{en:1,yc:0,tip:false,heavy:0,st:'run',t:0,burst:0,push:0,hit:null});Team.strip(p.h.r);p.h=suit(p.team,p.i)};
function subIn(i,c){const p=teams[0][i],o=M.sq[i];if(p.out||M.subs[0]>=SUBS||M.gone.has(c.id)||M.sq.some(q=>q.id===c.id))return false;M.gone.add(o.id);M.sq[i]=c;if(!M.log.on.includes(c.id))M.log.on.push(c.id);p.no=11+ ++M.subs[0];p.a=M.duo?.eq?even(p.gk):Team.skillsOf(c,i);fresh(p);p.worn=sign(i);toast(0,o.n,c.n);return true}
function swapFoe(p){if(M.subs[1]>=SUBS)return false;const o=fn(p.i);p.alt=11+M.subs[1]++;p.no=p.alt+1;p.star=null;p.a=foeA(p.i,null);fresh(p);p.worn='bytt';toast(1,o,fn(p.i));return true}
// kompisens byte. Laget kopieras, så att nästa match börjar med samma elva igen
function subFoe(i,c){const d=M.duo,p=teams[1][i],f=M.foe,gone=d.gone??=new Set();if(M.subs[1]>=SUBS||gone.has(c.id)||f.sq.some(q=>q.id===c.id))return false;const o=fn(i);gone.add(f.sq[i].id);f.sq=[...f.sq];f.names=[...f.names];f.sq[i]=c;f.names[i]=c.n;p.no=11+ ++M.subs[1];p.a=d.eq?even(p.gk):Team.skillsOf(c,i,f.fo);fresh(p);p.worn='bytt';toast(1,o,c.n);return true}
// när spelet står stilla: dina valda byten, och motståndarna byter ut trötta spelare i andra halvlek
function changes(){const d=M.duo;if(M.so)return;if(d?.guest)return Online.plan();if(d?.flip)return as1(changes);const list=M.plan;M.plan=[];
  if(d){const n=d.done.length;for(const q of list)if(subIn(q.i,q.c))d.done.push({...q,t:0});for(const q of d.plan.splice(0))if(subFoe(q.i,q.c))d.done.push({...q,t:1});if(d.done.length>n)Online.lag();return Subs.redraw()} // t: 1 är gästens eget lag
  for(const q of list)subIn(q.i,q.c);
  if(M.half&&M.clock>HALF*.25&&M.subs[1]<3){const p=teams[1].filter(p=>!p.gk&&!p.out).sort((a,b)=>a.en-a.yc*.1-(b.en-b.yc*.1))[0];if(p&&p.en<.62&&Math.random()<.6)swapFoe(p)}}
// kort och skador avgörs innan spelet börjar om. Din skadade spelare väljer du ersättare för.
function aftermath(go){$('kort').hidden=true;const r=M.red,p=M.inj;M.red=M.inj=M.hurt=null;if(r)sendOff(r);if(!p||p.out)return go();
  if(p.team){if(!swapFoe(p))sendOff(p);return go()}
  const x=Math.random();M.inc.push({id:M.sq[p.i].id,n:x<.55?1:x<.85?2:x<.96?3:4,k:'s'});M.plan=M.plan.filter(q=>q.i!==p.i);
  if(M.subs[0]>=SUBS){toast(0,nm(p.i));sendOff(p);return go()}
  while(M.subs[0]+M.plan.length>=SUBS)M.plan.pop();
  if(!real()){subIn(p.i,Subs.bench(p.i)[0]);return go()}
  M.paused=true;stick(null);$('fade').classList.remove('on');Subs.open({must:p.i,done:()=>{M.paused=false;go()}})}
function freeKick(t,x,z){
  x=clamp(x,-HW+1,HW-1);z=clamp(z,3,LEN-3);Object.assign(B,{x,z,y:BR,vx:0,vy:0,vz:0});const gz=goalZ(t),d=hyp(x,gz-z),gx=-x/d,gd=(gz-z)/d;
  for(const p of all){const h=p.gk?home(p):spot(p,p.team===t);reset(p,h.x,h.z)}
  const taker=d<34?man(t,9):nearest(teams[t],x,z,p=>!p.gk);reset(taker,x-gx*.6,z-gd*.6);taker.dir=Math.atan2(gx,gd);clearRoom(x,z,t,9.150);
  if(d<30&&d>10){const n=d<23?4:3,s=Math.sign(x)||1;[6,5,7,8].slice(0,n).forEach((i,k)=>{const o=(k-(n-1)/2)*.6+s*.35*Math.sign(gd);reset(teams[1-t][i],x+gx*9.150-gd*o,z+gd*9.150+gx*o)})}
  ballTo(taker);give(taker);M.set='free';taker.hold=0;if(t||duo())ctlTo(nearest(teams[1-t],x,z,p=>!p.gk));buttons();
  note(v=>v!==t?`Frispark för ${rival(v)}`:d<34?'Frispark. Skjut över muren eller passa':'Frispark. Passa',3)}
function penalty(t){
  const gz=goalZ(t),o=gz?-1:1,list=[9,8,10,6,5,7,2,3,4,1].map(i=>teams[t][i]).filter(p=>!p.out),taker=list[M.so?M.so.k[t]%list.length:0];
  for(const p of all){if(p.gk)reset(p,0,p.team===t?LEN-gz+(gz?6:-6):gz+o*.35);else{const k=p.i-5.500;reset(p,Math.sign(k)*(8.500+Math.abs(k)*2.600)+(p.team?.8:-.6),gz+o*(18+(p.i%3)*1.300))}}M.yaw=Math.PI;
  reset(taker,0,gz+o*11.700);ballTo(taker);give(taker);M.set='pen';taker.hold=0;M.penCam=false;
  if(!M.auto){if(t||duo())ctlTo(teams[1-t][0]);M.penCam=!!(t^(M.duo?.flip?1:0));note(v=>v!==t?finger(v)?'Dra åt det håll du vill kasta dig':'Håll A eller D åt det håll du vill kasta dig':finger(v)?'Straff! Håll Skjut, sikta och släpp':'Straff! Håll musknappen, sikta och släpp',4)}buttons()}
// straffläggning när matchen slutar lika
function shootout(){M.so={s:[0,0],k:[0,0],turn:0};M.st='play';$('panel').hidden=true;score();penalty(0);M.snap=true}
function nextPen(){if(M.duo?.flip)return as1(nextPen);
  const q=M.so,[a,b]=q.s,[i,j]=q.k,done=i>=5&&j>=5?i===j&&a!==b:a>b+Math.max(0,5-j)||b>a+Math.max(0,5-i);
  if(done){M.st='full';M.set=null;M.penCam=false;if(M.duo){sound('whistle');buttons();return Online.report()}const w=a>b;if(w){G.cheer=1;party(teams[0][9])}buttons();openPanel({head:w?'Seger på straffar!':'Förlust på straffar',txt:`${M.score.join('–')}, ${a}–${b} på straffar.${prize(real()?Team.pens(w):0)}`,a:'Ny match',af:enter,b:'Meny',bf:mainMenu,...teamBtn});return}
  q.turn=i>j?1:0;penalty(q.turn);M.snap=true}
function missed(t){if(M.st!=='play')return;M.so.k[M.so.turn]++;score();dead(t,nextPen)}

// ---------- Boll och spelare ----------
function setCtl(p){if(M.ctl!==p){M.ctl=p;M.swap=0;buttons()}}
function give(p){
  if(p.team===1&&duo())return as1(()=>give(p));
  if(M.st==='aim'){M.st='play';aimPtr=null;M.snap=true;say('')}
  if(M.off.includes(p)&&M.kicker?.team===p.team)return offside(p);M.off=[];
  M.own=p;M.recv=null;M.shot=null;M.hit=null;M.touch=p.team;p.hold=0;p.think=Math.max(p.think,lvl(p.team).think*.5);if(p.st!=='rest')p.st='run';p.prog=0;
  if(p.team===0)setCtl(p);buttons();
  if(p.team===0&&!M.auto&&!p.gk){if(M.volley>0){M.volley=0;return firstTime(p)}if(M.wantPass>0){const q=M.queue;M.wantPass=0;M.queue=null;return userPass(q?.lob,q)}}
  M.volley=M.wantPass=0}
function strike(p,vx,vy,vz){const k0=M.kicker;M.long=false;M.help=k0&&k0!==p&&k0.team===p.team?k0:null;M.hit=null;M.off=M.set==='corner'||M.set==='kast'||M.set==='in'||M.so?[]:teams[p.team].filter(o=>o!==p&&isOff(o));M.own=null;M.kicker=p;M.kt=0;M.touch=p.team;M.set=null;Object.assign(REC,{strike:REC.t,by:p,v:hyp(vx,vy,vz),d:hyp(B.x,B.z-goalZ(p.team))});B.vx=vx;B.vy=vy;B.vz=vz;p.kick=.4;p.dir=Math.atan2(vx,vz);p.think=.5;buttons()}
const laneClosed=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,l=hyp(dx,dz)||1;let c=0;for(const o of foes(p)){const k=((o.x-p.x)*dx+(o.z-p.z)*dz)/l;if(k>1&&k<l+1&&Math.abs((o.x-p.x)*dz-(o.z-p.z)*dx)/l<1.500+k*.035)c++}return c};
function options(p){return teams[p.team].filter(o=>o!==p&&o.st==='run').map(o=>{const d=gap(o,p);return{o,d,open:Math.min(8,press(o)),lane:laneClosed(p,o.x+o.vx*.5,o.z+o.vz*.5),fwd:(o.z-p.z)*att(p.team),off:M.set!=='corner'&&M.set!=='kast'&&M.set!=='in'&&isOff(o)}})}
function best(p){ // datorns val
  const box=Math.abs(p.x)>14&&Math.abs(goalZ(p.team)-p.z)<24||M.set==='corner';let b=null,s=-1e9;
  for(const c of options(p)){if(c.o.gk||c.d<5||c.d>38||c.off&&Math.random()<.6)continue;const inBox=Math.abs(goalZ(p.team)-c.o.z)<17&&Math.abs(c.o.x)<13;let v=c.fwd*.45+c.open*1.300-c.lane*6-Math.abs(c.d-15)*.16+rnd(0,3);if(box&&inBox)v+=14+c.lane*5-(Math.abs(goalZ(p.team)-c.o.z)<7.500?9:0);if(v>s){s=v;b={...c,lob:box&&inBox||c.lane>0&&c.d>18,v}}}return b}
// 0-1: hur mycket läget är ett inläggsläge, långt ut på kanten och nära motståndarnas mållinje
const crossing=p=>p.team||p.gk?0:sm((Math.abs(p.x)-13)/8)*sm((38-p.z)/14),sm=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
function userTarget(p,lob){if(M.set==='kick')return{o:M.mate}; // den medspelare man pekar mot
  let[x,z]=[inp.x,inp.z];const l=hyp(x,z);if(l<.2&&M.set==='kick'){x=-.8;z=.6}else if(l<.2){x=Math.sin(p.dir);z=Math.cos(p.dir)}else{x/=l;z/=l}
  let b=null,s=-1e9;for(const c of options(p)){if(c.d<3||c.d>48)continue;const cos=((c.o.x-p.x)*x+(c.o.z-p.z)*z)/c.d;let v=cos*17-c.d*.13+c.open*.25-c.lane*1.400-(cos<.3?14:0)-(c.o.gk?6:0)-(c.off?5:0);if(Math.abs(c.o.x)<13&&c.o.z<17)v+=M.set==='corner'?20:(lob?26:9)*crossing(p);if(v>s){s=v;b=c}}return b}
const HEAD=1.7; // höjden bollen har när den når mottagaren av ett inlägg
const inBox=(t,x,z)=>Math.abs(x)<15&&Math.abs(z-goalZ(t))<19;
function passTo(p,o,lob,err=0){
  const v0=d=>clamp(9+d*SLIDE,11,27)*(1+ab(p,'pass')*.018),time=d=>lob?.6+d*.036:Math.log(v0(d)/Math.max(3,v0(d)-SLIDE*d))/SLIDE;
  let x=o.x,z=o.z;for(let i=0;i<2;i++){const T=time(hyp(x-B.x,z-B.z));x=clamp(o.x+o.vx*T*.75,-HW+1,HW-1);z=clamp(o.z+o.vz*T*.75,1.500,LEN-1.500)}
  const d=hyp(x-B.x,z-B.z)||1;x+=rnd(-err,err)*d*.05;z+=rnd(-err,err)*d*.05;const far=lob&&d>22?(d-22)*DEF.long*(1-ab(p,'pass')*.05):0;x=clamp(x+rnd(-far,far),-HW+1,HW-1);z=clamp(z+rnd(-far,far),1.500,LEN-1.500);const T=time(d),k=lob?1/T:v0(d)/d,top=inBox(p.team,x,z)?HEAD:BR;
  strike(p,(x-B.x)*k,lob?.5*GRAV*T-(B.y-top)/T:.4,(z-B.z)*k);Object.assign(M,{recv:o,rx:x,rz:z,shot:null,lob,long:lob&&d>26});o.st='run';ctlTo(o);sound('touch')}
function kickPass(p){const o=M.mate,x=o.x-B.x,z=o.z-B.z,d=hyp(x,z)||1;strike(p,x/d*5.200,0,z/d*5.200);Object.assign(M,{recv:o,rx:o.x,rz:o.z,shot:null,lob:false});o.st='run';ctlTo(o);sound('touch')}
// Eget sikte: q är ett drag från Passa eller Lyft (dx, dy i bildpunkter), eller en muspekare. Ger vem som får bollen och, vid inlägg, var den landar.
const AIM={dead:12,reach:.3,cross:.15};
const crossSpot=p=>M.set==='corner'||crossing(p)>.35;
function ground(mx,my){vA.set(mx/innerWidth*2-1,1-my/innerHeight*2,.5).unproject(cam).sub(cam.position);const k=vA.y<-.01?-cam.position.y/vA.y:200;return{x:cam.position.x+vA.x*k,z:cam.position.z+vA.z*k}}
function pick(p,q){
  const fx=Math.sin(M.yaw),fz=Math.cos(M.yaw),wx=fx*-q.dy-fz*q.dx,wz=fz*-q.dy+fx*q.dx,len=hyp(wx,wz)||1,at=q.mouse?ground(q.mx,q.my):null;
  if(q.lob&&crossSpot(p)){if(!q.base){const o=userTarget(p,true)?.o;q.base=o&&Math.abs(o.x)<13&&o.z<17?{x:o.x,z:o.z}:{x:0,z:9}}
    const x=clamp(at?at.x:q.base.x+wx*AIM.cross,-22,22),z=clamp(at?at.z:q.base.z+wz*AIM.cross,1.500,26),o=nearest(teams[0],x,z,o=>o!==p&&!o.gk&&o.st==='run');return o&&{o,x,z,free:true}}
  const k=5+len*AIM.reach,x=at?at.x:p.x+wx/len*k,z=at?at.z:p.z+wz/len*k;let b=null,s=-1e9;
  for(const c of options(p)){if(c.d<2)continue;const o=c.o,D=hyp(o.x-x,o.z-z),cos=((o.x-p.x)*wx+(o.z-p.z)*wz)/c.d/len,v=(at?-D:-D*.4-(1-cos)*26)+(o===q.o?1.500:0)-(o.gk?3:0);if(v>s){s=v;b=o}}
  q.o=b;return b&&{o:b}}
function crossTo(p,o,x,z,err){const d0=hyp(x-B.x,z-B.z)||1;x+=rnd(-err,err)*d0*.05;z+=rnd(-err,err)*d0*.05;const d=hyp(x-B.x,z-B.z)||1,T=.6+d*.036;
  strike(p,(x-B.x)/T,.5*GRAV*T-(B.y-HEAD)/T,(z-B.z)/T);Object.assign(M,{recv:o,rx:x,rz:z,shot:null,lob:true});o.st='run';setCtl(o);sound('touch')}
function userPass(lob,q){if(M.set==='kick'&&M.own===M.ctl&&M.own)return kickPass(M.ctl);const p=M.ctl;if(!p||M.own!==p||M.set==='pen')return;const err=passErr(p);if(q?.to){const o=teams[0][q.to.i];if(o&&o!==p&&!o.out)return q.to.free?crossTo(p,o,q.to.x,q.to.z,err):passTo(p,o,lob||M.set==='corner',err)}if(q?.drag){const t=pick(p,q);if(t)t.free?crossTo(p,t.o,t.x,t.z,err):passTo(p,t.o,q.lob,err);return}const t=userTarget(p,lob);if(t)passTo(p,t.o,lob||M.set==='corner',passErr(p))}
function shotAt(p,tx,ty,v=CFG.shot){
  const pen=M.set==='pen',gz=goalZ(p.team),d=hyp(tx-B.x,gz-B.z),T=Math.max(.12,d/v);strike(p,(tx-B.x)/T,(ty-B.y+.5*GRAV*T*T)/T,(gz-B.z)/T);M.shot={team:p.team};M.recv=null;M.stats.shots[p.team]++;sound('kick');
  const k=teams[1-p.team][0],L=lvl(1-p.team),tk=(k.z-B.z)/B.vz;k.st='read';k.t=L.react*(1-ab(k,'react')*.07)+rnd(0,.08);if(M.read)k.t=mix(k.t,Math.min(k.t,READ),M.read);k.hx=B.x+B.vx*tk;k.hy=Math.max(BR,B.y+B.vy*tk-.5*GRAV*tk*tk);
  if(pen){ // på straff måste målvakten chansa på en sida
    const s=Math.sign(k.hx)||1,g=(k.team===0||duo())&&!M.auto?(Math.abs(vi(k).x)>.3?Math.sign(vi(k).x):0):Math.random()<.45+(k.team?M.level*.07:0)?s:Math.random()<.2?0:-s;k.t=.1;if(!g)k.st='run';else if(g!==s||Math.abs(k.hx)<.7){k.hx=g*2.300;k.hy=.8}else if(k.team&&M.read&&!M.duo){k.t=0;k.x+=s*.45}}}
// ---------- Nickar ----------
const airborne=()=>!M.own&&!M.shot&&M.lob&&B.y>.9&&M.st==='play';
// bollen är i huvudhöjd och någon är framme: målvakten först, annars duell mellan alla som är nära
function header(){
  const near=all.filter(p=>p.st==='run'&&!(p===M.kicker&&M.kt<.45)&&hyp(p.x-B.x,p.z-B.z)<(p.gk?1.450:2.200));if(!near.some(p=>hyp(p.x-B.x,p.z-B.z)<(p.gk?1.300:1.150)))return false;
  const k=near.find(p=>p.gk&&inBox(1-p.team,p.x,p.z));
  if(k){k.jump=Math.max(k.jump,.3);const crowd=near.filter(p=>p.team!==k.team).length;M.volley=0;
    if(crowd&&Math.random()<.3+crowd*.1){const a=att(k.team);strike(k,(Math.sign(B.x)||1)*rnd(4,9),rnd(3.500,5),a*rnd(8,12));k.kick=0;M.recv=null;M.lob=false;note(()=>'Målvakten boxar undan!',1.200);sound('touch')}
    else{note(v=>v!==k.team?'Målvakten tar inlägget':'Din målvakt tar inlägget',1.200);give(k)}return true}
  if(B.y>2.350)return false;
  const score=p=>hyp(p.x-B.x,p.z-B.z)*.3+rnd(0,.7)-(isCtl(p)&&!M.auto&&(vu(p).head>0||vu(p).volley>0)?.3:0)-ab(p,p===M.recv?'shot':'def')*.03-(M.long&&p.team!==M.kicker?.team?DEF.air:0);let p=null,s=1e9;for(const o of near)if(!o.gk){const v=score(o);if(v<s){s=v;p=o}}if(!p)return false;
  const user=(p.team===0||duo())&&!M.auto,me=user&&isCtl(p),U=vu(p),I=vi(p),foe=near.some(o=>o.team!==p.team),d=hyp(p.x,goalZ(p.team)-p.z),a=att(p.team);
  if(M.off.includes(p)&&M.kicker?.team===p.team){offside(p);return true}
  for(const o of near)if(o!==p&&!o.gk&&o.team!==p.team)o.jump=Math.max(o.jump,.35);
  const nod=()=>{p.jump=Math.max(p.jump,.32);p.kick=0;U.volley=U.head=U.wantPass=0;U.queue=null;M.lob=false};
  if(me&&U.volley>0&&d<24){const e=(.35+d*.055+(foe?.45:0))*(1-ab(p,'shot')*.06),side=Math.abs(I.x)>.35?Math.sign(I.x):Math.random()<.5?-1:1;shotAt(p,side*rnd(1,2.900)+rnd(-e,e),Math.max(.2,rnd(.4,1.900)+rnd(-e,e)*.7),15);nod();note(()=>'Nick!',1);return true}
  if(!user&&d<15&&Math.abs(p.x)<12){const L=lvl(p.team),e=(L.err*(.35+d/22)+(foe?.3:0))*(1-ab(p,'shot')*.06);shotAt(p,(Math.random()<.5?-1:1)*rnd(1,3.200)+rnd(-e,e),Math.max(.2,rnd(.4,2)+rnd(-e,e)*.6),17);nod();note('Nick!',1);return true}
  const own=hyp(p.x,goalZ(1-p.team)-p.z);
  if(me&&U.head>0||own<30&&(foe||press(p)<3.500)){let x=Math.sign(p.x||rnd(-1,1))*rnd(3,8),z=a*rnd(7,11);const l=me?hyp(I.x,I.z):0;if(l>.3){x=I.x/l*11.500;z=I.z/l*11.500}
    strike(p,x,rnd(3.800,5.500),z);M.recv=null;nod();sound('touch');note(v=>p.team!==v?'Bortnickad':'Du nickar undan',1);return true}
  p.jump=Math.max(p.jump,.2);M.lob=false;give(p);return true}
// hoppa i tid: ungefär en femtedels sekund innan bollen är framme
function leap(){if(!airborne()||B.vy>=0)return;const t=.2,x=B.x+B.vx*t,z=B.z+B.vz*t,y=B.y+B.vy*t-.5*GRAV*t*t;if(y<1.350||y>2.600)return;
  for(const p of all)if(p.jump<=0&&p.st==='run'&&hyp(p.x-x,p.z-z)<1.300&&!(p===M.kicker&&M.kt<.6)&&(p!==M.recv||!isCtl(p)||M.auto||vu(p).volley>0))p.jump=.45}
function firstTime(p){const k=teams[1][0],s=Math.abs(inp.x)>.35?Math.sign(inp.x):k.x>0?-1:1;note(B.y>1.200?'Nick!':'Direktskott!');shotAt(p,s*rnd(1.900,3.200)+rnd(-.5,.5),clamp(rnd(.4,1.900)+rnd(-.2,.5),.2,3),B.y>1.200?19:25)}
function skill(p,x,z){ // fint: framåt överstegsfint, åt sidan snabb vändning, bakåt snurrfint
  if(p.wait>0||p.st!=='run')return false;let l=hyp(x,z);const fx=Math.sin(p.dir),fz=Math.cos(p.dir);if(l<.25){x=fx;z=fz;l=1}x/=l;z/=l;const c=x*fx+z*fz;p.trick=c>.6?'step':c<-.3?'spin':'cut';
  p.side=Math.sign(x*fz-z*fx)||1;if(p.trick==='spin'){x=fx*.55+fz*p.side*.8;z=fz*.55-fx*p.side*.8}
  p.bs=Math.max(TRICK.min,hyp(p.vx,p.vz)*Math.min(1,1-(1-TRICK[p.trick])*(1-ab(p,'drib')*.1)));p.bx=x;p.bz=z;p.safe=(p.trick==='spin'?.46:p.trick==='step'?.4:.32)+TRICK.safe*(1+ab(p,'drib')*.07);p.burst=p.len=p.trick==='spin'?.46:p.trick==='step'?.4:.32;p.wait=p.len+TRICK.rest*(1-ab(p,'drib')*.075);sound('touch');return true}
// Axel mot axel: när man är tätt inpå bollföraren. Lättare från sidan eller framifrån, svårare och större risk för frispark bakifrån
const PUSH={near:1.45,time:.36,win:.6,behind:.25,rest:.75,foul:.045,foulBehind:.22,ai:.45,aiWin:.5,aiLevel:.08}; // ai: hur ofta datorn knuffar i stället för att glidtackla, aiWin och aiLevel: hur ofta den vinner
function shove(p,o){const x=o.x-p.x,z=o.z-p.z,l=hyp(x,z)||1;p.px=o.px=x/l;p.pz=o.pz=z/l;p.push=PUSH.time;p.hit=o;p.ready=isCtl(p)&&!M.auto?PUSH.rest:lvl(p.team).rest*rnd(.6,1);p.vx+=p.px*2;p.vz+=p.pz*2}
function impact(p){const o=p.hit;p.hit=null;if(M.own!==o||M.st!=='play'||gap(p,o)>PUSH.near+.35)return;
  if(o.safe>0){p.vx*=.3;p.vz*=.3;return note(v=>p.team!==v?'Du kom undan!':'Bortdribblad',.9)}
  const behind=p.px*Math.sin(o.dir)+p.pz*Math.cos(o.dir)>.75;o.push=PUSH.time;G.shake=Math.max(G.shake,.08);sound('touch');
  if(Math.random()<(behind?PUSH.foulBehind:PUSH.foul)*(1-ab(p,'def')*.08)){p.lx=p.px*4;p.lz=p.pz*4;return foul(p,o)}
  if(Math.random()<(p.team&&!M.duo?(behind?PUSH.behind:PUSH.aiWin+M.level*PUSH.aiLevel)+ab(p,'def')*.025-ab(o,'def')*.015-ab(o,'drib')*.025:(behind?PUSH.behind:PUSH.win)+ab(p,'def')*.05-M.level*.05-ab(o,'def')*.015-ab(o,'drib')*.025)){const vx=p.vx*.5+o.vx*.3-p.px*1.500,vz=p.vz*.5+o.vz*.3-p.pz*1.500;lose(o,p,vx,vz);B.vy=.6;o.vx+=p.px*3;o.vz+=p.pz*3;note(v=>p.team!==v?'Bortknuffad!':'Axel mot axel!',1)}
  else{o.vx=o.vx*.55+p.px*1.800;o.vz=o.vz*.55+p.pz*1.800;note(v=>p.team!==v?'Du stod emot!':'Motståndaren stod emot',.9)}}
function dive2(p,x,z){const l=hyp(x,z)||1;p.st='lunge';p.t=CFG.lunge;p.lx=x/l*9;p.lz=z/l*9}
function lose(p,d,vx,vz){M.own=null;M.off=[];M.kicker=p;M.kt=0;M.touch=d.team;M.recv=null;M.set=null;B.vx=vx;B.vz=vz;B.vy=1.200;p.st='rest';p.t=.7;p.burst=p.safe=0;if(M.st==='aim'){M.st='play';aimPtr=null}if(!M.so&&!M.hurt&&!M.duo&&Math.random()<HURT.tackle)M.hurt=p;sound('touch');buttons()}

// ---------- Spelarens knappar ----------
const mine=()=>M.own&&M.own===M.ctl;
function buttons(){if(MODE!=='match'||M.duo?.flip)return;const on=live()&&!(frozen()&&M.own?.team!==0),a=M.own?.team===0||!M.own&&M.recv?.team===0;$('pass').hidden=!on||M.set==='pen';$('feint').hidden=!on||waiting();$('lift').hidden=!on||!a||M.set==='pen'||M.set==='kick';$('shoot').hidden=!on||!a;$('pass').textContent=a?'Passa':'Byt';$('feint').textContent=a?'Dribbla':'Tackla'}
function passDown(lob=false,mouse=null){if(!live()||M.st==='aim'||frozen()&&!mine())return;if(mine()||!M.own&&M.recv?.team===0){M.pa={lob,t0:now2(),dx:0,dy:0,drag:false,mouse:!!mouse,mx:mouse?.[0],my:mouse?.[1]};return}if(lob)return;if(M.duo?.guest)return Online.cmd({c:'sw'});
  // byt spelare i försvar
  const c=[...teams[0]].filter(p=>!p.gk&&p!==M.ctl).sort((a,b)=>hyp(a.x-B.x,a.z-B.z)-hyp(b.x-B.x,b.z-B.z))[0];if(c){setCtl(c);M.swap=-1.500}}
const now2=()=>performance.now();
function passMove(dx,dy,mx,my){const q=M.pa;if(!q)return;Object.assign(q,{dx,dy,mx,my});q.drag=hyp(dx,dy)>AIM.dead}
function passUp(){const q=M.pa;M.pa=null;if(!q||!live()||M.st==='aim')return;q.lob=q.lob||!q.drag&&now2()-q.t0>220;if(M.duo?.guest){const t=M.set!=='kick'&&(q.drag?pick(M.ctl,q):mine()&&userTarget(M.ctl,q.lob));return Online.cmd({c:'p',lob:q.lob,...(t?{i:t.o.i,free:!!t.free,x:t.x||0,z:t.z||0}:{})})}if(mine())userPass(q.lob,q);else{M.wantPass=1.200;M.queue=q}}
const passStop=()=>{M.pa=null};
function trick(){if(!live()||M.st==='aim'||waiting()||frozen())return;if(M.duo?.guest)return Online.cmd({c:'t'});const p=M.ctl;if(airborne()){if(M.recv?.team!==0)M.head=1.400;return}if(mine()){if(!p.gk&&skill(p,inp.x,inp.z))note({step:'Överstegsfint',cut:'Snabb vändning',spin:'Snurrfint'}[p.trick],.9)}
  else if(M.own?.team!==0&&p.st==='run'&&p.ready<=0){if(M.own&&!M.own.gk&&gap(p,M.own)<PUSH.near)return shove(p,M.own);const x=B.x+B.vx*.1+(M.own?M.own.vx*.18:0)-p.x,z=B.z+B.vz*.1+(M.own?M.own.vz*.18:0)-p.z;hyp(x,z)<6?dive2(p,x,z):dive2(p,Math.sin(p.dir),Math.cos(p.dir))}}
function aim(){if(!live()||M.st==='aim'||frozen()&&!mine())return false;if(M.duo?.guest&&(!mine()||M.set==='kick'||M.ctl.gk||hyp(M.ctl.x,M.ctl.z)>36)){Online.cmd({c:'a'});return false}if(!mine()){if(M.recv?.team===0){const a=airborne();M.volley=a?2.600:1.500;note(a?'Nick väntar':'Direktskott väntar',1)}return false}
  if(M.set==='kick'){userPass(false);return false}
  const p=M.ctl,d=hyp(p.x,p.z);if(p.gk||d>36){const t=options(p).filter(c=>c.fwd>8&&c.d<50).sort((a,b)=>b.fwd+b.open*2-a.fwd-a.open*2)[0];if(t)passTo(p,t.o,true,.3);return false}
  M.st='aim';M.pa=null;M.t=0;sight.ax=clamp(p.x*.1,-1,1);sight.ay=1.100;M.from=[sight.ax,sight.ay];M.lean=0;sound('heart');note('Dra för att sikta, släpp för att skjuta',2);return true}
const distant=p=>Math.max(0,hyp(p.x,goalZ(p.team)-p.z)-17); // meter utanför bra skottläge
const spread2=p=>{const q=press(p);return distant(p)*.075*(1-ab(p,'shot')*.05)+(.12+hyp(p.x,goalZ(p.team)-p.z)*.021+(q<2.500?(2.500-q)*.14:0))*(1-ab(p,'shot')*.08)};
function shoot2(){if(MODE!=='match'||M.st!=='aim')return;M.st='play';if(M.duo?.guest){M.snap=true;say('');return Online.cmd({c:'s',ax:sight.ax,ay:sight.ay,t:M.t,tap:hyp(sight.ax-M.from[0],sight.ay-M.from[1])<.4})}const p=M.ctl,v=(M.set==='free'?22:CFG.shot)*(1+ab(p,'shot')*.018),held=M.t/(CFG.aimTime*(M.set?SETAIM:1));M.snap=true;say('');
  if(M.t<.35&&hyp(sight.ax-M.from[0],sight.ay-M.from[1])<.4)return tapShot(p,v);
  // ju längre man siktar, desto bättre hinner målvakten läsa skottet
  M.read=Math.max(clamp(held*1.300,0,1)*close(p),clamp(distant(p)/6,0,.9));const r=spread2(p),a=rnd(0,6.283),q=Math.sqrt(Math.random())*r;shotAt(p,sight.ax+Math.cos(a)*q,Math.max(BR,sight.ay+Math.sin(a)*q),v);M.read=0}
// Bara ett tryck: spelaren väljer själv hörn, åt styrspakens håll eller bort från målvakten, men med sämre precision än ett siktat skott
const SETAIM=2.6,DUEL={lean:.5,read:1,tapRead:.8,e0:.6,e1:.035,side:[.8,2.8]},close=p=>Math.max(clamp((17-hyp(p.x,p.z))/7,.05,1),clamp(distant(p)/6,0,.9)); // hur mycket målvakten hinner göra, mest nära målet
// medan man siktar glider målvakten åt det håll man siktar, så det lönar sig att byta hörn i sista stund
function lean(real){if(M.duo)return;const k=teams[1][0],p=M.ctl;if(M.set==='pen'||M.so||k.st!=='run'||k.z>B.z-2)return;const x=clamp(B.x+(sight.ax-B.x)*(1-k.z/B.z)-k.x,-1,1);M.lean+=Math.sign(x)*Math.min(Math.abs(x),DUEL.lean*(1-M.level*.4)*clamp((22-hyp(p.x,p.z))/12,0,1)*real)}
function tapShot(p,v){M.read=close(p)*DUEL.tapRead;const k=teams[1][0],d=hyp(p.x,p.z),q=press(p),e=(DUEL.e0+d*DUEL.e1+distant(p)*.075+(q<2.500?(2.500-q)*.15:0))*(1-ab(p,'shot')*.07),s=Math.abs(inp.x)>.35?Math.sign(inp.x):k.x>p.x*.15?-1:1;shotAt(p,s*rnd(...DUEL.side)+rnd(-e,e),Math.max(.2,(M.set==='free'?rnd(1.500,2.200):rnd(.3,1.700)+rnd(-e,e)*.6)),v);M.read=0}

// ---------- Datorns hjärna ----------
function meet(p,sp){ // var kan p möta bollen tidigast?
  if(M.recv&&M.lob&&B.y>.4&&(M.rx-B.x)*B.vx+(M.rz-B.z)*B.vz>0)return{x:M.rx,z:M.rz,t:hyp(p.x-M.rx,p.z-M.rz)/sp};
  for(let t=.05;t<3;t+=.15){const k=(1-Math.exp(-SLIDE*t))/SLIDE,x=B.x+B.vx*k,z=B.z+B.vz*k;if(hyp(p.x-x,p.z-z)<=sp*t+.6)return{x,z,t}}
  const k=1/SLIDE;return{x:clamp(B.x+B.vx*k,-HW,HW),z:clamp(B.z+B.vz*k,0,LEN),t:9}}
function spot(p,poss){ // plats i formationen, förskjuten efter bollen
  const bv=p.team?B.z/LEN:1-B.z/LEN,k=p.v>.5?.5:p.v>.3?.66:.62,v=clamp(p.v+(bv-.5)*k+(poss?.07:-.04),.07,.9),h=p.u*HW*(p.team?-1:1),a=att(p.team);let z=clamp((p.team?v:1-v)*LEN+p.oz,3,LEN-3);if(poss&&p.v>.55&&p.oz*a>5&&bv>.42&&!waiting())z=(offLine(p.team)+2.200)*a;else if(poss&&p.v>.3)z=Math.min(z*a,offLine(p.team)-.7)*a; // håll dig på rätt sida
  return{x:clamp(h*(poss?1:.7)+B.x*(poss?.12:.3)+p.ox,-HW+1.500,HW-1.500),z}}
function brain(p,dt){ // spelare med boll
  const L=lvl(p.team),a=att(p.team),gz=goalZ(p.team),d=hyp(p.x,gz-p.z);p.think-=dt;p.hold+=dt;const s1=Math.random()<.5?-1:1;
  if(M.set==='pen'){if(p.hold>2.300)shotAt(p,s1*rnd(1.400,3.250)+rnd(-.5,.5)*L.err,rnd(.25,1.900));return[0,0,0]}
  if(M.set==='free'&&d<28&&Math.abs(p.x)<20){if(p.hold>1.500)shotAt(p,s1*rnd(1.700,3.200)+rnd(-.7,.7)*L.err,rnd(1.200,2.200)+rnd(-.2,.5)*L.err,22);return[0,0,0]}
  if(M.set==='kick'){if(p.hold>1.100)kickPass(p);return[0,0,0]}
  if(p.gk||waiting()){if(p.hold>1){const b=best(p);if(b)passTo(p,b.o,b.lob||p.gk&&(b.d>20||b.lane),L.err*.6)}return[0,0,0]}
  const w=nearest(foes(p),p.x,p.z,o=>o.st==='wind'||o.st==='lunge');if(w&&gap(w,p)<2.800&&p.wait<=0&&Math.random()<L.trick*(1+ab(p,'drib')*.2)*dt*4){const s=Math.sign((p.x-w.x)||1);skill(p,s,a*.4)}
  const q=press(p);
  if(p.think<=0){p.think=L.think*rnd(.7,1.300);const wide=Math.abs(p.x)/Math.max(4,Math.abs(gz-p.z));
    if(d<25&&wide<1.300&&Math.random()<(d<13?.85:d<19?.4:.13)){const e=L.err*(d/17+(q<2?.35:0))*(1-ab(p,'shot')*.07);shotAt(p,(Math.random()<.5?-1:1)*rnd(1.700,3.300)+rnd(-e,e),Math.max(.2,rnd(.3,1.900)+rnd(-e,e)*.6),CFG.shot*(1+ab(p,'shot')*.018));return[0,0,0]}
    const b=best(p);if(b&&(q<3&&Math.random()<.75||b.v>9&&Math.random()<.3||Math.abs(gz-p.z)<14&&wide>1.200)){passTo(p,b.o,b.lob,L.err*.5*(1-ab(p,'pass')*.08));return[0,0,0]}}
  let x=(clamp(p.x*.5,-20,20)-p.x)*.05*(d<35?2:.6),z=a;for(const o of foes(p)){const ex=o.x-p.x,ez=(o.z-p.z)*a;if(ez>-.5&&ez<8&&Math.abs(ex)<4)x-=(Math.sign(ex||rnd(-1,1)))*(1-ez/9)*(1-Math.abs(ex)/5)*1.300}
  if(Math.abs(p.x)>HW-3)x=-Math.sign(p.x);const l=hyp(x,z)||1;return[x/l,z/l,L.run*.95]}
function keeper(p,dt){
  const L=lvl(p.team),gz=goalZ(1-p.team),o=gz?-1:1;p.t-=dt;if(M.set==='pen'||M.so&&p.st==='run')return[0,0,0];
  if(p.st==='read'){if(p.t<=0){const d=p.hx-p.x;if(Math.abs(p.hx)>GW+.75||p.hy>GH+.7){p.st='run';return[0,0,0]} // skottet går utanför, stå kvar
    p.st='dive';p.block=nearBody(d);p.th=diveAngle(d,p.hy);p.t=p.block?1.100:1.400;p.prog=0;p.side=Math.sign(d)||1}else return[0,0,0]}
  if(p.st==='dive'){p.prog=Math.min(1,p.prog+dt/.32);if(p.prog<1||M.shot)p.x+=p.side*Math.min(Math.abs(p.hx-p.x),3.400*L.pow*(1+ab(p,'reach')*.025)*dt);p.vx=p.vz=0;if(p.t<=0){p.st='run';p.prog=0}return null}
  if(p.st==='beat'){if(p.t<=0)p.st='run';return[0,0,0]}
  if(M.own===p)return[0,0,0];
  const bd=Math.abs(B.z-gz);
  // inlägg som kommer nära: gå ut och möt bollen i luften
  if(airborne()&&M.touch!==p.team&&bd<35){for(let t=.05;t<1.900;t+=.05){const x=B.x+B.vx*t,y=B.y+B.vy*t-.5*GRAV*t*t,z=B.z+B.vz*t;if(y<.3)break;if(y>2.550||Math.abs(x)>10||(z-gz)*o<.5||(z-gz)*o>7)continue;const dx=x-p.x,dz=z-p.z,l=hyp(dx,dz);if(l<4.500&&l<=5.800*Math.max(0,t-.05)+.9)return l>.15?[dx/l,dz/l,Math.min(6.500,l*8)]:[0,0,0]}}
  if(!M.own&&!M.shot&&bd<15&&Math.abs(B.x)<17&&B.y<2.500){const m=meet(p,6.500),f=nearest(foes(p),m.x,m.z);if(Math.abs(m.z-gz)<13&&(!f||hyp(f.x-m.x,f.z-m.z)>hyp(p.x-m.x,p.z-m.z)*.75)){const x=m.x-p.x,z=m.z-p.z,l=hyp(x,z)||1;return[x/l,z/l,Math.min(6.500,l*7)]}}
  const bx=B.x,bz=B.z-gz,d=hyp(bx,bz)||1,out=.8+(d<17?clamp((17-d)*.33,0,3.400):clamp((d-25)*.05,0,4)),x=bx/d*(out+.3)+(M.st==='aim'&&p.team?M.lean:0)-p.x,z=gz+Math.abs(bz)/d*out*o-p.z,l=hyp(x,z);return l>.05?[x/l,z/l,Math.min(4,l*6)]:[0,0,0]}

// datorns närkamp: ladda för tackling eller knuff, eller peta undan bollen. En fint i rätt stund räddar bollföraren.

function tackle(p,own,q,L){if(q<2.300&&p.ready<=0&&own.wait<sharp(p,'feint')&&!windT[p.team]){if(!p.duel)p.duel=Math.random()<PUSH.ai?1:2;p.sh=p.duel===1;if(!p.sh||q<1.700){p.st='wind';p.t=Math.max(.24,.4-M.level*.07);p.duel=0;windT[p.team]=true}}
  else if(q<1.100&&own.safe<=0&&Math.random()<sharp(p,'poke')*(1+ab(p,'def')*.15)*grip(own)*(.6+(own.heavy||0))*M.dt){own.st='rest';own.t=.5;give(p)}}

// ---------- Ett steg ----------
function step2(real){
  if(M.st==='off'||M.paused)return;M.label-=real;if(M.label<0&&M.label>-1){M.label=-2;say('')}
  if(M.sw&&(M.sw.t-=real)<0){const f=M.sw.fn;M.sw=null;f()}if(M.rep){G.cheer=Math.max(0,G.cheer-real*.16);return replayStep(real)}
  if(M.pa){if(!live()||!mine()&&!(!M.own&&M.recv?.team===0))M.pa=null}const dt=real;G.shake=Math.max(0,G.shake-real);G.cheer=Math.max(0,G.cheer-real*.16);G.net*=1-ease(5,dt);M.t+=real;
  if(M.st==='half'||M.st==='full'){for(const p of all){p.vx*=.95;p.vz*=.95}return}
  if(M.st==='aim')lean(real);if(M.st==='aim'&&M.t>CFG.aimTime*(M.set?SETAIM:1)){aimPtr=null;shoot2()}
  if(M.st==='dead'&&M.t>.75+M.hold&&M.after){$('fade').classList.add('on');if(M.t>1.050+M.hold){const f=M.after;M.after=null;aftermath(()=>{M.st='play';M.own=null;changes();f();M.snap=true;$('fade').classList.remove('on');buttons()});if(M.paused)return}}
  const wait=M.so?2.600:4,film=M.st==='goal'&&!M.so&&!M.duo&&REC.n>20;if(film){if(!M.sw&&M.t>(M.goalTeam?3:4.100))wipe(startReplay)}else if(M.st==='goal'&&M.t>wait){$('fade').classList.add('on');if(M.t>wait+.25){$('fade').classList.remove('on');if(M.so){M.st='play';M.own=null;nextPen()}else kickoff(1-M.goalTeam)}}
  const on=M.st==='play'||M.st==='aim';
  if(on&&(M.set==='kast'))if((M.setT+=dt)>2.500)M.set=null;
  if(M.so&&on&&!M.set){if(M.own?.gk)return missed('Räddad!');if(M.kt>1.700)return missed('Miss!')}
  if(on&&!frozen()&&!waiting()){M.clock+=dt;if(M.own)M.stats.poss[M.own.team]+=dt;if(M.clock>=HALF&&!M.shot&&M.st!=='aim'&&!M.duo?.u.aim){M.clock=HALF;return whistleOff()}}
  M.kt+=dt;M.swap+=dt;M.volley-=dt;M.head-=dt;if(duo()){const u=M.duo.u;u.swap+=dt;u.volley-=dt;u.head-=dt;u.wantPass-=dt}leap();M.wantPass-=dt;const own=M.own;
  G.near+=((on&&own?clamp(1-hyp(own.x,goalZ(own.team)-own.z)/40,0,1):0)-G.near)*ease(3,real);

  // vem jagar bollen i varje lag
  const chase=[null,null],cover=[null,null];
  if(on)for(let t=0;t<2;t++){let a=null,b=null,ta=1e9,tb=1e9;for(const p of teams[t]){if(p.gk||p.st==='down')continue;const q=own?hyp(p.x-own.x,p.z-own.z)+((p.z-own.z)*att(own.team)<-1?4:0):meet(p,7).t*7+hyp(p.x-B.x,p.z-B.z)*.05;if(q<ta){b=a;tb=ta;a=p;ta=q}else if(q<tb){b=p;tb=q}}chase[t]=a;cover[t]=b;
    // välj automatiskt den spelare som är bäst placerad
    const V=t?M.duo?.u:M;if(V&&!M.auto&&!frozen()&&!M.shot&&own?.team!==t&&M.recv?.team!==t&&a&&a!==V.ctl){const c=V.ctl,qc=!c||c.gk?99:own?gap(c,own):hyp(c.x-B.x,c.z-B.z);if(V.swap>(own?1:.5)&&qc-ta>(own?4:2))ctlTo(a)}}

  if(own){const k=own===M.runner?ease(2.200,dt):1;M.runner=own;M.sx=mix(M.sx||0,own.vx,k);M.sz=mix(M.sz||0,own.vz,k)}
  M.dt=dt;windT=[0,1].map(t=>teams[t].some(p=>p.st==='wind'||p.st==='lunge'));
  for(const p of all){if(p.out)continue;
    p.wait-=dt;p.heavy=Math.max(0,(p.heavy||0)-DEF.calm*dt);p.burst-=dt;p.safe-=dt;p.jump-=dt;p.push-=dt;if(p.hit&&p.push<PUSH.time-.1)impact(p);p.kick-=dt;p.ready-=dt;if(!p.gk&&p.st!=='run')p.t-=dt;p.ot-=dt;if(p.ot<0){p.ot=rnd(1.500,4);p.ox=rnd(-5,5);p.oz=rnd(-4,4)+(p.v>.55&&own?.team===p.team&&Math.random()<.45?att(p.team)*9:0)}
    let x=0,z=0,s=0;const L=lvl(p.team),user=isCtl(p)&&!M.auto,has=own===p,I=vi(p);
    const go=(tx,tz,v,slow=1.200)=>{const a=tx-p.x,b=tz-p.z,l=hyp(a,b);if(l<.15){s=0;return}x=a/l;z=b/l;s=v*Math.min(1,l/slow)};
    if(M.st==='goal'){const c=M.cel;if(p===M.scorer){if(M.t<3.200)go(c.x,c.z,6.300,1.600)}else if(p.team===M.goalTeam&&!p.gk&&M.t>.6){const b=1.500+p.i%3,w=(p.i%4-1.500)*1.150;go(M.scorer.x-c.dx*b+c.dz*w,M.scorer.z-c.dz*b-c.dx*w,5.800)};if(p.gk&&p.st!=='run'){p.t-=dt;p.prog=Math.min(1,p.prog+dt/.32)}}
    else if(M.st==='dead'){if(p.gk&&p.st!=='run'){p.t-=dt;if(p.t<0){p.st='run';p.prog=0}}}
    else if(p.gk){const r=user&&has?(p.hold+=dt,p.hold>5?brain(p,dt):[0,0,0]):has?brain(p,dt):keeper(p,dt);if(!r)continue;[x,z,s]=r}
    else if(frozen()&&!has||waiting()&&has){if(has&&!user)brain(p,dt);if(p.st!=='run'&&p.t<=0)p.st='run';s=0}
    else if(p.st==='wind'&&p.sh){ // springer ikapp för att knuffa: ringen är röd, så man hinner dribbla
      const o=own&&own.team!==p.team&&!own.gk?own:null;if(!o){p.st='run';p.ready=.4}else{go(o.x+o.vx*.15,o.z+o.vz*.15,L.run,.7);if(p.t<=0){p.st='run';if(gap(p,o)<PUSH.near)shove(p,o);else p.ready=.5}}}
    else if(p.st==='wind'){s=hyp(p.vx,p.vz)*.7;x=p.vx/(s/.7||1);z=p.vz/(s/.7||1);if(p.t<=0){const o=own&&own.team!==p.team?own:B,t=clamp(hyp(o.x-p.x,o.z-p.z)/10,.1,.28);dive2(p,o.x+(o.vx||0)*t-p.x,o.z+(o.vz||0)*t-p.z)}}
    else if(p.st==='lunge'){x=p.lx/9;z=p.lz/9;s=9;
      if(own&&own.team!==p.team&&gap(own,p)<(p.team&&!M.duo?sharp(p,'reach'):1.020)&&!own.gk){const behind=(p.lx*Math.sin(own.dir)+p.lz*Math.cos(own.dir))/9>.55;if(Math.random()<(own.safe>0?FOUL.trick:behind?FOUL.behind:FOUL.front)*(1-ab(p,'def')*.08)){foul(p,own);break}if(own.safe>0){p.st='down';p.t=1.500}else{lose(own,p,p.lx*.75,p.lz*.75);p.st='rest';p.t=.35;break}}
      else if(p.t<=0){const near=own&&own.team!==p.team&&gap(own,p)<2.800;p.st=near?'down':'rest';p.t=near?1.250:.5;p.ready=L.rest*(1-ab(p,'def')*.06)}}
    else if(p.st==='rest'||p.st==='down'){s=0;if(p.t<=0){p.st='run';p.ready=Math.max(p.ready,L.rest*rnd(.7,1.300))}}
    else if(p.burst>0){x=p.bx;z=p.bz;s=p.bs}
    else if(M.recv===p){const m=meet(p,7);go(m.x,m.z,7.500,.5)}
    else if(user){const l=hyp(I.x,I.z);if(l>.12){const q=Math.min(1,l);x=I.x/l;z=I.z/l;s=q*(has?(USER.ball+ab(p,'drib')*.07)*((p.team&&M.duo?M.duo.u.aim:M.st==='aim')?.75:1):USER.free);if(has){const v0=hyp(p.vx,p.vz),c=v0>2?(x*p.vx+z*p.vz)/v0:1;p.heavy=Math.min(1,(p.heavy||0)+Math.max(0,.9-c)*DEF.gain*dt);s*=1-sharp(teams[1][0],'cost')*p.heavy*(1-ab(p,'drib')*.05)}}else if(!own&&!M.shot&&chase[p.team]===p){const m=meet(p,7);go(m.x,m.z,7,.5)}
      if(own&&own.team!==p.team&&!own.gk&&own.safe<=0&&gap(p,own)<1.050&&Math.random()<1.900*(1+ab(p,'def')*.12)*grip(own)*dt){own.st='rest';own.t=.55;p.ready=.3;note(v=>v===p.team?'Du bröt!':'Tappad boll',1);sound('touch');give(p);continue}}
    else if(has)[x,z,s]=brain(p,dt);
    else{const poss=(own?own.team:M.recv?M.recv.team:M.touch)===p.team;
      if(!own&&!M.shot&&(chase[p.team]===p||M.long&&M.lob&&cover[p.team]===p)&&M.recv?.team!==p.team){const m=meet(p,L.run);go(m.x,m.z,L.run,.5)}
      else if(own&&own.team!==p.team&&chase[p.team]===p&&!own.gk){const gz=goalZ(own.team),g=hyp(own.x,gz-own.z)||1,q=gap(own,p),k=q>4?1.800:.7,t=clamp(q/9,.15,.9)*sharp(p,'lead');go(own.x-own.x/g*k+M.sx*t,own.z+(gz-own.z)/g*k+M.sz*t,L.run);tackle(p,own,q,L);if(M.own!==own)continue}
      else if(own&&own.team!==p.team&&cover[p.team]===p&&!own.gk){const gz=goalZ(own.team),g=hyp(own.x,gz-own.z)||1,k=g<50?sharp(p,'cover'):5,q=gap(own,p);go(own.x-own.x/g*k+M.sx*.4,own.z+(gz-own.z)/g*k+M.sz*.4,L.run);if(q<2.100)tackle(p,own,q,L);if(M.own!==own)continue}
      else{const h=spot(p,poss);if(!poss&&p.v<.3){const g=goalZ(1-p.team),s=g?-1:1,bd=Math.abs(B.z-g);if(bd>30)h.z=g+s*Math.max(Math.abs(h.z-g),Math.min(bd-(p.team&&!M.auto&&!M.duo?LINE[Math.round(M.level)]:15),p.team&&!M.auto&&!M.duo?38:44))} // backlinjen kliver upp
        if(!poss&&p.v<.5){const m=nearest(foes(p),h.x,h.z,o=>!o.gk);if(m&&hyp(m.x-h.x,m.z-h.z)<9){const gz=goalZ(1-p.team),g=hyp(m.x,gz-m.z)||1;h.x=mix(h.x,m.x-m.x/g*1.800,.6);const hz=h.z;h.z=mix(h.z,m.z+(gz-m.z)/g*1.800,.6);if(p.v<.3&&Math.abs(B.z-gz)>26){const s=gz?1:-1;h.z=Math.min(h.z*s,hz*s+.5)*s}}}go(h.x,h.z,L.run*(poss?.92:.88),4)}}
    if(p.st==='run'&&p.burst<=0)s*=(1+ab(p,'pace')*.027)*(1-TIRED.slow*fat(p));
    const k=ease(p.st==='lunge'?28:p.burst>0?16:s?8:6,dt);p.vx=mix(p.vx,x*s,k);p.vz=mix(p.vz,z*s,k);
    const v=hyp(p.vx,p.vz);if(on&&!p.gk){p.en=Math.max(0,p.en-(v/7)**1.600*TIRED.drain*dt);if(p.en<.12&&v>5.500&&!M.hurt&&!M.duo&&Math.random()<HURT.tired*dt)M.hurt=p}p.x+=p.vx*dt;p.z+=p.vz*dt;const m=own===p?.35:-2;p.x=clamp(p.x,-HW+m,HW-m);p.z=clamp(p.z,own===p&&!(Math.abs(p.x)<GW)?.4:.2,LEN-(own===p?.4:.2));
    if(p.kick<=0&&p.st!=='lunge'&&p.st!=='down'){let a=v>.7?Math.atan2(p.vx,p.vz):Math.atan2(B.x-p.x,B.z-p.z);if(own===p&&v<=.7)a=p.dir;if(p.trick==='spin'&&p.burst>0)a=p.dir;if(M.st==='goal'&&p===M.scorer)a=Math.atan2(M.cel.dx,M.cel.dz);const e=Math.atan2(Math.sin(a-p.dir),Math.cos(a-p.dir));p.dir+=e*ease(v>.7?12:5,dt)}
    if(p.st==='lunge')p.dir=Math.atan2(p.lx,p.lz)}
  // knuffa isär spelare
  for(let i=0;i<22;i++)for(let j=i+1;j<22;j++){const a=all[i],b=all[j],dx=a.x-b.x,dz=a.z-b.z;if(Math.abs(dx)<.62&&Math.abs(dz)<.62){const d=hyp(dx,dz);if(d<.62&&d>0&&!(a.safe>0)&&!(b.safe>0)){const k=(.62-d)*.5/d;a.x+=dx*k;a.z+=dz*k;b.x-=dx*k;b.z-=dz*k}}}
  // målvakten kan plocka bollen från fötterna
  if(live()&&M.own&&!M.own.gk&&!frozen()){const o=M.own,k=teams[1-o.team][0];if(k.st==='run'&&gap(k,o)<1.250){if(o.safe>0){k.st='beat';k.t=1.200;k.side=Math.sign(k.x-o.x)||1}else{if(M.st==='aim'){M.st='play';aimPtr=null}note('Målvakten tog den');give(k)}}}
  carry(dt);if(!M.own)roll2(dt);
  if(M.hurt&&(M.st==='play'||M.st==='aim')&&!M.shot&&!M.set)stopFor(M.hurt);
  if(on)tired()}
function tired(){const p=M.ctl;if(p&&!M.auto&&!M.bot&&!M.so&&p.en<.3&&!p.tip&&M.label<0&&left()>0){p.tip=true;note(`${nm(p.i)} är trött. Byt i ${M.duo?'menyn':'pausmenyn'}`,2.200)}}
function carry(dt){const p=M.own;if(!p)return;const ox=B.x,oz=B.z,v=hyp(p.vx,p.vz);
  if(p.gk){B.x=mix(B.x,p.x+Math.sin(p.dir)*.38,ease(18,dt));B.z=mix(B.z,p.z+Math.cos(p.dir)*.38,ease(18,dt));B.y=mix(B.y,1.150,ease(14,dt))}
  else{const f=.68+Math.max(0,Math.sin(p.h.ph*2))*.24*Math.min(1,v/5),k=ease(p.burst>0?26:15,dt);B.x=mix(B.x,p.x+Math.sin(p.dir)*f,k);B.z=mix(B.z,p.z+Math.cos(p.dir)*f,k);B.y=mix(B.y,BR,ease(12,dt));roll(B.x-ox,B.z-oz)}
  B.vx=p.vx;B.vz=p.vz;B.vy=0}
function roll2(dt){
  const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n,ox=B.x,oz=B.z;
  for(let i=0;i<n&&!M.own;i++){const pz=B.z;B.vy-=GRAV*h;B.x+=B.vx*h;B.y+=B.vy*h;B.z+=B.vz*h;
    if(B.y<BR){B.y=BR;if(B.vy<-1.200){B.vy*=-.5;B.vx*=.9;B.vz*=.9}else B.vy=0}
    if(B.y<BR+.05){const k=Math.exp(-SLIDE*h);B.vx*=k;B.vz*=k}
    if(M.st==='goal'){const g=M.goalTeam?LEN:0,o=g?1:-1;if((B.z-g)*o>1.850){B.z=g+o*1.850;if(Math.abs(B.vz)>3){G.net=1;G.nx=B.x*(g?-1:1);G.ny=B.y;M.net=g?net2:net;if(duo())M.duo.send({k:'net',x:B.x,y:B.y,g})}B.vz*=-.08;B.vx*=.2;B.vy*=.3}B.x=clamp(B.x,-GW+BR,GW-BR);if(B.y>GH-.2){B.y=GH-.2;B.vy=Math.min(0,B.vy)}continue}
    if(M.st!=='play'){if(Math.abs(B.x)>37||B.z<-5.500||B.z>110.500){B.vx*=-.2;B.vz*=-.2;B.x=clamp(B.x,-37,37);B.z=clamp(B.z,-5.500,110.500)}continue}
    // mål, stolpe eller utanför
    for(const g of[0,LEN])if((pz-g)*(B.z-g)<0||pz===g&&B.z!==g){const a=Math.abs(B.x),out=g?B.z>g:B.z<g;if(!out)continue;
      if(a<GW-.1&&B.y<GH-.1){goal(g?1:0);break}
      if(a<GW+.24&&B.y<GH+.26){B.z=g+(g?-.05:.05);B.vz*=-.45;if(a>GW-BR)B.vx=-B.vx*.5+Math.sign(B.x)*2;else B.vy=3;M.shot=null;M.recv=null;sound('post');G.shake=.3;note(()=>a>GW-BR?'Stolpen!':'Ribban!');break}}
    if(M.st!=='play')continue;
    if(Math.abs(B.x)>HW+BR||B.z<-BR||B.z>LEN+BR){outOfPlay();continue}
    // målvaktens räddning
    if(M.shot){const k=teams[1-M.shot.team][0];if((pz-k.z)*(B.z-k.z)<=0){const L=lvl(k.team),dx=B.x-k.x,s=Math.sign(dx)===k.side?1:.35,rx=.5+k.prog*1.150*s*L.pow*(1+ab(k,'reach')*.025),ry=1.250+k.prog*.25;
      if((dx/rx)**2+((B.y-.95)/ry)**2<1){G.shake=.15;sound('touch');if(Math.abs(dx)<.75&&Math.random()<.7){k.st='run';k.prog=0;give(k)}else{const o=goalZ(1-k.team)?-1:1;B.vz=o*(Math.random()<.45?rnd(-9,-4):rnd(4,9));B.vx=Math.sign(dx||1)*rnd(4,9);B.vy=rnd(1,4);M.shot=null;M.off=[];M.hit={by:k,p:M.kicker};M.kicker=k;M.kt=0;M.touch=k.team}note(v=>k.team!==v?'Räddning!':'Snyggt räddat!');break}}
      if(B.y<=BR+.02&&hyp(B.vx,B.vz)<6)M.shot=null}
    if(airborne()&&B.vy<0&&B.y>1.150&&B.y<2.650&&header())break;
    // vem når bollen?
    const v=hyp(B.vx,B.vz);let b=null,bd=9;for(const p of all){if(M.shot&&p.team===M.shot.team||M.so&&!p.gk||p.st==='down'||p.st==='rest'||p.st==='dive'||p.st==='read'||p===M.kicker&&M.kt<.45)continue;const d=hyp(p.x-B.x,p.z-B.z);if(d>1.300)continue;
      const r=M.shot?(p.gk?0:.4):p.gk?1.150:p===M.recv?1.150:v>14?.5:.85,y=p.gk?2.300:M.shot?1.750:p===M.recv?2.200:p.team===1&&!M.duo||isCtl(p)?1.900:1.500;if(d<r&&B.y<y&&d<bd){b=p;bd=d}}
    if(b){if(M.shot&&M.kt>.04){B.vx=rnd(-5,5);B.vz*=-.25;B.vy=rnd(1,4);M.shot=null;M.off=[];M.hit={by:b,p:M.kicker};M.kicker=b;M.kt=.1;M.touch=b.team;sound('touch');note(()=>'Täckt!',1)}else if(!M.shot)give(b)}
  }
  roll((B.x-ox)*.6,(B.z-oz)*.6);if(M.kt>5&&M.recv)M.recv=null;if(M.recv&&hyp(B.vx,B.vz)<1&&B.y<.3)M.recv=null}

// ---------- Rita ----------
function drawPlayer(p,dt){
  if(p.out){p.h.r.visible=false;return}const h=p.h,r=h.r,v=hyp(p.vx,p.vz);r.position.set(p.x,0,p.z);r.rotation.set(0,p.dir,0);
  const up=p.jump>0?Math.sin(clamp(p.jump/.45,0,1)*Math.PI):0;
  if(p.gk){const act=p.st==='dive',k=act&&!p.block?p.prog:0,b=p.st==='beat'?clamp(p.t/.4,0,1)*.9:0,has=M.own===p;pose(h,v,dt);if(b)r.rotation.z=-p.side*1.300*b;
    if(v<1){h.hip.position.y=.88;r.position.y-=.05*(1-k);h.hip.rotation.x=.25*(1-k);[-1,1].forEach((s,i)=>{h.legs[i][0].rotation.set(-.5*(1-k),0,s*.18);h.legs[i][1].rotation.x=.7*(1-k)+(s===p.side?.9*k:0);h.arms[i][0].rotation.set(mix(has?-1:-.6,-2.950,k),0,s*(has?-.12:mix(.75,.1,k)));h.arms[i][1].rotation.x=mix(has?-.5:-.7,-.05,k)})}else if(has)[0,1].forEach(i=>{h.arms[i][0].rotation.set(-1,0,0);h.arms[i][1].rotation.x=-.5});
    if(up&&!act){r.position.y+=.42*up;[-1,1].forEach((s,i)=>{h.arms[i][0].rotation.set(-2.900*up,0,s*.12);h.arms[i][1].rotation.x=-.1})}
    if(act)savePose(h,p,p.x,p.prog,p.t,goalZ(1-p.team)?-1:1);
    if(p.kick>0){if(!p.kk)h.strike(true);p.kk=true}else p.kk=false;return}
  pose(h,v,dt);
  if(p.burst>0){const k=1-p.burst/p.len,s=Math.sin(k*Math.PI);if(p.trick==='spin'){r.rotation.y+=p.side*k*Math.PI*2;h.arms[0][0].rotation.z=-.9*s;h.arms[1][0].rotation.z=.9*s}else if(p.trick==='step'){const w=Math.sin(k*Math.PI*2);h.legs[k<.5?0:1][0].rotation.set(-.8*s,0,(k<.5?-1:1)*.7*Math.abs(w));h.hip.rotation.z=w*.25;h.hip.rotation.x=.3}else r.rotation.z=(Math.cos(p.dir)*p.bx-Math.sin(p.dir)*p.bz)*-s*.45}
  if(p.push>0){const k=Math.sin(clamp(p.push/PUSH.time,0,1)*Math.PI),q=Math.cos(p.dir)*p.px-Math.sin(p.dir)*p.pz,w=Math.sin(p.dir)*p.px+Math.cos(p.dir)*p.pz;r.rotation.z-=q*k*.38;h.hip.rotation.x+=w*k*.35;const i=q<0?0:1;h.arms[i][0].rotation.set(-.35*k,0,(i?1:-1)*.18);h.arms[i][1].rotation.x=-1.500*k;h.arms[1-i][0].rotation.z=(i?-1:1)*.8*k}
  if(up){const k=clamp(1-p.jump/.45,0,1);r.position.y+=.4*up;h.hip.rotation.x=mix(-.28,.42,k)*up;h.head.rotation.x=mix(-.25,.35,k)*up;[-1,1].forEach((s,i)=>{h.arms[i][0].rotation.set(-.5*up,0,s*.75*up);h.arms[i][1].rotation.x=-.9*up;h.legs[i][0].rotation.x=mix(.35,-.15,k)*up*(i?1:.4);h.legs[i][1].rotation.x=.9*up*(i?1:.6)})}
  if(p.kick>0){if(!p.kk)h.strike(hyp(B.vx,B.vz)>17);p.kk=true}else p.kk=false;
  if(p.st==='wind'&&!p.sh){h.hip.rotation.x=-.25;h.legs[1][0].rotation.x=.8}
  if(p.st==='lunge'||p.st==='down'){const k=p.st==='down'?clamp(p.t/.35,0,1):clamp((CFG.lunge-p.t)/.12,0,1);slide(h,k)}
  if(M.st==='goal'&&p===M.scorer&&M.t>.4)return joy(h,r,v);if(M.st==='goal'&&p.team===M.goalTeam&&M.t>.4)if(v<1.500)h.cheer=true;else[-1,1].forEach((s,i)=>{h.arms[i][0].rotation.set(-2.750+Math.sin(time*9+p.i)*.2,0,s*.35);h.arms[i][1].rotation.x=-.1})}
const rc=$('radar').getContext('2d');
function radar(){const c=$('radar'),w=144,h=216;if(c.width!==w){c.width=w;c.height=h}rc.clearRect(0,0,w,h);rc.fillStyle='#22123ab3';rc.fillRect(0,0,w,h);rc.strokeStyle='#ffffff66';rc.lineWidth=2;rc.strokeRect(5,5,w-10,h-10);rc.beginPath();rc.moveTo(5,h/2);rc.lineTo(w-5,h/2);rc.stroke();
  const X=x=>5+(x+HW)/68*(w-10),Z=z=>5+z/LEN*(h-10);for(const p of all){if(p.out)continue;rc.fillStyle=p.team?M.foe.c:Team.kit()[0];rc.beginPath();if(p.star)for(let q=0;q<10;q++){const a=q*Math.PI/5,r=q%2?4:9;rc.lineTo(X(p.x)+Math.sin(a)*r,Z(p.z)-Math.cos(a)*r)}else rc.arc(X(p.x),Z(p.z),p===M.ctl?7:4.500,0,7);rc.fill();if(p===M.ctl){rc.strokeStyle='#fff';rc.lineWidth=3;rc.stroke()}}if(M.pa?.drag&&M.target){rc.strokeStyle='#fff';rc.lineWidth=2;rc.beginPath();rc.arc(X(M.target.x),Z(M.target.z),8,0,7);rc.stroke()}rc.fillStyle='#fff';rc.beginPath();rc.arc(X(B.x),Z(B.z),4,0,7);rc.fill()}
let tick=0;
// visar vem man siktar på: linje, landningsring vid inlägg och namnskylt
function aimShow(q,c){
  const e=$('to');line.visible=!!q;land.visible=landDot.visible=!!q?.free;e.hidden=!q;const L0=c.team===0&&crossSpot(c)?'Inlägg':'Lyft',b=$('lift');if(b.textContent!==L0)b.textContent=L0;
  const air=airborne(),ours=M.recv?.team===0,a=ours||M.own?.team===0,set=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s};set('shoot',air&&ours&&inBox(0,M.rx,M.rz)?'Nicka':'Skjut');set('feint',a?'Dribbla':air?'Nicka':M.own?.team===1&&!M.own.gk&&gap(c,M.own)<PUSH.near?'Knuffa':'Tackla');
  if(!q)return;const x=q.free?q.x:q.o.x,z=q.free?q.z:q.o.z,dx=x-c.x,dz=z-c.z,l=hyp(dx,dz)||1;line.position.set(c.x+dx/2,.022,c.z+dz/2);line.scale.set(.13,Math.max(.1,l-1.200),1);line.rotation.set(-Math.PI/2,Math.atan2(dx,dz),0);
  if(q.free){land.position.set(x,.034,z);landDot.position.set(x,.034,z)}
  const n=nm(q.o.i);if(e.textContent!==n)e.textContent=n}
function aimTag(){const e=$('to'),o=M.target;if(e.hidden||!o)return;vA.set(o.x,2.050,o.z).project(cam);const out=vA.z>=1,x=out?0:clamp(vA.x,-.82,.82),y=out?-.8:clamp(vA.y,-.8,.74);e.style.transform=`translate(${(x*.5+.5)*innerWidth}px,${(.5-y*.5)*innerHeight}px) translate(-50%,-100%)`}
// Matchkameran: fast blickriktning uppåt i planen, mjuka rörelser utan ryck, zoomar ut i stället för att vrida.
// Till sist flyttas den alltid så mycket som krävs för att bollen ska vara i bild.
const CAM={turn:.4,turnSpeed:.3,max:24,cross:1.05,crossWide:.7,crossSpeed:.95,def:1.1,defHigh:.8}; // def: hur långt bakom bollen kameran siktar i försvar, så att de egna försvararna syns. // cross: hur långt kameran vrids mot straffområdet vid inlägg, i stående och liggande läge
const C={x:0,z:52,d:8,vx:0,vz:0,vd:0,yv:0,back:1,def:0,fe:new THREE.Vector3(),fl:new THREE.Vector3(),cine:false,set:false,cross:0};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function damp(k,to,T,dt){const v='v'+k,w=2/T,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=C[k]-to,m=(C[v]+w*c)*dt;C[v]=(C[v]-w*m)*e;C[k]=to+(c+m)*e}
const soft=(v,a,b)=>v<a?v:a+(b-a)*Math.tanh((v-a)/(b-a));
// jämn bollposition för kameran: följer spelaren som har bollen, inte bollens småstudsar vid foten
const Q={x:0,z:0,rx:0,rz:0,own:null};
function calmBall(dt){const o=M.own,x=o?o.x:B.x,z=o?o.z:B.z;if(o!==Q.own){Q.own=o;Q.rx=Q.x-x;Q.rz=Q.z-z}if(M.snap||hyp(Q.rx,Q.rz)>4)Q.rx=Q.rz=0;const k=Math.exp(-5*dt);Q.rx*=k;Q.rz*=k;Q.x=x+Q.rx;Q.z=z+Q.rz}
function matchCam(dt,tall,asp){
  calmBall(dt);
  const c=M.ctl,own=M.own,ours=own?own.team===0:M.recv?M.recv.team===0:null,vf=tall?70:54,th=Math.tan(vf/2*Math.PI/180)*asp,cut=M.snap,foe=own?own.team===1:M.recv?M.recv.team===1:M.touch===1;
  C.def=cut?+foe:mix(C.def,+foe,ease(1.600,dt)); // 1 när motståndaren har bollen: längre bort, högre upp och före bollföraren
  // riktning: rakt fram, med en liten långsam vridning mot målet
  let off=0;const setPiece=waiting()&&own?.team===0,wing=own?.team===0&&!setPiece?crossing(own):!own&&ours&&M.lob&&C.cross>.3?C.cross:0,lim=tall?CAM.cross:CAM.crossWide;C.cross=cut?wing:mix(C.cross,wing,ease(3,dt));
  if(setPiece){off=wrap(Math.atan2(-B.x,-(B.z+(M.set==='corner'?-6:0)))-Math.PI);C.set=true;if(cut)M.yaw=Math.PI+off}
  else{if(C.set){C.set=false;if(Math.abs(wrap(M.yaw-Math.PI))>.5){M.yaw=Math.PI+Math.sign(wrap(M.yaw-Math.PI))*.3;M.snap=true}}
    if(own?.team===0)off=clamp(wrap(Math.atan2(-c.x,-(c.z+4))-Math.PI),-CAM.turn,CAM.turn)*clamp((60-c.z)/25,0,1);else if(ours)off=clamp(wrap(M.yaw-Math.PI),-CAM.turn,CAM.turn);
    if(own?.team===0&&wing)off=mix(off,clamp(wrap(Math.atan2(-own.x,9-own.z)-Math.PI),-lim,lim),wing);else if(wing)off=clamp(wrap(M.yaw-Math.PI),-lim,lim)}
  const quick=mix(CAM.turnSpeed,CAM.crossSpeed,Math.max(wing,clamp((Math.abs(wrap(M.yaw-Math.PI))-CAM.turn)/.3,0,1))),want=clamp(wrap(Math.PI+off-M.yaw)*mix(1.200,2,wing),-quick,quick);C.yv=mix(C.yv,want,ease(3,dt));if(!cut)M.yaw+=C.yv*dt;
  const fx=Math.sin(M.yaw),fz=Math.cos(M.yaw),rx=-fz,rz=fx;
  // fokus: spelaren med boll, bollen när den är på väg, annars mitt emellan bollen och din spelare
  const o=M.recv?.team===0?M.recv:c,k=own?.team===0?0:ours?.7:.45;let x=mix(o.x,Q.x,k),z=mix(o.z,Q.z,k);if(!own){x+=clamp(B.vx*.3,-6,6);z+=clamp(B.vz*.3,-6,6)}if(own?.team===1){x+=own.vx*.5;z+=own.vz*.6}z=mix(z,Math.max(z,Math.min(Q.z+CAM.def*C.d+(own?.team===1?Math.max(0,own.vz)*.8:0),Math.max(LEN-1,Q.z+1))),C.def);
  const sr=Math.abs((o.x-Q.x)*rx+(o.z-Q.z)*rz),sf=Math.abs((o.x-Q.x)*fx+(o.z-Q.z)*fz),base=mix(mix(tall?9.500:8,tall?14:12,C.cross),tall?13.500:12,C.def),top=mix(Q.z>88?16:tall?30:CAM.max,tall?19:16,C.def),D=clamp(Math.max(base,sr*.62/(th*.72)+sf*.25,base+sf*.5),base,top);
  if(M.snap){Object.assign(C,{x,z,d:D,vx:0,vz:0,vd:0,yv:0})}else if(dt>0){const T=ours?.62:.85;damp('x',x,T,dt);damp('z',z,T,dt);damp('d',D,.85,dt)}
  // garantin: bollen innanför säkerhetsramen. Mjuk gräns, så att kameran börjar följa med innan bollen når kanten
  const f=(Q.x-C.x)*fx+(Q.z-C.z)*fz,r=(Q.x-C.x)*rx+(Q.z-C.z)*rz,ff=f<0?-soft(-f,.04*C.d,mix(.32,.12,C.def)*C.d):soft(f,9,26),w=.78*th*(ff+C.d)*.96,rr=Math.sign(r)*soft(Math.abs(r),w*.3,w);
  const X=C.x+fx*(f-ff)+rx*(r-rr),Z=C.z+fz*(f-ff)+rz*(r-rr);
  const H=C.d*mix(.52,CAM.defHigh,C.def);l3.set(X+fx*C.d*.6,.6,Z+fz*C.d*.6);e3.set(X-fx*C.d,H+.2,Z-fz*C.d);
  const over=e3.z-118;if(over>0){e3.z=118;e3.y=Math.max(e3.y,5.500)}return vf}
function draw(dt){
  if(M.st==='off')return;if(M.rep)return drawReplay(dt);if(M.paused)dt=0;const sd=dt,c=M.ctl||all[9];
  for(const p of all)drawPlayer(p,sd);B.m.position.set(B.x,B.y,B.z);
  const fast=!M.own&&(M.shot||M.st==='goal'&&M.t<.6);if(fast){for(let i=trail.length-1;i>0;i--)trail[i].position.lerp(trail[i-1].position,.75);trail[0].position.copy(B.m.position)}else trail.forEach(t=>t.position.copy(B.m.position));trail.forEach(t=>t.visible=!!fast);
  const amp=G.net>.01&&M.net?G.net*.8*Math.abs(Math.cos(M.t*7)):0;if(amp)bulge(G.nx,G.ny,amp,M.net);if(dt>0&&!M.duo)record(sd,amp);
  ambience(dt);const on=live();
  ctlRing.visible=on&&M.st!=='aim';ctlRing.position.set(c.x,.025,c.z);
  passRing.visible=false;const q=on&&M.pa?.drag&&M.set!=='pen'&&M.set!=='kick'?pick(c,M.pa):null;aimShow(q,c);
  if(on&&(mine()||q)&&M.st!=='aim'&&M.set!=='pen'){if(q)M.target=q.o;else if(++tick%4===0||!M.target)M.target=userTarget(c,M.pa&&(M.pa.lob||now2()-M.pa.t0>220))?.o;if(M.target){passRing.visible=true;passRing.position.set(M.target.x,.03,M.target.z);const bad=M.set!=='corner'&&M.set!=='kast'&&isOff(M.target);passRing.material.color.copy(bad?RED:WHITE);if(bad&&M.label<0&&M.offTip!==M.target){M.offTip=M.target;note('Röd ring: offside',1.400)}}}else M.target=null;
  const w=M.own?.team===0&&teams[1].find(p=>p.st==='wind'||p.st==='lunge');warn.visible=!!w&&on;if(w)warn.position.set(w.x,.035,w.z);
  // kamera
  const asp=innerWidth/innerHeight,tall=asp<.8;let tf=tall?66:54,rate=6;
  const fx=Math.sin(M.yaw),fz=Math.cos(M.yaw),cine0=C.cine;C.cine=true;let snapped=false;
  if(M.st==='aim'){const gx=-c.x,gz=-c.z,l=hyp(gx,gz)||1;e3.set(c.x+gx/l*.1,1.680,c.z+gz/l*.1);l3.set(sight.ax*.3,1.250,0);const a=2*Math.atan(GW*1.300/Math.max(3,l));tf=clamp(2*Math.atan(Math.tan(a/2)/asp)*57.300,20,78);rate=13}
  else if(M.shot?.team===0||M.st==='goal'&&M.goalTeam===0&&M.t<1){const v=hyp(B.vx,B.vz)||1;if(M.shot){e3.set(B.x-B.vx/v*4.200,Math.max(1.100,B.y+.7),Math.max(3.500,B.z-B.vz/v*4.200));l3.set(B.x*.7,1.200,-1)}rate=9}
  else if(M.st==='goal'&&(M.goalTeam===0||M.t>1.200)){const s=M.scorer,q=M.cel;e3.set(q.cx,1.150,q.cz);l3.set(s.x,mix(1.250,q.kind===1?.95:1.200,clamp(M.t-2,0,1))+(tall?.1:.42),s.z);tf=clamp(2*Math.atan((tall?1.700:1.450)/Math.max(1,hyp(s.x-q.cx,s.z-q.cz)))*57.300,14,tall?60:50);rate=10;if(!M.cut){M.cut=true;M.snap=true}}
  else if(M.penCam&&(M.set==='pen'||M.shot||M.kt<.7||M.st==='dead')){e3.set(0,3.300,LEN+6);l3.set(0,.7,LEN-9);tf=tall?74:56;if(!cine0)M.snap=true}
  else{C.cine=false;M.penCam=false;if(cine0){C.back=0;C.fe.copy(eye3);C.fl.copy(look);Object.assign(C,{x:B.x,z:B.z+2,vx:0,vz:0,vd:0})}tf=matchCam(dt,tall,asp);if(M.snap)C.back=1}
  if(M.snap){eye3.copy(e3);look.copy(l3);fov=tf;M.snap=false}
  else if(!C.cine){C.back=Math.min(1,C.back+dt/.55);const k=C.back*C.back*(3-2*C.back);eye3.copy(C.fe).lerp(e3,k);look.copy(C.fl).lerp(l3,k)}
  else{eye3.lerp(e3,ease(rate,dt));look.lerp(l3,ease(rate*1.200,dt))}
  fov=mix(fov,tf,ease(6,dt));cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(eye3);if(G.shake>0&&!still&&M.st==='goal')cam.position.add(vA.set(rnd(-1,1),rnd(-1,1),0).multiplyScalar(G.shake*.06));cam.lookAt(look);
  if(M.st!=='aim'&&M.st!=='goal'&&M.st!=='full'&&M.st!=='half')for(let i=0;i<9;i++){cam.updateMatrixWorld();vA.set(B.x,B.y,B.z).project(cam);if(vA.z<1&&Math.abs(vA.x)<.9&&Math.abs(vA.y)<.9)break;look.lerp(vA.set(B.x,B.y,B.z),.2);cam.lookAt(look)} // sista skyddsnätet
  // spelarens namn ovanför huvudet
  const tg=$('tag');vA.set(c.x,2.050,c.z);cam.updateMatrixWorld();vA.project(cam);tg.hidden=!(on&&M.st==='play'&&vA.z<1&&Math.abs(vA.x)<.95&&Math.abs(vA.y)<.95&&!M.shot);
  if(!tg.hidden){const n=nm(c.i);if(tg.textContent!==n)tg.textContent=n;const e=Math.round(c.gk?100:c.en*100);if(tg.e!==e){tg.e=e;tg.style.setProperty('--e',e+'%');tg.style.setProperty('--ec',e>60?'#4fd66b':e>30?'#ffd21f':'#ff5a4f')}tg.classList.toggle('yel',c.yc>0);tg.style.transform=`translate(${(vA.x*.5+.5)*innerWidth}px,${(.5-vA.y*.5)*innerHeight}px) translate(-50%,-100%)`}
  aimTag();
  // motståndarens stjärna får en gul skylt när han har bollen eller är på väg att få den
  const sg=$('star'),so=on&&M.st==='play'&&[M.own,M.recv].find(p=>p?.star);sg.hidden=true;if(so){vA.set(so.x,2.050,so.z).project(cam);if(vA.z<1&&Math.abs(vA.x)<.95&&Math.abs(vA.y)<.95){sg.hidden=false;const n=`${so.star.name}, ${so.star.what}`;if(sg.textContent!==n)sg.textContent=n;sg.style.transform=`translate(${clamp((vA.x*.5+.5)*innerWidth,80,innerWidth-80)}px,${(.5-vA.y*.5)*innerHeight}px) translate(-50%,-100%)`}}
  // pil i kanten när din spelare är utanför bild
  const ar=$('me');cam.updateMatrixWorld();vA.set(c.x,.9,c.z).project(cam);const far=on&&M.st==='play'&&vA.z<1&&(Math.abs(vA.x)>1||Math.abs(vA.y)>1);ar.hidden=!far;
  if(far){const q=Math.max(Math.abs(vA.x)/.9,Math.abs(vA.y)/.62),px=vA.x/q,py=vA.y/q;ar.style.transform=`translate(${(px*.5+.5)*innerWidth}px,${(.5-py*.5)*innerHeight}px) rotate(${Math.atan2(-vA.y*innerHeight,vA.x*innerWidth)}rad)`}
  c.h.r.visible=!(M.st==='aim')||hyp(eye3.x-c.x,eye3.z-c.z)>1.500;all.forEach(p=>{if(p!==c)p.h.r.visible=!p.out&&!(M.st==='goal'&&M.cut&&p!==M.scorer&&hyp(p.x-eye3.x,p.z-eye3.z)<(p.team===M.goalTeam?2.600:hyp(M.scorer.x-eye3.x,M.scorer.z-eye3.z)+3))});
  aimer.visible=M.st==='aim';if(aimer.visible){const s=spread2(c);aimer.position.set(sight.ax,sight.ay,.05);aimer.children[0].scale.setScalar(Math.max(.1,s));aimer.children[1].scale.setScalar(.8);aimer.lookAt(cam.position)}
  sun.target.position.set(c.x+fx*4,0,c.z+fz*4);sun.position.copy(sun.target.position).add(vA.set(13,24,12));
  const s=Math.floor(M.clock/HALF*2700)+M.half*2700;$('clock').textContent=String(s/60|0).padStart(2,'0')+':'+String(s%60).padStart(2,'0');$('clock').className='';$('feint').classList.toggle('wait',mine()?c.wait>0:!airborne()&&c.ready>0);
  radar();if(M.st==='aim')FX.soft=.6;else if(M.cut)FX.soft=1;FX.focus=M.st==='aim'?hyp(c.x,c.z):M.st==='goal'&&M.cut?eye3.distanceTo(vA.set(M.scorer.x,1,M.scorer.z)):0;FX.draw(dt)}
// ---------- Målfirande ----------
function celebrate(s){s.h.sharpen(); // målskytten springer mot hörnflaggan, där kameran står
  const gz=goalZ(M.goalTeam),o=gz?-1:1;let x=(Math.sign(s.x)||1)*25-s.x,z=gz+o*7-s.z,l=hyp(x,z);if(l<6){x=-s.x;z=gz+o*24-s.z;l=hyp(x,z)||1}x/=l;z/=l;const run=Math.min(l,14);
  M.cel={kind:Math.random()*3|0,dx:x,dz:z,x:s.x+x*run,z:s.z+z*run};M.cel.cx=clamp(M.cel.x+x*4.300,-HW-1,HW+1);M.cel.cz=M.cel.z+z*4.300}
function joy(h,r,v,kind=M.cel.kind,t=M.t){const e=clamp((t-(kind===1?2:2.700))/.3,0,1),k=e*e*(3-2*e),w=Math.sin(time*7);
  if(kind===0){r.rotation.z=Math.sin(time*3)*.16*(1-k);[-1,1].forEach((s,i)=>{h.arms[i][0].rotation.set(0,0,s*(1.450+.05*w));h.arms[i][1].rotation.x=-.08});h.hip.rotation.x=mix(h.hip.rotation.x,-.1,k);h.head.rotation.x=mix(h.head.rotation.x,.02,k)} // flygplanet
  else if(kind===1){[-1,1].forEach((s,i)=>{h.arms[i][0].rotation.set(mix(-2.500,-.5,k),0,s*mix(.3,1.350,k));h.arms[i][1].rotation.x=mix(-.2,-.5,k);const[a,b]=h.legs[i];a.rotation.x=mix(a.rotation.x,.1,k);a.rotation.z=s*.12*k;b.rotation.x=mix(b.rotation.x,1.480,k)});r.position.y=-.41*k;h.hip.position.y=mix(h.hip.position.y,.92,k);h.hip.rotation.set(mix(h.hip.rotation.x,-.22,k),0,0);h.head.rotation.set(mix(h.head.rotation.x,-.16,k),0,0)} // knäglidning
  else{const j=Math.max(0,Math.sin((t-2.700)*6.500))*k;r.position.y=j*.42;h.arms[1][0].rotation.set(mix(-2.700,-1.500-j*1.500,k),0,.12);h.arms[1][1].rotation.x=mix(-.15,-1.900+j*1.800,k);h.arms[0][0].rotation.set(-.3,0,-.35);h.arms[0][1].rotation.x=-1.500;if(k)[0,1].forEach(i=>{h.legs[i][1].rotation.x+=j*(i?1.300:.6);h.legs[i][0].rotation.x-=j*(i?.7:0)})}} // knytnäven i luften

// ---------- Repris: de senaste sekunderna sparas led för led och spelas upp från nya vinklar ----------
const ROW=9+22*43,REC={N:380,w:0,n:0,t:0,last:0,strike:0,goal:0,v:0,d:0,by:null,own:false};let film=null;
const joints=p=>{if(p.eh!==p.h){const h=p.h;p.eh=h;p.eu=[h.r.rotation,h.hip.rotation,h.head.rotation,...h.legs.flat().map(b=>b.rotation),...h.arms.flat().map(b=>b.rotation),h.s1]}return p.eu};
function record(dt,amp){
  REC.t+=dt;if(M.st==='goal'&&REC.t>REC.goal+.9||M.st!=='play'&&M.st!=='aim'&&M.st!=='goal'||REC.n&&REC.t-REC.last<.0125)return;
  film=film||new Float32Array(ROW*REC.N);let i=REC.w*ROW;const a=film,q=B.m.quaternion;a[i++]=REC.t;a[i++]=B.x;a[i++]=B.y;a[i++]=B.z;a[i++]=q.x;a[i++]=q.y;a[i++]=q.z;a[i++]=q.w;a[i++]=amp;
  for(const p of all){const h=p.h,s=h.r.position,z=h.s2;REAL.settle(h);a[i++]=s.x;a[i++]=s.y;a[i++]=s.z;a[i++]=h.hip.position.y;for(const e of joints(p)){a[i++]=e.x;a[i++]=e.y;a[i++]=e.z}a[i++]=z.x;a[i++]=z.y;a[i++]=z.z}
  REC.last=REC.t;REC.w=(REC.w+1)%REC.N;REC.n=Math.min(REC.N,REC.n+1)}
const row=k=>((REC.w-REC.n+k+REC.N*2)%REC.N)*ROW,qB=new THREE.Quaternion(),ball={x:0,y:0,z:0};
function showFrame(t){let k=0,n=REC.n-1;while(k<n-1&&film[row(k+1)]<t)k++;let i=row(k),j=row(k+1);const a=film,f=clamp((t-a[i])/(a[j]-a[i]||1),0,1),v=()=>mix(a[i++],a[j++],f),ang=()=>{const x=a[i++];let d=a[j++]-x;d-=Math.round(d/6.28319)*6.28319;return x+d*f};
  i++;j++;ball.x=v();ball.y=v();ball.z=v();B.m.position.set(ball.x,ball.y,ball.z);B.m.quaternion.fromArray(a,i);qB.fromArray(a,j);B.m.quaternion.slerp(qB,f);i+=4;j+=4;const amp=v();if(M.net)bulge(G.nx,G.ny,amp,M.net);
  for(const p of all){const h=p.h;h.r.position.set(v(),v(),v());h.hip.position.y=v();for(const e of joints(p))e.set(ang(),ang(),ang());const n=f<.5?i:j;h.s2.set(a[n],a[n+1],a[n+2]);i+=3;j+=3;h.replay=true}}
function wipe(fn){M.sw={t:.3,fn};const w=$('wipe');w.style.setProperty('--c',M.goalTeam?M.foe.c:Team.kit()[0]);w.classList.remove('go');void w.offsetWidth;w.classList.add('go')}
function startReplay(){
  const t0=film[row(0)],g=REC.goal;let s=REC.strike;if(s<t0||g-s>2.200)s=Math.max(t0,g-.9);
  const list=[{cam:0,from:s-1.300,to:g+.3,rate:.62}];if(!M.goalTeam)list.push({cam:1,from:s-.12,to:g+.75,rate:.34});list.forEach(c=>c.from=Math.max(t0+.02,c.from));
  M.rep={k:0,list,s,t:list[0].from,cut:true,kick:false};say('');M.label=0;cp.forEach(c=>c.y=-9);$('radar').hidden=$('pause').hidden=true;
  const n=M.goalTeam?fn(M.scorer.i):nm(M.scorer.i),fact=!REC.own&&REC.by===M.scorer?`, ${Math.round(REC.v*3.600)} km/h från ${Math.max(1,Math.round(REC.d))} meter`:'';
  $('repTxt').textContent=REC.own?'Självmål':n+fact;$('repTip').textContent=touch?'Tryck för att hoppa över':'Klicka för att hoppa över';$('rep').hidden=false}
function endReplay(){if(!M.rep)return;M.rep=null;REC.n=0;$('rep').hidden=true;$('radar').hidden=$('pause').hidden=false;M.snap=true}
function skip(){if(!M.rep)return false;if(!M.sw)wipe(()=>kickoff(1-M.goalTeam));return true}
function replayStep(real){const r=M.rep,c=r.list[r.k];r.t+=real*c.rate*(Math.abs(r.t-r.s)<.1?.5:1);
  if(!r.kick&&r.t>r.s){r.kick=true;sound('kick')}if(!r.roar&&r.t>REC.goal){r.roar=true;if(!M.goalTeam)G.cheer=Math.max(G.cheer,.8)}
  if(r.t>c.to&&!M.sw)wipe(r.k+1<r.list.length?()=>{r.k++;Object.assign(r,{t:r.list[r.k].from,cut:true,kick:false,roar:false})}:()=>kickoff(1-M.goalTeam))}
function drawReplay(dt){
  const r=M.rep,c=r.list[r.k],gz=goalZ(M.goalTeam),o=gz?-1:1,asp=innerWidth/innerHeight,tall=asp<.8;showFrame(Math.min(r.t,film[row(REC.n-1)]));ambience(dt);
  for(const m of[ctlRing,passRing,warn,aimer,land,landDot,line])m.visible=false;$('to').hidden=true;trail.forEach(m=>m.visible=false);$('tag').hidden=$('star').hidden=$('me').hidden=true;let tf,near=1.700;
  if(c.cam===0){ // låg kamera vid sidan, följer bollen fram till nätet
    if(r.cut)r.side=Math.abs(ball.x)>14?-Math.sign(ball.x):ball.x>0?1:-1;const s=r.side,z=(ball.z-gz)*o;e3.set(ball.x+s*(tall?8.500:7),1.500,gz+o*Math.max(2.200,z+2.800));l3.set(ball.x,Math.max(.9,ball.y*.7),gz+o*Math.max(-.6,z-mix(tall?-1.600:-.6,1.300,clamp((r.t-r.s)/.4,0,1))));tf=tall?60:42;near=2.600}
  else{const s=ball.x>0?-1:1;if(r.cut)r.side=s;e3.set(r.side*1.500,1.550,gz-o*4.700);l3.set(ball.x,mix(ball.y,1,.45),ball.z);tf=clamp(2*Math.atan((tall?3.600:2.300)/Math.max(1,e3.distanceTo(l3)))*57.300,16,tall?72:58)} // bakom nätet
  if(r.cut){eye3.copy(e3);look.copy(l3);fov=tf;r.cut=false}else{eye3.lerp(e3,ease(c.cam?6:3.500,dt));look.lerp(l3,ease(c.cam?9:7,dt));fov=mix(fov,tf,ease(5,dt))}
  cam.fov=fov;cam.updateProjectionMatrix();cam.position.copy(eye3);cam.lookAt(look);for(let i=0;i<9;i++){cam.updateMatrixWorld();vA.copy(B.m.position).project(cam);if(vA.z<1&&Math.abs(vA.x)<.86&&Math.abs(vA.y)<.8)break;look.lerp(B.m.position,.2);cam.lookAt(look)}all.forEach(p=>p.h.r.visible=!p.out&&hyp(p.h.r.position.x-eye3.x,p.h.r.position.z-eye3.z)>near);
  sun.target.position.set(ball.x,0,ball.z+o*3);sun.position.copy(sun.target.position).add(vA.set(13,24,12));FX.soft=.55;FX.focus=eye3.distanceTo(B.m.position);FX.draw(dt)}
// spaken räknas i förhållande till kameran
// medan man håller samma riktning springer spelaren rakt fram även om kameran vrids. Ändrar man riktning gäller den nya bilden.
const ST={yaw:Math.PI,at:null,turn:false};
function steer2(dt){const[x,y]=wish();if(hyp(x,y)<.12||M.snap){ST.yaw=M.yaw;ST.at=null}else{const a=Math.atan2(y,x);if(ST.at===null){ST.at=a;ST.yaw=M.yaw;ST.turn=false}if(Math.abs(wrap(a-ST.at))>.35)ST.turn=true;if(ST.turn){ST.at=a;ST.yaw+=wrap(M.yaw-ST.yaw)*ease(9,dt);if(Math.abs(wrap(M.yaw-ST.yaw))<.04)ST.turn=false}}
  const fx=Math.sin(ST.yaw),fz=Math.cos(ST.yaw);inp.x=fx*-y-fz*x;inp.z=fz*-y+fx*x}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
return{TIRED,HURT,left,changes,subIn,subFoe,subBtn,tired,swapFoe,stopFor,judge,sendOff,aftermath,nm,man,solhamn:()=>League.strip(SOL,Team.mainly()),starsOf,enter,leave,skip,REC,joy,step:dt=>{if(live()&&!M.auto&&!M.bot)steer2(dt);if(M.duo?.guest)return Online.step(dt);step2(dt);if(M.duo)Online.tick(dt)},remote,second,SETAIM,kit:{ab,score,party,carry,USER,DEF,pace:p=>(1+ab(p,'pace')*.027)*(1-TIRED.slow*fat(p))},draw,buttons,live,aim,shoot:shoot2,passDown,passUp,passMove,passStop,pick,trick,pause,sight,DUEL,aiming:()=>MODE==='match'&&M.st==='aim',M,teams,all,skill,shotAt,passTo,best,C,offLine,isOff,freeKick,penalty,shootout,foul,kickoff,whistleOff}
})();
