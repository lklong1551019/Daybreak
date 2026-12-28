import { runMorning } from '@daybreak/application'
import { webUrl } from './config.ts'
import { dryRunPorts, livePorts } from './ports.ts'

// npm run morning            gather, save to Drive, send to Zalo
// npm run morning:dry-run    gather and print; needs no account
try {
  const dryRun = process.argv.includes('--dry-run')
  await runMorning(dryRun ? dryRunPorts() : livePorts(process.env), webUrl(process.env))
} catch (error) {
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : 'unknown error')
  process.exitCode = 1
}
