import { useStore } from '@nanostores/preact';
import { $cartItems, $isCartOpen } from '../../lib/store';
import { ShoppingBag } from 'lucide-preact';

export default function HeaderCartBtn() {
  const items = useStore($cartItems);
  const totalCount = Object.values(items).reduce((sum, item) => sum + item.qty, 0);

  return (
    <button
      type="button"
      onClick={() => $isCartOpen.set(true)}
      class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-verdify-green-700 text-white text-sm font-medium hover:bg-verdify-green-800 transition-colors border border-verdify-gold-500/30 cursor-pointer"
    >
      <ShoppingBag class="w-4 h-4 text-verdify-gold-500" />
      <span>Корзина</span>
      {totalCount > 0 && (
        <span class="ml-0.5 px-2 py-0.5 text-xs font-bold rounded-full bg-verdify-gold-500 text-verdify-green-900">
          {totalCount}
        </span>
      )}
    </button>
  );
}
