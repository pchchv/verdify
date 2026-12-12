import type { AstroCookies } from 'astro';
import { createDirectus, rest, staticToken, readMe } from '@directus/sdk';
import type { Order, Product } from './directus';

const internalUrl = import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';
const isProd = import.meta.env.PROD;

export const ACCESS_COOKIE = 'verdify_access_token';
export const REFRESH_COOKIE = 'verdify_refresh_token';

export interface CustomerSessionData {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  default_address: string | null;
  orders: Order[];
  purchased_products: Array<{ id: number; products_id: Product }>;
}

export function setAuthCookies(
  cookies: AstroCookies,
  accessToken: string,
  refreshToken: string,
  expiresMs: number = 900_000
) {
  const maxAgeAccess = Math.max(60, Math.floor(expiresMs / 1000));
  cookies.set(ACCESS_COOKIE, accessToken, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: maxAgeAccess,
  });

  cookies.set(REFRESH_COOKIE, refreshToken, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
}

export function clearAuthCookies(cookies: AstroCookies) {
  cookies.delete(ACCESS_COOKIE, { path: '/' });
  cookies.delete(REFRESH_COOKIE, { path: '/' });
}

// Refresh expired access_token using refresh_token
async function refreshSession(cookies: AstroCookies): Promise<string | null> {
  const refreshToken = cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${internalUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken, mode: 'json' }),
    });

    if (!res.ok) {
      clearAuthCookies(cookies);
      return null;
    }

    const { data } = await res.json();
    if (data?.access_token && data?.refresh_token) {
      setAuthCookies(cookies, data.access_token, data.refresh_token, data.expires);
      return data.access_token;
    }
    return null;
  } catch {
    return null;
  }
}

// Get current authenticated user with orders and purchased products
export async function getCurrentUser(cookies: AstroCookies): Promise<CustomerSessionData | null> {
  let token = cookies.get(ACCESS_COOKIE)?.value || null;

  if (!token) {
    token = await refreshSession(cookies);
  }
  if (!token) return null;

  try {
    const client = createDirectus(internalUrl).with(staticToken(token)).with(rest());
    const user = await client.request(
      readMe({
        fields: [
          'id',
          'email',
          'first_name',
          'last_name',
          'phone',
          'default_address',
          {
            orders: ['id', 'status', 'total_amount', 'items', 'date_created', 'delivery_address'],
          },
          {
            purchased_products: [
              'id',
              {
                products_id: ['id', 'title', 'slug', 'price', 'images.directus_files_id'],
              },
            ],
          },
        ],
      })
    );

    return user as unknown as CustomerSessionData;
  } catch {
    // Retry once if access token just expired
    const newToken = await refreshSession(cookies);
    if (!newToken) return null;

    try {
      const retryClient = createDirectus(internalUrl).with(staticToken(newToken)).with(rest());
      const user = await retryClient.request(
        readMe({
          fields: [
            'id',
            'email',
            'first_name',
            'last_name',
            'phone',
            'default_address',
            {
              orders: ['id', 'status', 'total_amount', 'items', 'date_created', 'delivery_address'],
            },
            {
              purchased_products: [
                'id',
                {
                  products_id: ['id', 'title', 'slug', 'price', 'images.directus_files_id'],
                },
              ],
            },
          ],
        })
      );
      return user as unknown as CustomerSessionData;
    } catch {
      clearAuthCookies(cookies);
      return null;
    }
  }
}
