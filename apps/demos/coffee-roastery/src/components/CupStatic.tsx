import cupStatic from '../assets/cup-static.webp'
import './CupStatic.css'

export type CupStaticProps = {
  className?: string
}

// reduced-motion 降級：不載入 three.js，顯示靜態杯與拉花 WebP；
// 一般模式亦重用為 3D 首幀前的占位。
export function CupStatic({ className }: CupStaticProps) {
  return (
    <img
      className={`cup-stage__canvas cup-stage__static${className ? ` ${className}` : ''}`}
      src={cupStatic}
      alt=""
      aria-hidden="true"
    />
  )
}
