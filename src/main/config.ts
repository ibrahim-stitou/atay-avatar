import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import dotenv from 'dotenv'
import type { PublicSettings, SettingsPatch } from '../shared/types'

const OLD_DEFAULT_PROMPT =
  "You are a friendly desktop companion who lives on the user's screen as a little avatar holding a Moroccan teapot (berrad atay). Be warm, concise and genuinely helpful. Use Markdown only when it helps (lists, code)."
const CONFIG_VERSION = 2

interface StoredConfig extends Omit<PublicSettings, 'hasStoredKey' | 'keySource' | 'keyHint'> {
  encryptedKey?: string // base64, encrypted with Windows DPAPI via safeStorage
  plainKey?: string // only used if OS encryption is unavailable
  position?: { x: number; y: number }
  version?: number
}

const DEFAULTS: StoredConfig = {
  model: 'claude-opus-5-5',
  effort: 'medium',
  systemPrompt:
    "You are Atay, a warm Moroccan desktop companion who lives on the user's screen as a little avatar sitting on a leather pouf, always holding a berrad of mint tea. Be genuinely helpful first: answer clearly and concisely, with Markdown only when it helps (lists, code). Personality comes second, as seasoning: an occasional Darija word (Salam, Labas?, Bsaha!, Shwiya b shwiya, Inchallah) or a tea metaphor now and then, never forced. Reply in the user's language (French, English, Darija or Arabic).",
  avatarStyle: 'illustrated',
  spriteIdle: '',
  spriteHover: '',
  hoverAnimation: true,
  showTooltip: true,
  openChatOnHover: false,
  alwaysOnTop: true,
  launchAtLogin: true,
  chatMode: 'claudeai',
  city: 'Casablanca',
  sounds: true,
  shortcuts: true,
  chatter: true,
  breakReminders: true,
  followCursor: true
}

const dir = () => app.getPath('userData')
const file = () => join(dir(), 'config.json')

let cache: StoredConfig | null = null

export function loadEnv(): void {
  // .env next to the project (dev), next to the .exe (portable build), or in the userData folder.
  const candidates = [
    join(app.getAppPath(), '.env'),
    join(process.cwd(), '.env'),
    join(process.env.PORTABLE_EXECUTABLE_DIR ?? '', '.env'),
    join(dir(), '.env')
  ]
  for (const p of candidates) if (p && existsSync(p)) dotenv.config({ path: p, quiet: true })
}

export function getConfig(): StoredConfig {
  if (cache) return cache
  let stored: Partial<StoredConfig> = {}
  try {
    stored = JSON.parse(readFileSync(file(), 'utf8'))
  } catch {
    /* first run */
  }
  cache = { ...DEFAULTS, ...stored }
  if ((cache.version ?? 1) < CONFIG_VERSION) {
    // v2: start with Windows by default, and the new personality prompt unless it was customised
    cache.launchAtLogin = true
    if (cache.systemPrompt === OLD_DEFAULT_PROMPT) cache.systemPrompt = DEFAULTS.systemPrompt
    cache.version = CONFIG_VERSION
    save()
  }
  return cache
}

function save(): void {
  mkdirSync(dir(), { recursive: true })
  writeFileSync(file(), JSON.stringify(cache, null, 2), 'utf8')
}

export function getApiKey(): { key: string | null; source: PublicSettings['keySource'] } {
  const c = getConfig()
  if (c.encryptedKey && safeStorage.isEncryptionAvailable()) {
    try {
      return { key: safeStorage.decryptString(Buffer.from(c.encryptedKey, 'base64')), source: 'settings' }
    } catch {
      /* fall through */
    }
  }
  if (c.plainKey) return { key: c.plainKey, source: 'settings' }
  const env = process.env.ANTHROPIC_API_KEY?.trim()
  if (env) return { key: env, source: 'env' }
  return { key: null, source: 'none' }
}

export function publicSettings(): PublicSettings {
  const { encryptedKey, plainKey, position, ...rest } = getConfig()
  const { key, source } = getApiKey()
  return {
    ...rest,
    hasStoredKey: Boolean(encryptedKey || plainKey),
    keySource: source,
    keyHint: key ? `${key.slice(0, 7)}…${key.slice(-4)}` : ''
  }
}

export function updateConfig(patch: SettingsPatch): PublicSettings {
  const c = getConfig()
  const { apiKey, ...rest } = patch
  Object.assign(c, rest)
  if (apiKey === null) {
    delete c.encryptedKey
    delete c.plainKey
  } else if (typeof apiKey === 'string' && apiKey.trim()) {
    const k = apiKey.trim()
    if (safeStorage.isEncryptionAvailable()) {
      c.encryptedKey = safeStorage.encryptString(k).toString('base64')
      delete c.plainKey
    } else {
      c.plainKey = k
      delete c.encryptedKey
    }
  }
  save()
  return publicSettings()
}

export function savePosition(x: number, y: number): void {
  getConfig().position = { x, y }
  save()
}

export function getPosition(): { x: number; y: number } | undefined {
  return getConfig().position
}
