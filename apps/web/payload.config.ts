import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { r2Storage } from '@payloadcms/storage-r2'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { buildConfig } from 'payload'
import pino from 'pino'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { Categories } from './collections/Categories.ts'
import { Inspirations } from './collections/Inspirations.ts'
import { Media } from './collections/Media.ts'
import { Posts } from './collections/Posts.ts'
import { Projects } from './collections/Projects.ts'
import { Tags } from './collections/Tags.ts'
import { Users } from './collections/Users.ts'
import { Settings } from './globals/Settings.ts'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/**
 * Cloudflare bindings.
 *
 * Next.js and wrangler provide the context synchronously during a request.
 * The Payload CLI (generate:importmap, generate:types) runs in plain Node
 * with no request context, so it falls back to undefined bindings: those
 * commands only inspect the schema and never touch D1 or R2.
 * Standalone scripts call buildPayloadConfig(env) with real bindings instead.
 */
function getBindings(): Partial<CloudflareEnv> {
  try {
    return getCloudflareContext().env
  } catch {
    return {}
  }
}

/**
 * Workers have no fs.write, so Payload's default pino-pretty transport throws
 * "fs.write is not implemented". A plain pino logger writes JSON to stdout,
 * which Workers observability collects (decideLogs/01-deployment.md).
 */
const workersLogger = pino({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  browser: { asObject: true },
})

/**
 * Build the Payload config with explicit Cloudflare bindings.
 *
 * Next.js and the Worker call this with `getBindings()`, while standalone
 * Node scripts (local seed) call it with bindings from `getPlatformProxy()`.
 * Passing `env` avoids import-order races and keeps `sqliteD1Adapter` and
 * `r2Storage` closures bound to real D1 / R2 instances.
 */
export function buildPayloadConfig(
  bindings: Partial<CloudflareEnv>,
  secret = process.env.PAYLOAD_SECRET || '',
) {
  return buildConfig({
    admin: {
      user: Users.slug,
      importMap: {
        baseDir: path.resolve(dirname),
        autoGenerate: false,
      },
    },
    collections: [Users, Media, Posts, Projects, Inspirations, Categories, Tags],
    globals: [Settings],
    editor: lexicalEditor(),
    secret,
    // Workers cannot run the 600000 PBKDF2 iterations Payload defaults to
    // (first-register fails with InvalidConfiguration). 100000 is the highest
    // the runtime supports (decideLogs/01-deployment.md).
    auth: {
      passwordHashIterations: 100_000,
    },
    typescript: {
      outputFile: path.resolve(dirname, 'payload-types.ts'),
      autoGenerate: false,
    },
    db: sqliteD1Adapter({
      binding: bindings.DB as D1Database,
    }),
    logger: workersLogger,
    localization: {
      locales: ['en', 'zh-TW'],
      defaultLocale: 'en',
      fallback: true,
    },
    plugins: [
      r2Storage({
        bucket: bindings.MEDIA as R2Bucket,
        collections: { media: true },
      }),
    ],
  })
}

export default buildPayloadConfig(getBindings())
