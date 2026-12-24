// Hemmaarenan i sex nivåer, från gärde till neonstad. Laddas efter arena.js, före figurerna.
// Bara den arena som visas finns i minnet. Stadium.set(nivå) river den gamla och bygger den nya.
const Stadium=(()=>{
// ---------- Inställningar att skruva på ----------
const LEVELS=[ // gate: poäng från publiken efter varje färdigspelad match
  {n:'Gärdet',price:0,gate:0,crowd:40,txt:'Fläckigt gräs, sneda linjer och en träläktare.'},
  {n:'Idrottsplatsen',price:400,gate:25,crowd:700,txt:'Klippt gräs, klubbhus och läktare med tak.'},
  {n:'Stadsvallen',price:1200,gate:60,crowd:5000,txt:'Fyra läktare, ränder i gräset och riktiga strålkastare.'},
  {n:'Kvällsarenan',price:3000,gate:120,crowd:22000,txt:'Två fulla etage runt hela planen.'},
  {n:'Storarenan',price:6500,gate:220,crowd:48000,txt:'Lysande tak, ljusband och storbildsskärmar.'},
  {n:'Nova',price:12000,gate:400,crowd:80000,txt:'Svävande ljusringar, hologram och en neonstad runt om.'}];
// ljus, färger och gräs per nivå
const g3=(...a)=>a,WHITE=[.78,.82,.76];
const MOOD=[
  {sky:'grey',look:{exposure:1,key:1.500,fill:.62,tint:'#fff2dc'},hemi:['#dfe8f2','#6d7048'],fog:['#aab4b8',60,330],env:{lamp:0,wall:'#5b6a48',grass:'#6a7040'},turf:{gA:g3(.046,.086,.022),gB:g3(.070,.112,.030),oA:g3(.050,.072,.024),oB:g3(.105,.100,.048),lineC:g3(.60,.61,.55),bad:1,fade:1,pat:0,open:1},share:.12,vol:.12},
  {sky:'gold',look:{exposure:1,key:2.100,fill:.5,tint:'#ffe3b4'},hemi:['#cfe0ff','#5f7a3c'],fog:['#c7c3b4',90,420],env:{lamp:0,wall:'#5f7a4c',grass:'#4f8a3a'},turf:{gA:g3(.036,.098,.022),gB:g3(.050,.124,.028),oA:g3(.044,.086,.026),oB:g3(.090,.100,.044),lineC:g3(.74,.77,.70),bad:.32,fade:.35,pat:1,open:1},share:.3,vol:.35},
  {sky:'dusk',look:{exposure:1,key:2,fill:.4,tint:'#ffe8cc'},hemi:['#d2d0ff','#4c6a3c'],fog:['#8f7288',80,400],env:{lamp:5},turf:{gA:g3(.030,.098,.022),gB:g3(.044,.130,.028),oA:g3(.050,.048,.050),oB:g3(.070,.066,.066),lineC:WHITE,bad:0,fade:0,pat:1,open:0},share:.4,vol:.65},
  {sky:'evening',look:{exposure:.98,key:1.900,fill:.3,tint:'#fff3df'},hemi:['#cfd8ff','#4c6a3c'],fog:['#6d6c93',80,420],env:{},turf:{gA:g3(.030,.098,.022),gB:g3(.044,.130,.028),oA:g3(.035,.042,.055),oB:g3(.05,.058,.07),lineC:WHITE,bad:0,fade:0,pat:1,open:0},share:.4,vol:1},
  {sky:'night',look:{exposure:1.020,key:2.200,fill:.32,tint:'#f6f4ff'},hemi:['#c4d4ff','#3c6a44'],fog:['#1d2650',110,480],env:{lamp:12,lampC:'#eef2ff'},turf:{gA:g3(.022,.098,.026),gB:g3(.034,.142,.034),oA:g3(.018,.024,.045),oB:g3(.026,.034,.06),lineC:g3(.86,.90,.88),bad:0,fade:0,pat:2,open:0},share:.55,vol:1.150,crowd:[.80,.86,1.080]},
  {sky:'nova',look:{exposure:1.030,key:2,fill:.36,tint:'#eef0ff'},hemi:['#c0c6ff','#3a6a6a'],fog:['#2a1560',120,520],env:{lamp:12,lampC:'#cfe8ff',wall:'#3a2470'},turf:{gA:g3(.005,.052,.036),gB:g3(.010,.088,.046),oA:g3(.010,.012,.034),oB:g3(.016,.018,.05),lineC:g3(.42,.86,1),beamC:g3(.10,.72,1),bad:0,fade:0,pat:3,beam:1.350,open:0},share:.5,vol:1.300,crowd:[.34,.34,.86]}];

// ---------- Byggklossar: allt samlas i ett nät per material, så att en hel arena är några få ritanrop ----------
let root=null,lv=-1,S=null,live=[],white=null;
const dull=()=>({p:[],c:[]}),cols=new Map(),col=c=>{let a=cols.get(c);if(!a)cols.set(c,a=L(c));return a};
function quad(o,a,b,c,d,color,k=1,k2=k){const q=col(color);o.p.push(...a,...b,...c,...a,...c,...d);for(const s of[k,k,k2,k,k2,k2])o.c.push(q.r*s,q.g*s,q.b*s)} // k nere, k2 uppe
function box(o,x,y,z,w,h,d,color,k=1,ry=0){const C=Math.cos(ry),N=Math.sin(ry),P=(a,b,c)=>[x+a*C+c*N,y+b,z-a*N+c*C];w/=2;d/=2;
  quad(o,P(-w,0,d),P(w,0,d),P(w,h,d),P(-w,h,d),color,k);quad(o,P(w,0,-d),P(-w,0,-d),P(-w,h,-d),P(w,h,-d),color,k*.9);quad(o,P(w,0,d),P(w,0,-d),P(w,h,-d),P(w,h,d),color,k*.8);quad(o,P(-w,0,-d),P(-w,0,d),P(-w,h,d),P(-w,h,-d),color,k*.8);quad(o,P(-w,h,d),P(w,h,d),P(w,h,-d),P(-w,h,-d),color,k*1.080);quad(o,P(-w,0,-d),P(w,0,-d),P(w,0,d),P(-w,0,d),color,k*.6)}
const toGeo=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));if(o.u)g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.computeVertexNormals();return g};
const add=(...a)=>{for(const o of a){o.castShadow=false;root.add(o)}return a[0]};
const flat=o=>new THREE.MeshBasicMaterial({side:THREE.DoubleSide,...o}),light=o=>flat({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,...o});
function put(){ // lägg ut det som samlats i S
  if(S.geo.p.length)add(new THREE.Mesh(toGeo(S.geo),lit({vertexColors:true,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.6})));
  if(S.glow.p.length)add(new THREE.Mesh(toGeo(S.glow),S.glowMat));if(S.fans.length)crowd(S.fans);if(S.sticks)sticks(S.fans,S.sticks);for(const m of root.children){m.updateMatrixWorld();if(!m.userData.move)m.matrixAutoUpdate=false}}

