/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Deployed backend base URL (e.g. https://your-api.example.com/api). Optional. */
  readonly VITE_API_BASE?: string
  /** Google OAuth client id for "Continue with Google". Optional. */
  readonly VITE_GOOGLE_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.svg' {
  import React from 'react'
  export const ReactComponent: React.FC<React.SVGProps<SVGSVGElement>>
  const src: string
  export default src
}
