import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    google?: any
  }
}

// Load the Google Identity Services (GIS) script once.
let scriptLoaded = false
const loadScript = () =>
  new Promise<void>((resolve, reject) => {
    if (scriptLoaded) return resolve()
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true
    s.onload = () => {
      scriptLoaded = true
      resolve()
    }
    s.onerror = () => reject(new Error('Failed to load Google Identity Services'))
    document.head.appendChild(s)
  })

/**
 * Renders a real "Sign in with Google" button into `ref` when
 * VITE_GOOGLE_CLIENT_ID is set, and hands the returned ID token to
 * `onToken`. When no client id is configured, `configured` is false so
 * the caller can fall back to a placeholder / error state.
 */
export function useGoogleSignIn(onToken: (idToken: string) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

  useEffect(() => {
    if (!clientId || !ref.current) return
    let cancelled = false
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google?.accounts?.id) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp: any) => onToken(resp.credential),
          auto_select: false,
        })
        window.google.accounts.id.renderButton(ref.current, {
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: '240',
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId])

  return { ref, configured: Boolean(clientId) }
}
