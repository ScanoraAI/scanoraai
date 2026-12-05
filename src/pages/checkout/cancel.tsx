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
    <div className="min-h-screen bg-[#080B11] flex items-center justify-center px-4">
      <Helmet>
        <title>Payment Cancelled — ScanoraAI</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="max-w-md w-full bg-[#0D121F] border border-white/10 rounded-2xl shadow-2xl p-8 text-center">
        {/* Cancel Icon */}
        <div className="w-16 h-16 bg-white/5 border border-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg
            className="w-8 h-8 text-slate-400"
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

        <h1 className="text-2xl font-bold text-white mb-2">{t('stripe.payment_cancelled_title')}</h1>

        <p className="text-slate-400 mb-6 text-sm">
          {t('stripe.payment_cancelled_message')}
        </p>

        <div className="space-y-3">
          <Link
            to="/pricing"
            className="block w-full text-white py-3 px-4 rounded-xl font-bold text-sm transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
          >
            {t('stripe.btn_continue_shopping')}
          </Link>

          <Link
            to="/"
            className="block w-full bg-white/5 border border-white/10 text-slate-300 py-3 px-4 rounded-xl font-medium text-sm hover:bg-white/10 transition-colors"
          >
            {t('stripe.btn_go_home')}
          </Link>
        </div>

        <p className="mt-6 text-sm text-slate-500">
          {t('stripe.need_help_text')}{' '}
          <a href="mailto:admin@scanoraai.com" className="text-cyan-400 hover:underline">
            {t('stripe.contact_support_link')}
          </a>
        </p>
      </div>
    </div>
  );
}

