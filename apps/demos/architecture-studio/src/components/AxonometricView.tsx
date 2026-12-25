import React, { useState } from 'react'

interface AxonometricViewProps {
  children: React.ReactNode
  className?: string
}

export const AxonometricView: React.FC<AxonometricViewProps> = ({ children, className = '' }) => {
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className={`axonometric-offset ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        perspective: '1000px',
        transformStyle: 'preserve-3d',
        transform: hovered
          ? 'translate(var(--axo-x), var(--axo-y)) translateZ(20px) rotateX(2deg) rotateY(-2deg)'
          : 'translate(var(--axo-x), var(--axo-y)) translateZ(0px) rotateX(0deg) rotateY(0deg)',
        transition: 'transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      {children}
      <svg
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <line x1="0" y1="0" x2="100%" y2="100%" className="axonometric-line" />
      </svg>
    </div>
  )
}

export default AxonometricView