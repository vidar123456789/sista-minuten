// Arenan: ljus, himmel, gräs, läktare, publik och bildens efterbehandling.
// Laddas efter renderaren och hjälpfunktionerna i index.html, före figurerna.

// ---------- Inställningar att skruva på ----------
const LOOK={exposure:.98,key:1.9,fill:.3,env:.55,bloom:.55,vignette:.32,grain:.018};

// ---------- Brus till moln, gräs och slitage ----------
const noise2=(()=>{const N=256,g=new Float32Array(N*N);for(let i=0;i<g.length;i++)g[i]=Math.random();
  const at=(x,y,p)=>g[(((y%p)+p)%p)*N+(((x%p)+p)%p)],one=(x,y,p)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(at(i,j,p),at(i+1,j,p),a),mix(at(i,j+1,p),at(i+1,j+1,p),a),b)};
  return(x,y,p,o=5)=>{let s=0,k=.5,t=0;for(let i=0;i<o;i++){s+=one(x,y,p)*k;t+=k;k*=.5;x*=2;y*=2;p=Math.min(N,p*2)}return s/t}})(); // upprepas efter p rutor
const pixels=(w,h,f)=>tex(w,h,g=>{const d=g.createImageData(w,h),a=d.data;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const c=f(x/w,y/h);a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2];a[i+3]=c[3]??255}g.putImageData(d,0,0)});

// ---------- Himmel ----------
const skyTex=pixels(1024,512,(u,v)=>{
  const e=clamp((.5-v)*2,0,1),stops=[[0,[255,176,112]],[.07,[240,140,112]],[.2,[150,110,150]],[.45,[62,78,140]],[1,[18,28,70]]];let i=0;while(i<stops.length-2&&e>stops[i+1][0])i++;
  const[a,b]=[stops[i],stops[i+1]],k=clamp((e-a[0])/(b[0]-a[0]),0,1),c=a[1].map((q,j)=>mix(q,b[1][j],k)),warm=.55+.45*Math.cos((u-.25)*6.283);
  const n=noise2(u*8,e*13,8,6),m=clamp((n-.5)*4,0,1)*clamp(e*9,0,1)*clamp(1.5-e*1.6,0,1)*.75,lit=[mix(120,255,warm*(1-e)),mix(98,168,warm*(1-e)),mix(130,140,warm*(1-e))];
  return c.map((q,j)=>mix(q*(j===2?1:.8+.2*warm),lit[j],m))});
const sky=mesh(new THREE.SphereGeometry(300,32,20),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,map:skyTex}),0,0,52.5,false);sky.rotation.y=Math.PI*.5;scene.add(sky);
scene.fog=new THREE.Fog(L('#6d6c93'),80,420);

// ---------- Ljus ----------
// Strålkastarna är huvudljuset. Reflexerna kommer från en liten kopia av arenan: himmel, mörk läktare, lampor och gräs.
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=LOOK.exposure;
{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(90,24,16),new THREE.MeshBasicMaterial({side:THREE.BackSide,map:skyTex})));
  const box=(w,h,d,x,y,z,c,k=1)=>{const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:L(c).multiplyScalar(k)}));a.position.set(x,y,z);s.add(a)};
  box(120,1,120,0,-3,0,'#3d7a35',.55);for(const[x,z,w,d]of[[-46,0,4,96],[46,0,4,96],[0,-46,96,4],[0,46,96,4]]){box(w,20,d,x,7,z,'#4a4358',.5);box(w*.9,1.6,d*.9,x*.96,19,z*.96,'#fff4dc',9)}
  const p=new THREE.PMREMGenerator(R);scene.environment=p.fromScene(s,.03).texture;p.dispose()}
const lit=(o={})=>new THREE.MeshStandardMaterial({roughness:.8,metalness:0,envMapIntensity:LOOK.env,...o});
scene.add(new THREE.HemisphereLight('#cfd8ff','#4c6a3c',LOOK.fill));
const sun=new THREE.DirectionalLight('#fff3df',LOOK.key);sun.castShadow=true;sun.shadow.mapSize.setScalar(MOB?1024:2048);
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:80});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=2.5;scene.add(sun,sun.target);

