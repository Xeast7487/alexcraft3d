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
  let city='',rates=[],postal='';
  const limit=p=>['demand','hybrid'].includes(p.fulfilment)?999:Math.min(999,p.stock);
  const availability=(p,n)=>n>p.stock?(n-p.stock)+' à fabriquer sur demande':'En stock';
  const valid=()=>/^[ABCEGHJKLMNPRSTVXY]\d[ABCEGHJKLMNPRSTVWXYZ]\d[ABCEGHJKLMNPRSTVWXYZ]\d$/.test(postal);
  const fee=()=>!ship?0:valid()?rates.find(r=>r.prefix==='*'||postal.startsWith(r.prefix))?.cents:null;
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
        if(!p||!p.colors.includes(l.c)||!Number.isInteger(l.qty)||l.qty<1||used(p.id)+l.qty>limit(p)){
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
        image(p)+'<i>↗</i><div class="line"><h3>'+esc(p.name)+'</h3><span>'+price(p.cents)+'</span></div><small>'+esc(limit(p)?p.colors.join(' · '):'Épuisé')+'</small>','card')).join('')}</div></section>`;
  }
  const counter=(i,n,max)=>'<div class="qty">'+btn('minus:'+i,'−','',n<=1)+n+btn('plus:'+i,'+','',n>=max)+'</div>';
  function detail(p){
    const left=limit(p)-used(p.id);
    return `<section class="wrap">${back()}<div class="split"><div>${image(p,'mainpic')}<p class="note">Photo illustrative. Les accessoires de présentation ne sont pas inclus.</p></div>
    <article class="desc"><div class="tag">${esc(p.category)}</div><h1>${esc(p.name)}<em>.</em></h1><b class="price">${price(p.cents)}</b><p>${esc(p.description)}</p>
    <div class="rule"><b>Couleur du produit</b><div class="colors">${p.colors.map((c,i)=>btn('color:'+i,esc(c),i===color?'on':'')).join('')}</div>
    <div class="actions">${counter('detail',qty,left)}${btn('add',left?'Ajouter au panier':limit(p)?'Quantité maximale au panier':'Épuisé','cta full',!left)}</div>
    <small>${left?availability(p,used(p.id)+qty):''}</small><small>Paiement complet par virement Interac après confirmation de 2F3D.</small></div></article></div></section>`;
  }
  const total=()=>cart.reduce((n,l)=>n+sku(l.id).cents*l.qty,0);
  function totals(){
    const cost=fee();
    const ready=ship?valid():!!city;
    return `<div class="line pad"><b>Articles</b><b>${price(total())}</b></div>
      ${ship?'<p>'+(!ready?'Entrez un code postal canadien valide.':cost==null?'Frais à confirmer par 2F3D.':'Expédition · '+price(cost))+'</p>':''}
      ${cost!=null?'<div class="line pad"><b>Total avant taxes</b><b>'+price(total()+cost)+'</b></div>':''}
      <p>2F3D confirmera la disponibilité, le délai et le montant final par courriel. Paiement complet par virement Interac après confirmation.</p>
      <div class="actions">${btn('quote','Continuer la demande ↗','cta full',!ready)}</div><p class="note">Aucun paiement à cette étape.</p>`;
  }
  function basket(){
    const pending=products.filter(p=>used(p.id)>p.stock).map(p=>esc(p.name)+" · "+availability(p,used(p.id))).join("<br>");
    return `<section class="wrap">${back()}<div class="split"><div><h1>Mon panier<em>.</em></h1><p class="note" role="status">${esc(warning)}</p><p>${pending}</p>
      ${cart.length?cart.map((l,i)=>{const p=sku(l.id);return `<div class="item rule">${image(p,'mini')}<div class="grow"><b>${esc(p.name)}</b><div>${esc(l.c)}</div>${counter(i,l.qty,l.qty+limit(p)-used(l.id))}</div><div>${price(p.cents*l.qty)}<br>${btn('remove:'+i,'Retirer','link')}</div></div>`}).join(''):'<p>Votre panier est vide.</p>'}</div>
      ${cart.length?`<div class="box"><h3>Réception</h3><div class="pair">${city?btn('ship:0','Ramassage à '+esc(city),'option select '+(!ship?'on':'')):''}${btn('ship:1','Expédition','option select '+(ship?'on':''))}</div>
      ${ship?'<label style="display:block;margin-top:1rem">Code postal canadien<input id="postal" style="display:block;width:100%;padding:12px;margin-top:6px;font-size:16px;color:#151515;background:white;border:1px solid #888" autocomplete="postal-code" maxlength="7" value="'+esc(postal)+'" placeholder="A1A 1A1"></label>':''}
      <div id="totals" aria-live="polite">${totals()}</div></div>`:''}</div></section>`;
  }
  function quote(){
    if(!cart.length||(ship?!valid():!city))return;
    const cost=fee();
    const text=['Commande boutique 2F3D',...cart.map(l=>l.qty+' × '+sku(l.id).name+' — '+l.c+' · '+price(l.qty*sku(l.id).cents)),
      ...products.filter(p=>used(p.id)>p.stock).map(p=>p.name+' · '+availability(p,used(p.id))),
      'Articles · '+price(total()),ship?'Expédition · '+postal+' · '+(cost==null?'frais à confirmer':price(cost)):'Ramassage à '+city,
      cost==null?'Total à confirmer':'Total indicatif avant taxes · '+price(total()+cost),
      'Paiement complet par virement Interac après confirmation'].join('\n');
    try{
      if(cart.length>40){warning='Limite de 40 lignes par commande.';render();return}
      const lines=cart.map(l=>({...l,cents:sku(l.id).cents,mode:sku(l.id).fulfilment}));
      const order={lines,city:ship?'':city,postal:ship?postal:'',fee:cost??null};
      const previous=JSON.parse(sessionStorage.getItem('2f3d.request')||'null');
      const id=previous?.id&&JSON.stringify(previous.order)===JSON.stringify(order)?previous.id:crypto.randomUUID();
      sessionStorage.setItem('2f3d.request',JSON.stringify({id,order,text,time:Date.now(),cart:JSON.stringify(cart)}));
      location.href='commandes.html#panier';
    }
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
    if(a==='ship')ship=city?+v:1;
    if(a==='color')color=+v;
    if(a==='remove')cart.splice(+v,1);
    if(a==='plus'||a==='minus'){
      const d=a==='plus'?1:-1;
      if(v==='detail')qty=Math.max(1,Math.min(limit(p)-used(p.id),qty+d));
      else{const l=cart[+v];l.qty=Math.max(1,Math.min(l.qty+limit(sku(l.id))-used(l.id),l.qty+d))}
    }
    if(a==='add'&&p&&used(p.id)+qty<=limit(p)){
      const c=p.colors[color],l=cart.find(l=>l.id===p.id&&l.c===c);
      if(l)l.qty+=qty;else cart.push({id:p.id,c,qty});
      return view('#panier');
    }
    render();
  }
  async function init(){
    try{
      const {url,anon}=window.cataloguePublic;
      const endpoint=url+'/rest/v1/ac3d_catalogue?published=eq.true&select=id,name,description,category,cents,colors,stock,fulfilment,position,revision,photo&order=position.asc,name.asc';
      const r=await fetch(endpoint,{headers:{apikey:anon,Authorization:'Bearer '+anon},cache:'no-store'});
      if(!r.ok)throw Error();
      const settings=await fetch(url+'/rest/v1/ac3d_livraison?select=city,rates',{headers:{apikey:anon,Authorization:'Bearer '+anon},cache:'no-store'});
      if(!settings.ok)throw Error();
      const [config]=await settings.json();
      city=config.city;
      rates=config.rates.sort((a,b)=>(b.prefix==='*'?0:b.prefix.length)-(a.prefix==='*'?0:a.prefix.length));
      products=await r.json();
      ship=city?0:1;
      root.addEventListener('input',e=>{
        if(e.target.id!=='postal')return;
        postal=e.target.value.toUpperCase().replace(/\s/g,'');
        root.querySelector('#totals').innerHTML=totals();
      });
      restore();render();
      root.addEventListener('click',act);bag.onclick=()=>view('#panier');addEventListener('hashchange',route);
      addEventListener('storage',e=>{if(e.key===choice&&!persistent())remember()});
    }catch{
      bag.hidden=true;
      root.innerHTML='<section class="wrap admin"><h1>Boutique indisponible</h1><p class="pad">Réessayez plus tard ou décrivez votre projet dans le formulaire.</p><a class="cta" href="commandes.html#devis">Demander un devis ↗</a></section>';
    }
  }
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  init();
})();
