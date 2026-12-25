/**
 * Checkout Cancel Page
 *
 * Displayed when user cancels Stripe checkout.
 * No payment was made.
 *
 * URL: /checkout/cancel
 */
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function CheckoutCancel() {
  const { t } = useTranslation();
  return (
    <div className="bx-scope bx-page bx-page--checkout min-h-screen flex items-center justify-center px-4 py-12">
      <Helmet>
        <title>Payment Cancelled — ScanoraAI</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="bx-auth-card max-w-md w-full p-8 text-center">
        {/* Cancel Icon */}
        <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-400/25 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-[#93a3bf]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </div>

        <h1 className="bx-display text-4xl text-white mb-2">{t('stripe.payment_cancelled_title')}</h1>

        <p className="text-[#c7d2e8] mb-6 text-sm">
          {t('stripe.payment_cancelled_message')}
        </p>

        <div className="space-y-3">
          <Link
            to="/pricing"
            className="bx-btn-primary w-full text-sm"
          >
            {t('stripe.btn_continue_shopping')}
          </Link>

          <Link
            to="/"
            className="bx-btn-ghost w-full text-sm"
          >
            {t('stripe.btn_go_home')}
          </Link>
        </div>

        <p className="mt-6 text-sm text-[#93a3bf]">
          {t('stripe.need_help_text')}{' '}
          <a href="mailto:admin@scanoraai.com" className="text-[#67e8f9] hover:underline">
            {t('stripe.contact_support_link')}
          </a>
        </p>
      </div>
    </div>
  );
}

