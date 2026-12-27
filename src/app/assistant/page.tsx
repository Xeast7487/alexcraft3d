"use client";
import {useEffect,useState,FormEvent} from "react";
const url="/api/boutique/assistant";
type Status={configured:boolean;enabled:boolean;limit:number;used:number};
export default function Assistant(){
 const [state,setState]=useState<Status|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function load(payload?:object){
   setBusy(true);setMessage("");
   try{
     const r=await fetch(url,{cache:"no-store",...(payload?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}:{})});
     const data=await r.json();
     if(!r.ok){setMessage(data.error);return}
     setState(data);if(payload)setMessage("Réglages enregistrés.");
   }catch{setMessage("Connexion impossible. Reconnectez-vous au panneau.")}
   finally{setBusy(false)}
 }
 useEffect(()=>{void load()},[]);
 function save(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   const f=new FormData(e.currentTarget);
   e.currentTarget.querySelector('input')!.value="";
   void load({key:String(f.get("key")).trim(),limit:Number(f.get("limit")),enabled:f.has("enabled"),remove:false});
 }
 return <section className="max-w-2xl space-y-5">
  <h1 className="text-3xl font-bold">Assistant 3D</h1>
  <p>Le chat répond aux questions sur l’impression 3D. Il n’a accès ni aux commandes ni aux dossiers clients.</p>
  {state&&<form key={JSON.stringify(state)} onSubmit={save}>
   <fieldset disabled={busy} className="rounded-xl bg-surface p-5 space-y-5 min-w-0">
    <p className="text-accent">{state.enabled?"Actif":"Désactivé"} · {state.configured?"Clé enregistrée":"Aucune clé"} · {state.used} / {state.limit} aujourd’hui</p>
    <label className="block">Clé API Anthropic
     <input className="block w-full mt-2 p-3 rounded-lg bg-bg" name="key" type="password" autoComplete="off" maxLength={250} placeholder={state.configured?"Laisser vide pour garder la clé":"sk-ant-…"}/>
    </label>
    <p className="text-sm">Claude Haiku 4.5 · Anthropic facture les appels sur ton compte. Les messages envoyés sont transmis à Anthropic. Le site ne conserve pas de transcription.</p>
    <label className="block">Maximum par jour pour tout le site
      <input className="block p-3 rounded-lg bg-bg mt-2" type="number" name="limit" defaultValue={state.limit} min={1} max={500} required/>
    </label>
    <p>Maximum de 10 demandes par adresse IP par jour. Le compteur repart à minuit, heure du Québec.</p>
    <label className="block"><input type="checkbox" name="enabled" defaultChecked={state.enabled}/> Activer le chat IA</label>
    <button className="bg-accent text-black font-bold py-3 px-5 rounded-lg">Enregistrer</button>
    {state.configured&&<button className="ml-4 py-3" type="button" onClick={()=>{if(confirm("Désactiver le chat et effacer la clé enregistrée ?"))void load({key:"",limit:state.limit,remove:true,enabled:false})}}>Effacer la clé</button>}
   </fieldset>
  </form>}
  <p role="status">{busy?"Vérification…":message}</p>
 </section>
}
