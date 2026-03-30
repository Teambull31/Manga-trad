import { useState, useCallback } from 'react'

const STATUS_COLORS = {
  validated: { stroke: '#4ade80', fill: 'rgba(74, 222, 128, 0.1)' },
  needs_review: { stroke: '#fb923c', fill: 'rgba(251, 146, 60, 0.1)' },
  pending: { stroke: '#94a3b8', fill: 'rgba(148, 163, 184, 0.1)' }
}

function BubbleOverlay({
  bubbles = [],
  selectedBubbleId = null,
  onBubbleClick = () => {},
  onAddBubble = () => {},
  imageWidth = 0,
  imageHeight = 0
}) {
  const [drawing, setDrawing] = useState(null)

  const handleMouseDown = useCallback(
    (e) => {
      if (!e.shiftKey) return
      e.preventDefault()
      const svg = e.currentTarget
      const rect = svg.getBoundingClientRect()
      const scaleX = imageWidth / rect.width
      const scaleY = imageHeight / rect.height
      const x = (e.clientX - rect.left) * scaleX
      const y = (e.clientY - rect.top) * scaleY
      setDrawing({ startX: x, startY: y, currentX: x, currentY: y })
    },
    [imageWidth, imageHeight]
  )

  const handleMouseMove = useCallback(
    (e) => {
      if (!drawing) return
      const svg = e.currentTarget
      const rect = svg.getBoundingClientRect()
      const scaleX = imageWidth / rect.width
      const scaleY = imageHeight / rect.height
      const x = (e.clientX - rect.left) * scaleX
      const y = (e.clientY - rect.top) * scaleY
      setDrawing((prev) => ({ ...prev, currentX: x, currentY: y }))
    },
    [drawing, imageWidth, imageHeight]
  )

  const handleMouseUp = useCallback(() => {
    if (!drawing) return
    const x = Math.min(drawing.startX, drawing.currentX)
    const y = Math.min(drawing.startY, drawing.currentY)
    const w = Math.abs(drawing.currentX - drawing.startX)
    const h = Math.abs(drawing.currentY - drawing.startY)

    if (w > 10 && h > 10) {
      onAddBubble({
        x: Math.round(x),
        y: Math.round(y),
        w: Math.round(w),
        h: Math.round(h)
      })
    }

    setDrawing(null)
  }, [drawing, onAddBubble])

  return (
    <svg
      data-testid="bubble-overlay"
      className="absolute inset-0 w-full h-full"
      viewBox={`0 0 ${imageWidth} ${imageHeight}`}
      preserveAspectRatio="xMidYMid meet"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{ cursor: drawing ? 'crosshair' : 'default' }}
    >
      {bubbles.map((bubble) => {
        const colors = STATUS_COLORS[bubble.status] || STATUS_COLORS.pending
        const isSelected = bubble.id === selectedBubbleId
        return (
          <rect
            key={bubble.id}
            data-testid={`bubble-rect-${bubble.id}`}
            x={bubble.box.x}
            y={bubble.box.y}
            width={bubble.box.w}
            height={bubble.box.h}
            fill={colors.fill}
            stroke={colors.stroke}
            strokeWidth={isSelected ? 3 : 2}
            strokeDasharray={isSelected ? 'none' : '4 2'}
            style={{ cursor: 'pointer' }}
            onClick={(e) => {
              e.stopPropagation()
              onBubbleClick(bubble.id)
            }}
          />
        )
      })}

      {drawing && (
        <rect
          data-testid="drawing-rect"
          x={Math.min(drawing.startX, drawing.currentX)}
          y={Math.min(drawing.startY, drawing.currentY)}
          width={Math.abs(drawing.currentX - drawing.startX)}
          height={Math.abs(drawing.currentY - drawing.startY)}
          fill="rgba(99, 102, 241, 0.15)"
          stroke="#6366f1"
          strokeWidth={2}
          strokeDasharray="6 3"
        />
      )}
    </svg>
  )
}

export default BubbleOverlay
