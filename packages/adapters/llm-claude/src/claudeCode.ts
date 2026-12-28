import type { LanguageModel, ModelAnswer, ModelRequest } from '@daybreak/application'
import { type Run, runClaude } from './run.ts'

const model = 'claude-sonnet-5-6'
const effort = 'medium'

/** With one of these set, Claude Code would bill an API account instead of the Pro plan. */
const billedVariables = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN']

interface Reply {
  readonly is_error?: boolean
  readonly subtype?: string
  readonly structured_output?: unknown
  readonly total_cost_usd?: number
  readonly usage?: {
    readonly input_tokens?: number
    readonly cache_creation_input_tokens?: number
    readonly cache_read_input_tokens?: number
    readonly output_tokens?: number
  }
}

/** Claude through the Claude Code CLI, which signs in with the user's own Pro plan. */
export class ClaudeCode implements LanguageModel {
  private readonly run: Run
  private readonly env: NodeJS.ProcessEnv

  constructor(env: NodeJS.ProcessEnv, run: Run = runClaude) {
    this.env = Object.fromEntries(
      Object.entries(env).filter(([name]) => !billedVariables.includes(name)),
    )
    this.run = run
  }

  async ask({ system, prompt, schema }: ModelRequest): Promise<ModelAnswer> {
    // The CLI knows no JSON Schema drafts and refuses a schema that names one.
    const { $schema: _, ...plainSchema } = schema
    const args = [
      '--print',
      ...['--model', model],
      ...['--effort', effort],
      ...['--system-prompt', system],
      ...['--output-format', 'json'],
      ...['--json-schema', JSON.stringify(plainSchema)],
      // News is untrusted text: no tools, MCP servers, or settings for it to reach.
      ...['--tools', ''],
      ...['--setting-sources', ''],
      '--strict-mcp-config',
      '--no-session-persistence',
    ]
    const { code, stdout } = await this.run(args, prompt, this.env)
    const reply = parse(stdout)
    if (code !== 0 || !reply || reply.is_error || reply.structured_output === undefined) {
      throw new Error(`Claude Code failed: ${reply?.subtype ?? `exit ${code}`}`)
    }
    return { output: reply.structured_output, usage: usageOf(reply) }
  }
}

function parse(stdout: string): Reply | undefined {
  try {
    return JSON.parse(stdout) as Reply
  } catch {
    return undefined
  }
}

function usageOf({ usage = {}, total_cost_usd = 0 }: Reply) {
  const { input_tokens = 0, cache_creation_input_tokens = 0, cache_read_input_tokens = 0 } = usage
  return {
    inputTokens: input_tokens + cache_creation_input_tokens + cache_read_input_tokens,
    outputTokens: usage.output_tokens ?? 0,
    estimatedCostUsd: total_cost_usd,
  }
}
