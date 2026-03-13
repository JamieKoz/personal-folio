import { useEffect, useRef } from 'react'

type Props = {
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

function createProgram(gl: WebGLRenderingContext, vertSource: string, fragSource: string) {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertSource)
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragSource)
  if (!vertexShader || !fragmentShader) {
    return null
  }

  const program = gl.createProgram()
  if (!program) {
    return null
  }

  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)
  gl.deleteShader(vertexShader)
  gl.deleteShader(fragmentShader)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  return program
}

const vertexSource = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const simFragmentSource = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_prev;
uniform float u_time;
uniform vec2 u_texel;
uniform vec2 u_pointer;
uniform vec2 u_pointer_delta;
uniform float u_pointer_active;

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
  vec2 uv = v_uv;

  // Base flow field with very slow movement.
  vec2 flow = vec2(
    sin((uv.y + u_time * 0.025) * 8.0),
    cos((uv.x - u_time * 0.02) * 7.0)
  ) * 0.0016;

  // Pointer injects directional momentum into the "dye".
  float pointerDist = distance(uv, u_pointer);
  float influence = exp(-pointerDist * 34.0) * u_pointer_active;
  flow += u_pointer_delta * influence * 0.08;

  vec3 center = texture2D(u_prev, uv - flow).rgb;
  vec3 left = texture2D(u_prev, uv - vec2(u_texel.x, 0.0)).rgb;
  vec3 right = texture2D(u_prev, uv + vec2(u_texel.x, 0.0)).rgb;
  vec3 up = texture2D(u_prev, uv + vec2(0.0, u_texel.y)).rgb;
  vec3 down = texture2D(u_prev, uv - vec2(0.0, u_texel.y)).rgb;

  // Mild blur keeps movement fluid-looking.
  vec3 dye = mix(center, (left + right + up + down) * 0.25, 0.14);
  dye *= 0.992;

  // Full-spectrum cursor dye using HSV hue rotation.
  float hue = fract(u_time * 0.07 + pointerDist * 0.9 + length(u_pointer_delta) * 2.4);
  vec3 splashColor = hsv2rgb(vec3(hue, 0.82, 0.88));

  float splat = influence * (0.07 + length(u_pointer_delta) * 3.0);
  dye += splashColor * splat;

  gl_FragColor = vec4(clamp(dye, 0.0, 1.0), 1.0);
}
`

const displayFragmentSource = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_dye;
uniform float u_time;
uniform vec2 u_texel;

void main() {
  vec2 uv = v_uv;
  vec3 center = texture2D(u_dye, uv).rgb;
  vec3 blur = (
    texture2D(u_dye, uv + vec2(u_texel.x, 0.0)).rgb +
    texture2D(u_dye, uv - vec2(u_texel.x, 0.0)).rgb +
    texture2D(u_dye, uv + vec2(0.0, u_texel.y)).rgb +
    texture2D(u_dye, uv - vec2(0.0, u_texel.y)).rgb
  ) * 0.25;
  vec3 dye = mix(center, blur, 0.28);

  // Slow palette morph between night-water color schemes.
  vec3 deepA = vec3(0.01, 0.04, 0.09);
  vec3 midA = vec3(0.03, 0.10, 0.18);
  vec3 moonA = vec3(0.07, 0.18, 0.25);

  vec3 deepB = vec3(0.04, 0.03, 0.11);
  vec3 midB = vec3(0.10, 0.07, 0.22);
  vec3 moonB = vec3(0.18, 0.11, 0.28);

  vec3 deepC = vec3(0.01, 0.07, 0.10);
  vec3 midC = vec3(0.04, 0.15, 0.17);
  vec3 moonC = vec3(0.09, 0.24, 0.22);

  float cycle = u_time * 0.09;
  float mixAB = smoothstep(0.0, 1.0, (sin(cycle) + 1.0) * 0.5);
  float mixBC = smoothstep(0.0, 1.0, (sin(cycle + 2.094) + 1.0) * 0.5);
  float mixCA = smoothstep(0.0, 1.0, (sin(cycle + 4.188) + 1.0) * 0.5);

  vec3 deep = (deepA * mixCA + deepB * mixAB + deepC * mixBC) / (mixAB + mixBC + mixCA + 0.0001);
  vec3 mid = (midA * mixCA + midB * mixAB + midC * mixBC) / (mixAB + mixBC + mixCA + 0.0001);
  vec3 moon = (moonA * mixCA + moonB * mixAB + moonC * mixBC) / (mixAB + mixBC + mixCA + 0.0001);

  float grad = smoothstep(0.0, 1.0, uv.y);
  vec3 base = mix(deep, mid, grad);
  base = mix(base, moon, smoothstep(0.1, 1.0, uv.x * 0.45 + uv.y * 0.55));

  float shimmer = sin((uv.x + uv.y * 0.7) * 28.0 - u_time * 0.22) * 0.5 + 0.5;
  base += vec3(0.01, 0.02, 0.025) * smoothstep(0.65, 1.0, shimmer);

  vec3 tint = mix(vec3(0.78, 1.0, 1.06), vec3(1.02, 0.94, 1.08), (sin(cycle * 0.8) + 1.0) * 0.5);
  vec3 color = base + dye * tint;
  float vignette = smoothstep(1.2, 0.24, length((uv - 0.5) * vec2(1.1, 0.9)));
  color *= vignette;

  gl_FragColor = vec4(color, 0.48);
}
`

