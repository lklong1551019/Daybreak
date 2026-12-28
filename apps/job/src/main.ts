import { runMorning } from '@daybreak/application'
import { webUrl } from './config.ts'
import { dryRunPorts, livePorts } from './ports.ts'

// npm run morning            gather, save to Drive, send to Zalo
// npm run morning:dry-run    gather and print; needs no account
// npm run morning:dry-run -- --claude    the same with Claude, signed in on this Mac
try {
  const { env, argv } = process
  const ports = argv.includes('--dry-run')
    ? dryRunPorts(env, argv.includes('--claude'))
    : livePorts(env)
  await runMorning(ports, webUrl(env))
} catch (error) {
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error')
  process.exitCode = 1
}
