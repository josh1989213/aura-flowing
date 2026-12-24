import React, { useState } from 'react'

interface MaterialStackProps {
  children: React.ReactNode
  className?: string
}

export const MaterialStack: React.FC<MaterialStackProps> = ({ children, className = '' }) => {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className={`concrete-noise material-stack ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        '--material-hover': hovered ? '1' : '0',
      } as React.CSSProperties}
    >
      {children}
    </div>
  )
}

export default MaterialStack