
import api from './api'

const sessionService = {
  start: async (subjectId) => {
    const response = await api.post('/sessions/start', { subjectId })
    return response.data
  },

  pause: async (sessionId) => {
    const response = await api.put(`/sessions/${sessionId}/pause`)
    return response.data
  },

  resume: async (sessionId) => {
    const response = await api.put(`/sessions/${sessionId}/resume`)
    return response.data
  },

  stop: async (sessionId) => {
    const response = await api.put(`/sessions/${sessionId}/stop`)
    return response.data
  },

  getActive: async () => {
    const response = await api.get('/sessions/active')
    return response.data
  },

  getHistory: async () => {
    const response = await api.get('/sessions/history')
    return response.data
  },
}

export default sessionService
