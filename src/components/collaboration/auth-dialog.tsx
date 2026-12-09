"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, Mail, X } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Props = { client: SupabaseClient; onClose: () => void; onDone: () => void };

export function AuthDialog({ client, onClose, onDone }: Props) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await client.auth.signUp({ email: email.trim(), password });
        if (authError) throw authError;
        if (data.session) onDone();
        else setMessage("Check your inbox to confirm your email, then return here to sign in.");
      } else if (mode === "reset") {
        const { error: authError } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/` });
        if (authError) throw authError;
        setMessage("If this email has an account, a password reset link is on its way.");
      } else {
        const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        onDone();
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Authentication could not be completed."); }
    finally { setBusy(false); }
  }

  async function googleSignIn() {
    setBusy(true); setError("");
    const { error: authError } = await client.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/` } });
    if (authError) { setError(authError.message); setBusy(false); }
  }

  const title = mode === "signup" ? "Create your account" : mode === "reset" ? "Reset your password" : "Sign in to EgoTECH";
  return <div className="collab-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="collab-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <header className="collab-dialog-head"><div><p className="collab-eyebrow">EgoTECH PDF Studio</p><h2 id="auth-title">{title}</h2><p>Use your email account to save and collaborate across devices.</p></div><button className="collab-icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button></header>
      <form className="collab-form" onSubmit={submit}>
        <label>Email address<input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@gmail.com" /></label>
        {mode !== "reset" && <label>Password<input autoComplete={mode === "signup" ? "new-password" : "current-password"} type="password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}
        {error && <p className="collab-error" role="alert">{error}</p>}{message && <p className="collab-success" role="status">{message}</p>}
        <button className="collab-primary" disabled={busy}>{busy ? <LoaderCircle className="animate-spin" size={16}/> : <Mail size={16}/>} {busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in with email"}</button>
      </form>
      {mode !== "reset" && <><div className="collab-divider"><span>or</span></div><button className="collab-secondary" disabled={busy} onClick={() => void googleSignIn()}>Continue with Google</button></>}
      <footer className="collab-auth-foot">
        {mode === "signin" ? <><button onClick={() => setMode("signup")}>Create account</button><button onClick={() => setMode("reset")}>Forgot password?</button></> : <button onClick={() => setMode("signin")}><ArrowLeft size={14}/> Back to sign in</button>}
      </footer>
      <p className="collab-small-print">Your local PDFs stay on this device until you choose Save to cloud. Email and Google sign-in are handled by Supabase Auth.</p>
    </section>
  </div>;
}
