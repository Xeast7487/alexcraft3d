import {integration} from "@/lib/admin-db";
export const dynamic="force-dynamic";
export async function GET(){
  const {data,error}=await integration.rpc("ac3d_shop_orders",{op:"list",payload:{offset:2147483647}});
  const ok=!error&&Array.isArray(data)&&!data.length;
  return new Response(null,{status:ok?204:503,headers:{"Cache-Control":"no-store"}});
}
