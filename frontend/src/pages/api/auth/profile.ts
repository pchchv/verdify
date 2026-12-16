import type { APIRoute } from 'astro';
import { ACCESS_COOKIE, getCurrentUser } from '../../../lib/auth';

const internalUrl = process.env.INTERNAL_DIRECTUS_URL || import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';

export const PATCH: APIRoute = async ({ request, cookies }) => {
  const user = await getCurrentUser(cookies);
  const token = cookies.get(ACCESS_COOKIE)?.value;

  if (!user || !token) {
    return new Response(JSON.stringify({ error: 'Не авторизован' }), { status: 401 });
  }

  try {
    const body = await request.json();
    const payload: Record<string, string | null> = {
      first_name: String(body.first_name || '').trim() || null,
      last_name: String(body.last_name || '').trim() || null,
      phone: String(body.phone || '').trim() || null,
      default_address: String(body.default_address || '').trim() || null,
    };

    if (body.password && String(body.password).length >= 8) {
      payload.password = String(body.password);
    }

    const res = await fetch(`${internalUrl}/users/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ error: 'Ошибка обновления профиля' }), { status: 400 });
    }

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch {
    return new Response(JSON.stringify({ error: 'Ошибка сервера' }), { status: 500 });
  }
};
