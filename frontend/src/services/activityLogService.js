
import api from './api'

const activityLogService = {
  getAll: async () => {
    const response = await api.get('/activity-logs')
    return response.data
  },

  assignSubject: async (activityId, subjectId) => {
    const response = await api.put(
      `/activity-logs/${activityId}/subject`,
      { subjectId }
    )
    return response.data
  },

  acceptSuggestion: async (activityId) => {
    const response = await api.post(
      `/activity-logs/${activityId}/suggestion/accept`
    )
    return response.data
  },

  rejectSuggestion: async (activityId) => {
    const response = await api.post(
      `/activity-logs/${activityId}/suggestion/reject`
    )
    return response.data
  },
}

export default activityLogService
