import { NextResponse, connection, type NextRequest } from "next/server";
import { getDb } from "@/lib/db";
import { startSession } from "@/lib/auth";
import { AuthError } from "@/lib/auth-core";
import { exchangeCodeForUserInfo, findOrCreateSsoUser, getAppBaseUrl, verifyOAuthState } from "@/lib/oauth";

export async function GET(req: NextRequest) {
  await connection();
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state") || "";
  const errorParam = req.nextUrl.searchParams.get("error");

  if (errorParam || !code || !state) {
    return NextResponse.redirect(new URL("/login?oauth=error", getAppBaseUrl()));
  }

  const verifiedState = verifyOAuthState(state);
  if (!verifiedState) {
    return NextResponse.redirect(new URL("/login?oauth=invalid_state", getAppBaseUrl()));
  }

  const profile = await exchangeCodeForUserInfo(code);
  if (!profile) {
    return NextResponse.redirect(new URL("/login?oauth=failed", getAppBaseUrl()));
  }

  let userId: number;
  try {
    userId = await findOrCreateSsoUser(await getDb(), profile);
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.redirect(new URL("/login?oauth=domain", getAppBaseUrl()));
    throw e;
  }
  await startSession(userId);
  return NextResponse.redirect(new URL(verifiedState.returnTo, getAppBaseUrl()));
}