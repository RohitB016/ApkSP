
import { useCallback, useEffect, useState } from 'react'
import reportService from '../services/reportService'

const useReports = (startDate, endDate) => {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReport = useCallback(async () => {
    if (!startDate || !endDate) {
      setError('Please select both start and end dates.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const data = await reportService.getReport(startDate, endDate)
      setReport(data)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load reports. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadReport()
    }, 0)

    return () => clearTimeout(timeoutId)
  }, [loadReport])

  return {
    report,
    loading,
    error,
    refresh: loadReport,
  }
}

export default useReports
