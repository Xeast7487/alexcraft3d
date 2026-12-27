import "server-only";
import {createClient} from "@supabase/supabase-js";
import {getCurrentUser} from "./auth";
function db(requireSession:boolean){
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{
    auth:{persistSession:false,autoRefreshToken:false},
    global:{fetch:async(input,init)=>{
      if(requireSession)await getCurrentUser();
      const key=process.env.SHOP_WRITE_SECRET;
      if(!key||key.length<32)throw Error("Configuration manquante.");
      const headers=new Headers(init?.headers);
      headers.set("x-shop-key",key);
      return fetch(input,{...init,headers,cache:"no-store",redirect:"error"});
    }}
  });
}
export const supabase=db(true);
// Only for fixed queries behind token checks, public quote intake and keyed APIs.
export const integration=db(false);
