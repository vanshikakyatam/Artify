/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BANNED_WORDS?: string;
  readonly VITE_IMAGE_MODERATION_API_KEY?: string;
  readonly VITE_IMAGE_MODERATION_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
