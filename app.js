// Det som gör spelet till en app: installationsknapp, offlinestöd och telefonens bakåtknapp.
(()=>{
  if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
  navigator.storage?.persist?.().catch(()=>{}); // be telefonen att inte rensa lag och poäng

  // knappen syns bara i huvudmenyn, och bara när telefonen erbjuder installation
  const css=document.createElement('style');css.textContent='#install[hidden],#go4[hidden]~#install{display:none}';document.head.append(css);
  const b=document.createElement('button');b.id='install';b.type='button';b.textContent='Installera appen';b.hidden=true;$('acts').append(b);let ask=null;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;b.hidden=false});
  addEventListener('appinstalled',()=>{ask=null;b.hidden=true});
  b.onclick=async()=>{b.blur();if(!ask)return;const a=ask;ask=null;b.hidden=true;a.prompt();await a.userChoice};

  // bakåt mitt i en match pausar i stället för att stänga spelet
  let armed=false;const arm=()=>{if(!armed){armed=true;history.pushState({spel:1},'')}};
  addEventListener('pointerup',arm);
  addEventListener('popstate',()=>{armed=false;
    if(MODE==='match'&&Match.live()){Match.pause();arm()}
    else for(const[view,back]of[['pk','pkBack'],['ks','ksBack'],['ar','arBack'],['team','tback'],['league','lgBack']])if(!$(view).hidden){$(back).click();arm();break}});
})();
