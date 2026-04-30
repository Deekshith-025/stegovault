// FILE: frontend/src/api/client.js
import axios from 'axios'

const BASE = '/api'

const http = axios.create({ baseURL: BASE })

// ── Auth API ──────────────────────────────────────────────────────────────────
export const authAPI = {
  register: async (username, email, password) => {
    const { data } = await http.post('/auth/register', { username, email, password })
    return data
  },
  login: async (username, password) => {
    const { data } = await http.post('/auth/login', { username, password })
    return data
  },
  me: async (token) => {
    const { data } = await http.get('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
    return data
  },
}

// ── Encode API ────────────────────────────────────────────────────────────────
export const encodeAPI = {
  encode: async (token, { coverImage, password, secretText, secretFile }) => {
    const form = new FormData()
    form.append('cover_image', coverImage)
    form.append('password', password)
    if (secretText !== undefined && secretText !== null) form.append('secret_text', secretText)
    if (secretFile) form.append('secret_file', secretFile)
    const { data } = await http.post('/encode', form, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
    })
    return data
  },
}

// ── Decode API ────────────────────────────────────────────────────────────────
export const decodeAPI = {
  decode: async (token, { stegoImage, password }) => {
    const form = new FormData()
    form.append('stego_image', stegoImage)
    form.append('password', password)
    const { data } = await http.post('/decode', form, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
    })
    return data
  },
}

// ── Jobs API ──────────────────────────────────────────────────────────────────
export const jobsAPI = {
  list: async (token) => {
    const { data } = await http.get('/jobs', { headers: { Authorization: `Bearer ${token}` } })
    return data
  },
  get: async (token, jobId) => {
    const { data } = await http.get(`/jobs/${jobId}`, { headers: { Authorization: `Bearer ${token}` } })
    return data
  },
  clear: async (token) => {
    await http.delete('/jobs', { headers: { Authorization: `Bearer ${token}` } })
  },
}

// ── Download URL helper ───────────────────────────────────────────────────────
export const downloadURL = (artifactId) => `${BASE}/download/${artifactId}`

export default http
