// Lederna som spelet styr: gång, löpning och målvaktens räddningar. Kroppen som syns finns i real.js.
// ---------- Skelettets mått i meter ----------
const HIP=.92,SHO=[.198,1.425],ARM=.285,LEG=[.098,.9],SHIN=.42,NECK=1.53;

// ---------- Löpning och stillastående ----------
function pose(h,speed,dt,lean=0){
  const a=Math.min(1,speed/6.2),run=clamp((speed-3)/4,0,1);h.ph+=dt*(2.4+speed*1.62)*(a>.05?1:.35);const p=h.ph,s0=Math.sin(p),br=Math.sin(p*.9)*(1-a);
  h.hip.position.y=HIP-.035*a+Math.abs(Math.cos(p))*.055*a+br*.004;h.hip.rotation.set(.05+.17*a+.05*run+lean,s0*.20*a,Math.cos(p)*.035*a);
  h.head.rotation.set(.05-(.11*a+.04*run),-s0*.15*a,-Math.cos(p)*.03*a);
  [-1,1].forEach((s,i)=>{const w=s0*s,c=Math.cos(p)*s,[u,l]=h.legs[i],[m,n]=h.arms[i],lift=Math.max(0,c),fwd=Math.max(0,w);
    u.rotation.set(-w*(.62+.30*run)*a-.17*a-.06+(1-a)*.02,0,s*.035*(1-a));                // låret fram och bak
    l.rotation.x=.12+a*(.22+lift*(1.15+.55*run)+fwd*.25);                                  // hälen upp när benet förs fram
    m.rotation.set(w*(.62+.25*run)*a+.05,0,s*(.13+.06*a));n.rotation.x=-.22-a*(1.10+.25*run)-Math.max(0,-w)*.25*a})}

// ---------- Glidtackling: höften ner i gräset, ena benet rakt fram och det andra vikt under ----------
function slide(h,k){const r=h.r;r.rotation.x=-1.150*k;r.position.y=-.21*k;h.hip.rotation.set(.5*k,0,-.12*k);h.head.rotation.x=.3*k;
  h.legs[1][0].rotation.set(-.46*k,0,.08*k);h.legs[1][1].rotation.x=.08*k;h.legs[0][0].rotation.set(-.4*k,-1.250*k,0);h.legs[0][1].rotation.x=1.700*k;
  h.arms[0][0].rotation.set(.75*k,0,-.75*k);h.arms[0][1].rotation.x=-.25*k;h.arms[1][0].rotation.set(-.3*k,0,1.050*k);h.arms[1][1].rotation.x=-.4*k}

// ---------- Målvaktens räddningar ----------
// Bollar nära kroppen tas stående. Annars slänger han sig, och händerna hamnar där bollen kommer.
const HANDS=2; // från fötterna till händerna med sträckta armar
const nearBody=d=>Math.abs(d)<.68;
const diveAngle=(d,hy)=>hy<.9?1.420:Math.min(mix(1.350,.85,clamp((hy-.9)/1.300,0,1)),Math.asin(clamp(Math.abs(d)/HANDS,0,1))+.42);
// k: hur långt in i rörelsen (0..1), t: sekunder kvar, face: 1 eller -1 beroende på vilket mål han vaktar
function savePose(h,p,x,k,t,face){const r=h.r,up=Math.min(1,clamp(t/.5,0,1)*1.500),land=1-clamp((t-(p.block?.4:.65))/.3,0,1),hy=clamp(p.hy,.1,2.700);
  if(p.block){const q=k*up,c=clamp((1.200-hy)/.9,0,1)*q,lean=.95*c+.05*q,sh=1.410-.72*c,fi=hy<sh?Math.acos(clamp((sh-hy)/.68,0,1)):Math.PI/2+Math.asin(clamp((hy-sh)/.68,0,1)),hipA=1.400*c,knee=hipA+Math.acos(clamp((.9-.45*c-.42*Math.cos(hipA))/.48,0,1));r.position.x=x+clamp(p.hx-x,-.6,.6)*q;r.rotation.set(0,face>0?0:Math.PI,0);r.position.y=-.45*c+clamp(hy-1.950,0,.45)*q*(1-land);h.hip.position.y=HIP;h.hip.rotation.set(lean,0,0);h.head.rotation.set(-lean*.55+clamp(sh-hy,-.4,.5)*.6,0,0);
    [-1,1].forEach((s,i)=>{h.legs[i][0].rotation.set(-hipA,0,s*(.10+.14*c));h.legs[i][1].rotation.x=knee;h.arms[i][0].rotation.set(mix(-.6,-fi-lean,q),0,s*mix(.7,-.17,q));h.arms[i][1].rotation.x=mix(-.7,-.08,q)});return}
  const max=mix(p.th,1.470,land),a=max*k*up,goal=clamp(p.hx,x-1.150,x+1.150);r.rotation.set(0,face>0?0:Math.PI,-p.side*face*a);r.position.x=x+(goal-x-p.side*HANDS*Math.sin(a))*k*up;r.position.y=clamp(hy-HANDS*Math.cos(p.th),0,1.050)*k*(1-land)+.13*k*up;
  h.hip.position.y=mix(.88,HIP,k);h.hip.rotation.set(.25*(1-k),0,0);h.head.rotation.set(-.25*k,0,0);[-1,1].forEach((s,i)=>{const under=s===p.side;h.legs[i][0].rotation.set(-.5*(1-k)-(under?.35*k:0),0,s*.18);h.legs[i][1].rotation.x=.7*(1-k)+(under?.9*k:.15*k);h.arms[i][0].rotation.set(mix(-.6,-2.950,k),0,s*mix(.75,.1,k));h.arms[i][1].rotation.x=mix(-.7,-.05,k)})}