// ---------- Gräs ----------
// Linjerna räknas ut i shadern, så de är skarpa på alla avstånd.
const blades=tex(512,512,(g,w,h)=>{g.fillStyle='#7d7d7d';g.fillRect(0,0,w,h);for(let i=0;i<15000;i++){const x=Math.random()*w,y=Math.random()*h,l=rnd(7,21),a=rnd(-.75,.75)-Math.PI/2,v=rnd(62,205)|0;g.strokeStyle=`rgba(${v},${v},${v},.62)`;g.lineWidth=rnd(.8,2.1);
  for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const X=x+ox,Y=y+oy;if(X<-24||X>w+24||Y<-24||Y>h+24)continue;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(a)*l*.5,Y+Math.sin(a)*l*.5,X+Math.cos(a)*l+rnd(-3,3),Y+Math.sin(a)*l);g.stroke()}}});
blades.encoding=THREE.LinearEncoding;
const patchy=pixels(256,256,(u,v)=>{const a=noise2(u*6,v*6,6,5)*255,b=noise2(u*24+3,v*24+9,24,4)*255;return[a,b,0]});patchy.encoding=THREE.LinearEncoding;
for(const t of[blades,patchy])t.wrapS=t.wrapT=THREE.RepeatWrapping;
const turf=lit({color:'#ffffff',roughness:.92,envMapIntensity:.35});
turf.onBeforeCompile=s=>{s.uniforms.blades={value:blades};s.uniforms.patchy={value:patchy};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vW;uniform sampler2D blades,patchy;
float ln(float d,float a){return (1.-smoothstep(.06-a*.5,.06+a,abs(d)))*min(1.,.14/(a+.02));}
float rect(vec2 p,vec2 c,vec2 h,float a){vec2 q=abs(p-c)-h;float d=max(q.x,q.y);return ln(d,a);}
float lines(vec2 p,float a){vec2 q=vec2(abs(p.x),p.y>52.5?105.-p.y:p.y);
  float m=rect(p,vec2(0.,52.5),vec2(34.,52.5),a);if(q.x<34.)m=max(m,ln(q.y-52.5,a));m=max(m,ln(length(q-vec2(0.,52.5))-9.15,a));
  m=max(m,rect(q,vec2(0.,8.25),vec2(20.15,8.25),a));m=max(m,rect(q,vec2(0.,2.75),vec2(9.15,2.75),a));
  if(q.y>16.5)m=max(m,ln(length(q-vec2(0.,11.))-9.15,a));if(q.x<34.&&q.y>0.)m=max(m,ln(length(q-vec2(34.,0.))-1.,a));
  m=max(m,1.-smoothstep(.11,.11+a,length(q-vec2(0.,11.))));m=max(m,1.-smoothstep(.11,.11+a,length(q-vec2(0.,52.5))));return m;}`)
  .replace('#include <map_fragment>',`vec2 P=vW.xz;float aa=max(length(fwidth(P))*.75,.004);
vec2 n1=texture2D(patchy,P/61.).rg,n2=texture2D(patchy,P/17.+.3).rg;
float b1=texture2D(blades,P/1.35).r,b2=texture2D(blades,vec2(P.y,-P.x)/3.7+.21).r,near=1.-smoothstep(12.,60.,length(vW-cameraPosition));
float blade=mix(.5,b1*.62+b2*.38,.35+.65*near);
float st=sin(P.y*3.14159/5.5),band=smoothstep(-.16,.16,st+(n2.g-.5)*.25);bool pitch=abs(P.x)<37.&&P.y>-4.5&&P.y<109.5;
vec3 g=mix(vec3(.030,.098,.022),vec3(.044,.130,.028),band);g*=.72+.56*n1.r;g*=.80+.40*texture2D(patchy,P/5.3).g;g*=.25+1.5*blade;g=mix(g,g*vec3(1.35,1.12,.7),n2.g*.38);
vec2 q=vec2(P.x,P.y>52.5?105.-P.y:P.y);float wear=exp(-dot(q*vec2(.27,.42),q*vec2(.27,.42)))*.9+exp(-dot(P-vec2(0.,52.5),P-vec2(0.,52.5))*.25)*.4;wear*=smoothstep(.35,.7,n2.g*.6+blade*.4);
g=mix(g,vec3(.16,.115,.06)*(.6+.7*blade),clamp(wear,0.,.62));
float paint=lines(P,aa)*(.74+.26*smoothstep(.25,.55,blade));g=mix(g,vec3(.78,.82,.76),paint);
if(!pitch)g=mix(vec3(.035,.042,.055),vec3(.05,.058,.07),n2.r)*(.85+.3*blade);
diffuseColor.rgb=g;`)
  .replace('#include <normal_fragment_maps>',`{float e=1./512.;vec2 u=vW.xz/1.35;float h0=texture2D(blades,u).r,hx=texture2D(blades,u+vec2(e,0.)).r,hz=texture2D(blades,u+vec2(0.,e)).r;float k=1.6*(1.-smoothstep(5.,30.,length(vW-cameraPosition)));normal=normalize(normal+(viewMatrix*vec4((h0-hx)*k,0.,(h0-hz)*k,0.)).xyz);}`)};
const field=mesh(new THREE.PlaneGeometry(170,210),turf,0,0,52.5,false);field.rotation.x=-Math.PI/2;field.receiveShadow=true;scene.add(field);

// ---------- Läktare: en sammanhängande skål med två etage ----------
const BOWL={cx:30.5,cz:51.5,r:12}; // hörnens mittpunkter och radie i främsta raden
function ringPath(d,n=8){const o=[],r=BOWL.r+d;[[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]].forEach(([sx,sz,q])=>{for(let i=0;i<=n;i++){const a=(q+i/n)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);o.push([sx*BOWL.cx+c*r,52.5+sz*BOWL.cz+s*r])}});o.push(o[0]);return o}
const geo={p:[],c:[]},glowGeo={p:[],c:[]};
function strip(d0,y0,d1,y1,color,shade=1,out=geo){const a=ringPath(d0),b=ringPath(d1),c=L(color).multiplyScalar(shade);
  for(let i=0;i<a.length-1;i++){const A=[a[i][0],y0,a[i][1]],B1=[a[i+1][0],y0,a[i+1][1]],C1=[b[i][0],y1,b[i][1]],D1=[b[i+1][0],y1,b[i+1][1]];out.p.push(...A,...C1,...B1,...B1,...C1,...D1);for(let j=0;j<6;j++)out.c.push(c.r,c.g,c.b)}}
const ROWS=16,TIER=[{d:0,y:1.35,up:.5,run:.85},{d:11.5,y:12.4,up:.64,run:.82}],seats=[];
TIER.forEach((t,k)=>{const front=k?t.y-2.3:0;strip(t.d,front,t.d,t.y+.55,k?'#2b2740':'#1b1a2b');strip(t.d,t.y+.55,t.d+.12,t.y+.55,'#9aa0b5');
  for(let i=0;i<ROWS;i++){const d=t.d+.12+i*t.run,y=t.y+i*t.up,s=1-.5*(i/ROWS)*(k?.8:1);strip(d,y,d+t.run,y,'#5a5a6c',s);strip(d+t.run,y,d+t.run,y+t.up,'#3a3a63',s);seats.push({d:d+t.run*.5,y,s,k})}});
{const d=TIER[0].d+ROWS*.85+.12,y=TIER[0].y+ROWS*.5;strip(d,y,d,TIER[1].y-.3,'#211d33');strip(d-.05,y+1,d-.05,y+1.9,'#ffd9a0',1.1,glowGeo); // loger med ljus i fönstren
  strip(TIER[1].d,TIER[1].y-2.3,d,TIER[1].y-1.7,'#262238');
  strip(9.5,26.2,9.5,27.4,'#cfd3e2',.6);strip(9.5,26.2,30,28.5,'#2a2a3c');strip(9.5,27.4,30,29.7,'#4b4b60');strip(TIER[1].d+ROWS*.82,TIER[1].y+ROWS*.64,28,28.6,'#1c1a2a');strip(9.7,26.12,10.1,26.12,'#eaf2ff',2.5,glowGeo)}
const toGeo=o=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.computeVertexNormals();return g};
scene.add(mesh(toGeo(geo),lit({vertexColors:true,side:THREE.DoubleSide,roughness:.9,envMapIntensity:.6}),0,0,0,false),mesh(toGeo(glowGeo),new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),0,0,0,false));
// takstolar
{const n=ringPath(9.6,3),m=ringPath(29,3),list=[];const push=(a,b)=>list.push([a,b]);for(const[x0,x1,z0,z1]of[[-30,30,-11,-11],[-30,30,116,116]])for(let i=0;i<=6;i++)push([mix(x0,x1,i/6),z0<0?-20.5:125.5],[mix(x0,x1,i/6),z0<0?-40:145]);for(const s of[-1,1])for(let i=0;i<=10;i++)push([s*52,mix(2,103,i/10)],[s*71.5,mix(2,103,i/10)]);
  const im=new THREE.InstancedMesh(new THREE.BoxGeometry(.35,.9,1),lit({color:L('#565a70'),roughness:.55}),list.length),o=new THREE.Object3D();list.forEach(([a,b],i)=>{o.position.set((a[0]+b[0])/2,26.8,(a[1]+b[1])/2);o.scale.set(1,1,Math.hypot(b[0]-a[0],b[1]-a[1]));o.lookAt(b[0],28.8,b[1]);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;scene.add(im)}

// ---------- Publik ----------
// Varje åskådare är en målad bild på en skiva. Rörelsen räknas i shadern, så hela publiken är ett enda ritanrop.
const PW=64,PH=96,PC=8,PR=4,fanTex=tex(PW*PC,PH*PR,()=>{});
function fanPaint(kit='#ffd21f'){const g=fanTex.image.getContext('2d');g.clearRect(0,0,PW*PC,PH*PR);
  const skins=['#e8b894','#b87a50','#74462c','#f3cdb0','#d39a72'],hair=['#17121a','#3e2a1c','#8a6536','#5b3320','#9b9b9b'],other=['#d8dbe3','#22263a','#39415c','#8b2f3a','#5d6472','#1e1e26','#c9a98a','#2f5a46'];
  for(let i=0;i<PC*PR;i++){const x=(i%PC)*PW+PW/2,y=(i/PC|0)*PH,up=i%4===3,fan=i%5<2,c=fan?kit:other[i%other.length],s=skins[(i*7)%5],h=hair[(i*3)%5];
    g.save();g.beginPath();g.rect(x-PW/2+1,y+1,PW-2,PH-2);g.clip();g.lineCap='round';g.lineJoin='round';
    const arm=(d)=>{g.strokeStyle=c;g.lineWidth=10;g.beginPath();g.moveTo(x+d*14,y+50);if(up){g.lineTo(x+d*22,y+34);g.stroke();g.strokeStyle=s;g.lineWidth=7;g.beginPath();g.moveTo(x+d*22,y+32);g.lineTo(x+d*20,y+12);g.stroke()}else{g.lineTo(x+d*20,y+70);g.stroke();g.strokeStyle=s;g.lineWidth=7;g.beginPath();g.moveTo(x+d*20,y+72);g.lineTo(x+d*(i%2?6:14),y+84);g.stroke()}};
    g.fillStyle='#20222e';g.fillRect(x-16,y+80,32,20);const b=g.createLinearGradient(x-18,0,x+18,0);b.addColorStop(0,c);b.addColorStop(1,c);g.fillStyle=b;g.beginPath();g.moveTo(x-8,y+41);g.quadraticCurveTo(x-20,y+43,x-19,y+56);g.lineTo(x-16,y+88);g.lineTo(x+16,y+88);g.lineTo(x+19,y+56);g.quadraticCurveTo(x+20,y+43,x+8,y+41);g.fill();
    const sh=g.createLinearGradient(0,y+40,0,y+96);sh.addColorStop(0,'#0000');sh.addColorStop(1,'#000a');arm(-1);arm(1);g.globalCompositeOperation='source-atop';g.fillStyle=sh;g.fillRect(x-32,y+40,64,56);g.fillStyle='#00000038';g.fillRect(x+4,y+38,28,58);g.globalCompositeOperation='source-over';
    g.fillStyle=s;g.fillRect(x-4.500,y+32,9,11);g.beginPath();g.ellipse(x,y+24,8.500,11,0,0,7);g.fill();g.fillStyle='#0000002e';g.beginPath();g.ellipse(x+3,y+26,6,9,0,0,7);g.fill();
    g.fillStyle=h;g.beginPath();g.ellipse(x,y+18,9.500,8,0,Math.PI,0);g.fill();if(i%3===0){g.beginPath();g.ellipse(x,y+20,10,11,0,Math.PI*.9,Math.PI*.1);g.fill()}
    if(fan&&i%3===1){g.fillStyle='#f4f4f4';g.fillRect(x-10,y+39,20,6);g.fillStyle=kit;for(let k=-10;k<10;k+=8)g.fillRect(x+k,y+39,4,6)}g.restore()}
  fanTex.needsUpdate=true}
fanPaint();
const crowdU={map:{value:fanTex},time:{value:0},near:{value:0},cheer:{value:0},...THREE.UniformsUtils.clone(THREE.UniformsLib.fog)};
{const pos=[],dat=[],dir=[];
  for(const{d,y,s,k}of seats){const r=BOWL.r+d,put=(x,z,nx,nz)=>{if(Math.random()<.055)return;pos.push(x+rnd(-.07,.07),y,z+rnd(-.05,.05));dir.push(nx,nz);dat.push(Math.random()*PC*PR|0,Math.random(),s*(k?.82:1)*rnd(.75,1.1))},step=.66;
    for(let x=-BOWL.cx;x<BOWL.cx;x+=step){if((x+60)%12.200<1.200)continue;put(x,52.5-BOWL.cz-r,0,1);put(x,52.5+BOWL.cz+r,0,-1)}
    for(let z=-BOWL.cz;z<BOWL.cz;z+=step){if((z+60)%12.875<1.200)continue;put(-BOWL.cx-r,52.5+z,1,0);put(BOWL.cx+r,52.5+z,-1,0)}
    for(let q=0;q<4;q++)for(let a=0;a<Math.PI/2;a+=step/r){if(Math.abs(a-Math.PI/4)*r<.6)continue;const t=a+q*Math.PI/2,c=Math.cos(t),e=Math.sin(t);put((q===0||q===3?1:-1)*BOWL.cx+c*r,52.5+(q<2?1:-1)*BOWL.cz+e*r,-c,-e)}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(pos),3));g.setAttribute('dir',new THREE.InstancedBufferAttribute(new Float32Array(dir),2));g.setAttribute('dat',new THREE.InstancedBufferAttribute(new Float32Array(dat),3));g.instanceCount=pos.length/3;
  const m=new THREE.ShaderMaterial({fog:true,side:THREE.DoubleSide,uniforms:crowdU,vertexShader:`attribute vec3 at,dat;attribute vec2 dir;uniform float time,near,cheer;varying vec2 vU;varying float vS;
#include <fog_pars_vertex>
void main(){float ph=dat.y*6.283,j=max(0.,sin(time*(3.+cheer*7.)+ph))*(.015+near*.07*step(.5,dat.y)+cheer*.34*step(.12,dat.y));float sw=sin(time*1.3+ph)*.03*position.y;
vec3 p=at+vec3(dir.y*(position.x*.74+sw),position.y*1.12+j,-dir.x*(position.x*.74+sw));float c=mod(dat.x,${PC}.),r=floor(dat.x/${PC}.);vU=vec2((c+position.x+.5)/${PC}.,1.-(r+1.-position.y)/${PR}.);vS=dat.z;
vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`uniform sampler2D map;varying vec2 vU;varying float vS;
#include <common>
#include <fog_pars_fragment>
void main(){vec4 t=texture2D(map,vU);if(t.a<.32)discard;gl_FragColor=vec4(pow(t.rgb/max(t.a,.01),vec3(2.2))*vS*.62,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`});
  fanTex.encoding=THREE.LinearEncoding;fanTex.anisotropy=2;fanTex.premultiplyAlpha=true;const a=new THREE.Mesh(g,m);a.frustumCulled=false;scene.add(a)}

