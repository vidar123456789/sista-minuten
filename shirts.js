// Tröjornas mönster och färger. Laddas före real.js, som målar dem på spelarna.
// En design: {pat, col, shirt, c2, ink, shorts, sock, brand}. Alla mått är i 823-delar av figurens bild.
const Shirt=(()=>{
const COLORS=[['ffd21f','Gul'],['ff7a1a','Orange'],['e0263c','Röd'],['8a1538','Vinröd'],['ff5fa8','Rosa'],['8a4bf0','Lila'],['22123a','Mörklila'],['0f2a5c','Marinblå'],['1f6fe0','Blå'],['6ec3f4','Ljusblå'],['23c4b4','Turkos'],['12834a','Grön'],['b6f23c','Lime'],['c9a24a','Guld'],['ffffff','Vit'],['20242c','Svart']];
const rgb=c=>[1,3,5].map((i,j)=>c.length<7?parseInt(c[j+1],16)*17:parseInt(c.slice(i,i+2),16)),near=(a,b)=>{const p=rgb(a),q=rgb(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])/255};
const blend=(a,b,k)=>{const p=rgb(a),q=rgb(b);return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*k).toString(16).padStart(2,'0')).join('')};
const F=(x,c,a,b,w,h)=>{x.fillStyle=c;x.fillRect(a,b,w,h)},poly=(x,c,p)=>{x.fillStyle=c;x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill()};
const dice=s=>()=>(s=s*16807%2147483647)/2147483647; // samma slump varje gång
// Kroppen: x 262-561, y 316 (axlar) till 695 (nederkant). Ryggen är samma bild speglad, så att mönstret möts i sidorna.
const X0=262,X1=561,Y0=316,Y1=695,MID=411.5;
function camo(x,o,a,b,w,h,seed){const r=dice(seed),t=[blend(o.shirt,o.c2,.5),o.c2,blend(o.shirt,'#000000',.35)];
  for(let i=0,n=Math.round(w*h/1500);i<n;i++){const cx=a+r()*w,cy=b+r()*h,R=15+r()*17,k=9,p=[...Array(k)].map((_,j)=>{const q=j/k*6.283,d=R*(.55+r()*.75);return[cx+Math.cos(q)*d*1.350,cy+Math.sin(q)*d*.75]});
    x.fillStyle=t[i%3];x.beginPath();for(let j=0;j<k;j++){const u=p[j],v=p[(j+1)%k],m=[(u[0]+v[0])/2,(u[1]+v[1])/2];j?0:x.moveTo((p[k-1][0]+u[0])/2,(p[k-1][1]+u[1])/2);x.quadraticCurveTo(u[0],u[1],m[0],m[1])}x.fill()}}
function bolt(x,o,cx,cy,s,m=1){x.save();x.translate(cx,cy);x.scale(s*m,s);const p=[[16,-100],[-34,8],[-6,4],[-24,100],[36,-18],[6,-12],[36,-100]];x.lineJoin='miter';x.strokeStyle=blend(o.c2,o.shirt,.55);x.lineWidth=11;x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.stroke();x.fillStyle=o.c2;x.fill();x.restore()}
function hexes(x,o,a,b,w,h,seed,fade){const r=dice(seed),R=17,H=R*Math.sqrt(3);for(let i=-1;i*R*1.500<w+R;i++)for(let j=-1;j*H<h+H;j++){const cx=a+i*R*1.500,cy=b+(j+(i&1)/2)*H,k=fade(cx,cy);if(k<=.02)continue;
  x.beginPath();for(let q=0;q<6;q++)x.lineTo(cx+Math.cos(q*Math.PI/3)*(R-1.500),cy+Math.sin(q*Math.PI/3)*(R-1.500));x.closePath();x.globalAlpha=k*(r()<.42?.9:.16);x.fillStyle=o.c2;x.fill();x.globalAlpha=k;x.strokeStyle=o.c2;x.lineWidth=2;x.stroke()}x.globalAlpha=1}
