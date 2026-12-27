import {NextResponse,NextRequest} from "next/server";
import {verified} from "./lib/session";
export async function middleware(req:NextRequest){
  const p=req.nextUrl.pathname;
  if(["/","/login","/api/login","/api/logout","/api/devis","/api/checkout","/api/chat","/api/readiness","/manifest.webmanifest","/icon.jpg"].includes(p)||
    p.startsWith("/suivi/")||p.startsWith("/api/v1/"))return NextResponse.next();
  if(!await verified(req.cookies)){
    if(p.startsWith("/api/"))return NextResponse.json({error:"Reconnectez-vous."},{status:403});
    return NextResponse.redirect(new URL("/login",req.url));
  }
  return NextResponse.next();
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico).*)"]};
