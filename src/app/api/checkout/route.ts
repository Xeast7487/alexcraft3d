import {NextRequest,NextResponse} from "next/server";
import {createHmac} from "node:crypto";
import {orders,readBody,reply,uuid} from "@/lib/shop-orders";

const origin="https://2f3d.ca";
function cors(res:NextResponse){
  res.headers.set("Access-Control-Allow-Origin",origin);
  res.headers.set("Access-Control-Allow-Methods","POST, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers","Content-Type");
  return res;
}
export function OPTIONS(){return cors(new NextResponse(null,{status:204}))}
export async function POST(req:NextRequest){
  if(req.headers.get("origin")!==origin)return reply({},403);
  const key=process.env.SHOP_WRITE_SECRET;
  if(!key||key.length<32)return cors(reply({error:"Boutique indisponible."},503));
  const p=await readBody(req);
  const invalid=()=>cors(reply({error:"Vérifiez vos coordonnées et votre panier."},422));
  const text=(v:unknown,max:number)=>typeof v==="string"&&v.length<=max&&!/[<>\x00-\x1f]/.test(v);
  if(!uuid.test(p?.id)||typeof p.id!=="string"||!text(p.buyer,90)||!p.buyer.trim()||
     !text(p.email,254)||!/^\S+@[^@\s]+\.[^@\s]+$/.test(p.email)||p.trap||
     !text(p.city,80)||!text(p.postal,6)||!(p.fee===null||Number.isInteger(p.fee)&&p.fee>=0&&p.fee<=10000000)||
     !Array.isArray(p.lines)||!p.lines.length||p.lines.length>40)return invalid();
  const lines=[];
  for(const l of p.lines){
    if(!uuid.test(l?.id)||typeof l.id!=="string"||!text(l.c,40)||!Number.isInteger(l.qty)||l.qty<1||l.qty>999||
       !Number.isInteger(l.cents)||l.cents<1||l.cents>10000000||!["stock","demand","hybrid"].includes(l.mode))return invalid();
    lines.push({id:l.id,c:l.c,qty:l.qty,cents:l.cents,mode:l.mode});
  }
  const source=createHmac("sha256",key).update("shop-ip:"+ (req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-real-ip")||"unknown")).digest("hex");
  return cors(await orders(key,"place",{id:p.id,buyer:p.buyer.trim(),email:p.email.trim().toLowerCase(),
    city:p.city,postal:p.postal,fee:p.fee,lines,source}));
}
