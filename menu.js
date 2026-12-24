// Bilderna på menyknapparna. De ritas av lagets egna tröjor, spelare och arena, och bara om när något har ändrats.
// Varje bild är 400 x 220. Smala knappar visar bara mitten (x 90-310), och texten ligger över nederkanten.
const Menu=(()=>{
const W=400,H=220,S=1.3,FACE='"Saira Condensed","Arial Narrow",Arial,sans-serif',{blend,near}=Shirt;
const grad=(x,a,b,c,d,...s)=>{const g=x.createLinearGradient(a,b,c,d);s.forEach((k,i)=>g.addColorStop(i/(s.length-1),k));return g},glowAt=(x,a,b,r,c,o=1)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,c);g.addColorStop(1,c+'00');x.globalAlpha=o;x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2);x.globalAlpha=1};
const box=(x,a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
const shade=(x,b=10,y=5,c='#0008')=>{x.shadowColor=c;x.shadowBlur=b*S;x.shadowOffsetY=y*S},flat=x=>{x.shadowColor='#0000';x.shadowBlur=x.shadowOffsetY=0};
const shirtPic=(o,plain)=>{const c=document.createElement('canvas');c.width=c.height=240;return Shirt.icon(c,o,plain)};
const shirt=(x,o,cx,y,s,rot=0,plain)=>{x.save();x.translate(cx,y);x.rotate(rot);shade(x);x.drawImage(shirtPic(o,plain),-s/2,0,s,s);x.restore()};
function ball(x,cx,cy,r){x.save();x.translate(cx,cy);shade(x,8,4);const g=x.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.150);g.addColorStop(0,'#fff');g.addColorStop(.7,'#dfe3ee');g.addColorStop(1,'#8d93ab');x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();flat(x);x.clip();x.fillStyle='#22123a';x.strokeStyle='#22123a';x.lineWidth=r*.07;
  const pent=(a,b,q,t)=>{x.beginPath();for(let i=0;i<5;i++)x.lineTo(a+Math.sin(t+i*1.2566)*q,b-Math.cos(t+i*1.2566)*q);x.fill()};pent(0,0,r*.38,.2);for(let i=0;i<5;i++){const t=.2+i*1.2566,a=Math.sin(t),b=-Math.cos(t);x.beginPath();x.moveTo(a*r*.36,b*r*.36);x.lineTo(a*r*.72,b*r*.72);x.stroke();pent(a*r,b*r,r*.36,t+Math.PI)}x.restore()}

// ---------- Tröjbutiken: markis i lagets färg och tröjor på en stång ----------
const RACK=[{pat:9,col:1,shirt:'#ffd21f',c2:'#22123a'},{pat:11,col:0,shirt:'#0f2a5c',c2:'#23c4b4'},{pat:5,col:0,shirt:'#ffffff',c2:'#e0263c'},{pat:10,col:1,shirt:'#8a4bf0',c2:'#ffffff'},{pat:7,col:0,shirt:'#ff5fa8',c2:'#1f6fe0'}].map(o=>({...o,ink:'#ffffff'}));
function shop(x){const kit=Team.suit(),own=Team.kits().slice(Team.FREE).filter(o=>Shirt.code(o)!==Shirt.code(kit)).reverse(),side=[...own,...RACK].slice(0,4);
  x.fillStyle=grad(x,0,0,0,H,'#7a4aa8','#432063');x.fillRect(0,0,W,H);x.fillStyle='#ffffff0d';for(let i=0;i<W;i+=40)x.fillRect(i,0,2,H);
  for(const c of[60,200,340])glowAt(x,c,58,120,'#ffe9b8',.5);
  shade(x,4,3);x.strokeStyle=grad(x,0,60,0,68,'#ffffff','#9aa2b8');x.lineWidth=6;x.beginPath();x.moveTo(-5,64);x.lineTo(W+5,64);x.stroke();flat(x);
  const hang=(o,cx,s,plain)=>{x.strokeStyle='#e8ebf5';x.lineWidth=2.500;x.beginPath();x.arc(cx,62,5,Math.PI,.6);x.lineTo(cx,75);x.moveTo(cx-s*.2,84);x.lineTo(cx,75);x.lineTo(cx+s*.2,84);x.stroke();shirt(x,o,cx,74,s,0,plain)};
  hang(side[2],28,104,true);hang(side[3],372,104,true);hang(side[0],113,112,true);hang(side[1],287,112,true);hang(kit,200,130);
  const a=kit.shirt,b=near(a,'#ffffff')<.35?(near(kit.c2,'#ffffff')<.35?'#e0263c':kit.c2):'#ffffff',n=10,w=W/n;shade(x,9,6,'#0009');x.fillStyle=a;x.beginPath();x.rect(0,-20,W,50);for(let i=0;i<n;i++)x.arc((i+.5)*w,30,w/2,0,Math.PI);x.fill();flat(x);
  for(let i=0;i<n;i++){x.fillStyle=i%2?b:a;x.fillRect(i*w,0,w+.5,30);x.beginPath();x.arc((i+.5)*w,30,w/2,0,Math.PI);x.fill()}x.fillStyle=grad(x,0,0,0,50,'#ffffff40','#00000000','#00000038');x.fillRect(0,0,W,30);x.fillStyle='#00000024';x.fillRect(0,28,W,2.500)}

