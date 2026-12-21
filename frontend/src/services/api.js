
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

// Expired or invalid token: go back to sign in instead of failing on every page.
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !error.config.url.startsWith('/auth/')
      && localStorage.getItem('accessToken')) {
    localStorage.removeItem('accessToken')
    window.location.assign('/login')
  }
  return Promise.reject(error)
})

export default api
