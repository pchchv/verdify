import type { APIRoute } from 'astro';
import { updateItem } from '@directus/sdk';
import { getDirectusAdmin } from '../../../lib/directus';

export const POST: APIRoute = async ({ request }) => {
  try {
    const update = await request.json();
    const callback = update.callback_query;

    if (!callback) {
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    const botToken = import.meta.env.TELEGRAM_BOT_TOKEN;
    const allowedChatId = String(import.meta.env.TELEGRAM_MANAGER_CHAT_ID || '');
    const incomingChatId = String(callback.message?.chat?.id || '');

    // Verify request originates from authorized manager chat
    if (!allowedChatId || incomingChatId !== allowedChatId) {
      return new Response(JSON.stringify({ error: 'Forbidden chat' }), { status: 403 });
    }

    const dataStr = String(callback.data || '');
    if (dataStr.startsWith('pay_order:')) {
      const orderId = Number(dataStr.split(':')[1]);
      if (orderId) {
        const adminClient = getDirectusAdmin();
        await adminClient.request(
          updateItem('orders', orderId, { status: 'paid' })
        );

        // Acknowledge button press and update message text in Telegram
        await fetch(`https://telegram.org{botToken}/answerCallbackQuery`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            callback_query_id: callback.id,
            text: `Оплата заказа #${orderId} подтверждена!`,
          }),
        });

        const originalText = callback.message?.text || `Заказ #${orderId}`;
        await fetch(`https://telegram.org{botToken}/editMessageText`, {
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
