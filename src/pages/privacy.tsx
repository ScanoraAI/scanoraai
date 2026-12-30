import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Shield, ArrowLeft } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <>
      <Helmet>
        <title>Privacy Policy — ScanoraAI</title>
        <meta name="description" content="ScanoraAI is privacy-first. No account required for free audits. Payment data handled by Razorpay. Reports retained 90 days. No tracking before consent; optional analytics only after you accept." />
        <link rel="canonical" href="https://scanoraai.com/privacy" />
        <meta property="og:title" content="Privacy Policy — ScanoraAI" />
        <meta property="og:description" content="ScanoraAI is privacy-first. No account, no PII collected, 90-day report retention, no tracking before consent." />
        <meta property="og:url" content="https://scanoraai.com/privacy" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="ScanoraAI" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Privacy Policy — ScanoraAI" />
        <meta name="twitter:description" content="ScanoraAI Privacy Policy — how we collect, use, and protect your data." />
      </Helmet>

      <main className="bx-scope bx-page bx-page--privacy min-h-screen py-12 sm:py-16 px-4" style={{ background: 'var(--bx-bg)' }}>
        <div className="container mx-auto max-w-3xl">

          {/* Back */}
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-[#93a3bf] hover:text-white transition-colors mb-6 min-h-[44px]">
            <ArrowLeft size={14} /> Back to Home
          </Link>

          {/* Header */}
          <div className="bx-page-hero bx-page-hero-grid rounded-3xl px-5 sm:px-8 border border-indigo-400/15 flex items-center gap-4 mb-10">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'rgba(91,115,255,0.14)', border: '1px solid rgba(124,140,255,0.32)' }}>
              <Shield size={20} style={{ color: '#22d3ee' }} />
            </div>
            <div>
              <h1 className="bx-display text-4xl sm:text-5xl text-white">Privacy Policy</h1>
              <p className="text-xs text-[#93a3bf] mt-1">Last updated: December 2026</p>
            </div>
          </div>

          {/* Content */}
          <div className="bx-prose bx-panel bx-panel-static p-6 sm:p-9 space-y-6 max-w-none">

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
                We use browser localStorage to save your audit history in the Dashboard and to remember your cookie-consent choice; dashboard history never leaves your device and can be cleared at any time. Optional analytics cookies (for example Google Analytics) load only after you click Accept on the cookie banner — no tracking before consent. If you decline, analytics cookies are not set. No personally identifiable information is stored in cookies.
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
                <li><strong className="text-foreground">Free audit reports:</strong> Stored on our servers for up to 90 days so shareable report links keep working, then deleted automatically by a daily cleanup job.</li>
                <li><strong className="text-foreground">Order data (paid services):</strong> Your name, email, and order details are retained for a minimum of 3 years for accounting and legal compliance purposes.</li>
                <li><strong className="text-foreground">Raw provider payloads</strong> (the unedited PageSpeed Insights responses kept for verification and debugging): deleted automatically after 30 days by a scheduled scrub that blanks the stored payload while leaving the report itself intact. The report and its score stay available for the 90-day window above.</li>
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
