import "server-only";
import {createCipheriv,createDecipheriv,hkdfSync,randomBytes} from "node:crypto";
import {integration} from "./admin-db";

export const model="claude-haiku-4-5-20251001";
export const providerHeaders=(key:string)=>({"x-api-key":key,"anthropic-version":"2023-06-01","content-type":"application/json"});
function key(){
  return Buffer.from(hkdfSync("sha256",process.env.SHOP_WRITE_SECRET!,"2f3d","assistant-v1",32));
}
export function seal(secret:string){
  const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key(),iv);
  const encrypted=Buffer.concat([cipher.update(secret,"utf8"),cipher.final()]);
  return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString("base64");
}
export function unseal(cipher:string){
  const b=Buffer.from(cipher,"base64"),dec=createDecipheriv("aes-256-gcm",key(),b.subarray(0,12));
  dec.setAuthTag(b.subarray(12,28));
  return Buffer.concat([dec.update(b.subarray(28)),dec.final()]).toString("utf8");
}
export async function assistant(op:"status"|"save"|"reserve",payload:object={}){
  const {data,error}=await integration.rpc("ac3d_assistant",{op,payload});
  if(error||!data)throw Error("Assistant indisponible");
  return data;
}
