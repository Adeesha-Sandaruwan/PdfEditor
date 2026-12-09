"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, Mail, X } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";

type Props = { client: SupabaseClient; onClose: () => void; onDone: () => void };

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.44a5.5 5.5 0 0 1-2.32 3.5v2.92h3.76c2.2-2.03 3.48-5.02 3.48-8.66Z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.93l-3.76-2.92c-1.08.72-2.45 1.15-4.18 1.15-3.21 0-5.93-2.17-6.9-5.09H1.21v3.01A12 12 0 0 0 12 24Z"/>
    <path fill="#FBBC05" d="M5.1 14.21a7.2 7.2 0 0 1 0-4.42V6.78H1.21a12 12 0 0 0 0 10.44l3.89-3.01Z"/>
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.23 2.69 1.21 6.78L5.1 9.79c.97-2.92 3.69-5.04 6.9-5.04Z"/>
  </svg>;
}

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
    if (authError) {
      setError(authError.message.toLowerCase().includes("unsupported provider")
        ? "Google sign-in is not enabled yet. In Supabase, open Authentication → Providers → Google, add your Google OAuth Client ID and Secret, and enable the provider."
        : authError.message);
      setBusy(false);
    }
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
      {mode !== "reset" && <><div className="collab-divider"><span>or</span></div><button type="button" className="collab-secondary collab-google-button" disabled={busy} onClick={() => void googleSignIn()}><GoogleMark/> Continue with Google</button></>}
      <footer className="collab-auth-foot">
        {mode === "signin" ? <><button onClick={() => setMode("signup")}>Create account</button><button onClick={() => setMode("reset")}>Forgot password?</button></> : <button onClick={() => setMode("signin")}><ArrowLeft size={14}/> Back to sign in</button>}
      </footer>
      <p className="collab-small-print">Your local PDFs stay on this device until you choose Save to cloud. Email and Google sign-in are handled by Supabase Auth.</p>
    </section>
  </div>;
}
