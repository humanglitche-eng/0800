/* metal.js — el metal líquido y el vidrio de 0800webs.com
   Un solo lienzo fijo detrás de la página dibuja tres cosas:
   · el fondo perlado,
   · el «0800» de metal iridiscente (elemento con data-metal: marca el lugar),
   · la refracción de cada panel con data-vidrio.
   Al ser un shader propio, el vidrio refracta en todos los navegadores con WebGL
   (el filtro SVG de backdrop solo anda en Chrome). Sin WebGL queda el CSS. */
(function () {
  var raiz = document.documentElement;
  var lienzo = document.getElementById('metal');
  if (!lienzo) return;
  var gl = lienzo.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  var MAX = 10;
  var quieto = matchMedia('(prefers-reduced-motion: reduce)');
  var tactil = matchMedia('(pointer: coarse)').matches;

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FS = [
  '#ifdef GL_FRAGMENT_PRECISION_HIGH',
  'precision highp float;',
  '#else',
  'precision mediump float;',
  '#endif',
  'uniform vec2 R;uniform float T;uniform float S;',      // tamaño css, tiempo, scroll en px
  'uniform float E;',                                     // px del lienzo por px css
  'uniform vec4 M;uniform float A;',                      // metal: centro x,y · alto · visible; A = apilado
  'uniform vec3 P;',                                      // puntero x,y · presencia
  'uniform vec4 V['+MAX+'];uniform float Q['+MAX+'];uniform float N;uniform float F;',
  'vec3 film(float x){return .5+.5*cos(6.2832*(x+vec3(.0,.33,.62)));}',
  // ---------- fondo perlado
  'vec3 fondo(vec2 p){',
  '  vec2 q=(p+vec2(0.,S*.35))/760.;',
  '  q+=.55*sin(q.yx*vec2(1.7,1.3)+T*.05+vec2(0.,1.7));',
  '  q+=.32*sin(q.yx*vec2(2.9,2.3)-T*.04+vec2(2.1,.4));',
  '  float s=sin(q.x*1.6+q.y*2.2);',
  '  float s2=sin(q.x*3.1-q.y*1.7+s*1.4);',
  '  float k=smoothstep(-1.,1.,s);',
  '  vec3 c=mix(vec3(.80,.818,.855),vec3(.955,.962,.98),k);',
  '  c-=.065*pow(.5+.5*s2,5.);',                            // pliegue en sombra
  '  c+=.13*pow(1.-abs(s2),9.);',                           // filo de luz
  '  vec3 f=film(s2*.42+q.x*.22);',
  '  c*=mix(vec3(1.),.80+.40*f,.20+.40*pow(1.-abs(s),3.));', // el color aparece en los pliegues
  '  return c;}',
  // ---------- forma del 0800
  'float caja(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}',
  'float une(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}',
  'float cero(vec2 p){return abs(caja(p,vec2(.205,.375),.205));}',
  'float ocho(vec2 p){float a=abs(caja(p-vec2(0.,.198),vec2(.182,.178),.178));float b=abs(caja(p+vec2(0.,.182),vec2(.212,.196),.196));return une(a,b,.07);}',
  'float forma(vec2 p){',
  '  p+=.011*sin(p.yx*5.+T*.55+vec2(0.,1.3));',
  '  float d;',
  '  if(A>.5){vec2 q=p*2.12;',
  '    d=une(une(cero(q-vec2(-.34,.53)),ocho(q-vec2(.34,.53)),.11),une(cero(q-vec2(-.34,-.53)),cero(q-vec2(.34,-.53)),.11),.11);',
  '    d=(d-.118)/2.12;',
  '  }else{',
  '    d=une(une(cero(p-vec2(-.99,0.)),ocho(p-vec2(-.33,0.)),.17),une(cero(p-vec2(.33,0.)),cero(p-vec2(.99,0.)),.17),.17)-.118;',
  '  }',
  '  vec2 g=(P.xy-M.xy)/M.z;g.y=-g.y;',
  '  float e=A>.5?.5:1.;',
  '  d=une(d,length(p-g)+(1.-P.z)*.6-.085*e,(.02+.22*P.z)*e);',
  '  return d;}',
  // ---------- lo que refleja el metal: un estudio con dos luces y un piso
  'vec3 estudio(vec3 r,vec2 p){',
  '  float y=r.y+.10*sin(r.x*3.2+T*.22+p.x*1.4);',
  '  float cielo=mix(1.02,.42,smoothstep(.10,.88,y));',
  '  float piso=mix(.10,.92,smoothstep(-.06,-.82,y));',
  '  float l=mix(piso,cielo,smoothstep(-.07,.035,y));',
  '  l+=.55*smoothstep(.07,.0,abs(y-.70-.1*r.x));',
  '  float x=r.x*.55+y*.75+p.x*.20-p.y*.25+T*.018;',
  '  vec3 f=film(x);',
  '  vec3 c=vec3(l)*mix(vec3(1.),.40+.84*f,.30+.42*smoothstep(.95,.1,abs(r.z)));',
  '  c+=.16*f*(1.-l);',
  '  return c;}',
  'vec3 escena(vec2 px){',
  '  vec3 c=fondo(px);',
  '  if(M.w>.5){',
  '    vec2 p=(px-M.xy)/M.z;p.y=-p.y;',
  '    float ex=A>.5?.62:1.5;',
  '    if(abs(p.x)<ex+.12&&abs(p.y)<.72){',
  '      float d=forma(p);',
  '      float so=forma(p+vec2(-.012,.05));',
  '      float ve=smoothstep(ex+.12,ex,abs(p.x))*smoothstep(.72,.58,abs(p.y));',
  '      c*=1.-.34*ve*exp(-max(so,0.)*15.);',
  '      float aa=1.2/(M.z*E);',
  '      if(d<aa){',
  '        float h=.006;',
  '        vec2 g=vec2(forma(p+vec2(h,0.))-forma(p-vec2(h,0.)),forma(p+vec2(0.,h))-forma(p-vec2(0.,h)))/(2.*h);',
  '        float gl=length(g);g/=max(gl,.95);',
  '        float r=A>.5?.0557:.118;',
  '        float t=1.-clamp(-d/r,0.,1.);',
  '        vec3 n=normalize(vec3(g*t,sqrt(max(1.-t*t,.0))+.05));',
  '        vec3 rf=reflect(vec3(0.,0.,-1.),n);',
  '        vec3 m=estudio(rf,p);',
  '        float fr=pow(1.-n.z,3.);',
  '        m=mix(m,fondo(px+rf.xy*260.)*1.04,.16+.45*fr);',
  '        c=mix(c,m,smoothstep(aa,-aa,d));',
  '      }',
  '    }',
  '  }',
  '  return c;}',
  'void main(){',
  '  vec2 px=vec2(gl_FragCoord.x,R.y*E-gl_FragCoord.y)/E;',
  '  float hay=0.;vec2 dir=vec2(0.);float borde=0.;float luz=0.;',
  '  for(int i=0;i<'+MAX+';i++){',
  '    if(float(i)>=N)break;',
  '    vec4 v=V[i];vec2 p=px-v.xy;float r=Q[i];',
  '    float d=caja(p,v.zw,r);',
  '    if(d<0.){',
  '      float w=min(34.,min(v.z,v.w)*.6);',
  '      float e=clamp(1.+d/w,0.,1.);',
  '      vec2 g=vec2(caja(p+vec2(1.,0.),v.zw,r)-d,caja(p+vec2(0.,1.),v.zw,r)-d);',
  '      hay=1.;borde=e*e*e;dir=g;',
  '      luz=dot(g,normalize(vec2(-.5,-.85)));',
  '    }',
  '  }',
  '  vec3 c;',
  '  if(hay>.5&&borde>.004){',
  '    vec2 o=-dir*borde*92.*F;',
  '    c=vec3(escena(px+o*.86).r,escena(px+o).g,escena(px+o*1.16).b);',
  '    c+=.30*F*borde*borde*max(luz,0.)+.16*F*borde*borde*max(-luz,0.);',
  '    c*=1.-.10*borde*(1.-abs(luz));',
  '    c*=mix(vec3(1.),.74+.50*film(luz*.55+px.x*.0011+px.y*.0007),F*borde*.85);',
  '  }else c=escena(px);',
  '  gl_FragColor=vec4(min(c,1.),1.);}'
  ].join('\n');

  function sh(t, s) {
    var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('metal:', gl.getShaderInfoLog(o)); return null; }
    return o;
  }
  var u = {};
  function preparar() {
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (!v || !f) return false;
    var pr = gl.createProgram();
    gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['R', 'T', 'S', 'E', 'M', 'A', 'P', 'V', 'Q', 'N', 'F'].forEach(function (n) { u[n] = gl.getUniformLocation(pr, n); });
    return true;
  }
  if (!preparar()) return;
  raiz.classList.add('con-metal');

  var W, H, escala = Math.min(devicePixelRatio || 1, tactil ? 1.5 : 1.6);
  var marca = document.querySelector('[data-metal]');
  var vidrios = [].slice.call(document.querySelectorAll('[data-vidrio]'));
  var pv = new Float32Array(MAX * 4), pq = new Float32Array(MAX);
  var pun = { x: 0, y: 0, z: 0, mx: 0, my: 0, dentro: 0 };

  function medir() {
    W = lienzo.clientWidth; H = lienzo.clientHeight;
    lienzo.width = Math.round(W * escala); lienzo.height = Math.round(H * escala);
    gl.viewport(0, 0, lienzo.width, lienzo.height);
    vidrios.forEach(function (e) { e._r = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0; });
  }
  var yAnt = scrollY, fuerza = 1;
  function pintar(t) {
    var n = 0;
    for (var i = 0; i < vidrios.length && n < MAX; i++) {
      var b = vidrios[i].getBoundingClientRect();
      if (b.bottom < 0 || b.top > H || !b.width) continue;
      pv[n * 4] = b.left + b.width / 2; pv[n * 4 + 1] = b.top + b.height / 2;
      pv[n * 4 + 2] = b.width / 2; pv[n * 4 + 3] = b.height / 2;
      pq[n] = Math.min(vidrios[i]._r, b.width / 2, b.height / 2); n++;
    }
    // en el teléfono el desplazamiento va por delante del lienzo: el borde se aquieta y vuelve
    var vel = Math.abs(scrollY - yAnt); yAnt = scrollY;
    fuerza += ((tactil && vel > 2 ? 0 : 1) - fuerza) * (vel > 2 ? .4 : .09);
    var m = [0, 0, 1, 0], apilado = 0;
    if (marca) {
      var c = marca.getBoundingClientRect();
      apilado = c.width / c.height < 2 ? 1 : 0;
      m = [c.left + c.width / 2, c.top + c.height / 2, c.height / (apilado ? 1.04 : 1.0), c.bottom > -80 && c.top < H + 80 ? 1 : 0];
    }
    gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, t); gl.uniform1f(u.S, scrollY); gl.uniform1f(u.E, lienzo.width / W);
    gl.uniform4f(u.M, m[0], m[1], m[2], m[3]); gl.uniform1f(u.A, apilado);
    if (!pun.dentro && marca) { // sin puntero, una gota da la vuelta sola
      pun.mx = m[0] + Math.cos(t * .42) * (apilado ? m[2] * .33 : c.width * .43); pun.my = m[1] + Math.sin(t * .84) * c.height * .40;
    }
    pun.x += (pun.mx - pun.x) * .10; pun.y += (pun.my - pun.y) * .10; 
    var cerca = marca && Math.abs(pun.x - m[0]) < c.width * .56 && Math.abs(pun.y - m[1]) < c.height * .56;
    pun.z += ((cerca ? 1 : 0) - pun.z) * .06;
    gl.uniform3f(u.P, pun.x, pun.y, pun.z);
    gl.uniform4fv(u.V, pv); gl.uniform1fv(u.Q, pq); gl.uniform1f(u.N, n); gl.uniform1f(u.F, fuerza);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  var pedido = 0, t0 = 7, ant = 0, lentos = 0, cuadros = 0, roto = false;
  function vuelta(ms) {
    pedido = 0;
    if (roto) return;
    var dt = Math.min((ms - ant) / 1000, .1); ant = ms;
    if (!quieto.matches) t0 += dt;
    // si el equipo no llega, baja la definición en vez de trabarse
    cuadros++; if (dt > .026) lentos++;
    if (cuadros === 50) { if (lentos > 25 && escala > .6) { escala = Math.max(.6, escala * .75); medir(); } cuadros = lentos = 0; }
    pintar(t0);
    if (!quieto.matches && !document.hidden) seguir();
  }
  function seguir() { if (!pedido) pedido = requestAnimationFrame(vuelta); }
  medir(); pun.x = W * .5; pun.y = 0; seguir();
  new ResizeObserver(function () { medir(); pintar(t0); seguir(); }).observe(document.body);
  addEventListener('resize', function () { medir(); pintar(t0); seguir(); });
  addEventListener('scroll', seguir, { passive: true });
  document.addEventListener('visibilitychange', seguir);
  quieto.addEventListener('change', seguir);
  if (!tactil) {
    addEventListener('pointermove', function (e) { pun.dentro = 1; pun.mx = e.clientX; pun.my = e.clientY; }, { passive: true });
    raiz.addEventListener('pointerleave', function () { pun.dentro = 0; });
  }
  lienzo.addEventListener('webglcontextlost', function (e) { e.preventDefault(); roto = true; raiz.classList.remove('con-metal'); });
  lienzo.addEventListener('webglcontextrestored', function () { if (preparar()) { roto = false; raiz.classList.add('con-metal'); medir(); seguir(); } });
})();
