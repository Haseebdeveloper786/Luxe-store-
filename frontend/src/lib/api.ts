import axios from 'axios'

// In dev, requests go to "/api" and are proxied to the backend by Vite.
// In production, set VITE_API_BASE to the deployed backend URL, e.g.
//   .env.production:  VITE_API_BASE=https://your-api.onrender.com/api
// Fallback "/api" keeps local dev + same-origin production (reverse proxy) working.
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api'

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Add Authorization header from localStorage token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      if (window.location.pathname !== '/login') {
        localStorage.setItem('redirectAfterLogin', window.location.pathname)
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api