// ---------- Reklamskyltar som lyser, påhittade namn ----------
const adDraw=(g,w,h,team='Norrvik')=>{['#ffd21f','#f2f2f2','#c81e34','#ffd21f','#f2f2f2','#c81e34'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*w/6,0,w/6,h);g.fillStyle=c==='#c81e34'?'#fff':'#1a1a2c';g.font='800 44px "Saira Condensed","Arial Narrow",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(['SISTA MINUTEN','KAFFE NORR','HEJA '+team.toUpperCase(),'TVÅSEKUNDERS','FJÄLLBUSS','90:00'][i],(i+.5)*w/6,h/2+3,w/6-24)});
  g.fillStyle='#0000001a';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1)},ads=tex(2048,64,adDraw);
const ad=(x,z,r,l)=>{const a=mesh(new THREE.BoxGeometry(l,.95,.16),[0,1,2,3,4,5].map(i=>i===4?new THREE.MeshBasicMaterial({map:ads}):lit({color:L('#15151f')})),x,.5,z);a.rotation.y=r;scene.add(a)};ad(0,-6,0,70);ad(0,111,Math.PI,70);ad(-37.500,52.5,Math.PI/2,105);ad(37.500,52.5,-Math.PI/2,105);

// ---------- Strålkastare längs takkanten ----------
const glow=tex(128,128,(g,w)=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,'#ffffffff');a.addColorStop(.08,'#fffbeecc');a.addColorStop(.25,'#ffeccc40');a.addColorStop(1,'#ffeccc00');g.fillStyle=a;g.fillRect(0,0,w,w)});
{const at=[];for(const s of[-1,1])for(const z of[8,37.7,67.3,97])at.push([s*51.3,z]);for(const x of[-19,19])at.push([x,-19.8],[x,124.8]);
  const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(.62,.62),new THREE.MeshBasicMaterial({color:new THREE.Color(4,3.9,3.6),side:THREE.DoubleSide,fog:false}),at.length*16),o=new THREE.Object3D();let i=0;
  for(const[x,z]of at){o.position.set(x,27.6,z);o.lookAt(0,0,52.5);const base=o.position.clone(),rt=new THREE.Vector3(1,0,0).applyQuaternion(o.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(o.quaternion);for(let a=0;a<8;a++)for(let b=0;b<2;b++){o.position.copy(base).addScaledVector(rt,(a-3.5)*.86).addScaledVector(up,b*.86);o.updateMatrix();im.setMatrixAt(i++,o.matrix)}
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,opacity:.55}));s.position.copy(base).addScaledVector(up,.4);s.scale.set(19,13,1);scene.add(s)}
  im.frustumCulled=false;scene.add(im)}

