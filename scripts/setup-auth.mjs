/**
 * One-time script to connect ValCollective HQ to your Google Drive.
 * Run: npm run setup-auth
 *
 * Prerequisites:
 *   1. Go to https://console.cloud.google.com/
 *   2. Create a project (any name)
 *   3. Enable the Google Drive API
 *   4. Go to Credentials → Create Credentials → OAuth 2.0 Client ID
 *   5. Choose "Desktop app" as the application type
 *   6. Download the JSON file → save it as client_secret.json in this folder
 *   Then run this script.
 */

import { google } from 'googleapis'
import { createInterface } from 'readline'
import { writeFileSync, existsSync, readFileSync } from 'fs'

const SCOPES = ['https://www.googleapis.com/auth/drive.readonly']

const rl = createInterface({ input: process.stdin, output: process.stdout })
const ask = (q) => new Promise((resolve) => rl.question(q, resolve))

async function main() {
  console.log('\n╔══════════════════════════════════════════╗')
  console.log('║   ValCollective HQ — Google Drive Setup  ║')
  console.log('╚══════════════════════════════════════════╝\n')

  let clientId, clientSecret

  if (existsSync('client_secret.json')) {
    const raw = JSON.parse(readFileSync('client_secret.json', 'utf-8'))
    const creds = raw.installed || raw.web
    clientId = creds.client_id
    clientSecret = creds.client_secret
    console.log('✓ Loaded credentials from client_secret.json\n')
  } else {
    console.log('No client_secret.json found. You can either:')
    console.log('  a) Download it from Google Cloud Console and save it as client_secret.json')
    console.log('  b) Paste your credentials manually below\n')
    clientId = (await ask('Client ID: ')).trim()
    clientSecret = (await ask('Client Secret: ')).trim()
    console.log()
  }

  const oauth2Client = new google.auth.OAuth2(
    clientId,
    clientSecret,
    'urn:ietf:wg:oauth:2.0:oob'
  )

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  })

  console.log('Step 1 — Open this URL in your browser:\n')
  console.log('  ' + authUrl)
  console.log('\nStep 2 — Sign in with your Google account and click Allow.')
  console.log('Step 3 — Copy the code Google shows you.\n')

  const code = (await ask('Paste the code here: ')).trim()
  console.log()

  let tokens
  try {
    const result = await oauth2Client.getToken(code)
    tokens = result.tokens
  } catch (e) {
    console.error('✗ Failed to exchange code:', e.message)
    console.error('  Make sure you pasted the full code and try again.')
    rl.close()
    process.exit(1)
  }

  if (!tokens.refresh_token) {
    console.error('✗ No refresh token received.')
    console.error('  This can happen if you already approved this app before.')
    console.error('  Go to https://myaccount.google.com/permissions and remove the app, then try again.')
    rl.close()
    process.exit(1)
  }

  const envContent = [
    `GOOGLE_CLIENT_ID=${clientId}`,
    `GOOGLE_CLIENT_SECRET=${clientSecret}`,
    `GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`,
  ].join('\n') + '\n'

  writeFileSync('.env.local', envContent, 'utf-8')

  console.log('✓ Credentials saved to .env.local')
  console.log('✓ Setup complete!\n')
  console.log('Run `npm run dev` to start your dashboard at http://localhost:3000\n')

  rl.close()
}

main().catch((e) => {
  console.error('\n✗ Unexpected error:', e.message)
  process.exit(1)
})
