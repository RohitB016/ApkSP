// Where the website and the backend live. No code edits needed:
//  1. config.json next to main.js (the build writes this from the workflow inputs)
//  2. config.json in the app's data folder (%APPDATA%\StudyPartner) overrides it
//  3. STUDYPARTNER_FRONTEND_URL / STUDYPARTNER_BACKEND_URL environment variables win
const fs = require('fs')
const path = require('path')

const DEFAULTS = {
  frontendUrl: 'https://study-plan-kohl.vercel.app',
  backendUrl: 'https://studyfp.onrender.com',
}

function cleanUrl(value, fallback, stripApi) {
  if (typeof value !== 'string') return fallback
  let url = value.trim().replace(/\/+$/, '')
  if (stripApi) url = url.replace(/\/api$/i, '') // people often paste the /api address
  return /^https?:\/\/[^\s/]+/i.test(url) ? url : fallback
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  } catch (err) {
    return {}
  }
}

function loadConfig(dirs, env = process.env) {
  const merged = { ...DEFAULTS }
  for (const dir of dirs) {
    const file = readJson(path.join(dir, 'config.json'))
    merged.frontendUrl = cleanUrl(file.frontendUrl, merged.frontendUrl, false)
    merged.backendUrl = cleanUrl(file.backendUrl, merged.backendUrl, true)
  }
  merged.frontendUrl = cleanUrl(env.STUDYPARTNER_FRONTEND_URL, merged.frontendUrl, false)
  merged.backendUrl = cleanUrl(env.STUDYPARTNER_BACKEND_URL, merged.backendUrl, true)
  return merged
}

module.exports = { loadConfig, DEFAULTS }