// ---------- Mjuk kontaktskugga under varje spelare och bollen ----------
const bodies=[],BLOBS=32,blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.55,depthWrite:false,alphaMap:tex(64,64,g=>{g.fillStyle='#000';g.fillRect(0,0,64,64);const a=g.createRadialGradient(32,32,0,32,32,32);a.addColorStop(0,'#fff');a.addColorStop(.35,'#999');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,64,64)})}),BLOBS);
blob.frustumCulled=false;blob.renderOrder=1;scene.add(blob);const bo=new THREE.Object3D();bo.rotation.x=-Math.PI/2;
function blobs(){let n=0;const put=(x,z,s)=>{if(n>=BLOBS)return;bo.position.set(x,.012,z);bo.scale.set(s,s,1);bo.updateMatrix();blob.setMatrixAt(n++,bo.matrix)};for(const r of bodies)if(r.visible)put(r.position.x,r.position.z,1.25);put(B.x,B.z,.5*Math.max(.3,1-B.y*.4));blob.count=n;blob.instanceMatrix.needsUpdate=true}

// ---------- Efterbehandling ----------
// q 2: sken, färgton och oskärpa bakom i närbilder. q 1: utan oskärpa. q 0: rak bild för svagare telefoner.
const FX={q:R.capabilities.isWebGL2?2:0,focus:0,k:0,f:10,rt:null};
{const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;qs.add(quad);
  const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',mat=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:f,depthTest:false,depthWrite:false,toneMapped:false});
  const blur=mat({t:{value:null},d:{value:new THREE.Vector2()},cut:{value:0}},`varying vec2 v;uniform sampler2D t;uniform vec2 d;uniform float cut;vec3 s(vec2 o){vec3 c=texture2D(t,v+o).rgb;return cut>0.?c*smoothstep(cut,1.,max(c.r,max(c.g,c.b))):c;}
void main(){vec3 c=s(vec2(0.))*.227;c+=(s(d*1.385)+s(-d*1.385))*.316;c+=(s(d*3.231)+s(-d*3.231))*.0703;gl_FragColor=vec4(c,1.);}`);
  const comp=mat({t:{value:null},b:{value:null},s:{value:null},z:{value:null},k:{value:0},f:{value:10},nf:{value:new THREE.Vector2()},time:{value:0},bl:{value:LOOK.bloom},vg:{value:LOOK.vignette},gr:{value:LOOK.grain}},
`varying vec2 v;uniform sampler2D t,b,s,z;uniform float k,f,time,bl,vg,gr;uniform vec2 nf;
void main(){vec3 c=texture2D(t,v).rgb;if(k>.01){float d=texture2D(z,v).r*2.-1.;d=2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x));c=mix(c,texture2D(s,v).rgb,k*smoothstep(f+1.5,f+13.,d));}
vec3 g=texture2D(b,v).rgb;c=1.-(1.-c)*(1.-g*bl);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.2);c=mix(c,c*c*(3.-2.*c),.22);
vec2 p=v-.5;c*=1.-vg*smoothstep(.18,.85,dot(p,p)*1.9);c+=(fract(sin(dot(v+fract(time),vec2(12.9898,78.233)))*43758.5453)-.5)*gr;gl_FragColor=vec4(c,1.);}`);
  const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,encoding:THREE.LinearEncoding,stencilBuffer:false};let A,Bb,S1,S2,lo;
  FX.size=()=>{for(const t of[FX.rt,A,Bb,S1,S2,lo])t?.dispose();FX.rt=null;if(!FX.q)return;const s=R.getDrawingBufferSize(new THREE.Vector2()),w=s.x,h=s.y,q=n=>[Math.max(2,w/n|0),Math.max(2,h/n|0)];
    FX.rt=new THREE.WebGLMultisampleRenderTarget(w,h,{...o,encoding:THREE.sRGBEncoding});A=new THREE.WebGLRenderTarget(...q(6),{...o,depthBuffer:false});Bb=A.clone();
    if(FX.q>1){lo=new THREE.WebGLRenderTarget(...q(2),{...o,encoding:THREE.sRGBEncoding});lo.depthTexture=new THREE.DepthTexture(...q(2),THREE.UnsignedIntType);S1=new THREE.WebGLRenderTarget(...q(4),{...o,depthBuffer:false});S2=S1.clone()}else lo=S1=S2=null};
  const pass=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(qs,qc)},soft=(src,a,b,n,cut)=>{const w=a.width,h=a.height;for(let i=0;i<n;i++){blur.uniforms.t.value=i?b.texture:src;blur.uniforms.cut.value=i?0:cut;blur.uniforms.d.value.set((1+i*.8)/w,0);pass(blur,a);blur.uniforms.t.value=a.texture;blur.uniforms.cut.value=0;blur.uniforms.d.value.set(0,(1+i*.8)/h);pass(blur,b)}};
  FX.draw=dt=>{blobs();const cine=FX.focus>0;FX.k=clamp(FX.k+(cine?dt*4:-dt*6),0,1);if(cine)FX.f=mix(FX.f,FX.focus,FX.k<.2?1:ease(6,dt));
    if(!FX.rt){R.setRenderTarget(null);R.render(scene,cam);return}
    R.setRenderTarget(FX.rt);R.render(scene,cam);const u=comp.uniforms;u.k.value=0;
    if(FX.k>.01&&lo){R.shadowMap.autoUpdate=false;R.setRenderTarget(lo);R.render(scene,cam);R.shadowMap.autoUpdate=true;soft(lo.texture,S1,S2,3,0);u.k.value=FX.k*(FX.soft??1);u.s.value=S2.texture;u.z.value=lo.depthTexture;u.f.value=FX.f;u.nf.value.set(cam.near,cam.far)}
    soft(FX.rt.texture,A,Bb,2,.8);u.t.value=FX.rt.texture;u.b.value=Bb.texture;u.time.value=time%7;pass(comp,null)}}