// ---------- Skål runt hela planen ----------
const BOWL={cx:30.5,cz:51.5,r:12}; // hörnens mittpunkter och radie i främsta raden
function ringPath(d,n=8,m=1){const o=[],r=BOWL.r+d,mid=(a,b)=>{for(let i=1;i<m;i++)o.push([mix(a[0],b[0],i/m),mix(a[1],b[1],i/m)])};let first=null;[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([sx,sz,q])=>{for(let i=0;i<=n;i++){const a=(q+i/n)*Math.PI/2,p=[sx*BOWL.cx+Math.cos(a)*r,52.5+sz*BOWL.cz+Math.sin(a)*r];if(!i&&o.length)mid(o[o.length-1],p);first=first||p;o.push(p)}});mid(o[o.length-1],first);o.push(first);return o}
function strip(d0,y0,d1,y1,color,k=1,out=S.geo){const a=ringPath(d0),b=ringPath(d1);for(let i=0;i<a.length-1;i++)quad(out,[a[i][0],y0,a[i][1]],[a[i+1][0],y0,a[i+1][1]],[b[i+1][0],y1,b[i+1][1]],[b[i][0],y1,b[i][1]],color,k)}
// band med bild runt hela skålen
function ribbon(d,y0,y1,mat,len){const a=ringPath(d),o={p:[],c:[],u:[]};let s=0;for(let i=0;i<a.length-1;i++){const[x,z]=a[i],[X,Z]=a[i+1],e=s+Math.hypot(X-x,Z-z);quad(o,[x,y0,z],[X,y0,Z],[X,y1,Z],[x,y1,z],'#fff');const u=s/len,v=e/len;o.u.push(u,0,v,0,v,1,u,0,v,1,u,1);s=e}add(new THREE.Mesh(toGeo(o),mat))}
function seatRow(d,y,s,gapEvery=1){const r=BOWL.r+d,step=.66,p=(x,z,nx,nz)=>S.fans.push(x,y,z,nx,nz,s);
  for(let x=-BOWL.cx;x<BOWL.cx;x+=step){if((x+60)%12.200<1.200)continue;p(x,52.5-BOWL.cz-r,0,1);p(x,52.5+BOWL.cz+r,0,-1)}
  for(let z=-BOWL.cz;z<BOWL.cz;z+=step){if((z+60)%12.875<1.200)continue;p(-BOWL.cx-r,52.5+z,1,0);p(BOWL.cx+r,52.5+z,-1,0)}
  for(let q=0;q<4;q++)for(let a=0;a<Math.PI/2;a+=step/r){if(Math.abs(a-Math.PI/4)*r<.6)continue;const t=a+q*Math.PI/2,c=Math.cos(t),e=Math.sin(t);p((q===0||q===3?1:-1)*BOWL.cx+c*r,52.5+(q<2?1:-1)*BOWL.cz+e*r,-c,-e)}}

// ---------- Rak läktare: x,z är mitten längst fram, ry pekar bort från planen ----------
function stand({x,z,ry,len,rows,run=.85,up=.45,y=.7,base='#8d8f96',step='#6d6f78',seat='#3a4a7a',fill=.9,s=1,roof,wall=base,every=12}){
  const C=Math.cos(ry),N=Math.sin(ry),P=(a,b,c)=>[x+a*C+c*N,b,z-a*N+c*C],o=S.geo,h=len/2,D=rows*run,top=y+rows*up;
  quad(o,P(-h,0,0),P(h,0,0),P(h,y+.5,0),P(-h,y+.5,0),base,.8,1);
  for(let i=0;i<rows;i++){const d=.12+i*run,Y=y+i*up,k=1-.35*i/rows*(roof?1:.4);quad(o,P(-h,Y,d),P(h,Y,d),P(h,Y,d+run),P(-h,Y,d+run),step,k);quad(o,P(-h,Y,d+run),P(h,Y,d+run),P(h,Y+up,d+run),P(-h,Y+up,d+run),seat,k);
    for(let a=-h+.5;a<h-.4;a+=.66){if(every&&(a+h)%every<1.200)continue;if(Math.random()<fill){const q=P(a,Y,d+run*.5);S.fans.push(q[0],q[1],q[2],-N,-C,s*k)}}}
  for(const e of[-h,h]){const a=[P(e,0,0),P(e,0,D+.12),P(e,top,D+.12),P(e,y+.5,0)];quad(o,...a,wall,.75)}
  quad(o,P(-h,0,D+.13),P(h,0,D+.13),P(h,top+(roof?roof.h-top:1),D+.13),P(-h,top+(roof?roof.h-top:1),D+.13),wall,.62,.8);
  if(roof){const{h:H,color='#4b4b60',under='#2a2a3c',over=1,posts=6,edge='#cfd3e2',tilt=1}=roof;quad(o,P(-h-.5,H-tilt,D+1),P(h+.5,H-tilt,D+1),P(h+.5,H,-over),P(-h-.5,H,-over),under,.8,1);quad(o,P(-h-.5,H-tilt+.35,D+1),P(h+.5,H-tilt+.35,D+1),P(h+.5,H+.35,-over),P(-h-.5,H+.35,-over),color);quad(o,P(-h-.5,H,-over),P(h+.5,H,-over),P(h+.5,H+.35,-over),P(-h-.5,H+.35,-over),edge);
    for(const e of[-h-.02,h+.02])quad(o,P(e,y,1),P(e,y,D+.1),P(e,H-tilt,D+.1),P(e,H-.1,1),wall,.5,.7);
    for(let i=0;i<=posts;i++){const q=P(mix(-h+.3,h-.3,i/posts),0,D*.42);box(o,q[0],y+rows*up*.42,q[2],.2,H-(y+rows*up*.42),.2,edge,.6)}}
  return P}

// ---------- Publik ----------
function crowd(list){const n=list.length/6,at=new Float32Array(n*3),dir=new Float32Array(n*2),dat=new Float32Array(n*3);let k=0;
  for(let i=0;i<list.length;i+=6){if(Math.random()<.055)continue;at.set([list[i]+rnd(-.07,.07),list[i+1],list[i+2]+rnd(-.05,.05)],k*3);dir.set([list[i+3],list[i+4]],k*2);dat.set([Math.random()*PC*PR|0,Math.random(),list[i+5]*rnd(.75,1.100)],k*3);k++}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('at',new THREE.InstancedBufferAttribute(at,3));g.setAttribute('dir',new THREE.InstancedBufferAttribute(dir,2));g.setAttribute('dat',new THREE.InstancedBufferAttribute(dat,3));g.instanceCount=k;const m=new THREE.Mesh(g,crowdMat);m.frustumCulled=false;add(m)}
