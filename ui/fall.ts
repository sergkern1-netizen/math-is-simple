/**
 * Падение в чёрную дыру: снимок главного экрана искривляется и закручивается к её краю,
 * край раскрывается, а внутри видна глубина, стенки которой проносятся мимо. Рисует видеокарта.
 */

const VERTEX = 'attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }'
const FRAGMENT = `
precision highp float;
uniform sampler2D sky;
uniform vec2 size, hole;     // точки экрана, начало слева сверху
uniform float r0;            // радиус тени на главном экране
uniform float rim;           // во сколько раз край шире, чем там
uniform float swirl, pull;   // насколько небо закручено и втянуто
uniform float flow;          // сколько пройдено в глубину
uniform float depth, glow;   // видно ли, что внутри, и как горит край
uniform float veil, leave;   // общая видимость и просвет, в котором открывается занятие

float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float gas(vec3 p) { return noise(p) * .55 + noise(p * 2.3 + 7.) * .29 + noise(p * 4.9 + 3.) * .16; }

/** Стенки колодца: k это доля пути от середины до края, дальнее у середины. */
vec3 well(float k, float a) {
  float l = log(max(k, .004));
  float v = l - flow;
  float turned = a - l * 1.15 - flow * .22;
  vec3 at = vec3(cos(turned) * 3.1, sin(turned) * 3.1, v * 1.15);
  float cloud = gas(at + 11.);
  float thread = gas(vec3(cos(turned) * 11., sin(turned) * 11., v * .75));
  float near = pow(k, 1.15);
  vec3 c = vec3(.34, .035, .085) * smoothstep(.3, .75, cloud) * 1.5 * near;
  c += vec3(.95, .24, .22) * pow(smoothstep(.46, .82, thread), 2.) * near * 1.1;
  c += vec3(1., .74, .56) * pow(smoothstep(.62, .86, thread * .7 + cloud * .4), 3.) * near * 1.2;
  // Кольца света, пойманного по дороге: по ним и видно, что летишь вглубь.
  float lap = fract(v * .62);
  float ring = exp(-pow((lap - .5) * 19., 2.));
  c += vec3(1., .5, .4) * ring * (.35 + .65 * cloud) * pow(k, .8) * .55;
  // Звёзды, вытянутые в нити.
  float lane = (turned / 6.2831853 + 8.) * 74.;
  float id = floor(lane);
  float slot = v * .9 + hash(vec3(mod(id, 74.), 3., 1.)) * 9.;
  float lit = step(.74, hash(vec3(mod(id, 74.), floor(slot), 5.)));
  float side = exp(-pow((fract(lane) - .5) * 5.2, 2.));
  c += vec3(1., .87, .8) * lit * side * pow(sin(3.14159 * fract(slot)), 6.) * near * 1.1;
  return c;
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 p = (px - hole) / r0;
  float r = length(p), a = atan(p.y, p.x), k = r / rim;

  // Снаружи: чем ближе к краю, тем сильнее закручено и втянуто.
  float out_ = max(k, 1.);
  float bent = a - swirl / (out_ * out_);
  float from = 1. + (out_ - 1.) * (1. + pull / out_);
  vec2 q = (hole + r0 * from * vec2(cos(bent), sin(bent))) / size;
  vec2 far = abs(q - .5) - .5;
  vec3 c = texture2D(sky, clamp(q, 0., 1.)).rgb * (1. - smoothstep(0., .22, max(far.x, far.y)));
  c *= 1. + glow * .5 / out_;

  // Внутри: глубина.
  float inside = 1. - smoothstep(rim - .03, rim + .03, r);
  if (inside > 0. && depth > 0.) c = mix(c, mix(c, well(min(k, 1.), a), depth), inside);

  // Край: тонкое кольцо и свечение вокруг.
  float d = abs(r - rim);
  float spark = .62 + .38 * gas(vec3(cos(a - flow * .5) * 2.4, sin(a - flow * .5) * 2.4, flow * .4));
  c += glow * spark * (vec3(1., .8, .64) * exp(-d * 15.) * 1.05 + vec3(.82, .19, .2) * exp(-d * 3.1) * .5);

  c = c / (1. + max(0., max(c.r, max(c.g, c.b)) - .92));
  c += (hash(vec3(px, flow)) - .5) / 190.;
  // Занятие открывается из глубины: сперва прозрачна середина, стенки уходят за край последними.
  float whole = length(max(hole, size - hole)) / r0;
  float shown = veil * smoothstep(leave * 1.7 - .7, leave * 1.7, r / whole + .0001);
  gl_FragColor = vec4(c * shown, shown);
}`

