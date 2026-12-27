/* Le décor du site : une seule toile, fixe, derrière les textes.
   - Les photos sont en relief : une carte de profondeur dit ce qui est proche, la caméra avance vraiment dedans.
   - La mer et le ciel sont calculés selon l'heure (voir temps.js).
   - Deux moments qui se suivent sont dessinés ensemble, puis mélangés : cercle de lumière, caméra qui se lève, brume. */
window.Scene = function (toile, calme) {
  const reglages = { antialias: false, alpha: false, powerPreference: 'high-performance' };
  const gl = toile.getContext('webgl2', reglages) || toile.getContext('webgl', reglages);
  if (!gl) return null;
  const v2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  const { borne, doux, mel, rampe, heure, jour, midi, soleil, lune, nuit, maree } = Temps;

  /* ------------------------------------------------------------------ programmes */
  const SOMMETS = 'attribute vec2 p;varying vec2 e;void main(){e=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const OUTILS = `precision highp float;varying vec2 e;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*n(p)+.27*n(p*2.1+3.7)+.14*n(p*4.3+9.2)+.09*n(p*8.9+1.3);}`;

  const PHOTO = OUTILS + `
uniform sampler2D img,rel;uniform vec4 cadre;uniform vec2 foyer,lat;uniform float avance,loin,pivot,asp,sombre,brume,t,braise,lueur;
uniform vec3 teinte,brumeC;uniform vec2 L[10];uniform float rl;
void main(){
  vec2 u=(e-cadre.xy)/cadre.zw;
  if(braise>0.){vec2 f=(u-foyer)*vec2(asp,1.);u.x+=(n(vec2(u.x*46.,u.y*30.+t*2.6))-.5)*.0032*braise*smoothstep(.11,.0,abs(f.x))*smoothstep(.02,-.06,f.y)*smoothstep(-.34,-.1,f.y);}
  vec2 r=u-foyer,q=u;float d=1.,av=0.,k=0.;
  // on descend du plus proche au plus lointain jusqu'à toucher le relief
  for(int i=0;i<30;i++){
    float iz=mix(loin,1.,d);q=foyer+r*(1.-avance*iz)+lat*(iz-pivot);
    float z=texture2D(rel,q).r;
    if(z>=d){float a=z-d;k=av/(av+a+1e-4);break;}
    av=d-z;d-=1./29.;
  }
  d=clamp(d+(1.-k)/29.,0.,1.);float iz=mix(loin,1.,d);q=foyer+r*(1.-avance*iz)+lat*(iz-pivot);
  vec4 c=texture2D(img,q);
  c.rgb*=teinte;
  c.rgb=mix(c.rgb,vec3(.039,.063,.188)*c.a,sombre*.62);
  if(braise>0.){float g=exp(-length((q-foyer)*vec2(asp,1.))*4.2);c.rgb*=1.+braise*g*(.30*n(vec2(t*5.,2.))+.16*n(vec2(t*13.,7.))-.16);}
  c.rgb=mix(c.rgb,brumeC*c.a,clamp(brume*(1.-smoothstep(.0,.62,d))*(.55+.75*fbm(vec2(q.x*2.6-t*.035,q.y*5.+t*.012))),0.,.94));
  if(lueur>0.){float s=0.;for(int i=0;i<10;i++){float m=length((q-L[i])*vec2(asp,1.))/rl;s+=exp(-m*m*5.)+.35*exp(-m*3.);}c.rgb+=vec3(1.,.66,.28)*s*lueur*(.9+.1*n(vec2(t*3.,1.)));}
  gl_FragColor=c;
}`;

  const CIEL = OUTILS + `
uniform sampler2D img;uniform vec4 cadre;uniform float nuit,t,R;uniform vec2 lat;uniform vec3 teinte;
void main(){
  vec2 u=(e-cadre.xy)/cadre.zw;vec3 c=texture2D(img,clamp(u+lat,0.,1.)).rgb*teinte;float y=u.y;
  vec3 s=mix(vec3(.027,.047,.149),vec3(.051,.09,.251),smoothstep(0.,.34,y));s=mix(s,vec3(.141,.188,.373),smoothstep(.34,.56,y));
  c=mix(c,s,nuit*.97);
  vec2 g=(u+lat*2.)*vec2(cadre.z*R,cadre.w)*230.,q=floor(g);float a=h(q);
  if(a>.978){vec2 o=vec2(h(q+3.),h(q+7.))*.7+.15;c+=vec3(.9,.93,1.)*smoothstep(.24,.0,length(fract(g)-o))*(a-.978)/.022*(.6+.4*sin(t*1.7+a*900.))*smoothstep(.45,1.,nuit)*smoothstep(.56,.12,y);}
  gl_FragColor=vec4(c,1.);
}`;

  const NOM = `precision highp float;varying vec2 e;uniform sampler2D img;uniform vec4 cadre;uniform vec3 teinte;uniform float op;
void main(){vec2 u=(e-cadre.xy)/cadre.zw;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)discard;float a=texture2D(img,u).a*op;gl_FragColor=vec4(teinte*a,a);}`;

  const MER = OUTILS + `
uniform vec2 R;uniform float t,j,m,H,sy,ly,mar;
float vague(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p+vec2(t*.22,t*.16)*float(i+1)*.55);p=mat2(1.6,1.1,-1.1,1.6)*p;a*=.52;}return s;}
vec3 ciel(float y){
  vec3 noir=mix(vec3(.105,.145,.33),vec3(.018,.032,.105),smoothstep(0.,.55,y));
  vec3 aube=mix(vec3(1.,.66,.36),vec3(.93,.62,.60),smoothstep(0.,.14,y));aube=mix(aube,vec3(.55,.58,.78),smoothstep(.1,.36,y));aube=mix(aube,vec3(.27,.40,.68),smoothstep(.3,.8,y));
  vec3 bleu=mix(vec3(.42,.36,.52),vec3(.07,.12,.33),smoothstep(0.,.45,y));
  vec3 plein=mix(vec3(.80,.90,.94),vec3(.42,.66,.86),smoothstep(0.,.22,y));plein=mix(plein,vec3(.15,.39,.72),smoothstep(.15,.75,y));
  vec3 c=j<.45?mix(noir,bleu,smoothstep(.12,.45,j)):mix(bleu,aube,smoothstep(.45,.9,j));
  return mix(c,plein,m);}
void main(){
  vec2 u=vec2(e.x,1.-e.y);u.x*=R.x/R.y;float w=R.x/R.y;u.x-=w*.5;float y=u.y-H;
  float jr=smoothstep(.4,.95,j);vec2 lu=vec2(0.,ly),so=vec2(0.,sy);vec3 c;
  if(y>0.){
    c=ciel(y);
    vec2 g=u*260.,q=floor(g);float a=h(q);
    if(a>.986){vec2 o=vec2(h(q+3.),h(q+7.))*.7+.15;c+=smoothstep(.22,.0,length(fract(g)-o))*(a-.986)/.014*(.55+.45*sin(t*1.7+a*900.))*(1.-smoothstep(.1,.42,j))*smoothstep(.02,.2,y);}
    float dl=length(vec2(u.x,y)-lu);c+=vec3(.95,.93,.84)*smoothstep(.0265,.0245,dl)*(.86+.14*n((vec2(u.x,y)-lu)*90.))*(1.-jr);c+=vec3(.32,.38,.62)*exp(-dl*9.)*.55*(1.-jr);
    float ds=length(vec2(u.x,y)-so);c+=mix(vec3(1.,.55,.22),vec3(.9,.85,.7),m)*exp(-ds*6.)*.42*jr;c=mix(c,vec3(1.,.975,.88),smoothstep(.044,.040,ds)*jr);
    float nu=smoothstep(.5,.85,vague(vec2(u.x*2.2+9.,y*11.)-t*.04))*smoothstep(.05,.2,y)*smoothstep(.62,.3,y);
    c=mix(c,mix(mix(vec3(.12,.16,.32),vec3(1.,.74,.60),jr),vec3(1.),m),nu*mix(.42,.55,m)*smoothstep(.2,.8,j));
    float b=.007+.022*n(vec2(u.x*7.+3.,1.))*smoothstep(.02,.28,abs(u.x+.03))+.006*n(vec2(u.x*70.,2.))+.003*n(vec2(u.x*240.,5.));b*=smoothstep(.0,.12,abs(u.x+.02)-.03);
    c=mix(c,mix(mix(vec3(.018,.028,.07),vec3(.20,.13,.17),jr),vec3(.20,.34,.29),m),smoothstep(b+.0015,b-.0005,y));
  }else{
    float d=-y,z=.17/(d+.0035);vec2 p=vec2(u.x*z*7.,z*6.5);float a=smoothstep(26.,1.5,z);
    vec2 E=vec2(.06,0.);float v=vague(p);vec2 g=vec2(vague(p+E.xy)-v,vague(p+E.yx)-v)/E.x*mix(.10,.62,a);
    float rf=clamp(d*.95+g.y*.22*(.25+d*2.),0.,.9);c=ciel(rf);
    float f=mix(.94,mix(.42,.34,m),smoothstep(0.,.5,d))+g.y*.16;c=mix(mix(mix(vec3(.010,.022,.075),vec3(.10,.20,.33),jr),vec3(.03,.36,.44),m),c,clamp(f,0.,1.));
    float x=u.x+g.x*(.05+d*.42),larg=.016+d*.17+m*.35;
    float tr=exp(-x*x/(larg*larg))*smoothstep(.56,.26,d),ec=smoothstep(.02,.34,g.y+.14*(1.-a)+.05);
    c+=vec3(.78,.82,.92)*tr*ec*(1.-smoothstep(.36,.55,j))*(.95-d*.7);
    float fs=smoothstep(.56,.74,j);c+=mix(vec3(1.,.62,.28),vec3(.55,.56,.5),m)*tr*ec*fs*(1.05-d*.6);c+=vec3(.9,.45,.2)*exp(-abs(u.x)*3.)*exp(-d*5.)*.22*fs*(1.-m);
    c+=smoothstep(.10,.0,d)*mix(vec3(.02,.03,.06),vec3(.10,.05,.03),jr)*(1.-m);
    if(mar<.6){                                  // la mer se retire : les bancs de sable sortent
      vec2 s=vec2(u.x*z*1.5+2.3,z*2.3+5.1);float b=.62*n(s)+.26*n(s*2.7+4.)+.12*n(s*7.3),k=mix(.50,.92,smoothstep(.0,.6,mar))+.22*smoothstep(.20,.44,d);
      float o=smoothstep(k,k+.018,b)*smoothstep(.012,.035,d),sec=smoothstep(k,k+.16,b);
      vec3 sable=mix(mix(vec3(.050,.062,.125),vec3(.60,.44,.40),jr),vec3(.90,.80,.62),m);sable*=mix(.62,1.,sec)*(.93+.10*n(s*vec2(26.,60.)));
      c=mix(c,sable,o);c+=.18*smoothstep(.022,.0,abs(b-k+.012))*(jr+.1)*smoothstep(.012,.035,d)*(1.-o);
    }
  }
  gl_FragColor=vec4(c,1.);
}`;

  const UNI = OUTILS + `
uniform vec3 c1,c2,c3,dC;uniform vec3 disque;uniform float R,t,feuilles;
void main(){
  vec3 c=e.y<.55?mix(c1,c2,e.y/.55):mix(c2,c3,(e.y-.55)/.45);
  if(disque.z>0.)c=mix(c,dC,smoothstep(disque.z+.002,disque.z-.002,length((e-disque.xy)*vec2(R,1.))));
  if(feuilles>0.){                               // ombres de palmes sur le mur clair, balancées par le vent
    vec2 u=e*vec2(R,1.);float b=.05*sin(t*.5)+.03*sin(t*1.1+1.),s=0.;
    for(int i=0;i<3;i++){float f=float(i);vec2 o=vec2(R*(.98-.2*f),-.16+.05*f),q=u-o;float a=2.25+.33*f+b*(1.+f*.3);q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
      float l=q.x,k=q.y-.16*l*l;float w=.17*smoothstep(0.,.18,l)*smoothstep(.98,.45,l);
      float br=smoothstep(.80,.18,abs(fract((l-abs(k)*1.1)*17.)-.5)*2.*(.7+abs(k)*2.));s=max(s,br*smoothstep(w,w*.3,abs(k)));s=max(s,smoothstep(.008,.003,abs(k))*step(0.,l)*step(l,.9));}
    c*=1.-feuilles*s*smoothstep(1.05,.2,e.y);
  }
  gl_FragColor=vec4(c,1.);
}`;

  const MELANGE = OUTILS + `
uniform sampler2D A,B;uniform float mode,q,R,t,rayon,irr,flou;uniform vec2 centre;uniform vec3 bord;uniform vec4 voile;
void main(){
  vec2 s=vec2(e.x,1.-e.y);vec3 c;
  if(mode<.5)c=texture2D(A,s).rgb;
  else if(mode<1.5)c=mix(texture2D(A,s).rgb,texture2D(B,s).rgb,q);
  else if(mode<2.5){                              // cercle de lumière
    vec2 u=(e-centre)*vec2(R,1.);float r=length(u);r+=(fbm(u*4.5+vec2(0.,t*.25))-.5)*irr*(.25+rayon*.5);
    float m=smoothstep(rayon+flou,rayon-flou,r);c=mix(texture2D(A,s).rgb,texture2D(B,s).rgb,m);
    float x=r-rayon;c+=bord*(exp(-max(x,0.)*9.)*step(0.,x)*.55+exp(-abs(x)*34.))*smoothstep(0.,.05,rayon);
  }else if(mode<3.5){                             // la caméra se lève : le feu descend, le ciel arrive par le haut
    float y=e.y-q*1.12;vec3 b=texture2D(B,s).rgb;vec3 a=texture2D(A,vec2(e.x,1.-max(y,0.))).rgb;
    c=mix(b,a,smoothstep(-.02,.34,y));
  }else{                                          // brume
    float f=.65*fbm(vec2(e.x*R*1.5-t*.05,e.y*2.6+q*1.6))+.35*fbm(vec2(e.x*R*3.4+t*.04,e.y*5.+q*2.6));
    float d=sin(3.14159*q);float v=clamp(pow(d,1.7)*1.7-(1.-smoothstep(.22,.68,f))*.95*(1.-d*.72),0.,1.);
    c=mix(mix(texture2D(A,s).rgb,texture2D(B,s).rgb,smoothstep(.38,.62,q)),bord*(.86+.26*f)+vec3(.05,.045,.03)*exp(-length((e-vec2(.5,.42))*vec2(R,1.))*2.6),v);
  }
  vec3 o=vec3(.039,.063,.188);
  c=mix(c,o,voile.x*smoothstep(.42,.0,e.y));c=mix(c,o,voile.y*smoothstep(.72,.12,e.x));c=mix(c,o,voile.z*smoothstep(.45,1.,e.y));c=mix(c,o,voile.w);
  gl_FragColor=vec4(c+(h(gl_FragCoord.xy+fract(t))-.5)/130.,1.);
}`;

  const nuanceur = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o };
  // tous les effets se compilent en même temps ; on ne lit les résultats qu'ensuite, sinon la page attend chacun son tour
  gl.getExtension('KHR_parallel_shader_compile');
  function programme(vs, fs, attributs = ['p']) {
    const P = gl.createProgram(), n = [nuanceur(gl.VERTEX_SHADER, vs), nuanceur(gl.FRAGMENT_SHADER, fs)]; n.forEach(x => gl.attachShader(P, x));
    attributs.forEach((a, i) => gl.bindAttribLocation(P, i, a)); gl.linkProgram(P); return { P, n, u: {} };
  }
  function relever({ P, n, u }) {
    if (!gl.getProgramParameter(P, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(n.map(x => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(P));
    for (let i = 0, k = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < k; i++) { const x = gl.getActiveUniform(P, i), nom = x.name.replace('[0]', ''); u[nom] = { l: gl.getUniformLocation(P, x.name), t: x.type, n: x.size } }
  }
  const ETINCELLES = `attribute vec4 a;uniform vec2 o;uniform float t,R,px,monte;varying float f;varying float c;
void main(){float v=fract(t*(.10+.12*a.z)+a.y);float s=.35+a.w*a.w*2.1;
  float x=o.x+((a.x-.5)*.07*(1.+v*4.*s)+sin(t*(1.+a.z)+a.y*40.)*.016*v*s+.05*v*(a.z-.5))/R*1.4;float y=o.y-pow(v,.85)*(.22+.5*a.w)*(1.+monte)-monte*.35*a.w;
  f=smoothstep(0.,.06,v)*pow(1.-v,1.3-monte*.6);c=monte*a.w;gl_PointSize=px*s*(1.1-.5*v);gl_Position=vec4(x*2.-1.,1.-y*2.,0.,1.);}`;
  let G;
  try {
    G = { photo: programme(SOMMETS, PHOTO), ciel: programme(SOMMETS, CIEL), nom: programme(SOMMETS, NOM), mer: programme(SOMMETS, MER), uni: programme(SOMMETS, UNI), melange: programme(SOMMETS, MELANGE),
      braises: programme(ETINCELLES, 'precision mediump float;varying float f,c;uniform float force;void main(){float d=length(gl_PointCoord-.5)*2.;float g=exp(-d*d*5.)+.8*smoothstep(.35,.1,d);gl_FragColor=vec4(mix(vec3(1.,.55,.18),vec3(.9,.93,1.),c)*g*f*force,0.);}', ['a']) };
    Object.values(G).forEach(relever);
  } catch (x) { console.error('Décor 3D indisponible :', x.message); return null }

  const plan = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, plan); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const NB = 110, grains = gl.createBuffer(); let graine = 5; const al = () => (graine = graine * 16807 % 2147483647) / 2147483647;
  gl.bindBuffer(gl.ARRAY_BUFFER, grains); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: NB * 4 }, al)), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);

  function regler(g, vals) {
    gl.useProgram(g.P); let unite = 0;
    for (const k in vals) {
      const u = g.u[k], v = vals[k]; if (!u) continue;
      if (u.t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, unite++) }
      else if (u.t === gl.FLOAT) gl.uniform1f(u.l, v);
      else if (u.t === gl.FLOAT_VEC2) gl.uniform2fv(u.l, v);
      else if (u.t === gl.FLOAT_VEC3) gl.uniform3fv(u.l, v);
      else gl.uniform4fv(u.l, v);
    }
  }
  function peindre(g, vals, melange) {
    regler(g, vals); melange ? gl.enable(gl.BLEND) : gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindBuffer(gl.ARRAY_BUFFER, plan); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ------------------------------------------------------------------ images */
  function texture() {
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  }
  function verser(x, source, mip) {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mip && v2) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) }
  }
  const images = {};
  function image(url, mip = true) {
    if (!images[url]) {
      const o = images[url] = { x: texture(), ok: false };
      o.promesse = (async () => {                    // décodée hors du fil de la page : pas d'à-coup pendant le défilement
        try {
          const m = new Image(); m.src = url; await m.decode();                       // la même image que celle de la page : téléchargée une seule fois
          const i = await createImageBitmap(m, { premultiplyAlpha: 'premultiply' }).catch(() => m);
          verser(o.x, i, mip); if (i.close) i.close(); return o.ok = true;
        } catch (x) { console.error('Image absente :', url, x.message); return false }
      })();
    }
    return images[url];
  }
  const relief = n => image(`img/relief-${n}.webp`, false);
  function film(sel, affiche) {
    const v = document.querySelector(sel); let o, vu = -1;
    return () => { o = o || image(affiche); if (v && !calme && v.readyState >= 2 && v.currentTime !== vu && v.videoWidth) { vu = v.currentTime; if (!o.film) { o.film = texture() } verser(o.film, v) } return o.film || o.x };
  }
  const feu = film('#feu video', 'img/feu-debut.webp'), pirogue = film('#pirogue video', 'img/pirogue-debut.webp');

  /* le nom, dessiné une fois dans la police du site, puis placé entre le ciel et l'arbre */
  const nomX = texture(); let nomPret = false, nomL = 0, nomH = 0;
  function dessinerNom() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(320, W * dpr() * .24); c.height = Math.ceil(k * 1.35);
    g.font = `${k}px Belleza`; const l = g.measureText('Tannaya').width * .98; c.width = Math.ceil(l + k * .1);
    g.font = `${k}px Belleza`; if ('letterSpacing' in g) g.letterSpacing = -.02 * k + 'px'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText('Tannaya', k * .03, k * .92);
    verser(nomX, c, true); nomL = c.width / k; nomH = c.height / k; nomPret = true;
  }

  /* ------------------------------------------------------------------ taille */
  let W = 1, H = 1, k = 1, large = true, lent = 0, avant = 0; const cibles = [];
  const dpr = () => Math.min(devicePixelRatio || 1, 1.5);
  function taille() {
    W = toile.clientWidth || innerWidth; H = toile.clientHeight || innerHeight; large = W >= H;
    const l = Math.max(2, Math.round(W * dpr() * k)), h = Math.max(2, Math.round(H * dpr() * k));
    if (toile.width !== l || toile.height !== h) {
      toile.width = l; toile.height = h;
      for (let i = 0; i < 2; i++) { const c = cibles[i] || (cibles[i] = { x: texture(), f: gl.createFramebuffer() }); gl.bindTexture(gl.TEXTURE_2D, c.x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, l, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.x, 0) }
    }
    if (document.fonts.check('40px Belleza')) dessinerNom();
    chambre();
  }

  /* ------------------------------------------------------------------ cadrages (fractions d'écran) */
  const cadrer = (ar, ax, ay, z = 1) => { const w = Math.max(1, ar * H / W) * z, h = w * W / ar / H; return [(1 - w) * ax, (1 - h) * ay, w, h] };
  const lire = (c, x, y) => [c[0] + x * c[2], c[1] + y * c[3]];
  const LANTERNES = {
    large: [[.104, .64], [.158, .64], [.809, .64], [.931, .636], [.386, .795], [.555, .795], [.266, .674], [.321, .682], [.379, .69], [.44, .70]],
    haut: [[.249, .663], [.747, .665], [.388, .748], [.598, .752], [-9, -9], [-9, -9], [-9, -9], [-9, -9], [-9, -9], [-9, -9]]
  };
  const PORTE = { x: .179, y: .535, l: .172, h: .155 }; let boite = {};
  function chambre() {
    const w = Math.max(W, H * .56667), h = w / .56667, x = -(w - W) * .15, y = borne(H * .5 - .51 * h, H - h, 0);
    boite = { w, h, x, y, dx: W / 2 - (x + PORTE.x * w), dy: H / 2 - (y + PORTE.y * h), z: 1.25 * Math.max(W / (PORTE.l * w), H / (PORTE.h * h)) };
  }
  // la porte ne glisse vers le centre qu'autant que le zoom le permet : l'image couvre toujours l'écran
  function cadreChambre(p) {
    const b = boite, s = b.z ** p * 1.05, m = (d, marge) => { const a = Math.abs(d), c = marge * (s - 1); return a && c ? Math.sign(d) * (a ** -4 + c ** -4) ** -.25 : 0 };
    const tx = m(b.dx, (b.dx > 0 ? PORTE.x : 1 - PORTE.x) * b.w), ty = m(b.dy, (b.dy > 0 ? PORTE.y : 1 - PORTE.y) * b.h);
    return [(b.x + PORTE.x * b.w + tx - PORTE.x * b.w * s) / W, (b.y + PORTE.y * b.h + ty - PORTE.y * b.h * s) / H, b.w * s / W, b.h * s / H];
  }
  const horizonCase = () => 1 - (boite.y + .512 * boite.h) / H;
  const horizonMer = .5;

  /* ------------------------------------------------------------------ les moments */
  const rvb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255), melC = (a, b, p) => a.map((x, i) => mel(x, b[i], p));
  let t = 0, souris = [0, 0], intro = 0;
  const lateral = (a, ar) => [souris[0] * a, souris[1] * a * .6 * ar];

  function mer(T, horizon, avecSable) {
    const h = heure(T); peindre(G.mer, { R: [toile.width, toile.height], t: t % 600, j: jour(h), m: midi(h), H: horizon, sy: Math.max(0, soleil(h)) * (large ? 1 : .6) + Math.min(0, soleil(h)), ly: lune(h), mar: avecSable ? maree(T) : 1 });
  }
  function lieu(T, cadre, { avance = 0, amplitude = .012, nom = 0, p = 0, extra = 1, chaud = 0 }) {
    const n = large ? 'arrivee-large' : 'arrivee', ar = large ? 1.76471 : .56667, hh = heure(T), N = nuit(hh), M = hh < 12 ? rampe(hh, 6, 9) : 1 - rampe(hh, 16, 18.6);
    const lat = lateral(amplitude, ar), jourT = [mel(1, 1.12, M), mel(1, 1.22, M), mel(1, 1.2, M)];
    peindre(G.ciel, { img: image(`img/ciel-${n}.webp`, false).x, cadre, nuit: N, t: t % 600, R: W / H, lat: lat.map(x => -x * .25), teinte: [jourT[0] * (1 + .20 * chaud), jourT[1] * (1 + .01 * chaud), jourT[2] * (1 - .10 * chaud)] });
    if (nom && nomPret) {
      const f = Math.min(large ? .23 * W : .275 * W, (large ? .42 : .15) * H), w = nomL * f * mel(1, .76, borne(p / .62)), h = w * nomH / nomL, ph = cadre[3] * H;
      const y = (large ? .09 : .082) * ph - .1 * f + (large ? .5 : .46) * ph * borne(p / .62) ** 1.6 + (1 - nom) * f * .6;
      peindre(G.nom, { img: nomX, cadre: [.5 - w / 2 / W + souris[0] * .004, y / H, w / W, h / H], teinte: melC(rvb('#fff6e8'), rvb('#ff9c52'), borne((p - .05) / .4)), op: nom * (1 - borne((p - .46) / .16)) }, true);
    }
    peindre(G.photo, { img: image(`img/${n}-avant.webp`).x, rel: relief(n).x, cadre, foyer: [.5, large ? .69 : .70], lat, avance, loin: .06, pivot: .2, asp: ar, sombre: N, brume: 0, brumeC: [0, 0, 0], t: t % 600, braise: 0,
      teinte: jourT, lueur: extra * mel(.10, .36, N), L: LANTERNES[large ? 'large' : 'haut'].flat(), rl: large ? .115 : .10 }, true);
  }

  const cadreFeu = () => cadrer(.5625, .5, .62, 1.04), cadrePirogue = () => cadrer(.5625, .5, .62, 1.05);
  const FOYER = [.504, .705];
  const VUES = {                                    // réservation : la caméra va vers la case choisie
    large: { eau: [.86, .70, 1.32], baobab: [.5, .5, 1.28], famille: [.90, .62, 1.75] },
    haut: { eau: [.74, .70, 1.45], baobab: [.5, .55, 1.15], famille: [.26, .68, 1.55] }
  };
  const vue = { x: .86, y: .7, z: 1.32, c: 'eau', pret: false };
  function cadreResa() {
    const v = VUES[large ? 'large' : 'haut'][vue.c] , f = vue.pret && !calme ? .045 : 1; vue.x += (v[0] - vue.x) * f; vue.y += (v[1] - vue.y) * f; vue.z += (v[2] - vue.z) * f; vue.pret = true;
    const c = cadrer(large ? 1.76471 : .56667, .5, 0, vue.z), px = large ? .74 : .5, py = large ? .56 : .4;
    return [borne(px - vue.x * c[2], 1 - c[2], 0), borne(py - vue.y * c[3], 1 - c[3], 0), c[2], c[3]];
  }

  /* chaque moment : p = avancement (0 à 1), u = écrans parcourus depuis son début (négatif tant qu'il arrive) */
  const MOMENTS = {
    arrivee: s => lieu(s.T, cadrer(large ? 1.76471 : .56667, .5, 0, 1.02), { avance: .5 * doux(s.p) + .10 * s.p, nom: intro, p: s.p, amplitude: .016 }),
    feu: s => { const c = cadreFeu(); peindre(G.photo, { img: feu(), rel: relief('feu').x, cadre: c, foyer: FOYER, lat: lateral(.022, .5625), avance: .02 + .10 * (borne(s.u + 1)) + .26 * s.p, loin: .04, pivot: .45, asp: .5625, sombre: 0, brume: 0, brumeC: [0, 0, 0], t: t % 600, braise: calme ? 0 : 1, teinte: melC([1.06, 1.02, 1], [.94, .92, .98], s.p), lueur: 0, L: new Array(20).fill(-9), rl: 1 }) },
    etoiles: () => peindre(G.uni, { c1: rvb('#050818'), c2: rvb('#0a1236'), c3: rvb('#101a40'), disque: [0, 0, 0], dC: [0, 0, 0], R: W / H, t, feuilles: 0 }),
    cases: s => {
      mer(s.T, horizonCase(), false); if (s.porte >= 1) return;
      const c = cadreChambre(s.porte); peindre(G.photo, { img: image('img/suite-nuit.webp').x, rel: relief('suite').x, cadre: c, foyer: [mel(.56, PORTE.x, doux(borne(s.porte * 2.5))), mel(.56, PORTE.y, doux(borne(s.porte * 2.5)))], lat: lateral(.014 * (1 - s.porte), .56667), avance: .02 + .07 * borne(s.u + 1) + .05 * borne(s.u / 2.2) + .16 * s.porte, loin: .05, pivot: .25, asp: .56667, sombre: 0, brume: 0, brumeC: [0, 0, 0], t: t % 600, braise: 0, teinte: [1, 1, 1], lueur: 0, L: new Array(20).fill(-9), rl: 1 }, true);
    },
    maree: s => mer(s.T, mel(horizonCase(), horizonMer, doux(borne(s.u + 1))), true),
    pirogue: s => { const h = borne((s.T - 1860) / 90); peindre(G.photo, { img: pirogue(), rel: relief('pirogue').x, cadre: cadrePirogue(), foyer: [.5, .42], lat: lateral(.016, .5625), avance: .03 + .10 * borne(s.u + 1) + .20 * s.p, loin: .1, pivot: .5, asp: .5625, sombre: 0, brume: mel(1.5, .12, doux(h)), brumeC: melC([.98, .80, .66], [.90, .93, .92], h), t: t % 600, braise: 0, teinte: melC([1.0, .86, .76], [1.08, 1.07, 1.02], h), lueur: 0, L: new Array(20).fill(-9), rl: 1 }) },
    matieres: s => peindre(G.uni, { c1: rvb('#e7ecf6'), c2: rvb('#e9edf6'), c3: rvb('#e2e8f3'), disque: [0, 0, 0], dC: [0, 0, 0], R: W / H, t: calme ? 0 : t, feuilles: .085 }),
    table: s => peindre(G.uni, { c1: rvb('#ffc34d'), c2: rvb('#ffc34d'), c3: rvb('#ffc34d'), disque: [.5, 1.02 - .55 * borne((s.u + 1) / 2), Math.max(.6 * W / H, .45) * rampe(s.u, -.45, .1)], dC: rvb('#ffd883'), R: W / H, t, feuilles: 0 }),
    route: s => { const h = borne((s.T - 2410) / 140); peindre(G.uni, { c1: melC(rvb('#7fb0ca'), rvb('#7079ab'), h), c2: melC(rvb('#5b84b4'), rvb('#97668a'), h), c3: melC(rvb('#465f9c'), rvb('#43396f'), h), disque: [0, 0, 0], dC: [0, 0, 0], R: W / H, t, feuilles: 0 }) },
    reserver: s => { vue.c = s.choix; lieu(s.T, cadreResa(), { avance: .06 + .05 * borne(s.u + 1), amplitude: .014, extra: 1.25, chaud: 1 }) },
    traversee: s => mer(s.T, horizonMer, false)
  };
  const VOILES = {                                  // assombrissement sous les textes : haut, gauche, bas, partout
    arrivee: () => [.10, 0, .55, 0], feu: () => [.80, large ? .25 : 0, 0, 0], etoiles: () => [0, 0, 0, 0], cases: s => { const o = rampe(s.p, .15, .20) * (1 - rampe(s.p, .35, .40)); return (large ? [.25, .38, 0, 0] : [.55, 0, 0, 0]).map((x, i) => i < 2 ? x * mel(1, .25, borne(s.porte * 1.4)) : [.97, .46][i - 2] * o) }, maree: () => [.34, 0, .45, 0], pirogue: () => [.35, large ? .2 : 0, .85, 0],
    matieres: () => [0, 0, 0, 0], table: () => [0, 0, 0, 0], route: () => [0, 0, 0, 0], reserver: () => large ? [.12, .95, .30, 0] : [.45, 0, .45, .46], traversee: () => [.12, 0, .28, .14]
  };

  /* passages d'un moment à l'autre */
  const MODES = { fondu: 1, cercle: 2, leve: 3, brume: 4 };
  const coins = (x, y) => Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => Math.hypot((a - x) * W / H, b - y))) + .12;

  function dans(c, nom, s) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, toile.width, toile.height); MOMENTS[nom](s) }
  const api = {
    get large() { return large }, taille,
    lampe: () => lire(cadreChambre(0), .711, .557), foyerFeu: () => lire(cadreFeu(), ...FOYER),
    lanterne: () => lire(cadrer(large ? 1.76471 : .56667, .5, 0, 1.02), .5, large ? .69 : .74),
    /* e = { t, souris, a: { nom, ...état }, b, q, passage: { type, centre, bord, irr, flou, inverse }, braises } */
    dessiner(e) {
      if (gl.isContextLost() || !cibles[0]) return;
      const dt = avant ? e.t - avant : 0; avant = e.t; t = calme ? 5 : e.t; souris = calme ? [0, 0] : e.souris; intro = e.intro ?? 1;
      if (!calme && dt > .028 && dt < .2) { if (++lent > 30 && k > .55) { k *= .8; lent = 0; taille() } } else lent = Math.max(0, lent - 1);   // téléphone modeste : on allège
      const { a, b, q } = e, deux = b && q > 0; dans(cibles[0], a.nom, a); if (deux) dans(cibles[1], b.nom, b);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, toile.width, toile.height);
      const P = e.passage || {}, va = VOILES[a.nom](a), vb = deux ? VOILES[b.nom](b) : va, clair = deux && P.type === 'brume' ? 1 - Math.sin(Math.PI * q) ** .6 : 1;      // la brume reste blanche
      const voile = va.map((x, i) => mel(x, vb[i], deux ? doux(borne(P.type === 'cercle' ? q * 1.25 : q)) : 0) * clair);
      const type = deux ? (calme ? 'fondu' : P.type) : null, c = P.centre || [.5, .5], R = type === 'cercle' ? (P.r0 || 0) + coins(...c) * (P.inverse ? (1 - borne(q / .74)) ** 1.25 : q ** 1.5) : 0;
      const [A, B] = P.inverse && type === 'cercle' ? [cibles[1], cibles[0]] : [cibles[0], cibles[1]];
      peindre(G.melange, { A: A.x, B: B ? B.x : A.x, mode: type ? MODES[type] : 0, q: type === 'fondu' && P.type !== 'fondu' ? doux(q) : q, R: W / H, t: t % 600, rayon: R, irr: P.irr || 0, flou: P.flou || .004, centre: c, bord: P.bord || [0, 0, 0], voile });
      if (e.braises && e.braises.force > 0 && !calme) {
        const f = e.braises; regler(G.braises, { o: f.o, t: t % 600, R: W / H, px: H * dpr() * k * .0085, monte: f.monte || 0, force: f.force });
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, grains); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, NB);
      }
    },
    /* les images arrivent dans l'ordre de la visite */
    async charger() {
      taille(); const n = large ? 'arrivee-large' : 'arrivee';
      const ok = await Promise.all([image(`img/ciel-${n}.webp`, false), image(`img/${n}-avant.webp`), relief(n)].map(i => i.promesse));
      await document.fonts.load('40px Belleza').catch(() => 0); dessinerNom();
      return ok.every(Boolean);
    },
    /* la suite de la visite arrive ensuite, dans l'ordre, sans gêner le premier écran */
    async suite() { for (const [a, b] of [['img/feu-debut.webp', 'feu'], ['img/suite-nuit.webp', 'suite'], ['img/pirogue-debut.webp', 'pirogue']]) await Promise.all([image(a).promesse, relief(b).promesse]) },
    perdu(f) { toile.addEventListener('webglcontextlost', x => { x.preventDefault(); f() }) }
  };
  return api;
};
