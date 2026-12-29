"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Merchant = {
  id: string;
  name: string;
  slug: string;
  status: string;
  memberCount: number;
  createdAt: string;
};
type PlatformMetrics = { users: number; customers: number; products: number; orders: number; sessions: number };

export function AdminConsole() {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [form, setForm] = useState({ name: "", slug: "", ownerEmail: "" });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);

  async function load() {
    try {
      const response = await fetch("/api/admin/merchants");
      const data = await response.json() as { merchants?: Merchant[]; metrics?: PlatformMetrics; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Admin access failed");
        return;
      }
      setError("");
      setMerchants(data.merchants ?? []);
      setMetrics(data.metrics ?? null);
    } catch {
      setError("Admin access failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void fetch("/api/admin/merchants")
      .then(async (response) => ({
        response,
        data: await response.json() as { merchants?: Merchant[]; metrics?: PlatformMetrics; error?: string },
      }))
      .then(({ response, data }) => {
        if (!active) return;
        if (!response.ok) {
          setError(data.error ?? "Admin access failed");
          return;
        }
        setError("");
        setMerchants(data.merchants ?? []);
        setMetrics(data.metrics ?? null);
      })
      .catch(() => {
        if (active) setError("Admin access failed");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setNotice("");
    const response = await fetch("/api/admin/merchants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json() as { merchant?: Merchant; error?: string };
    setCreating(false);
    if (!response.ok) return setError(data.error ?? "Merchant creation failed");
    setForm({ name: "", slug: "", ownerEmail: "" });
    setNotice(`${data.merchant?.name ?? "Merchant"} created. The owner activates access by signing in with the invited email.`);
    await load();
  }

  async function toggle(merchant: Merchant) {
    const status = merchant.status === "active" ? "suspended" : "active";
    const response = await fetch("/api/admin/merchants", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ merchantId: merchant.id, status }),
    });
    const data = await response.json() as { error?: string };
    if (!response.ok) return setError(data.error ?? "Update failed");
    setMerchants((items) => items.map((item) => item.id === merchant.id ? { ...item, status } : item));
  }

  return (
    <main className="platform-shell">
      <aside>
      <Link href="/" className="store-logo"><span>L</span><strong>LocalShop AI</strong></Link>
        <p>Platform operations</p>
      <nav><a className="active" href="/admin">Merchants</a><a href="/merchant">Merchant workspace</a><Link href="/store/nova-clothing">Customer storefront</Link></nav>
      </aside>
      <section>
      <header><div><p className="eyebrow">Platform administration</p><h1>Merchant governance and system access</h1></div><button type="button" onClick={() => { setLoading(true); void load(); }}>Refresh</button></header>
        <div className="platform-metrics"><article><span>Merchants</span><strong>{merchants.length}</strong></article><article><span>Active</span><strong>{merchants.filter((item) => item.status === "active").length}</strong></article><article><span>Owners</span><strong>{merchants.reduce((sum, item) => sum + item.memberCount, 0)}</strong></article><article><span>Customers</span><strong>{metrics?.customers ?? "—"}</strong></article><article><span>Products</span><strong>{metrics?.products ?? "—"}</strong></article><article><span>Orders</span><strong>{metrics?.orders ?? "—"}</strong></article><article><span>AI sessions</span><strong>{metrics?.sessions ?? "—"}</strong></article></div>
        <form className="merchant-create-form" onSubmit={create}>
          <div><strong>Onboard a merchant</strong><span>Create an isolated store and invite its first owner.</span></div>
          <label>Store name<input required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Acme Electronics" /></label>
          <label>Store slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} placeholder="acme-electronics" /></label>
          <label>Owner email<input required type="email" value={form.ownerEmail} onChange={(event) => setForm({ ...form, ownerEmail: event.target.value })} placeholder="owner@example.com" /></label>
          <button className="primary-action" disabled={creating} type="submit">{creating ? "Creating…" : "Create merchant"}</button>
        </form>
        {error && <div className="admin-error">{error}</div>}
        {notice && <div className="admin-notice">{notice}</div>}
        {loading ? <div className="view-loading">Loading platform data…</div> : (
          <div className="data-table-wrap"><table className="data-table"><thead><tr><th>Merchant</th><th>Store URL</th><th>Members</th><th>Status</th><th>Created</th><th>Control</th></tr></thead><tbody>{merchants.map((merchant) => <tr key={merchant.id}><td><strong>{merchant.name}</strong><span>{merchant.id}</span></td><td><a href={`/store/${merchant.slug}`}>/store/{merchant.slug}</a></td><td>{merchant.memberCount}</td><td><span className={`status-pill ${merchant.status}`}>{merchant.status}</span></td><td>{merchant.createdAt || "Bootstrap tenant"}</td><td><button className="secondary-action" type="button" onClick={() => toggle(merchant)}>{merchant.status === "active" ? "Suspend" : "Activate"}</button></td></tr>)}</tbody></table></div>
        )}
        <div className="platform-warning"><strong>Production boundary</strong><p>Only verified platform administrators can access this API. Suspending a merchant removes its storefront from catalogue and recommendation resolution.</p></div>
      </section>
    </main>
  );
}
