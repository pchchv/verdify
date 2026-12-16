import { createDirectus, rest, staticToken } from '@directus/sdk';

export interface Category {
  id: string;
  title: string;
  slug: string;
  type: 'shop' | 'wiki';
}

export interface ProductSpec {
  key: string;
  value: string;
}

export interface Product {
  id: string;
  status: 'draft' | 'published' | 'archived';
  title: string;
  slug: string;
  price: number;
  old_price: number | null;
  sku: string;
  stock: number;
  description: string | null;
  specs: ProductSpec[] | null;
  category: Category | string | null;
  images?: Array<{ id: number; directus_files_id: string }>;
  related_articles?: Array<{ id: number; articles_id: Article }>;
}

export interface Article {
  id: string;
  status: 'draft' | 'published';
  title: string;
  slug: string;
  summary: string | null;
  content: string | null;
  cover: string | null;
  date_updated: string | null;
  category: Category | string | null;
  related_products?: Array<{ id: number; products_id: Product }>;
}

export interface OrderItem {
  product_id: string;
  title: string;
  price: number;
  qty: number;
  is_preorder: boolean;
}

export interface Order {
  id: number;
  status: 'pending' | 'paid' | 'shipped' | 'canceled';
  user: string | null;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  total_amount: number;
  items: OrderItem[];
  payment_method: 'manual' | 'gateway';
  payment_id: string | null;
  date_created: string;
}

export interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  phone: string | null;
  default_address: string | null;
}

export interface DirectusSchema {
  categories: Category[];
  products: Product[];
  articles: Article[];
  orders: Order[];
}

export function getInternalDirectusUrl(): string {
  return process.env.INTERNAL_DIRECTUS_URL || import.meta.env.INTERNAL_DIRECTUS_URL || 'http://127.0.0.1:8055';
}

export function getPublicDirectusUrl(): string {
  return process.env.PUBLIC_DIRECTUS_URL || import.meta.env.PUBLIC_DIRECTUS_URL || 'http://localhost:8055';
}

export const directusPublic = createDirectus<DirectusSchema>(getInternalDirectusUrl()).with(rest());

export function getDirectusAdmin() {
  const token = process.env.DIRECTUS_SERVER_TOKEN || import.meta.env.DIRECTUS_SERVER_TOKEN;
  if (!token) {
    throw new Error('DIRECTUS_SERVER_TOKEN is not configured');
  }
  return createDirectus<DirectusSchema>(getInternalDirectusUrl())
    .with(staticToken(token))
    .with(rest());
}

export function getAssetUrl(fileId: string | null | undefined, params?: string): string {
  if (!fileId) return '/placeholder-plant.svg';
  const query = params ? `?${params}` : '';
  return `${getPublicDirectusUrl()}/assets/${fileId}${query}`;
}
