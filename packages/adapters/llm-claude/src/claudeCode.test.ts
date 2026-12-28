import { expect, test } from 'vitest'
import { ClaudeCode } from './claudeCode.ts'

const request = { system: 'Score news.', prompt: 'Titles', schema: { type: 'object' } }
// Shape recorded from Claude Code 2.1.358.
const reply = {
  type: 'result',
  subtype: 'success',
  is_error: false,
  structured_output: { scores: [] },
  total_cost_usd: 0.00667,
  usage: {
    input_tokens: 2,
    cache_creation_input_tokens: 1479,
    cache_read_input_tokens: 10,
    output_tokens: 75,
  },
}

test('returns the answer with every input token counted', async () => {
  const claude = new ClaudeCode({}, async () => ({ code: 0, stdout: JSON.stringify(reply) }))
  expect(await claude.ask(request)).toEqual({
    output: { scores: [] },
    usage: { inputTokens: 1491, outputTokens: 75, estimatedCostUsd: 0.00667 },
  })
})

test('uses Sonnet without tools, and never an API key', async () => {
  let seen: { args: readonly string[]; env: NodeJS.ProcessEnv } | undefined
  const env = { CLAUDE_CODE_OAUTH_TOKEN: 'temp', ANTHROPIC_API_KEY: 'temp', PATH: '/bin' }
  const claude = new ClaudeCode(env, async (args, _input, env) => {
    seen = { args, env }
    return { code: 0, stdout: JSON.stringify(reply) }
  })
  await claude.ask(request)
  expect(seen!.args).toContain('claude-sonnet-5-6')
  expect(seen!.args[seen!.args.indexOf('--tools') + 1]).toBe('')
  expect(seen!.env).toEqual({ CLAUDE_CODE_OAUTH_TOKEN: 'temp', PATH: '/bin' })
})

test('leaves the draft name out of the schema: the CLI refuses it', async () => {
  let args: readonly string[] = []
  const claude = new ClaudeCode({}, async (seen) => {
    args = seen
    return { code: 0, stdout: JSON.stringify(reply) }
  })
  await claude.ask({ ...request, schema: { $schema: 'https://json-schema.org/x', type: 'object' } })
  expect(args[args.indexOf('--json-schema') + 1]).toBe('{"type":"object"}')
})

test.each([
  ['an error reply', 1, JSON.stringify({ is_error: true, subtype: 'error_during_execution' })],
  ['output that is not JSON', 0, 'Please sign in'],
  ['a missing answer', 0, JSON.stringify({ ...reply, structured_output: undefined })],
])('fails on %s', async (_name, code, stdout) => {
  const claude = new ClaudeCode({}, async () => ({ code, stdout }))
  await expect(claude.ask(request)).rejects.toThrow('Claude Code failed')
})
