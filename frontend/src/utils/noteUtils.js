const MAX_IMAGE_DIMENSION = 1280
const MAX_IMAGE_CHARS = 1_800_000

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// Notes written by the editor (or the AI) always start with a block tag.
// Anything else is an older plain-text note: show it as paragraphs.
const HTML_START = /^\s*<(p|h[1-6]|ul|ol|pre|blockquote|hr|div|img)[\s>/]/i

export function normalizeContent(content) {
  if (!content) return ''

  if (HTML_START.test(content)) return content

  return content
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('')
}

export function toPlainText(content, maxLength = 180) {
  if (!content) return ''

  const html = normalizeContent(content)
    .replace(/<img[^>]*>/gi, ' [image] ')
    .replace(/<\/(p|h[1-6]|li|div|blockquote|pre|ul|ol)>|<br\s*\/?>/gi, ' ')
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const text = (doc.body.textContent || '').replace(/\s+/g, ' ').trim()

  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read the image'))
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new window.Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not open the image'))
    image.src = src
  })
}

// Shrinks photos/screenshots so notes stay small enough to save.
export async function imageFileToDataUrl(file) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files can be added')
  }

  const original = await readAsDataUrl(file)

  if (file.type === 'image/gif' || file.type === 'image/svg+xml') {
    if (original.length > MAX_IMAGE_CHARS) {
      throw new Error('This image is too large (limit about 1.3 MB)')
    }
    return original
  }

  const image = await loadImage(original)
  const scale = Math.min(
    1,
    MAX_IMAGE_DIMENSION / Math.max(image.width, image.height)
  )

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))

  const context = canvas.getContext('2d')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  let result = canvas.toDataURL('image/jpeg', 0.82)

  if (result.length > MAX_IMAGE_CHARS) {
    result = canvas.toDataURL('image/jpeg', 0.6)
  }

  if (result.length > MAX_IMAGE_CHARS) {
    throw new Error('This image is too large even after shrinking it')
  }

  return result
}

export function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    'Something went wrong. Please try again.'
  )
}
