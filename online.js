// Match mot en kompis över nätet. Den som skapar matchen är värd: hans enhet räknar ut allt, precis som en vanlig match.
// Gästen skickar sin styrning och får tillbaka var alla är, 20 gånger i sekunden. Gästens värld är vänd ett halvt varv,
// så att båda ser sig själva som lag 0 som anfaller uppåt. Servern skickar bara vidare och sparar inget.
const Online=(()=>{
// ---------- Inställningar att skruva på ----------
const SERVER='wss://sista-minuten.fotbollskompis.workers.dev'; // servern hos Cloudflare, koden ligger i mappen server
const VERSION=3,RATE=.05,AZ='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // VERSION: höj när meddelandena ändras
const NET={min:45,max:260,fix:.15,jump:3.5}; // gästens bild ligger så många ms efter, och hur fort den egna spelaren rättas mot värden
const server=/^(localhost|127\.0\.0\.1|vidar123456789\.github\.io)$/.test(location.hostname)?SERVER:''; // servern släpper bara in de här sidorna, på andra göms knappen
const X=Match,M=X.M,all=X.all,hyp=Math.hypot,now=()=>performance.now(),num=(v,a,b)=>clamp(+v||0,a,b),clean=(s,n)=>String(s??'').replace(/[^\p{L}\p{N} .'-]/gu,'').trim().slice(0,n);
let ws=null,role='',code='',me='',foe=null,phase='',tries=0,seq=0,T0=0,heard=0,ended=false,eq=false,rdy=0,rdyT=0,nLag=0; // eq: lika bra lag, värden väljer. rdy: vilka som är redo för andra halvlek. nLag: så många byten har gästen gjort

// ---------- Lagen ----------
// Det som skickas om laget: formation och de elva i startelvan som [nummer, position, nivåer]. Numret ger utseendet.
const squad=()=>{const e=Subs.eleven(false);return{names:e.map(c=>c.n),fo:Team.data.fo,p:e.map(c=>[c.id,c.pos,...c.lv])}};
// Allt från kompisen kontrolleras, så att ett trasigt meddelande aldrig ger omöjliga spelare
const whole=(v,a,b,d)=>Number.isFinite(v)?clamp(Math.round(v),a,b):d;
const card=(a,i)=>({id:whole(a[0],0,2e9,i),pos:i?whole(a[1],1,7,Team.FORMS[0].at[i]):0,lv:[...Array(i?5:3)].map((_,j)=>whole(a[2+j],1,10,3))});
const read=m=>({fo:whole(m.fo,0,Team.FORMS.length-1,0),sq:[...Array(11)].map((_,i)=>card(Array.isArray(m.p?.[i])?m.p[i]:[],i))});
// Byten skickas som {i: plats, p: kortet, n: namn}. Gästen skickar sina val, värden gör bytena och skickar hela listan över gjorda byten.
const wire=q=>({t:q.t,i:q.i,p:[q.c.id,q.c.pos,...q.c.lv],n:q.c.n}),unwire=l=>(Array.isArray(l)?l.slice(0,10):[]).filter(q=>Number.isInteger(q?.i)&&q.i>=0&&q.i<11&&Array.isArray(q.p)&&Number.isFinite(q.p[0])).map(q=>({t:q.t?1:0,i:q.i,c:{...card(q.p,q.i),n:clean(q.n,12)||'Avbytare'}}));
const plan=()=>put({k:'byt',l:M.plan.map(wire)}),lag=quiet=>M.duo.send({k:'lag',q:quiet?1:0,l:M.duo.done.map(wire)});
function swaps(e){const l=unwire(e.l);for(const q of l.slice(nLag)){if(q.t){const c=[...M.plan.map(x=>x.c),...Team.data.cards,...Subs.JUNIOR].find(c=>c.id===q.c.id)||{r:0,g:0,f:0,...q.c};X.subIn(q.i,c);M.plan=M.plan.filter(x=>x.i!==q.i&&x.c.id!==c.id)}else X.subFoe(q.i,q.c)}nLag=Math.max(nLag,l.length);if(e.q)$('byt').textContent='';Subs.redraw()}
const rate=t=>Team.teamRate({fo:t.fo,po:t.sq.map(c=>c.pos),lv:t.sq.map(c=>c.lv)}),same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();

// ---------- Uppkoppling ----------
const pick5=()=>[...crypto.getRandomValues(new Uint8Array(5))].map(b=>AZ[b%AZ.length]).join('');
const put=o=>{if(ws?.readyState===1)ws.send(typeof o==='string'||ArrayBuffer.isView(o)?o:JSON.stringify(o))};
const tell=(t,bad)=>{$('onMsg').textContent=t;$('onMsg').classList.toggle('bad',!!bad)};
function connect(){const s=ws=new WebSocket(`${server}/rum/${code}?roll=${role==='host'?'vard':'gast'}&id=${me}`);s.binaryType='arraybuffer';
  s.onopen=()=>{if(s===ws&&role==='host'&&phase==='code')ui()};
  s.onmessage=e=>{if(s!==ws)return;heard=now();if(typeof e.data!=='string')return role==='host'?input(new Int16Array(e.data)):snap(new Int16Array(e.data));let m;try{m=JSON.parse(e.data)}catch{return}if(m&&typeof m==='object')got(m)};
  s.onclose=e=>{if(s!==ws)return;ws=null;
    if(e.code===4409&&role==='host'&&phase==='code'){code=pick5();return connect()} // koden var upptagen
    if(phase==='code'||phase==='join'){const t=e.code===4404?'Ingen match med den koden. Kolla att kompisen har kvar sin skärm öppen.':e.code===4409?'Matchen är redan full.':'Servern svarar inte. Kontrollera nätet och försök igen.';phase='';ui();return tell(t,true)}
    if(phase!=='play')return;
    if(e.code===4409||++tries>8)return lost('Kontakten med matchen bröts.');say('Tappade kontakten, försöker igen');M.label=9;setTimeout(()=>{if(!ws&&phase==='play')connect()},e.code===4404?2500:1200)}}
function close(){const s=ws;ws=null;phase='';if(s){try{if(s.readyState===1)s.send('{"k":"bye"}');s.close()}catch{}}}
function lost(t){if(ended)return;ended=true;Subs.shut();aimPtr=null;stick(null);if(M.st!=='off')M.st='full';X.buttons();openPanel({head:'Matchen är slut',txt:t,a:'Till menyn',af:mainMenu});close()}
function got(m){const k=m.k;
  if(k==='_in'){tries=0;put({k:'hej',v:VERSION,n:Team.data.name,kit:Shirt.code(Team.suit()),...squad(),eq,touch})}
  else if(k==='_ut'){if(phase==='play'&&role==='host'&&!ended){off(true);say(`${foe.n} tappade kontakten. Datorn spelar vidare`);M.label=4}}
  else if(k==='hej'){if(m.v!==VERSION){tell('Ni har olika versioner av spelet. Stäng och öppna appen på båda telefonerna.',true);phase='';close();return ui()}
    if(role==='guest')eq=!!m.eq;const kit=Shirt.read(m.kit)||Team.suit(),n0=clean(m.n,16),twin=same(n0,clean(Team.data.name,16)),n=twin||!n0?'Kompisen':n0;foe={id:0,n,me:twin?'Kompisen':Team.data.name,kit,...read(m),c:kit.shirt,c2:kit.c2,pat:kit.pat,col:kit.col,names:[...Array(11)].map((_,i)=>clean(m.names?.[i],12)||'Spelare '+(i+1)),touch:!!m.touch};
    if(role==='host'){if(phase==='play'&&!ended){off(false);M.duo.touch=foe.touch;put({k:'start',half:M.half});lag(true);if(M.st==='half'||M.st==='full')report()}else start()}}
  else if(k==='bye')lost(`${foe?.n||'Kompisen'} lämnade matchen.`);
  else if(role==='host'){if(phase!=='play'||!M.duo)return;if(k==='c'){aimIn(m);X.remote({c:String(m.c),lob:!!m.lob,i:num(m.i??-1,-1,10)|0,x:num(m.x,-22,22),z:num(m.z,0,LEN),free:!!m.free,ax:num(m.ax,-5.5,5.5),ay:num(m.ay,.2,4),t:num(m.t,0,4),tap:!!m.tap})}
    else if(k==='byt'){M.duo.plan=unwire(m.l).slice(0,5);if(M.set&&M.st==='play'){X.changes();X.buttons()}}
    else if(k==='next')next(2,!!m.pen)}
  else if(k==='start'){if(foe){const keep=m.half!=null&&phase==='play'?M.plan:[];start();M.plan=keep;if(keep.length)plan()}} // half finns med när man kommer tillbaka efter ett avbrott
  else if(k==='go'){Subs.shut();$('panel').hidden=true}
  else if(k==='rdy')ready();
  else if(k==='end')ending(m);
  else if(typeof m.T==='number'&&(EV.length<60||k==='lag'))EV.push(m)}

// ---------- Start, halvtid och slut ----------
function start(){Subs.shut();phase='play';ended=false;heard=now();$('on').hidden=true;document.activeElement?.blur?.();reset();
  const host=role==='host';X.enter({level:.4,club:foe,duo:host?{host:true,eq,me:foe.me,plan:[],done:[],flip:false,touch:foe.touch,u:{ctl:null,swap:0,volley:0,head:0,wantPass:0,queue:null,pa:null,inp:{x:0,z:0},aim:false,off:false},send:m=>put({...m,T:Math.round(now()-T0)})}:{guest:true,eq}});
  if(host)put({k:'start'})}
const stat=v=>{const a=M.stats,o=1-v,s=a.poss[0]+a.poss[1]||1;return`Skott ${a.shots[v]}–${a.shots[o]}. Bollinnehav ${Math.round(a.poss[v]/s*100)} %. Offside ${M.calls.off[v]}–${M.calls.off[o]}. Regelbrott ${M.calls.foul[v]}–${M.calls.foul[o]}.`};
function report(){const q=M.so?.s,m={k:'end',full:M.st==='full',s:[M.score[1],M.score[0]],so:q&&[q[1],q[0]],txt:stat(1)};rdy=0;put(m);ending({full:m.full,s:[...M.score],so:q&&[...q],txt:stat(0)})}
function ending(m){const[a,b]=[0,1].map(i=>num(m.s?.[i],0,99)),full=!!m.full,txt=String(m.txt||'').slice(0,160),so=full&&Array.isArray(m.so)?[0,1].map(i=>num(m.so[i],0,99)):null,tie=full&&a===b&&!so,won=a>b||!!so&&so[0]>so[1];Subs.shut();aimPtr=null;stick(null);if(role==='guest'){for(const e of EV)if(e.k==='lag')swaps(e);EV.length=0;M.set=null;M.penCam=false;if(so&&M.so)M.so.s=[...so];M.st=full?'full':'half';M.score[0]=a;M.score[1]=b;X.kit.score();sound('whistle')}X.buttons();if(full&&won){G.cheer=1;X.kit.party(M.ctl)}
  const go=pen=>{if(role==='host')next(1,pen);else put({k:'next',pen});if(M.st===(full?'full':'half')&&!$('panel').hidden)$('info').textContent=full?'Startar …':`Väntar på ${foe.n} …`};
  openPanel({head:!full?'Halvtid':so?won?'Seger på straffar!':'Förlust på straffar':won?'Seger!':tie?'Oavgjort':'Förlust',txt:`${a}–${b} mot ${foe.n}${so?`, ${so.join('–')} på straffar`:''}. ${txt}`,a:!full?'Andra halvlek':tie?'Avgör på straffar':'Spela igen',af:()=>go(tie),b:full?'Meny':'Lämna matchen',bf:mainMenu,...(!full?X.subBtn():tie?{c:'Spela igen',cf:()=>go(false)}:{})})}
// andra halvlek börjar när båda är redo, eller 20 sekunder efter den första, så att den andra hinner göra sina byten
const READY=20,ready=()=>{if(M.st==='half')$('info').textContent=`${foe.n} är redo. Andra halvlek börjar inom ${READY} sekunder.`};
function second(){rdy=0;Subs.shut();X.second();put({k:'go'})}
function next(who,pen){if(ended)return;if(M.st==='half'){if(!rdy)rdyT=now();const was=rdy;rdy|=who;if(rdy===3||M.duo.u.off)second();else if(rdy!==was)who===1?put({k:'rdy'}):ready()}
  else if(M.st==='full'){if(pen&&!M.so&&M.score[0]===M.score[1]){X.shootout();put({k:'go'})}else start()}}
function menu(){aimPtr=null;stick(null);if(M.st==='aim')M.st='play';openPanel({head:'Meny',txt:`${eq?'Lika bra lag.':`${Team.data.name} ${rate({fo:Team.data.fo,sq:M.sq})} mot ${foe.n} ${rate(M.foe)}.`} Matchen fortsätter medan du är här.`,a:'Spela vidare',af:()=>$('panel').hidden=true,b:'Lämna matchen',bf:mainMenu,...(M.so?{}:X.subBtn())})}

// ---------- Värden ----------
let acc=0,ackN=0,ackT=0;
function off(on){const u=M.duo?.u;if(!u)return;u.off=on;if(on){u.inp.x=u.inp.z=0;u.aim=false}}
const aimIn=m=>{const u=M.duo.u;if(u.off)off(false);u.inp.x=-num(m.ix,-1.5,1.5);u.inp.z=-num(m.iz,-1.5,1.5)};
function input(a){if(!M.duo?.u||a[0]!==9||a.length<5)return;aimIn({ix:a[2]/1000,iz:a[3]/1000});M.duo.u.aim=!!a[4];ackN=a[1];ackT=now()}
const ST=['off','play','aim','dead','goal','half','full'],SET=[null,'kast','corner','in','kick','free','pen'],PS=['run','wind','lunge','rest','down','dive','read','beat'],TR=['','step','cut','spin'];
const EX=[['t',1000],['prog',1000],['hx',200],['hy',200],['burst',1000],['len',1000],['bx',1000],['bz',1000],['jump',1000],['push',1000],['px',1000],['pz',1000],['kick',1000],['lx',1000],['lz',1000],['th',1000]],HEAD=60;
const wr=a=>Math.atan2(Math.sin(a),Math.cos(a)),ix=p=>p?all.indexOf(p):-1;
function pack(){const a=[],w=(v,k=1)=>a.push(clamp(Math.round((v||0)*k),-32767,32767)),t=Math.round(now()-T0),c=M.duo.u.ctl,q=M.cel||{};
  w(7);w(seq=(seq+1)&32767);w(t&32767);w(t>>15);w(ackN);w(Math.min(9999,now()-ackT));w(ST.indexOf(M.st));w(SET.indexOf(M.set));w(ix(M.own));w(ix(c));w(ix(M.recv));w((M.lob?1:0)|(M.shot?2:0)|(M.shot?.team?4:0)|($('fade').classList.contains('on')?8:0)|(M.touch?16:0));
  w(M.score[0]);w(M.score[1]);w(M.clock,100);w(M.half);w(Math.min(300,M.t),100);w(Math.min(300,M.kt),100);w(B.x,200);w(B.y,200);w(B.z,200);w(B.vx,200);w(B.vy,200);w(B.vz,200);w(M.rx,200);w(M.rz,200);w(M.goalTeam);w(ix(M.scorer));w(q.kind);w(q.dx,1000);w(q.dz,1000);w(q.x,200);w(q.z,200);w(q.cx,200);w(q.cz,200);w(ix(M.mate));w(c?.wait,1000);w(c?.ready,1000);w(c?.en,1000);w(c?.heavy,1000);for(const p of X.teams[1])w(p.en,1000);const o=M.so;w(o?1:0);if(o){w(o.s[1]);w(o.s[0]);w(o.k[1]);w(o.k[0]);w(1-o.turn)}while(a.length<HEAD)a.push(0);
  for(const p of all){const e=p.st!=='run'||p.burst>0||p.jump>0||p.push>0||p.kick>0;w(p.x,200);w(p.z,200);w(p.vx,200);w(p.vz,200);w(wr(p.dir),5000);w(PS.indexOf(p.st)|TR.indexOf(p.trick||'')<<3|(p.side>0?32:0)|(p.sh?64:0)|(p.block?128:0)|(e?256:0));if(e)for(const[k,s]of EX)w(p[k],s)}
  return new Int16Array(a)}
function tick(dt){if(phase!=='play'||!M.duo)return;if(M.st==='half'&&rdy&&(M.duo.u.off||now()-rdyT>READY*1000))second();if(!M.duo.u.off&&now()-heard>3000&&M.st!=='half'&&M.st!=='full'){off(true);say(`${foe.n} svarar inte. Datorn spelar vidare`);M.label=4}
  acc+=dt;if(acc<(M.st==='half'||M.st==='full'?.5:RATE))return;acc=Math.min(acc-RATE,RATE);if(ws?.readyState===1&&ws.bufferedAmount<12000)put(pack())}

// ---------- Gästen ----------
const EV=[];let S=[],shift=0,jit=0,last=null,key='',Pd=null,Old=null,hist=[],sent=[],sendT=0,lx=0,lz=0,la=0,O={x:0,z:0},OB={x:0,y:0,z:0},Bv={x:0,y:0,z:0},nIn=0;
function reset(){T0=now()-1000;seq=ackN=acc=0;ackT=now();EV.length=0;S=[];last=null;key='';Pd=Old=null;hist=[];sent=[];O={x:0,z:0};OB={x:0,y:0,z:0};jit=0;nIn=0;nLag=0}
const G2=i=>i<0?-1:i<11?i+11:i-11; // spelarnas nummer i gästens värld
function snap(a){if(phase!=='play'||a[0]!==7||a.length<HEAD+22*6)return;let i=1;const r=(k=1)=>a[i++]/k,s={};r();s.T=r()+a[i++]*32768;s.ack=r();s.age=r();s.st=ST[r()]||'play';s.set=SET[r()]||null;s.own=G2(r());s.ctl=G2(r());s.recv=G2(r());const f=r();s.lob=!!(f&1);s.shot=f&2?{team:f&4?0:1}:null;s.fade=!!(f&8);s.touch=f&16?0:1;
  s.b=r();s.a=r();s.clock=r(100);s.half=r();s.t=r(100);s.kt=r(100);s.x=-r(200);s.y=r(200);s.z=LEN-r(200);s.vx=-r(200);s.vy=r(200);s.vz=-r(200);s.rx=-r(200);s.rz=LEN-r(200);s.gt=1-r();s.sc=G2(r());s.cel={kind:r(),dx:-r(1000),dz:-r(1000),x:-r(200),z:LEN-r(200),cx:-r(200),cz:LEN-r(200)};s.mate=G2(r());s.wait=r(1000);s.ready=r(1000);s.en=r(1000);s.heavy=r(1000);s.ork=[...Array(11)].map(()=>r(1000));s.so=r()?{s:[r(),r()],k:[r(),r()],turn:r()}:null;i=HEAD;s.P=[];
  for(let n=0;n<22;n++){const p={x:-r(200),z:LEN-r(200),vx:-r(200),vz:-r(200),dir:wr(r(5000)+Math.PI)},b=r();p.st=PS[b&7];p.trick=TR[b>>3&3];p.side=b&32?1:-1;p.sh=!!(b&64);p.block=!!(b&128);if(n%11===0)p.side=-p.side;
    if(b&256){for(const[k,z]of EX)p[k]=r(z);for(const k of['hx','bx','bz','px','pz','lx','lz'])p[k]=-p[k]}else for(const[k]of EX)p[k]=0;s.P[G2(n)]=p}
  if(S.length&&s.T<=S.at(-1).T)return;
  const d=now()-s.T;if(!S.length)shift=d;else{shift=d<shift?d:shift+(d-shift)*.004;jit=Math.max(jit*.985,d-shift)}S.push(s);if(S.length>40)S.shift();fix(s)}
// jämför var värden hade min spelare med var jag trodde att han var när jag skickade samma styrning
function fix(s){if(!Pd||Pd.i!==s.ctl)return;const n=sent[s.ack&255];if(!n||n.n!==s.ack)return;const t=n.t+s.age;let h=null;for(let k=hist.length-1;k>=0;k--)if(hist[k].t<=t){h=hist[k];break}if(!h)return;
  const p=s.P[s.ctl];let ex=p.x-h.x,ez=p.z-h.z;const l=hyp(ex,ez),k=l>NET.jump?1:NET.fix;ex*=k;ez*=k;Pd.x+=ex;Pd.z+=ez;for(const q of hist){q.x+=ex;q.z+=ez}}
function sendInput(){const t=now(),x=X.live()?inp.x:0,z=X.live()?inp.z:0,aim=M.st==='aim',ch=hyp(x-lx,z-lz)>.12||aim!==la,idle=!x&&!z&&!ch;if(t-sendT<(ch?32:idle?400:50))return;sendT=t;lx=x;lz=z;la=aim;nIn=(nIn+1)&32767;sent[nIn&255]={n:nIn,t};put(new Int16Array([9,nIn,Math.round(x*1000),Math.round(z*1000),aim?1:0]))}
const cmd=m=>put({k:'c',ix:inp.x,iz:inp.z,...m});
function step(dt){if(phase!=='play')return;M.label-=dt;if(M.label<0&&M.label>-1){M.label=-2;say('')}
  G.shake=Math.max(0,G.shake-dt);G.cheer=Math.max(0,G.cheer-dt*.16);G.net*=1-ease(5,dt);sendInput();
  const quiet=now()-heard;if(quiet>1500&&M.st!=='half'&&M.st!=='full'&&!ended){say(`Väntar på ${foe.n}`);M.label=.5;if(quiet>25000)return lost(`${foe.n} svarar inte.`)}
  if(!S.length)return;const rt=now()-shift-clamp(NET.min+jit*1.15,NET.min,NET.max);while(S.length>2&&S[1].T<=rt)S.shift();
  while(EV.length&&EV[0].T<=rt){const e=EV.shift();if(e.k==='lag')swaps(e);else if(e.k==='n'){say(String(e.t).slice(0,90));M.label=num(e.s,.3,5)}else if(e.k==='s'&&/^(kick|touch|post|whistle)$/.test(e.s))sound(e.s);else if(e.k==='net'){G.net=1;G.nx=num(e.x,-4,4)*(e.g?1:-1);G.ny=num(e.y,0,3);M.net=e.g?net:net2}}
  const a=S[0],b=S[1]||a,span=b.T-a.T,k=span?clamp((rt-a.T)/span,0,1):0,gone=clamp((rt-a.T)/1000,0,.25),over=b===a?clamp((rt-a.T)/1000,0,.12):rt>b.T?Math.min(.12,(rt-b.T)/1000):0;
  if(M.st==='half'||M.st==='full'){if(a.st==='half'||a.st==='full'||a.T<=(last?.T||0))return}
  const ch=a!==last,was=last?.st;if(ch){M.own=all[a.own]||null;M.recv=all[a.recv]||null;M.set=a.set;M.shot=a.shot;M.lob=a.lob;M.touch=a.touch;M.rx=a.rx;M.rz=a.rz;M.mate=all[a.mate]||null;M.half=a.half;a.ork.forEach((e,i)=>X.teams[0][i].en=e);if(JSON.stringify(M.so)!==JSON.stringify(a.so)){M.so=a.so;X.kit.score()}if(all[a.ctl]&&M.ctl!==all[a.ctl]){M.ctl=all[a.ctl];M.pa=null}Object.assign(M.ctl,{wait:a.wait,ready:a.ready,en:a.en,heavy:a.heavy});if(last&&last.ctl!==a.ctl){Old={i:last.ctl,x:O.x,z:O.z};O={x:0,z:0};Pd=null}if(M.score[0]!==a.a||M.score[1]!==a.b){M.score[0]=a.a;M.score[1]=a.b;X.kit.score()}$('fade').classList.toggle('on',a.fade)}
  M.clock=a.clock;M.kt=a.kt+gone;
  // läget: det egna siktet gäller tills värden säger att bollen är borta
  if(M.st==='aim'){M.t+=dt;if(a.st!=='play'&&a.st!=='aim'||M.own!==M.ctl){M.st='play';aimPtr=null;M.snap=true;say('')}else if(M.t>CFG.aimTime*(M.set?X.SETAIM:1)){aimPtr=null;X.shoot()}}
  if(M.st!=='aim'){M.st=a.st==='aim'?'play':a.st;M.t=a.t+gone}
  if(ch&&a.st!==was){if(a.st==='goal'){M.goalTeam=a.gt;M.scorer=all[a.sc]||all[9];M.cel=a.cel;M.cut=false;aimPtr=null;M.scorer.h.sharpen();if(!a.gt){G.cheer=1;G.shake=.5;sound('goal');X.kit.party(M.scorer)}else sound('groan')}
    else if(was!=='aim'&&(a.st==='play'||a.st==='aim')&&was!=='play'){M.snap=true;M.yaw=Math.PI;M.cut=false;cp.forEach(c=>c.y=-9);bulge(0,0,0);bulge(0,0,0,net2);G.net=0;Pd=null;O={x:0,z:0};OB={x:0,y:0,z:0};M.penCam=false}}
  if(ch&&a.set==='pen'&&(last?.set!=='pen'||a.st!==was)&&M.own?.team===1)M.penCam=true;
  if(M.pa&&(!X.live()||M.own!==M.ctl&&!(!M.own&&M.recv?.team===0)))M.pa=null;
  // var alla är just nu, mellan två lägesbilder
  const mine=M.ctl;
  for(let i=0;i<22;i++){const p=all[i],A=a.P[i],C=b.P[i],jump=hyp(C.x-A.x,C.z-A.z)>4,q=jump?0:k;p.vx=mix(A.vx,C.vx,q);p.vz=mix(A.vz,C.vz,q);p.x=mix(A.x,C.x,q)+p.vx*over;p.z=mix(A.z,C.z,q)+p.vz*over;p.dir=A.dir+wr(C.dir-A.dir)*q;p.st=A.st;p.trick=A.trick;p.side=A.side;p.sh=A.sh;p.block=A.block;for(const[n]of EX)p[n]=A[n];p.t-=gone;p.burst-=gone;p.jump-=gone;p.push-=gone;p.kick-=gone;if(p.st==='dive')p.prog=Math.min(1,p.prog+gone/.32);if(!p.len)p.len=.32}
  // den egna spelaren lyder direkt, utan att vänta på svaret från värden
  const p=mine,has=M.own===p,l=hyp(inp.x,inp.z),free=X.live()&&!M.set&&!M.so&&!p.gk&&p.st==='run'&&p.burst<=0&&p.push<=0&&M.recv!==p&&(l>.12||!!M.own);
  if(free){if(!Pd||Pd.i!==a.ctl){Pd={i:a.ctl,x:p.x+O.x,z:p.z+O.z,vx:p.vx,vz:p.vz,dir:p.dir};hist=[]}
    const q=l>.12?Math.min(1,l):0,sp=q*(has?(X.kit.USER.ball+X.kit.ab(p,'drib')*.07)*(M.st==='aim'?.75:1)*(1-X.kit.DEF.cost*p.heavy*(1-X.kit.ab(p,'drib')*.05)):X.kit.USER.free)*X.kit.pace(p),e=ease(sp?8:6,dt);Pd.vx=mix(Pd.vx,l?inp.x/l*sp:0,e);Pd.vz=mix(Pd.vz,l?inp.z/l*sp:0,e);Pd.x=clamp(Pd.x+Pd.vx*dt,-HW+.35,HW-.35);Pd.z=clamp(Pd.z+Pd.vz*dt,.3,LEN-.3);hist.push({t:now(),x:Pd.x,z:Pd.z});if(hist.length>150)hist.shift();
    if(hyp(Pd.vx,Pd.vz)>.7)Pd.dir+=wr(Math.atan2(Pd.vx,Pd.vz)-Pd.dir)*ease(12,dt);O.x=Pd.x-p.x;O.z=Pd.z-p.z;p.vx=Pd.vx;p.vz=Pd.vz;p.dir=Pd.dir}
  else{if(Pd){Pd=null;hist=[]}const e=Math.exp(-9*dt);O.x*=e;O.z*=e}
  if(Old){const e=Math.exp(-9*dt),o=all[Old.i];Old.x*=e;Old.z*=e;o.x+=Old.x;o.z+=Old.z;if(hyp(Old.x,Old.z)<.02)Old=null}if(hyp(O.x,O.z)>7){O.x=O.z=0;Pd=null}p.x+=O.x;p.z+=O.z;
  const bj=hyp(b.x-a.x,b.z-a.z)>5?0:k,R={x:mix(a.x,b.x,bj)+b.vx*over,y:Math.max(BR,mix(a.y,b.y,bj)),z:mix(a.z,b.z,bj)+b.vz*over},ox=B.x,oz=B.z;
  B.vx=mix(a.vx,b.vx,bj);B.vy=mix(a.vy,b.vy,bj);B.vz=mix(a.vz,b.vz,bj);
  if(has&&X.live()&&!M.set&&!p.gk){const vy=B.vy;X.kit.carry(dt);B.vy=vy;OB={x:B.x-R.x,y:B.y-R.y,z:B.z-R.z}}
  else{const e=Math.exp(-10*dt);OB.x*=e;OB.y*=e;OB.z*=e;if(hyp(OB.x,OB.z)>5||M.snap)OB={x:0,y:0,z:0};B.x=R.x+OB.x;B.y=Math.max(BR,R.y+OB.y);B.z=R.z+OB.z;roll((B.x-ox)*.6,(B.z-oz)*.6)}
  const own=M.own;G.near+=((X.live()&&own?clamp(1-hyp(own.x,(own.team?LEN:0)-own.z)/40,0,1):0)-G.near)*ease(3,dt);
  const y=[M.st,M.set,a.own,a.recv,a.ctl].join();if(y!==key){key=y;X.buttons()}if(X.live())X.tired();last=a}

// ---------- Skärmen ----------
function ui(){const w=phase==='code'||phase==='join';$('onNew').hidden=$('onJoin').hidden=w;$('onWait').hidden=!w;$('onCode').hidden=phase!=='code';$('onShare').hidden=phase!=='code'||!navigator.share;$('onTxt').textContent=phase==='code'?'Säg koden till din kompis. Matchen börjar när kompisen har skrivit in den.':'Kopplar upp …';$('onCode').textContent=code;if(w)tell('')}
function open(){document.activeElement?.blur?.();phase='';ui();tell('');$('panel').hidden=true;$('on').hidden=false}
function back(){close();$('on').hidden=true;mainMenu()}
const token=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>AZ[b%AZ.length]).join('');
const pickEq=v=>{store.onEq=v;$('onOwn').setAttribute('aria-pressed',!v);$('onEq').setAttribute('aria-pressed',v);$('onHow').textContent=v?'Alla spelare är lika bra. Tröjor, namn och formation är era egna.':'Era egna spelare med sina egenskaper, er formation och era tröjor.'};
$('onOwn').onclick=()=>{pickEq(false);save()};$('onEq').onclick=()=>{pickEq(true);save()};pickEq(!!store.onEq);
$('onMake').onclick=()=>{sound('touch');role='host';eq=!!store.onEq;code=pick5();me=token();tries=0;phase='code';ui();connect()};
const typed=()=>$('onIn').value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
$('onIn').oninput=()=>{const t=typed();if($('onIn').value!==t)$('onIn').value=t;$('onGo').disabled=t.length<5;tell('')};
const join=()=>{code=typed();if(code.length<5)return;sound('touch');document.activeElement?.blur?.();role='guest';me=token();tries=0;phase='join';ui();connect()};
$('onGo').onclick=join;$('onStop').onclick=()=>{close();ui()};$('onShare').onclick=()=>navigator.share({title:'Sista minuten',text:`Möt mig i Sista minuten. Tryck på Mot kompis och skriv koden ${code}`}).catch(()=>{});
$('onBack').onclick=back;$('on').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')back();if(e.key==='Enter'&&e.target===$('onIn'))join()});$('go11').onclick=()=>{$('go11').blur();open()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&phase==='play'&&!ws&&!ended){tries=0;connect()}});
return{on:!!server,open,step,tick,cmd,report,menu,plan,lag,gone:close,get info(){return{role,code,phase,delay:Math.round(clamp(NET.min+jit*1.15,NET.min,NET.max)),off:hyp(O.x,O.z),S:S.length}}}
})();
