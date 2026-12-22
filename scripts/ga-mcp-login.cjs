// One-off OAuth consent flow for the Google Analytics MCP server.
//
// Opens Google's consent screen in the browser, catches the redirect on the
// loopback callback, exchanges the code, and writes a standard ADC
// (authorized_user) credentials file that google-auth understands.
//
// The callback port is the default registered on the OAuth client; override
// with GA_MCP_LOGIN_PORT (and register that URI in Google Cloud console).
// It is not a dev-server port, so it is intentionally outside the project's
// two declared ports (see scripts/check-dev-ports.mjs).
//
// Usage: node scripts/ga-mcp-login.cjs <client_secret.json> [output.json]
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')

const SCOPES = [
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/cloud-platform',
]
const PORT = Number(process.env.GA_MCP_LOGIN_PORT || 8765)
const REDIRECT = `http://localhost:${PORT}/`

const clientFile = process.argv[2]
const outFile =
  process.argv[3] || path.join(process.env.USERPROFILE, '.cursor', 'ga-adc.json')

if (!clientFile) {
  console.error('usage: node scripts/ga-mcp-login.cjs <client_secret.json> [output.json]')
  process.exit(1)
}

const client = JSON.parse(fs.readFileSync(clientFile, 'utf8'))
const conf = client.installed || client.web
const redirectUris = conf.redirect_uris || []
if (!redirectUris.includes(REDIRECT)) {
  // The downloaded JSON is a snapshot: URIs added later in the console are
  // not reflected here. Google validates the redirect at consent time, so
  // this is only a warning.
  console.warn(
    `warning: ${REDIRECT} not present in the downloaded JSON ${JSON.stringify(redirectUris)}.\n` +
      'If the consent screen rejects it, add it in Google Cloud console -> APIs & Services -> Credentials.',
  )
}

const authUrl = new URL(conf.auth_uri || 'https://accounts.google.com/o/oauth2/auth')
authUrl.searchParams.set('client_id', conf.client_id)
authUrl.searchParams.set('redirect_uri', REDIRECT)
authUrl.searchParams.set('response_type', 'code')
authUrl.searchParams.set('scope', SCOPES.join(' '))
authUrl.searchParams.set('access_type', 'offline')
authUrl.searchParams.set('prompt', 'consent')

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT)
  const code = url.searchParams.get('code')
  const error = url.searchParams.get('error')
  if (!code && !error) {
    res.writeHead(404).end()
    return
  }

  if (error) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end(`Authorization failed: ${error}\n`)
    console.error(`Authorization failed: ${error}`)
    server.close()
    process.exit(1)
  }

  const body = new URLSearchParams({
    code,
    client_id: conf.client_id,
    client_secret: conf.client_secret,
    redirect_uri: REDIRECT,
    grant_type: 'authorization_code',
  })

  try {
    const tokenRes = await fetch(conf.token_uri || 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
    const token = await tokenRes.json()
    if (!tokenRes.ok) throw new Error(JSON.stringify(token))

    fs.mkdirSync(path.dirname(outFile), { recursive: true })
    fs.writeFileSync(
      outFile,
      JSON.stringify(
        {
          type: 'authorized_user',
          client_id: conf.client_id,
          client_secret: conf.client_secret,
          refresh_token: token.refresh_token,
          quota_project_id: process.env.GOOGLE_CLOUD_PROJECT || 'aura-flowing',
        },
        null,
        2,
      ),
    )
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    res.end('<h1>Authorized.</h1><p>You can close this tab and return to the terminal.</p>')
    console.log(`Credentials saved to file: ${outFile}`)
    server.close()
    process.exit(0)
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Token exchange failed, see terminal.\n')
    console.error('Token exchange failed:', err.message)
    server.close()
    process.exit(1)
  }
})

server.listen(PORT, '127.0.0.1', () => {
  console.log('Open this URL in your browser and approve access:\n')
  console.log(authUrl.toString())
  console.log('\nWaiting for the redirect on', REDIRECT)
})
