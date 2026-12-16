import type { APIRoute } from 'astro';
import { clearAuthCookies, REFRESH_COOKIE } from '../../../lib/auth';

const internalUrl = process.env.INTERNAL_DIRECTUS_URL || import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';

export const POST: APIRoute = async ({ cookies, redirect }) => {
  const refreshToken = cookies.get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    await fetch(`${internalUrl}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    }).catch(() => {});
  }

  clearAuthCookies(cookies);
  return redirect('/');
};
