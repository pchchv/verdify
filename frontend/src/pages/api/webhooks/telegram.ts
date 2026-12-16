import type { APIRoute } from 'astro';
import { readItem, updateItem } from '@directus/sdk';
import { getDirectusAdmin } from '../../../lib/directus';

export const POST: APIRoute = async ({ request }) => {
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN || import.meta.env.TELEGRAM_BOT_TOKEN;
    const allowedChatId = String(process.env.TELEGRAM_MANAGER_CHAT_ID || import.meta.env.TELEGRAM_MANAGER_CHAT_ID || '');
    const tgApi = 'https://telegram.org' + botToken;

    const update = await request.json();
    const callback = update.callback_query;

    if (!callback) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const incomingChatId = String(callback.message?.chat?.id || '');
    if (!allowedChatId || incomingChatId !== allowedChatId) {
      return new Response(JSON.stringify({ error: 'Forbidden chat' }), { status: 403 });
    }

    const dataStr = String(callback.data || '');
    if (dataStr.startsWith('pay_order:')) {
      const orderId = Number(dataStr.split(':')[1]);
      if (orderId) {
        const adminClient = getDirectusAdmin();
        const order = await adminClient.request(
          readItem('orders', orderId, { fields: ['id', 'status'] })
        ).catch(() => null);

        if (!order) {
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        if (order.status === 'paid') {
          await fetch(`${tgApi}/answerCallbackQuery`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              callback_query_id: callback.id,
              text: `Заказ #${orderId} уже был оплачен ранее.`,
            }),
          });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }

        await adminClient.request(
          updateItem('orders', orderId, { status: 'paid' })
        );

        await fetch(`${tgApi}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callback.id,
            text: `Оплата заказа #${orderId} подтверждена!`,
          }),
        });

        const originalText = callback.message?.text || `Заказ #${orderId}`;
        await fetch(`${tgApi}/editMessageText`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: incomingChatId,
            message_id: callback.message.message_id,
            text: `${originalText}\n\n✅ <b>ОПЛАЧЕНО</b>`,
            parse_mode: 'HTML',
          }),
        });
      }
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (err) {
    console.error('Telegram webhook error:', err);
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }
};
