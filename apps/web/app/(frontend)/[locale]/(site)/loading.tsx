/**
 * Loading skeleton (design-system/pages/not-found.md).
 *
 * Shape follows the real layout (label column, display block, body lines) so
 * nothing jumps when content arrives. No shimmer, no pulse: the motion
 * budget belongs to the page itself.
 */
export default function Loading() {
  return (
    <div className="px-4 pb-32 pt-16 md:px-12" aria-busy="true">
      <div className="mx-auto max-w-[1440px]">
        <div className="h-4 w-32 bg-sumi-800" />
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-7">
            <div className="h-[clamp(3rem,9vw,7.5rem)] w-3/4 bg-sumi-800" />
            <div className="mt-8 space-y-3">
              <div className="h-4 w-full max-w-[60ch] bg-sumi-800" />
              <div className="h-4 w-full max-w-[52ch] bg-sumi-800" />
              <div className="h-4 w-full max-w-[40ch] bg-sumi-800" />
            </div>
          </div>
          <div className="hidden md:col-span-5 md:block">
            <div className="aspect-square w-full bg-sumi-800" />
          </div>
        </div>
      </div>
    </div>
  )
}
