(()=>{
  'use strict';
  if(document.getElementById('aide-2f3d'))return;
  const api='https://admin.2f3d.ca/api/chat';
  const old=document.getElementById('chat-bubble');
  if(old)old.style.display='none';
  const widget=document.createElement('div');
  widget.id='aide-2f3d';
  const box=widget.attachShadow({mode:'open'});
  box.innerHTML=`<style>
   *{box-sizing:border-box} [hidden]{display:none!important}
   :host{position:fixed;bottom:calc(16px + env(safe-area-inset-bottom));right:16px;z-index:9998;font:15px/1.45 system-ui,sans-serif;color:#191a1c;text-align:left}
   button,a{font:inherit;cursor:pointer;color:inherit}button{background:none;border:none}
   .start{background:#ff6508;color:#171718;font-size:15px;font-weight:750;display:flex;gap:9px;align-items:center;border-radius:26px;padding:13px 17px;box-shadow:0 4px 18px #0002}
   section{width:min(365px,calc(100vw - 32px));max-height:calc(100dvh - 48px);display:flex;flex-direction:column;background:#fafaf9;box-shadow:0 12px 45px #0003;border-radius:14px;overflow:hidden;border:1px solid #0002}
   header,footer,form{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px}
   header{background:#161718;color:white;font-size:17px}header span{color:#ff6508}header button{color:white;font-size:23px;padding:0 6px}
   main{padding:16px;overflow:auto;overscroll-behavior:contain}p{margin:0 0 12px;white-space:pre-line;overflow-wrap:anywhere}
   .ask,.answer{background:#eee;padding:11px;border-radius:10px;margin-right:12px}.ask{background:#ffdec6;margin:0 0 12px 12px}
   details{border-top:1px solid #ddd;padding:9px 0}summary{cursor:pointer;font-weight:600}details p{margin:9px 0 0}
   small{font-size:12px;color:#535353;display:block;padding:0 16px 8px}form{padding:6px 12px}textarea{width:100%;min-width:0;font:16px system-ui;padding:10px;border:1px solid #bbb;border-radius:8px;resize:none}
   form button{background:#ff6508;color:black;border-radius:7px;font-size:21px;height:44px;width:48px;flex:none}button:disabled{opacity:.6}
   footer{font-size:13px;background:#eeefed;padding:11px 16px}a{font-weight:650}
   @media(max-width:540px){.start{padding:12px}.start b{display:none}}
  </style>
  <button class="start" aria-label="Aide en impression 3D" aria-expanded="false">
   <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3h18v14H9l-6 4zM7 8h10M7 12h7"/></svg><b>Aide 3D</b>
  </button>
  <section role="dialog" aria-label="Aide en impression 3D" hidden>
   <header><strong><span>2F3D</span>　Aide 3D</strong><button aria-label="Fermer">×</button></header>
   <main><p>Une question sur ton impression 3D ?</p>
    <details><summary>Quel fichier fournir ?</summary><p>Un fichier STL, OBJ, 3MF ou STEP, avec les dimensions souhaitées en millimètres. Sans fichier, décris ta pièce et indique les mesures disponibles.</p></details>
    <details><summary>Quel matériau choisir ?</summary><p>Le PLA convient souvent aux objets décoratifs à l’intérieur. Pour une pièce fonctionnelle, précise les efforts, la température et l’exposition à l’humidité.</p></details>
    <details><summary>Comment obtenir un prix ?</summary><p>Dans ta demande de devis, précise la quantité, les dimensions, la couleur et l’usage de la pièce.</p></details>
    <div role="log" aria-live="polite"></div>
   </main>
   <div hidden class="online">
    <small>Assistant IA · Impression 3D uniquement. Chaque question est envoyée séparément à Anthropic. N’inclus aucune donnée personnelle. <a href="/confidentialite.html">Confidentialité</a></small>
    <form><textarea rows="2" maxlength="500" aria-label="Question sur l’impression 3D" placeholder="Pose ta question…" required></textarea><button aria-label="Envoyer">↑</button></form>
   </div>
   <footer><a href="/commandes.html#devis">Demander un devis ↗</a><a href="mailto:info@2f3d.ca">Écrire à 2F3D</a></footer>
  </section>`;
  document.body.append(widget);
  const el=s=>box.querySelector(s),start=el('.start'),panel=el('section'),field=el('textarea'),close=el('header button');
  start.onclick=async()=>{
    start.hidden=true;start.setAttribute('aria-expanded','true');panel.hidden=false;close.focus();
    try{
      const r=await fetch(api,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7000)});
      el('.online').hidden=!(r.ok&&(await r.json()).active);
    }catch{el('.online').hidden=true}
  };
  close.onclick=()=>{panel.hidden=true;start.hidden=false;start.setAttribute('aria-expanded','false');start.focus()};
  box.addEventListener('keydown',e=>{if(e.key==='Escape')close.click()});
  function add(content,cls){
    const p=document.createElement('p');p.className=cls;p.textContent=content;el('[role=log]').append(p);
    el('main').scrollTop=el('main').scrollHeight;return p;
  }
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();el('form').requestSubmit()}};
  el('form').onsubmit=async e=>{
    e.preventDefault();
    const question=field.value.trim(),btn=el('form button');
    if(!question||btn.disabled)return;
    btn.disabled=true;field.value='';add(question,'ask');
    const pending=add('Recherche…','answer');
    try{
      const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({question}),signal:AbortSignal.timeout(17000)});
      if(!r.ok)throw Error();
      pending.textContent=(await r.json()).message;
    }catch{pending.textContent='Le service ne répond pas. Écris à info@2f3d.ca.'}
    finally{btn.disabled=false;el('main').scrollTop=el('main').scrollHeight}
  };
})();
