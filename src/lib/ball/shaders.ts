// ---- the air: each particle is a short ribbon along its own path. Its place is worked out from the time alone, so
// nothing is stored between frames and any moment can be drawn directly.
export const airVertex = /* glsl */ `
precision highp float;
uniform sampler2D wideTex, narrowTex;
uniform float uTime, uSwitched, uUnsettled, uTrail, uWidth, uAspect, uDuration;
uniform vec4 uBreak; // where the air breaks away and the wake's radius: wide (xy), narrow (zw)
uniform vec2 uSpan;  // the air on show reaches from x to y; the edges are ragged
uniform vec2 uLean;  // how far the wake is pushed off centre
attribute vec4 seed;  // start distance (as a table row), angle round the axis, phase, random
attribute vec2 kind;  // 0 passing air, 0.25 passing air shown only in the wake, 1 air caught behind the ball; brightness
varying float vStir, vAlpha, vSide;

// a swirling displacement: three layers of a simple divergence-free pattern
vec3 swirl(vec3 p){
  vec3 d = vec3(sin(p.z)+cos(p.y), sin(p.x)+cos(p.z), sin(p.y)+cos(p.x));
  p = mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*p*2.03 + d*.55 + 1.7;
  vec3 e = vec3(sin(p.z)+cos(p.y), sin(p.x)+cos(p.z), sin(p.y)+cos(p.x));
  p = mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*p*2.11 + e*.5 + 4.1;
  return d*.5 + e*.32 + vec3(sin(p.z)+cos(p.y), sin(p.x)+cos(p.z), sin(p.y)+cos(p.x))*.17;
}

vec3 place(float back, out float stir, out float life){
  float now = uTime - back;
  float breakX = mix(uBreak.x, uBreak.z, uSwitched), wakeR = mix(uBreak.y, uBreak.w, uSwitched);
  vec3 p; float round_ = seed.y;
  if (kind.x < .5) {
    float age = fract(seed.z + uTime/uDuration) - back/uDuration;
    life = age;
    vec2 at = vec2(clamp(age,0.,1.), seed.x);
    vec2 q = mix(texture2D(wideTex, at).xy, texture2D(narrowTex, at).xy, uSwitched);
    float b = 2.8*seed.x*seed.x;
    float behind = max(0., q.x - breakX);
    // only the air that passed close to the ball is stirred up; the band widens downstream
    float near = 1. - smoothstep(.28, mix(.62, .5, uSwitched) + .05*behind, b);
    stir = near * smoothstep(.0, 1.5, behind);
    // some of it is drawn into the wake
    q.y = mix(q.y, wakeR*sqrt(seed.w)*1.05, stir*smoothstep(.2, 2.6, behind)*mix(.85, .95, uSwitched));
    q.x -= stir*behind*.22*(1.-seed.w);
    p = vec3(q.x, q.y*cos(round_), q.y*sin(round_));
  } else {
    // air going round and round just behind the ball
    float len = mix(1.75, .8, uSwitched), a = 6.2832*(seed.z + now*(.05+.06*seed.w));
    life = .5; stir = 1.;
    float s = .35 + .65*seed.x;
    float r = wakeR*(.52 + .42*s*cos(a));
    float x = breakX + .35 + len*(.5 + .5*s*sin(a));
    p = vec3(x, r*cos(round_ + now*.03), r*sin(round_ + now*.03));
  }
  float behind = max(0., p.x - breakX);
  float grow = stir*smoothstep(0., 2.8, behind);
  vec3 drift = vec3(p.x - .8*now, p.yz);
  p += swirl(drift*1.9 + seed.w*.25)*grow*mix(.4, .27, uSwitched)*(1.+.5*uUnsettled);
  // the whole wake snakes, and leans to one side when the flow is unsettled
  float snake = smoothstep(.6, 5., behind)*smoothstep(1.9, .5, length(p.yz));
  float ph = 1.5*p.x - 1.2*now;
  p.yz += snake*(vec2(cos(ph), sin(ph*.83+1.))*mix(.3, .12, uSwitched) + uLean*behind*.3);
  float d = length(p);
  if (d < 1.014) p *= 1.014/d;
  return p;
}

void main(){
  float s0, s1, l0, l1;
  float back = position.x*uTrail;
  vec3 a = place(back, s0, l0), b = place(back + uTrail*.12, s1, l1);
  vec4 ca = projectionMatrix*modelViewMatrix*vec4(a,1.), cb = projectionMatrix*modelViewMatrix*vec4(b,1.);
  vec2 dir = ca.xy/ca.w - cb.xy/cb.w; dir.x *= uAspect;
  dir = dir/max(length(dir), 1e-5);
  vec2 n = vec2(-dir.y/uAspect, dir.x);
  gl_Position = ca; gl_Position.xy += n*position.y*uWidth*ca.w*(1.+.5*s0);
  vSide = position.y;
  vStir = s0;
  vAlpha = kind.y*(1.-position.x)*smoothstep(0.,.2,l0)*(1.-smoothstep(.78,.97,l0))*step(0.,l0);
  if (kind.x > .1 && kind.x < .5) vAlpha *= smoothstep(.15, .6, s0);
  float ragged = 1.6*seed.w;
  vAlpha *= smoothstep(uSpan.x, uSpan.x+1., a.x+ragged)*(1.-smoothstep(uSpan.y-1., uSpan.y, a.x+ragged));
  // thin out the air between the viewer and the ball, so the seams stay visible
  float front = dot(normalize(a), normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz));
  vAlpha *= 1. - .72*smoothstep(.15, .5, front)*(1.-smoothstep(1.1, 1.9, length(a)));
}`;

