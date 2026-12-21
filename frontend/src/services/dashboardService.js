
import api from './api'

const dashboardService = {
  getSummary: async () => {
    const response = await api.get('/dashboard/summary')
    return response.data
  },

  getSubjectStats: async () => {
    const response = await api.get('/dashboard/subjects')
    return response.data
  },

  getWeeklyStats: async () => {
    const response = await api.get('/dashboard/weekly')
    return response.data
  },

  getRecentSessions: async () => {
    const response = await api.get('/dashboard/recent-sessions')
    return response.data
  },

  getSubjects: async () => {
    const response = await api.get('/subjects')
    return response.data
  },
}

export default dashboardService