// ljuspinnar och mobillampor i publiken: ett enda ritanrop, rörelsen räknas i shadern
function sticks(list,{part,colors,wave=0,size=.5,flash=0}){const at=[],dat=[],tone=[],c=colors.map(col);for(let i=0;i<list.length;i+=6)if(Math.random()<part){at.push(list[i],list[i+1]+1.050,list[i+2]);dat.push(list[i+3],list[i+4],Math.random());const q=c[Math.random()*c.length|0];tone.push(q.r,q.g,q.b)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);for(const[k,a]of[['at',at],['dat',dat],['tone',tone]])g.setAttribute(k,new THREE.InstancedBufferAttribute(new Float32Array(a),3));g.instanceCount=at.length/3;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{time:crowdU.time,cheer:crowdU.cheer,wave:{value:wave},size:{value:size},flash:{value:flash}},vertexShader:`attribute vec3 at,dat,tone;uniform float time,cheer,wave,size,flash;varying vec2 vP;varying vec3 vC;
void main(){float ph=dat.z*6.283,a=atan(at.z-52.5,at.x),w=pow(.5+.5*sin(a*3.-time*1.4),3.);float b=mix(.55+.45*sin(time*2.+ph),.34+1.5*w,wave)+cheer*.8;b=mix(b,step(.985,fract(sin(dat.z*91.7+floor(time*5.+dat.z*9.))*4375.5))*3.,flash);
vP=position.xy*2.;vC=tone*b;vec3 p=at+vec3(dat.x*.34,0.,dat.y*.34)+vec3(dat.y*position.x*size,position.y*size+sin(time*2.2+ph)*.12*(1.+cheer*2.),-dat.x*position.x*size);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:'varying vec2 vP;varying vec3 vC;void main(){float d=length(vP);float a=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vC*a*1.5,a);}'}));m.frustumCulled=false;m.renderOrder=2;add(m)}

// ---------- Strålkastare ----------
function floods(list,{cols:A=8,rows:Q=2,size=.62,gap:G=.86,halo=19,color=[4,3.900,3.600],op=.55}={}){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({color:new THREE.Color(...color),side:THREE.DoubleSide,fog:false}),list.length*A*Q),o=new THREE.Object3D();let i=0;
  for(const[x,y,z]of list){o.position.set(x,y,z);o.lookAt(0,0,52.5);const base=o.position.clone(),rt=new THREE.Vector3(1,0,0).applyQuaternion(o.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(o.quaternion);for(let a=0;a<A;a++)for(let b=0;b<Q;b++){o.position.copy(base).addScaledVector(rt,(a-(A-1)/2)*G).addScaledVector(up,b*G);o.updateMatrix();im.setMatrixAt(i++,o.matrix)}
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:op}));s.position.copy(base).addScaledVector(up,.4);s.scale.set(halo,halo*.68,1);add(s)}
  im.frustumCulled=false;add(im)}
function mast(x,z,h,w=.5,c='#9aa0ad'){const o=S.geo;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]])quad(o,[x+a*w,0,z+b*w],[x+a*w+.14,0,z+b*w],[x+a*w*.4+.12,h,z+b*w*.4],[x+a*w*.4,h,z+b*w*.4],c);for(let y=0,i=0;y<h-1;y+=1.500,i++){const k=mix(1,.4,y/h)*w,q=mix(1,.4,(y+1.500)/h)*w,s=i%2?1:-1;for(const b of[-1,1]){quad(o,[x-s*k,y,z+b*k],[x-s*k,y+.1,z+b*k],[x+s*q,y+1.600,z+b*q],[x+s*q,y+1.500,z+b*q],c,.8);quad(o,[x+b*k,y,z-s*k],[x+b*k,y+.1,z-s*k],[x+b*q,y+1.600,z+s*q],[x+b*q,y+1.500,z+s*q],c,.8)}}}

// ---------- Målade träd, buskar och grästuvor ----------
const paintTrees=()=>tex(1024,512,(g,W,H)=>{const w=256;g.lineCap='round';
  for(let c=0;c<4;c++){g.save();g.beginPath();g.rect(c*w,0,w,H);g.clip();const x=c*w+w/2;
    if(c<2){g.fillStyle='#2c2018';g.fillRect(x-5,H-60,10,60); // granar
      for(let i=0;i<1500;i++){const t=Math.pow(Math.random(),.62),y=14+t*(H-58),r=(8+t*(c?88:104))*(.82+.18*Math.sin(y*.19+c*2)),a=rnd(-1,1),q=Math.abs(a),X=x+a*r*.8,v=(c?1:.86)*(.42+.5*Math.max(0,a*.5+.5)*(1-.4*t)+rnd(-.1,.14)-q*.02);g.strokeStyle=`rgb(${38*v+8|0},${74*v+10|0},${40*v+10|0})`;g.lineWidth=rnd(2,4.500);g.beginPath();g.moveTo(X,y);g.quadraticCurveTo(X+a*r*.14,y+8,X+a*r*.26+rnd(-3,3),y+rnd(10,22));g.stroke()}}
    else if(c===2){g.strokeStyle='#d9d6cc';g.lineWidth=9;g.beginPath();g.moveTo(x-4,H);g.quadraticCurveTo(x+6,H*.6,x,H*.2);g.stroke();g.lineWidth=4;for(let i=0;i<12;i++){const y=rnd(H*.28,H*.7),s=i%2?1:-1;g.beginPath();g.moveTo(x,y);g.lineTo(x+s*rnd(30,80),y-rnd(30,70));g.stroke()}g.fillStyle='#2b2723';for(let i=0;i<22;i++)g.fillRect(x-6+rnd(0,6),rnd(H*.5,H),rnd(4,9),rnd(2,4)); // björk
      for(let i=0;i<4200;i++){const t=Math.random()*6.283,k=Math.sqrt(Math.random()),X=x+Math.cos(t)*k*92*(1+.16*Math.sin(t*5)+.10*Math.sin(t*9+1))*(Math.sin(t)<0?1+.55*Math.sin(t):1),Y=H*.40+Math.sin(t)*k*(Math.sin(t)<0?196:150)+rnd(-8,8),v=.5+.42*((X-x)/210-(Y-H*.36)/420)+rnd(-.12,.2);g.fillStyle=`rgb(${118*v+14|0},${146*v+18|0},${52*v+12|0})`;g.beginPath();g.ellipse(X,Y,rnd(2,5),rnd(2,4),rnd(0,3),0,7);g.fill()}}
    else{const b=g.createLinearGradient(x-9,0,x+9,0);b.addColorStop(0,'#5d3a26');b.addColorStop(1,'#a8693f');g.strokeStyle=b;g.lineWidth=12;g.beginPath();g.moveTo(x,H);g.quadraticCurveTo(x-10,H*.6,x+4,H*.15);g.stroke(); // tall
      for(const[ox,oy,r]of[[0,70,58],[-48,120,46],[52,132,50],[-20,170,44],[34,196,36],[-58,196,28]])for(let i=0;i<620;i++){const t=Math.random()*6.283,k=Math.sqrt(Math.random()),X=x+ox+Math.cos(t)*k*r*1.200,Y=oy+Math.sin(t)*k*r*.62,v=.5+.36*Math.cos(t)*k*.6-.4*Math.sin(t)*k+rnd(-.1,.14);g.strokeStyle=`rgb(${58*v+10|0},${92*v+14|0},${52*v+12|0})`;g.lineWidth=2;g.beginPath();g.moveTo(X,Y);g.lineTo(X+rnd(-7,7),Y-rnd(2,9));g.stroke()}}
    g.restore()}});
const paintTufts=()=>tex(256,128,(g,W,H)=>{for(let c=0;c<2;c++)for(let i=0;i<90;i++){const x=c*128+64+rnd(-30,30),a=(x-c*128-64)/30*.7+rnd(-.3,.3),l=rnd(40,104),v=rnd(.6,1.200);g.strokeStyle=c?`rgb(${150*v|0},${136*v|0},${70*v|0})`:`rgb(${84*v|0},${112*v|0},${40*v|0})`;g.lineWidth=rnd(1.500,3.500);g.beginPath();g.moveTo(x,H);g.quadraticCurveTo(x+a*l*.3,H-l*.7,x+a*l,H-l);g.stroke()}});
function sprites(list,map,cells,tint='#fff',cut=.45){ // stående bilder vända mot planens mitt: [x,z,bredd,höjd,ruta,ljus]
  const o={p:[],c:[],u:[]};for(const[x,z,w,h,c,k]of list){const a=Math.atan2(-x,52.5-z),X=Math.cos(a)*w/2,Z=-Math.sin(a)*w/2;quad(o,[x-X,-.05,z-Z],[x+X,-.05,z+Z],[x+X,h,z+Z],[x-X,h,z-Z],tint,k*.75,k);const u=c/cells,v=(c+1)/cells;o.u.push(u,0,v,0,v,1,u,0,v,1,u,1)}
  add(new THREE.Mesh(toGeo(o),flat({map,vertexColors:true,alphaTest:cut})))}
function forest(n,near,far,mixC,tint){const a=[];for(let i=0;i<n;i++){const t=i/n*6.283+rnd(-.02,.02),k=Math.sqrt(Math.random()),e=mix(near,far,k),c=mixC[Math.random()*mixC.length|0],h=(c<2?rnd(11,19):rnd(9,15))*(.8+.4*k);a.push([Math.cos(t)*(38+e),52.5+Math.sin(t)*(66+e),h*.52,h,c,rnd(.8,1.150)*(1-.28*k)])}a.sort((p,q)=>Math.hypot(q[0],q[1]-52.5)-Math.hypot(p[0],p[1]-52.5));sprites(a,paintTrees(),4,tint)}
const person=(x,z,nx,nz)=>{box(S.geo,x,0,z,.3,.72,.22,['#23262f','#2f3a52','#4a4238'][Math.random()*3|0],1,Math.atan2(nx,nz));S.fans.push(x,.62,z,nx,nz,1.150)}; // står upp
function rail(x0,x1,z0,z1,h,step,c,c2=c){const o=S.geo;for(const[a,b,d]of[[[x0,z0],[x1,z0],0],[[x0,z1],[x1,z1],0],[[x0,z0],[x0,z1],1],[[x1,z0],[x1,z1],1]]){const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/step);for(let i=0;i<=n;i++)box(o,mix(a[0],b[0],i/n),0,mix(a[1],b[1],i/n),.11,h,.11,c,rnd(.8,1.100));box(o,(a[0]+b[0])/2,h-.08,(a[1]+b[1])/2,d?.09:l,.12,d?l:.09,c2)}}

// ---------- Skyltar vid planen ----------
function ad(x,z,ry,l,mat,h=.95){const q=lit({color:L('#15151f')});add(mesh(new THREE.BoxGeometry(l,h,.16),[q,q,q,q,mat,q],x,.03+h/2,z,false)).rotation.y=ry}
const ads4=(mat,h)=>{ad(0,-6,0,70,mat,h);ad(0,111,Math.PI,70,mat,h);ad(-37.5,52.5,Math.PI/2,105,mat,h);ad(37.5,52.5,-Math.PI/2,105,mat,h)};

// ---------- Storbildsskärm med ställningen ----------
let shown='',board=null;
function boardTex(neon){const t=tex(1024,384,()=>{});t.anisotropy=4;board={t,neon};shown='';return t}
function boardDraw(){const a=$('homeName')?.textContent||'NOR',b=$('awayName')?.textContent||'SOL',s=$('score').textContent.split(' ')[0],m=MODE==='match'?$('clock').textContent.split(':')[0].replace(/^0/,'')+'′':'',A=getComputedStyle($('homeName')).borderLeftColor,Bc=getComputedStyle($('awayName')).borderRightColor,key=[a,b,s,m,A,Bc].join();if(key===shown)return;shown=key;
  const g=board.t.image.getContext('2d'),W=1024,H=384,n=board.neon;g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';const f=(q,z,x,y,c)=>{g.font=`800 ${z}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;g.fillStyle=c;g.fillText(q,x,y)};
  if(n){g.fillStyle='#07245c88';g.fillRect(0,0,W,H);g.strokeStyle='#4fe3ff';g.lineWidth=10;for(const[x,y,p,q]of[[10,10,1,1],[W-10,10,-1,1],[10,H-10,1,-1],[W-10,H-10,-1,-1]]){g.beginPath();g.moveTo(x+p*130,y);g.lineTo(x,y);g.lineTo(x,y+q*90);g.stroke()}}
  else{g.fillStyle='#0b1024';g.fillRect(0,0,W,H);g.fillStyle=A;g.fillRect(0,0,W/2,26);g.fillStyle=Bc;g.fillRect(W/2,0,W/2,26)}
  f(s,210,W/2,H/2+4,n?'#e9fdff':'#ffffff');f(a,120,170,H/2,n?'#7ff0ff':'#ffffff');f(b,120,W-170,H/2,n?'#ff9df6':'#ffffff');if(m)f(m,64,W/2,H-44,n?'#7ff0ff':'#ffd21f');
  g.fillStyle=A;g.fillRect(80,H/2+74,180,12);g.fillStyle=Bc;g.fillRect(W-260,H/2+74,180,12);if(n){g.fillStyle='#00000040';for(let y=0;y<H;y+=6)g.fillRect(0,y,W,2)}board.t.needsUpdate=true}
