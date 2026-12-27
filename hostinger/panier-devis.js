(() => {
  if(location.hash!=='#panier')return;
  const section=document.querySelector('#devis');
  if(!section)return;
  const requestKey='2f3d.request',cartKey='2f3d.cart.v2';
  let transfer;
  try{transfer=JSON.parse(sessionStorage.getItem(requestKey))}catch{}
  const custom=()=>{
    const url=new URL(location.href);
    url.hash='devis';
    location.replace(url);
    location.reload();
  };
  for(const link of document.querySelectorAll('a[href="#devis"]'))link.addEventListener('click',e=>{e.preventDefault();custom()});
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  const request=section.querySelector('.request');
  section.querySelector('aside').style.display='none';
  section.style.gridTemplateColumns='minmax(0,760px)';
  // Detach the quote form, including its existing email submit listener.
  request.innerHTML=`<h2>Commande boutique</h2>
    <p id="order-info" role="status"></p>
    <a class="under jump" href="boutique.html#panier">Retour au panier ↗</a>`;
  const info=request.querySelector('#order-info');
  if(!transfer?.id||!transfer.order?.lines?.length||Date.now()-transfer.time>900000){
    info.textContent='Votre sélection a expiré. Vérifiez votre panier avant de continuer.';
    return;
  }
  info.textContent='2F3D confirmera le total et les modalités par courriel. Aucun paiement maintenant.';
  request.insertAdjacentHTML('beforeend',`<form id="devis-form" method="post" action="boutique.html">
    <div class="pair"><label>Nom<input required id="dv-nom" maxlength="90" autocomplete="name"></label>
    <label>Courriel<input required id="dv-email" maxlength="254" type="email" autocomplete="email"></label></div>
    <input hidden tabindex="-1" id="order-trap" autocomplete="off">
    <label>Votre sélection<textarea id="dv-desc" rows="10" readonly></textarea></label>
    <p role="alert" id="dv-error" hidden></p>
    <div class="submit"><button class="action" type="submit">Envoyer la commande ↗</button>
    <a href="confidentialite.html" target="_blank" rel="noopener" class="under">Confidentialité</a></div></form>`);
  const form=request.querySelector('form'),btn=form.querySelector('button'),error=form.querySelector('#dv-error');
  const summary=form.querySelector('#dv-desc');
  summary.value=transfer.text;
  const resize=()=>{summary.style.height='auto';summary.style.height=summary.scrollHeight+6+'px'};
  resize();
  addEventListener('resize',resize);
  form.onsubmit=async event=>{
    event.preventDefault();
    if(btn.disabled)return;
    error.hidden=true;
    btn.disabled=true;
    try{
      if(Date.now()-transfer.time>900000||JSON.parse(sessionStorage.getItem(requestKey))?.id!==transfer.id){
        error.textContent='Retournez au panier pour vérifier votre sélection.';error.hidden=false;return;
      }
      const payload={...transfer.order,id:transfer.id,buyer:form.querySelector('#dv-nom').value.trim(),
        email:form.querySelector('#dv-email').value.trim(),trap:form.querySelector('#order-trap').value};
      const response=await fetch('https://admin.2f3d.ca/api/checkout',{
        method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
        signal:AbortSignal.timeout(20000)
      });
      const result=await response.json();
      if(!response.ok){error.textContent=result.error||'Commande non confirmée. Réessayez.';error.hidden=false;return}
      if(!result.ref)throw Error();
      form.remove();
      request.querySelector('h2').textContent='Commande reçue';
      info.textContent='Référence '+result.ref+'. Gardez cette référence pour nos échanges. Le suivi en dessous concerne les projets sur mesure. Attendez notre courriel avant tout virement Interac.';
      request.querySelector('a').textContent='Retour à la boutique ↗';
      request.querySelector('a').href='boutique.html';
      info.style.overflowWrap='anywhere';
      info.scrollIntoView({block:'center'});
      try{
        sessionStorage.removeItem(requestKey);
        for(const storage of [sessionStorage,localStorage])if(storage.getItem(cartKey)===transfer.cart)storage.removeItem(cartKey);
      }catch{}
    }catch{
      error.textContent='Confirmation indisponible. Réessayez ici sans modifier les coordonnées pour éviter un doublon.';
      error.hidden=false;
    }finally{btn.disabled=false}
  };
  request.scrollIntoView({block:'center'});
})();
