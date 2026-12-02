/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_BRAND_NAME?: string;
  readonly VITE_BRAND_TAGLINE?: string;
  readonly VITE_BRAND_MARK?: string;
  readonly VITE_BRAND_SLUG?: string;
  readonly VITE_BRAND_LOGO?: string;
  readonly VITE_VOC_PREFIX?: string;
  readonly VITE_BRAND_EMAIL_PLACEHOLDER?: string;
  readonly VITE_THEME_COLOR?: string;
  readonly VITE_BRAND_PHONE?: string;
  readonly VITE_BRAND_ADDRESS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
