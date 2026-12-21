
import { useCallback, useEffect, useState } from 'react'
import dashboardService from '../services/dashboardService'

export default function useDashboard() {
  const [summary, setSummary] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [subjectStats, setSubjectStats] = useState([])
  const [weeklyStats, setWeeklyStats] = useState([])
  const [recentSessions, setRecentSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [
        summaryData,
        subjectData,
        subjectStatsData,
        weeklyData,
        recentData,
      ] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getSubjects(),
        dashboardService.getSubjectStats(),
        dashboardService.getWeeklyStats(),
        dashboardService.getRecentSessions(),
      ])

      setSummary(summaryData)
      setSubjects(subjectData)
      setSubjectStats(subjectStatsData)
      setWeeklyStats(weeklyData)
      setRecentSessions(recentData)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load dashboard data. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDashboard()
  }, [fetchDashboard])

  return {
    summary,
    subjects,
    subjectStats,
    weeklyStats,
    recentSessions,
    loading,
    error,
    refreshDashboard: fetchDashboard,
  }
}
