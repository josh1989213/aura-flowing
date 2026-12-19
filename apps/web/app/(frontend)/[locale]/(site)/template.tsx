import { PageTransition } from '@/components/motion/PageTransition'

// A template (unlike a layout) remounts on every navigation, which is what
// the route wipe needs to replay.
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PageTransition />
      {children}
    </>
  )
}
