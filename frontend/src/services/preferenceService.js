
import api from './api'

const preferenceService = {
  getPreferences: async () => {
    const response = await api.get('/preferences')
    return response.data
  },

  updateDailyGoal: async (dailyGoalMinutes) => {
    const response = await api.put('/preferences/daily-goal', {
      dailyGoalMinutes,
    })
    return response.data
  },
}

export default preferenceService
