// Avbytarbänken: vem som startar när någon är skadad eller avstängd, och skärmen för byten under match. Laddas efter league.js.
// Själva bytet, korten och skadorna finns i match.js.
const Subs=(()=>{
const {el,POS,RAR}=Team,M=()=>Match.M;
// Juniorer: finns alltid, så att man kan byta även utan egna avbytare. En per position.
const JUNIOR=['Alm','Björk','Dahlin','Frid','Gran','Hed','Ljung','Rosén'].map((n,p)=>({id:20+p,r:0,g:p?p<4?1:p<5?2:3:0,pos:p,f:0,lv:p?[3,2,2,2,2]:[2,2,2],n,jr:true}));
// helst en ur samma del av laget: en anfallare hoppar bara in som back om han är mycket bättre
const part=c=>c.pos?c.pos<4?1:c.pos<5?2:3:0,score=(c,i)=>Team.rateAt(c,i)-(part(c)===part({pos:Team.FORMS[Team.data.fo].at[i]})?0:14);
const sorted=(list,i)=>list.sort((a,b)=>score(b,i)-score(a,i)||Team.loss(a.pos,i)-Team.loss(b.pos,i));
const pick=(i,free)=>{const own=Team.data.cards.filter(c=>!c.g===!i&&free(c));return[...sorted(own,i),...(own.length<3?sorted(JUNIOR.filter(c=>!c.g===!i&&free(c)),i).slice(0,3):[])]};
// startelvan. I ligan ersätts skadade och avstängda av den bästa på bänken: for är vem, why är varför
function eleven(league){const team=[...Array(11)].map((_,i)=>Team.cardOf(i)),used=new Set(team.map(c=>c.id));if(!league)return team;
  return team.map((c,i)=>{const q=Team.away(c.id);if(!q)return c;const s=pick(i,o=>!used.has(o.id)&&!Team.away(o.id))[0];if(!s)return c;used.add(s.id);return{...s,for:c.n,why:q.k==='s'?'skadad':'avstängd'}})}
// vilka som kan bytas in på plats i just nu
const bench=i=>{const m=M();return pick(i,c=>!m.gone.has(c.id)&&!m.sq.some(q=>q.id===c.id)&&!m.plan.some(q=>q.c.id===c.id)&&!(m.lg&&Team.away(c.id)))};

// ---------- Skärmen ----------
let S=null,sel=-1;
const tone=e=>e>60?'#4fd66b':e>30?'#ffd21f':'#ff5a4f';
function row(c,i,en,sub,f){const b=el('button','man'),off=Team.loss(c.pos,i),em=el('em',off?'off'+off:'',POS[c.pos][1]),t=el('div'),s=el('strong','',c.n),bar=el('div','en');b.type='button';em.style.setProperty('--r',RAR[c.r].c);bar.style.setProperty('--e',en+'%');bar.style.setProperty('--ec',tone(en));t.append(s,el('small','',sub));b.append(em,t,bar,el('b','',Team.rateAt(c,i)));b.setAttribute('aria-label',`${c.n}, ${POS[c.pos][0].toLowerCase()}, betyg ${Team.rateAt(c,i)}, ork ${en} procent. ${sub}`);b.onclick=f;return b}
function render(){const m=M(),box=$('btList'),left=Match.left(),must=S.must!=null&&!m.plan.some(q=>q.i===S.must);box.textContent='';
  if(sel>=0){const c=m.sq[sel];$('btHead').textContent=must?`${c.n} är skadad`:`Vem ska in för ${c.n}?`;$('btTip').textContent=must?`Välj vem som ska in. ${left} ${left===1?'byte':'byten'} kvar.`:`${c.n} har betyg ${Team.rateAt(c,sel)} som pigg och spelar ${Team.posName(sel).toLowerCase()}.`;$('btBack').textContent=must?'Välj åt mig':'Tillbaka';
    for(const o of bench(sel)){const off=Team.loss(o.pos,sel);box.append(row(o,sel,100,(o.jr?'Junior, '+POS[o.pos][0].toLowerCase():POS[o.pos][0])+(off?', ovan här':''),()=>choose(o)))}return}
  $('btHead').textContent='Byten';$('btBack').textContent='Klar';$('btTip').textContent=(left?`${left} ${left===1?'byte':'byten'} kvar. Tryck på den som ska ut.`:'Inga byten kvar.')+(m.plan.length&&!m.set&&m.st==='play'?' Bytet görs nästa gång spelet stannar.':'');
  m.sq.forEach((c,i)=>{const p=Match.teams[0][i],q=m.plan.find(q=>q.i===i),en=Math.round(p.gk?100:p.en*100);const b=row(c,i,en,p.out?'Inte med längre':q?`${q.c.n} kommer in. Tryck för att ångra`:`${Team.posName(i)}, ork ${en} %`,()=>{if(q){m.plan=m.plan.filter(x=>x!==q);sound('touch');return render()}sel=i;render();$('bt').scrollTop=0});if(p.yc&&!p.out)b.querySelector('strong').append(el('u'));if(q)b.classList.add('go');b.disabled=p.out||!q&&!left;box.append(b)})}
function choose(c){const m=M();m.plan.push({i:sel,c});sound('touch');sel=-1;if(S.must!=null)return close();render();$('bt').scrollTop=0}
function open(o){S=o;sel=o.must??-1;document.activeElement?.blur?.();render();$('bt').hidden=false;$('bt').scrollTop=0}
function back(){if(sel>=0&&S.must!=null)return choose(bench(sel)[0]);if(sel>=0){sel=-1;return render()}close()}
function close(){document.activeElement?.blur?.();$('bt').hidden=true;const f=S.done;S=null;f()}
$('btBack').onclick=back;$('bt').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')back()});
// mot en kompis stannar inte matchen: skärmen ritas om när ett byte görs, och stängs när halvleken tar slut eller börjar
const redraw=()=>{if(S)render()},shut=()=>{if(S)close()};
return{eleven,bench,open,redraw,shut,JUNIOR}
})();
