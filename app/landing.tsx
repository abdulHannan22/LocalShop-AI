import Link from "next/link";

export function Landing() {
  return (
    <main className="site-landing">
      <header className="site-nav">
        <Link href="/" className="site-brand"><span>L</span><strong>LocalShop AI</strong></Link>
        <nav>
          <a href="#how-it-works">How it works</a>
          <a href="#customers">For customers</a>
          <a href="#merchants">For merchants</a>
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="site-nav-actions">
          <a className="site-nav-link" href="/customer">Customer login</a>
          <a className="site-nav-button" href="/merchant">Merchant login</a>
        </div>
      </header>

      <section className="site-hero">
        <div>
          <p className="eyebrow">Natural-language commerce for local retail</p>
          <h1>Turn customer questions into confident purchases.</h1>
          <p>
            Customers describe what they need in everyday language. LocalShop AI converts that intent
            into explainable recommendations from the merchant&apos;s real catalogue, helping shoppers find
            products faster and helping stores increase conversion.
          </p>
          <div className="site-cta-row">
            <a className="site-primary-cta" href="/customer">Customer login / signup</a>
            <a className="site-secondary-cta" href="/merchant">Merchant login / signup</a>
          </div>
        </div>
        <article className="site-hero-card">
          <p className="eyebrow">Live discovery example</p>
          <blockquote>&ldquo;I need wireless headphones under ₹2,000 for online classes.&rdquo;</blockquote>
          <ul>
            <li>Budget understood and matched</li>
            <li>In-stock products only</li>
            <li>Reasoned recommendations</li>
            <li>Confirmation before checkout</li>
          </ul>
        </article>
      </section>

      <section className="site-problem-solution">
        <article>
          <h2>What problem are we solving?</h2>
          <ul>
            <li>Customers know their need, but not exact product names.</li>
            <li>Traditional keyword search misses intent and context.</li>
            <li>Small stores lose sales when discovery fails.</li>
          </ul>
        </article>
        <article>
          <h2>How LocalShop AI helps</h2>
          <ul>
            <li>Parses natural-language requests into budget, category, and features.</li>
            <li>Ranks products from the merchant&apos;s authoritative catalogue only.</li>
            <li>Keeps merchant control over stock, price, and order operations.</li>
          </ul>
        </article>
      </section>

      <section id="how-it-works" className="site-flow">
        <article id="customers">
          <p className="eyebrow">For customers</p>
          <h3>Discover in plain language</h3>
          <ol>
            <li>Open a store</li>
            <li>Describe your need naturally</li>
            <li>Review ranked products with reasons</li>
            <li>Confirm checkout and track your order</li>
          </ol>
        </article>
        <article id="merchants">
          <p className="eyebrow">For merchants</p>
          <h3>Convert more intent into sales</h3>
          <ol>
            <li>Create your store and sign in</li>
            <li>Manage catalogue and inventory</li>
            <li>Track orders and demand insights</li>
            <li>Use audit history to maintain trust</li>
          </ol>
        </article>
      </section>

      <section id="features" className="site-features">
        <h2>Core capabilities</h2>
        <div>
          <article><strong>Customer search assistant</strong><p>Natural-language product discovery with explainable recommendations.</p></article>
          <article><strong>Merchant workspace</strong><p>Catalogue, stock, checkout and order operations in one workspace.</p></article>
          <article><strong>Trust boundaries</strong><p>AI cannot invent products, alter prices, or bypass inventory controls.</p></article>
          <article><strong>Tenant isolation</strong><p>Each merchant&apos;s catalogue and operations are isolated by store.</p></article>
        </div>
      </section>

      <section id="faq" className="site-faq">
        <h2>Frequently asked questions</h2>
        <details open><summary>Can customers search in normal language?</summary><p>Yes. Shoppers can describe needs by budget, use-case, and preferences.</p></details>
        <details><summary>Can AI recommend products that are not in stock?</summary><p>No. Recommendations are constrained to the merchant catalogue and live inventory.</p></details>
        <details><summary>Can merchants control prices and stock?</summary><p>Yes. Merchants own catalogue truth, inventory values, and order handling.</p></details>
        <details><summary>Where do I sign in?</summary><p>Use the customer portal for shopper accounts and the merchant portal for store-owner accounts.</p></details>
      </section>

      <footer className="site-footer">
        <strong>LocalShop AI</strong>
        <div>
          <a href="/customer">Customer login / signup</a>
          <a href="/merchant">Merchant login / signup</a>
          <Link href="/store/nova-clothing">Demo storefront</Link>
        </div>
      </footer>
    </main>
  );
}