const screen=(x,y,z,ry,w,m)=>{const h=w*.375,a=mesh(new THREE.PlaneGeometry(w,h),m,x,y,z,false);a.rotation.set(0,ry,0);add(a);return a};

// ---------- De sex arenorna ----------
const BUILD=[
function(){ // 0 Gärdet
  const o=S.geo,wood='#8b7a62',old='#6e6152';forest(640,20,70,[0,0,1,1,1,2,3],'#d2d8ca');
  rail(-37.5,37.5,-6.500,111.500,.95,3,old,wood);
  stand({x:-40.5,z:50,ry:-Math.PI/2,len:13,rows:4,run:.8,up:.42,y:.35,base:'#7c6a50',step:'#94805f',seat:'#6b5a43',wall:'#6b5a43',fill:.42,every:0});
  for(let i=0;i<17;i++)person(38.200+rnd(0,.7),rnd(6,98),-1,0);for(let i=0;i<9;i++)person(-38.200-rnd(0,.7),rnd(8,96),1,0);for(let i=0;i<6;i++)person(rnd(-26,26),-7.300-rnd(0,.6),0,1);
  // röd stuga med vita knutar
  const hut=(x,z,w,d,h,ry,c='#8c2f25')=>{const C=Math.cos(ry),N=Math.sin(ry),P=(a,y,b)=>[x+a*C+b*N,y,z-a*N+b*C];box(o,x,0,z,w,h,d,c,1,ry);for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=P(a*w/2,0,b*d/2);box(o,q[0],0,q[2],.28,h,.28,'#e9e4d8',1,ry)}
    for(const s of[-1,1])quad(o,P(-w/2-.4,h-.25,s*(d/2+.5)),P(w/2+.4,h-.25,s*(d/2+.5)),P(w/2+.4,h+d*.34,0),P(-w/2-.4,h+d*.34,0),'#3d3a3c',1,.8);for(const s of[-1,1]){const a=P(s*w/2,h,-d/2),b=P(s*w/2,h,d/2),t=P(s*w/2,h+d*.32,0);quad(o,a,b,t,t,c,.9)}
    for(const a of[-.28,.22]){const q=P(a*w,1,d/2+.03);box(o,q[0],1,q[2],1.100,1,.08,'#e9e4d8',1,ry);const e=P(a*w,1.120,d/2+.08);box(o,e[0],1.120,e[2],.86,.76,.06,'#39434d',1,ry)}const q=P(0,0,d/2+.04);box(o,q[0],0,q[2],1,2,.08,'#4a4a42',1,ry)};
  hut(-24,-17,9,5,2.600,.12);hut(27,-19.500,4.500,3.500,2.200,-.3,'#7b2b22');hut(48,66,8,5,2.600,-Math.PI/2);
  // hemmagjord resultattavla
  for(const s of[-1,1])box(o,6+s*1.500,0,-10,.14,2.900,.14,old);box(o,6,1.550,-10,3.300,1.500,.1,'#27382c');box(o,6,3.020,-10,3.500,.1,.16,wood);for(const s of[-.7,.7])box(o,6+s,1.750,-9.920,.62,.85,.04,'#e9e4d8');
  // träbänkar, stolpar med varsin lampa, nät bakom målen
  for(const z of[40,65]){box(o,-36.400,.42,z,.4,.07,3.200,wood);for(const s of[-1.300,1.300])box(o,-36.400,0,z+s,.3,.42,.1,old)}
  const lamps=[];for(const[x,z]of[[-39.5,18],[39.5,18],[-39.5,87],[39.5,87]]){box(o,x,0,z,.24,8.500,.24,old);box(o,x*.985,8.300,z,.9,.12,.14,old);lamps.push([x*.97,8.200,z])}floods(lamps,{cols:1,rows:1,size:.42,halo:4.500,color:[2.500,2.300,1.800],op:.5});
  const nv=[];for(const z of[-8.800,113.800]){for(const x of[-9,0,9])box(o,x,0,z,.12,5,.12,old);for(let x=-9;x<=9;x+=.45)nv.push(x,0,z,x,4.900+.12*Math.cos(x*.7),z);for(let y=.2;y<5;y+=.45)nv.push(-9,y,z,9,y,z)}add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(nv,3)),new THREE.LineBasicMaterial({color:'#3f4a44',transparent:true,opacity:.30,depthWrite:false})));
  const t=[];for(let i=0;i<(MOB?420:700);i++){const e=Math.random(),s=Math.random()<.5?-1:1;let x,z;if(e<.62){x=s*(37.6+rnd(-.5,1)*(Math.random()<.6?1:9));z=rnd(-8,113)}else{x=rnd(-37,37);z=s<0?-6.600-rnd(0,1)*(Math.random()<.5?1:9):111.700+rnd(0,1)*4}const h=rnd(.22,.62);t.push([x,z,h*1.150,h,Math.random()<.4?1:0,rnd(.6,1)])}sprites(t,paintTufts(),2,'#c9cfa8',.35)},

