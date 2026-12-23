// Realistiska spelare: skannad figur med inspelade rörelser. Laddas efter players.js och man.js.
const REAL=(()=>{
  const raw=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
  const N=MAN.names.length,ix=n=>MAN.names.indexOf(n);
  // ---------- Kropp ----------
  const pos=new Float32Array(new Int16Array(raw(MAN.pos))).map(v=>v/1e4),g=new THREE.BufferGeometry(),A=(a,n,k)=>new THREE.BufferAttribute(a,n,k);
  g.setAttribute('position',A(pos,3));g.setAttribute('normal',A(new Int8Array(raw(MAN.nor)),3,true));g.setAttribute('uv',A(new Int16Array(raw(MAN.uv)),2,true));
  g.setAttribute('skinIndex',A(new Uint8Array(raw(MAN.si)),4));g.setAttribute('skinWeight',A(new Uint8Array(raw(MAN.sw)),4,true));
  {const[a,b]=MAN.idx.map(x=>new Uint16Array(raw(x))),i=new Uint16Array(a.length+b.length);i.set(a);i.set(b,a.length);g.setIndex(A(i,1));g.addGroup(0,a.length,0);g.addGroup(a.length,b.length,1)}
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.95,0),1.45);g.userData.keep=true;
  // ---------- Rörelser ----------
  const clips={};for(const c of MAN.clips)clips[c.name]={...c,q:new Float32Array(new Int16Array(raw(c.q))).map(v=>v/32767),p:new Float32Array(new Int16Array(raw(c.p))).map(v=>v/1e4)};
  const Q=new Float32Array(N*4),PP=new Float32Array(3);let W=0;
  const begin=()=>{Q.fill(0);PP.fill(0);W=0};
  // blanda in en rörelse vid tiden t med vikten w
  function add(c,t,w,flat){if(w<.001)return;const f=clamp(t/c.d,0,1)*(c.n-1),i=Math.min(c.n-2,f|0),k=f-i,a=i*N*4,b=a+N*4;
    for(let j=0;j<N*4;j+=4){const x=mix(c.q[a+j],c.q[b+j],k),y=mix(c.q[a+j+1],c.q[b+j+1],k),z=mix(c.q[a+j+2],c.q[b+j+2],k),v=mix(c.q[a+j+3],c.q[b+j+3],k),s=(Q[j]*x+Q[j+1]*y+Q[j+2]*z+Q[j+3]*v<0?-1:1)*w;Q[j]+=x*s;Q[j+1]+=y*s;Q[j+2]+=z*s;Q[j+3]+=v*s}
    for(let j=0;j<3;j++)PP[j]+=(flat&&j!==1?0:mix(c.p[i*3+j],c.p[i*3+3+j],k))*w;W+=w}
  const end=B=>{for(let i=0;i<N;i++)B[i].quaternion.set(Q[i*4],Q[i*4+1],Q[i*4+2],Q[i*4+3]).normalize();B[0].position.set(PP[0]/W,PP[1]/W,PP[2]/W)};
  function rig(){const B=MAN.names.map((n,i)=>{const b=new THREE.Bone(),r=MAN.rest[i];b.name=n;b.position.set(r[0],r[1],r[2]);b.quaternion.set(r[3],r[4],r[5],r[6]);return b});MAN.par.forEach((p,i)=>{if(p>=0)B[p].add(B[i])});return B}
  // samma fot fram vid samma tid i alla löpsteg
  {const B=rig(),r=new THREE.Group();r.add(B[0]);const v=new THREE.Vector3(),w=new THREE.Vector3(),L=ix('Bip01_L_Foot'),Rf=ix('Bip01_R_Foot');
    for(const n of['jog','run','sprint']){const c=clips[n];let best=-9;for(let i=0;i<40;i++){begin();add(c,c.d*i/40,1);end(B);r.updateMatrixWorld(true);const z=B[L].getWorldPosition(v).z-B[Rf].getWorldPosition(w).z;if(z>best){best=z;c.off=i/40}}}}
  // ---------- Bilder ----------
  const pic={},img=k=>new Promise(a=>{const i=new Image();i.onload=()=>a(pic[k]=i);i.onerror=()=>a(null);i.src=MAN.img[k]});let ok=false;
  MAN.heads.forEach((q,i)=>{MAN.img['head'+(i+1)]=q.img;MAN.img['headN'+(i+1)]=q.imgN});
  const ready=Promise.all(Object.keys(MAN.img).map(img)).then(a=>ok=a.every(Boolean));
  const TONES=[[255,255,255],[240,220,203],[208,176,150],[166,126,102],[136,102,84]],shared={};
  const once=(k,f)=>shared[k]=shared[k]||f(),still2=t=>{t.keep=true;t.anisotropy=8;return t};
  const flat=k=>once(k,()=>{const t=still2(new THREE.Texture(pic[k]));t.needsUpdate=true;return t});
  // Utseenden: p = vilken man (0-4), t = hudton, h = hårfärg (utan h behålls den riktiga), z = rakat, b = skägg 0-1, e = ögonfärg.
  const LOOK=[
    {p:0,t:0,h:[88,66,50],b:0,e:'#84949f'},{p:4,t:1,h:[38,28,24],b:.6,e:'#6b4a30'},{p:3,t:2,b:0},{p:2,t:0,b:0},{p:0,t:2,h:[30,24,22],b:.55,e:'#4a2f1d'},{p:1,t:0,b:0},
    {p:0,t:4,h:[20,17,17],b:.2,e:'#2f1d14',z:1},{p:4,t:0,b:0},{p:0,t:3,h:[20,17,17],b:.8,e:'#33201a'},{p:2,t:2,h:[30,24,22],b:.45,e:'#54351f'},{p:3,t:0,b:0},{p:0,t:0,h:[140,78,44],b:.6,e:'#6d8f6a'},
    {p:1,t:1,b:.25,e:'#5e6f52'},{p:4,t:3,h:[22,19,18],b:.35,e:'#3a2418',z:1},{p:2,t:4,h:[20,17,17],b:.3,e:'#2f1d14'},{p:0,t:0,h:[150,120,84],b:.15,e:'#7d93a8'},{p:4,t:2,h:[26,21,20],b:0,e:'#402819'},{p:1,t:2,b:.3,e:'#402819'}];
  const HAIR=[[112,62,52],[112,62,45],[125,88,80],[112,62,40],[112,62,55]]; // ljusgräns för hår på varje huvudbild och dess medelljus
  const skinOf=L=>{const s=L.p?MAN.heads[L.p-1].skin:MAN.skin;return`rgb(${TONES[L.t].map((v,i)=>Math.min(255,Math.round(v*s[i]/MAN.skin[i])))})`};
  const st=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
  const head=(k,S)=>once('h'+k+'/'+S,()=>still2(tex(S,S,x=>{const L=LOOK[k],T=TONES[L.t],q=1024/S,[hi,lo,hm]=HAIR[L.p],bh=L.h||[52,38,30];x.imageSmoothingQuality='high';x.drawImage(pic['head'+(L.p||'')],0,0,S,S);
    const im=x.getImageData(0,0,S,S*.77|0),a=im.data,W2=S;let n=1;
    for(let y=0,i=0;y<im.height;y++)for(let c=0;c<W2;c++,i+=4){const X=c*q,Y=y*q,X1=Math.abs(X-512),l=a[i]*.3+a[i+1]*.59+a[i+2]*.11;n=n*16807%2147483647;const gr=n/2147483647;let r=a[i],g=a[i+1],b=a[i+2];
      const face=X1<215-Math.max(0,190-Y)*1.1&&Y>150,brow=X1>24&&X1<122&&Y>236&&Y<276,hair=L.h&&Y<470&&(!face||brow)?st(brow?150:hi,brow?95:lo,l):0;
      r*=T[0]/255;g*=T[1]/255;b*=T[2]/255;
      if(hair){const f=L.z&&!brow?.62+gr*.16:clamp(l/(brow?52:hm),.35,brow?1.050:1.900),H=L.z&&!brow?[190*T[0]/255,140*T[1]/255,115*T[2]/255].map((v,m)=>v*.55+L.h[m]*.45):L.h,w=hair*(brow?.6:1);r=mix(r,H[0]*f,w);g=mix(g,H[1]*f,w);b=mix(b,H[2]*f,w)}
      if(L.b&&Y>330&&Y<560&&X1<250){ // skägg: kinder, haka och överläpp men inte läpparna
        const top=X1<58?378:mix(404,340,st(60,215,X1)),lip=((X-512)/54)**2+((Y-413)/19)**2,m=st(top-10,top+26,Y)*(1-st(500,556,Y))*(1-st(215,250,X1))*st(.85,1.5,lip)*L.b*(.55+gr*.45);
        r=mix(r,bh[0]*.75,m*.8);g=mix(g,bh[1]*.75,m*.8);b=mix(b,bh[2]*.75,m*.8)}
      a[i]=r;a[i+1]=g;a[i+2]=b}
    x.putImageData(im,0,0);x.scale(1/q,1/q);
    x.globalCompositeOperation='multiply';x.fillStyle=L.t>2?'#aaa098':'#cfc7c0';x.fillRect(200,860,165,164);if(L.e){x.globalCompositeOperation='color';x.fillStyle=L.e;x.beginPath();x.arc(269,955,18,0,7);x.fill()}
    if(L.e&&(L.t>1||L.b>.5)){x.globalCompositeOperation='multiply';x.fillStyle='#8a7a70';x.beginPath();x.arc(269,955,18,0,7);x.fill()}x.globalCompositeOperation='source-over'})));
  // Ansiktsformer: [käke, haka, näsbredd, näslängd, läppar, panna, skalle]
  const FORM=[[0,0,0,0,0,0,0],[.1,.004,.22,-.002,.3,.003,.02],[-.09,.007,-.12,.005,-.15,0,-.03],[.06,-.004,.34,-.001,.22,.002,0],[-.04,-.002,.08,.003,.15,.004,.035],[.13,.008,.05,.004,-.1,.005,.01]];
  const bump=(d,s)=>Math.exp(-d*d/(s*s));
  const KIND={position:[3,'pos',s=>new Float32Array(new Int16Array(raw(s))).map(v=>v/1e4)],normal:[3,'nor',s=>new Int8Array(raw(s)),true],uv:[2,'uv',s=>new Int16Array(raw(s)),true],skinIndex:[4,'si',s=>new Uint8Array(raw(s))],skinWeight:[4,'sw',s=>new Uint8Array(raw(s)),true]};
  // samma kropp med ett annat huvud: huvudets punkter läggs efter kroppens
  const whole=p=>once('w'+p,()=>{if(!p)return g;const q=MAN.heads[p-1],G=new THREE.BufferGeometry(),n=pos.length/3,nb=g.groups[0].count;for(const k in KIND){const[c,f,get,nm]=KIND[k],a=g.attributes[k].array,b=get(q[f]),o=new a.constructor(a.length+b.length);o.set(a);o.set(b,a.length);G.setAttribute(k,A(o,c,nm))}
    const b=new Uint16Array(raw(q.idx)),o=new Uint16Array(nb+b.length);o.set(g.index.array.subarray(0,nb));b.forEach((v,i)=>o[nb+i]=v+n);G.setIndex(A(o,1));G.addGroup(0,nb,0);G.addGroup(nb,b.length,1);G.boundingSphere=g.boundingSphere;G.userData.keep=true;return G});
  const shape=(k,p)=>once('g'+k+'/'+p,()=>{const g=whole(p);if(!k)return g;const[jw,ch,nw,nl,lp,br,sk]=FORM[k],P=g.attributes.position.array.slice(),G=new THREE.BufferGeometry();
    for(const i of new Set(g.index.array.subarray(g.groups[1].start))){let x=P[i*3],y=P[i*3+1],z=P[i*3+2];const x0=x,y0=y,z0=z,f=st(.03,.09,z0),low=st(1.545,1.590,y0)*(1-st(1.625,1.700,y0));
      x*=1+jw*low+sk*st(1.700,1.750,y0);y-=ch*low*f*(1-st(1.590,1.630,y0));y+=sk*.25*Math.max(0,y0-1.720);
      const no=bump(x0,.024)*bump(y0-1.655,.022)*st(.105,.125,z0);x*=1+nw*no;z+=nl*no;
      const li=bump(x0,.034)*bump(y0-1.626,.013)*st(.09,.11,z0);y+=(y0-1.626)*lp*li;z+=.003*lp*li;
      z+=br*bump(y0-1.712,.012)*st(.08,.1,z0)*bump(x0,.05);P[i*3]=x;P[i*3+1]=y;P[i*3+2]=z}
    for(const n of['normal','uv','skinIndex','skinWeight'])G.setAttribute(n,g.attributes[n]);G.setAttribute('position',A(P,3));G.setIndex(g.index);g.groups.forEach(q=>G.addGroup(q.start,q.count,q.materialIndex));G.boundingSphere=g.boundingSphere;G.userData.keep=true;return G});
  const BOOTS=['#ffffff','#2b2f3a','#ff5a36','#1fd1c0','#e8f04a'];
  // Matchstället målas ovanpå figurens egna kläder. Måtten är i 823-delar av bilden.
  const kit=(o,S)=>tex(S,S,x=>{x.imageSmoothingQuality='high';x.drawImage(pic.body,0,0,S,S);x.scale(S/823,S/823);const box=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)},mul=f=>{x.globalCompositeOperation='multiply';f();x.globalCompositeOperation='source-over'},ink=o.ink,sh=o.shirt,sk=o.shorts,edge=League_near(sk,sh)<.2?ink:sh,boot=BOOTS[o.seed%5];
    for(const s of[0,1]){x.save();if(s){x.translate(823,0);x.scale(-1,1)}
      if(o.look)mul(()=>{const c=skinOf(LOOK[o.look]);box(0,171,236,91,c);box(0,500,222,205,c);box(0,705,182,118,c)});
      if(boot!=='#ffffff')mul(()=>box(182,705,150,118,boot));
      box(0,0,236,171,sk);box(236,0,26,250,sk);box(104,0,15,171,edge);box(0,161,236,5,edge);          // byxben med sidrand
      box(262,40,26,215,sh);box(214,245,116,256,sh);if(!o.glove)box(214,245,14,256,ink);              // tröjans sidor, ärm och mudd
      if(o.glove){box(0,500,222,205,sh);box(0,690,222,18,'#20242c');box(0,708,182,115,'#eef1f4');box(0,745,182,8,'#ff5a36')} // målvakt: långärmat och handskar
      mul(()=>box(0,262,212,152,o.sock));x.restore()}
    box(288,82,246,590,sh);x.strokeStyle=ink;x.lineWidth=9;x.beginPath();x.ellipse(411,393,37,24,0,0,7);x.stroke();
    x.textAlign='center';x.textBaseline='middle';const put=(t,X,Y,z,m)=>{x.font=`800 ${z}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;x.fillText(t,X,Y,m)};x.fillStyle=ink;
    put(o.brand||(o.team?'SOLKRAFT':'KAFFE NORR'),411,535,34,150);put(o.n,367,489,24,40);x.beginPath();x.arc(455,489,11,0,7);x.fill();x.fillStyle=sh;x.beginPath();x.arc(455,489,6,0,7);x.fill();x.fillStyle=ink;
    x.save();x.translate(411,300);x.rotate(Math.PI);put(o.name.toUpperCase(),0,0,30,150);put(o.n,0,84,128,150);x.restore()});
  const League_near=(a,b)=>{const p=new THREE.Color(a),q=new THREE.Color(b);return Math.hypot(p.r-q.r,p.g-q.g,p.b-q.b)};

  // ---------- Lederna som spelet styr ----------
  // Spelet vrider på osynliga leder. Rör det dem inte efter pose() används inspelad rörelse, annars följer kroppen lederna.
  const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),DOWN=new THREE.Vector3(0,-1,0);
  const REST=[],FIT=[];{const B=rig(),r=new THREE.Group();r.add(B[0]);r.updateMatrixWorld(true);const p=B.map(b=>b.getWorldPosition(new THREE.Vector3()));B.forEach((b,i)=>REST[i]=b.getWorldQuaternion(new THREE.Quaternion()));
    for(const s of['L','R'])for(const[a,b]of[['Thigh','Calf'],['Calf','Foot'],['UpperArm','Forearm'],['Forearm','Hand']]){const i=ix(`Bip01_${s}_${a}`),k=ix(`Bip01_${s}_${b}`);FIT[i]=new THREE.Quaternion().setFromUnitVectors(p[k].clone().sub(p[i]).normalize(),DOWN).multiply(REST[i])}}
  const SP=ix('Bip01_Spine'),TOP=ix('Bip01_Spine2'),HD=ix('Bip01_Head'),JOB=[];// ben i figuren -> [led, förälder]
  JOB[SP]=[0,-1];JOB[HD]=[1,TOP];['R','L'].forEach((s,i)=>{const t=ix(`Bip01_${s}_Thigh`),a=ix(`Bip01_${s}_UpperArm`);JOB[t]=[2+i*2,-1];JOB[ix(`Bip01_${s}_Calf`)]=[3+i*2,t];JOB[a]=[6+i*2,TOP];JOB[ix(`Bip01_${s}_Forearm`)]=[7+i*2,a]});
  const CORE=MAN.names.map((n,i)=>i).filter(i=>!/Finger/.test(MAN.names[i])),WQ=MAN.names.map(()=>new THREE.Quaternion()),NAMES=['','kick','pass'];
  const base=i=>FIT[i]||REST[i],all=new Set();

  function settle(h,snap){
    let dt=0;if(h.fresh){dt=h.dt;h.dt=0;h.fresh=false;h.last=performance.now();
      const v=h.v=snap?h.sp:mix(h.v,h.sp,ease(8,dt));const c=clips,go=clamp(v/1.8,0,1),s=clamp((v-c.run.v)/(c.sprint.v-c.run.v),0,1),stride=mix(mix(c.run.v*c.run.d,c.jog.v*c.jog.d,clamp((c.run.v-v)/(c.run.v-c.jog.v),0,1)*(1-s)),c.sprint.v*c.sprint.d,s);
      h.cy=(h.cy+dt*Math.max(v,.9*go)/stride)%1;h.idle=(h.idle+dt)%1e4;if(h.one){h.t+=dt;if(h.t>h.to)h.one=0}
      let m=0;h.J.forEach((j,k)=>{const r=j.rotation,o=k*3;if(Math.abs(r.x-h.was[o])+Math.abs(r.y-h.was[o+1])+Math.abs(r.z-h.was[o+2])>.002)m|=1<<k});if(Math.abs(h.hip.position.y-h.was[30])>.002)m|=1024;h.mask=m;
      h.joy=clamp(h.joy+(h.cheer?dt*4:-dt*4),0,1);h.cheer=false;
      h.s1.set(h.cy*Math.PI*2,v,h.t);h.s2.set(m,h.one,h.joy)}
    else if(h.replay){const now=performance.now();dt=clamp((now-h.last)/1000,0,.05);h.last=now;h.cy=((h.s1.x/Math.PI/2)%1+1)%1;h.v=h.s1.y;h.t=h.s1.z;h.mask=h.s2.x|0;h.one=h.s2.y|0;h.joy=h.s2.z;h.idle+=dt;if(!h.was2){snap=true;h.was2=true}}
    else return;
    const B=h.B,c=clips,v=h.v,go=clamp(v/1.8,0,1),s=clamp((v-c.run.v)/(c.sprint.v-c.run.v),0,1),j=clamp((c.run.v-v)/(c.run.v-c.jog.v),0,1)*(1-s),at=n=>((h.cy+c[n].off)%1)*c[n].d;
    begin();let k=0;if(h.one){k=clamp(Math.min((h.t-h.from)/.07+.35,(h.to-h.t)/.22),0,1);k=k*k*(3-2*k);add(c[NAMES[h.one]],h.t,k,true)}
    const g=h.joy*(1-go)*(1-k);if(g)add(c.cheer,(h.idle+h.off)%c.cheer.d,g,true);const b=1-k-g;
    add(c.idle,(h.idle+h.off)%c.idle.d,b*(1-go));add(c.jog,at('jog'),b*go*j);add(c.run,at('run'),b*go*(1-j)*(1-s));add(c.sprint,at('sprint'),b*go*s);end(B);
    let any=0;for(let i=0;i<11;i++){const w=h.mask>>i&1;h.w[i]=snap?w:clamp(h.w[i]+(w?dt/.09:-dt/.16),0,1);any+=h.w[i]}
    if(any){
      const wy=Math.max(h.w[10],h.w[0]*.6),wl=Math.max(h.w[2],h.w[4]);B[0].position.y=mix(B[0].position.y,.895+h.hip.position.y-HIP,wy);if(wl){B[0].position.x*=1-wl;B[0].position.z*=1-wl}
      const flat=Math.min(1,h.w[0]);
      for(const i of CORE){const p=MAN.par[i],W=WQ[i],q=B[i].quaternion;if(p<0)W.copy(q);else W.multiplyQuaternions(WQ[p],q);
        const J=JOB[i];if(!J){if(i<SP&&flat){W.slerp(REST[i],flat);p<0?q.copy(W):q.copy(WQ[p]).invert().multiply(W)}continue}
        const w=h.w[J[0]];if(!w)continue;q1.copy(h.J[J[0]].quaternion);if(J[1]>=0){q2.copy(WQ[J[1]]).multiply(q3.copy(base(J[1])).invert());q1.premultiply(q2)}q1.multiply(base(i));W.slerp(q1,w*w*(3-2*w));q.copy(WQ[p]).invert().multiply(W)}}}

  function make(o){
    const seed=o.seed??made++,L=lookOf(seed);o={name:'',shorts:'#22123a',sock:o.shirt,ink:'#fff',n:'',...o,...L};
    const r=new THREE.Group(),B=rig();r.add(B[0]);r.updateMatrixWorld(true);r.rotation.order='YXZ';let K=o.hd?1024:512;
    const mat=(k,s)=>lit({roughness:k,normalScale:new THREE.Vector2(s,s),skinning:true}),ms=[mat(.78,2),mat(.82,1.1)],m=new THREE.SkinnedMesh(shape(o.form,LOOK[o.look].p),ms);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;r.add(m);m.bind(new THREE.Skeleton(B),new THREE.Matrix4());
    const J=(x,y,z,p)=>{const a=new THREE.Object3D();a.position.set(x,y,z);p.add(a);return a},hip=J(0,HIP,0,r),hd=J(0,NECK-HIP,0,hip),legs=[-1,1].map(s=>{const u=J(s*LEG[0],LEG[1],0,r);return[u,J(0,-SHIN,0,u)]}),arms=[-1,1].map(s=>{const u=J(s*SHO[0],SHO[1]-HIP,0,hip);return[u,J(0,-ARM,0,u)]});
    const h={r,hip,head:hd,legs,arms,B,ph:Math.random()*6,J:[hip,hd,...legs.flat(),...arms.flat()],was:new Float32Array(31),w:new Float32Array(11),v:0,sp:0,dt:0,cy:Math.random(),idle:Math.random()*8,off:seed%7,one:0,t:0,joy:0,mask:0,last:0,s1:new THREE.Vector3(),s2:new THREE.Vector3(),tone:o.tone};
    const paint=()=>{if(!ok)return;ms[0].map?.dispose();ms[0].map=kit(o,K);ms[0].normalMap=flat('bodyN');ms[1].map=head(o.look,K);ms[1].normalMap=flat('headN'+(LOOK[o.look].p||''));ms.forEach(q=>q.needsUpdate=true)};
    h.sharpen=()=>{if(K<1024){K=1024;paint()}};
    // skott och passning: börjar strax innan foten når bollen
    h.strike=hard=>{h.one=hard?1:2;h.from=h.t=hard?.6:.42;h.to=hard?1.15:.8};h.from=h.to=0;
    paint();if(!ok)ready.then(()=>{if(!h.gone)paint()});
    const F='800 29px "Saira Condensed"';if(document.fonts&&!document.fonts.check(F))document.fonts.load(F).then(()=>{if(!h.gone&&r.parent)paint()}).catch(()=>{});
    const tall=.965+((seed*37)%11)/11*.075;r.scale.set(tall*(.98+((seed*53)%7)/7*.05),tall,tall);r.userData.h=h;scene.add(r);bodies.push(r);
    joints0(h,0,0);h.fresh=true;settle(h,true);return h}
  let made=0;const old=pose;
  function joints0(h,speed,dt,lean=0){old(h,speed,dt,lean);h.J.forEach((j,k)=>{h.was[k*3]=j.rotation.x;h.was[k*3+1]=j.rotation.y;h.was[k*3+2]=j.rotation.z});h.was[30]=h.hip.position.y;h.sp=speed;h.dt+=dt;h.fresh=true;h.replay=h.was2=false}
  const draw=FX.draw;FX.draw=dt=>{for(const r of bodies)if(r.userData.h)settle(r.userData.h);draw(dt)};
  return{ready,make,settle,pose:joints0,clips,LOOK}})();

const FONT='"Saira Condensed","Arial Narrow",Arial,sans-serif';
// samma nummer ger alltid samma utseende. 0-10 är startlaget, större nummer kommer från paket.
const lookOf=s=>{const look=s%REAL.LOOK.length;return{seed:s,look,tone:REAL.LOOK[look].t,form:(s*5+(s/18|0)*2+1)%6}};
const human=o=>REAL.make(o);pose=REAL.pose;
const PIC={ready:REAL.ready};
