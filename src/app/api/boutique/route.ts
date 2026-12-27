import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { shopCredential } from "@/lib/shop-session";

export const dynamic = "force-dynamic";
const fields = "id,name,description,category,fulfilment,stock,cents,colors,position,published,revision";
const reply = (data: unknown,status=200) => NextResponse.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const fail = (error:string,status:number) => reply({error},status);
function catalog(key:string,table="ac3d_catalogue"){
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
    global:{headers:{"x-shop-key":key},fetch:(input,opts)=>fetch(input,{...opts,cache:"no-store"})},
    auth:{persistSession:false,autoRefreshToken:false}
  }).from(table);
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(req:NextRequest){
  const key=shopCredential(req);
  if(!key) return fail("Reconnectez-vous avec un compte autorisé à gérer la boutique.",403);
  if(req.nextUrl.searchParams.has("livraison")){
    const result=await catalog(key,"ac3d_livraison").select("city,rates,revision").single();
    return result.error?fail("Livraison indisponible.",503):reply(result.data);
  }
  const id=req.nextUrl.searchParams.get("id");
  if(id && !uuid.test(id))return fail("Identifiant invalide.",400);
  const result=id?await catalog(key).select(fields+",photo").eq("id",id).single()
    :await catalog(key).select(fields).order("position").order("name");
  return result.error?fail("Catalogue indisponible.",503):reply(result.data);
}

const label=(x:unknown,n:number)=>typeof x==="string" && x.trim().length>0 && x.length<=n;
function validPhoto(photo:unknown){
  if(typeof photo!=="string" || photo.length>750000 || !/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(photo))return false;
  const buf=Buffer.from(photo.split(",")[1],"base64");
  return buf.length>20 && buf.toString("ascii",0,4)==="RIFF" && buf.toString("ascii",8,12)==="WEBP" && buf.readUInt32LE(4)+8===buf.length;
}
export async function POST(req:NextRequest){
  const key=shopCredential(req);
  if(!key || req.headers.get("origin")!==req.nextUrl.origin || !req.headers.get("content-type")?.startsWith("application/json"))
    return fail("Connexion ou origine invalide. Reconnectez-vous.",403);
  if(Number(req.headers.get("content-length"))>800000)return fail("Photo trop volumineuse.",413);
  const p=await req.json().catch(()=>null);
  if(req.nextUrl.searchParams.has("livraison")){
    if(typeof p?.city!=="string"||p.city.length>80||/[<>\x00-\x1f]/.test(p.city)||
       !Number.isSafeInteger(p.revision)||!Array.isArray(p.rates)||p.rates.length>500)
      return fail("Vérifiez la ville et les zones.",422);
    const zones=new Set<string>();
    const rates=[];
    for(const row of p.rates){
      const prefix=typeof row?.prefix==="string"?row.prefix.toUpperCase().replace(/\s/g,""):"";
      if(!/^(?:[*]|[ABCEGHJKLMNPRSTVXY](?:[0-9][ABCEGHJKLMNPRSTVWXYZ](?:[0-9][ABCEGHJKLMNPRSTVWXYZ][0-9])?)?)$/.test(prefix)
         ||zones.has(prefix)||!Number.isInteger(row.cents)||row.cents<0||row.cents>10000000)
        return fail("Vérifiez chaque code postal et tarif. Chaque zone doit être unique.",422);
      zones.add(prefix);
      rates.push({prefix,cents:row.cents});
    }
    const result=await catalog(key,"ac3d_livraison").update({city:p.city.trim(),rates,revision:p.revision+1})
      .eq("singleton",true).eq("revision",p.revision).select("revision").maybeSingle();
    if(result.error)return fail("Échec de la sauvegarde.",503);
    return result.data?reply(result.data):fail("Réglages modifiés ailleurs. Rechargez la page.",409);
  }
  if(!p || !["stock","demand","hybrid"].includes(p.fulfilment)||(p.fulfilment==="demand"&&p.stock!==0)|| !label(p.name,80)||!label(p.category,50)||!label(p.description,1200)||
    !Number.isInteger(p.cents)||p.cents<1||p.cents>10000000||
    !Array.isArray(p.colors)||!p.colors.length||p.colors.length>16||!p.colors.every((x:unknown)=>label(x,40))||
    !(p.stock===null||Number.isInteger(p.stock)&&p.stock>=0&&p.stock<=99999)||
    typeof p.published!=="boolean" || (p.photo!==null&&!validPhoto(p.photo)) ||
    (p.published&&(!p.photo||p.stock===null))||
    (p.id!==undefined&&(!uuid.test(p.id)||!Number.isSafeInteger(p.revision))))
    return fail("Vérifiez les champs. Une photo et un stock sont requis pour publier.",422);
  const changes={fulfilment:p.fulfilment,name:p.name.trim(),description:p.description.trim(),category:p.category.trim(),colors:Array.from(new Set(p.colors.map((v:string)=>v.trim()))),
    cents:p.cents,photo:p.photo,stock:p.stock,published:p.published};
  const result=await (p.id ? catalog(key).update({...changes,revision:p.revision+1}).eq("id",p.id).eq("revision",p.revision)
    :catalog(key).insert(changes)).select("id").maybeSingle();
  if(result.error)return fail("Enregistrement impossible. Réessayez.",503);
  if(!result.data)return fail("Fiche modifiée ailleurs. Rechargez-la avant de réessayer.",409);
  return reply(result.data);
}