function(){ // 1 Idrottsplatsen
  const o=S.geo;forest(520,34,86,[2,2,0,1,3],'#fff0d0');rail(-37.5,37.5,-6.500,111.500,1.050,2.500,'#e6e8ea');
  stand({x:-41,z:52.5,ry:-Math.PI/2,len:46,rows:8,run:.85,up:.45,y:1,base:'#d9d6cd',step:'#9a9a98',seat:'#2f5f9e',wall:'#c9c4b8',fill:.82,roof:{h:7.600,color:'#7c2f2a',under:'#8d8578',over:.6,posts:6,edge:'#f0ece2',tilt:.9}});
  // gräsvall med stående på andra sidan
  for(const z0 of[4]){const W=96;quad(o,[40.5,0,z0+W],[40.5,0,z0],[50,3.200,z0],[50,3.200,z0+W],'#587a38',.75,1);quad(o,[50,3.200,z0+W],[50,3.200,z0],[60,0,z0],[60,0,z0+W],'#4d6d33',.9,.7);for(let i=0;i<150;i++){const k=Math.random(),x=mix(41,49,k);S.fans.push(x,mix(.2,2.850,k)+.12,rnd(z0+3,z0+W-3),-1,0,1.100)}}
  for(let i=0;i<34;i++)person(38.250+rnd(0,.5),rnd(6,100),-1,0);for(let i=0;i<16;i++)person(rnd(-30,30),-7.300-rnd(0,.5),0,1);
  // klubbhus med altan bakom målet
  {const x=-20,z=-20;box(o,x,0,z,22,3.200,8,'#efe9dc');box(o,x,3.200,z,23.200,.3,9.400,'#4a4a50');box(o,x,3.500,z-1,21,.9,6,'#5a5a62');for(let i=0;i<7;i++)box(S.glow,x-9+i*3,1,z+4.030,1.900,1.300,.06,'#ffcf87',.85);box(o,x+9.500,0,z+4.040,1.100,2.200,.08,'#7c2f2a');box(o,x,2.700,z+4.050,8,.42,.08,'#2f5f9e')}
  {const x=24,z=-17;box(o,x,0,z,7,2.700,4,'#c9b48c');box(o,x,2.700,z+.4,7.800,.22,5.400,'#7c2f2a');box(S.glow,x,1.050,z+2.030,4.800,1.150,.05,'#ffd9a0',.9);for(let i=0;i<6;i++)person(x-3+i*1.100+rnd(-.2,.2),z+3.600+rnd(0,.8),0,1)} // kiosk
  for(const z of[42,63]){box(o,-37,0,z,.12,2,5,'#dfe5ea',.8);box(o,-36.350,1.950,z,1.500,.1,5.200,'#2f5f9e');for(const s of[-2.500,2.500])box(o,-36.500,0,z+s,1.100,1.900,.08,'#dfe5ea',.7)}
  for(let i=0;i<6;i++){const x=-34+i*4.200;if(x>-10)break;box(o,x,0,-11.500,.09,7,.09,'#eef0f2');const c=['#2f5f9e','#ffcf3f','#eef0f2'][i%3];quad(o,[x,5.400,-11.500],[x+2.100,5.250,-11.200],[x+2.100,6.550,-11.100],[x,6.800,-11.500],c)}
  const wb=new THREE.MeshLambertMaterial({map:ads});ad(0,-6.400,0,70,wb,.85);ad(37.42,52.5,-Math.PI/2,60,wb,.85);
  const at=[];for(const x of[-42.5,42.5])for(const z of[12,93]){box(o,x,0,z,.3,15,.3,'#aeb4bd');box(o,x*.995,14.700,z,.2,1.100,3.200,'#8a909a');at.push([x*.985,14.900,z])}floods(at,{cols:3,rows:1,size:.6,gap:.95,halo:9,color:[3,2.800,2.300],op:.45})},

function(){ // 2 Stadsvallen
  const o=S.geo,B2='#2b4f8f';
  stand({x:-41,z:52.5,ry:-Math.PI/2,len:100,rows:16,run:.85,up:.5,y:1.200,base:'#c8ccd6',step:'#74767f',seat:B2,wall:'#596074',fill:.95,roof:{h:13.500,color:'#5b6274',under:'#474c5e',over:1.500,posts:9,edge:'#e4e8f2',tilt:1.400}});
  stand({x:41,z:52.5,ry:Math.PI/2,len:100,rows:14,run:.85,up:.48,y:1.200,base:'#c8ccd6',step:'#74767f',seat:B2,wall:'#596074',fill:.95,roof:{h:12,color:'#5b6274',under:'#474c5e',over:1.200,posts:9,edge:'#e4e8f2',tilt:1.200}});
  stand({x:0,z:-10,ry:Math.PI,len:64,rows:11,run:.85,up:.48,y:1.200,base:'#c8ccd6',step:'#74767f',seat:B2,wall:'#596074',fill:.95,roof:{h:9.800,color:'#5b6274',under:'#474c5e',over:.8,posts:6,edge:'#e4e8f2',tilt:1}});
  stand({x:0,z:117.500,ry:0,len:64,rows:10,run:.85,up:.48,y:1.200,base:'#c8ccd6',step:'#74767f',seat:B2,wall:'#596074',fill:.95});
  const at=[];for(const x of[-46,46])for(const z of[-14,119]){mast(x,z,31,1.100);box(o,x*.99,30.500,z+(z<0?.6:-.6),5.500,4.600,.3,'#6d7280',1,Math.atan2(-x,52.5-z));at.push([x*.975,31.200,z+(z<0?1.300:-1.300)])}floods(at,{cols:6,rows:5,size:.62,gap:.84,halo:26,op:.62});
  ads4(new THREE.MeshLambertMaterial({map:ads,emissive:L('#ffffff'),emissiveMap:ads,emissiveIntensity:.35}));
  // staden bakom: hus med tända fönster, tak och ett kyrktorn
  const C=['#a8775a','#c2a37c','#8d6b62','#b58a6a','#9a8f86','#c9b79a'];for(let i=0;i<64;i++){const a=i/64*6.283,k=rnd(0,1),x=Math.cos(a)*(70+k*38),z=52.5+Math.sin(a)*(98+k*34),h=rnd(8,17)+k*7,w=rnd(9,15),d=rnd(8,12),ry=Math.atan2(-x,52.5-z),c=C[i%6],N=Math.sin(ry),Q=Math.cos(ry),P=(u,y,v)=>[x+u*Q+v*N,y,z-u*N+v*Q];box(o,x,0,z,w,h,d,c,.55,ry);for(const s of[-1,1])quad(o,P(-w/2-.3,h-.2,s*(d/2+.4)),P(w/2+.3,h-.2,s*(d/2+.4)),P(w/2+.3,h+3.200,0),P(-w/2-.3,h+3.200,0),'#4b3036',.8,.6);for(const s of[-1,1])quad(o,P(s*w/2,h,-d/2),P(s*w/2,h,d/2),P(s*w/2,h+3.100,0),P(s*w/2,h+3.100,0),c,.5);
    for(let y=h-2.400;y>3;y-=2.700)for(let u=-w/2+1.300;u<w/2-.8;u+=2)if(Math.random()<.42){const q=P(u,y,d/2+.06);box(S.glow,q[0],y,q[2],.8,1.200,.05,Math.random()<.8?'#ffc67a':'#ffe9c4',rnd(.45,.95),ry)}}
  box(o,-34,0,-66,7,30,7,'#b9a487',.6);{const p=[-34,52,-66];for(const[a,b]of[[[-38,30,-62],[-30,30,-62]],[[-30,30,-62],[-30,30,-70]],[[-30,30,-70],[-38,30,-70]],[[-38,30,-70],[-38,30,-62]]])quad(o,a,b,p,p,'#4f7a6c',.75)}box(S.glow,-34,24,-62.450,2.400,2.400,.05,'#ffe0a8',.9)},

