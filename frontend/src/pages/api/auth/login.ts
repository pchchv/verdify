import type { APIRoute } from 'astro';
import { setAuthCookies } from '../../../lib/auth';

const internalUrl = process.env.INTERNAL_DIRECTUS_URL || import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return new Response(JSON.stringify({ error: 'Введите email и пароль' }), { status: 400 });
    }

    const res = await fetch(`${internalUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, mode: 'json' }),
    });

    const data = await res.json();

    if (!res.ok) {
      return new Response(JSON.stringify({ error: 'Неверный email или пароль' }), { status: 401 });
    }

    setAuthCookies(cookies, data.data.access_token, data.data.refresh_token, data.data.expires);

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch {
    return new Response(JSON.stringify({ error: 'Ошибка сервера при входе' }), { status: 500 });
  }
};
