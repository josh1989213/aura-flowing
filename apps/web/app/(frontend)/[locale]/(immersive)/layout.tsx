/**
 * Immersive group: the demo takes the whole viewport, so there is no nav,
 * footer or top padding (design-system/pages/demo.md).
 */
export default function ImmersiveLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
