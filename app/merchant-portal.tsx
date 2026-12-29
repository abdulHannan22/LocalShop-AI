"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { LocalShopWorkspace } from "./localshop-workspace";

type Mode = "checking" | "merchant-login" | "merchant-signup" | "merchant-reset-request" | "merchant-reset-confirm" | "workspace";

export function MerchantPortal() {
  const [mode, setMode] = useState<Mode>("checking");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [signupStoreName, setSignupStoreName] = useState("");
  const [signupSlug, setSignupSlug] = useState("");
  const [signupOwnerName, setSignupOwnerName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");

  useEffect(() => {
    fetch("/api/me")
      .then((response) => (response.ok ? "workspace" : "merchant-login"))
      .then((next) => setMode(next as Mode))
      .catch(() => setMode("merchant-login"));
  }, []);

  async function submitLogin(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: loginEmail, password: loginPassword }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not sign in");
      setMode("workspace");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in");
    } finally {
      setLoading(false);
    }
  }

  async function submitSignup(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: signupStoreName,
          slug: signupSlug,
          ownerName: signupOwnerName,
          email: signupEmail,
          password: signupPassword,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not create your store");
      setMode("workspace");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create your store");
    } finally {
      setLoading(false);
    }
  }

  async function submitResetRequest(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResetMessage("");
    try {
      const response = await fetch("/api/auth/reset/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: resetEmail }) });
      const data = (await response.json()) as { message?: string; devCode?: string | null; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not send reset code");
      setResetMessage(data.devCode ? `${data.message} Demo code: ${data.devCode}` : data.message ?? "Check your email for a code.");
      setMode("merchant-reset-confirm");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send reset code");
    } finally {
      setLoading(false);
    }
  }

  async function submitResetConfirm(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/reset/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail, code: resetCode, newPassword: resetNewPassword }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not reset your password");
      setLoginEmail(resetEmail);
      setLoginPassword("");
      setResetCode("");
      setResetNewPassword("");
      setResetMessage("");
      setError("");
      setMode("merchant-login");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reset your password");
    } finally {
      setLoading(false);
    }
  }

  if (mode === "checking") {
    return <main className="landing-shell"><p className="landing-loading">Loading…</p></main>;
  }

  if (mode === "workspace") {
    return <LocalShopWorkspace />;
  }

  if (mode === "merchant-login") {
    return (
      <main className="landing-shell merchant-auth-shell">
        <aside className="merchant-auth-intro"><Link href="/" className="modern-brand"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link><p className="modern-kicker"><span className="kicker-line" /> Your business, elevated</p><h1>Make your<br /><em>local mark.</em></h1><p>Bring your store online, meet the right customers, and let your products speak for themselves.</p><div className="merchant-proof"><span>✦</span> Built for independent businesses</div></aside>
        <div className="landing-card merchant-auth-card">
          <button type="button" className="landing-back" onClick={() => window.location.assign("/")}>← Back to home</button>
          <h1>Merchant sign in</h1>
          <form onSubmit={submitLogin}>
            <label>Email<input required type="email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} /></label>
            <label>Password<input required type="password" value={loginPassword} onChange={(event) => setLoginPassword(event.target.value)} /></label>
            {error && <div className="landing-error">{error}</div>}
            <button disabled={loading} type="submit">{loading ? "Signing in…" : "Sign in"}</button>
          </form>
          <p className="landing-switch">New store? <button type="button" onClick={() => { setError(""); setMode("merchant-signup"); }}>Create one</button></p>
          <p className="landing-switch">Forgot your password? <button type="button" onClick={() => { setError(""); setResetEmail(loginEmail); setMode("merchant-reset-request"); }}>Reset it</button></p>
        </div>
      </main>
    );
  }

  if (mode === "merchant-reset-request") {
    return (
      <main className="landing-shell merchant-auth-shell">
        <aside className="merchant-auth-intro"><Link href="/" className="modern-brand"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link><p className="modern-kicker"><span className="kicker-line" /> Your business, elevated</p><h1>Back to<br /><em>business.</em></h1><p>Secure access to the tools that help your local store grow with confidence.</p></aside>
        <div className="landing-card merchant-auth-card">
          <button type="button" className="landing-back" onClick={() => setMode("merchant-login")}>← Back to sign in</button>
          <h1>Reset your password</h1>
          <p>We&apos;ll send a 6-digit code to your email.</p>
          <form onSubmit={submitResetRequest}>
            <label>Email<input required type="email" value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} /></label>
            {error && <div className="landing-error">{error}</div>}
            <button disabled={loading} type="submit">{loading ? "Sending…" : "Send reset code"}</button>
          </form>
        </div>
      </main>
    );
  }

  if (mode === "merchant-reset-confirm") {
    return (
      <main className="landing-shell merchant-auth-shell">
        <aside className="merchant-auth-intro"><Link href="/" className="modern-brand"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link><p className="modern-kicker"><span className="kicker-line" /> Almost there</p><h1>Keep your<br /><em>shop moving.</em></h1><p>One small step and you&apos;ll be back to managing your local business.</p></aside>
        <div className="landing-card merchant-auth-card">
          <button type="button" className="landing-back" onClick={() => setMode("merchant-reset-request")}>← Back</button>
          <h1>Enter your code</h1>
          {resetMessage && <p className="landing-reset-message">{resetMessage}</p>}
          <form onSubmit={submitResetConfirm}>
            <label>6-digit code<input required pattern="\d{6}" maxLength={6} value={resetCode} onChange={(event) => setResetCode(event.target.value)} /></label>
            <label>New password<input required type="password" minLength={8} value={resetNewPassword} onChange={(event) => setResetNewPassword(event.target.value)} /></label>
            {error && <div className="landing-error">{error}</div>}
            <button disabled={loading} type="submit">{loading ? "Resetting…" : "Reset password"}</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="landing-shell merchant-auth-shell">
      <aside className="merchant-auth-intro merchant-signup-intro"><Link href="/" className="modern-brand"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link><p className="modern-kicker"><span className="kicker-line" /> Your next chapter</p><h1>Put your<br /><em>store on the map.</em></h1><p>Join a growing community of independent businesses making local shopping more thoughtful.</p><div className="merchant-benefits"><span>01</span> Your own beautiful storefront<br /><span>02</span> AI-powered product discovery<br /><span>03</span> Orders, stock, and insights in one place</div></aside>
      <div className="landing-card merchant-auth-card">
        <button type="button" className="landing-back" onClick={() => setMode("merchant-login")}>← Back</button>
        <h1>Open your store</h1>
        <form onSubmit={submitSignup}>
          <label>Store name<input required value={signupStoreName} onChange={(event) => setSignupStoreName(event.target.value)} /></label>
          <label>Store URL<div className="landing-slug"><span>/store/</span><input required pattern="[a-z0-9-]+" placeholder="my-store" value={signupSlug} onChange={(event) => setSignupSlug(event.target.value)} /></div></label>
          <label>Your name<input required value={signupOwnerName} onChange={(event) => setSignupOwnerName(event.target.value)} /></label>
          <label>Email<input required type="email" value={signupEmail} onChange={(event) => setSignupEmail(event.target.value)} /></label>
          <label>Password<input required type="password" minLength={8} value={signupPassword} onChange={(event) => setSignupPassword(event.target.value)} /></label>
          {error && <div className="landing-error">{error}</div>}
          <button disabled={loading} type="submit">{loading ? "Creating…" : "Create store"}</button>
        </form>
        <p className="landing-switch">Already have a store? <button type="button" onClick={() => { setError(""); setMode("merchant-login"); }}>Sign in</button></p>
      </div>
    </main>
  );
}