export const airFragment = /* glsl */ `
precision highp float;
uniform vec3 uCalm, uStirred; uniform float uStrength, uStirStrength, uPresence;
varying float vStir, vAlpha, vSide;
void main(){
  float edge = 1. - smoothstep(.35, 1., abs(vSide));
  gl_FragColor = vec4(mix(uCalm, uStirred, smoothstep(.05,.55,vStir)), uPresence*vAlpha*edge*mix(uStrength, uStirStrength, vStir));
  #include <colorspace_fragment>
}`;

// ---- the ball's surface map, drawn once per ball into the six faces of a cube: distance to the nearest seam, the
// panel, and the nearest groove
export const mapVertex = /* glsl */ `
varying vec2 vUv; void main(){ vUv = uv*2.-1.; gl_Position = vec4(position.xy,0.,1.); }`;
export const mapFragment = /* glsl */ `
precision highp float; precision highp sampler2D;
uniform sampler2D segs; uniform int count; uniform mat3 face; varying vec2 vUv;
void main(){
  vec3 p = normalize(face*vec3(vUv,1.));
  float best = 9., panel = 0., groove = 9., gw = .05, extra = 0.; // extra: the number the seams carry, instead of gw
  for (int i=0; i<count; i++){
    vec4 A = texelFetch(segs, ivec2(0,i), 0), B = texelFetch(segs, ivec2(1,i), 0), C = texelFetch(segs, ivec2(2,i), 0);
    vec3 ab = B.xyz - A.xyz, ap = p - A.xyz;
    float d = length(ap - ab*clamp(dot(ap,ab)/dot(ab,ab), 0., 1.));
    if (A.w < .5) { if (d < best - 1e-5) { best = d; panel = dot(cross(A.xyz,B.xyz),p) > 0. ? C.x : C.y; extra = mix(C.z, C.w, clamp(dot(ap,ab)/dot(ab,ab),0.,1.)); } }
    else if (d/B.w < groove/gw) { groove = d; gw = B.w; }
  }
  gl_FragColor = vec4(best, panel, groove/gw, extra > 0. ? extra : gw);
}`;

