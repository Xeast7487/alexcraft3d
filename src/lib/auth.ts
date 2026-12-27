import { cookies } from "next/headers";
import { verified } from "./session";
export async function getCurrentUser():Promise<string>{
  const user=await verified(cookies());
  if(!user)throw Error("Veuillez vous reconnecter.");
  return user;
}