function(){ // 3 Kvällsarenan
  const ROWS=16,TIER=[{d:0,y:1.350,up:.5,run:.85},{d:11.5,y:12.4,up:.64,run:.82}];
  TIER.forEach((t,k)=>{const front=k?t.y-2.300:0;strip(t.d,front,t.d,t.y+.55,k?'#2b2740':'#1b1a2b');strip(t.d,t.y+.55,t.d+.12,t.y+.55,'#9aa0b5');
    for(let i=0;i<ROWS;i++){const d=t.d+.12+i*t.run,y=t.y+i*t.up,s=1-.5*(i/ROWS)*(k?.8:1);strip(d,y,d+t.run,y,'#5a5a6c',s);strip(d+t.run,y,d+t.run,y+t.up,'#3a3a63',s);seatRow(d+t.run*.5,y,s*(k?.82:1))}});
  {const d=TIER[0].d+ROWS*.85+.12,y=TIER[0].y+ROWS*.5;strip(d,y,d,TIER[1].y-.3,'#211d33');strip(d-.05,y+1,d-.05,y+1.900,'#ffd9a0',1.100,S.glow); // loger med ljus i fönstren
    strip(TIER[1].d,TIER[1].y-2.300,d,TIER[1].y-1.700,'#262238');
    strip(9.500,26.2,9.500,27.4,'#cfd3e2',.6);strip(9.500,26.2,30,28.5,'#2a2a3c');strip(9.500,27.4,30,29.7,'#4b4b60');strip(TIER[1].d+ROWS*.82,TIER[1].y+ROWS*.64,28,28.6,'#1c1a2a');strip(9.700,26.12,10.1,26.12,'#eaf2ff',2.500,S.glow)}
  {const list=[];for(const[x0,x1,z0]of[[-30,30,-11],[-30,30,116]])for(let i=0;i<=6;i++)list.push([[mix(x0,x1,i/6),z0<0?-20.5:125.5],[mix(x0,x1,i/6),z0<0?-40:145]]);for(const s of[-1,1])for(let i=0;i<=10;i++)list.push([[s*52,mix(2,103,i/10)],[s*71.5,mix(2,103,i/10)]]); // takstolar
    const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.35,.9,1),lit({color:L('#565a70'),roughness:.55}),list.length),o=new THREE.Object3D();list.forEach(([a,b],i)=>{o.position.set((a[0]+b[0])/2,26.8,(a[1]+b[1])/2);o.scale.set(1,1,Math.hypot(b[0]-a[0],b[1]-a[1]));o.lookAt(b[0],28.8,b[1]);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;add(im)}
  ads4(flat({map:ads,side:THREE.FrontSide}));const at=[];for(const s of[-1,1])for(const z of[8,37.7,67.3,97])at.push([s*51.3,27.6,z]);for(const x of[-19,19])at.push([x,27.6,-19.8],[x,27.6,124.8]);floods(at)},

function(){ // 4 Storarenan
  const T=[{d:0,y:1.350,up:.5,run:.85,n:14},{d:10.5,y:12.2,up:.68,run:.82,n:20}],led=flat({map:ads,side:THREE.DoubleSide,color:new THREE.Color(1.150,1.150,1.150)});
  T.forEach((t,k)=>{strip(t.d,k?t.y-2.600:0,t.d,t.y+.55,k?'#1d2340':'#141a30');strip(t.d,t.y+.55,t.d+.14,t.y+.55,'#dfe6ff');
    for(let i=0;i<t.n;i++){const d=t.d+.14+i*t.run,y=t.y+i*t.up,s=1-.42*(i/t.n);strip(d,y,d+t.run,y,'#4a5272',s);strip(d+t.run,y,d+t.run,y+t.up,'#28356e',s);seatRow(d+t.run*.5,y,s*(k?.88:1))}});
  const a=T[0].d+T[0].n*.85+.14,y0=T[0].y+T[0].n*.5,b=T[1];strip(a,y0,a,b.y-.3,'#171c34');strip(a-.05,y0+.7,a-.05,y0+1.900,'#bfe0ff',1.150,S.glow);strip(b.d,b.y-2.600,a,b.y-1.900,'#1a2038');
  ribbon(b.d-.08,b.y-2.350,b.y-1.050,led,52);strip(b.d-.1,b.y-.85,b.d-.1,b.y-.7,'#5fa8ff',2,S.glow);
  // taket: ljus duk mellan ribbor, med lysande innerkant
  const top=b.y+b.n*b.up,e=b.d+b.n*b.run,d0=6.500,Y=top+5.500;strip(e+.2,top,e+3,Y+3,'#151a30');strip(d0,Y,e*.62,Y+3.200,'#aebdf2',.62);strip(e*.62,Y+3.200,e+3,Y+3,'#7f90cc',.5);strip(d0,Y,d0,Y+1.700,'#e8eeff',.9);strip(d0,Y+1.700,e+3,Y+5,'#39415f');
  strip(d0-.05,Y+.15,d0-.05,Y+.42,'#ffffff',3,S.glow);strip(d0-.05,Y+1.250,d0-.05,Y+1.420,'#5fa8ff',2.400,S.glow);strip(e*.62,Y+3.120,e*.62+.5,Y+3.120,'#cfe0ff',1.700,S.glow);
  {const i0=ringPath(d0,6,7),i1=ringPath(e*.62,6,7),i2=ringPath(e+3,6,7),o=S.geo;for(let i=0;i<i0.length-1;i++)for(const[p,q,u,v]of[[i0,i1,Y,Y+3.200],[i1,i2,Y+3.200,Y+3]]){const A=p[i],Q=q[i];quad(o,[A[0],u-.7,A[1]],[Q[0],v-.7,Q[1]],[Q[0],v,Q[1]],[A[0],u,A[1]],'#8d9ac4',.6)}}
  const m=flat({map:boardTex(false),fog:false,color:new THREE.Color(1.200,1.200,1.200)});for(const s of[-1,1]){const z=52.5+s*(BOWL.cz+BOWL.r+b.d-1.500),ry=s<0?0:Math.PI;box(S.geo,0,Y-10.400,z+s*.35,24,8.800,.4,'#0c1022');screen(0,Y-6,z,ry,22.500,m);for(const x of[-9,9])box(S.geo,x,Y-1.700,z+s*.3,.25,3,.25,'#5a648a')}
  ads4(flat({map:ads,side:THREE.FrontSide,color:new THREE.Color(1.100,1.100,1.100)}));
  const at=[];for(const s of[-1,1])for(const z of[4,28,52.5,77,101])at.push([s*(BOWL.cx+BOWL.r+d0-.6),Y+.9,z]);for(const x of[-22,0,22])for(const s of[-1,1])at.push([x,Y+.9,52.5+s*(BOWL.cz+BOWL.r+d0-.6)]);floods(at,{cols:10,rows:2,size:.56,gap:.74,halo:20,color:[4,4.100,4.500],op:.5});
  S.sticks={part:.3,colors:['#ffffff'],flash:1,size:.9};live.push((dt,t)=>{ads.offset.x=t*.012%1;flash(t)})},

