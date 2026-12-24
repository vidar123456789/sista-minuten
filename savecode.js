// Sparkod: hela laget och ligan som en text att kopiera till en annan enhet. Inget skickas till någon server.
// Koden är "SM1." följt av en kontrollsumma och spelets sparning, komprimerad. "SM0." är samma sak utan komprimering.
const SaveCode=(()=>{
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},num=n=>n.toLocaleString('sv-SE');
const crc=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36).padStart(7,'0')};
const b64=u=>{let s='';for(const b of u)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pipe=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
async function encode(){const s=JSON.stringify({team:Team.plain(),best:store.best||0,lv:store.lv||0,draft:store.kitDraft||''}),u=new TextEncoder().encode(s);let k='SM0.',d=u;
  try{d=await pipe(u,new CompressionStream('deflate'));k='SM1.'}catch{d=u}return k+crc(s)+b64(d)}
// ger sparningen, eller null om koden är fel eller inte hel
async function decode(t){try{const m=/SM([01])\.([0-9a-z]{7})([\w-]+)/.exec(String(t).slice(0,60000).replace(/\s+/g,''));if(!m)return null;let u=un64(m[3]);if(m[1]==='1')u=await pipe(u,new DecompressionStream('deflate'));const s=new TextDecoder().decode(u);if(crc(s)!==m[2])return null;const o=JSON.parse(s);return o&&o.team&&typeof o.team==='object'&&o.team.lv?o:null}catch{return null}}

// ---------- Skärmen ----------
let code='',found=null,turn=0;
const about=t=>{const n=Team.norm(t),r=n.lv.map(Team.rateOf);return[n.name,`${League.DIV[n.lg.dv]}, säsong ${n.lg.sn}. Snittbetyg ${Math.round(r.reduce((a,b)=>a+b)/r.length)}, ${num(n.pts)} poäng, ${n.cards.length} på bänken.`]};
const fill=(box,t)=>{box.textContent='';const[a,b]=about(t);box.append(el('strong','',a),el('span','',b))};
const tell=(id,t,bad)=>{$(id).textContent=t;$(id).classList.toggle('bad',!!bad)};
async function render(){fill($('svMine'),Team.plain());$('svUndo').hidden=!store.oldTeam;if(store.oldTeam)$('svUndo').textContent=`Ta tillbaka ${about(store.oldTeam.team)[0]}`;code=await encode();$('svCode').value=code;$('svCode').scrollTop=0}
async function check(){const t=$('svIn').value,k=++turn;tell('svMsg','');found=null;$('svFound').hidden=$('svUse').hidden=true;if(!t.trim())return;const o=await decode(t);if(k!==turn)return;
  if(!o)return tell('svMsg','Koden stämmer inte. Kontrollera att du fick med hela, den börjar med SM1.',true);
  found=o;fill($('svFound'),o.team);$('svFound').hidden=$('svUse').hidden=false;$('svUse').textContent=`Byt till ${about(o.team)[0]}`;tell('svMsg',`Ersätter ${Team.data.name} på den här enheten. Du kan ångra efteråt.`)}
const pack=()=>({team:Team.plain(),best:store.best||0,lv:store.lv||0,draft:store.kitDraft||''});
function put(o){Team.restore(o.team);store.best=Math.max(store.best||0,clamp(Math.round(+o.best)||0,0,1e6));if([0,1,2].includes(o.lv))store.lv=o.lv;if(Shirt.read(o.draft))store.kitDraft=o.draft;save();Team.apply()}
function use(o,back){store.oldTeam=back?null:pack();put(o);$('svIn').value='';check();render();sound('win2');tell('svMsg',`${Team.data.name} är på plats.`)}
$('svUse').onclick=()=>{if(found)use(found)};$('svUndo').onclick=()=>{if(store.oldTeam)use(store.oldTeam,true)};$('svIn').oninput=check;
$('svCode').onclick=()=>$('svCode').select();
$('svCopy').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(code);ok=true}catch{$('svCode').focus();$('svCode').select();try{ok=document.execCommand('copy')}catch{}}
  if(ok)sound('coin');tell('svDone',ok?'Koden är kopierad. Klistra in den i ett meddelande till dig själv.':'Det gick inte att kopiera. Markera koden och kopiera den själv.',!ok)};
$('svShare').hidden=!navigator.share;$('svShare').onclick=()=>navigator.share({title:'Sparkod, Sista minuten',text:code}).catch(()=>{});
function open(){document.activeElement?.blur?.();$('svIn').value='';tell('svDone','');check();$('panel').hidden=true;$('sv').hidden=false;$('sv').scrollTop=0;return render()}
function close(){document.activeElement?.blur?.();$('sv').hidden=true;mainMenu()}
$('go8').onclick=open;$('svBack').onclick=close;$('sv').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
return{encode,decode,open,close,check}
})();
