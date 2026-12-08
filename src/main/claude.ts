import Anthropic from '@anthropic-ai/sdk'
import { CredentialsError } from '@anthropic-ai/sdk'
import { app } from 'electron'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ChatLine, StreamEvent } from '../shared/types'
import { getApiKey, getConfig } from './config'

type MessageParam = Anthropic.Beta.Messages.BetaMessageParam
type ContentBlock = Anthropic.Beta.Messages.BetaContentBlock

/**
 * The conversation lives in the main process, with each assistant turn's content
 * blocks stored exactly as the API returned them (thinking blocks included):
 * they must be sent back unchanged on the next request.
 */
interface StoredTurn {
  message: MessageParam
  model?: string
  note?: string
}

const historyFile = () => join(app.getPath('userData'), 'history.json')
let history: StoredTurn[] = []
const active = new Map<string, { abort: () => void }>()

export function loadHistory(): void {
  try {
    history = JSON.parse(readFileSync(historyFile(), 'utf8'))
  } catch {
    history = []
  }
}

function saveHistory(): void {
  writeFileSync(historyFile(), JSON.stringify(history), 'utf8')
}

export function clearHistory(): void {
  history = []
  saveHistory()
}

function textOf(content: MessageParam['content'] | undefined): string {
  if (!content) return ''
  if (typeof content === 'string') return content
  return content
    .map((b) => (b.type === 'text' ? b.text : ''))
    .join('')
}

export function getLines(): ChatLine[] {
  return history.map((t) => ({
    role: t.message.role === 'user' ? 'user' : 'assistant',
    text: textOf(t.message.content),
    model: t.model,
    note: t.note
  }))
}

/**
 * After a mid-output fallback, blocks of these types that come *before* the last
 * `fallback` block must not be echoed back; the `fallback` block stays in place.
 */
function echoable(content: ContentBlock[]): Anthropic.Beta.Messages.BetaContentBlockParam[] {
  const lastFallback = content.map((b) => b.type).lastIndexOf('fallback')
  const dropBefore = new Set(['thinking', 'redacted_thinking', 'tool_use'])
  return content.filter(
    (b, i) => !(lastFallback >= 0 && i < lastFallback && dropBefore.has(b.type))
  ) as Anthropic.Beta.Messages.BetaContentBlockParam[]
}

/** Server-side refusal fallbacks exist for Opus and Sonnet 5.5, not for Haiku 5.5. */
const supportsFallbacks = (model: string) => model.startsWith('claude-opus') || model.startsWith('claude-sonnet')

function makeClient(): Anthropic {
  const { key } = getApiKey()
  // With no key, the SDK falls back to ANTHROPIC_AUTH_TOKEN or an `ant auth login` profile.
  return key ? new Anthropic({ apiKey: key }) : new Anthropic()
}

export async function send(id: string, userText: string, emit: (e: StreamEvent) => void): Promise<void> {
  const cfg = getConfig()
  const model = cfg.model
  history.push({ message: { role: 'user', content: userText } })
  saveHistory()

  let client: Anthropic
  try {
    client = makeClient()
  } catch (err) {
    history.pop()
    saveHistory()
    emit({ id, type: 'error', message: describeError(err) })
    return
  }

  const fallback = supportsFallbacks(model)
  const stream = client.beta.messages.stream({
    model,
    max_tokens: 64000,
    system: cfg.systemPrompt,
    messages: history.map((t) => t.message),
    output_config: { effort: cfg.effort },
    ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {})
  })

  let partial = ''
  let aborted = false
  active.set(id, {
    abort: () => {
      aborted = true
      stream.abort()
    }
  })
  stream.on('text', (delta) => {
    partial += delta
    emit({ id, type: 'text', text: delta })
  })

  try {
    const final = await stream.finalMessage()
    if (final.stop_reason === 'refusal') {
      // Nothing usable came back: drop the unanswered user turn so the chat can continue.
      history.pop()
      saveHistory()
      emit({
        id,
        type: 'done',
        stopReason: 'refusal',
        model: final.model,
        note: `Claude declined this request${final.stop_details?.category ? ` (${final.stop_details.category})` : ''}. Try rephrasing.`
      })
      return
    }
    const switched = final.content.find((b) => b.type === 'fallback')
    const note =
      final.model !== model
        ? `answered by ${final.model}${switched ? ' (fallback)' : ''}`
        : final.stop_reason === 'max_tokens'
          ? 'response hit the length limit'
          : undefined
    history.push({ message: { role: 'assistant', content: echoable(final.content) }, model: final.model, note })
    saveHistory()
    emit({ id, type: 'done', stopReason: final.stop_reason, model: final.model, note })
  } catch (err) {
    if (aborted) {
      if (partial.trim()) {
        history.push({ message: { role: 'assistant', content: partial }, model, note: 'stopped' })
      } else {
        history.pop()
      }
      saveHistory()
      emit({ id, type: 'done', stopReason: 'aborted', model, note: 'stopped' })
      return
    }
    history.pop()
    saveHistory()
    emit({ id, type: 'error', message: describeError(err) })
  } finally {
    active.delete(id)
  }
}

export function abort(id: string): void {
  active.get(id)?.abort()
}

function describeError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return 'Your API key was rejected (401). Check it in Settings.'
  if (err instanceof Anthropic.PermissionDeniedError) return 'This key cannot use that model (403). Try another model in Settings.'
  if (err instanceof Anthropic.NotFoundError) return 'Model not found (404). Pick another model in Settings.'
  if (err instanceof Anthropic.RateLimitError) return 'Rate limited (429) even after retries. Wait a moment and try again.'
  if (err instanceof Anthropic.PaymentRequiredError) return 'Billing issue (402): check your credit balance at console.anthropic.com.'
  if (err instanceof Anthropic.BadRequestError) return `Request rejected: ${err.message}`
  if (err instanceof Anthropic.APIConnectionError) return 'Network error. Check your internet connection.'
  if (err instanceof Anthropic.APIError) return `API error ${err.status ?? ''}: ${err.message}`
  if (err instanceof CredentialsError || (err instanceof Error && /api key|apiKey|credential/i.test(err.message)))
    return 'No API key yet. Open Settings (gear icon) and paste your Anthropic API key.'
  return err instanceof Error ? err.message : String(err)
}
