import {NextRequest} from "next/server";
import {shopCredential} from "@/lib/shop-session";
import {assistant,model,providerHeaders,seal} from "@/lib/assistant";
import {readBody,reply} from "@/lib/shop-orders";
export const dynamic="force-dynamic";
const owner=(req:NextRequest)=>req.cookies.get("ac3d_auth")?.value==="alex"&&shopCredential(req);
const unavailable=()=>reply({error:"Service indisponible. Aucun secret affiché."},503);
export async function GET(req:NextRequest){
  if(!owner(req))return reply({error:"Accès propriétaire requis."},403);
  try{return reply(await assistant("status"))}catch{return unavailable()}
}
export async function POST(req:NextRequest){
  if(!owner(req)||req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Accès refusé."},403);
  const p=await readBody(req);
  if(typeof p?.enabled!=="boolean"||typeof p.remove!=="boolean"||!Number.isInteger(p.limit)||p.limit<1||p.limit>500||
    typeof p.key!=="string"||(p.remove&&(p.enabled||p.key)))return reply({error:"Réglages invalides."},400);
  try{
    let cipher;
    if(p.key){
      if(!/^sk-ant-[\w-]{20,240}$/.test(p.key))return reply({error:"Format de clé invalide."},422);
      const test=await fetch("https://api.anthropic.com/v1/models/"+model,{headers:providerHeaders(p.key),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});
      if(!test.ok)return reply({error:"Anthropic n’a pas confirmé l’accès à Claude Haiku. Vérifiez la clé et les permissions."},422);
      cipher=seal(p.key);
    }else if(p.enabled&&!(await assistant("status")).configured)return reply({error:"Ajoutez une clé pour activer le chat."},422);
    return reply(await assistant("save",{enabled:p.enabled,remove:p.remove,limit:p.limit,cipher}));
  }catch{return unavailable()}
}
