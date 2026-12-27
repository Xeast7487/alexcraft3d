import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

const cookie = "ac3d_catalog";
const ttl = 8 * 60 * 60;
const settings = { httpOnly: true, secure: process.env.NODE_ENV === "production",
  path: "/api/boutique", sameSite: "strict" as const };

function signature(secret: string, user: string, expiration: number) {
  return createHmac("sha256", secret).update(JSON.stringify(["catalog-v1",user,expiration])).digest("hex");
}

function allowed(user: string) {
  return (process.env.SHOP_EDITORS || "alex").split(",").map(s=>s.trim()).includes(user);
}

// Called only after the existing password check. Old login sessions cannot edit the shop.
export function issueShopSession(response: NextResponse, user?: string) {
  const secret = process.env.SHOP_WRITE_SECRET;
  if (!user || !allowed(user) || !secret || secret.length < 32) {
    response.cookies.set(cookie, "", {...settings,maxAge:0});
    return;
  }
  const expiration = Date.now() + ttl*1000;
  response.cookies.set(cookie, expiration+"."+signature(secret,user,expiration), {...settings,maxAge:ttl});
}

export function shopCredential(req: NextRequest) {
  const user = req.cookies.get("ac3d_auth")?.value;
  const ticket = req.cookies.get(cookie)?.value;
  const secret = process.env.SHOP_WRITE_SECRET;
  if (!secret || secret.length<32 || !user || !allowed(user) || !ticket || !/^\d{13}\.[a-f0-9]{64}$/.test(ticket)) return null;
  const [exp,sig] = ticket.split(".");
  if (+exp <= Date.now()) return null;
  return timingSafeEqual(Buffer.from(sig),Buffer.from(signature(secret,user,+exp))) ? secret : null;
}