function aurora(x,o,a,b,w,h,seed){const r=dice(seed),t=[o.c2,blend(o.c2,'#ffffff',.45),blend(o.c2,'#23c4ff',.6),blend(o.c2,'#ff4fd0',.55)];
  for(let i=0;i<5;i++){const y=b+h*(.24+i*.165),A=15+r()*15,f=.018+r()*.012,p=r()*6,H=70+r()*35;for(let u=a;u<a+w;u+=3){const v=y+Math.sin(u*f+p)*A+Math.sin(u*f*2.300+p*2)*A*.4,g=x.createLinearGradient(0,v-H,0,v);g.addColorStop(0,t[i%4]+'00');g.addColorStop(1,t[i%4]+'d8');x.fillStyle=g;x.fillRect(u,v-H,3.300,H)}}
  x.fillStyle='#ffffff';for(let i=0;i<w*h/1900;i++){x.globalAlpha=.35+r()*.6;x.beginPath();x.arc(a+r()*w,b+r()*h,.7+r()*1.200,0,7);x.fill()}x.globalAlpha=1}
// body målar kroppen, arm målar en ärm (x 214-338 ut mot axeln, y 245-501 runt armen, s = 1 för spelarens vänstra)
const PAT=[
 {n:'Enfärgad',price:100},
 {n:'Ärmar',price:200,arm:(x,o)=>F(x,o.c2,200,240,150,270),swap:true},
 {n:'Ränder',price:250,body:(x,o)=>{for(let i=-3;i<4;i++)F(x,o.c2,MID-14+i*56,Y0,28,400)},arm:(x,o)=>{for(let i=-3;i<4;i++)F(x,o.c2,200,366+i*56,150,28)}},
 {n:'Tvärränder',price:250,body:(x,o)=>{for(let y=Y0-20;y<Y1;y+=77)F(x,o.c2,X0,y,300,38.500)},arm:(x,o)=>{for(let i=0;i<3;i++)F(x,o.c2,238+i*44,240,22,270)}},
 {n:'Halvor',price:300,body:(x,o)=>F(x,o.c2,MID,Y0,160,400),arm:(x,o,s)=>{if(!s)F(x,o.c2,200,240,150,270)}},
 {n:'Snedband',price:350,body:(x,o)=>{x.save();x.translate(MID,545);x.rotate(.86);F(x,blend(o.c2,o.shirt,.5),-400,-46,800,92);F(x,o.c2,-400,-36,800,72);x.restore()}},
 {n:'Rutor',price:400,body:(x,o)=>{for(let i=0;i<8;i++)for(let j=0;j<11;j++)if((i+j)%2)F(x,o.c2,MID+(i-4)*38.500,Y0+j*38.500,38.500,38.500)},arm:(x,o)=>{for(let i=0;i<4;i++)for(let j=0;j<8;j++)if((i+j)%2)F(x,o.c2,205+i*34,240+j*34,34,34)}},
 {n:'Toning',price:500,body:(x,o)=>{const g=x.createLinearGradient(0,430,0,668);g.addColorStop(0,o.shirt);g.addColorStop(1,o.c2);F(x,g,X0,Y0,300,400)},arm:(x,o)=>{const g=x.createLinearGradient(318,0,222,0);g.addColorStop(0,o.shirt);g.addColorStop(1,blend(o.shirt,o.c2,.8));F(x,g,200,240,150,270)}},
 {n:'Kamouflage',price:700,body:(x,o)=>camo(x,o,X0,Y0,299,379,77),arm:(x,o,s)=>camo(x,o,200,240,150,270,31+s)},
 {n:'Blixtar',price:900,body:(x,o)=>{bolt(x,o,338,520,1.250);bolt(x,o,MID+4,560,1.350);bolt(x,o,488,520,1.250,1)},arm:(x,o)=>{x.save();x.translate(268,380);x.rotate(Math.PI/2);bolt(x,o,0,0,.52);bolt(x,o,-62,0,.46);bolt(x,o,62,0,.46);x.restore()}},
 {n:'Hexagon',price:1200,body:(x,o)=>{const g=x.createLinearGradient(0,400,0,690);g.addColorStop(0,o.shirt);g.addColorStop(1,blend(o.shirt,'#000000',.4));F(x,g,X0,Y0,300,400);hexes(x,o,X0,Y0,299,379,9,(a,b)=>Math.min(1,Math.max(.10,(b-455)/190)))},arm:(x,o,s)=>hexes(x,o,205,240,140,265,5+s,a=>Math.min(1,Math.max(0,(318-a)/80)))},
 {n:'Norrsken',price:1600,body:(x,o)=>aurora(x,o,X0,Y0,299,379,12),arm:(x,o,s)=>aurora(x,o,200,240,150,265,40+s)}];
