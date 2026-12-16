import type { AstroCookies } from 'astro';
import { createDirectus, rest, staticToken, readMe } from '@directus/sdk';
import type { Order, Product } from './directus';

const internalUrl = process.env.INTERNAL_DIRECTUS_URL || import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';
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
    maxAge: 60 * 60 * 24 * 14,
  });
}

export function clearAuthCookies(cookies: AstroCookies) {
  cookies.delete(ACCESS_COOKIE, { path: '/' });
  cookies.delete(REFRESH_COOKIE, { path: '/' });
}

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

async function fetchUserPurchasedProducts(userId: string): Promise<Array<{ id: number; products_id: Product }>> {
  const serverToken = process.env.DIRECTUS_SERVER_TOKEN || import.meta.env.DIRECTUS_SERVER_TOKEN;
  if (!serverToken) return [];

  try {
    const url = `${internalUrl}/items/user_purchased_products?filter[directus_users_id][_eq]=${userId}&fields=id,products_id.id,products_id.title,products_id.slug,products_id.price,products_id.images.directus_files_id`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${serverToken}` },
    });
    if (!res.ok) return [];
    const { data } = await res.json();
    return (data || []).filter((item: { products_id: Product | null }) => Boolean(item.products_id));
  } catch {
    return [];
  }
}

export async function getCurrentUser(cookies: AstroCookies): Promise<CustomerSessionData | null> {
  let token = cookies.get(ACCESS_COOKIE)?.value || null;

  if (!token) {
    token = await refreshSession(cookies);
  }
  if (!token) return null;

  const fetchProfile = async (accessToken: string) => {
    const client = createDirectus(internalUrl).with(staticToken(accessToken)).with(rest());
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
        ],
      })
    );

    const purchased_products = await fetchUserPurchasedProducts(user.id);
    return {
      ...(user as unknown as Omit<CustomerSessionData, 'purchased_products'>),
      purchased_products,
    };
  };

  try {
    return await fetchProfile(token);
  } catch {
    const newToken = await refreshSession(cookies);
    if (!newToken) return null;

    try {
      return await fetchProfile(newToken);
    } catch {
      clearAuthCookies(cookies);
      return null;
    }
  }
}
