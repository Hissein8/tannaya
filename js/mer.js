/* La mer derrière la case : calculée en direct par la carte graphique, de minuit au lever du soleil. */
window.Mer = function (toile) {
  const gl = toile.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', fs = `precision highp float;
uniform vec2 R;uniform float t,j,H;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float vague(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p+vec2(t*.22,t*.16)*float(i+1)*.55);p=mat2(1.6,1.1,-1.1,1.6)*p;a*=.52;}return s;}
vec3 ciel(float y){
  vec3 nuit=mix(vec3(.105,.145,.33),vec3(.018,.032,.105),smoothstep(0.,.55,y));
  vec3 aube=mix(vec3(1.,.66,.36),vec3(.93,.62,.60),smoothstep(0.,.14,y));aube=mix(aube,vec3(.55,.58,.78),smoothstep(.1,.36,y));aube=mix(aube,vec3(.27,.40,.68),smoothstep(.3,.8,y));
  vec3 bleu=mix(vec3(.42,.36,.52),vec3(.07,.12,.33),smoothstep(0.,.45,y));
  return j<.45?mix(nuit,bleu,smoothstep(.12,.45,j)):mix(bleu,aube,smoothstep(.45,.9,j));}
void main(){
  vec2 u=gl_FragCoord.xy/R.y;float w=R.x/R.y;u.x-=w*.5;float y=u.y-H;
  float jour=smoothstep(.4,.95,j);
  vec2 lune=vec2(.0,.235-.26*smoothstep(0.,.55,j)),sol=vec2(.0,-.045+.135*smoothstep(.5,1.,j));
  vec3 c;
  if(y>0.){
    c=ciel(y);
    vec2 g=gl_FragCoord.xy/(R.y/260.),q=floor(g);float e=h(q);if(e>.986){vec2 o=vec2(h(q+3.),h(q+7.))*.7+.15;float d=length(fract(g)-o);c+=smoothstep(.22,.0,d)*(e-.986)/.014*(.55+.45*sin(t*1.7+e*900.))*(1.-smoothstep(.1,.42,j))*smoothstep(.02,.2,y);}
    float dl=length(vec2(u.x,y)-lune);c+=vec3(.95,.93,.84)*smoothstep(.0265,.0245,dl)*(.86+.14*n((vec2(u.x,y)-lune)*90.))*(1.-jour);c+=vec3(.32,.38,.62)*exp(-dl*9.)*.55*(1.-jour);
    float ds=length(vec2(u.x,y)-sol);c+=vec3(1.,.55,.22)*exp(-ds*6.)*.42*jour;c=mix(c,vec3(1.,.975,.88),smoothstep(.044,.040,ds)*jour);
    float nu=smoothstep(.5,.85,vague(vec2(u.x*2.2+9.,y*11.)-t*.04))*smoothstep(.05,.2,y)*smoothstep(.62,.3,y);c=mix(c,mix(vec3(.12,.16,.32),vec3(1.,.74,.60),jour),nu*.42*smoothstep(.2,.8,j));
    float m=.007+.022*n(vec2(u.x*7.+3.,1.))*smoothstep(.02,.28,abs(u.x+.03))+.006*n(vec2(u.x*70.,2.))+.003*n(vec2(u.x*240.,5.));m*=smoothstep(.0,.12,abs(u.x+.02)-.03);
    c=mix(c,mix(vec3(.018,.028,.07),vec3(.20,.13,.17),jour),smoothstep(m+.0015,m-.0005,y));
  }else{
    float d=-y,z=.17/(d+.0035);vec2 p=vec2(u.x*z*7.,z*6.5);float a=smoothstep(26.,1.5,z);
    vec2 E=vec2(.06,0.);float v=vague(p);vec2 g=vec2(vague(p+E.xy)-v,vague(p+E.yx)-v)/E.x*mix(.10,.62,a);
    float rf=clamp(d*.95+g.y*.22*(.25+d*2.),0.,.9);c=ciel(rf);
    float f=mix(.94,.42,smoothstep(0.,.5,d))+g.y*.16;c=mix(mix(vec3(.010,.022,.075),vec3(.10,.20,.33),jour),c,clamp(f,0.,1.));
    vec2 L=mix(vec2(0.,1.),vec2(0.,1.),jour);float x=u.x+g.x*(.05+d*.42);float larg=.016+d*.17;
    float tr=exp(-x*x/(larg*larg))*smoothstep(.56,.26,d),ec=smoothstep(.02,.34,g.y+.14*(1.-a)+.05);
    float fl=(1.-smoothstep(.36,.55,j));c+=vec3(.78,.82,.92)*tr*ec*fl*(.95-d*.7);
    float fs=smoothstep(.56,.74,j);c+=vec3(1.,.62,.28)*tr*ec*fs*(1.05-d*.6);c+=vec3(.9,.45,.2)*exp(-abs(u.x)*3.)*exp(-d*5.)*.22*fs;
    c+=smoothstep(.10,.0,d)*mix(vec3(.02,.03,.06),vec3(.10,.05,.03),jour);
  }
  c+=(h(gl_FragCoord.xy+fract(t))-.5)/140.;gl_FragColor=vec4(c,1.);}`;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(P, n), u = { R: U('R'), t: U('t'), j: U('j'), H: U('H') }, etat = { jour: 0, horizon: .49, actif: false };
  let k = Math.min(devicePixelRatio, 1.5), lent = 0, avant = 0;
  etat.taille = () => { toile.width = Math.round(toile.clientWidth * k); toile.height = Math.round(toile.clientHeight * k); gl.viewport(0, 0, toile.width, toile.height) };
  etat.dessiner = s => {
    if (!etat.actif) { avant = 0; return } const dt = avant ? s - avant : 0; avant = s;
    if (dt > .028) { if (++lent > 24 && k > .6) { k *= .75; lent = 0; etat.taille() } } else lent = Math.max(0, lent - 1);      // téléphone modeste : on allège
    gl.uniform2f(u.R, toile.width, toile.height); gl.uniform1f(u.t, s % 600); gl.uniform1f(u.j, etat.jour); gl.uniform1f(u.H, etat.horizon); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  etat.taille(); return etat;
};
