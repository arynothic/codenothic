"use client";

import { SignIn, SignUp, UserButton } from "@clerk/react";
import Link from "next/link";

export function AccountMenu({ handle }: { handle: string }) {
  return <>
    <Link className="account-handle" href={`/users/${handle}`}>@{handle}</Link>
    <UserButton appearance={{ elements: { avatarBox: { height: "32px", width: "32px" } } }} />
  </>;
}

export function AuthForm({ signUp = false, configured }: { signUp?: boolean; configured: boolean }) {
  if (!configured) return <div className="card auth-notice"><h1>{signUp ? "Create an account" : "Sign in"}</h1><p>Authentication is currently unavailable.</p><Link href="/problems">Browse problems</Link></div>;
  return signUp ? <SignUp routing="path" path="/sign-up" /> : <SignIn routing="path" path="/sign-in" />;
}
