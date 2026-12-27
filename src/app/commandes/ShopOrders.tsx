"use client";
import {useState,useEffect} from "react";

const states={received:"À confirmer",confirmed:"Confirmée",ready:"Prête",delivered:"Livrée",cancelled:"Annulée"};
type State=keyof typeof states;
const next:Record<State,State[]>={received:["confirmed","cancelled"],confirmed:["ready","cancelled"],ready:["delivered","cancelled"],delivered:[],cancelled:[]};
type Order={id:string;ref:string;created_at:string;buyer:string;email:string;destination:string;state:State;shipping:number|null;subtotal:number;
  lines:{name:string;color:string;qty:number;taken:number;cents:number}[]};
const money=(n:number)=>(n/100).toLocaleString("fr-CA",{style:"currency",currency:"CAD"});
const path="/api/boutique/orders";
export default function ShopOrders(){
  const [rows,setRows]=useState<Order[]>([]),[offset,setOffset]=useState(0);
  const [error,setError]=useState(""),[busy,setBusy]=useState(true),[denied,setDenied]=useState(false);
  async function load(start:number){
    setBusy(true);setError("");
    try{
      const res=await fetch(path+"?offset="+start,{cache:"no-store"});
      if(res.status===403||res.redirected){setRows([]);setDenied(true);return}
      if(!res.ok)throw Error();
      setRows(await res.json());setOffset(start);
    }catch{setError("Chargement impossible. Actualisez les commandes.")}
    finally{setBusy(false)}
  }
  useEffect(()=>{void load(0)},[]);
  async function change(o:Order,state:State){
    if(state==="cancelled"&&!confirm("Annuler cette commande et remettre les unités prélevées en stock ?"))return;
    setBusy(true);setError("");
    try{
      const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:o.id,previous:o.state,state})});
      if(!res.ok)throw Error((await res.json()).error);
      await load(offset);
    }catch(e){setError(e instanceof Error?e.message:"Actualisez la page.")}
    finally{setBusy(false)}
  }
  if(denied)return null;
  return <section className="space-y-3 bg-surface rounded-xl p-4">
    <div className="flex justify-between gap-3"><h2 className="font-bold">Commandes boutique</h2>
      <button className="text-accent" disabled={busy} onClick={()=>load(0)}>Actualiser</button></div>
    {error&&<p role="alert">{error}</p>}
    {busy?<p>Chargement…</p>:!rows.length&&!error&&<p>Aucune commande sur cette page.</p>}
    {rows.map(o=><details key={o.id} className="border-t border-border py-3 break-words">
      <summary className="cursor-pointer"><strong>{o.buyer}</strong> · {new Date(o.created_at).toLocaleString("fr-CA")} · <span className="text-accent">{states[o.state]}</span></summary>
      <div className="space-y-3 mt-3">
        <p className="text-sm">Référence {o.ref}</p>
        <a className="underline" href={"mailto:"+encodeURIComponent(o.email).replace("%40","@")}>{o.email}</a>
        <p>{o.destination} · {o.shipping===null?"Frais à confirmer":money(o.shipping)}</p>
        {o.lines.map((l,i)=><div key={i} className="bg-bg rounded-lg p-3">
          <strong>{l.qty} × {l.name} · {l.color}</strong> · {money(l.qty*l.cents)}
          {o.state!=="cancelled"&&<p>{l.taken} du stock · {l.qty-l.taken} à fabriquer</p>}
        </div>)}
        <p>{o.shipping===null?"Sous-total des articles":"Total avant taxes"} · {money(o.subtotal+(o.shipping??0))}</p>
        <div className="flex gap-4 flex-wrap">{next[o.state].map(s=><button key={s} disabled={busy}
          className="px-3 py-2 border rounded-lg" onClick={()=>change(o,s)}>{s==="cancelled"?"Annuler et remettre en stock":"Marquer comme "+states[s].toLowerCase()}</button>)}</div>
      </div>
    </details>)}
    {offset>0&&<button disabled={busy} onClick={()=>load(offset-50)}>← Précédentes　</button>}
    {rows.length===50&&<button disabled={busy} onClick={()=>load(offset+50)}>Suivantes →</button>}
  </section>
}
