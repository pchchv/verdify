import type { APIRoute } from 'astro';
import { readItem, updateItem } from '@directus/sdk';
import { getDirectusAdmin } from '../../../lib/directus';

export const POST: APIRoute = async ({ request }) => {
  const secret = request.headers.get('x-webhook-secret');
  const expectedSecret = process.env.DIRECTUS_SERVER_TOKEN || import.meta.env.DIRECTUS_SERVER_TOKEN;

  if (!secret || secret !== expectedSecret) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  try {
    const body = await request.json();
    const orderId = Number(body.order_id);
    if (!orderId) {
      return new Response(JSON.stringify({ error: 'Invalid order_id' }), { status: 400 });
    }

    const adminClient = getDirectusAdmin();
    const internalUrl = import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';

    const order = await adminClient.request(
      readItem('orders', orderId, {
        fields: ['id', 'status', 'user', 'items'],
      })
    );

    if (!order || order.status !== 'paid') {
      return new Response(JSON.stringify({ ignored: true }), { status: 200 });
    }

    const items = Array.isArray(order.items) ? order.items : [];

    // 1. Deduct stock for each product
    for (const item of items) {
      if (!item.product_id) continue;
      const product = await adminClient.request(
        readItem('products', item.product_id, { fields: ['id', 'stock'] })
      ).catch(() => null);

      if (product) {
        const nextStock = Math.max(0, Number(product.stock || 0) - Number(item.qty || 1));
        await adminClient.request(
          updateItem('products', item.product_id, { stock: nextStock })
        );
      }
    }

    // 2. Add unique product IDs to user.purchased_products without duplicates
    if (order.user) {
      const userId = typeof order.user === 'object' ? (order.user as { id: string }).id : String(order.user);
      const userRes = await fetch(`${internalUrl}/users/${userId}?fields=id,purchased_products.products_id`, {
        headers: { Authorization: `Bearer ${expectedSecret}` },
      });

      if (userRes.ok) {
        const { data: userData } = await userRes.json();
        const existingIds = new Set<string>(
          (userData.purchased_products || []).map((rel: { products_id: string }) => rel.products_id)
        );

        const newRelations: Array<{ products_id: string }> = [];
        for (const item of items) {
          if (item.product_id && !existingIds.has(item.product_id)) {
            existingIds.add(item.product_id);
            newRelations.push({ products_id: item.product_id });
          }
        }

        if (newRelations.length > 0) {
          await fetch(`${internalUrl}/users/${userId}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${expectedSecret}`,
            },
            body: JSON.stringify({
              purchased_products: { create: newRelations },
            }),
          });
        }
      }
    }

    return new Response(JSON.stringify({ processed: true, orderId }), { status: 200 });
  } catch (err) {
    console.error('Order paid webhook error:', err);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500 });
  }
};
