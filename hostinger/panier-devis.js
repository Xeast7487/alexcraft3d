(() => {
  if (location.hash !== '#panier') return;
  const form = document.querySelector('#devis-form');
  const desc = document.querySelector('#dv-desc');
  if (!form || !desc) return;
  try {
    const transfer = JSON.parse(sessionStorage.getItem('2f3d.request'));
    if (!transfer || typeof transfer.text !== 'string' || Date.now() - transfer.time > 900000) return;
    if (!desc.value) desc.value = transfer.text + '\n\n';
    desc.rows = 9;
    const cartKey = '2f3d.cart.v2';
    const original = sessionStorage.getItem(cartKey) || localStorage.getItem(cartKey);
    form.addEventListener('reset', () => {
      sessionStorage.removeItem('2f3d.request');
      for (const area of [sessionStorage, localStorage]) {
        if (area.getItem(cartKey) === original) area.removeItem(cartKey);
      }
    }, {once:true});
    history.replaceState(history.state,'','#devis');
    form.scrollIntoView({block:'center'});
  } catch { /* Le formulaire reste disponible si le stockage est bloqué. */ }
})();
