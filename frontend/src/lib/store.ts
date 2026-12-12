import { atom, map } from 'nanostores';

export interface ClientUser {
  id: string;
  email: string;
  first_name: string | null;
  purchasedProductIds: string[];
}

export interface CartItem {
  product_id: string;
  slug: string;
  title: string;
  price: number;
  qty: number;
  stock: number;
  image: string | null;
}

// Auth modal state ('closed' | 'login' | 'register')
export const $authModalMode = atom<'closed' | 'login' | 'register'>('closed');

// Current authenticated user on client
export const $currentUser = atom<ClientUser | null>(null);

// Cart drawer open state
export const $isCartOpen = atom<boolean>(false);

// Cart items map keyed by product_id
export const $cartItems = map<Record<string, CartItem>>({});

const CART_STORAGE_KEY = 'verdify_cart_v1';

// Hydrate cart from localStorage on client
if (typeof window !== 'undefined') {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (saved) {
      $cartItems.set(JSON.parse(saved));
    }
  } catch {
    // Ignore storage errors
  }

  $cartItems.subscribe((items) => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  });
}

export function addToCart(item: Omit<CartItem, 'qty'>, qty: number = 1) {
  const current = $cartItems.get();
  const existing = current[item.product_id];
  const nextQty = existing ? existing.qty + qty : qty;

  $cartItems.setKey(item.product_id, {
    ...item,
    qty: nextQty,
  });
}

export function updateCartQty(productId: string, qty: number) {
  const current = { ...$cartItems.get() };
  if (qty <= 0) {
    delete current[productId];
    $cartItems.set(current);
  } else if (current[productId]) {
    $cartItems.setKey(productId, { ...current[productId], qty });
  }
}

export function clearCart() {
  $cartItems.set({});
}