export const noise = /* glsl */ `
float hash3(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
/** Added to three's standard material: seams and grooves at their real width and depth. The ball carries two
 *  surfaces, `was` and `now`. While `morph` goes from 0 to 1, a front sweeps along the ball: ahead of it the old
 *  seams close, behind it the new ones cut in. */
export const ballShape = /* glsl */ `
struct Skin { vec4 size; vec4 more; vec3 base; vec3 seam; vec3 groove; mat3 upright; };
uniform samplerCube wasMap, nowMap; uniform Skin was, now; uniform float morph;
varying vec3 vBall;
float ahead(vec3 p){ return p.x + .12*sin(p.y*5.+p.z*3.) - mix(-1.5, 1.5, morph); } // above 0: still the old ball
float opened(float a){ return morph >= 1. ? 1. : smoothstep(0., .35, abs(a)); }
float puffed(Skin k, vec4 s){ return -k.more.z*exp(-s.x/.085); } // more.z: how far leather panels bulge out between the seams
`;
/** The outline of a ball with bulging panels, for the vertex shader. */
export const ballOutline = /* glsl */ `
vBall = position;
{ vec3 d = normalize(position); float a = ahead(d);
  transformed *= 1. + opened(a)*(a > 0. && morph < 1. ? (was.more.z > 0. ? puffed(was, texture(wasMap, d)) : 0.) : (now.more.z > 0. ? puffed(now, texture(nowMap, d)) : 0.)); }`;
export const ballCommon = /* glsl */ `${ballShape}
${noise}float dip(float d){ return exp(-d*d*2.6); } // d = 1 at the edge of a groove
float ridge(float n){ n = 1.-abs(2.*n-1.); return n*n*n; }
// old leather: bulging panels puckered by the stitches, dents, a net of fine creases, and scratches
float leatherHeight(Skin k, vec4 s, vec3 p, float open, float detail){
  float stitch = .5+.5*cos(s.w*6.2832/.062);
  float h = open*(puffed(k, s) - .007*stitch*exp(-pow(s.x/.03, 2.))) + .012*noise3(p*4.) + .004*noise3(p*11.);
  vec3 q = p + .02*noise3(p*17.);
  float worn = smoothstep(.5,.75,noise3(p*3.1+5.)); // creases only in worn patches, a fine grain everywhere
  h -= k.size.w*worn*(.3*ridge(noise3(q*vec3(19.,31.,24.))) + .22*detail*ridge(noise3(q*57.+7.)));
  return h + k.size.w*detail*(.42*noise3(q*78.) + .3*noise3(p*165.));
}
vec3 leatherColor(Skin k, vec4 s, vec3 p, vec3 c, float open){
  float big = noise3(p*2.3+3.), mid = noise3(p*7.+1.), fine = noise3(p*42.);
  c *= mix(.62, 1.22, smoothstep(.2, .8, .6*big+.4*mid));                       // stains and faded patches
  c = mix(c, c*vec3(1.35,1.25,1.12), smoothstep(.12,.32,s.x)*smoothstep(.4,.8,mid)*.6); // rubbed where the panels stick out
  c *= 1.-.45*open*exp(-s.x/.05);                                               // dirt in the seams
  c *= mix(.86, 1.08, fine)*(1.-.16*smoothstep(.5,.75,noise3(p*3.1+5.))*ridge(noise3((p+.02*noise3(p*17.))*vec3(19.,31.,24.))));
  float scratch = smoothstep(.8,.9,noise3(vec3(p.x*9.+p.y*70., p.y*9.-p.z*55., p.z*8.+4.)))*smoothstep(.45,.7,big);
  return mix(c, c*1.7, scratch*.45);
}
// size: seam width, seam depth, groove depth, grain
float skinHeight(Skin k, vec4 s, vec3 p, float open, float detail){
  if (k.more.w < .5) return leatherHeight(k, s, p, open, detail) - open*(k.size.y*dip(s.x/(k.size.x*.5)) + k.size.z*dip(s.z*2.));
  if (k.more.w < 1.5) return open*(puffed(k, s) - .003*(.5+.5*cos(s.w*6.2832/.045))*exp(-pow(s.x/.022, 2.)) - k.size.y*dip(s.x/(k.size.x*.5))) + k.size.w*detail*noise3(p*95.) + .003*noise3(p*5.);
  if (k.more.w > 2.5 && k.more.w < 3.5) { // Jabulani: fine ridges, and shallow grooves that run round the triangles
    float g = s.y > 3.5 ? dip((s.x-.1)/.012) + dip((s.x-.2)/.012) : 0.;
    return -open*(k.size.y*dip(s.x/(k.size.x*.5)) + .0022*g) + detail*(k.size.w*noise3(p*95.) + (s.y < 3.5 ? .0009*sin((s.w+s.x*.6)*6.2832*24.) : 0.));
  }
  return -open*(k.size.y*dip(s.x/(k.size.x*.5)) + k.size.z*dip(s.z*2.)*clamp(s.w/.082,.45,1.)) + k.size.w*detail*noise3(p*95.);
}
float ballHeight(vec3 p, float detail){
  float a = ahead(p), open = opened(a);
  return a > 0. && morph < 1. ? skinHeight(was, textureCube(wasMap,p), p, open, detail) : skinHeight(now, textureCube(nowMap,p), p, open, detail);
}
// more: (unused), roughness, how far the panels bulge, which ball
float line(float x, float at, float w, float e){ return smoothstep(-w-e, -w+e, x-at)*(1.-smoothstep(w-e, w+e, x-at)); } // 1 within w of at
float upTo(float x, float at, float e){ return 1.-smoothstep(at-e, at+e, x); }
const vec3 WHITE = vec3(.87,.865,.85), INK = vec3(.012,.013,.018), GOLD = vec3(.62,.36,.03);

