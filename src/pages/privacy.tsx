import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <>
      <Helmet>
        <title>Privacy Policy — ScanoraAI</title>
        <meta name="description" content="ScanoraAI is privacy-first. No account required for free audits. Payment data handled by Razorpay. Reports retained 90 days. We don't sell data or use third-party trackers." />
        <link rel="canonical" href="https://scanoraai.com/privacy" />
        <meta name="robots" content="noindex, follow" />
        <meta property="og:title" content="Privacy Policy — ScanoraAI" />
        <meta property="og:description" content="ScanoraAI is privacy-first. No account, no PII collected, 90-day report retention, no third-party trackers." />
        <meta property="og:url" content="https://scanoraai.com/privacy" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="ScanoraAI" />
        <meta property="og:image" content="https://scanoraai.com/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Privacy Policy — ScanoraAI" />
        <meta name="twitter:description" content="ScanoraAI Privacy Policy — how we collect, use, and protect your data." />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
      </Helmet>

      <main className="min-h-screen py-16 px-4" style={{ background: '#0d0f1a' }}>
        <div className="container mx-auto max-w-2xl">

          {/* Back */}
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8">
            <ArrowLeft size={14} /> Back to Home
          </Link>

          {/* Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <Shield size={18} style={{ color: '#818cf8' }} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Privacy Policy</h1>
              <p className="text-xs text-muted-foreground">Last updated: May 2026</p>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-8 text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.8)' }}>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">1. Information We Collect</h2>
              <p className="mb-3">
                ScanoraAI collects only the information necessary to provide our services. The type of data collected depends on how you use the platform:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong className="text-foreground">Free audit service:</strong> We do not require account creation. When you submit a URL, we temporarily process that URL and its publicly accessible HTML to generate your audit report. No personal information is required.</li>
                <li><strong className="text-foreground">Paid managed rebuild services:</strong> When you purchase a Paid Service, we collect your name, email address, and the website URL you want rebuilt. This information is necessary to deliver the service and send you order confirmation and status updates.</li>
                <li><strong className="text-foreground">Payment information:</strong> We do not store your card, bank, or UPI details. All payment processing is handled by Razorpay, which is PCI-DSS compliant. We receive only a payment confirmation and an anonymised order reference from Razorpay.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">2. How We Use Your Data</h2>
              <p className="mb-3">Data we collect is used for the following purposes:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Fetching and analysing the publicly accessible content of submitted websites to generate audit reports</li>
                <li>Processing and fulfilling paid service orders, including sending confirmation and delivery emails</li>
                <li>Communicating with you about your order status or support requests</li>
                <li>Improving the accuracy and reliability of our audit engine (using anonymised, aggregated signals only)</li>
              </ul>
              <p className="mt-3">
                We do not sell, rent, or share your personal data with third parties for marketing purposes.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">3. Cookies &amp; Local Storage</h2>
              <p>
                We use browser localStorage to save your audit history in the Dashboard. This data never leaves your device. We may use minimal analytics cookies to understand aggregate usage patterns. No personally identifiable information is stored in cookies.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">4. Third-Party Services</h2>
              <p className="mb-3">
                ScanoraAI relies on the following third-party providers to operate:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong className="text-foreground">Razorpay</strong> — payment processing for Paid Services. Razorpay's privacy policy governs how they handle your payment data.</li>
                <li><strong className="text-foreground">Google PageSpeed Insights API</strong> — performance and Core Web Vitals data for audit reports.</li>
                <li><strong className="text-foreground">Hosting &amp; infrastructure providers</strong> — process limited technical data (request metadata, IP addresses) on our behalf under standard data-processing terms.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">5. Data Retention</h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong className="text-foreground">Free audit reports:</strong> Stored on our servers for up to 90 days to allow shareable report links to function, then automatically deleted.</li>
                <li><strong className="text-foreground">Order data (paid services):</strong> Your name, email, and order details are retained for a minimum of 3 years for accounting and legal compliance purposes.</li>
                <li><strong className="text-foreground">Raw provider payloads:</strong> Stored only for verification and debugging, then deleted within 30 days.</li>
                <li><strong className="text-foreground">Dashboard history:</strong> Stored exclusively in your browser's localStorage and can be cleared at any time.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">6. Your Rights</h2>
              <p>
                You may request access to, correction of, or deletion of any personal data we hold about you by <Link to="/contact" className="underline" style={{ color: '#818cf8' }}>contacting us</Link>. For order-related data subject to legal retention requirements, we will inform you of any limitations on deletion.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">7. Contact</h2>
              <p>
                If you have questions about this Privacy Policy, please <Link to="/contact" className="underline" style={{ color: '#818cf8' }}>contact us</Link>. We respond within 1 business day.
              </p>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
