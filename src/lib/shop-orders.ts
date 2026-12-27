import {createClient} from "@supabase/supabase-js";
import {NextRequest,NextResponse} from "next/server";

export const uuid=/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function readBody(req:NextRequest){
  if(!req.headers.get("content-type")?.startsWith("application/json")||!req.body)return null;
  const reader=req.body.getReader(),decoder=new TextDecoder();
  let size=0,body="";
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>16384){await reader.cancel();return null}
      body+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(body+decoder.decode());
  }catch{return null}
}
export async function orders(key:string,op:"place"|"list"|"change",payload:object){
  const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
    global:{headers:{"x-shop-key":key},fetch:(input,opts)=>fetch(input,{...opts,cache:"no-store"})},
    auth:{persistSession:false,autoRefreshToken:false}
  });
  const {data,error}=await client.rpc("ac3d_shop_orders",{op,payload});
  if(!error)return reply(data);
  switch(error.message){
    case "limited":return reply({error:"Trop de commandes. Réessayez dans 15 minutes."},429);
    case "duplicate":return reply({error:"Cette demande est déjà enregistrée. Vérifiez auprès de 2F3D avant de recommencer."},409);
    case "restore":return reply({error:"Annulation suspendue. Vérifiez le mode de stock et la capacité des produits."},409);
    case "changed":return reply({error:"Les données ont changé. Actualisez la page et vérifiez les quantités et les tarifs."},409);
    default:return reply({error:"Service indisponible. Réessayez avec la même demande."},503);
  }
}
