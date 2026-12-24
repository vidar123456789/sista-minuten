// Ligan: fem divisioner, åtta lag, sju omgångar. Två upp och två ner. Laddas sist.
const League=(()=>{
// ---------- Inställningar att skruva på ----------
const DIV=['Division 4','Division 3','Division 2','Division 1','Elitligan'];
const WIN=[100,150,200,275,350],PLACE=[300,200,120,80,60,40,20,0]; // poäng per seger, och för slutplaceringen
const UP=2,DOWN=2,N=8,ROUNDS=N-1;
// påhittade klubbar, svagast först i varje division
const CLUBS=[['Myrvik','Ängstorp','Kvarnlösa','Björkfors','Stenhamra','Lerdala','Tallmo'],['Sjövalla','Hedkarl','Granby','Rönnskär','Ormsjö','Fagerheda','Vintertuna'],['Klippvik','Norrhed','Älvkroken','Dimsund','Rågsta','Brännmo','Skogshall'],['Havsnäs','Stormby','Järnforsa','Silverå','Höganäset','Vargberga','Isdala'],['Kungsvik','Åskholm','Drakfors','Guldhamn','Stjärnby','Örnheda','Kronstaden']];
const COLORS=['#e8505b','#2f9e5b','#3f8cff','#f28c28','#8a4bf0','#19b5b0','#e5e9f2','#d94fa0','#9ccc3c','#c0392b'];

const D=()=>Team.data,near=(a,b)=>{const x=new THREE.Color(a),y=new THREE.Color(b);return Math.hypot(x.r-y.r,x.g-y.g,x.b-y.b)};
// klubbarnas mönster: enkla längst ner, häftigare högre upp. Några har egna färger som passar namnet.
const PATS=[[0,2,1,3,0,4,5],[2,5,1,6,3,7,4],[3,6,2,7,5,4,8],[1,9,5,7,6,3,7],[2,9,8,3,11,5,10]],SECOND=['#ffffff','#22123a','#ffd21f','#0f2a5c','#ffffff','#22123a'];
const OWN={Skogshall:['#12834a','#c9a24a'],Stormby:['#6ec3f4','#22123a'],Isdala:['#ffffff','#1f6fe0'],'Åskholm':['#ffd21f','#22123a'],Drakfors:['#8a1538','#ff7a1a'],Guldhamn:['#c9a24a','#ffffff'],'Stjärnby':['#1f6fe0','#ff5fa8'],Kronstaden:['#8a4bf0','#ffd21f']};
function look(id,c0){const dv=(id-1)/7|0,i=(id-1)%7,[c,q]=OWN[CLUBS[dv][i]]||[c0],pat=PATS[dv][i],c2=q||[0,1,2,3,4,5].map(k=>SECOND[(k+id)%6]).find(k=>Shirt.near(k,c)>.65);return{c,c2,pat,col:id%2,ink:Shirt.inkFor(c,Shirt.main({pat,shirt:c,c2}).at(-1))}}
// målvaktens färg i en annan klubb, och vad en spelare därifrån har på sig hemma (visas på marknaden)
const keeperOf=kit=>['#ff6a2b','#4fd66b','#ff5fa8','#ffd21f'].find(k=>Shirt.main(kit).every(q=>Shirt.near(k,q)>.5))||'#4fd66b';
function wear(c,gk){const kit=strip(c,[]),k=keeperOf(kit);return{key:c.id,...(gk?{shirt:k,shorts:'#22123a',sock:k,ink:Shirt.inkFor(k)}:kit)}}
const strip=(c,own)=>Shirt.away({pat:c.pat,col:c.col,shirt:c.c,c2:c.c2,brand:c.n.toUpperCase()},own);
function club(dv,i){const id=1+dv*7+i-1,c=COLORS[(id*3+dv)%COLORS.length];return{id,n:CLUBS[dv][i-1],c,...look(id,c)}}
const name=i=>i?CLUBS[D().lg.dv][i-1]:D().name,rows=()=>D().lg.t.map((s,i)=>{const[w,d,l,f,a]=s.split('.').map(Number);return{i,w,d,l,f,a,p:w*3+d,n:w+d+l}});
const table=()=>rows().sort((x,y)=>y.p-x.p||(y.f-y.a)-(x.f-x.a)||y.f-x.f||x.i-y.i);
const pairs=r=>{const a=[...Array(7)].map((_,k)=>(r+k)%7+1);return[[0,a[0]],[a[1],a[6]],[a[2],a[5]],[a[3],a[4]]]};
function note(i,f,a){const t=D().lg.t,q=t[i].split('.').map(Number);q[f>a?0:f<a?2:1]++;q[3]+=f;q[4]+=a;t[i]=q.join('.')}
const goals=m=>{let k=0,p=1;const e=Math.exp(-m);while((p*=Math.random())>e&&k<7)k++;return k};
function finish(f,a,quit){ // spara resultatet och spela omgångens andra matcher
  const g=D().lg;if(g.rd>=ROUNDS)return'';const dv=g.dv,P=pairs(g.rd);note(0,f,a);note(P[0][1],a,f);
  for(const[x,y]of P.slice(1)){const d=(x-y)*.17,u=goals(Math.max(.3,1.300+d)),v=goals(Math.max(.3,1.300-d));note(x,u,v);note(y,v,u)}
  g.rd++;const res=f>a?'w':f<a?'l':'d',n=Team.award(res,0,{w:WIN[dv],d:Math.round(WIN[dv]*.3)},quit?0:undefined),rise=(quit?(Team.restock(),''):Team.perform(Match.M.log,f,a))+Team.ward(Match.M.inc||[]);return(n?` +${n} poäng.`:'')+Team.gift()+rise}
function fixture(){const g=D().lg,o=pairs(g.rd)[0][1],c=club(g.dv,o);return{club:c,level:clamp(g.dv*.5+(o-4)*.05+edge(g.dv),0,2)}}
// Är laget mycket bättre än vad divisionen brukar kräva skärper motståndarna sig, men bara en del av försprånget äts upp
const USUAL=[62,70,77,83,88],edge=dv=>clamp((Team.teamRate(D())-USUAL[dv])/28,0,.8);
function settle(){ // säsongen är slut: priser och ny division
  const g=D().lg,pos=table().findIndex(r=>!r.i)+1,old=g.dv,pts=Math.round(PLACE[pos-1]*(1+old*.5)),to=clamp(old+(pos<=UP?1:pos>N-DOWN?-1:0),0,DIV.length-1),pack=pos===1?(old===DIV.length-1?2:1):pos===2?0:-1;
  D().pts+=pts;if(pack>=0)D().pk[pack]++;if(pos===1)g.ti++;Object.assign(g,{dv:to,sn:g.sn+1,rd:0,t:Array(N).fill('0.0.0.0.0')});g.hi=Math.max(g.hi,to);Team.restock();return{pos,old,to,pts,pack}}

// ---------- Skärmen ----------
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function ladder(dv,from){const L=$('lgSteps');L.textContent='';DIV.forEach((n,i)=>{const s=el('span',i===dv?'on':i<dv?'past':'',i===dv?n:'');if(i===dv&&from!=null&&from!==dv)s.classList.add(dv>from?'rise':'fall');s.style.setProperty('--i',i);s.title=n;L.append(s)})}
function render(){const g=D().lg,done=g.rd>=ROUNDS,T=table(),B=$('lgRows');ladder(g.dv);$('lgInfo').textContent=`Säsong ${g.sn}`+(g.ti?`, ${g.ti} ${g.ti>1?'titlar':'titel'}`:'');
  const pos=T.findIndex(r=>!r.i)+1,top=g.dv===DIV.length-1;$('lgStar').textContent='';
  if(done){$('lgNext').textContent='Säsongen är färdigspelad';$('lgFoe').textContent=`Du slutade ${pos}:a`.replace(/([3-8]):a/,'$1:e');$('lgPlay').textContent='Se vad du vann'}
  else{const f=fixture();$('lgNext').textContent=`Omgång ${g.rd+1} av ${ROUNDS}`;$('lgFoe').textContent=`${D().name} mot ${f.club.n}`;$('lgPlay').textContent='Spela matchen';for(const s of Match.starsOf(f.club.id)){const p=el('p','',s.what);p.prepend(el('b','',s.name),', ');$('lgStar').append(p)}for(const c of Subs.eleven(true))if(c.for)$('lgStar').append(el('p','ill',`${c.for} är ${c.why}. ${c.n} startar.`))}
  B.textContent='';T.forEach((r,k)=>{const t=el('tr',(r.i?'':'me ')+(k<UP?'up ':k>=N-DOWN&&g.dv?'down ':'')+(k===UP-1||k===N-DOWN-1&&g.dv?'cut':'')),dot=el('canvas'),n=el('td','nm'),q=r.i&&club(g.dv,r.i);dot.width=dot.height=72;Shirt.icon(dot,r.i?{pat:q.pat,col:q.col,shirt:q.c,c2:q.c2,ink:q.ink}:Team.suit(),true);n.append(dot,name(r.i));const gd=r.f-r.a;t.append(el('td','',k+1),n,el('td','',r.n),el('td','',r.w),el('td','',r.d),el('td','',r.l),el('td','',gd>0?'+'+gd:String(gd).replace('-','−')),el('td','pt',r.p));B.append(t)});
  $('lgKey').textContent=(top?'Vinn ligan för ett Stjärnpaket.':`De två översta går upp till ${DIV[g.dv+1]}.`)+(g.dv?` De två sista åker ner till ${DIV[g.dv-1]}.`:'')}
function open(){document.activeElement?.blur?.();render();$('lgEnd').hidden=true;$('lgMain').hidden=false;$('panel').hidden=true;$('league').hidden=false;$('league').scrollTop=0}
function close(){$('league').hidden=true;mainMenu()}
function play(){if(D().lg.rd>=ROUNDS)return ceremony(settle());$('league').hidden=true;Match.enter(fixture())}
function ceremony(r){const up=r.to>r.old,down=r.to<r.old,champ=r.pos===1;$('lgMain').hidden=true;$('lgEnd').hidden=false;$('lgEnd').className=up||champ?'good':down?'bad':'';ladder(r.to,r.old);$('lgInfo').textContent='';
  $('leBig').textContent=champ&&r.old===r.to?'Mästare!':up?'Uppflyttad!':down?'Nedflyttad':'Kvar i divisionen';$('leSub').textContent=champ?`Du vann ${DIV[r.old]}`:`Du slutade ${r.pos}:${r.pos<3?'a':'e'} i ${DIV[r.old]}`;
  $('lePrize').textContent=(r.pts?`+${r.pts} poäng`:'Inga prispengar')+(r.pack>=0?` och ett ${Team.PACKS[r.pack].n}`:'');$('leGo').textContent=`Starta säsongen i ${DIV[r.to]}`;sound(up||champ?'win3':down?'groan':'win0');if(up||champ)sound('goal')}
$('lgBack').onclick=close;$('lgPlay').onclick=play;$('leGo').onclick=open;$('go5').onclick=()=>{$('go5').blur();Match.enter()};
$('league').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
return{strip,keeperOf,wear,club,open,close,finish,fixture,settle,table,pairs,play,ceremony,DIV,label:()=>DIV[D().lg.dv],near}
})();
