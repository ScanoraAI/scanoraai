/**
 * Cart Hook — hook export only
 *
 * Separated from cart-context.tsx to satisfy Vite Fast Refresh rules:
 * a module must export only hooks OR only non-hooks, not both.
 */

import { useContext } from 'react';
import { CartContext } from './cart-context';

const NOOP_CART = {
  cart: [] as import('./cart-context').CartItem[],
  addToCart: () => ({ success: false, error: 'CartProvider not mounted' }),
  addItem: () => ({ success: false, error: 'CartProvider not mounted' }),
  removeFromCart: () => {},
  updateQuantity: () => {},
  clearCart: () => {},
  cartTotal: 0,
  cartCount: 0,
};

export function useCart() {
  const context = useContext(CartContext);
  return context ?? NOOP_CART;
}
