/**
 * Products Page
 *
 * Displays products with Razorpay checkout integration.
 *
 * IMPORTANT: Products are EMBEDDED below, not fetched from a payment provider.
 * Razorpay charges by amount per order — there's no "price ID" concept like
 * Stripe. To update products, edit the PRODUCTS array below directly.
 *
 * Features:
 * - Product cards with "Add to Cart" and "Buy Now" buttons
 * - Click card to view full details in modal/dialog
 * - Cart icon links to /cart page (which collects customer info + opens Razorpay)
 *
 * Note: Requires CartProvider wrapper in App.tsx or layout.
 */
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';

import { useCart } from '../contexts/use-cart';
import { formatPrice } from '../lib/stripe/format';
import { siteClaims } from '@/lib/site-claims';

const ENABLE_CART = true;

interface Product {
  id: string;
  name: string;
  description: string | null;
  images: string[];
  /** Optional internal SKU — Razorpay doesn't use this; kept for analytics. */
  priceId: string;
  amount: number;
  currency: string;
  recurring: {
    interval: string;
    intervalCount: number;
  } | null;
}

/**
 * EMBEDDED PRODUCTS
 *
 * Razorpay charges by amount, so each product just needs amount + currency.
 * The `priceId` field is kept as a free-form SKU/identifier for your own
 * analytics — it's no longer required for checkout.
 *
 * Required fields:
 * - id: any unique identifier
 * - amount: in smallest currency unit (paise for INR, cents for USD)
 *           e.g. 250000 = ₹2,500 or $2,500.00 depending on currency
 * - currency: 'INR', 'USD', etc.
 *
 * Example:
 * {
 *   id: 'rebuild-pro',
 *   name: 'Pro Rebuild',
 *   description: 'Full audit + rebuild + 3 revisions',
 *   images: ['/images/pro.jpg'],
 *   priceId: 'rebuild-pro',
 *   amount: 750000,        // ₹7,500 in paise
 *   currency: 'INR',
 *   recurring: null,
 * }
 */
const PRODUCTS: Product[] = [
  {
    id: 'pro-fix-pdf',
    name: 'Full Fix Plan + White-Label PDF Export',
    description: 'Unlock every ranked issue identified, copy-paste code fixes, Raw JSON/PSI export, and branded PDF report for your audit.',
    images: [],
    priceId: 'price_pro_fix_pdf',
    amount: 900,
    currency: 'USD',
    recurring: null,
  },
  {
    id: 'weekly-agency-shield',
    name: 'Weekly Score Shield + Agency White-Label Pass',
    description: 'Continuous weekly audits, regression alerts, unlimited PDF exports, and white-label client reporting.',
    images: [],
    priceId: 'price_weekly_agency_shield',
    amount: 2900,
    currency: 'USD',
    recurring: { interval: 'month', interval_count: 1 },
  },
  {
    id: 'starter-rebuild',
    name: 'Site Optimization (Done For You)',
    description: `We optimize your existing site — fixing the top SEO, performance, and UX issues from your audit. Delivered within ${siteClaims.speed.deliveryWindowOptimization}.`,
    images: [],
    priceId: 'price_1Opt...',
    amount: siteClaims.pricing.siteOptimization * 100,
    currency: 'USD',
    recurring: null,
  },
];

