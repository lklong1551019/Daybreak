import { spawn } from 'node:child_process'

export interface RunResult {
  readonly code: number | null
  readonly stdout: string
}

/** Runs a program with `input` on stdin. */
export type Run = (
  args: readonly string[],
  input: string,
  env: NodeJS.ProcessEnv,
) => Promise<RunResult>

const timeoutMillis = 5 * 60 * 1000

export const runClaude: Run = (args, input, env) =>
  new Promise((resolve, reject) => {
    const child = spawn('claude', args, {
      env,
      timeout: timeoutMillis,
      stdio: ['pipe', 'pipe', 'ignore'],
    })
    let stdout = ''
    child.stdout.setEncoding('utf8').on('data', (chunk: string) => (stdout += chunk))
    child.on('error', reject)
    child.on('close', (code) => resolve({ code, stdout }))
    // The program may exit before reading everything; its exit code tells the story.
    child.stdin.on('error', () => {})
    child.stdin.end(input)
  })
