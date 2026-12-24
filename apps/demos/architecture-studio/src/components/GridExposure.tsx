import React, { useEffect, useRef } from 'react'

interface GridExposureProps {
  children: React.ReactNode
  className?: string
}

export const GridExposure: React.FC<GridExposureProps> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    let rafId: number
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      targetX = (e.clientX - centerX) * 0.02
      targetY = (e.clientY - centerY) * 0.02
    }

    const animate = () => {
      currentX += (targetX - currentX) * 0.08
      currentY += (targetY - currentY) * 0.08
      el.style.setProperty('--grid-offset-x', `${currentX}px`)
      el.style.setProperty('--grid-offset-y', `${currentY}px`)
      rafId = requestAnimationFrame(animate)
    }

    el.addEventListener('mousemove', handleMouseMove)
    rafId = requestAnimationFrame(animate)

    return () => {
      el.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      ref={ref}
      className={`grid-exposure ${className}`}
      style={{
        '--grid-offset-x': '0px',
        '--grid-offset-y': '0px',
      } as React.CSSProperties}
    >
      {children}
    </div>
  )
}

export default GridExposure