
import api from './api'

const getReport = async (startDate, endDate) => {
  const response = await api.get('/reports/summary', {
    params: {
      startDate,
      endDate,
    },
  })

  return response.data
}

const reportService = {
  getReport,
}

export default reportService
