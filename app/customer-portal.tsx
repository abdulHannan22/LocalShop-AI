"use client";

import { FormEvent, useEffect, useState } from "react";

type Store = { name: string; slug: string };
type CustomerIdentity = { id: string; email: string; name: string | null };

export function CustomerPortal() {
  const [stores, setStores] = useState<Store[]>([]);
  const [storesLoading, setStoresLoading] = useState(true);
  const [customer, setCustomer] = useState<CustomerIdentity | null>(null);
  const [mode, setMode] = useState<"login" | "register" | "otp">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [otpMessage, setOtpMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/stores")
      .then(async (response) => {
        const data = (await response.json()) as { stores?: Store[] };
        setStores(data.stores ?? []);
      })
      .catch(() => setStores([]))
      .finally(() => setStoresLoading(false));

    fetch("/api/customer/me")
      .then(async (response) => (response.ok ? (await response.json()) as { customer: CustomerIdentity } : null))
      .then((data) => setCustomer(data?.customer ?? null))
      .catch(() => setCustomer(null));
  }, []);

  async function submitAuth(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const url = mode === "register"
        ? "/api/customer/auth/register"
        : mode === "otp"
          ? "/api/customer/auth/verify"
          : "/api/customer/auth/login";
      const body = mode === "register"
        ? { email, password, name }
        : mode === "otp"
          ? { email, code: otp }
          : { email, password };
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { customer?: CustomerIdentity; error?: string };
      if (!response.ok || !data.customer) throw new Error(data.error ?? "Authentication failed");
      setCustomer(data.customer);
      setPassword("");
      setName("");
      setOtp("");
      setOtpMessage("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Authentication failed");
    } finally {
      setLoading(false);
    }

  }

  async function requestOtp() {
    setLoading(true);
    setError("");
    setOtpMessage("");
    try {
      const response = await fetch("/api/customer/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { message?: string; devCode?: string | null; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not send sign-in code");
      setOtpMessage(data.devCode ? `${data.message} Demo code: ${data.devCode}` : data.message ?? "Check your email for a code.");
      setMode("otp");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send sign-in code");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    await fetch("/api/customer/logout", { method: "POST" }).catch(() => null);
    setCustomer(null);
  }

  return (
    <main className="landing-shell">
      <div className="landing-card customer-portal-card">
        <button type="button" className="landing-back" onClick={() => window.location.assign("/")}>← Back to home</button>
        <h1>Customer portal</h1>
        <p>Sign in to track orders, then choose a store to shop with natural language.</p>

        {!customer ? (
          <>
            <div className="landing-paths customer-auth-toggle">
              <button type="button" className={`landing-path ${mode === "login" ? "landing-path-active" : ""}`} onClick={() => { setMode("login"); setError(""); }}>
                <strong>Sign in</strong>
                <span>Use your existing customer account</span>
              </button>
              <button type="button" className={`landing-path ${mode === "register" ? "landing-path-active" : ""}`} onClick={() => { setMode("register"); setError(""); }}>
                <strong>Create account</strong>
                <span>New to LocalShop AI</span>
              </button>
            </div>
            {mode === "otp" ? (
              <form onSubmit={submitAuth}>
                <label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
                <label>6-digit code<input required inputMode="numeric" pattern="\d{6}" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value)} /></label>
                {otpMessage && <p className="landing-reset-message">{otpMessage}</p>}
                {error && <div className="landing-error">{error}</div>}
                <button disabled={loading} type="submit">{loading ? "Verifying…" : "Verify and sign in"}</button>
                <button className="landing-secondary-action" type="button" onClick={() => { setMode("login"); setOtpMessage(""); setError(""); }}>Use password instead</button>
              </form>
            ) : (
            <form onSubmit={submitAuth}>
              {mode === "register" && (
                <label>Name (optional)<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></label>
              )}
              <label>Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
              <label>Password<input required type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              {error && <div className="landing-error">{error}</div>}
              <button disabled={loading} type="submit">{loading ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
              {mode === "login" && <button className="landing-secondary-action" type="button" onClick={requestOtp}>Email me a one-time code</button>}
            </form>
            )}
          </>
        ) : (
          <div className="customer-auth-success">
            <p className="landing-reset-message">Signed in as {customer.email}</p>
            <button type="button" className="site-secondary-cta" onClick={signOut}>Sign out</button>
          </div>
        )}

        <div className="landing-store-panel">
          <h2>Available stores</h2>
          {storesLoading ? (
            <p className="landing-loading">Loading stores…</p>
          ) : stores.length === 0 ? (
            <p className="landing-loading">No active stores yet.</p>
          ) : (
            <ul className="landing-store-list">
              {stores.map((store) => (
                <li key={store.slug}>
                  <a href={`/store/${store.slug}`}>
                    <strong>{store.name}</strong>
                    <span>Visit store →</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