// färgerna som syns mest på tröjan, och en läsbar sifferfärg till dem
const main=o=>[1,2,3,4,6,7,8,9,11].includes(o.pat)?[o.shirt,o.c2]:[o.shirt],light=c=>{const p=rgb(c);return(p[0]*.3+p[1]*.59+p[2]*.11)/255},con=(a,b)=>Math.abs(light(a)-light(b))+near(a,b)*.2;
const inkFor=(a,b=a)=>{const d=k=>Math.min(con(k,a),con(k,b));return['#ffffff','#22123a'].sort((p,q)=>d(q)-d(p)).concat('#ffd21f','#e0263c').find(k=>d(k)>.4)||(d('#e0263c')>d('#ffd21f')?'#e0263c':'#ffd21f')};
// motståndarnas ställ: byter färg om det liknar vårt, men behåller mönstret
function away(o,own){const far=(k,l)=>l.every(q=>near(k,q)>.5),alt=['#eef1f6','#ff7a1a','#1f6fe0','#2b3040'],c=far(o.shirt,own)?o.shirt:alt.find(k=>far(k,own))||alt[1],two=main(o).length>1;
  const c2=[o.c2,'#ffffff','#22123a','#ffd21f','#b6f23c','#1f6fe0'].find(k=>near(k,c)>.5&&(!two||far(k,own.slice(0,1))))||'#22123a';
  return{...o,shirt:c,c2,ink:inkFor(c,two?c2:c),sock:c,shorts:near(c,'#ffffff')>.35?'#ffffff':'#22123a'}}
// kompisens egen tröja. Den behålls precis som den är, om den inte är för lik vår
const visit=(o,own)=>own.every(q=>near(o.shirt,q)>.5)&&(main(o).length<2||near(o.c2,own[0])>.5)?{...o}:away(o,own);
const pat=o=>PAT[o.pat]||PAT[0],trim=o=>pat(o).swap?o.shirt:o.c2||o.ink;
// kanten där ärmen är sydd i kroppen
const seam=x=>{x.beginPath();x.moveTo(200,240);x.lineTo(296,240);x.quadraticCurveTo(372,380,296,506);x.lineTo(200,506);x.closePath()};
function paint(x,o,skin){const p=pat(o);
  for(const b of[0,1]){x.save();x.beginPath();x.rect(X0,b?40:393,X1-X0,b?353:Y1-393);x.clip();if(b)x.transform(1,0,0,-1,0,709);F(x,o.shirt,X0,Y0-10,300,410);p.body?.(x,o);x.restore()}
  for(const s of[0,1]){x.save();if(s){x.translate(823,0);x.scale(-1,1)}seam(x);x.clip();x.beginPath();x.rect(o.glove?222:214,245,140,256);x.clip();F(x,o.shirt,200,240,150,270);p.arm?.(x,o,s);if(!o.glove)F(x,trim(o),214,245,14,256);x.restore()}
  x.strokeStyle=trim(o);x.lineWidth=9;if(o.col){x.fillStyle=skin||'#caa27f';x.beginPath();x.moveTo(377,398);x.lineTo(MID,452);x.lineTo(446,398);x.fill();x.lineJoin='miter';x.beginPath();x.moveTo(374,392);x.lineTo(MID,454);x.lineTo(449,392);x.stroke();x.beginPath();x.ellipse(MID,393,37,24,0,Math.PI,0);x.stroke()}else{x.beginPath();x.ellipse(MID,393,37,24,0,0,7);x.stroke()}}
