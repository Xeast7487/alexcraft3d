import { NextRequest } from "next/server";
import {shopCredential} from "@/lib/shop-session";
import {orders,readBody,reply,uuid} from "@/lib/shop-orders";

export const dynamic="force-dynamic";
export async function GET(req:NextRequest){
  const key=shopCredential(req);
  if(!key)return reply({error:"Accès boutique réservé."},403);
  const offset=Number(req.nextUrl.searchParams.get("offset"));
  if(!Number.isSafeInteger(offset)||offset<0)return reply({error:"Page invalide."},400);
  return orders(key,"list",{offset});
}
export async function POST(req:NextRequest){
  const key=shopCredential(req);
  if(!key||req.headers.get("origin")!==req.nextUrl.origin)return reply({error:"Accès refusé."},403);
  const p=await readBody(req);
  if(!uuid.test(p?.id)||typeof p.previous!=="string"||typeof p.state!=="string")return reply({error:"Statut invalide."},400);
  return orders(key,"change",{id:p.id,state:p.state,previous:p.previous});
}
