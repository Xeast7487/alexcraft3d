(() => {
  if (location.hash !== '#panier') return;
  const form = document.querySelector('#devis-form');
  const desc = document.querySelector('#dv-desc');
  if (!form || !desc) return;
  try {
    const transfer = JSON.parse(sessionStorage.getItem('2f3d.request'));
    if (!transfer || typeof transfer.text !== 'string' || Date.now() - transfer.time > 900000) return;
    const section=form.closest('#devis');
    section.querySelector('h2').textContent='Confirmer ma demande';
    section.querySelector('h2 + p').textContent='2F3D confirmera le total par courriel. Le paiement complet par virement Interac se fait après confirmation.';
    const link=section.querySelector('a[href="#estimateur"]');
    link.href='commandes.html#devis';
    link.textContent='Demander un devis sur mesure ↗';
    for(const a of document.querySelectorAll('a[href="#devis"]'))a.href='commandes.html#devis';
    addEventListener('hashchange',()=>{if(location.hash==='#devis')location.reload()});
    section.querySelector('aside').style.display='none';
    section.style.gridTemplateColumns='minmax(0, 760px)';
    form.querySelector('label[for="dv-desc"]').firstChild.textContent='Votre sélection et vos notes';
    form.querySelector('#dv-file-zone').parentElement.hidden=true;
    desc.value = transfer.text + '\n\n';
    desc.rows = 9;
    const cartKey = '2f3d.cart.v2';
    const original = sessionStorage.getItem(cartKey) || localStorage.getItem(cartKey);
    form.addEventListener('reset', () => {
      section.querySelector('h2').textContent='Demande envoyée';
      form.style.display='none';
      sessionStorage.removeItem('2f3d.request');
      for (const area of [sessionStorage, localStorage]) {
        if (area.getItem(cartKey) === original) area.removeItem(cartKey);
      }
    }, {once:true});
    form.autocomplete='off';
    form.scrollIntoView({block:'center'});
  } catch { /* Le formulaire reste disponible si le stockage est bloqué. */ }
})();