type RenderTarget = {
  texture: WebGLTexture
  framebuffer: WebGLFramebuffer
}

function createRenderTarget(gl: WebGLRenderingContext, width: number, height: number): RenderTarget | null {
  const texture = gl.createTexture()
  const framebuffer = gl.createFramebuffer()
  if (!texture || !framebuffer) {
    return null
  }

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)

  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)

  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  if (!complete) {
    gl.deleteTexture(texture)
    gl.deleteFramebuffer(framebuffer)
    return null
  }

  return { texture, framebuffer }
}

export function WebGLBackdrop({ className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }

    const gl = canvas.getContext('webgl', { alpha: true })
    if (!gl) {
      return
    }

    const simProgram = createProgram(gl, vertexSource, simFragmentSource)
    const displayProgram = createProgram(gl, vertexSource, displayFragmentSource)
    if (!simProgram || !displayProgram) {
      return
    }

    const simPositionLocation = gl.getAttribLocation(simProgram, 'a_position')
    const simPrevLocation = gl.getUniformLocation(simProgram, 'u_prev')
    const simTimeLocation = gl.getUniformLocation(simProgram, 'u_time')
    const simTexelLocation = gl.getUniformLocation(simProgram, 'u_texel')
    const simPointerLocation = gl.getUniformLocation(simProgram, 'u_pointer')
    const simPointerDeltaLocation = gl.getUniformLocation(simProgram, 'u_pointer_delta')
    const simPointerActiveLocation = gl.getUniformLocation(simProgram, 'u_pointer_active')

    const displayPositionLocation = gl.getAttribLocation(displayProgram, 'a_position')
    const displayDyeLocation = gl.getUniformLocation(displayProgram, 'u_dye')
    const displayTimeLocation = gl.getUniformLocation(displayProgram, 'u_time')
    const displayTexelLocation = gl.getUniformLocation(displayProgram, 'u_texel')

    const buffer = gl.createBuffer()
    if (!buffer) {
      return
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    let renderWidth = 0
    let renderHeight = 0
    let readTarget: RenderTarget | null = null
    let writeTarget: RenderTarget | null = null

    const pointer = { x: 0.5, y: 0.5 }
    const pointerTarget = { x: 0.5, y: 0.5 }
    const pointerDelta = { x: 0, y: 0, active: 0 }

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) {
        return
      }
      const nx = (clientX - rect.left) / rect.width
      const ny = 1 - (clientY - rect.top) / rect.height
      pointerTarget.x = Math.max(0, Math.min(1, nx))
      pointerTarget.y = Math.max(0, Math.min(1, ny))
      pointerDelta.active = 1
    }

    const onMove = (event: MouseEvent) => {
      updatePointer(event.clientX, event.clientY)
    }

    const onTouchMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch) {
        return
      }
      updatePointer(touch.clientX, touch.clientY)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('touchmove', onTouchMove, { passive: true })

    const swapTargets = () => {
      const temp = readTarget
      readTarget = writeTarget
      writeTarget = temp
    }

    const createTargets = (width: number, height: number) => {
      if (readTarget) {
        gl.deleteTexture(readTarget.texture)
        gl.deleteFramebuffer(readTarget.framebuffer)
      }
      if (writeTarget) {
        gl.deleteTexture(writeTarget.texture)
        gl.deleteFramebuffer(writeTarget.framebuffer)
      }

      readTarget = createRenderTarget(gl, width, height)
      writeTarget = createRenderTarget(gl, width, height)
    }

    const resize = () => {
      const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1))
      const width = Math.floor(canvas.clientWidth * dpr)
      const height = Math.floor(canvas.clientHeight * dpr)
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
      const targetScale = 0.9
      const maxSimPixels = 1_250_000
      const currentPixels = canvas.width * canvas.height
      const pixelScale = currentPixels > 0 ? Math.min(1, Math.sqrt(maxSimPixels / currentPixels)) : 1
      const simScale = Math.max(0.62, targetScale * pixelScale)
      const nextRenderWidth = Math.max(2, Math.floor(canvas.width * simScale))
      const nextRenderHeight = Math.max(2, Math.floor(canvas.height * simScale))
      if (nextRenderWidth !== renderWidth || nextRenderHeight !== renderHeight) {
        renderWidth = nextRenderWidth
        renderHeight = nextRenderHeight
        createTargets(renderWidth, renderHeight)
      }
    }

    let rafId = 0
    const start = performance.now()
    const frame = () => {
      resize()
      const t = (performance.now() - start) / 1000

      pointer.x += (pointerTarget.x - pointer.x) * 0.085
      pointer.y += (pointerTarget.y - pointer.y) * 0.085

      // Subtle autonomous drift to keep the water alive.
      if (pointerDelta.active < 0.02) {
        pointerTarget.x = 0.5 + Math.sin(t * 0.045) * 0.03
        pointerTarget.y = 0.5 + Math.cos(t * 0.05) * 0.03
      }

      if (!readTarget || !writeTarget) {
        rafId = requestAnimationFrame(frame)
        return
      }

      const deltaX = pointerTarget.x - pointer.x
      const deltaY = pointerTarget.y - pointer.y
      pointerDelta.x += (deltaX - pointerDelta.x) * 0.16
      pointerDelta.y += (deltaY - pointerDelta.y) * 0.16
      pointerDelta.active *= 0.965

      gl.useProgram(simProgram)
      gl.bindFramebuffer(gl.FRAMEBUFFER, writeTarget.framebuffer)
      gl.viewport(0, 0, renderWidth, renderHeight)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)

      gl.enableVertexAttribArray(simPositionLocation)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.vertexAttribPointer(simPositionLocation, 2, gl.FLOAT, false, 0, 0)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, readTarget.texture)
      if (simPrevLocation) {
        gl.uniform1i(simPrevLocation, 0)
      }
      if (simTimeLocation) {
        gl.uniform1f(simTimeLocation, t)
      }
      if (simTexelLocation) {
        gl.uniform2f(simTexelLocation, 1 / renderWidth, 1 / renderHeight)
      }
      if (simPointerLocation) {
        gl.uniform2f(simPointerLocation, pointer.x, pointer.y)
      }
      if (simPointerDeltaLocation) {
        gl.uniform2f(simPointerDeltaLocation, pointerDelta.x, pointerDelta.y)
      }
      if (simPointerActiveLocation) {
        gl.uniform1f(simPointerActiveLocation, pointerDelta.active)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      swapTargets()

      gl.useProgram(displayProgram)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.enableVertexAttribArray(displayPositionLocation)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.vertexAttribPointer(displayPositionLocation, 2, gl.FLOAT, false, 0, 0)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, readTarget.texture)
      if (displayDyeLocation) {
        gl.uniform1i(displayDyeLocation, 0)
      }
      if (displayTimeLocation) {
        gl.uniform1f(displayTimeLocation, t)
      }
      if (displayTexelLocation) {
        gl.uniform2f(displayTexelLocation, 1 / renderWidth, 1 / renderHeight)
      }
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      rafId = requestAnimationFrame(frame)
    }

    frame()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('touchmove', onTouchMove)

      if (readTarget) {
        gl.deleteTexture(readTarget.texture)
        gl.deleteFramebuffer(readTarget.framebuffer)
      }
      if (writeTarget) {
        gl.deleteTexture(writeTarget.texture)
        gl.deleteFramebuffer(writeTarget.framebuffer)
      }

      gl.deleteBuffer(buffer)
      gl.deleteProgram(simProgram)
      gl.deleteProgram(displayProgram)
    }
  }, [])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />
}
