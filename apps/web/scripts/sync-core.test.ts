import { afterEach, describe, expect, it, vi } from 'vitest'
import { createClient } from './sync-core.ts'

const ORIGINAL_FETCH = globalThis.fetch

afterEach(() => {
  globalThis.fetch = ORIGINAL_FETCH
  vi.restoreAllMocks()
  delete process.env.SYNC_THROTTLE_MS
})

interface RecordedRequest {
  url: string
  method: string
  body: BodyInit | null | undefined
  contentType: string
}

function mockFetch(
  handler: (request: RecordedRequest) => Response | Promise<Response>,
  requests: RecordedRequest[] = [],
) {
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers as HeadersInit | undefined)
    const request: RecordedRequest = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body,
      contentType: headers.get('content-type') ?? '',
    }
    requests.push(request)
    return handler(request)
  }) as typeof fetch
  return requests
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/**
 * Mimics Payload 3.96's REST updateByID: when a request contains a `file`
 * part, generateFileData defaults overwriteExistingFiles = false and calls
 * getSafeFileName(), suffixing the filename whenever a doc with that name
 * already exists (even the very doc being patched).
 */
function payloadMediaPatchResponse(filename: string, hasFilePart: boolean, id: number): Response {
  const storedFilename = hasFilePart ? 'maker-portrait-1.mp4' : filename
  return jsonResponse({ doc: { id, filename: storedFilename } })
}

describe('createClient().media', () => {
  it('does not send a file part when PATCHing referenced media, so Payload cannot suffix the filename', async () => {
    process.env.SYNC_THROTTLE_MS = '0'
    const client = createClient('https://example.test')
    const requests = mockFetch((request) => {
      if (request.method === 'GET') return jsonResponse({ docs: [{ id: 42 }] })
      if (request.method === 'PATCH') {
        const hasFilePart = request.body instanceof FormData && request.body.has('file')
        return payloadMediaPatchResponse('maker-portrait.mp4', hasFilePart, 42)
      }
      throw new Error(`Unexpected ${request.method} ${request.url}`)
    })

    const id = await client.media('maker-portrait.mp4', 'Maker portrait', 'Portrait alt')

    expect(id).toBe(42)
    const patch = requests.find((r) => r.method === 'PATCH')
    expect(patch?.url).toBe('https://example.test/api/media/42')
    expect(patch?.body).not.toBeInstanceOf(FormData)
    expect(patch?.contentType).toBe('application/json')
    expect(JSON.parse(String(patch?.body))).toEqual({ alt: 'Portrait alt' })
  })

  it('sends the exact filename when creating a new media doc', async () => {
    process.env.SYNC_THROTTLE_MS = '0'
    const client = createClient('https://example.test')
    const requests = mockFetch((request) => {
      if (request.method === 'GET') return jsonResponse({ docs: [] })
      if (request.method === 'POST') {
        const body = request.body as FormData
        expect(body).toBeInstanceOf(FormData)
        const file = body.get('file') as File
        expect(file.name).toBe('maker-portrait.mp4')
        expect(body.get('filename')).toBe('maker-portrait.mp4')
        return jsonResponse({ doc: { id: 7, filename: 'maker-portrait.mp4' } })
      }
      throw new Error(`Unexpected ${request.method} ${request.url}`)
    })

    const id = await client.media('maker-portrait.mp4', 'Maker portrait', 'Portrait alt')

    expect(id).toBe(7)
    expect(requests.some((r) => r.method === 'POST')).toBe(true)
  })

  it('replaces unreferenced media by DELETE then POST so bytes refresh without suffixing', async () => {
    process.env.SYNC_THROTTLE_MS = '0'
    const client = createClient('https://example.test')
    const requests = mockFetch((request) => {
      if (request.method === 'GET') return jsonResponse({ docs: [{ id: 42 }] })
      if (request.method === 'DELETE') return jsonResponse({})
      if (request.method === 'POST') {
        const body = request.body as FormData
        expect(body.get('filename')).toBe('maker-portrait.mp4')
        return jsonResponse({ doc: { id: 99, filename: 'maker-portrait.mp4' } })
      }
      throw new Error(`Unexpected ${request.method} ${request.url}`)
    })

    const id = await client.media('maker-portrait.mp4', 'Maker portrait', 'Portrait alt', {
      replace: true,
    })

    expect(id).toBe(99)
    expect(requests.map((r) => r.method)).toEqual(['GET', 'DELETE', 'POST'])
  })

  it('fails loudly if a media write returns a suffixed filename', async () => {
    process.env.SYNC_THROTTLE_MS = '0'
    const client = createClient('https://example.test')
    mockFetch((request) => {
      if (request.method === 'GET') return jsonResponse({ docs: [] })
      return jsonResponse({ doc: { id: 42, filename: 'maker-portrait-1.mp4' } })
    })

    await expect(
      client.media('maker-portrait.mp4', 'Maker portrait', 'Portrait alt'),
    ).rejects.toThrow(/filename drift/i)
  })
})