// kontur runt siffror och namn när mönstret annars gör dem svåra att läsa
function rim(o){const a=con(o.ink,o.shirt);if(!o.pat&&a>.3)return'';const b=o.pat>1?con(o.ink,o.c2):0,c=b>a?o.c2:o.shirt;if(Math.max(a,b)>.55)return c;return light(o.ink)<.5?'#ffffff':'#20242c'}

// ---------- Liten bild av tröjan till knapparna ----------
function icon(cv,o,plain){const x=cv.getContext('2d'),W=cv.width,p=pat(o);x.setTransform(W/100,0,0,W/100,0,0);x.clearRect(0,0,100,100);
  const sleeve=s=>{x.save();if(s){x.translate(100,0);x.scale(-1,1)}x.beginPath();x.moveTo(30,11);x.lineTo(2,42);x.lineTo(17,55);x.lineTo(27,45);x.lineTo(32,30);x.closePath();x.clip();x.translate(30,24);x.rotate(-.83);x.scale(.34,.3);x.translate(-330,-385);F(x,o.shirt,180,200,200,350);p.arm?.(x,o,s);F(x,trim(o),200,200,22,350);x.restore();x.save();if(s){x.translate(100,0);x.scale(-1,1)}x.strokeStyle='#ffffff4d';x.lineWidth=1.200;x.beginPath();x.moveTo(27,13);x.lineTo(2,42);x.lineTo(17,55);x.lineTo(26,46);x.stroke();x.restore()};sleeve(0);sleeve(1);
  const body=()=>{x.beginPath();x.moveTo(37,8);x.quadraticCurveTo(50,o.col?34:19,63,8);x.lineTo(73,13);x.lineTo(74,45);x.lineTo(75,95);x.lineTo(25,95);x.lineTo(26,45);x.lineTo(27,13);x.closePath()};
  x.save();body();x.clip();x.translate(25,8);x.scale(50/268,87/290);x.translate(-277,-385);F(x,o.shirt,X0,Y0,300,400);p.body?.(x,o);x.restore();
  x.strokeStyle=trim(o);x.lineWidth=3.500;x.beginPath();x.moveTo(37,8);if(o.col){x.lineTo(50,24);x.lineTo(63,8)}else x.quadraticCurveTo(50,19,63,8);x.stroke();
  x.strokeStyle='#ffffff4d';x.lineWidth=1.200;body();x.stroke();
  if(plain)return cv;const r=rim(o);x.font='800 26px "Saira Condensed","Arial Narrow",Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';if(r){x.strokeStyle=r;x.lineWidth=5;x.strokeText('10',50,52)}x.fillStyle=o.ink;x.fillText('10',50,52);return cv}

// ---------- Sparformat ----------
const PARTS=['shirt','c2','ink','shorts','sock'],code=o=>[o.pat,o.col,...PARTS.map(k=>o[k].slice(1)),o.brand].join('|');
const clean=s=>String(s??'').replace(/[|\s]+/g,' ').trim().slice(0,14).toUpperCase();
function read(s){const a=String(s).split('|');if(a.length<8||!PAT[+a[0]]||!a.slice(2,7).every(c=>/^[0-9a-f]{6}$/.test(c)))return null;const o={pat:+a[0],col:a[1]==='1'?1:0};PARTS.forEach((k,i)=>o[k]='#'+a[i+2]);o.brand=clean(a.slice(7).join(' '))||'KAFFE NORR';return o}
return{main,inkFor,away,visit,COLORS,PAT,PARTS,near,blend,paint,rim,icon,code,read,clean}})();
