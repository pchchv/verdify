import { useStore } from '@nanostores/preact';
import { $cartItems, $isCartOpen, updateCartQty } from '../../lib/store';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-preact';

interface Props {
  publicDirectusUrl: string;
}

export default function CartDrawer({ publicDirectusUrl }: Props) {
  const isOpen = useStore($isCartOpen);
  const itemsMap = useStore($cartItems);

  if (!isOpen) return null;

  const items = Object.values(itemsMap);
  const totalAmount = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  function getImg(fileId: string | null) {
    if (!fileId) return '/placeholder-plant.svg';
    return `${publicDirectusUrl}/assets/${fileId}?width=160&height=160&fit=cover`;
  }

  return (
    <div class="fixed inset-0 z-50 flex justify-end bg-verdify-green-900/50 backdrop-blur-xs">
      <div class="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between">
        <div class="p-6 border-b border-verdify-green-100 flex items-center justify-between">
          <div class="flex items-center gap-2">
            <ShoppingBag class="w-5 h-5 text-verdify-gold-600" />
            <h2 class="font-serif text-xl font-bold text-verdify-green-900">Ваша корзина</h2>
          </div>
          <button
            type="button"
            onClick={() => $isCartOpen.set(false)}
            class="text-gray-400 hover:text-verdify-green-800 transition-colors cursor-pointer"
            aria-label="Закрыть корзину"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div class="text-center py-16">
              <p class="text-gray-500 text-sm">В корзине пока нет растений.</p>
              <a
                href="/catalog"
                onClick={() => $isCartOpen.set(false)}
                class="mt-4 inline-block px-6 py-2.5 rounded-full bg-verdify-green-700 text-white text-sm font-medium hover:bg-verdify-green-800 transition-colors"
              >
                Перейти в каталог
              </a>
            </div>
          ) : (
            items.map((item) => {
              const isPreorder = item.stock <= 0 || item.qty > item.stock;
              return (
                <div class="flex gap-4 p-3 rounded-2xl bg-verdify-cream border border-verdify-green-100">
                  <img
                    src={getImg(item.image)}
                    alt={item.title}
                    class="w-20 h-20 rounded-xl object-cover bg-verdify-green-50 shrink-0"
                  />
                  <div class="flex-1 min-w-0">
                    <a
                      href={`/catalog/${item.slug}`}
                      class="font-medium text-verdify-green-900 text-sm hover:text-verdify-gold-600 block truncate"
                    >
                      {item.title}
                    </a>
                    <div class="text-sm font-bold text-verdify-green-800 mt-0.5">
                      {item.price} ₽
                    </div>
                    {isPreorder && (
                      <span class="inline-block mt-1 text-[11px] font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                        Предзаказ
                      </span>
                    )}

                    <div class="mt-2 flex items-center justify-between">
                      <div class="inline-flex items-center rounded-full border border-gray-200 bg-white">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product_id, item.qty - 1)}
                          class="p-1.5 text-gray-600 hover:text-verdify-green-900 cursor-pointer"
                          aria-label="Уменьшить"
                        >
                          <Minus class="w-3.5 h-3.5" />
                        </button>
                        <span class="px-2.5 text-xs font-semibold text-verdify-green-900">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.product_id, item.qty + 1)}
                          class="p-1.5 text-gray-600 hover:text-verdify-green-900 cursor-pointer"
                          aria-label="Увеличить"
                        >
                          <Plus class="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateCartQty(item.product_id, 0)}
                        class="text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
                        aria-label="Удалить"
                      >
                        <Trash2 class="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <div class="p-6 border-t border-verdify-green-100 bg-verdify-cream">
            <div class="flex items-center justify-between text-base font-bold text-verdify-green-900 mb-4">
              <span>Итого:</span>
              <span>{totalAmount} ₽</span>
            </div>
            <a
              href="/checkout"
              onClick={() => $isCartOpen.set(false)}
              class="block w-full text-center py-3.5 rounded-full bg-verdify-green-700 text-white text-sm font-medium hover:bg-verdify-green-800 transition-colors shadow-xs"
            >
              Оформить заказ
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
