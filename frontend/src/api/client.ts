import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.detail || err.message || '伺服器錯誤'
    return Promise.reject(new Error(msg))
  }
)

export default api