vec3 teamgeist(vec4 s, float e){
  // a black band inside the long panels, outlined in gold
  float band = s.w, has = step(.02, band);
  if (s.y > .5) return mix(mix(WHITE, GOLD, has*line(s.x, band+.012, .007, e)), INK, has*upTo(s.x, band, e));
  return mix(WHITE, GOLD, has*line(s.x, .022, .008, e));
}
vec3 jabulani(vec4 s, float e){
  if (s.y > 3.5) return WHITE;
  // from the seam inwards: black edge with a zigzag, yellow line, a mesh over the panel's colour, white middle
  int i = int(s.y+.5);
  vec3 hue = i == 0 ? vec3(.012,.10,.035) : i == 1 ? vec3(.30,.035,.012) : i == 2 ? vec3(.02,.06,.22) : vec3(.26,.10,.012);
  float d = s.x, f = 24., fine = 1.-smoothstep(.12, .45, fwidth(s.w)*f);
  float u = s.w*f + d*f*.75, v = s.w*f - d*f*.75, thick = mix(.15, .30, smoothstep(.12, .33, d));
  vec2 g = abs(fract(vec2(u,v))-.5);
  float mesh = 1.-smoothstep(thick-.06, thick+.06, min(g.x,g.y));
  vec3 c = mix(mix(hue, INK, .55), mix(hue*1.35, INK, mesh), fine);
  c = mix(c, hue*1.7, .4*smoothstep(.2,.33,d)*(1.-mesh*fine));
  c = mix(c, WHITE, smoothstep(.335-e, .335+e, d));
  c = mix(c, GOLD*1.15, upTo(d, .098, e));
  c = mix(c, INK, upTo(d, .074, e));
  float zig = abs(fract(s.w*f*.75)-.5)*2.;
  return mix(c, WHITE*.75, fine*line(d, .032+.024*zig, .0035, e));
}
vec3 brazuca(vec4 s, float e){
  // ribbons along the seams, dark where three panels meet
  int i = int(s.y+.5);
  vec3 hue = i == 0 ? vec3(.01,.19,.47) : i == 1 ? vec3(.68,.09,.01) : vec3(.005,.24,.075), other = i == 0 ? vec3(.01,.22,.10) : i == 1 ? vec3(.02,.04,.16) : vec3(.02,.12,.38);
  float d = s.x, end = min(s.w, 2.515-s.w), f = 46., fine = 1.-smoothstep(.12,.45,fwidth(s.w)*f);
  vec2 q = fract(vec2(s.w*f, d*f))-.5;
  float dot_ = (1.-smoothstep(.16,.26,length(q)))*fine;
  float w = .165 - .02*smoothstep(.3, 1.1, end);
  vec3 c = mix(WHITE, INK, upTo(d, w, e));
  c = mix(c, other, upTo(d, w-.018, e));
  c = mix(c, mix(other, WHITE, .75), line(d, w-.046, .003, e));
  c = mix(c, hue*mix(1., 1.35, dot_), upTo(d, w-.049, e));
  c = mix(c, INK, upTo(d, .036, e));
  float corner = 1.-smoothstep(.16, .42, end);
  return mix(c, mix(INK, WHITE*.6, dot_*.8), corner*upTo(d, w-.018, e));
}
vec3 trionda(Skin k, vec4 s, vec3 p, float e){
  // each panel has three waves, in red, blue and green, which swirl out from its middle
  vec3 at[4]; at[0] = vec3(1.,1.,1.)*.57735; at[1] = vec3(1.,-1.,-1.)*.57735; at[2] = vec3(-1.,1.,-1.)*.57735; at[3] = vec3(-1.,-1.,1.)*.57735;
  int i = int(clamp(s.y+.5, 0., 3.));
  vec3 q = k.upright*p, c = at[i];
  float r = acos(clamp(dot(q,c),-1.,1.)), a = .02+.8*(r-.2)/.78, sa = sin(a), ca = cos(a);
  q = q*ca + cross(c,q)*sa + c*dot(c,q)*(1.-ca);
  float low = 9., next = 9.; int wave = 0;
  for (int j = 0; j < 4; j++) if (j != i) { float h = dot(q, at[j]); if (h < low) { next = low; low = h; wave = j; } else if (h < next) next = h; }
  int pair = i+wave == 3 ? 0 : (i+wave == 2 || i+wave == 4) ? 1 : 2; // opposite pairs share a colour, so that three different ones meet
  vec3 hue = pair == 0 ? vec3(.62,.025,.02) : pair == 1 ? vec3(.025,.13,.50) : vec3(.02,.30,.06);
  float d = s.x, gap = (next-low)*.6, f = 62., fine = 1.-smoothstep(.12,.45,fwidth(d)*f);
  float rings = smoothstep(.25,.4,abs(fract(min(d, .16+gap*1.1)*f)-.5));
  vec3 col = mix(hue, hue*.42, fine*rings*(1.-smoothstep(.27,.34,min(d, .16+gap*1.1))));
  col *= .82+.36*noise3(p*26.);
  float swoosh = .025 + .09*smoothstep(.15,.8,r);
  col = mix(col, hue*.2, upTo(gap, swoosh, fwidth(gap)+.002));
  col = mix(col, WHITE, line(gap, swoosh+.008, .007, fwidth(gap)+.001));
  return mix(WHITE, col, smoothstep(.142-e, .142+e, d));
}
vec3 skinColor(Skin k, vec4 s, vec3 p, float open){
  float e = min(fwidth(s.x), .02)+.0008, across = s.x/(k.size.x*.5);
  vec3 c = k.base;
  if (k.more.w < .5) c = leatherColor(k, s, p, c, open);
  else if (k.more.w < 1.5) { // Telstar: black pentagons; the white has yellowed a little
    c = mix(k.base*mix(.93, 1.03, noise3(p*3.)), vec3(.013,.013,.015), clamp(s.y,0.,1.));
    c *= 1.-.22*exp(-s.x/.03);
  } else {
    c = k.more.w < 2.5 ? teamgeist(s,e) : k.more.w < 3.5 ? jabulani(s,e) : k.more.w < 4.5 ? brazuca(s,e) : trionda(k,s,p,e);
    c = mix(WHITE, c, open);
  }
  c = mix(c, k.seam, max(dip(across)*.75, 1.-smoothstep(.2,.6,across))*open); // solid in the middle, where the panels' colours meet
  return mix(c, k.groove, (k.size.z == 0. ? 0. : dip(s.z*2.))*(k.more.w < .5 ? .96 : .3)*open);
}`;
export const ballColor = /* glsl */ `
vec3 bp = normalize(vBall);
float front_ = ahead(bp), open_ = opened(front_), isNow = morph >= 1. ? 1. : 1. - smoothstep(-.015, .015, front_);
diffuseColor.rgb = mix(skinColor(was, textureCube(wasMap,bp), bp, open_), skinColor(now, textureCube(nowMap,bp), bp, open_), isNow);`;
export const ballRoughness = /* glsl */ `roughnessFactor = mix(was.more.y, now.more.y, isNow) - .16*mix(step(was.more.w,.5), step(now.more.w,.5), isNow)*smoothstep(.35,.75,noise3(bp*7.+1.));`;
export const ballNormal = /* glsl */ `
{
  float detail = 1. - smoothstep(.002, .008, length(fwidth(vBall)));
  float e = max(.0035, .6*length(fwidth(vBall)));
  vec3 t1 = normalize(abs(bp.y) < .9 ? cross(bp, vec3(0,1,0)) : cross(bp, vec3(1,0,0))), t2 = cross(bp, t1);
  float hx = ballHeight(normalize(bp+t1*e),detail) - ballHeight(normalize(bp-t1*e),detail);
  float hy = ballHeight(normalize(bp+t2*e),detail) - ballHeight(normalize(bp-t2*e),detail);
  normal = normalize(ballNormalMatrix * normalize(bp - (t1*hx + t2*hy)/(2.*e)));
}`;

/** The Tiento's lace. vStrap: across the strap (-1 to 1), along it (-1 to 1), and which piece it is. */
export const laceColor = /* glsl */ `
if (side*(vAt.x + .12*sin(vAt.y*5.+vAt.z*3.) - mix(-1.5, 1.5, morph)) < 0.) discard; // the same front as on the ball
{
  float edge = abs(vStrap.x), end = abs(vStrap.y);
  float patch_ = noise3(vAt*28.+vStrap.z*9.), fibre = noise3(vec3(vStrap.x*7., vStrap.y*2.5, vStrap.z*5.)*vec3(1.4,1.,1.));
  diffuseColor.rgb *= mix(.7, 1.3, patch_)*mix(.85, 1.12, fibre);
  diffuseColor.rgb *= 1. - .38*smoothstep(.72, 1., edge);        // darker cut edges
  diffuseColor.rgb *= 1. - .6*smoothstep(.62, .95, end);         // dirt towards the eyelets
}`;
export const laceNormal = /* glsl */ `
{
  float fine = 1. - smoothstep(.002, .008, length(fwidth(vAt)));
  float h = .0012*noise3(vAt*45.) + fine*.0003*noise3(vAt*230.) + fine*.0003*noise3(vec3(vStrap.x*9., vStrap.y*3., vStrap.z*7.));
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
  float det = dot(sx, r1);
  normal = normalize(abs(det)*normal - sign(det)*(dFdx(h)*r1 + dFdy(h)*r2));
}`;
