const DEFAULT_PORT = 8742

let enginePort = DEFAULT_PORT

export function setEnginePort(port) {
  enginePort = port
}

function baseUrl() {
  return `http://127.0.0.1:${enginePort}`
}

export async function getStatus() {
  const res = await fetch(`${baseUrl()}/status`, { signal: AbortSignal.timeout(3000) })
  if (!res.ok) throw new Error(`Engine status error: ${res.status}`)
  return res.json()
}

export async function processImage(imageBase64, sourceLang = 'EN', targetLang = 'FR') {
  const res = await fetch(`${baseUrl()}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image_b64: imageBase64,
      source_lang: sourceLang,
      target_lang: targetLang
    })
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Engine process error: ${res.status} - ${detail}`)
  }
  return res.json()
}

export async function translateText(text, sourceLang = 'EN', targetLang = 'FR') {
  const res = await fetch(`${baseUrl()}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      source_lang: sourceLang,
      target_lang: targetLang
    })
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Engine translate error: ${res.status} - ${detail}`)
  }
  const data = await res.json()
  return data.text_fr
}
