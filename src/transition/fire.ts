// Full-screen fire wall (WebGL1 fragment shader). `h` = flame front height (0 bottom .. 1.4 covers all);
// `wipe` = x (0..1) left of which the fire has burnt away, with a glowing burn edge.
const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform float h; uniform float wipe;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 ramp(float x){
  vec3 c=mix(vec3(.05,0.,0.),vec3(.55,.04,.02),smoothstep(.0,.35,x));
  c=mix(c,vec3(1.,.38,.04),smoothstep(.3,.65,x));
  c=mix(c,vec3(1.,.82,.35),smoothstep(.62,.88,x));
  return mix(c,vec3(1.,.98,.85),smoothstep(.88,1.,x));
}
void main(){
  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y; vec2 p=vec2(uv.x*asp,uv.y);
  float n=fbm(p*vec2(3.,2.)+vec2(0.,-t*1.6));
  float n2=fbm(p*vec2(7.,4.)+vec2(t*.2,-t*3.2));
  float front=h+(n-.5)*.38+(n2-.5)*.16;
  float d=front-uv.y;
  // flame tongues near the front, smouldering embers below
  float tongue=smoothstep(-.18,.04,d)*(1.-smoothstep(.05,.5,d));
  float flame=tongue*(.55+.9*n2);
  float ember=smoothstep(.02,.3,d);
  // rising sheets of flame across the whole cover, darker smoky heart behind the gate
  float sheet=fbm(p*vec2(2.2,1.3)+vec2(0.,-t*1.9));
  float lick=fbm(p*vec2(5.,2.5)+vec2(t*.15,-t*3.));
  vec2 c=(uv-vec2(.5,.52))*vec2(asp,1.);
  float heart=exp(-dot(c,c)*5.);
  float heat0=.18+sheet*.55+pow(lick,3.)*.9;
  float heat=max(flame, ember*heat0*(1.-.55*heart));
  vec3 col=ramp(clamp(heat,0.,1.));
  float a=clamp(max(smoothstep(-.02,.06,d), flame*1.4),0.,1.);
  // burn-away wipe
  float e=uv.x-(wipe+(fbm(vec2(uv.y*6.,t))-.5)*.12);
  if(wipe>-0.5){
    float burn=1.-smoothstep(0.,.07,e);
    col=mix(col,ramp(1.),burn*step(0.,e));
    a*=smoothstep(-.005,.01,e);
  }
  gl_FragColor=vec4(col*a,a);
}`;

export type Fire = { draw: (t: number, h: number, wipe: number) => void; dispose: () => void };

const cache = new WeakMap<HTMLCanvasElement, Fire>();

export function createFire(cv: HTMLCanvasElement): Fire | null {
  const hit = cache.get(cv);
  if (hit) return hit;
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl || gl.isContextLost()) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type); if (!s) return null; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; } return s; };
  const pr = gl.createProgram();
  const vertex = sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}');
  const fragment = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!pr || !vertex || !fragment) { gl.deleteProgram(pr); gl.deleteShader(vertex); gl.deleteShader(fragment); return null; }
  gl.attachShader(pr, vertex);
  gl.attachShader(pr, fragment);
  gl.linkProgram(pr);
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl.deleteProgram(pr); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (k: string) => gl.getUniformLocation(pr, k);
  const [ur, ut, uh, uw] = [u('r'), u('t'), u('h'), u('wipe')];
  const fire: Fire = {
    draw(t, h, wipe) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(ur, cv.width, cv.height);
      gl.uniform1f(ut, t); gl.uniform1f(uh, h); gl.uniform1f(uw, wipe);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    // release the GPU context only once the canvas has really left the page (StrictMode re-runs effects)
    dispose() { setTimeout(() => { if (!cv.isConnected) { cache.delete(cv); gl.deleteBuffer(buf); gl.deleteProgram(pr); gl.getExtension('WEBGL_lose_context')?.loseContext(); } }, 0); },
  };
  cache.set(cv, fire);
  return fire;
}
