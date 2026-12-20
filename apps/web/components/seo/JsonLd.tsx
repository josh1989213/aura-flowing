/**
 * JSON-LD script element (decideLogs/09-seo.md).
 *
 * Server component: the JSON is serialized at render time. `<` is escaped so a
 * title or excerpt containing `</script>` cannot close the tag early.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return null
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
  )
}
