(() => {
  'use strict';
  const root=document.querySelector('#shop'), bag=document.querySelector('#bag');
  const key='2f3d.cart.v2', choice='2f3d.fusion.choix.v1';
  const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const money=new Intl.NumberFormat('fr-CA',{currency:'CAD',style:'currency'});
  const price=c=>money.format(c/100);
  const btn=(action,title,cl='',disabled=false)=>`<button type="button" class="${cl}" data-do="${action}" ${disabled?'disabled':''}>${title}</button>`;
  let products=[],cart=[],color=0,qty=1,cat=0,ship=0,feature=0,warning='';
  const sku=id=>products.find(p=>p.id===id);
  const used=id=>cart.reduce((n,l)=>n+(l.id===id?l.qty:0),0);
  function persistent(){
    try{const pref=JSON.parse(localStorage.getItem(choice));return pref?.allow===true&&pref.until>Date.now()}catch{return false}
  }
  function restore(){
    try{
      const enabled=persistent();
      if(!enabled)localStorage.removeItem(key);
      const saved=JSON.parse((enabled?localStorage:sessionStorage).getItem(key));
      if(!Array.isArray(saved))return;
      for(const l of saved){
        const p=sku(l?.id);
        if(!p||!p.colors.includes(l.c)||!Number.isInteger(l.qty)||l.qty<1||used(p.id)+l.qty>p.stock){
          warning='Le catalogue a changé. Vérifiez les articles disponibles dans votre panier.';continue;
        }
        cart.push({id:p.id,c:l.c,qty:l.qty});
      }
    }catch{warning='La mémorisation du panier est indisponible.'}
  }
  function remember(){
    document.querySelector('#count').textContent=cart.reduce((a,l)=>a+l.qty,0);
    try{
      const keep=persistent();
      (keep?sessionStorage:localStorage).removeItem(key);
      (keep?localStorage:sessionStorage).setItem(key,JSON.stringify(cart));
    }catch{}
  }
  const image=(p,cl='')=>`<img class="${cl}" src="${esc(p.photo)}" alt="${esc(p.name)}">`;
  const categories=()=>['Tout',...new Set(products.map(p=>p.category))];
  const back=()=>btn('home','←　Retour à la boutique','back');
  function shop(){
    let p=products[feature];
    if(!p)return '<section class="wrap admin"><h1>La boutique<em>.</em></h1><p class="pad">Le catalogue est en préparation. Vous avez déjà un projet en tête ?</p><a class="cta" href="commandes.html#devis">Demander un devis ↗</a></section>';
    const banner=p.position===1 && p.revision===1;
    return `<section class="hero ${banner?'':'other'}">${image(banner?{...p,photo:'boutique-banniere.webp'}:p)}
      <div><div class="tag">À la une　/　${esc(p.category)}</div><h1>${esc(p.name)}<em>.</em></h1>
      <p>${esc(p.description.split('. ')[0].slice(0,84))}${p.description.includes('. ')?'.':''}</p>
      <div class="actions">${btn('show:'+p.id,'Voir le produit　↗','cta')}<b>${price(p.cents)}</b></div></div>
      ${products.length>1?'<div class="arrows">'+btn('prev','←','cir')+btn('next','→','cir')+'</div>':''}</section>
      <section class="wrap section" id="catalogue"><div class="line heading"><h2>La boutique<em>.</em></h2>
      <div class="row filter">${categories().map((c,i)=>btn('cat:'+i,esc(c),cat===i?'on':'')).join('')}</div></div>
      <div class="grid">${products.filter(p=>!cat||p.category===categories()[cat]).map(p=>btn('show:'+p.id,
        image(p)+'<i>↗</i><div class="line"><h3>'+esc(p.name)+'</h3><span>'+price(p.cents)+'</span></div><small>'+esc(p.stock?p.colors.join(' · '):'Épuisé')+'</small>','card')).join('')}</div></section>`;
  }
  const counter=(i,n,max)=>'<div class="qty">'+btn('minus:'+i,'−','',n<=1)+n+btn('plus:'+i,'+','',n>=max)+'</div>';
  function detail(p){
    const left=p.stock-used(p.id);
    return `<section class="wrap">${back()}<div class="split"><div>${image(p,'mainpic')}<p class="note">Photo illustrative. Les accessoires de présentation ne sont pas inclus.</p></div>
    <article class="desc"><div class="tag">${esc(p.category)}</div><h1>${esc(p.name)}<em>.</em></h1><b class="price">${price(p.cents)}</b><p>${esc(p.description)}</p>
    <div class="rule"><b>Couleur du produit</b><div class="colors">${p.colors.map((c,i)=>btn('color:'+i,esc(c),i===color?'on':'')).join('')}</div>
    <div class="actions">${counter('detail',qty,left)}${btn('add',left?'Ajouter au panier':p.stock?'Stock déjà au panier':'Épuisé','cta full',!left)}</div>
    <small>Ramassage local ou expédition sur demande.</small><small>Virement Interac après confirmation de 2F3D.</small></div></article></div></section>`;
  }
  const total=()=>cart.reduce((n,l)=>n+sku(l.id).cents*l.qty,0);
  function basket(){
    return `<section class="wrap">${back()}<div class="split"><div><h1>Mon panier<em>.</em></h1><p class="note" role="status">${esc(warning)}</p>
      ${cart.length?cart.map((l,i)=>{const p=sku(l.id);return `<div class="item rule">${image(p,'mini')}<div class="grow"><b>${esc(p.name)}</b><div>${esc(l.c)}</div>${counter(i,l.qty,l.qty+p.stock-used(l.id))}</div><div>${price(p.cents*l.qty)}<br>${btn('remove:'+i,'Retirer','link')}</div></div>`}).join(''):'<p>Votre panier est vide.</p>'}</div>
      ${cart.length?`<div class="box"><h3>Réception</h3><div class="pair">${['Ramassage local','Expédition'].map((x,i)=>btn('ship:'+i,x,'option select '+(ship===i?'on':'' ))).join('')}</div>
      <div class="line pad"><b>Sous-total avant taxes</b><b>${price(total())}</b></div><p>2F3D confirmera la disponibilité, le délai et le total${ship?', frais de livraison compris':''} avant tout virement Interac.</p>
      <div class="actions">${btn('quote','Continuer vers le devis ↗','cta full')}</div><p class="note">Aucun paiement à cette étape.</p></div>`:''}</div></section>`;
  }
  function quote(){
    const text=['Demande boutique 2F3D',...cart.map(l=>l.qty+' × '+sku(l.id).name+' — '+l.c+' · '+price(l.qty*sku(l.id).cents)),
      'Sous-total indicatif avant taxes : '+price(total()),ship?'Expédition · frais à confirmer':'Ramassage local','Virement Interac après confirmation'].join('\n');
    try{sessionStorage.setItem('2f3d.request',JSON.stringify({text,time:Date.now()}));location.href='commandes.html#panier'}
    catch{warning='Stockage bloqué. Vous pouvez transmettre votre sélection à info@2f3d.ca.';render()}
  }
  const current=()=>sku(location.hash.slice(1));
  function render(){
    remember();
    const p=current();
    root.innerHTML=location.hash==='#panier'?basket():p?detail(p):shop();
  }
  function view(hash){
    color=0;qty=1;
    if(location.hash===hash)render();else location.hash=hash;
    scrollTo(0,0);
  }
  function route(){color=0;qty=1;render();scrollTo(0,0)}
  function act(e){
    const control=e.target.closest('button[data-do]');if(!control)return;
    const [a,v]=control.dataset.do.split(':'),p=current();
    if(a==='home')return view('#catalogue');
    if(a==='show')return view('#'+v);
    if(a==='quote')return quote();
    if(a==='cat')cat=+v;
    if(a==='next'||a==='prev')feature=(feature+products.length+(a==='next'?1:-1))%products.length;
    if(a==='ship')ship=+v;
    if(a==='color')color=+v;
    if(a==='remove')cart.splice(+v,1);
    if(a==='plus'||a==='minus'){
      const d=a==='plus'?1:-1;
      if(v==='detail')qty=Math.max(1,Math.min(p.stock-used(p.id),qty+d));
      else{const l=cart[+v];l.qty=Math.max(1,Math.min(l.qty+sku(l.id).stock-used(l.id),l.qty+d))}
    }
    if(a==='add'&&p&&used(p.id)+qty<=p.stock){
      const c=p.colors[color],l=cart.find(l=>l.id===p.id&&l.c===c);
      if(l)l.qty+=qty;else cart.push({id:p.id,c,qty});
      return view('#panier');
    }
    render();
  }
  async function init(){
    try{
      const {url,anon}=window.cataloguePublic;
      const endpoint=url+'/rest/v1/ac3d_catalogue?published=eq.true&select=id,name,description,category,cents,colors,stock,position,revision,photo&order=position.asc,name.asc';
      const r=await fetch(endpoint,{headers:{apikey:anon,Authorization:'Bearer '+anon},cache:'no-store'});
      if(!r.ok)throw Error();
      products=await r.json();
      restore();render();
      root.addEventListener('click',act);bag.onclick=()=>view('#panier');addEventListener('hashchange',route);
      addEventListener('storage',e=>{if(e.key===choice&&!persistent())remember()});
    }catch{
      bag.hidden=true;
      root.innerHTML='<section class="wrap admin"><h1>Boutique indisponible</h1><p class="pad">Réessayez plus tard ou décrivez votre projet dans le formulaire.</p><a class="cta" href="commandes.html#devis">Demander un devis ↗</a></section>';
    }
  }
  init();
})();