function(){ // 5 Nova: sadelformad skål, öppen mot neonstaden
  const N=12,K=12,run=.84,cy='#35dcff',mg='#ff4be8',vi='#8a5cff',o=S.geo,G=S.glow,at=(d,i)=>rings.get(d)||rings.set(d,ringPath(d,N,K)).get(d),rings=new Map(),n=ringPath(0,N,K).length;
  const yOf=i=>1.350+i*.5+i*i*.0075; // brantare ju högre upp
  // antal rader på varje plats: 34 längs sidorna, 9 bakom målen
  const p0=ringPath(0,N,K),most=p0.map(([x,z])=>{const c=Math.abs(Math.cos(Math.atan2((z-52.5)/66,x/42.5)));return 9+25*Math.pow(clamp((c-.12)/.88,0,1),.85)});
  for(let i=0;i<34;i++){const d=.12+i*run,a=at(d),b=at(d+run),y=yOf(i),Y=yOf(i+1),k=1-.3*i/34;for(let j=0;j<n-1;j++){if(i>=(most[j]+most[j+1])/2)continue;const A=a[j],B1=a[j+1],C=b[j],E=b[j+1];quad(o,[A[0],y,A[1]],[B1[0],y,B1[1]],[E[0],y,E[1]],[C[0],y,C[1]],'#3a3a66',k);quad(o,[C[0],y,C[1]],[E[0],y,E[1]],[E[0],Y,E[1]],[C[0],Y,C[1]],'#231c50',k);
      const w=Math.hypot(B1[0]-A[0],B1[1]-A[1]),q=Math.max(0,Math.floor(w/.66)),nx=-(E[0]-B1[0]+C[0]-A[0]),nz=-(E[1]-B1[1]+C[1]-A[1]),l=Math.hypot(nx,nz)||1;for(let s=0;s<q;s++){const u=(s+.5)/q;S.fans.push(mix((A[0]+C[0])/2,(B1[0]+E[0])/2,u),y,mix((A[1]+C[1])/2,(B1[1]+E[1])/2,u),nx/l,nz/l,k*.95)}}
    // lysande trappor
    for(let j=N>>1;j<n-1;j+=(N>>1))if(i<most[j]-.5){const A=a[j],C=b[j],B1=a[j+1],w=Math.hypot(B1[0]-A[0],B1[1]-A[1])||1,ux=(B1[0]-A[0])/w*.12,uz=(B1[1]-A[1])/w*.12;quad(G,[A[0]-ux,y+.04,A[1]-uz],[A[0]+ux,y+.04,A[1]+uz],[C[0]+ux,y+.04,C[1]+uz],[C[0]-ux,y+.04,C[1]-uz],cy,.9)}}
  strip(0,0,0,1.900,'#100c2a');strip(-.03,1.500,-.03,1.620,cy,2.200,G);strip(0,1.900,.14,1.900,'#8fa0ff');
  // kanten följer sadelformen: mörkt skal, ljuslinje och en tunn glasvinge inåt
  const at2=(j,q,dy=0)=>{const i=most[j]+q,a=ringPathAt(j,.12+i*run);return[a[0],yOf(i)+dy,a[1]]},ringPathAt=(j,d)=>{const q=p0[j],cx=clamp(q[0],-BOWL.cx,BOWL.cx),cz=clamp(q[1]-52.5,-BOWL.cz,BOWL.cz)+52.5,l=Math.hypot(q[0]-cx,q[1]-cz)||1;return[cx+(q[0]-cx)/l*(BOWL.r+d),cz+(q[1]-cz)/l*(BOWL.r+d)]};
  const wing={p:[],c:[],u:[]};let run2=0;
  for(let j=0;j<n-1;j++){const h=q=>(most[q]-9)/25,a=at2(j,.4),b=at2(j+1,.4),A=at2(j,1.600,1.500),Q=at2(j+1,1.600,1.500);quad(o,a,b,Q,A,'#171136',1,.8);quad(o,A,Q,[Q[0]*1.040,0,(Q[2]-52.5)*1.040+52.5],[A[0]*1.040,0,(A[2]-52.5)*1.040+52.5],'#120d2c');quad(G,[a[0],a[1]+.2,a[2]],[b[0],b[1]+.2,b[2]],[b[0],b[1]+.55,b[2]],[a[0],a[1]+.55,a[2]],cy,2.200);quad(G,[A[0],A[1]-.1,A[2]],[Q[0],Q[1]-.1,Q[2]],[Q[0],Q[1]+.28,Q[2]],[A[0],A[1]+.28,A[2]],mg,1.900);
    const V=(q,t)=>{const s=h(q),P=at2(q,1.600,1.500),I=ringPathAt(q,.12+(most[q]+1.600)*run-(4+15*s)*t);return[I[0],P[1]+Math.sin(t*1.570)*(1.500+6.500*s),I[1]]},w=Math.hypot(b[0]-a[0],b[2]-a[2])/7;
    for(let t=0;t<4;t++){const u=t/4,v=(t+1)/4;quad(wing,V(j,u),V(j+1,u),V(j+1,v),V(j,v),'#fff');wing.u.push(run2,u*2,run2+w,u*2,run2+w,v*2,run2,u*2,run2+w,v*2,run2,v*2);if(j%2===0){const s=V(j,u),e=V(j,v);quad(o,[s[0],s[1]-.5,s[2]],[e[0],e[1]-.5,e[2]],e,s,'#c9d0ff',.8);if(j%4===0)quad(G,[s[0],s[1]-.62,s[2]],[e[0],e[1]-.62,e[2]],[e[0],e[1]-.5,e[2]],[s[0],s[1]-.5,s[2]],t%2?mg:vi,2)}}
    const s=V(j,1),e=V(j+1,1);quad(G,s,e,[e[0],e[1]+.3,e[2]],[s[0],s[1]+.3,s[2]],cy,2.600);run2+=w}
  const hexT=tex(256,222,(g,W,H)=>{g.fillStyle='#0a1a4a';g.fillRect(0,0,W,H);g.strokeStyle='#4fd8ff';g.lineWidth=5;const r=W/3,h=H/2;for(const[x,y]of[[0,0],[W,0],[W/2,h],[0,H],[W,H],[W/2,-h],[W/2,H+h]]){g.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.stroke()}});hexT.wrapS=hexT.wrapT=THREE.RepeatWrapping;add(new THREE.Mesh(toGeo(wing),light({map:hexT,opacity:.34})));
  // skyltar som hologram, på två höjder
  const holo=light({map:ads,color:new THREE.Color(1.250,1.250,1.250)});ads4(flat({map:ads,side:THREE.FrontSide,color:new THREE.Color(1.100,1.100,1.100)}));
  // svävande ringar över planen
  const halo=(r,y,w,c,seg,part,k=2.400)=>{const q=dull();for(let i=0;i<seg;i++){if(i%part===part-1)continue;const a=i/seg*6.283,b=(i+1)/seg*6.283,A=[Math.cos(a),Math.sin(a)],E=[Math.cos(b),Math.sin(b)];quad(q,[A[0]*r,0,A[1]*r],[E[0]*r,0,E[1]*r],[E[0]*r,w,E[1]*r],[A[0]*r,w,A[1]*r],c,k);quad(q,[A[0]*r,0,A[1]*r],[E[0]*r,0,E[1]*r],[E[0]*(r+w*1.600),0,E[1]*(r+w*1.600)],[A[0]*(r+w*1.600),0,A[1]*(r+w*1.600)],c,k*.55)}const m=new THREE.Mesh(toGeo(q),S.glowMat);m.position.set(0,y,52.5);m.userData.move=true;add(m);return m};
  const h1=halo(27,35,.9,cy,96,6),h2=halo(31.5,38,.5,mg,96,3),h3=halo(22.5,33,.35,'#ffffff',96,2,2);live.push((dt,t)=>{h1.rotation.y=t*.12;h2.rotation.y=-t*.18;h3.rotation.y=t*.3;h1.position.y=35+Math.sin(t*.7)*.4;h2.position.y=38+Math.sin(t*.7+1)*.5});
  floods([[0,34.5,27],[0,34.5,78],[-25,34.5,52.5],[25,34.5,52.5],[-18,34.5,34],[18,34.5,34],[-18,34.5,71],[18,34.5,71]],{cols:7,rows:1,size:.7,gap:.95,halo:15,color:[3.600,4.200,5],op:.5});
  // hologram: ställningen bakom målen och en boll som snurrar över staden
  const hm=light({map:boardTex(true),fog:false,color:new THREE.Color(1.500,1.500,1.500)}),hb=flat({color:L('#0a0a34'),transparent:true,opacity:.72,depthWrite:false,fog:false});for(const s of[-1,1]){const z=52.5+s*78;screen(0,23,z,s<0?0:Math.PI,40,hm);const q=screen(0,23,z+s*.3,s<0?0:Math.PI,40,hb);q.renderOrder=-1}
  {const g=new THREE.IcosahedronGeometry(6.500,1),e=new THREE.EdgesGeometry(g,1);g.dispose();const b=new THREE.LineSegments(e,new THREE.LineBasicMaterial({color:new THREE.Color(.5,2.200,3),transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));b.position.set(0,45,-42);b.userData.move=true;add(b);const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:L('#5fbcff'),blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:.5}));f.position.set(0,45,-42);f.scale.set(34,34,1);add(f);live.push((dt,t)=>{b.rotation.y=t*.5;b.rotation.x=t*.21})}
  // ljuskäglor från kanten
  {const q=new THREE.PlaneGeometry(1,1);q.translate(0,.5,0);const bt=tex(64,256,(g,W,H)=>{const d=g.createImageData(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=Math.abs(x/W-.5)*2,v=1-y/H,w=.12+.88*v,a=Math.pow(clamp(1-u/w,0,1),1.500)*Math.pow(1-v,1.300)*200;d.data.set([255,255,255,a],(y*W+x)*4)}g.putImageData(d,0,0)}),spots=[];[[-60,10],[60,10],[-60,95],[60,95],[-30,-22],[30,-22]].forEach(([x,z],i)=>{const a=new THREE.Mesh(q,light({map:bt,color:L(i%2?mg:cy),fog:false,opacity:.55}));a.position.set(x,Math.abs(x)>40?30:9,z);a.scale.set(16,105,1);a.userData.move=true;add(a);spots.push(a)});live.push((dt,t)=>spots.forEach((a,i)=>{a.rotation.set(0,Math.atan2(cam.position.x-a.position.x,cam.position.z-a.position.z),Math.sin(t*.45+i*1.700)*.42,'YXZ')}))}
  // neonstaden
  {const wt=tex(256,512,(g,W,H)=>{g.fillStyle='#070616';g.fillRect(0,0,W,H);for(let y=4;y<H;y+=8)for(let x=4;x<W;x+=8){const r=Math.random();if(r<.46){g.fillStyle=r<.2?'#7fdcff':r<.33?'#c58bff':r<.42?'#ff86e6':'#ffe6b8';g.globalAlpha=rnd(.25,1);g.fillRect(x,y,5,4);g.globalAlpha=1}}});wt.wrapS=wt.wrapT=THREE.RepeatWrapping;const c={p:[],c:[],u:[]};
    for(let i=0;i<120;i++){const a=i/120*6.283+rnd(-.02,.02),k=Math.random(),x=Math.cos(a)*(105+k*95),z=52.5+Math.sin(a)*(112+k*110),end=Math.pow(Math.abs(Math.sin(a)),2),h=rnd(18,46)+k*34+(Math.random()<.16?rnd(25,60):0)*end,w=rnd(9,18),ry=Math.atan2(-x,52.5-z),C=Math.cos(ry)*w/2,Q=-Math.sin(ry)*w/2,X=Math.sin(ry)*w/2,Z=Math.cos(ry)*w/2,b=rnd(.9,1.700);
      for(const[p,q]of[[[-C+X,-Q+Z],[C+X,Q+Z]],[[C+X,Q+Z],[C-X,Q-Z]],[[-C-X,-Q-Z],[-C+X,-Q+Z]]]){quad(c,[x+p[0],0,z+p[1]],[x+q[0],0,z+q[1]],[x+q[0],h,z+q[1]],[x+p[0],h,z+p[1]],'#fff',b*.7,b);const u=Math.random(),e=w/26,v=h/52;c.u.push(u,0,u+e,0,u+e,v,u,0,u+e,v,u,v)}
      const T=[cy,mg,vi,'#ffffff'][i%4];if(i%3===0){for(const s of[-1,1]){const e=.35,px=x+X+C*s,pz=z+Z+Q*s;quad(G,[px-C/w*e,0,pz-Q/w*e],[px+C/w*e,0,pz+Q/w*e],[px+C/w*e,h,pz+Q/w*e],[px-C/w*e,h,pz-Q/w*e],T,.6,1.800)}}quad(G,[x+X-C,h,z+Z-Q],[x+X+C,h,z+Z+Q],[x+X+C,h+.8,z+Z+Q],[x+X-C,h+.8,z+Z-Q],T,1.500);if(i%5===0){box(o,x,h,z,.5,14,.5,'#6a6aa0');box(G,x,h+14,z,.9,.9,.9,'#ff3050',2.500)}}
    add(new THREE.Mesh(toGeo(c),flat({map:wt,vertexColors:true})))}
  // farkoster i banor mellan husen
  {const M=70,pos=new Float32Array(M*3),cc=new Float32Array(M*3),q=[...Array(M)].map((_,i)=>({a:rnd(0,6.283),r:rnd(92,118),y:26+(i%4)*7+rnd(-1,1),v:(i%2?1:-1)*rnd(.05,.09)}));q.forEach((_,i)=>{const c=col(i%2?'#ff5a4a':'#dff4ff');cc.set([c.r*2,c.g*2,c.b*2],i*3)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(cc,3));const m=new THREE.Points(g,new THREE.PointsMaterial({map:glow,size:4.500,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.frustumCulled=false;add(m);live.push((dt,t)=>{q.forEach((e,i)=>{const a=e.a+t*e.v;pos[i*3]=Math.cos(a)*e.r;pos[i*3+1]=e.y;pos[i*3+2]=52.5+Math.sin(a)*(e.r+8)});g.attributes.position.needsUpdate=true})}
  S.sticks={part:.42,colors:[cy,cy,mg,fanKit],wave:1,size:1.150};live.push((dt,t)=>{ads.offset.x=t*.02%1;turfU.tm.value=t%200;flash(t)})}];

// lamporna blinkar vid mål
function flash(t){const c=G.cheer>.05&&!still?1+G.cheer*(.5+.5*Math.sin(t*16))*1.300:1;S.glowMat.color.setScalar(c)}

// ---------- Byt arena ----------
function wipeOut(){if(!root)return;scene.remove(root);const seen=new Set();root.traverse(o=>{if(!o.geometry&&!o.material)return;if(o.geometry&&!o.isSprite)o.geometry.dispose();for(const m of[].concat(o.material||[])){if(m===crowdMat||seen.has(m))continue;seen.add(m);for(const t of[m.map,m.emissiveMap])if(t&&!t.keep)t.dispose();m.dispose()}});root=null;live=[];board=null}
let env=null;
function set(k){k=clamp(k|0,0,LEVELS.length-1);if(k===lv)return;wipeOut();lv=k;const m=MOOD[k];root=new THREE.Group();S={geo:dull(),glow:dull(),fans:[],sticks:null,glowMat:flat({vertexColors:true})};
  Object.assign(LOOK,m.look);R.toneMappingExposure=LOOK.exposure;sun.color.set(LOOK.tint);sun.intensity=LOOK.key;hemi.intensity=LOOK.fill;hemi.color.set(m.hemi[0]);hemi.groundColor.set(m.hemi[1]);scene.fog.color.copy(L(m.fog[0]));scene.fog.near=m.fog[1];scene.fog.far=m.fog[2];
  const old=sky.material.map,oe=env;sky.material.map=skyPaint(SKY[m.sky]);sky.material.needsUpdate=true;sky.rotation.y=SKY[m.sky].turn*Math.PI;old?.dispose();env=envPaint(sky.material.map,m.env);scene.environment=env.texture;oe?.dispose();
  for(const q of['gA','gB','oA','oB','lineC','beamC'])if(m.turf[q])turfU[q].value.set(...m.turf[q]);for(const q of['bad','fade','pat','beam','open'])turfU[q].value=m.turf[q]||0;
  ads.offset.x=0;ads.wrapS=THREE.RepeatWrapping;adStyle=k>4?2:k>3?1:0;adDraw(ads.image.getContext('2d'),2048,64,adTeam);ads.needsUpdate=true;fanShare=m.share;crowdU.tint.value.setRGB(...(m.crowd||[1,1,1]));fanPaint();BUILD[k]();put();scene.add(root);goals()}
// målen: slitna stolpar på gärdet, lysande i Nova
function goals(w){if(w)white=w;if(!white)return;const m=white.post;m.color.copy(L(['#cfcabb','#f0f0ec'][lv]||'#f4f4f4'));m.roughness=lv?.3:.8;m.emissive.copy(L(lv===5?'#35dcff':'#000000'));m.emissiveIntensity=lv===5?.55:0;white.net.color.set(lv===5?'#8fe9ff':lv?'#e9edf5':'#b9bcae');white.net.opacity=lv===5?.6:lv?.42:.36}
let tick=0;function frame(dt,t){if(still)t=0;for(const f of live)f(dt,t);if(board&&++tick%15===0||board&&!shown)boardDraw()}
return{LEVELS,set,frame,goals,get level(){return lv},get vol(){return MOOD[lv].vol},get root(){return root}}
})();
Stadium.set(Math.min(store.team?.sh??store.team?.ar??0,store.team?.ar??0));
