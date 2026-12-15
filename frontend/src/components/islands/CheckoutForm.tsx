import { useState } from 'preact/hooks';
import { useStore } from '@nanostores/preact';
import { $cartItems, $authModalMode, clearCart } from '../../lib/store';
import { CheckCircle2, Clock } from 'lucide-preact';

interface Props {
  initialProfile: {
    id: string;
    fullName: string;
    phone: string;
    address: string;
  } | null;
}

export default function CheckoutForm({ initialProfile }: Props) {
  const itemsMap = useStore($cartItems);
  const items = Object.values(itemsMap);

  const [customerName, setCustomerName] = useState(initialProfile?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(initialProfile?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(initialProfile?.address || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  if (createdOrderId) {
    return (
      <div class="rounded-3xl bg-white p-8 sm:p-12 text-center border border-verdify-green-100 shadow-xs max-w-xl mx-auto">
        <CheckCircle2 class="w-14 h-14 text-verdify-green-700 mx-auto mb-4" />
        <h2 class="font-serif text-3xl font-bold text-verdify-green-900">
          Заказ #{createdOrderId} оформлен!
        </h2>
        <p class="mt-3 text-gray-600 text-sm leading-relaxed">
          Менеджер уже получил ваш заказ и скоро свяжется с вами в мессенджере или по телефону для подтверждения деталей и оплаты.
        </p>
        <div class="mt-8 flex flex-wrap justify-center gap-4">
          {initialProfile ? (
            <a
              href="/account"
              class="px-6 py-3 rounded-full bg-verdify-green-700 text-white text-sm font-medium hover:bg-verdify-green-800 transition-colors"
            >
              Перейти в личный кабинет
            </a>
          ) : (
            <a
              href="/catalog"
              class="px-6 py-3 rounded-full bg-verdify-green-700 text-white text-sm font-medium hover:bg-verdify-green-800 transition-colors"
            >
              Вернуться в каталог
            </a>
          )}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div class="rounded-3xl bg-white p-10 text-center border border-verdify-green-100 max-w-xl mx-auto">
        <p class="text-gray-500">Ваша корзина пуста.</p>
        <a
          href="/catalog"
          class="mt-4 inline-block px-6 py-3 rounded-full bg-verdify-green-700 text-white text-sm font-medium hover:bg-verdify-green-800 transition-colors"
        >
          Выбрать растения
        </a>
      </div>
    );
  }

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: customerPhone,
          delivery_address: deliveryAddress,
          items: items.map((i) => ({ product_id: i.product_id, qty: i.qty })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Не удалось оформить заказ');
        setLoading(false);
        return;
      }

      clearCart();
      setCreatedOrderId(data.orderId);
    } catch {
      setError('Ошибка соединения с сервером');
      setLoading(false);
    }
  }

  return (
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-verdify-green-100 shadow-xs">
        <h2 class="font-serif text-2xl font-bold text-verdify-green-900 mb-2">Данные получателя</h2>

        {!initialProfile && (
          <div class="mb-6 rounded-2xl bg-verdify-green-50 p-4 text-sm text-verdify-green-800 flex items-center justify-between gap-4">
            <span>Войдите в аккаунт, чтобы сохранить историю покупок в вашей коллекции.</span>
            <button
              type="button"
              onClick={() => $authModalMode.set('login')}
              class="shrink-0 font-semibold text-verdify-gold-700 underline cursor-pointer"
            >
              Войти
            </button>
          </div>
        )}

        {error && (
          <div class="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-verdify-green-900 mb-1">ФИО получателя *</label>
            <input
              type="text"
              required
              value={customerName}
              onInput={(e) => setCustomerName((e.target as HTMLInputElement).value)}
              placeholder="Иванова Анна Сергеевна"
              class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-verdify-green-900 mb-1">Телефон *</label>
            <input
              type="tel"
              required
              value={customerPhone}
              onInput={(e) => setCustomerPhone((e.target as HTMLInputElement).value)}
              placeholder="+7 (999) 000-00-00"
              class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="block text-sm font-medium text-verdify-green-900 mb-1">Адрес доставки или ПВЗ *</label>
            <textarea
              required
              rows={3}
              value={deliveryAddress}
              onInput={(e) => setDeliveryAddress((e.target as HTMLTextAreaElement).value)}
              placeholder="Город, улица, дом, квартира или удобный пункт выдачи"
              class="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:border-verdify-green-500 focus:outline-none"
            />
          </div>

          <div class="rounded-2xl bg-verdify-gold-100/60 border border-verdify-gold-300 p-4 text-xs text-verdify-green-900">
            <strong>Способ оплаты:</strong> После оформления заказа менеджер свяжется с вами, подтвердит наличие/сроки доставки и отправит реквизиты для оплаты.
          </div>

          <button
            type="submit"
            disabled={loading}
            class="w-full rounded-full bg-verdify-green-700 py-3.5 text-sm font-medium text-white hover:bg-verdify-green-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Оформляем заказ...' : `Подтвердить заказ на ${totalAmount} ₽`}
          </button>
        </form>
      </div>

      <div class="lg:col-span-5">
        <div class="bg-white rounded-3xl p-6 sm:p-8 border border-verdify-green-100 shadow-xs">
          <h2 class="font-serif text-xl font-bold text-verdify-green-900 mb-4">Состав заказа</h2>
          <ul class="divide-y divide-gray-100">
            {items.map((item) => {
              const isPreorder = item.stock <= 0 || item.qty > item.stock;
              return (
                <li class="py-3 flex justify-between gap-4 text-sm">
                  <div>
                    <div class="font-medium text-verdify-green-900">{item.title}</div>
                    <div class="text-xs text-gray-500">{item.qty} шт. × {item.price} ₽</div>
                    {isPreorder && (
                      <div class="inline-flex items-center gap-1 text-xs text-amber-700 mt-1">
                        <Clock class="w-3 h-3" />
                        <span>Предзаказ</span>
                      </div>
                    )}
                  </div>
                  <div class="font-semibold text-verdify-green-900 shrink-0">
                    {item.price * item.qty} ₽
                  </div>
                </li>
              );
            })}
          </ul>

          <div class="mt-4 pt-4 border-t border-verdify-green-100 flex justify-between items-center text-lg font-bold text-verdify-green-900">
            <span>Итого к оплате</span>
            <span>{totalAmount} ₽</span>
          </div>
        </div>
      </div>
    </div>
  );
}
