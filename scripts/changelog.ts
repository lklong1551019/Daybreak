import { readFileSync, writeFileSync } from 'node:fs'

// git log --format=%s <range> | node scripts/changelog.ts <code> <date>    add a release
// node scripts/changelog.ts --notes <code>                                 print its notes

export interface Release {
  readonly version: string
  readonly code: number
  readonly date: string
  readonly new: string[]
  readonly fixed: string[]
  readonly improved: string[]
}

const sections = { feat: 'new', fix: 'fixed', ui: 'improved', perf: 'improved' } as const

/** Turns commit subjects, newest first, into notes, oldest first. */
export function makeRelease(code: number, date: string, subjects: readonly string[]): Release {
  const [year, month, number] = String(code).match(/../g)!
  const release: Release = {
    version: `${year}.${month}.${number}`,
    code,
    date,
    new: [],
    fixed: [],
    improved: [],
  }
  for (const subject of subjects.toReversed()) {
    const [, type, summary] = /^(feat|fix|ui|perf)(?:\([^)]*\))?: (.+)$/.exec(subject) ?? []
    if (type === undefined || summary === undefined) continue
    release[sections[type as keyof typeof sections]].push(
      summary[0]!.toUpperCase() + summary.slice(1),
    )
  }
  return release
}

export function notesOf(release: Release): string {
  const parts = (['new', 'fixed', 'improved'] as const).flatMap((name) =>
    release[name].length === 0
      ? []
      : [`${name}:\n${release[name].map((note) => `- ${note}`).join('\n')}`],
  )
  return parts.join('\n\n') || 'Maintenance and internal changes.'
}

if (import.meta.main) {
  const file = 'releases.json'
  const { releases } = JSON.parse(readFileSync(file, 'utf8')) as { releases: Release[] }
  if (process.argv[2] === '--notes') {
    console.log(notesOf(releases.find(({ code }) => code === Number(process.argv[3]))!))
  } else {
    const subjects = readFileSync(0, 'utf8').split('\n')
    const release = makeRelease(Number(process.argv[2]), process.argv[3]!, subjects)
    writeFileSync(file, `${JSON.stringify({ releases: [release, ...releases] }, null, 2)}\n`)
  }
}
