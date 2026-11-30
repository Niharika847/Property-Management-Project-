"use client";

import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OAuthSection } from "@/components/auth/oauth-section";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const requestedNext = params.get("next") ?? "/dashboard";
  const next =
    requestedNext.startsWith("/") && !requestedNext.startsWith("//") &&
    !requestedNext.includes("\\") && !/[\u0000-\u0020\u007f]/.test(requestedNext)
      ? requestedNext
      : "/dashboard";
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [callbackFailed, setCallbackFailed] = useState(params.get("error") === "auth");

  async function resendConfirmation() {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter your email address first.");
      return;
    }
    setError(null);
    setNotice(null);
    setCallbackFailed(false);
    setResending(true);
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email: cleanEmail,
        options: { emailRedirectTo: `${location.origin}/auth/callback?next=/dashboard` },
      });
      if (error) {
        setError("Could not request a confirmation email. Please try again later.");
      } else {
        setNotice("If confirmation is pending, check your inbox and junk folder for a verification email.");
      }
    } catch {
      setError("Unable to reach the sign-in service. Please try again.");
    } finally {
      setResending(false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setNotice(null);
    setCallbackFailed(false);
    const form = new FormData(e.currentTarget);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: String(form.get("email")).trim().toLowerCase(),
        password: String(form.get("password")),
      });
      if (error) {
        setError(
          error.code === "email_not_confirmed" || error.message.toLowerCase().includes("email not confirmed")
            ? "Confirm your email before signing in. You can request another confirmation email below."
            : error.message === "Invalid login credentials"
            ? "That email and password don't match. Try again or reset your password."
            : error.message
        );
        setLoading(false);
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Unable to reach the sign-in service. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <OAuthSection />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        {(error || callbackFailed) && <p role="alert" className="text-sm text-danger">{error ?? "The sign-in or verification link could not be completed. Try again or request a new link."}</p>}
        {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
        <Button type="submit" loading={loading} disabled={resending} className="w-full">
          Log in
        </Button>
      </form>
      <button type="button" disabled={resending || loading} onClick={resendConfirmation} className="text-sm font-medium text-brand hover:underline disabled:opacity-50">
        {resending ? "Requesting email…" : "Resend confirmation email"}
      </button>
      <div className="flex justify-between text-sm">
        <Link href="/forgot-password" className="text-muted hover:text-ink">
          Forgot password?
        </Link>
        <Link href="/register" className="font-medium text-brand hover:underline">
          Create account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
