
import api from './api'

const activityAnalyticsService = {
  getAnalytics: async (startDate, endDate) => {
    const response = await api.get('/activity-logs/analytics', {
      params: {
        startDate,
        endDate,
      },
    })

    return response.data
  },
}

export default activityAnalyticsService
