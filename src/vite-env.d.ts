/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set to "1" by the still-frame test build: frames are drawn on demand. */
  readonly VITE_STILL?: string;
}
