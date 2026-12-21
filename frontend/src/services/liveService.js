import api from './api'

const liveService = {
  getCurrent: async () => {
    const response = await api.get('/live/current')
    return response.data
  },
}

export default liveService
