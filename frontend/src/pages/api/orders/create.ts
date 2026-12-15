import type { APIRoute } from 'astro';
import { readItems, createItem } from '@directus/sdk';
import { getDirectusAdmin, type OrderItem } from '../../../lib/directus';
import { getCurrentUser } from '../../../lib/auth';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const customerName = String(body.customer_name || '').trim();
    const customerPhone = String(body.customer_phone || '').trim();
    const deliveryAddress = String(body.delivery_address || '').trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !deliveryAddress || rawItems.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Заполните все обязательные поля и добавьте товары в корзину' }),
        { status: 400 }
      );
    }

    const user = await getCurrentUser(cookies);
    const adminClient = getDirectusAdmin();

    // Fetch actual product prices and stock from Directus to prevent client-side tampering
    const productIds = rawItems.map((i: { product_id: string }) => i.product_id).filter(Boolean);
    const dbProducts = await adminClient.request(
      readItems('products', {
        filter: { id: { _in: productIds }, status: { _eq: 'published' } },
        fields: ['id', 'title', 'price', 'stock'],
      })
    );

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    const verifiedItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const raw of rawItems) {
      const product = productMap.get(raw.product_id);
      const qty = Math.max(1, Math.floor(Number(raw.qty) || 1));
      if (!product) continue;

      const unitPrice = Number(product.price);
      const isPreorder = Number(product.stock) < qty;

      verifiedItems.push({
        product_id: product.id,
        title: product.title,
        price: unitPrice,
        qty,
        is_preorder: isPreorder,
      });

      totalAmount += unitPrice * qty;
    }

    if (verifiedItems.length === 0) {
      return new Response(JSON.stringify({ error: 'Выбранные товары недоступны' }), { status: 400 });
    }

    const createdOrder = await adminClient.request(
      createItem('orders', {
        status: 'pending',
        user: user ? user.id : null,
        customer_name: customerName,
        customer_phone: customerPhone,
        delivery_address: deliveryAddress,
        total_amount: totalAmount,
        items: verifiedItems,
        payment_method: 'manual',
      })
    );

    return new Response(JSON.stringify({ success: true, orderId: createdOrder.id }), { status: 201 });
  } catch (err) {
    console.error('Order creation error:', err);
    return new Response(JSON.stringify({ error: 'Ошибка сервера при создании заказа' }), { status: 500 });
  }
};
