import type { APIRoute } from 'astro';
import { updateItem } from '@directus/sdk';
import { getDirectusAdmin } from '../../../lib/directus';

export const POST: APIRoute = async ({ request }) => {
  try {
    const payload = await request.json();
    // Placeholder: adapt signature verification and order ID extraction to your chosen payment gateway
    const orderId = Number(payload.order_id);
    const paymentId = String(payload.payment_id || '');
    const status = String(payload.status || '');

    if (orderId && status === 'succeeded') {
      const adminClient = getDirectusAdmin();
      await adminClient.request(
        updateItem('orders', orderId, {
          status: 'paid',
          payment_method: 'gateway',
          payment_id: paymentId || null,
        })
      );
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid webhook payload' }), { status: 400 });
  }
};