// ---------- Paket: tre foliepåsar ----------
function foil(x,cx,cy,rot,s,[a,b,c],name){const w=92,h=134;x.save();x.translate(cx,cy);x.rotate(rot);x.scale(s,s);shade(x,14,6,'#000a');x.fillStyle=grad(x,-w/2,-h/2,w/2,h/2,a,b);x.beginPath();const n=11;x.moveTo(-w/2,-h/2+4);for(let i=0;i<=n*2;i++)x.lineTo(-w/2+i*w/(n*2),-h/2+(i%2?0:4));for(let i=n*2;i>=0;i--)x.lineTo(-w/2+i*w/(n*2),h/2-(i%2?0:4));x.closePath();x.fill();flat(x);x.clip();
  x.save();x.translate(0,-8);for(let i=0;i<16;i++){x.rotate(Math.PI/8);x.fillStyle=c+(i%2?'38':'14');x.beginPath();x.moveTo(0,0);x.lineTo(-17,-120);x.lineTo(17,-120);x.fill()}x.restore();
  x.fillStyle='#ffffff30';x.fillRect(-w/2,-h/2+13,w,1.500);x.fillRect(-w/2,h/2-14,w,1.500);x.fillStyle='#00000026';x.fillRect(-w/2,-h/2,w,13);x.fillRect(-w/2,h/2-13,w,13);
  ball(x,0,-14,27);x.fillStyle=c;x.font=`800 27px ${FACE}`;x.textAlign='center';x.fillText(name,0,42,w-12);
  x.rotate(.5);x.fillStyle=grad(x,-40,0,10,0,'#ffffff00','#ffffff5c','#ffffff00');x.fillRect(-40,-120,50,240);x.restore()}
function packs(x){x.fillStyle=grad(x,0,0,W,H,'#152a6e','#4a1c80');x.fillRect(0,0,W,H);x.save();x.translate(200,92);for(let i=0;i<20;i++){x.rotate(Math.PI/10);x.fillStyle='#ffffff10';x.beginPath();x.moveTo(0,0);x.lineTo(-26,-330);x.lineTo(26,-330);x.fill()}x.restore();glowAt(x,200,90,190,'#ffc84a',.75);
  foil(x,128,102,-.24,.92,['#3f86ff','#0d2f78','#cfe8ff'],'KLUBB');foil(x,272,102,.24,.92,['#8a3bd8','#240a4e','#ff9be4'],'STJÄRN');foil(x,200,92,0,1.080,['#ffd24a','#a06a08','#fff6d0'],'GULD');
  for(const[a,b,r]of[[70,40,9],[334,36,11],[92,170,6],[318,160,7],[158,20,6],[250,22,5]]){x.fillStyle='#fff6d8';x.beginPath();for(let i=0;i<8;i++){const q=i%2?r*.24:r;x.lineTo(a+Math.sin(i*Math.PI/4)*q,b-Math.cos(i*Math.PI/4)*q)}x.fill()}}

