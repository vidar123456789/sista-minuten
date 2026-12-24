// Mitt lag: namn, tröjfärg, poäng och uppgraderingar. Laddas efter grundspelet och före match.js.
const Team=(()=>{
// ---------- Inställningar att skruva på ----------
const WIN=[100,200,350],DRAW=[30,60,100]; // poäng på Lätt, Medel, Svår
const cost=l=>l*20;                       // pris för att gå från nivå l till l+1
const MAX=10;
const KITS=[['#ffd21f','#22123a','Gul'],['#e0263c','#ffffff','Röd'],['#1f6fe0','#ffffff','Blå'],['#ffffff','#22123a','Vit'],['#ff7a1a','#22123a','Orange'],['#20242c','#ffffff','Svart']];
const ROOM=12; // så många egna tröjor får plats
const FREE=KITS.map(([c,k])=>({pat:0,col:0,shirt:c,c2:k,ink:k,shorts:'#22123a',sock:c,brand:'KAFFE NORR'}));
const FIELD=[['pace','Fart'],['shot','Skott'],['pass','Passning'],['def','Försvar'],['drib','Dribbling']],KEEP=[['react','Reflexer'],['reach','Räckvidd'],['pass','Utkast']];
// plats: position, sida (-1..1), djup på taktiktavlan (0..1), startnivåer
const SPOTS=[['Målvakt',0,.1,[3,3,2]],['Vänsterback',-.74,.32,[3,1,2,4,3]],['Mittback',-.26,.27,[3,1,2,4,3]],['Mittback',.26,.27,[3,1,2,4,3]],['Högerback',.74,.32,[3,1,2,4,3]],['Mittfältare',-.52,.57,[3,2,4,3,3]],['Mittfältare',0,.52,[3,2,4,3,3]],['Mittfältare',.52,.57,[3,2,4,3,3]],['Vänsterytter',-.68,.84,[4,3,3,1,4]],['Anfallare',0,.89,[4,4,2,1,3]],['Högerytter',.68,.84,[4,3,3,1,4]]];
const NAMES=['Sund','Ek','Berg','Lind','Nyman','Holm','Falk','Strand','Vik','Ståhl','Dahl'];
const attrs=i=>i?FIELD:KEEP;
// Kort från paket. Betyget är 50 + snittnivån * 5.
const RAR=[{n:'Brons',c:'#c98650',lv:[2.200,3.600],sell:15},{n:'Silver',c:'#c3cedd',lv:[3.900,5.250],sell:40},{n:'Guld',c:'#ffc42e',lv:[5.500,6.750],sell:120},{n:'Elit',c:'#b65cff',lv:[7,8.250],sell:400},{n:'Ikon',c:'#ff4f7b',lv:[8.500,9.500],sell:1500}];
// odds per spelare. Sista spelaren i paketet är alltid minst nivå min.
const PACKS=[{n:'Klubbpaket',price:150,odds:[.62,.28,.085,.013,.002],min:0},{n:'Guldpaket',price:500,odds:[0,.6,.33,.06,.01],min:2},{n:'Stjärnpaket',price:1200,odds:[0,.2,.6,.17,.03],min:3}],SIZE=3,CAP=40;
const GROUP=['Målvakt','Back','Mittfältare','Anfallare'],groupOf=i=>GOF[at(i)];
// Positioner. AT säger vilken position varje plats på planen har. Fel position kostar 1 eller 2 steg på alla egenskaper.
const POS=[['Målvakt','MV'],['Vänsterback','VB'],['Mittback','MB'],['Högerback','HB'],['Mittfältare','MF'],['Vänsterytter','VY'],['Anfallare','AN'],['Högerytter','HY']],GOF=[0,1,1,1,2,3,3,3],LOSS=[1,2];
// Formationer. Plats 9 är alltid anfallare (tar avspark, frisparkar och straffar) och 5 till 7 är innermittfältet så långt det går.
// at: position per plats. f: sida (-1..1) och djup från eget mål (0..1) i matchen. b: var kortet ligger på tavlan. Ordningen sparas, så lägg nya sist.
const FORMS=[
{n:'4-3-3',at:[0,1,2,2,3,4,4,4,5,6,7],f:[[0,.02],[-.64,.2],[-.22,.16],[.22,.16],[.64,.2],[-.36,.4],[0,.34],[.36,.4],[-.62,.63],[0,.66],[.62,.63]],b:[[0,.1],[-.74,.35],[-.26,.32],[.26,.32],[.74,.35],[-.52,.61],[0,.58],[.52,.61],[-.68,.86],[0,.885],[.68,.86]]},
{n:'4-4-2',at:[0,1,2,2,3,4,4,6,5,6,7],f:[[0,.02],[-.64,.2],[-.22,.16],[.22,.16],[.64,.2],[-.23,.37],[.23,.37],[.22,.65],[-.66,.44],[-.22,.66],[.66,.44]],b:[[0,.1],[-.74,.35],[-.26,.32],[.26,.32],[.74,.35],[-.26,.58],[.26,.58],[.3,.87],[-.76,.62],[-.3,.87],[.76,.62]]},
{n:'4-2-3-1',at:[0,1,2,2,3,4,4,4,5,6,7],f:[[0,.02],[-.64,.2],[-.22,.16],[.22,.16],[.64,.2],[-.25,.33],[.25,.33],[0,.5],[-.64,.57],[0,.67],[.64,.57]],b:[[0,.1],[-.74,.325],[-.26,.305],[.26,.305],[.74,.325],[-.42,.517],[.42,.517],[0,.68],[-.72,.72],[0,.885],[.72,.72]]},
{n:'3-4-3',at:[0,1,2,2,3,4,2,4,5,6,7],f:[[0,.02],[-.7,.38],[-.38,.17],[.38,.17],[.7,.38],[-.24,.38],[0,.14],[.24,.38],[-.6,.63],[0,.66],[.6,.63]],b:[[0,.1],[-.77,.55],[-.48,.32],[.48,.32],[.77,.55],[-.26,.59],[0,.31],[.26,.59],[-.68,.86],[0,.885],[.68,.86]]},
{n:'3-5-2',at:[0,1,2,2,3,4,2,4,6,6,4],f:[[0,.02],[-.74,.4],[-.38,.17],[.38,.17],[.74,.4],[-.32,.42],[0,.14],[.32,.42],[-.22,.65],[.22,.66],[0,.34]],b:[[0,.1],[-.84,.5],[-.48,.3],[.48,.3],[.84,.5],[-.43,.64],[0,.3],[.43,.64],[-.3,.87],[.3,.87],[0,.55]]},
{n:'5-3-2',at:[0,1,2,2,3,4,2,4,6,6,4],f:[[0,.02],[-.76,.23],[-.36,.16],[.36,.16],[.76,.23],[-.38,.4],[0,.13],[.38,.4],[-.22,.64],[.22,.65],[0,.34]],b:[[0,.1],[-.85,.38],[-.43,.32],[.43,.32],[.85,.38],[-.52,.61],[0,.31],[.52,.61],[-.3,.87],[.3,.87],[0,.58]]}];
const AT=FORMS[0].at,at=i=>FORMS[T.fo].at[i],posName=i=>POS[at(i)][0];
const KIN=['12','23','13','24','45','46','47','56','67','57','15','37'],loss=(p,i,fo=T.fo)=>p===FORMS[fo].at[i]?0:LOSS[KIN.includes([p,FORMS[fo].at[i]].sort().join(''))?0:1]; // paren ligger nära varandra
const worth=(lv,p,i,fo)=>{const d=loss(p,i,fo);return d?lv.map(v=>Math.max(1,v-d)):lv};
const native=(id,g)=>[[0],[1,2,2,3],[4],[5,6,7]][g][id%[1,4,1,3][g]]; // kort från äldre versioner får sin position av sitt nummer
const TWIST=[[0,0,0],[.8,0,.3,-1.100,0],[-.6,0,-.3,.9,0],[.8,0,.3,-1.100,0],[0,0,0,0,0],[.5,-.8,.3,0,0],[-.4,.9,-.5,0,0],[.5,-.8,.3,0,0]];
const BIAS=[[.3,.3,-.6],[0,-2,-.5,2.500,0],[0,-.5,1.500,-1,.3],[1,1.500,-.5,-2,1]];
const FOUND='Alvén,Brink,Cortez,Dalgård,Engman,Faro,Granat,Hedlund,Isberg,Jonke,Kovac,Lagos,Marin,Norén,Okafor,Palm,Quist,Rask,Sorel,Tamm,Ulvson,Varga,Wester,Ylander,Zetter,Åkerö,Öberg,Batista,Diarra,Ferro,Gallo,Hansson,Ibarra,Jarl,Keita,Lemos,Mensah,Nilsen,Orban,Petrov,Riviera,Stark,Traoré,Unger,Vidal,Wallin,Moreno,Nyberg,Ross,Sjölin,Tello,Urban,Vesik,Winge,Adeyi,Borg,Conti,Duval,Eklöf,Fontana,Grip,Hjort,Järv,Klint,Lövgren,Mbaye,Nadir,Osei,Pinto,Reuter,Salo,Tour,Viken'.split(',');
const chances=k=>{const p=PACKS[k],top=p.odds.reduce((a,b,i)=>i<p.min?a:a+b,0);return p.odds.map((q,i)=>1-(1-q)**(SIZE-1)*(1-(i<p.min?0:q/top)))}; // chans till minst en i paketet
function roll(k,last){const p=PACKS[k],o=p.odds.map((q,i)=>last&&i<p.min?0:q);let x=Math.random()*o.reduce((a,b)=>a+b),r=0;while(r<4&&(x-=o[r])>=0)r++;while(!o[r])r--;return r}
function make(r){const g=[0,1,1,1,2,2,2,3,3,3][Math.random()*10|0],id=100+Math.floor(Math.random()*1e9),pos=native(id,g),B=BIAS[g].map((b,j)=>b+TWIST[pos][j]),n=B.length,sum=Math.round(rnd(...RAR[r].lv)*n),lv=B.map(b=>clamp(Math.round(sum/n+b+rnd(-.7,.7)),1,MAX));
  for(let d;d=sum-lv.reduce((a,b)=>a+b);){const j=Math.random()*n|0;lv[j]=clamp(lv[j]+Math.sign(d),1,MAX)}
  return{id,r,g,pos,lv,n:FOUND[Math.random()*FOUND.length|0]}}
// Dribblingen kom till senare. Den sparas för sig (dr), så att lag från äldre versioner går att läsa åt båda hållen.
// Saknas den blir den snittet av de andra fyra, avrundat uppåt, så att ingen spelares betyg sjunker.
const mean=a=>Math.ceil(a.slice(0,4).reduce((x,y)=>x+y,0)/4);
const pack1=c=>[c.id,c.r,c.g,c.lv.slice(0,4).join('.'),c.n].join('|');
function unpack(s,dr,cp){const a=String(s).split('|'),g=+a[2],lv=(a[3]||'').split('.').map(Number);if(g&&lv.length===4)lv.push(int(dr,1,MAX,mean(lv)));if(a.length<5||!BIAS[g]||lv.length!==BIAS[g].length||!lv.every(v=>v>=1&&v<=MAX)||!(+a[0]>=0))return null;const id=Math.round(+a[0]),q=int(cp,0,7,-1);return{id,r:int(a[1],0,4,0),g,pos:GOF[q]===g?q:native(id,g),lv:lv.map(Math.round),n:text(a.slice(4).join('|'),12,'Okänd')}}

// ---------- Sparat lag ----------
const int=(v,a,b,d)=>Number.isFinite(+v)?clamp(Math.round(+v),a,b):d,text=(v,n,d)=>(typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'')||d;
function league(g){g=g&&typeof g==='object'?g:{};const t=Array.isArray(g.t)&&g.t.length===8&&g.t.every(r=>/^\d+(\.\d+){4}$/.test(r))?[...g.t]:null;return{dv:int(g.dv,0,4,0),sn:int(g.sn,1,1e6,1),rd:t?int(g.rd,0,7,0):0,t:t||Array(8).fill('0.0.0.0.0'),hi:int(g.hi,0,4,0),ti:int(g.ti,0,1e6,0)}}
// köpta tröjor sparas efter de sex som alla har. kit pekar ut den som används
function closet(s){const own=(Array.isArray(s.own)?s.own:[]).map(Shirt.read).filter(Boolean).slice(0,ROOM);return{own,kit:int(s.kit,0,KITS.length-1+own.length,0)}}
function norm(s){s=s&&typeof s==='object'?s:{};
  return{rev:int(s.rev,0,1e9,0),name:text(s.name,16,'Norrvik'),...closet(s),pts:int(s.pts,0,1e7,0),w:int(s.w,0,1e6,0),d:int(s.d,0,1e6,0),l:int(s.l,0,1e6,0),
    fo:int(s.fo,0,FORMS.length-1,0),names:SPOTS.map((_,i)=>text(s.names?.[i],12,NAMES[i])),lv:SPOTS.map((p,i)=>{const a=s.lv?.['p'+i],q=p[3].map((b,j)=>int(a?.[j],1,MAX,b));if(i&&a&&!(a[4]>0))q[4]=Math.max(q[4],mean(q));return q}),
    rar:SPOTS.map((_,i)=>int(s.rar?.[i],0,4,0)),seed:SPOTS.map((_,i)=>int(s.seed?.[i],0,2e9,i)),po:SPOTS.map((_,i)=>{const q=int(s.po?.[i]??NaN,0,7,AT[i]);return!q===!i?q:AT[i]}),pk:PACKS.map((_,i)=>int(s.pk?.[i],0,999,i?0:1)),op:int(s.op,0,1e6,0),lg:league(s.lg),ar:int(s.ar,0,5,0),sh:int(s.sh,0,int(s.ar,0,5,0),int(s.ar,0,5,0)),cards:(Array.isArray(s.cards)?s.cards:[]).map((c,i)=>unpack(c,s.dr?.[i]||NaN,s.cp?.[i]??NaN)).filter(Boolean).slice(0,CAP+11)}}
// databasen tar inte listor i listor, så nivåerna sparas som p0..p10
const plain=()=>({...T,names:[...T.names],rar:[...T.rar],seed:[...T.seed],po:[...T.po],cp:T.cards.map(c=>c.pos),pk:[...T.pk],own:T.own.map(Shirt.code),cards:T.cards.map(pack1),dr:T.cards.map(c=>c.lv[4]||0),lg:{...T.lg,t:[...T.lg.t]},lv:Object.fromEntries(T.lv.map((a,i)=>['p'+i,[...a]]))});
let T=norm(store.team),doc=null,busy=false,dirty=false,timer=0;
function keep(){store.team=plain();save()}
function changed(){T.rev++;keep();dirty=true;clearTimeout(timer);timer=setTimeout(push,700)}
async function push(){if(!doc||busy||!dirty)return;busy=true;dirty=false;try{await doc.set(plain())}catch{dirty=true}busy=false;if(dirty){clearTimeout(timer);timer=setTimeout(push,5000)}}
// laget följer kontot mellan mobil och dator. Utan inloggning finns det bara i den här webbläsaren.
async function sync(){try{if(!window.claude?.use)return;const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;const ref=db.doc('data/users/'+id+'/team');
  ref.onSnapshot(s=>{if(s.metadata?.fromCache)return;const d=s.exists?norm(s.data()):null;if(d&&d.rev>T.rev){T=d;dirty=false;keep();apply();if(!$('team').hidden)render()}if(!doc){doc=ref;if(T.rev>(d?d.rev:0)){dirty=true;push()}}},()=>{})}catch{}}

// ---------- Poäng ----------
let last=''; // senaste matchens utfall, så att straffar kan räkna upp ett oavgjort
let won='';function treat(){if(T.w%2)return;const k=T.w%10?0:1;T.pk[k]++;won=` Du fick ett ${PACKS[k].n}!`} // varannan seger ger ett paket, var tionde ett guldpaket
const gift=()=>{const s=won;won='';return s};
function award(res,lv=store.lv??0,sum={w:WIN[lv],d:DRAW[lv]},gate=Stadium.LEVELS[T.ar].gate){const n=sum[res]||0;T[res]++;T.pts+=n;if(res==='w')treat();if(gate){T.pts+=gate;won=` Publiken gav ${gate} poäng.`+won}last=res; // den största arenan man har byggt räknas
  changed();return n}
function pens(won,lv=store.lv??0){if(last!=='d')return 0;last='';T.d--;T[won?'w':'l']++;if(won)treat();const n=won?WIN[lv]-DRAW[lv]:0;T.pts+=n;changed();return n}

// ---------- Paket och byten ----------
const canBuy=k=>T.cards.length+SIZE>CAP?'full':T.pk[k]>0||T.pts>=PACKS[k].price?'':'poor';
function buy(k){ // korten sparas direkt, så att inget försvinner om man stänger mitt i
  if(canBuy(k))return null;if(T.pk[k]>0)T.pk[k]--;else T.pts-=PACKS[k].price;T.op++;
  const got=[];for(let i=0;i<SIZE;i++){let c;do c=make(roll(k,i===SIZE-1));while(got.some(o=>o.n===c.n)||T.names.includes(c.n));got.push(c)}
  T.cards.push(...got);changed();return got.sort((a,b)=>a.r-b.r||rateOf(a.lv)-rateOf(b.lv))}
const rateOf=lv=>Math.round(50+lv.reduce((a,b)=>a+b,0)/lv.length*5);
const rateAt=(c,i)=>rateOf(worth(c.lv,c.pos,i));
// platsen där kortet gör störst nytta, bland platserna i samma del av laget
const target=c=>SPOTS.map((_,i)=>i).filter(i=>groupOf(i)===c.g).sort((a,b)=>(rateAt(c,b)-rating(b))-(rateAt(c,a)-rating(a))||loss(c.pos,a)-loss(c.pos,b))[0];
const teamRate=n=>Math.round(n.lv.reduce((a,l,i)=>a+rateOf(worth(l,n.po[i],i,n.fo)),0)/n.lv.length);
// byter formation och ställer de tio utespelarna där de sammanlagt gör mest nytta. Den som är lika bra kvar står kvar.
function shape(fo){if(!FORMS[fo]||fo===T.fo)return false;T.fo=fo;const N=10,gain=[...Array(N)].map((_,p)=>[...Array(N)].map((_,i)=>worth(T.lv[p+1],T.po[p+1],i+1).reduce((a,b)=>a+b,0)-2*loss(T.po[p+1],i+1)**2+(p===i?.01:0)));
  const val=Array(1<<N).fill(-1),from=Array(1<<N);val[0]=0;for(let m=0;m<val.length-1;m++){let i=0;for(let q=m;q;q&=q-1)i++;for(let p=0;p<N;p++)if(!(m>>p&1)){const k=m|1<<p,v=val[m]+gain[p][i];if(v>val[k]){val[k]=v;from[k]=p}}}
  const who=[];for(let m=val.length-1;m;m^=1<<from[m])who.unshift(from[m]+1);for(const k of['names','lv','rar','seed','po'])T[k]=[T[k][0],...who.map(p=>T[k][p])];changed();return true}
function trade(a,b){if(!a||!b||a===b)return false;for(const k of['names','lv','rar','seed','po'])[T[k][a],T[k][b]]=[T[k][b],T[k][a]];changed();return true}
const find=id=>T.cards.findIndex(c=>c.id===id);
function swap(i,id){const k=find(id);if(k<0||!T.cards[k].g!==!i)return false;const c=T.cards[k];T.cards[k]={id:T.seed[i],r:T.rar[i],g:GOF[T.po[i]],pos:T.po[i],lv:T.lv[i],n:T.names[i]};T.seed[i]=c.id;T.po[i]=c.pos;T.rar[i]=c.r;T.lv[i]=c.lv;T.names[i]=c.n;changed();return true}
function sell(id){const k=find(id);if(k<0)return 0;const n=RAR[T.cards[k].r].sell;T.cards.splice(k,1);T.pts+=n;changed();return n}
// arenan: nivåerna byggs i ordning, och man kan spela på alla man har byggt
function build(k){const L=Stadium.LEVELS[k];if(k!==T.ar+1||!L||T.pts<L.price)return false;T.pts-=L.price;T.ar=T.sh=k;changed();return true}
function ground(k){if(k>T.ar)return;T.sh=k;changed()}
// matchtröjor: man betalar för mönstret, färger och text ingår
const kitsAll=()=>[...FREE,...T.own],kitNow=()=>FREE[T.kit]||T.own[T.kit-FREE.length]||FREE[0],kitSig=()=>Shirt.code(kitNow());
const canKit=o=>kitsAll().some(k=>Shirt.code(k)===Shirt.code(o))?'own':T.own.length>=ROOM?'full':T.pts<Shirt.PAT[o.pat].price?'poor':'';
function buyKit(o){if(canKit(o))return false;T.pts-=Shirt.PAT[o.pat].price;T.own.push({...o});T.kit=FREE.length+T.own.length-1;changed();return true}
function useKit(i){if(!kitsAll()[i])return false;T.kit=i;changed();return true}
function dropKit(i){const j=i-FREE.length;if(!T.own[j])return;T.own.splice(j,1);if(T.kit===i)T.kit=0;else if(T.kit>i)T.kit--;changed()}
const mainly=()=>Shirt.main(kitNow()),keeper=()=>['#23c4b4','#ff5fa8','#b6f23c'].find(c=>kitNow().shirt&&mainly().every(k=>Shirt.near(c,k)>.45))||'#ff7a1a';
// två tryck för att sälja, så att ingen stjärna försvinner av misstag
function sellBtn(c,done){const b=el('button','sell'),txt=`Sälj ${RAR[c.r].sell} p`;let t=0;b.type='button';b.textContent=txt;b.onclick=()=>{if(!t){b.textContent='Säker?';b.classList.add('sure');t=setTimeout(()=>{t=0;b.textContent=txt;b.classList.remove('sure')},2500);return}clearTimeout(t);if(sell(c.id)){sound('coin');done()}};return b}

// ---------- Utseende i spelet ----------
const short=()=>(T.name.replace(/[^\p{L}\p{N}]/gu,'').slice(0,3)||'LAG').toUpperCase();
let worn=[Shirt.code(FREE[0]),'Ståhl/9',KITS[0][0]];
function apply(){if(MODE!=='arena')Stadium.set(T.sh);$('homeName').textContent=short();$('homeName').style.borderLeftColor=kitNow().shirt;
  adDraw(ads.image.getContext('2d'),2048,64,T.name);ads.needsUpdate=true;
  const sig=[kitSig(),T.names[9]+'/'+T.seed[9],kitNow().shirt];if(worn.join()!==sig.join()){if(worn[2]!==sig[2])fanPaint(sig[2]);worn=sig;const old=P.h.r;P.h=human({...kitNow(),n:'10',name:T.names[9],hd:true,...lookOf(T.seed[9])});P.h.r.visible=old.visible;strip(old)}
  const b=$('go3');b.textContent=`Mitt lag, ${T.pts} p`;$('lvlTip').textContent='Nivå i vänskapsmatch';const n=T.pk.reduce((a,b)=>a+b);$('go4').textContent=n?`Paket (${n})`:'Paket';$('tpack').textContent=n?`Paket (${n})`:'Paket'}
function strip(r){scene.remove(r);const i=bodies.indexOf(r);if(i>=0)bodies.splice(i,1);r.traverse(o=>{if(o.isMesh){if(!o.geometry.userData.keep)o.geometry.dispose();o.skeleton?.dispose();for(const m of[].concat(o.material)){if(m.map&&!m.map.keep)m.map.dispose();m.dispose()}}});if(r.userData.h)r.userData.h.gone=true}

// ---------- Lagskärmen ----------
let sel=9,back=null;
let moving=false;const real=i=>worth(T.lv[i],T.po[i],i),rating=i=>rateOf(real(i));
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// Porträtten ritas ett i taget och sparas, så att skärmen aldrig hackar.
const pics=new Map();let drawing=false;
function face(im,c){const k=[c.id,c.g===0,c.no||'',kitSig()].join();im.alt='';im.dataset.k=k;im.who=c;if(pics.has(k)){if(im.src!==pics.get(k))im.src=pics.get(k)}else{im.removeAttribute('src');if(!drawing){drawing=true;setTimeout(nextFace,30)}}}
async function nextFace(){try{await document.fonts?.load('800 29px "Saira Condensed"');await PIC.ready}catch{}
  const im=$('team').hidden?null:$('team').querySelector('img[data-k]:not([src])');if(!im){drawing=false;return}const k=im.dataset.k;if(pics.size>150)pics.delete(pics.keys().next().value);pics.set(k,Pack.portrait(im.who));
  $('team').querySelectorAll('img[data-k]').forEach(o=>{if(o.dataset.k===k)o.src=pics.get(k)});setTimeout(nextFace,50)}
const mine=i=>({id:T.seed[i],r:T.rar[i],g:groupOf(i),lv:T.lv[i],n:T.names[i],no:i+1});
const spots=SPOTS.map((s,i)=>{const b=el('button','spot');b.type='button';b.append(el('b'),el('img'),el('span'),el('i'));b.onclick=()=>{if(moving){if(!i)return;if(i!==sel&&trade(sel,i))sound('win0');moving=false;sel=i;render();apply();return}sel=i;render()};$('pitch').append(b);return b});
const chips=FORMS.map((f,k)=>{const b=el('button','',f.n);b.type='button';b.onclick=()=>{const who=T.seed[sel];moving=false;if(shape(k)){sound('touch');sel=Math.max(0,T.seed.indexOf(who));render();apply()}else render()};$('forms').append(b);return b});
$('tkit').onclick=()=>{const b=back;back=null;document.activeElement?.blur?.();$('team').hidden=true;Wardrobe.open(()=>open(b))};
function render(){
  const kit=kitNow();$('team').style.setProperty('--kit',kit.shirt);$('team').style.setProperty('--kitInk',kit.ink);Shirt.icon($('tkitPic'),kit);
  if(document.activeElement!==$('tname'))$('tname').value=T.name;$('tpts').textContent=T.pts;
  $('trec').textContent=`${T.w} segrar, ${T.d} oavgjorda, ${T.l} förluster`;
  chips.forEach((b,k)=>b.setAttribute('aria-pressed',k===T.fo));spots.forEach((b,i)=>{const[x,y]=FORMS[T.fo].b[i];b.style.left=50+x*43+'%';b.style.top=(1-y)*100+'%';b.firstChild.textContent=rating(i);b.children[2].textContent=T.names[i];const off=loss(T.po[i],i),tag=b.lastChild;tag.textContent=POS[T.po[i]][1];tag.className=off?'off'+off:'';b.classList.toggle('fit',moving&&i>0&&i!==sel&&!loss(T.po[sel],i));b.disabled=moving&&!i;b.style.setProperty('--r',RAR[T.rar[i]].c);face(b.children[1],mine(i));b.setAttribute('aria-pressed',i===sel);b.setAttribute('aria-label',`${T.names[i]}, ${posName(i)}, betyg ${rating(i)}${loss(T.po[i],i)?`, trivs som ${POS[T.po[i]][0].toLowerCase()}`:''}`)});
  if(document.activeElement!==$('pname'))$('pname').value=T.names[sel];$('ppos').textContent=`${posName(sel)}, nummer ${sel+1}`;$('prate').textContent=rating(sel);const lost=rateOf(T.lv[sel])-rating(sel),fit=$('pfit');fit.textContent=lost?`Trivs som ${POS[T.po[sel]][0].toLowerCase()}, −${lost} här`:'På rätt plats';fit.className=lost?'bad':'';$('pmove').hidden=!sel;$('pmsg').hidden=!moving;if(moving)$('pmsgT').textContent=`Vem ska ${T.names[sel]} byta plats med? Gul ram är rätt position.`;const now=real(sel);$('pbig').style.setProperty('--r',RAR[T.rar[sel]].c);$('pbig').classList.toggle('shine',T.rar[sel]>1);$('pbn').textContent=T.names[sel];$('pbr').textContent=RAR[T.rar[sel]].n;face($('pface'),mine(sel));
  attrs(sel).forEach(([,label],j)=>{const r=rows[j],l=T.lv[sel][j],full=l>=MAX,c=cost(l);r.row.hidden=false;r.name.textContent=label;r.bar.setAttribute('aria-label',`${label} ${now[j]} av ${MAX}`);[...r.bar.children].forEach((p,n)=>p.className=n<now[j]?'on':n<l?'lost':'');
    r.b.textContent=full?'Max':`+1 för ${c} p`;r.b.disabled=full||T.pts<c;r.b.setAttribute('aria-label',full?`${label} är på max`:`Höj ${label} för ${c} poäng`)});
  for(let j=attrs(sel).length;j<rows.length;j++)rows[j].row.hidden=true;
  bench();const cheap=Math.min(...T.lv[sel].filter(l=>l<MAX).map(cost));$('ptip').textContent=T.pts>=cheap||cheap===Infinity?'':`Vinn matcher för att få poäng: ${WIN[0]} på Lätt, ${WIN[1]} på Medel, ${WIN[2]} på Svår.`}
const LAB=[['Reflex','Räckv','Utkast'],['Fart','Skott','Pass','Försv','Dribb']],facts=(c,i)=>(i==null?c.lv:worth(c.lv,c.pos,i)).map((v,j)=>`${LAB[c.g?1:0][j]} ${v}`);
function bench(){const L=T.cards.filter(c=>!c.g===!sel).sort((a,b)=>rateAt(b,sel)-rateAt(a,sel)||loss(a.pos,sel)-loss(b.pos,sel)),box=$('bench');box.textContent='';
  box.append(el('h3','',L.length?`${L.length} på bänken`:'Ingen på bänken för den här platsen'));
  const list=el('div','list');box.append(list);
  for(const c of L){const o=el('div','pc'),d=el('div','card'+(c.r>1?' shine':'')),im=el('img'),p=el('p'),two=el('div','two'),s=el('button','in','Byt in');d.style.setProperty('--r',RAR[c.r].c);const low=rateOf(c.lv)-rateAt(c,sel);face(im,c);facts(c,sel).forEach(x=>p.append(el('span','',x)));d.append(el('b','',rateAt(c,sel)),im,el('strong','',c.n),el('em',low?'low':'',POS[c.pos][0]+(low?` −${low}`:'')),p);
    s.type='button';s.setAttribute('aria-label',`Byt in ${c.n} mot ${T.names[sel]}`);s.onclick=()=>{if(swap(sel,c.id)){sound('touch');render();apply()}};two.append(s,sellBtn(c,()=>{render();apply()}));o.append(d,two);list.append(o)}}
const rows=[0,1,2,3,4].map(j=>{const row=el('div','attr'),name=el('span'),bar=el('div','bar'),b=el('button','up');bar.setAttribute('role','img');for(let i=0;i<MAX;i++)bar.append(el('i'));b.type='button';row.append(name,bar,b);$('attrs').append(row);
  b.onclick=()=>{const l=T.lv[sel][j],c=cost(l);if(l>=MAX||T.pts<c)return;T.pts-=c;T.lv[sel][j]++;changed();sound('touch');render();apply()};return{row,name,bar,b}});
$('pmove').onclick=()=>{moving=true;render();$('team').scrollTo({top:0,behavior:'smooth'})};$('pmsgX').onclick=()=>{moving=false;render()};
function open(done){moving=false;back=done;render();$('panel').hidden=true;$('team').hidden=false;$('team').scrollTop=0}
function close(){document.activeElement?.blur?.();$('team').hidden=true;apply();$('panel').hidden=false;const b=back;back=null;b?.()}
$('tback').onclick=close;$('tpack').onclick=()=>{const b=back;back=null;document.activeElement?.blur?.();$('team').hidden=true;Pack.open(()=>open(b))};
$('tname').oninput=()=>{T.name=text($('tname').value,16,'Norrvik');changed()};$('tname').onblur=()=>{render();apply()};
$('pname').oninput=()=>{T.names[sel]=text($('pname').value,12,NAMES[sel]);changed();render()};$('pname').onblur=render;
for(const i of['tname','pname'])$(i).onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('team').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){if(moving){moving=false;render()}else close()}});
// byter ut hela laget mot ett från en sparkod. Räknaren höjs, så att kontots sparning följer med
function restore(v){const r=T.rev;T=norm(v);T.rev=Math.max(r,T.rev);changed()}
return{plain,norm,restore,save:changed,build,ground,FOUND,open,close,apply,sync,award,pens,strip,short,gift,buy,canBuy,swap,sell,sellBtn,target,rateAt,teamRate,trade,shape,loss,POS,FORMS,posName,layout:()=>FORMS[T.fo].f,rating,rateOf,chances,facts,make,RAR,PACKS,GROUP,SPOTS,CAP,look:i=>lookOf(T.seed[i]),names:i=>T.names[i],kit:()=>[kitNow().shirt,kitNow().ink],kitId:kitSig,suit:()=>({...kitNow()}),mainly,keeper,inkOn:c=>c==='#b6f23c'||c==='#ff7a1a'?'#22123a':'#ffffff',kits:kitsAll,canKit,buyKit,useKit,dropKit,FREE:FREE.length,freeName:i=>KITS[i][2],skills:i=>Object.fromEntries(attrs(i).map(([k],j)=>[k,real(i)[j]])),get data(){return T},set data(v){T=norm(v);keep();apply()}}
})();
