"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const stores = [
  {
    name: "NOVA",
    category: "Fashion & lifestyle",
    location: "Bandra, Mumbai",
    image: "/local/photo-1445205170230-053b83016050.jpg",
    accent: "coral",
  },
  {
    name: "Green Basket",
    category: "Fresh groceries",
    location: "Indiranagar, Bengaluru",
    image: "/local/photo-1542838132-92c53300491e.jpg",
    accent: "sage",
  },
  {
    name: "Object & Co.",
    category: "Home and living",
    location: "Hauz Khas, Delhi",
    image: "/local/photo-1618221195710-dd6b41faaea6.jpg",
    accent: "sand",
  },
];

const features = [
  ["✦", "Shop by intent", "Tell us what you need in your own words. No perfect keywords required."],
  ["◌", "Local, not generic", "Discover independent stores and products that are actually in stock nearby."],
  ["↗", "Made for momentum", "From discovery to a confirmed order, every next step feels obvious."],
];

function SaveStore({ name }: { name: string }) {
  const [saved, setSaved] = useState(false);
  const key = "localshop:favourite:" + name;
  useEffect(() => {
    const frame = requestAnimationFrame(() => { try { setSaved(localStorage.getItem(key) === "1"); } catch { /* private mode */ } });
    return () => cancelAnimationFrame(frame);
  }, [key]);
  return <button type="button" aria-label={`Save ${name}`} aria-pressed={saved} onClick={() => {
    try { localStorage.setItem(key, saved ? "0" : "1"); } catch { /* in-memory only */ }
    setSaved(!saved);
  }}>{saved ? "♥" : "♡"}</button>;
}

export function Landing() {
  return (
    <main className="modern-landing">
      <header className="modern-nav">
        <Link href="/" className="modern-brand" aria-label="LocalShop AI home">
          <span className="brand-orb">L</span>
          <span>localshop<span className="brand-dot">.</span></span>
        </Link>
        <nav className="modern-nav-links" aria-label="Main navigation">
          <a href="#discover">Discover</a>
          <a href="#how-it-works">How it works</a>
          <a href="#for-business">For businesses</a>
        </nav>
        <div className="modern-nav-actions">
          <a href="/customer" className="modern-login">Sign in</a>
          <a href="/merchant" className="modern-nav-cta">List your store <span>↗</span></a>
        </div>
      </header>

      <section className="modern-hero">
        <div className="hero-copy">
          <p className="modern-kicker"><span className="kicker-line" /> Your neighbourhood, reimagined</p>
          <h1>Find things you&apos;ll <em>actually</em> love.</h1>
          <p className="hero-lede">
            LocalShop brings the best of your city&apos;s independent stores into one beautifully simple place.
            Describe what you&apos;re looking for and let the neighbourhood surprise you.
          </p>
          <div className="hero-actions">
            <a href="/customer" className="modern-primary-cta">Start exploring <span>→</span></a>
            <a href="#how-it-works" className="modern-text-cta">See how it works <span>↓</span></a>
          </div>
          <div className="hero-proof">
            <div className="avatar-stack" aria-hidden="true"><span>R</span><span>M</span><span>A</span><span>+</span></div>
            <p><strong>Join</strong> curious shoppers<br /><span>supporting local every day</span></p>
          </div>
        </div>
        <div className="hero-art" aria-label="A curated selection of local products">
          <div className="hero-image hero-image-main">
            <img src="/local/photo-1494438639946-1ebd1d20bf85.jpg" alt="Warmly lit local design store" />
            <div className="image-label"><span className="pulse-dot" /> Curated near you</div>
          </div>
          <div className="hero-image hero-image-small">
            <img src="/local/photo-1555529669-e69e7aa0ba9a.jpg" alt="Curated fashion and lifestyle products" />
          </div>
          <div className="floating-note"><span>✦</span><strong>Made for your<br />kind of day.</strong></div>
          <div className="hero-sticker">LOCAL<br /><b>first</b></div>
        </div>
      </section>

      <section className="intent-strip" id="discover">
        <div><span className="strip-number">01</span><p>Start with a feeling</p></div>
        <div className="intent-search"><span>Try saying...</span><strong>&ldquo;Something thoughtful for a friend who loves slow mornings&rdquo;</strong><span className="search-arrow">↗</span></div>
        <span className="strip-caption">AI-powered discovery<br />with a human touch</span>
      </section>

      <section className="modern-section stores-section">
        <div className="section-heading">
          <div><p className="modern-kicker">A little closer to home</p><h2>Meet your next <em>favourite</em> store.</h2></div>
          <a href="/customer" className="view-all-link">Explore all stores <span>↗</span></a>
        </div>
        <div className="store-grid">
          {stores.map((store, index) => (
            <article className={`store-card store-card-${store.accent}`} key={store.name}>
              <div className="store-image"><img src={store.image} alt={`${store.name} store`} /><span className="store-index">0{index + 1}</span><SaveStore name={store.name} /></div>
              <div className="store-card-body"><div><h3><a href="/customer" className="store-open">{store.name}</a></h3><p>{store.category}</p></div><span className="store-arrow">↗</span><small>⌖ {store.location}</small></div>
            </article>
          ))}
        </div>
      </section>

      <section className="modern-section split-section" id="how-it-works">
        <div className="split-intro"><p className="modern-kicker">The simple bit</p><h2>Less scrolling.<br /><em>More finding.</em></h2><p>We think shopping local should feel as easy as asking a friend. LocalShop connects your intent with the right people and products.</p></div>
        <div className="feature-list">
          {features.map(([icon, title, copy], index) => <article key={title}><span className="feature-icon">{icon}</span><span className="feature-number">0{index + 1}</span><div><h3>{title}</h3><p>{copy}</p></div><span className="feature-arrow">↗</span></article>)}
        </div>
      </section>

      <section className="role-section" id="for-business">
        <div className="role-heading"><p className="modern-kicker">Two sides. One local loop.</p><h2>Choose your way in.</h2></div>
        <div className="role-grid">
          <a href="/customer" className="role-card role-customer"><div className="role-card-top"><span className="role-label">For curious shoppers</span><span className="role-icon">↗</span></div><h3>Discover your<br /><em>next favourite</em> thing.</h3><p>Browse beautiful local finds, ask for a recommendation, and order with confidence.</p><span className="role-link">Enter as a customer <b>→</b></span></a>
          <a href="/merchant" className="role-card role-merchant"><div className="role-card-top"><span className="role-label">For local businesses</span><span className="role-icon">↗</span></div><h3>Put your store<br /><em>on the map.</em></h3><p>Build your storefront, reach the right customers, and turn local attention into loyal business.</p><span className="role-link">Grow with LocalShop <b>→</b></span></a>
        </div>
      </section>

      <section className="modern-footer">
        <div>        <Link href="/" className="modern-brand"><span className="brand-orb">L</span><span>localshop<span className="brand-dot">.</span></span></Link><p>Good finds. Great neighbours.</p></div>
        <div className="footer-links"><a href="/customer">Customer portal</a><a href="/merchant">Merchant portal</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
        <p className="footer-copy">© 2025 LocalShop AI</p>
      </section>
    </main>
  );
}
