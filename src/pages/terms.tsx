import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';

export default function TermsPage() {
  return (
    <>
      <Helmet>
        <title>Terms of Service — ScanoraAI</title>
        <meta name="description" content="Read ScanoraAI's terms of service. Covers acceptable use, audit data handling, the 30-point score lift guarantee, payment terms, and refund policy for managed rebuilds." />
        <link rel="canonical" href="https://scanoraai.com/terms" />
        <meta property="og:title" content="Terms of Service — ScanoraAI" />
        <meta property="og:description" content="ScanoraAI terms of service — acceptable use, audit data, guarantee, payment terms, and refund policy." />
        <meta property="og:url" content="https://scanoraai.com/terms" />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="ScanoraAI" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Terms of Service — ScanoraAI" />
        <meta name="twitter:description" content="ScanoraAI Terms of Service — the rules and conditions for using our website audit platform." />
      </Helmet>

      <div className="bx-scope bx-page bx-page--terms min-h-screen py-12 sm:py-16 px-4" style={{ background: 'var(--bx-bg)' }}>
        <div className="container mx-auto max-w-3xl">

          {/* Back */}
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-[#93a3bf] hover:text-white transition-colors mb-6 min-h-[44px]">
            <ArrowLeft size={14} /> Back to Home
          </Link>

          {/* Header */}
          <div className="bx-page-hero bx-page-hero-grid rounded-3xl px-5 sm:px-8 border border-indigo-400/15 flex items-center gap-4 mb-10">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: 'rgba(91,115,255,0.14)', border: '1px solid rgba(124,140,255,0.32)' }}>
              <FileText size={20} style={{ color: '#22d3ee' }} />
            </div>
            <div>
              <h1 className="bx-display text-4xl sm:text-5xl text-white">Terms of Service</h1>
              <p className="text-xs text-[#93a3bf] mt-1">Last updated: May 2026</p>
            </div>
          </div>

          {/* Content */}
          <div className="bx-prose bx-panel bx-panel-static p-6 sm:p-9 space-y-6 max-w-none">

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">1. Acceptance of Terms</h2>
              <p>
                By using ScanoraAI ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service. These terms apply to all users of the Service, including visitors, registered users, and customers who purchase paid services.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">2. Use of the Service</h2>
              <p className="mb-3">You agree to use ScanoraAI only for lawful purposes. You may not:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Submit URLs for websites you do not own or have permission to analyze</li>
                <li>Use the Service to scrape, harvest, or collect data at scale</li>
                <li>Attempt to reverse-engineer or interfere with the audit engine</li>
                <li>Use the Service to generate reports for fraudulent or deceptive purposes</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">3. Accuracy of Results</h2>
              <p>
                Audit results are generated automatically based on publicly accessible signals and are provided for informational purposes only. ScanoraAI does not guarantee the accuracy, completeness, or fitness for any particular purpose of the audit results. Scores and recommendations should be treated as guidance, not definitive assessments.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">4. Paid Services &amp; Payment Terms</h2>
              <p className="mb-3">
                ScanoraAI offers paid managed website rebuild services ("Paid Services"). By purchasing a Paid Service, you agree to the following:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 mb-3">
                <li><strong className="text-foreground">Pricing:</strong> Prices are displayed in USD (with INR equivalents for Razorpay checkout) and are inclusive of applicable taxes unless stated otherwise. Current pricing is displayed on the <Link to="/pricing" className="underline" style={{ color: '#818cf8' }}>Pricing page</Link>.</li>
                <li><strong className="text-foreground">Payment processor:</strong> Payments are processed securely by Razorpay. By completing a purchase, you also agree to Razorpay's terms of service. ScanoraAI does not store your card or bank details.</li>
                <li><strong className="text-foreground">Order confirmation:</strong> A confirmation email is sent to the address you provide at checkout within a few minutes of successful payment. If you do not receive it within 30 minutes, please check your spam folder or <Link to="/contact" className="underline" style={{ color: '#818cf8' }}>contact us</Link>.</li>
                <li><strong className="text-foreground">Service commencement:</strong> Managed rebuild work begins within 2 business days of confirmed payment. You will be contacted at the email address provided to coordinate access and requirements.</li>
                <li><strong className="text-foreground">Failed payments:</strong> If a payment fails or is declined, no order is created and no service is initiated. You may retry the payment at any time.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">5. Refund &amp; Cancellation Policy</h2>
              <p className="mb-3">
                We want you to be satisfied with your purchase. The following policy applies to all Paid Services:
              </p>
              <ul className="list-disc pl-5 space-y-2 mb-3">
                <li>
                  <strong className="text-foreground">Before work begins (within 48 hours of payment):</strong> You may request a full refund if work has not yet commenced. To request a refund, email us at the address on the <Link to="/contact" className="underline" style={{ color: '#818cf8' }}>Contact page</Link> with your order ID and reason. Refunds are processed within 5–7 business days to the original payment method.
                </li>
                <li>
                  <strong className="text-foreground">After work has begun:</strong> Once the rebuild or audit work has commenced (you will be notified by email), refunds are not available for work already completed. If you are dissatisfied with the deliverable, please contact us — we will work to resolve the issue or provide a partial credit at our discretion.
                </li>
                <li>
                  <strong className="text-foreground">30-Point Score Lift Guarantee:</strong> For eligible managed rebuild orders ($499 Site Optimization or $1,499 Full Rebuild, both one-time), the target is your baseline Lighthouse <em>Performance</em> score (mobile) plus 30 points, capped at 90 and never below your baseline — for example baseline 55 → target 85, baseline 65 → target 90, baseline 92 → target 92 (no regression). The baseline is measured on the primary URL before work begins; the post-delivery score is measured on the same URL under the same conditions. If the target is not reached within 30 days of delivery, we perform <strong>one additional full revision pass at no charge</strong>, on top of the revision round(s) included in the plan (one for Site Optimization, two for Full Rebuild); that pass is the remedy. To claim the guarantee, email <a href="mailto:admin@scanoraai.com" className="underline" style={{ color: '#818cf8' }}>admin@scanoraai.com</a> with your order number and a Lighthouse report within the 30-day window. The guarantee does not apply where score improvement is blocked by factors outside our control (e.g., third-party hosting limitations, CMS restrictions, or refusal to implement required changes). Full terms: <Link to="/guarantee" className="underline" style={{ color: '#818cf8' }}>/guarantee</Link>.
                </li>
                <li>
                  <strong className="text-foreground">Duplicate charges:</strong> If you are charged more than once for the same order due to a technical error, the duplicate charge will be refunded in full within 3 business days upon verification.
                </li>
              </ul>
              <p>
                To initiate a refund or raise a payment dispute, please <Link to="/contact" className="underline" style={{ color: '#818cf8' }}>contact us</Link> with your order ID, registered email address, and a brief description of the issue.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">6. Service Delivery</h2>
              <p className="mb-3">
                Managed rebuild services are delivered digitally. Delivery timelines are estimates and may vary based on project complexity and the responsiveness of the customer in providing required access or information. ScanoraAI is not liable for delays caused by:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Failure to provide timely access to the website, hosting, or CMS</li>
                <li>Third-party service outages (hosting providers, DNS, CDN)</li>
                <li>Scope changes requested after work has commenced</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">7. Intellectual Property</h2>
              <p>
                The ScanoraAI platform, including its audit engine, scoring methodology, and user interface, is the intellectual property of ScanoraAI. You may not reproduce, distribute, or create derivative works from any part of the Service without express written permission. Audit reports generated for your website are yours to use and share freely.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">8. Limitation of Liability</h2>
              <p>
                ScanoraAI is provided "as is" without warranties of any kind. To the maximum extent permitted by law, ScanoraAI shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the Service. Our total liability for any claim arising from a Paid Service shall not exceed the amount you paid for that specific order.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">9. Governing Law &amp; Disputes</h2>
              <p>
                These Terms are governed by the laws of India. Any disputes arising from these Terms or your use of the Service shall be subject to the exclusive jurisdiction of the courts of India. For payment disputes, you may also raise a grievance through Razorpay's dispute resolution process.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">10. Changes to Terms</h2>
              <p>
                We reserve the right to modify these Terms at any time. Material changes will be communicated via the email address associated with your account or order. Continued use of the Service after changes constitutes acceptance of the updated Terms.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-foreground mb-3">11. Contact</h2>
              <p>
                Questions about these Terms or our refund policy? <Link to="/contact" className="underline" style={{ color: '#818cf8' }}>Contact us</Link> — we respond within 1 business day.
              </p>
            </section>

          </div>
        </div>
      </div>
    </>
  );
}
