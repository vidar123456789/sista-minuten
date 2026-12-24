// Marknaden: köp spelare av andra klubbar, eller byt till dig dem mot en egen spelare och poäng. Laddas efter league.js.
// Utbud, priser och värden räknas ut i team.js. Här finns bara skärmen.
const Market=(()=>{
const {el,face,sure,POS,RAR}=Team,FILTER=[['Alla',-1],['Mål',0],['Back',1],['Mitt',2],['Anfall',3]];
let show=-1,deal=null;
const num=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0'),low=t=>t.toLowerCase();
// spelaren bär sin klubbs tröja tills han är din
function tile(o){const c=o.c,his=!Team.data.seed.includes(c.id)&&!Team.data.cards.some(x=>x.id===c.id),d=el('div','card'+(c.r>1?' shine':'')),im=el('img'),p=el('p');d.style.setProperty('--r',RAR[c.r].c);face(im,his?{...c,wear:o.wear}:c);Team.facts(c).forEach(x=>p.append(el('span','',x)));d.append(el('b','',Team.rateOf(c.lv)),im,el('strong','',c.n),el('em','',POS[c.pos][0]),p);if(c.f>4){const f=el('i','',`+${c.f} %`);f.title='Har spelat bra och är därför dyrare';d.append(f)}return d}
function fits(c){const w=Team.target(c),at=Team.rateAt(c,w),now=Team.rating(w);return{w,up:at>now,txt:at>now?`Bättre än ${Team.names(w)}, ${now}`:`Inte bättre än ${Team.names(w)}, ${now}`}}
function offer(o){const c=o.c,box=el('div','pc'),two=el('div','two'),f=fits(c),note=el('small','',f.txt);if(f.up)note.className='up';box.append(tile(o),el('span','from',`Från ${o.club}`),note,two);
  if(o.sold){const inTeam=Team.data.seed.includes(c.id),onBench=Team.data.cards.some(x=>x.id===c.id);note.className='';note.textContent=inTeam?'Spelar i ditt lag':onBench?'Sitter på din bänk':'Såld';
    if(onBench&&f.up){const b=el('button','in',`Byt in mot ${Team.names(f.w)}`);b.type='button';b.onclick=()=>{if(Team.swap(f.w,c.id)){sound('win1');tell('');render()}};two.append(b)}else two.remove();return box}
  const full=Team.data.cards.length>=Team.CAP,poor=Team.data.pts<o.price,b=sure(el('button','buy'),`Köp ${num(o.price)} p`,()=>{if(Team.buyPlayer(o.k)){sound('coin');sound('win'+Math.min(3,c.r));tell(`${c.n} är din och sitter på bänken.`);render()}}),t=el('button','','Byt');
  b.disabled=poor||full;b.setAttribute('aria-label',`Köp ${c.n} för ${o.price} poäng`);t.type='button';t.setAttribute('aria-label',`Byt till dig ${c.n}`);t.onclick=()=>{deal=o;sound('touch');tell('');render();$('mk').scrollTop=0};two.append(b,t);return box}
// ---------- Byte: välj vem du lämnar ----------
function rowOf(o,own,where){const c=own.c,q=el('div','swap'),im=el('img'),tx=el('div'),cost=Team.swapCost(o,c),b=sure(el('button','buy'),cost?`Betala ${num(cost)} p`:'Byt rakt av',()=>{const n=c.n;if(Team.barter(o.k,own)){sound('coin');sound('win'+Math.min(3,o.c.r));deal=null;tell(`${n} lämnar laget. ${o.c.n} är din${own.i!=null?' och tar platsen':' och sitter på bänken'}.`);render()}});
  q.style.setProperty('--r',RAR[c.r].c);face(im,c);tx.append(el('b','',`${c.n}, ${own.i!=null?Team.rating(own.i):Team.rateOf(c.lv)}`),el('span','',`${where}. Räknas som ${num(Team.tradeIn(c))} p`));const over=Team.tradeIn(c)-o.price;if(over>=20&&over>o.price*.15)tx.append(el('span','loss',`Du förlorar ${num(over)} p på bytet`));if(own.i!=null)tx.append(el('span','',`${o.c.n} blir ${Team.rateAt(o.c,own.i)} här`));b.disabled=Team.data.pts<cost;b.setAttribute('aria-label',`Lämna ${c.n} och betala ${cost} poäng`);q.append(im,tx,b);return q}
function swaps(box){const o=deal,D=Team.data,top=el('div','want'),tx=el('div');tx.append(el('h2','',`Byt till dig ${o.c.n}`),el('p','',`${o.club} vill ha ${num(o.price)} poäng. Lämna en spelare så blir det billigare.`));top.append(tile(o),tx);box.append(top);
  const far=x=>{const d=Team.tradeIn(x.c)-o.price;return d>0?d*3:-d},by=(a,b)=>far(a)-far(b), // de som passar priset bäst först
    bench=D.cards.map(c=>({id:c.id,c})).sort(by),team=[...Array(11)].map((_,i)=>({i,c:Team.cardOf(i)})).filter(x=>!x.i===!o.c.g).sort(by);
  if(bench.length){box.append(el('h3','','På bänken'));bench.forEach(x=>box.append(rowOf(o,x,POS[x.c.pos][0])))}
  box.append(el('h3','','I laget'));team.forEach(x=>box.append(rowOf(o,x,`Spelar ${low(Team.posName(x.i))}`)))}
const tell=t=>{$('mkMsg').textContent=t};
const chips=FILTER.map(([n,g])=>{const b=el('button','',n);b.type='button';b.onclick=()=>{show=g;sound('touch');render()};$('mkTabs').append(b);return b});
function render(){const box=$('mkList');$('mkPts').textContent=num(Team.data.pts);box.textContent='';$('mkTabs').hidden=$('mkTip').hidden=!!deal;box.className=deal?'deal':'list';$('mkBack').textContent=deal?'Tillbaka':'Meny';
  if(deal)return swaps(box);chips.forEach((b,i)=>b.setAttribute('aria-pressed',FILTER[i][1]===show));
  Team.stock().filter(o=>show<0||o.c.g===show).forEach(o=>box.append(offer(o)))}
function open(){document.activeElement?.blur?.();deal=null;show=-1;tell('');$('panel').hidden=true;$('mk').hidden=false;render();$('mk').scrollTop=0}
function close(){if(deal){deal=null;render();return}document.activeElement?.blur?.();$('mk').hidden=true;mainMenu()}
$('mkBack').onclick=close;$('go10').onclick=()=>{$('go10').blur();open()};$('mk').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
return{open,close}
})();
