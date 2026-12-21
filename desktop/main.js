const { app, BrowserWindow, Tray, Menu, ipcMain, shell } = require('electron')
const { spawn } = require('child_process')
const fs = require('fs')
const path = require('path')

const { loadConfig } = require('./config')

// Server addresses come from config.json (see config.js), not from this file
const { frontendUrl: FRONTEND_URL, backendUrl: BACKEND_URL } = loadConfig([
  __dirname,
  app.getPath('userData'),
])

const dataDir = path.join(app.getPath('userData'), 'tracker')
const tokenFile = path.join(dataDir, 'device_token.json')
const stopFile = path.join(dataDir, 'stop_tracker')
const trackerExe = app.isPackaged
  ? path.join(process.resourcesPath, 'tracker.exe')
  : path.join(__dirname, 'resources', 'tracker.exe')

let win, pairWin, tray, tracker
let quitting = false

function trackerStatus() {
  if (!fs.existsSync(tokenFile)) return 'Tracker: not paired yet'
  return tracker ? 'Tracker: running' : 'Tracker: starting...'
}

function updateMenu() {
  if (!tray) return
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open StudyPartner', click: () => win.show() },
    { label: trackerStatus(), enabled: false },
    { label: 'Pair this PC...', click: () => { fs.rmSync(tokenFile, { force: true }); showPair(); updateMenu() } },
    { label: 'Open tracker log', click: () => shell.openPath(path.join(dataDir, 'background_tracker.log')) },
    { type: 'separator' },
    { label: 'Quit (stops tracking)', click: quit },
  ]))
}

function startTracker() {
  if (tracker || !fs.existsSync(trackerExe)) return
  fs.mkdirSync(dataDir, { recursive: true })
  tracker = spawn(trackerExe, [], {
    windowsHide: true,
    env: { ...process.env, STUDYPARTNER_DATA_DIR: dataDir, STUDYPARTNER_API_BASE_URL: BACKEND_URL },
  })
  updateMenu()
  tracker.on('exit', (code) => {
    tracker = null
    updateMenu()
    // code 0 = stopped on purpose, or another copy is already running
    if (!quitting && code !== 0) setTimeout(startTracker, 10000)
  })
}

function createWindow(show) {
  win = new BrowserWindow({ width: 1280, height: 820, show, title: 'StudyPartner' })
  win.removeMenu()
  const load = () => win.loadURL(FRONTEND_URL)
  win.webContents.on('did-fail-load', (_e, _code, _desc, _url, isMainFrame) => {
    if (!isMainFrame) return
    win.loadURL('data:text/html,<body style="font-family:sans-serif;padding:40px"><h2>Cannot reach StudyPartner</h2><p>Check your internet connection. Retrying...</p></body>')
    setTimeout(load, 10000)
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault()
      win.hide() // keep running in the tray so tracking continues
    }
  })
  load()
}

function showPair() {
  if (pairWin) return pairWin.focus()
  pairWin = new BrowserWindow({
    width: 440, height: 300, resizable: false, title: 'Pair this PC',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  })
  pairWin.removeMenu()
  pairWin.loadFile('pair.html')
  pairWin.on('closed', () => { pairWin = null })
}

ipcMain.handle('pair', async (_event, code) => {
  try {
    const res = await fetch(BACKEND_URL + '/api/activity-devices/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairingCode: String(code).trim() }),
      signal: AbortSignal.timeout(120000), // a sleeping free server needs about a minute
    })
    if (!res.ok) {
      return { ok: false, error: res.status < 500 ? 'Wrong or expired code. Generate a new one on the website.' : 'Server error ' + res.status }
    }
    const { deviceToken } = await res.json()
    fs.mkdirSync(dataDir, { recursive: true })
    fs.writeFileSync(tokenFile, JSON.stringify({ device_token: deviceToken }))
    startTracker() // a running tracker picks up the new token by itself
    updateMenu()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: 'Could not reach the server: ' + err.message }
  }
})

function quit() {
  quitting = true
  try {
    fs.mkdirSync(dataDir, { recursive: true })
    fs.writeFileSync(stopFile, '') // the tracker saves its current session and exits
  } catch (err) { /* quitting anyway */ }
  app.quit()
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => { win && win.show(); win && win.focus() })
  app.on('window-all-closed', () => {}) // stay alive in the tray

  app.whenReady().then(() => {
    const hidden = process.argv.includes('--hidden')
    app.setLoginItemSettings({ openAtLogin: true, args: ['--hidden'] })
    createWindow(!hidden)

    tray = new Tray(path.join(__dirname, 'tray.png'))
    tray.setToolTip('StudyPartner')
    tray.on('click', () => win.show())
    updateMenu()

    // wake a sleeping free server early so the first page load is quick
    fetch(BACKEND_URL + '/api/ai/status', { signal: AbortSignal.timeout(90000) }).catch(() => {})

    startTracker()
    if (!fs.existsSync(tokenFile) && !hidden) showPair()
  })
}
