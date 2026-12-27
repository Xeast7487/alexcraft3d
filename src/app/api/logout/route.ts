import { issueShopSession } from "@/lib/shop-session";
import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set("ac3d_auth", "", { maxAge: 0, path: "/" });
  response.cookies.set("ac3d_session","",{maxAge:0,path:"/"});
  issueShopSession(response);
  return response;
}
