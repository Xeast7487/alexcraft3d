"use client";
import { useEffect, useState, FormEvent } from "react";

type Product = { id?:string; name:string; category:string; description:string; cents:number; stock:number|null;
  colors:string[]; published:boolean; photo:string|null; revision?:number };
const blank:Product={name:"",category:"",description:"",cents:0,stock:null,colors:[],published:false,photo:null};
const money=new Intl.NumberFormat("fr-CA",{style:"currency",currency:"CAD"});
const field="mt-1 block w-full rounded-lg p-3 bg-bg border border-zinc-700 text-white";
const action="rounded-lg bg-accent text-black font-bold px-4 py-3 disabled:opacity-50";
async function request(url="",init?:RequestInit){
  const res=await fetch("/api/boutique"+url,{cache:"no-store",...init});
  if(res.redirected)throw Error("Session terminée. Reconnectez-vous.");
  const body=await res.json();
  if(!res.ok)throw Error(body.error||"Erreur de chargement.");
  return body;
}
async function compress(file:File){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12000000)
    throw Error("Choisissez un fichier JPEG, PNG ou WebP de 12 Mo maximum.");
  const bitmap=await createImageBitmap(file);
  try {
    const canvas=document.createElement("canvas");
    const scale=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.9,.8,.65]){
      const image=canvas.toDataURL("image/webp",quality);
      if(image.startsWith("data:image/webp;")&&image.length<750000)return image;
    }
    throw Error("Réduisez la taille de la photo.");
  } finally {bitmap.close()}
}
export default function Boutique(){
  const [items,setItems]=useState<Product[]>([]);
  const [editing,setEditing]=useState<Product|null>(null);
  const [busy,setBusy]=useState(true);
  const [message,setMessage]=useState("");
  const [ready,setReady]=useState(false);
  const [search,setSearch]=useState("");
  async function run(fn:()=>Promise<void>){
    setBusy(true);setMessage("");
    try{await fn()}catch(err){setMessage(err instanceof Error?err.message:"Réessayez.")}
    finally{setBusy(false)}
  }
  async function load(){setItems(await request());setReady(true)}
  useEffect(()=>{void run(load)},[]);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    void run(async()=>{
      const payload={...editing,name:form.get("name"),category:form.get("category"),description:form.get("description"),
        colors:String(form.get("colors")).split(",").map(c=>c.trim()).filter(Boolean),
        cents:Math.round(Number(form.get("price"))*100),stock:form.get("stock")===""?null:Number(form.get("stock")),
        published:form.has("published")};
      await request("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      setEditing(null);setReady(false);await load();setMessage(payload.published?"Produit publié.":"Brouillon enregistré.");
    });
  }
  const filtered=items.filter(p=>(p.category+" "+p.name).toLowerCase().includes(search.toLowerCase()));
  return <section className="max-w-5xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-bold">{editing?editing.id?"Modifier le produit":"Nouveau produit":"Boutique"}</h1>
      {editing?<button disabled={busy} onClick={()=>{setEditing(null);setMessage("")}}>Annuler</button>:
        <button className={action} disabled={!ready||busy} onClick={()=>{setEditing(blank);setMessage("")}}>+ Ajouter un produit</button>}
    </div>
    {message&&<p role="status" className="text-orange-300">{message}</p>}
    {busy&&<p>Chargement…</p>}
    {!editing&&!ready&&!busy&&<button className="underline" onClick={()=>run(load)}>Réessayer</button>}
    {editing?<form onSubmit={submit}>
      <fieldset disabled={busy} className="grid md:grid-cols-2 gap-6 min-w-0">
        <div className="space-y-4">
          <label className="block">Nom<input name="name" className={field} defaultValue={editing.name} maxLength={80} required /></label>
          <label className="block">Catégorie<input name="category" className={field} defaultValue={editing.category} maxLength={50} required /></label>
          <div className="grid grid-cols-2 gap-3">
            <label>Prix ($ CA)<input name="price" className={field} type="number" min=".01" max="100000" step=".01" required defaultValue={editing.cents/100} /></label>
            <label>Stock total<input name="stock" className={field} type="number" placeholder="À confirmer" min="0" max="99999" defaultValue={editing.stock??""} /></label>
          </div>
          <label className="block">Couleurs séparées par des virgules<input name="colors" className={field} defaultValue={editing.colors.join(", ")} required /></label>
          <label className="block">Description<textarea name="description" rows={4} className={field} defaultValue={editing.description} maxLength={1200} required /></label>
        </div>
        <div className="space-y-4">
          {editing.photo&&<img src={editing.photo} alt="Aperçu du produit" className="max-h-80 object-contain rounded-xl bg-surface w-full"/>}
          <label className="block">Photo<input className={field} type="file" accept="image/webp,image/png,image/jpeg" onChange={e=>{
            const file=e.target.files?.[0];if(file)void run(async()=>setEditing({...editing,photo:await compress(file)}));
          }}/></label>
          <label className="block"><input name="published" type="checkbox" defaultChecked={editing.published}/> Afficher dans la boutique</label>
          <p className="text-sm text-zinc-400">Vérifiez la photo, les droits de vente, les couleurs et la quantité avant publication. Un stock à zéro indique un produit épuisé.</p>
          <button className={action}>Enregistrer</button>
        </div>
      </fieldset>
    </form>:ready&&<>
      <p>{items.filter(p=>p.published).length} en boutique · {items.filter(p=>!p.published).length} en brouillon</p>
      <input aria-label="Rechercher" placeholder="Rechercher un produit ou une catégorie" className={field} value={search} onChange={e=>setSearch(e.target.value)}/>
      <div className="divide-y divide-border bg-surface rounded-xl">
        {filtered.map(p=><button disabled={busy} key={p.id} className="grid w-full text-left items-center p-4 gap-3 grid-cols-2 md:grid-cols-4 hover:bg-white/5" onClick={()=>run(async()=>setEditing(await request("?id="+p.id)))}>
          <div><strong>{p.name}</strong><p className="text-sm text-zinc-400">{p.category}</p></div>
          <span>{money.format(p.cents/100)}</span><span>Stock · {p.stock??"à confirmer"}</span>
          <span className="text-orange-300">{p.published?"En boutique":"Brouillon"}　↗</span>
        </button>)}
      </div>
      {!filtered.length&&<p>Aucun produit.</p>}
    </>}
  </section>;
}
