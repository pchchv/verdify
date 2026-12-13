import { useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { $currentUser, $isCartOpen, addToCart } from '../../lib/store';
import { ShoppingBag, Check, Clock, Sparkles } from 'lucide-preact';

interface Props {
  product: {
    id: string;
    slug: string;
    title: string;
    price: number;
    stock: number;
    image: string | null;
  };
  compact?: boolean;
}

export default function AddToCartBtn({ product, compact = false }: Props) {
  const user = useStore($currentUser);
  const [added, setAdded] = useState(false);

  const isPurchased = Boolean(user?.purchasedProductIds?.includes(product.id));
  const isPreorder = Number(product.stock) <= 0;

  function handleAdd(e: Event) {
    e.preventDefault();
    e.stopPropagation();

    addToCart(
      {
        product_id: product.id,
        slug: product.slug,
        title: product.title,
        price: Number(product.price),
        stock: Number(product.stock),
        image: product.image,
      },
      1
    );

    setAdded(true);
    $isCartOpen.set(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div class="flex flex-col gap-2">
      {isPurchased && (
        <div class="inline-flex items-center gap-1.5 text-xs font-medium text-verdify-gold-700 bg-verdify-gold-100 px-2.5 py-1 rounded-full w-fit">
          <Sparkles class="w-3.5 h-3.5 text-verdify-gold-600" />
          <span>Вы уже покупали этот товар</span>
        </div>
      )}

      {isPreorder && !compact && (
        <div class="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          <Clock class="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Растение временно закончилось на складе, но доступно по <strong>предзаказу</strong> — доставим из следующей поставки.
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={handleAdd}
        class={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all cursor-pointer ${
          compact ? 'px-4 py-2 text-xs' : 'px-6 py-3.5 text-sm w-full sm:w-auto'
        } ${
          added
            ? 'bg-emerald-600 text-white'
            : isPreorder
              ? 'bg-verdify-gold-500 text-verdify-green-900 hover:bg-verdify-gold-600'
              : 'bg-verdify-green-700 text-white hover:bg-verdify-green-800'
        }`}
      >
        {added ? (
          <>
            <Check class="w-4 h-4" />
            <span>В корзине</span>
          </>
        ) : (
          <>
            <ShoppingBag class="w-4 h-4" />
            <span>{isPreorder ? 'Оформить предзаказ' : 'В корзину'}</span>
          </>
        )}
      </button>
    </div>
  );
}
