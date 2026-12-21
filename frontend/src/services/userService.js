
import api from './api'

const userService = {
  getProfile: async () => {
    const response = await api.get('/users/me')
    return response.data
  },

  updateProfile: async (profileData) => {
    const response = await api.put('/users/me', profileData)
    return response.data
  },
}

export default userService
