import { useEffect, useMemo, useRef } from 'react'

export type TimelineEvent = {
  id: string
  date: string
  title: string
}

type Props = {
  events: TimelineEvent[]
  selectedId: string
  onSelect: (id: string) => void
  className?: string
}

function createShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) {
    return null
  }
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl: WebGLRenderingContext, vs: string, fs: string) {
  const vShader = createShader(gl, gl.VERTEX_SHADER, vs)
  const fShader = createShader(gl, gl.FRAGMENT_SHADER, fs)
  if (!vShader || !fShader) {
    return null
  }
  const program = gl.createProgram()
  if (!program) {
    return null
  }
  gl.attachShader(program, vShader)
  gl.attachShader(program, fShader)
  gl.linkProgram(program)
  gl.deleteShader(vShader)
  gl.deleteShader(fShader)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  return program
}

const vertexSource = `
attribute vec2 a_position;
attribute float a_size;
attribute vec3 a_color;
varying vec3 v_color;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  gl_PointSize = a_size;
  v_color = a_color;
}
`

const fragmentSource = `
precision mediump float;
varying vec3 v_color;
uniform float u_pointMode;
void main() {
  if (u_pointMode > 0.5) {
    vec2 c = gl_PointCoord - 0.5;
    float dist = dot(c, c);
    if (dist > 0.25) {
      discard;
    }
    float glow = smoothstep(0.25, 0.02, dist);
    gl_FragColor = vec4(v_color + glow * 0.25, 0.95);
    return;
  }
  gl_FragColor = vec4(v_color, 0.85);
}
`

