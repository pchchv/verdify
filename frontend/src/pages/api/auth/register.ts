import type { APIRoute } from 'astro';
import { setAuthCookies } from '../../../lib/auth';

const internalUrl = process.env.INTERNAL_DIRECTUS_URL || import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const first_name = String(body.first_name || '').trim();
    const phone = String(body.phone || '').trim();

    if (!email || !password || password.length < 8) {
      return new Response(
        JSON.stringify({ error: 'Укажите корректный email и пароль (минимум 8 символов)' }),
        { status: 400 }
      );
    }

    const serverToken = process.env.DIRECTUS_SERVER_TOKEN || import.meta.env.DIRECTUS_SERVER_TOKEN;
    const customerRoleId = process.env.DIRECTUS_CUSTOMER_ROLE_ID || import.meta.env.DIRECTUS_CUSTOMER_ROLE_ID;

    // 1. Create user with Customer role via admin token
    const createRes = await fetch(`${internalUrl}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serverToken}`,
      },
      body: JSON.stringify({
        email,
        password,
        first_name: first_name || null,
        phone: phone || null,
        role: customerRoleId,
        status: 'active',
      }),
    });

    if (!createRes.ok) {
      const errData = await createRes.json();
      const msg = errData?.errors?.[0]?.message || '';
      if (msg.includes('unique')) {
        return new Response(JSON.stringify({ error: 'Пользователь с таким email уже зарегистрирован' }), {
          status: 409,
        });
      }
      return new Response(JSON.stringify({ error: 'Не удалось создать аккаунт' }), { status: 400 });
    }

    // 2. Auto-login newly created customer
    const loginRes = await fetch(`${internalUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, mode: 'json' }),
    });

    const loginData = await loginRes.json();
    if (loginRes.ok && loginData?.data) {
      setAuthCookies(cookies, loginData.data.access_token, loginData.data.refresh_token, loginData.data.expires);
    }

    return new Response(JSON.stringify({ success: true }), { status: 201 });
  } catch {
    return new Response(JSON.stringify({ error: 'Ошибка сервера при регистрации' }), { status: 500 });
  }
};
