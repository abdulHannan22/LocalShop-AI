import Link from "next/link";

export const dynamic = "force-static";

export default function PrivacyPage() {
  return <main className="legal-page"><Link href="/">← LocalShop AI</Link><h1>Privacy Policy</h1><p>LocalShop AI stores account, catalogue, shopping-session and order information to provide product discovery and merchant operations.</p><h2>Data use</h2><p>We use this information to authenticate users, rank catalogue products, process checkout requests and provide order history. We do not allow the AI model to set prices or authorize payments.</p><h2>Your choices</h2><p>Before production launch, the operator must configure the applicable data retention, deletion, export and regional privacy processes for its business and jurisdiction.</p></main>;
}