export interface Pose { rim: number; swirl: number; pull: number; flow: number; depth: number; glow: number; veil: number; leave: number }

const smooth = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t) }
/** К этой доле пути край ушёл за экран: здесь один экран сменяется другим. */
export const INSIDE = 0.56

/** Как всё выглядит в доле пути x от 0 до 1. whole: во сколько раз край должен раскрыться, чтобы закрыть экран. */
export function poseAt(x: number, whole: number): Pose {
  const near = Math.min(1, x / INSIDE)
  return {
    rim: 1 + 0.16 * smooth(0, 0.3, x) + (whole * 1.12 - 1) * near ** 4.2,
    swirl: 3.6 * near ** 2.1, pull: 3.2 * near ** 1.7,
    flow: 0.9 * x + 4.4 * x ** 2.3,
    depth: smooth(0.02, 0.34, x), glow: smooth(0, 0.22, x) * (1 - smooth(INSIDE * 0.86, INSIDE, x)),
    veil: smooth(0, 0.07, x), leave: smooth(INSIDE + 0.12, 1, x),
  }
}

export interface Fall {
  /** Снимок неба главного экрана: дальше искривляется он. */
  shoot: () => void
  frame: (x: number) => void
  hide: () => void
}

/** Собирает небо главного экрана в одну картинку так, как оно стоит на экране. */
function photograph(to: HTMLCanvasElement, app: DOMRect, scale: number): void {
  to.width = Math.round(app.width * scale)
  to.height = Math.round(app.height * scale)
  const g = to.getContext('2d')!
  g.fillStyle = getComputedStyle(document.querySelector('#home')!).backgroundColor
  g.fillRect(0, 0, to.width, to.height)
  for (const part of document.querySelectorAll<HTMLImageElement | HTMLCanvasElement>('#home .scene img, #home .scene canvas')) {
    if (part instanceof HTMLImageElement ? !part.naturalWidth : !part.width) continue
    const at = part.getBoundingClientRect()
    g.globalAlpha = Number(getComputedStyle(part).opacity)
    g.drawImage(part, (at.left - app.left) * scale, (at.top - app.top) * scale, at.width * scale, at.height * scale)
  }
}

/** Радиус тени и место дыры на картинке главного экрана. */
const SHADOW = 62
const HOLE_AT = 420 / 720

/** null: видеокарта недоступна, переход будет обычным растворением. */
export function createFall(canvas: HTMLCanvasElement): Fall | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const program = gl.createProgram()!
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    for (const shader of gl.getAttachedShaders(program) ?? []) console.warn(gl.getShaderInfoLog(shader))
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(program, 'at')
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, name, value)

  const places = new Map<string, WebGLUniformLocation | null>()
  const set = (name: string, ...value: number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name))
    if (value.length > 1) gl.uniform2f(places.get(name)!, value[0]!, value[1]!)
    else gl.uniform1f(places.get(name)!, value[0]!)
  }
  const picture = document.createElement('canvas')
  let whole = 10
  return {
    shoot() {
      const app = document.querySelector('#app')!.getBoundingClientRect()
      const scene = document.querySelector('#home .scene')!.getBoundingClientRect()
      const scale = Math.min(devicePixelRatio || 1, 2)
      photograph(picture, app, scale)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture)
      // Считать каждую точку экрана телефона незачем: газ и так размыт.
      const fine = Math.min(devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(app.width * fine)
      canvas.height = Math.round(app.height * fine)
      gl.viewport(0, 0, canvas.width, canvas.height)
      const [x, y] = [scene.left - app.left + scene.width / 2, scene.top - app.top + scene.height * HOLE_AT]
      const radius = SHADOW * scene.width / 480
      whole = Math.hypot(Math.max(x, app.width - x), Math.max(y, app.height - y)) / radius
      set('size', canvas.width, canvas.height)
      set('hole', x * fine, y * fine)
      set('r0', radius * fine)
    },
    frame(x) {
      for (const [name, value] of Object.entries(poseAt(x, whole))) set(name, value)
      canvas.style.visibility = 'visible'
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    hide() { canvas.style.visibility = 'hidden' },
  }
}
