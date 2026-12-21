import api from './api'

// Gemini calls can take a while on the free tier.
const AI_TIMEOUT = 120000

const aiService = {
  getStatus: async () => {
    const response = await api.get('/ai/status')
    return response.data
  },

  getAutoStatus: async () => {
    const response = await api.get('/ai/auto-status')
    return response.data
  },

  generateFromActivity: async () => {
    const response = await api.post('/ai/notes/auto', null, {
      timeout: AI_TIMEOUT,
    })
    return response.data
  },

  generateFromTopic: async ({ topic, subjectId, details }) => {
    const response = await api.post(
      '/ai/notes/topic',
      { topic, subjectId: subjectId || null, details: details || null },
      { timeout: AI_TIMEOUT }
    )
    return response.data
  },

  enhanceNote: async (noteId, instruction) => {
    const response = await api.post(
      `/ai/notes/${noteId}/enhance`,
      { instruction },
      { timeout: AI_TIMEOUT }
    )
    return response.data
  },
}

export default aiService