// ---------- Mitt lag: de tre bästa utespelarna som kort ----------
const faces=new Map();
const best=()=>{const T=Team.data;return[...Array(10)].map((_,i)=>i+1).sort((a,b)=>Team.rating(b)-Team.rating(a)||b-a).slice(0,3).map(i=>({i,n:T.names[i],r:Team.rating(i),c:Team.RAR[T.rar[i]].c,k:[T.seed[i],i,Team.kitId()].join(),who:{id:T.seed[i],g:i<5?1:i<8?2:3,n:T.names[i],no:i+1}}))};
function card(x,p,cx,cy,rot,s){const w=88,h=122;x.save();x.translate(cx,cy);x.rotate(rot);x.scale(s,s);shade(x,14,6,'#0009');box(x,-w/2,-h/2,w,h,9);x.fillStyle=p.c;x.fill();flat(x);x.clip();x.fillStyle=grad(x,-w/2,-h/2,w/2,h/2,'#ffffffb8','#ffffff00','#00000030');x.fillRect(-w/2,-h/2,w,h);
  const im=faces.get(p.k);if(im)x.drawImage(im,-46,-36,96,96);x.fillStyle='#22123a';x.fillRect(-w/2,h/2-25,w,25);x.fillStyle='#fff';x.font=`800 18px ${FACE}`;x.textAlign='center';x.fillText(p.n,0,h/2-7,w-10);x.fillStyle='#22123a';x.textAlign='left';x.font=`800 31px ${FACE}`;x.fillText(p.r,-w/2+7,-h/2+29);x.restore()}
function squad(x){for(let i=0;i<8;i++){x.fillStyle=i%2?'#3f9a4a':'#368a42';x.fillRect(i*50,0,51,H)}x.strokeStyle='#ffffff66';x.lineWidth=3;x.beginPath();x.arc(200,100,86,0,7);x.moveTo(200,0);x.lineTo(200,H);x.stroke();glowAt(x,200,60,220,'#eaffd8',.35);const[a,b,c]=best();card(x,b,122,94,-.2,1);card(x,c,278,94,.2,1);card(x,a,200,86,0,1.180)}
// ---------- Marknaden: din bästa spelare byter plats med veckans dyraste, med en prislapp ----------
const want=()=>{const a=Team.stock().filter(o=>o.c.g).sort((x,y)=>y.price-x.price),o=a.find(o=>!o.sold)||a[0],c=o.c;return{n:c.n,r:Team.rateOf(c.lv),c:Team.RAR[c.r].c,k:[c.id,'mk',o.wear.key].join(),price:o.price,who:{id:c.id,g:c.g,n:c.n,wear:o.wear}}};
function fair(x){const o=want();x.fillStyle=grad(x,0,0,W,H,'#0f7f86','#123a78');x.fillRect(0,0,W,H);x.save();x.translate(200,96);for(let i=0;i<18;i++){x.rotate(Math.PI/9);x.fillStyle='#ffffff0d';x.beginPath();x.moveTo(0,0);x.lineTo(-30,-330);x.lineTo(30,-330);x.fill()}x.restore();glowAt(x,200,86,170,'#9ffbe6',.4);
  card(x,best()[0],137,90,-.13,1.030);card(x,o,263,90,.13,1.030);
  for(const[y,d]of[[60,1],[104,-1]]){x.save();x.translate(200,y);x.scale(d,1);shade(x,7,3,'#0009');x.fillStyle=d>0?'#ffd21f':'#ffffff';x.beginPath();x.moveTo(-34,-8);x.lineTo(8,-8);x.lineTo(8,-20);x.lineTo(36,0);x.lineTo(8,20);x.lineTo(8,8);x.lineTo(-34,8);x.closePath();x.fill();x.restore()}
  x.save();x.translate(298,38);x.rotate(.13);shade(x,8,4,'#0009');x.font=`800 24px ${FACE}`;const t=o.price+' p',w=x.measureText(t).width+34;x.fillStyle='#ffffff';x.beginPath();x.moveTo(-w/2,0);x.lineTo(-w/2+14,-17);x.lineTo(w/2,-17);x.lineTo(w/2,17);x.lineTo(-w/2+14,17);x.closePath();x.fill();flat(x);x.fillStyle='#123a78';x.beginPath();x.arc(-w/2+14,0,3.500,0,7);x.fill();x.textAlign='center';x.fillText(t,8,8.500);x.restore()}
