import { useEffect, useMemo, useRef } from 'react'

export type StoryArcNode = {
  id: string
  label: string
  subtitle: string
}

type Props = {
  nodes: StoryArcNode[]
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
  const v = createShader(gl, gl.VERTEX_SHADER, vs)
  const f = createShader(gl, gl.FRAGMENT_SHADER, fs)
  if (!v || !f) {
    return null
  }
  const p = gl.createProgram()
  if (!p) {
    return null
  }
  gl.attachShader(p, v)
  gl.attachShader(p, f)
  gl.linkProgram(p)
  gl.deleteShader(v)
  gl.deleteShader(f)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p)
    return null
  }
  return p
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
uniform float u_pointMode;
varying vec3 v_color;
void main() {
  if (u_pointMode > 0.5) {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c);
    if (d > 0.25) {
      discard;
    }
    float glow = smoothstep(0.26, 0.01, d);
    gl_FragColor = vec4(v_color + glow * 0.28, 0.96);
    return;
  }
  gl_FragColor = vec4(v_color, 0.9);
}
`

export function WebGLStoryArc({ nodes, selectedId, onSelect, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const selectedIndex = useMemo(
    () => Math.max(0, nodes.findIndex((node) => node.id === selectedId)),
    [nodes, selectedId],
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

    const arcSegments = 60
    const leftX = -0.86
    const rightX = 0.86
    const width = rightX - leftX
    const baseY = -0.54
    const arcHeight = 0.72

    const arcX = new Float32Array(arcSegments + 1)
    const arcY = new Float32Array(arcSegments + 1)
    for (let i = 0; i <= arcSegments; i += 1) {
      const t = i / arcSegments
      const x = leftX + width * t
      const y = baseY + Math.sin(t * Math.PI) * arcHeight
      arcX[i] = x
      arcY[i] = y
    }

    const baseArcPos = new Float32Array(arcSegments * 4)
    const baseArcCol = new Float32Array(arcSegments * 6)
    const baseArcSize = new Float32Array(arcSegments * 2)
    const baseColor = [0.45, 0.47, 0.64]
    for (let i = 0; i < arcSegments; i += 1) {
      const o = i * 4
      baseArcPos[o] = arcX[i]
      baseArcPos[o + 1] = arcY[i]
      baseArcPos[o + 2] = arcX[i + 1]
      baseArcPos[o + 3] = arcY[i + 1]
      const c = i * 6
      baseArcCol.set(baseColor, c)
      baseArcCol.set(baseColor, c + 3)
      const s = i * 2
      baseArcSize[s] = 1
      baseArcSize[s + 1] = 1
    }

    const nodePos = new Float32Array(nodes.length * 2)
    const nodeCol = new Float32Array(nodes.length * 3)
    const nodeSize = new Float32Array(nodes.length)
    const idleNode = [0.88, 0.55, 0.95]
    const activeNode = [0.42, 0.78, 1.0]
    nodes.forEach((_, i) => {
      const t = nodes.length <= 1 ? 0.5 : i / (nodes.length - 1)
      const x = leftX + width * t
      const y = baseY + Math.sin(t * Math.PI) * arcHeight
      const o = i * 2
      nodePos[o] = x
      nodePos[o + 1] = y
      nodeSize[i] = i === selectedIndex ? 19 : 11
      nodeCol.set(i <= selectedIndex ? activeNode : idleNode, i * 3)
    })

    const basePosBuffer = gl.createBuffer()
    const baseColBuffer = gl.createBuffer()
    const baseSizeBuffer = gl.createBuffer()
    const progressPosBuffer = gl.createBuffer()
    const progressColBuffer = gl.createBuffer()
    const progressSizeBuffer = gl.createBuffer()
    const nodePosBuffer = gl.createBuffer()
    const nodeColBuffer = gl.createBuffer()
    const nodeSizeBuffer = gl.createBuffer()
    if (
      !basePosBuffer ||
      !baseColBuffer ||
      !baseSizeBuffer ||
      !progressPosBuffer ||
      !progressColBuffer ||
      !progressSizeBuffer ||
      !nodePosBuffer ||
      !nodeColBuffer ||
      !nodeSizeBuffer
    ) {
      return
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, basePosBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, baseArcPos, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, baseColBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, baseArcCol, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, baseSizeBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, baseArcSize, gl.STATIC_DRAW)

    gl.bindBuffer(gl.ARRAY_BUFFER, nodePosBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, nodePos, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeColBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, nodeCol, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeSizeBuffer)
    gl.bufferData(gl.ARRAY_BUFFER, nodeSize, gl.DYNAMIC_DRAW)

    const progressColorA = [0.25, 0.72, 0.95]
    const progressColorB = [0.91, 0.32, 0.83]

    const resize = () => {
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      const w = Math.floor(canvas.clientWidth * dpr)
      const h = Math.floor(canvas.clientHeight * dpr)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const bindBuffers = (pos: WebGLBuffer, col: WebGLBuffer, size: WebGLBuffer) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, pos)
      gl.enableVertexAttribArray(positionLoc)
      gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, col)
      gl.enableVertexAttribArray(colorLoc)
      gl.vertexAttribPointer(colorLoc, 3, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ARRAY_BUFFER, size)
      gl.enableVertexAttribArray(sizeLoc)
      gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, 0, 0)
    }

    gl.useProgram(program)
    let raf = 0
    const frame = () => {
      resize()
      const t = performance.now() * 0.0023
      const progressSegments = Math.max(1, Math.floor((selectedIndex / Math.max(1, nodes.length - 1)) * arcSegments))

      const progressPos = new Float32Array(progressSegments * 4)
      const progressCol = new Float32Array(progressSegments * 6)
      const progressSize = new Float32Array(progressSegments * 2)
      for (let i = 0; i < progressSegments; i += 1) {
        const o = i * 4
        progressPos[o] = arcX[i]
        progressPos[o + 1] = arcY[i]
        progressPos[o + 2] = arcX[i + 1]
        progressPos[o + 3] = arcY[i + 1]
        const mixAmount = i / Math.max(1, progressSegments - 1)
        const c = i * 6
        const lineColor: [number, number, number] = [
          progressColorA[0] * (1 - mixAmount) + progressColorB[0] * mixAmount,
          progressColorA[1] * (1 - mixAmount) + progressColorB[1] * mixAmount,
          progressColorA[2] * (1 - mixAmount) + progressColorB[2] * mixAmount,
        ]
        progressCol.set(lineColor, c)
        progressCol.set(lineColor, c + 3)
        const s = i * 2
        progressSize[s] = 1
        progressSize[s + 1] = 1
      }

      nodes.forEach((_, i) => {
        const isSelected = i === selectedIndex
        nodeSize[i] = isSelected ? 17 + ((Math.sin(t * 2.1) + 1) * 0.5) * 8 : 11
        nodeCol.set(i <= selectedIndex ? activeNode : idleNode, i * 3)
      })
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeSizeBuffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, nodeSize)
      gl.bindBuffer(gl.ARRAY_BUFFER, nodeColBuffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, nodeCol)

      gl.bindBuffer(gl.ARRAY_BUFFER, progressPosBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, progressPos, gl.DYNAMIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER, progressColBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, progressCol, gl.DYNAMIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER, progressSizeBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, progressSize, gl.DYNAMIC_DRAW)

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)

      if (pointModeLoc) {
        gl.uniform1f(pointModeLoc, 0)
      }
      bindBuffers(basePosBuffer, baseColBuffer, baseSizeBuffer)
      gl.drawArrays(gl.LINES, 0, arcSegments * 2)
      bindBuffers(progressPosBuffer, progressColBuffer, progressSizeBuffer)
      gl.drawArrays(gl.LINES, 0, progressSegments * 2)

      if (pointModeLoc) {
        gl.uniform1f(pointModeLoc, 1)
      }
      bindBuffers(nodePosBuffer, nodeColBuffer, nodeSizeBuffer)
      gl.drawArrays(gl.POINTS, 0, nodes.length)

      raf = requestAnimationFrame(frame)
    }
    frame()

    return () => {
      cancelAnimationFrame(raf)
      gl.deleteBuffer(basePosBuffer)
      gl.deleteBuffer(baseColBuffer)
      gl.deleteBuffer(baseSizeBuffer)
      gl.deleteBuffer(progressPosBuffer)
      gl.deleteBuffer(progressColBuffer)
      gl.deleteBuffer(progressSizeBuffer)
      gl.deleteBuffer(nodePosBuffer)
      gl.deleteBuffer(nodeColBuffer)
      gl.deleteBuffer(nodeSizeBuffer)
      gl.deleteProgram(program)
    }
  }, [nodes, selectedIndex])

  return (
    <div className={className}>
      <canvas ref={canvasRef} className="story-arc-canvas" aria-hidden="true" />
      <div className="story-arc-labels" role="tablist" aria-label="Story arc chapters">
        {nodes.map((node, index) => (
          <button
            key={node.id}
            className={node.id === selectedId ? 'active' : ''}
            onClick={() => onSelect(node.id)}
            role="tab"
            aria-selected={node.id === selectedId}
          >
            <span>Chapter {index + 1}</span>
            <small>{node.label}</small>
            <em>{node.subtitle}</em>
          </button>
        ))}
      </div>
    </div>
  )
}