export default function Products() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Use shared cart context (validation is centralized there)
  const { addToCart: addToCartContext, cartCount } = useCart();

  // Use embedded products (no API fetch needed)
  const products = PRODUCTS;
  const loading = false;

  const handleAddToCart = (product: Product) => {
    const cartInput: Parameters<typeof addToCartContext>[0] = {
      id: product.id,
      name: product.name,
      price: product.amount,
      currency: product.currency,
      priceId: product.priceId,
      ...(product.images[0] !== undefined && { image: product.images[0] }),
    };
    const result = addToCartContext(cartInput);

    if (!result.success) {
      setError(result.error || 'Failed to add item to cart');
    }
  };

  // "Buy Now" — adds the product to cart and routes to /cart, where the
  // intake form + Razorpay flow handles checkout. This keeps the checkout
  // logic in a single place and ensures we collect customer + site info
  // before opening the Razorpay modal.
  const handleBuyNow = (product: Product) => {
    handleAddToCart(product);
    navigate('/cart');
  };

  // Using shared formatPrice utility from lib/stripe/format.ts
  // Handles zero-decimal currencies (JPY, KRW, etc.) correctly

  if (loading) {
    return (
      <div className="bx-scope bx-page bx-page--products min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bx-scope bx-page bx-page--products min-h-screen flex items-center justify-center px-4">
        <div className="bx-panel border-red-500/35 text-red-300 p-6 max-w-md w-full">
          <p className="font-medium">{t('stripe.error_loading_products')}</p>
          <p className="text-sm mt-1 text-red-200/80">{error}</p>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bx-scope bx-page bx-page--products min-h-screen flex items-center justify-center px-4">
        <div className="text-center bx-panel p-8 max-w-md w-full">
          <h2 className="text-xl font-semibold text-white mb-2">{t('stripe.no_products_title')}</h2>
          <p className="text-[#93a3bf]">{t('stripe.no_products_message')}</p>
        </div>
      </div>
    );
  }

  const openProductDialog = (product: Product) => {
    setSelectedProduct(product);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setTimeout(() => setSelectedProduct(null), 200);
  };

  return (
    <>
      <div className="bx-scope bx-page bx-page--products min-h-screen text-white py-12 px-4 sm:px-6 lg:px-8" style={{ background: 'var(--bx-bg)' }}>
        {/* Cart Button - Links to /cart page */}
        {ENABLE_CART && (
          <Link
            to="/cart"
            className="fixed top-24 right-4 z-40 bx-btn-primary rounded-full p-4 min-w-[52px] min-h-[52px]"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            {/* Badge - only shows when items in cart */}
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </Link>
        )}

        <div className="max-w-7xl mx-auto">
          <div className="bx-page-hero bx-page-hero-grid text-center mb-12 rounded-3xl px-5 sm:px-8 border border-indigo-400/15">
            <h1 className="bx-display bx-hero-title">{t('stripe.page_title')}</h1>
            <p className="mt-3 bx-hero-sub mx-auto">{t('stripe.page_subtitle')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {products.map((product) => (
              <div
                key={product.id}
                className="bx-panel"
              >
                {/* Product Image */}
                <div
                  onClick={() => openProductDialog(product)}
                  className="cursor-pointer"
                >
                  {product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-48 object-cover hover:opacity-90 transition-opacity"
                    />
                  ) : (
                    <div className="w-full h-48 bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
                      <svg
                        className="w-16 h-16 text-slate-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-white mb-2">{product.name}</h3>

                  {product.description && (
                    <p className="text-slate-300 text-sm mb-4 line-clamp-2">{product.description}</p>
                  )}

                  {/* Price */}
                  <div className="flex items-baseline mb-4">
                    <span className="text-2xl font-bold text-white">
                      {formatPrice(product.amount, product.currency)}
                    </span>
                    {product.recurring && (
                      <span className="ml-1 text-slate-400">/{product.recurring.interval}</span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    <button
                      onClick={() => openProductDialog(product)}
                      className="w-full py-2 px-4 rounded-lg font-medium border border-white/15 text-slate-200 hover:bg-white/10 transition-colors"
                    >
                      {t('stripe.btn_view_details')}
                    </button>
                    {ENABLE_CART ? (
                      // Show "Add to Cart" + "Buy Now"
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAddToCart(product)}
                          className="flex-1 py-3 px-4 rounded-lg font-medium border-2 border-blue-600 text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          {t('stripe.btn_add_to_cart')}
                        </button>
                        <button
                          onClick={() => handleBuyNow(product)}
                          className="flex-1 py-3 px-4 rounded-lg font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                        >
                          {product.recurring ? t('stripe.btn_subscribe') : t('stripe.btn_buy_now')}
                        </button>
                      </div>
                    ) : (
                      // Fallback: Show only "Subscribe" / "Buy Now"
                      <button
                        onClick={() => handleBuyNow(product)}
                        className="w-full py-3 px-4 rounded-lg font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                      >
                        {product.recurring ? t('stripe.btn_subscribe_now') : t('stripe.btn_buy_now')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Product Detail Dialog */}
      {isDialogOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
          onClick={closeDialog}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dialog Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{selectedProduct.name}</h2>
              <button
                onClick={closeDialog}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Dialog Content */}
            <div className="p-6">
              {/* Product Image */}
              {selectedProduct.images[0] && (
                <img
                  src={selectedProduct.images[0]}
                  alt={selectedProduct.name}
                  className="w-full h-64 object-cover rounded-lg mb-6"
                />
              )}

              {/* Price */}
              <div className="flex items-baseline mb-6">
                <span className="text-4xl font-bold text-gray-900">
                  {formatPrice(selectedProduct.amount, selectedProduct.currency)}
                </span>
                {selectedProduct.recurring && (
                  <span className="ml-2 text-xl text-gray-500">
                    /{selectedProduct.recurring.interval}
                  </span>
                )}
                {selectedProduct.recurring && (
                  <span className="ml-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                    {t('stripe.badge_subscription')}
                  </span>
                )}
              </div>

              {/* Description */}
              {selectedProduct.description && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{t('stripe.modal_description_title')}</h3>
                  <p className="text-gray-600 leading-relaxed">{selectedProduct.description}</p>
                </div>
              )}

              {/* Checkout Button */}
              <button
                onClick={() => {
                  closeDialog();
                  handleBuyNow(selectedProduct);
                }}
                className="w-full py-4 px-6 rounded-lg font-medium text-lg transition-colors bg-blue-600 text-white hover:bg-blue-700"
              >
                {selectedProduct.recurring ? t('stripe.btn_subscribe_now') : t('stripe.btn_buy_now')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