export function WebGLTimeline({ events, selectedId, onSelect, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const points = useMemo(
    () =>
      events.map((event, index) => ({
        id: event.id,
        xRatio: events.length <= 1 ? 0.5 : index / (events.length - 1),
      })),
    [events],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true })
    if (!gl) {
      return
    }
    const program = createProgram(gl, vertexSource, fragmentSource)
    if (!program) {
      return
    }

    const positionLoc = gl.getAttribLocation(program, 'a_position')
    const sizeLoc = gl.getAttribLocation(program, 'a_size')
    const colorLoc = gl.getAttribLocation(program, 'a_color')
    const pointModeLoc = gl.getUniformLocation(program, 'u_pointMode')

    const linePosBuffer = gl.createBuffer()
    const lineColorBuffer = gl.createBuffer()
    const lineSizeBuffer = gl.createBuffer()
    const pointPosBuffer = gl.createBuffer()
    const pointColorBuffer = gl.createBuffer()
    const pointSizeBuffer = gl.createBuffer()
    if (
      !linePosBuffer ||
      !lineColorBuffer ||
      !lineSizeBuffer ||
      !pointPosBuffer ||
      !pointColorBuffer ||
      !pointSizeBuffer
    ) {
      return
    }

    const timelineY = -0.05
    const startX = -0.92
    const endX = 0.92
    const baseColor = [0.54, 0.58, 0.8]
    const activeColor = [0.49, 0.78, 1]
    const idleColor = [0.92, 0.56, 0.98]

    const selectedIndex = Math.max(
      0,
      events.findIndex((event) => event.id === selectedId),
    )

    const linePositions = new Float32Array(points.length * 4)
    const lineSizes = new Float32Array(points.length * 2)
    const lineColors = new Float32Array(points.length * 6)

    points.forEach((point, i) => {
      const x = startX + point.xRatio * (endX - startX)
      const lineOffset = i * 4
      linePositions[lineOffset] = x
      linePositions[lineOffset + 1] = timelineY
      linePositions[lineOffset + 2] = x
      linePositions[lineOffset + 3] = timelineY + 0.22

      const sizeOffset = i * 2
      lineSizes[sizeOffset] = 1
      lineSizes[sizeOffset + 1] = 1

      const isPassed = i <= selectedIndex
      const color = isPassed ? activeColor : baseColor
      const colorOffset = i * 6
      lineColors.set(color, colorOffset)
      lineColors.set(color, colorOffset + 3)
    })

    const segmentPositions = new Float32Array((points.length - 1) * 4)
    const segmentSizes = new Float32Array((points.length - 1) * 2)
    const segmentColors = new Float32Array((points.length - 1) * 6)
    for (let i = 0; i < points.length - 1; i += 1) {
      const x1 = startX + points[i].xRatio * (endX - startX)
      const x2 = startX + points[i + 1].xRatio * (endX - startX)
      const offset = i * 4
      segmentPositions[offset] = x1
      segmentPositions[offset + 1] = timelineY
      segmentPositions[offset + 2] = x2
      segmentPositions[offset + 3] = timelineY

      const sizeOffset = i * 2
      segmentSizes[sizeOffset] = 1
      segmentSizes[sizeOffset + 1] = 1

      const isPassed = i < selectedIndex
      const color = isPassed ? activeColor : baseColor
      const colorOffset = i * 6
      segmentColors.set(color, colorOffset)
      segmentColors.set(color, colorOffset + 3)
    }

    const pulse = (Math.sin(performance.now() * 0.003) + 1) * 0.5
    const pointPositions = new Float32Array(points.length * 2)
    const pointSizes = new Float32Array(points.length)
    const pointColors = new Float32Array(points.length * 3)
    points.forEach((point, i) => {
      const x = startX + point.xRatio * (endX - startX)
      const offset = i * 2
      pointPositions[offset] = x
      pointPositions[offset + 1] = timelineY
      const selected = i === selectedIndex
      pointSizes[i] = selected ? 17 + pulse * 7 : 11
      pointColors.set(selected ? activeColor : idleColor, i * 3)
    })

    gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, linePositions, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, lineColorBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, lineColors, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, lineSizeBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, lineSizes, gl.STATIC_DRAW)

    const segmentPosBuffer = gl.createBuffer()
    const segmentColorBuffer = gl.createBuffer()
    const segmentSizeBuffer = gl.createBuffer()
    if (!segmentPosBuffer || !segmentColorBuffer || !segmentSizeBuffer) {
      return
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, segmentPosBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, segmentPositions, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, segmentColorBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, segmentColors, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, segmentSizeBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, segmentSizes, gl.STATIC_DRAW)

    gl.bindBuffer(gl.ARRAY_BUFFER, pointPosBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, pointPositions, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, pointColorBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, pointColors, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, pointSizeBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, pointSizes, gl.DYNAMIC_DRAW)

    const resize = () => {
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      const width = Math.floor(canvas.clientWidth * dpr)
      const height = Math.floor(canvas.clientHeight * dpr)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const drawLines = (posBuffer: WebGLBuffer, colorBuffer: WebGLBuffer, sizeBuffer: WebGLBuffer, count: number) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer)
      gl.enableVertexAttribArray(positionLoc)
      gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0)

      gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer)
      gl.enableVertexAttribArray(colorLoc)
      gl.vertexAttribPointer(colorLoc, 3, gl.FLOAT, false, 0, 0)

      gl.bindBuffer(gl.ARRAY_BUFFER, sizeBuffer)
      gl.enableVertexAttribArray(sizeLoc)
      gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0)

      if (pointModeLoc) {
        gl.uniform1f(pointModeLoc, 0)
      }
      gl.drawArrays(gl.LINES, 0, count)
    }

    const drawPoints = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, pointPosBuffer)
      gl.enableVertexAttribArray(positionLoc)
      gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0)

      gl.bindBuffer(gl.ARRAY_BUFFER, pointColorBuffer)
      gl.enableVertexAttribArray(colorLoc)
      gl.vertexAttribPointer(colorLoc, 3, gl.FLOAT, false, 0, 0)

      gl.bindBuffer(gl.ARRAY_BUFFER, pointSizeBuffer)
      gl.enableVertexAttribArray(sizeLoc)
      gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0)

      if (pointModeLoc) {
        gl.uniform1f(pointModeLoc, 1)
      }
      gl.drawArrays(gl.POINTS, 0, points.length)
    }

    gl.useProgram(program)
    let rafId = 0
    const render = () => {
      resize()

      const t = performance.now() * 0.003
      points.forEach((_, i) => {
        const selected = i === selectedIndex
        pointSizes[i] = selected ? 16 + ((Math.sin(t * 2.0) + 1) * 0.5) * 8 : 11
        pointColors.set(selected ? activeColor : idleColor, i * 3)
      })
      gl.bindBuffer(gl.ARRAY_BUFFER, pointSizeBuffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pointSizes)
      gl.bindBuffer(gl.ARRAY_BUFFER, pointColorBuffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pointColors)

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)

      drawLines(segmentPosBuffer, segmentColorBuffer, segmentSizeBuffer, (points.length - 1) * 2)
      drawLines(linePosBuffer, lineColorBuffer, lineSizeBuffer, points.length * 2)
      drawPoints()
      rafId = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(rafId)
      gl.deleteBuffer(linePosBuffer)
      gl.deleteBuffer(lineColorBuffer)
      gl.deleteBuffer(lineSizeBuffer)
      gl.deleteBuffer(segmentPosBuffer)
      gl.deleteBuffer(segmentColorBuffer)
      gl.deleteBuffer(segmentSizeBuffer)
      gl.deleteBuffer(pointPosBuffer)
      gl.deleteBuffer(pointColorBuffer)
      gl.deleteBuffer(pointSizeBuffer)
      gl.deleteProgram(program)
    }
  }, [events, points, selectedId])

  return (
    <div className={className}>
      <canvas ref={canvasRef} className="journey-canvas" aria-hidden="true" />
      <div className="journey-dates" role="tablist" aria-label="Journey points">
        {events.map((event) => (
          <button
            key={event.id}
            className={event.id === selectedId ? 'active' : ''}
            role="tab"
            aria-selected={event.id === selectedId}
            onClick={() => onSelect(event.id)}
          >
            <span>{event.date}</span>
            <small>{event.title}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