let busy=false;async function snap(){if(busy)return;busy=true;try{await document.fonts?.load(`800 29px ${FACE}`);await PIC.ready;for(const p of[...best(),want()]){if(faces.has(p.k))continue;await new Promise(r=>setTimeout(r,120));if(MODE!=='min'||$('panel').hidden)break;const im=new Image();im.src=Pack.portrait(p.who);await im.decode();if(faces.size>24)faces.delete(faces.keys().next().value);faces.set(p.k,im);show('go3',squad);show('go10',fair)}}catch{}busy=false}

// ---------- Vänskapsmatch, Sista minuten och ligans pokal ----------
function duel(x){const o=Team.suit(),q=Match.solhamn();x.fillStyle=grad(x,0,0,0,H,blend(o.shirt,'#0d0618',.35),blend(o.shirt,'#0d0618',.72));x.fillRect(0,0,W,H);x.fillStyle=grad(x,0,0,0,H,blend(q.shirt,'#0d0618',.25),blend(q.shirt,'#0d0618',.7));x.beginPath();x.moveTo(236,0);x.lineTo(W,0);x.lineTo(W,H);x.lineTo(164,H);x.fill();x.strokeStyle='#ffffffd0';x.lineWidth=5;x.beginPath();x.moveTo(236,0);x.lineTo(164,H);x.stroke();
  shirt(x,o,136,26,134,-.09);shirt(x,q,268,26,134,.09);ball(x,200,142,25)}
function arena(x,im){x.drawImage(im,0,0,W,H)}

// ---------- Sätt bilderna på knapparna ----------
const done={};
function show(id,f,...a){const c=document.createElement('canvas');c.width=W*S;c.height=H*S;const x=c.getContext('2d');x.scale(S,S);f(x,...a);$(id).style.setProperty('--art',`url(${c.toDataURL('image/jpeg',.88)})`)}
const once=(id,k,f,...a)=>{if(done[id]!==k){done[id]=k;show(id,f,...a)}};
async function draw(){try{await document.fonts?.load(`800 29px ${FACE}`)}catch{}const T=Team.data,kit=Team.kitId();
  once('go5',kit,duel);const star=want();once('go10',[best()[0].k,star.k,star.price].join(),fair);once('go4','1',packs);once('go7',kit+T.own.map(Shirt.code),shop);once('go3',best().map(p=>p.k+p.n+p.r+p.c).join(),squad);snap();
  const at=Team.playAt();if(done.go6!==at){done.go6=at;const im=new Image();im.onload=()=>show('go6',arena,im);im.src='data:image/jpeg;base64,'+ARENAPIC[at]}}

// ---------- Styrningen: visas alltid där det finns plats, annars med en knapp ----------
const roomy=()=>innerWidth>=700&&innerHeight>=700;let help=false;
function keys(on=help){help=on;$('keys').hidden=!(help||roomy());$('acts').classList.toggle('help',help);$('go9').hidden=roomy();$('go9').textContent=help?'Stäng':'Inställningar';gfxUi()}
$('go9').onclick=()=>{sound('touch');keys(!help)};addEventListener('resize',()=>{if(MODE==='min'&&$('acts').classList.contains('menu')&&!$('panel').hidden)keys()});
return{draw,keys,open(){keys(false);draw()}}
})();
