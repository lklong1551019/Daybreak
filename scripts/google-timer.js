// Starts the morning job from Google Apps Script, since GitHub's own schedule cannot be relied on.
// Runs in the reader's Google account, not here: docs/SETUP.md, step 7, says how to install it.
/* exported install, startMorning */

const morningJob =
  'https://api.github.com/repos/lklong1551019/Daybreak/actions/workflows/morning.yml/dispatches'

// In Vietnam. The later ones are fallbacks: once the digest is out, the job only cleans up.
const hours = [6, 7, 8]

/** Run once by hand: sets the timers, and starts the job now to prove that the token works. */
function install() {
  startMorning()
  for (const timer of ScriptApp.getProjectTriggers()) ScriptApp.deleteTrigger(timer)
  for (const hour of hours) {
    ScriptApp.newTrigger('startMorning')
      .timeBased()
      .inTimezone('Asia/Ho_Chi_Minh')
      .everyDays(1)
      .atHour(hour)
      .nearMinute(5)
      .create()
  }
}

/** Throws when GitHub refuses, and Google then sends the reader an email. */
function startMorning() {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN')
  if (!token) throw new Error('Add GITHUB_TOKEN under Project Settings > Script properties')
  UrlFetchApp.fetch(morningJob, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: `Bearer ${token.trim()}`, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main' }),
  })
}
