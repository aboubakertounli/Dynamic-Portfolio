import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

// Parametric tube with a slowly turning, fluted cross-section.
const vertex = `
  attribute vec2 uv;
  uniform vec3 pose;
  varying vec3 normal;
  varying vec3 position;
  mat2 rotate(float a){
    return mat2(cos(a),sin(a),-sin(a),cos(a));
  }
  vec3 orient(vec3 s) {
    s.xy=rotate(pose.z*.63)*s.xy;
    s.yz=rotate(.21+pose.y)*s.yz;
    s.xz=rotate(-.26+pose.x)*s.xz;
    return s;
  }
  void main(){
    // Derive the two tangents alongside the position, sharing the wave terms.
    float u=uv.x, v=uv.y, t=pose.z;
    float a=2.*v-3.*u+t, b=3.*v+2.*u-t, c=3.*u+t;
    float lobe=sin(c), slope=3.*cos(c);
    float tube=.258+.048*sin(a)+.02*cos(b)+.022*lobe;
    float tubeU=-.144*cos(a)-.04*sin(b)+.022*slope;
    float tubeV=.096*cos(a)-.06*sin(b);
    vec2 radial=vec2(cos(u),sin(u));
    float r=.611+.035*lobe+tube*cos(v);
    vec3 du=vec3(radial*(.035*slope+tubeU*cos(v))+vec2(-radial.y,radial.x)*r,
                 .435*cos(3.*u-t)+tubeU*sin(v));
    vec3 dv=vec3(radial*(tubeV*cos(v)-tube*sin(v)),tubeV*sin(v)+tube*cos(v));
    normal=orient(normalize(cross(du,dv)));
    position=orient(vec3(radial*r,.145*sin(3.*u-t)+tube*sin(v)));
    gl_Position=vec4(position.xy,-position.z,.996-position.z*.055);
  }
`

// Reflections from a virtual photo studio with strip lights and a lime floor.
const fragment = `
  precision highp float;
  varying vec3 normal;
  varying vec3 position;
  float strip(float x,float a,float b,float blur) {
    return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));
  }
  void main(){
    vec3 n=normalize(normal);
    vec3 r=reflect(normalize(vec3(position.xy*.065,-1.)),n);
    float y=r.y+.23*r.x-.12*r.z;
    float light=.055+.27*pow(abs(y),2.);
    light+=strip(y,.1,.63,.035)*(.28+.63*smoothstep(.05,.62,y));
    light+=strip(y,.72,.94,.06)*.95;
    light+=strip(y,-.5,-.24,.06)*(.39+.46*r.z);
    light+=strip(r.x+.18*r.z,-.96,-.72,.025)*.9;
    light+=strip(r.x-.2*r.y,.69,.77,.025)*.92;
    light+=strip(y,-.09,-.064,.009)*.82;
    float rim=pow(1.-abs(n.z),3.);
    vec3 chrome=vec3(.985,.99,1.)*light+.52*rim;
    float lime=strip(y,-1.3,-.61,.05)*(.69+.32*r.x)+strip(y,.005,.05,.009)*.85;
    vec3 color=mix(chrome,vec3(.81,1.,.05)*(.96+.3*r.z),lime);
    gl_FragColor=vec4(color,1.);
  }
`

function setup(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true })
  if (!gl) return
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const vertices = [],
    faces = []
  const rows = 128,
    cols = 64
  for (let u = 0; u <= rows; u++)
    for (let v = 0; v <= cols; v++) {
      vertices.push((2 * Math.PI * u) / rows, (2 * Math.PI * v) / cols)
      const a = u * (cols + 1) + v,
        b = a + cols + 1
      if (u < rows && v < cols) faces.push(a, b, a + 1, b, b + 1, a + 1)
    }
  function buffer(target, data) {
    const handle = gl.createBuffer()
    gl.bindBuffer(target, handle)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return handle
  }
  const vertexBuffer = buffer(gl.ARRAY_BUFFER, new Float32Array(vertices))
  const faceBuffer = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces))
  const coord = gl.getAttribLocation(program, 'uv')
  gl.enableVertexAttribArray(coord)
  gl.vertexAttribPointer(coord, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.DEPTH_TEST)
  const pose = gl.getUniformLocation(program, 'pose')
  return {
    resize(size) {
      if (canvas.width === size) return
      canvas.width = canvas.height = size
      gl.viewport(0, 0, size, size)
    },
    draw(x, y, angle) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(pose, x, y, angle)
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0)
    },
    release() {
      gl.deleteBuffer(vertexBuffer)
      gl.deleteBuffer(faceBuffer)
      gl.deleteProgram(program)
    },
  }
}

export default function ChromeRing() {
  const canvas = useRef(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = canvas.current
    const hero = element.closest('section')
    let ring = setup(element)
    if (!ring) return
    let frame,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      spin = 0,
      turn = 0,
      angle = 0,
      last = 0
    function move(e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 1.2
      ty = (e.clientY / window.innerHeight - 0.5) * 1.2
    }
    function leave() {
      tx = ty = 0
    }
    function twirl() {
      spin += Math.PI * 2
    }
    function draw(now) {
      frame = requestAnimationFrame(draw)
      const delta = Math.min(now - last, 50)
      last = now
      angle += delta * 0.00043
      const follow = 1 - Math.pow(0.9, delta * 0.03)
      x += (tx - x) * follow
      y += (ty - y) * follow
      turn += (spin - turn) * (1 - Math.pow(0.93, delta * 0.03))
      ring?.draw(x, y + turn, angle + (window.scrollY / window.innerHeight) * 4)
    }
    function paint() {
      ring.draw(0, 0, 0.45)
      element.classList.add('ready')
    }
    function lost(e) {
      e.preventDefault()
      element.classList.remove('ready')
    }
    function restore() {
      ring = setup(element)
      if (ring) paint()
    }
    const size = new ResizeObserver(([entry]) => {
      if (!ring) return
      const pixels = entry.contentRect.width * Math.max(1.5, devicePixelRatio)
      ring.resize(Math.min(480, Math.max(128, Math.ceil(pixels * 1.1))))
      if (reduced) paint()
      else ring.draw(x, y + turn, angle)
    })
    size.observe(element)
    paint()
    const visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting && !reduced) frame = requestAnimationFrame(draw)
    })
    visibility.observe(element)
    element.addEventListener('webglcontextlost', lost)
    element.addEventListener('webglcontextrestored', restore)
    if (!reduced) {
      hero.addEventListener('pointermove', move)
      hero.addEventListener('pointerleave', leave)
      element.addEventListener('pointerdown', twirl)
    }
    return () => {
      size.disconnect()
      visibility.disconnect()
      cancelAnimationFrame(frame)
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', leave)
      element.removeEventListener('pointerdown', twirl)
      element.removeEventListener('webglcontextlost', lost)
      element.removeEventListener('webglcontextrestored', restore)
      ring?.release()
    }
  }, [reduced])
  return (
    <span className="sculpture">
      <canvas ref={canvas} width="480" height="480" />
    </span>
  )
}
