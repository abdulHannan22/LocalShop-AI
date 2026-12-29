import Link from "next/link";

export const dynamic = "force-static";

export default function TermsPage() {
  return <main className="legal-page"><Link href="/">← LocalShop AI</Link><h1>Terms of Service</h1><p>LocalShop AI provides catalogue discovery, merchant operations and test checkout workflows. Product availability, pricing and fulfilment remain the responsibility of each merchant.</p><h2>Payments</h2><p>This reference application uses simulation or Razorpay test mode until the operator completes payment onboarding and live-mode approval.</p><h2>Production notice</h2><p>The deployment operator must review and replace this reference text with jurisdiction-specific commercial terms before accepting real customers.</p></main>;
}
