/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_DIRECTUS_URL: string;
  readonly INTERNAL_DIRECTUS_URL: string;
  readonly DIRECTUS_SERVER_TOKEN: string;
  readonly DIRECTUS_CUSTOMER_ROLE_ID: string;
  readonly TELEGRAM_BOT_TOKEN: string;
  readonly TELEGRAM_MANAGER_CHAT_ID: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