// ---------- Bollen ----------
const ballTex=(()=>{const f=(1+Math.sqrt(5))/2,pent=[],hex=[];for(const a of[-1,1])for(const b of[-1,1])pent.push([0,a,b*f],[a,b*f,0],[b*f,0,a]);for(const a of[-1,1])for(const b of[-1,1]){for(const c of[-1,1])hex.push([a,b,c]);hex.push([0,a/f,b*f],[a/f,b*f,0],[b*f,0,a/f])}
  const pts=[...pent.map(p=>[...p,1]),...hex.map(p=>[...p,0])].map(([x,y,z,k])=>{const l=Math.hypot(x,y,z);return[x/l,y/l,z/l,k]});
  return pixels(512,256,(u,v)=>{const t=v*Math.PI,p=u*Math.PI*2,x=Math.sin(t)*Math.cos(p),y=Math.cos(t),z=Math.sin(t)*Math.sin(p);let a=9,b=9,k=0;for(const q of pts){const d=Math.acos(clamp(x*q[0]+y*q[1]+z*q[2],-1,1))+(q[3]?.035:0);if(d<a){b=a;a=d;k=q[3]}else if(d<b)b=d}
    const seam=clamp((b-a)/.03,0,1),c=k?[26,28,40]:[238,240,243];return c.map(q=>q*(.45+.55*seam))})})();
