// Det som gör spelet till en app: installationsknapp, offlinestöd och telefonens bakåtknapp.
(()=>{
  // ny version: startar om av sig själv i menyn om man inte har rört något, annars visas en knapp
  const fresh=document.createElement('button');fresh.id='fresh';fresh.type='button';fresh.textContent='Ny version finns, uppdatera';fresh.hidden=true;fresh.onclick=()=>location.reload();
  const sw=navigator.serviceWorker;let reg=null,used=false;addEventListener('pointerdown',()=>used=true,true);addEventListener('keydown',()=>used=true,true);
  if(sw){let had=!!sw.controller;sw.addEventListener('controllerchange',()=>{if(!had){had=true;return}if(!used&&MODE==='min'&&!$('panel').hidden)location.reload();else fresh.hidden=false});
    addEventListener('load',()=>sw.register('sw.js').then(r=>reg=r).catch(()=>{}));document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg?.update().catch(()=>{})})}
  navigator.storage?.persist?.().catch(()=>{}); // be telefonen att inte rensa lag och poäng

  // knappen syns bara i huvudmenyn, och bara när telefonen erbjuder installation
  const css=document.createElement('style');css.textContent='#install[hidden],#go4[hidden]~#install,#fresh[hidden],#go4[hidden]~#fresh{display:none}#panel #fresh{background:#4fd66b;color:#22123a}#panel .menu #fresh{grid-column:1/-1}';document.head.append(css);
  const b=document.createElement('button');b.id='install';b.type='button';b.textContent='Installera appen';b.hidden=true;$('acts').append(b,fresh);let ask=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;b.hidden=false});
  addEventListener('appinstalled',()=>{ask=null;b.hidden=true});
  b.onclick=async()=>{b.blur();if(!ask)return;const a=ask;ask=null;b.hidden=true;a.prompt();await a.userChoice};

  // bakåt mitt i en match pausar i stället för att stänga spelet
  let armed=false;const arm=()=>{if(!armed){armed=true;history.pushState({spel:1},'')}};
  addEventListener('pointerup',arm);
  addEventListener('popstate',()=>{armed=false;
    if(MODE==='match'&&Match.live()&&$('panel').hidden){Match.pause();arm()}
    else for(const[view,back]of[['bt','btBack'],['pk','pkBack'],['ks','ksBack'],['sv','svBack'],['on','onBack'],['ar','arBack'],['mk','mkBack'],['team','tback'],['league','lgBack']])if(!$(view).hidden){$(back).click();arm();break}});
})();
