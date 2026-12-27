import type { NextResponse } from "next/server";
type Store={get:(name:string)=>{value:string}|undefined};
const duration=8*60*60;
async function sign(user:string,exp:string){
  const secret=process.env.SHOP_WRITE_SECRET;
  if(!secret||secret.length<32)throw Error("Session indisponible");
  const bytes=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",bytes.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,bytes.encode(JSON.stringify(["admin-v1",user,exp])))),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function issueSession(res:NextResponse,user:string){
  const exp=String(Date.now()+duration*1000);
  res.cookies.set("ac3d_session",exp+"."+await sign(user,exp),{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",maxAge:duration,path:"/"});
}
export async function verified(store:Store){
  const user=store.get("ac3d_auth")?.value,ticket=store.get("ac3d_session")?.value;
  if(!user||!ticket||!/^\d{13}\.[0-9a-f]{64}$/.test(ticket))return null;
  const [exp,sig]=ticket.split(".");
  if(+exp<=Date.now())return null;
  const expected=await sign(user,exp);
  let difference=0;
  for(let i=0;i<64;i++)difference|=expected.charCodeAt(i)^sig.charCodeAt(i);
  return difference?null:user;
}
