
import {
  LayoutDashboard,
  BookOpen,
  Timer,
  NotebookPen,
  History,
  BarChart3,
  Settings,
  GraduationCap,
  Monitor,
  Activity,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navigation = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'My Subjects', path: '/subjects', icon: BookOpen },
  { name: 'Study Timer', path: '/timer', icon: Timer },
  { name: 'My Notes', path: '/notes', icon: NotebookPen },
  { name: 'Study History', path: '/history', icon: History },
  { name: 'Reports', path: '/reports', icon: BarChart3 },
  { name: 'Analytics', path: '/analytics', icon: Activity },
  { name: 'Devices', path: '/devices', icon: Monitor },
]

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={onClose} />
      )}
    <aside
      onClick={(event) => event.target.closest('a') && onClose()}
      className={`fixed inset-y-0 left-0 z-40 h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:sticky lg:top-0 lg:flex ${open ? 'flex' : 'hidden'}`}
    >
      <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
        <div className="rounded-xl bg-blue-600 p-2 text-white">
          <GraduationCap size={24} />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">StudyPartner</h1>
          <p className="text-xs text-slate-500">Your learning companion</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>

        {navigation.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            <Icon size={19} />
            {name}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-3 text-sm ${
              isActive
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-50'
            }`
          }
        >
          <Settings size={19} />
          Settings
        </NavLink>
      </div>
    </aside>
    </>
  )
}
