
import api from './api'

const noteService = {
  getAll: async () => {
    const response = await api.get('/notes')
    return response.data
  },

  getBySubject: async (subjectId) => {
    const response = await api.get(`/notes/subject/${subjectId}`)
    return response.data
  },

  getById: async (noteId) => {
    const response = await api.get(`/notes/${noteId}`)
    return response.data
  },

  search: async (keyword) => {
    const response = await api.get('/notes/search', {
      params: { keyword },
    })
    return response.data
  },

  create: async (subjectId, noteData) => {
    const response = await api.post(
      `/notes/subject/${subjectId}`,
      noteData
    )
    return response.data
  },

  update: async (noteId, noteData) => {
    const response = await api.put(`/notes/${noteId}`, noteData)
    return response.data
  },

  delete: async (noteId) => {
    const response = await api.delete(`/notes/${noteId}`)
    return response.data
  },
}

export default noteService
