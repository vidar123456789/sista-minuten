// Arenaskärmen: titta på alla nivåer i 3D, bygg nästa och välj var man spelar. Laddas sist.
const Grounds=(()=>{
const N=Stadium.LEVELS,num=n=>n.toLocaleString('sv-SE'),el=(t,x)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;return e};
// kameraturen: start och slut för varje vy [från, till, titta från, titta till]
const TOUR=[[[30,5,96],[8,9,112],[-8,3,20],[0,5,10]],[[-26,2.200,70],[-10,2.600,40],[10,7,-10],[4,8,-14]],[[34,11,40],[26,15,84],[-30,4,30],[-24,3,24]]];
let k=0,t=0,cut=0,won=0,prev='min',timer=0;
const tabs=N.map((l,i)=>{const b=el('button',i+1);b.type='button';b.setAttribute('aria-label',l.n);b.onclick=()=>{if(i===k)return;k=i;sound('touch');look1();render()};$('arTabs').append(b);return b});
function look1(){$('fade').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>{if(MODE==='arena'){Stadium.set(k);t=cut=0}$('fade').classList.remove('on')},still?0:190)}
function render(){const D=Team.data,l=N[k],own=k<=D.ar,here=k===Team.playAt(),next=k===D.ar+1,b=$('arGo');$('arPts').textContent=num(D.pts);tabs.forEach((q,i)=>{q.className=(i<=D.ar?'own':'')+(i===Team.playAt()?' here':'');q.setAttribute('aria-pressed',i===k)});
  $('arName').textContent=l.n;$('arTxt').textContent=`${l.txt} Plats för ${num(l.crowd)}.${l.gate?` Publiken ger ${l.gate} p per match.`:''}`;
  $('arTry').hidden=own;$('arTry').disabled=here;$('arTry').textContent=here?'Här spelar du nu':'Provspela gratis';
  b.disabled=own?here:!next||D.pts<l.price;b.textContent=own?(here?'Här spelar du nu':'Spela här'):!next?`${num(l.price)} p, bygg ${N[k-1].n} först`:D.pts<l.price?`${num(l.price)} p, du behöver ${num(l.price-D.pts)} till`:`Bygg för ${num(l.price)} p`}
$('arGo').onclick=()=>{const D=Team.data;$('arGo').blur();if(k<=D.ar){Team.ground(k);sound('coin');return render()}if(!Team.build(k))return;won=4;t=cut=0;G.cheer=1;sound('win3');sound('goal');party();render()};
$('arTry').onclick=()=>{$('arTry').blur();Team.tryOut(k);sound('coin');render()};
function open(){prev=MODE;MODE='arena';document.body.classList.add('packing');$('panel').hidden=true;$('ar').hidden=false;bodies.forEach(r=>r.visible=false);B.m.visible=ring.visible=aimer.visible=false;trail.forEach(q=>q.visible=false);cp.forEach(c=>c.y=-9);G.near=G.cheer=0;FX.focus=0;const D=Team.data;
  k=D.ar<N.length-1&&D.pts>=N[D.ar+1].price?D.ar+1:Team.playAt();Stadium.set(k);t=cut=0;render()}
function close(){clearTimeout(timer);$('fade').classList.remove('on');document.body.classList.remove('packing');$('ar').hidden=true;B.m.visible=true;cp.forEach(c=>c.y=-9);G.cheer=0;MODE='min';mainMenu()}
const a=new THREE.Vector3(),b=new THREE.Vector3(),TIME=7;
function frame(dt){t+=dt;if(t>TIME){t=0;cut=(cut+1)%TOUR.length}won-=dt;G.cheer=Math.max(won>0?.45:0,G.cheer-dt*.16);B.x=0;B.z=-50;
  const v=TOUR[cut],q=still?.5:t/TIME,tall=innerWidth/innerHeight<.8;a.set(...v[0]).lerp(b.set(...v[1]),q);cam.position.copy(a);if(tall)cam.position.y+=1;a.set(...v[2]).lerp(b.set(...v[3]),q);if(tall)a.y-=5;cam.fov=tall?74:58;cam.updateProjectionMatrix();
  // håll motivet i den fria delen av skärmen
  cam.lookAt(a);sun.target.position.set(0,0,cam.position.z-14);sun.position.copy(sun.target.position).add(b.set(13,24,12));ambience(dt);FX.focus=0;FX.draw(dt)}
$('go6').onclick=()=>{$('go6').blur();open()};$('arBack').onclick=close;$('ar').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
return{open,close,frame,render,get at(){return k}}
})();