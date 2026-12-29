"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Store = { name: string; slug: string };
type CustomerIdentity = { id: string; email: string; name: string | null };

const customerStoreArt = [
  ["/local/photo-1445205170230-053b83016050.jpg", "Fashion & lifestyle", "Bandra, Mumbai"],
  ["/local/photo-1542838132-92c53300491e.jpg", "Fresh groceries", "Indiranagar, Bengaluru"],
  ["/local/photo-1618221195710-dd6b41faaea6.jpg", "Home and living", "Hauz Khas, Delhi"],
  ["/local/photo-1494438639946-1ebd1d20bf85.jpg", "Objects and gifts", "Koramangala, Bengaluru"],
];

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
    <main className="modern-landing customer-page">
      <header className="modern-nav">
        <Link href="/" className="modern-brand" aria-label="LocalShop AI home"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link>
        <nav className="modern-nav-links" aria-label="Customer navigation"><a href="#stores">Discover stores</a><a href="#why-local">Why local?</a></nav>
        <div className="modern-nav-actions"><span className="portal-badge">Customer space</span><Link href="/" className="modern-nav-cta">Back home <span>↗</span></Link></div>
      </header>

      <section className="portal-hero customer-portal-hero">
        <div>
          <p className="modern-kicker"><span className="kicker-line" /> Your local edit</p>
          <h1>Good finds,<br /><em>closer to home.</em></h1>
          <p>Discover independent stores, ask for exactly what you need, and find products with a little more story behind them.</p>
          <div className="portal-hero-actions"><a href="#stores" className="modern-primary-cta">Browse local stores <span>→</span></a><span>✦ Curated for curious people</span></div>
        </div>
        <div className="portal-hero-collage"><div className="portal-collage-main"><img src="/local/photo-1555529669-e69e7aa0ba9a.jpg" alt="Curated local products" /><span>Find something<br /><em>worth finding.</em></span></div><div className="portal-collage-note">LOCAL<br /><b>first</b></div></div>
      </section>

      <section className="customer-directory modern-section" id="stores">
        <div className="section-heading"><div><p className="modern-kicker">Places with personality</p><h2>Explore the <em>neighbourhood.</em></h2></div><span className="directory-count">{stores.length} stores to discover</span></div>
        {!customer ? (
          <div className="customer-auth-banner">
            <div><span className="auth-banner-icon">✦</span><div><strong>Keep your finds in one place.</strong><p>Sign in to track orders, save favourites, and make checkout effortless.</p></div></div>
            <button type="button" onClick={() => document.getElementById("customer-auth")?.scrollIntoView({ behavior: "smooth" })}>Sign in / create account <span>→</span></button>
          </div>
        ) : <div className="customer-auth-banner signed-in"><div><span className="auth-banner-icon">✓</span><div><strong>Welcome back, {customer.name || customer.email}.</strong><p>Your local discoveries are ready when you are.</p></div></div><button type="button" onClick={signOut}>Sign out</button></div>}
        {storesLoading ? <p className="landing-loading">Loading local stores…</p> : stores.length === 0 ? <p className="landing-loading">No active stores yet.</p> : (
          <div className="portal-store-grid">
            {stores.map((store, index) => {
              const art = customerStoreArt[index % customerStoreArt.length];
              return <a className="portal-store-card" href={`/store/${store.slug}`} key={store.slug}><div className="portal-store-image"><img src={art[0]} alt={`${store.name} store`} /><span>0{index + 1}</span><b>↗</b></div><div className="portal-store-meta"><div><h3>{store.name}</h3><p>{art[1]}</p></div><small>⌖ {art[2]}</small></div></a>;
            })}
          </div>
        )}
      </section>

      <section className="customer-auth-section modern-section" id="customer-auth">
        <div className="customer-auth-copy"><p className="modern-kicker">A better way to browse</p><h2>Find it by<br /><em>feeling.</em></h2><p>Describe what you want in normal language. LocalShop helps you move from “maybe” to “this is the one” without the endless scroll.</p></div>
        <div className="landing-card modern-auth-card">
          <button type="button" className="landing-back" onClick={() => window.location.assign("/")}>← Back to home</button>
          <h1>Customer space</h1><p>Sign in to track orders and save your local finds.</p>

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

      </div>
      </section>
      <footer className="modern-footer portal-footer"><div><Link href="/" className="modern-brand"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link><p>Good finds. Great neighbours.</p></div><p className="footer-copy">Customer discovery space · © 2025 LocalShop AI</p></footer>
    </main>
  );
}
