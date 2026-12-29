export const light = /* glsl */ `
uniform sampler2D palette, environment;
uniform int lightCount, skyMode;
uniform vec3 sunDir, solar, skyColor, horizon, floorColor, fogColor, backgroundColor;
uniform vec4 atmosphere;
uniform vec3 rayleighColor,mieColor,ozoneColor;
uniform bool gridGroundOnly;
uniform float groundFade;
uniform vec3 gridColor, edgeColor;
uniform float floorGloss, floorRoughness, edgeWidth, gridWidth, spacing, fogPhase;
uniform float sunRadius, skyPower, rotation, fog;
uniform bool shadows, sunDisk, transparent, flatBackground, translucentShadows;
uniform bool misReflect, misScatter, globalIllumination, pixelated;

struct Material {
  vec3 color;
  float emission, metal, rough, trans, ior, density, spec, phase;
  int kind;
};

Material material(int index) {
  if (index < 0) return Material(floorColor,0.,floorGloss,floorRoughness,0.,1.,0.,0.,0.,0);
  vec4 a = texelFetch(palette,ivec2(index,0),0);
  vec4 b = texelFetch(palette,ivec2(index,1),0);
  vec4 c = texelFetch(palette,ivec2(index,2),0);
  return Material(a.rgb,a.a,b.x,b.y,b.z,b.w,c.x,c.y,c.z,int(c.w));
}

float phaseHG(float cosTheta, float g) {
  float k = max(0.0001, 1. + g*g - 2.*g*cosTheta);
  return (1. - g*g) / (k*sqrt(k));
}

vec3 skyLight(vec3 d, bool disk) {
  float a = max(0.,dot(sunDir,d));
  float zenith = max(0.,d.z);
  vec3 sky;
  if (skyMode == 3) {
    vec2 uv = vec2(0.5 + (atan(d.y,d.x) + rotation)/(2.*PI),acos(clamp(d.z,-1.,1.))/PI);
    sky = textureLod(environment,uv,0.).rgb;
  } else if (skyMode == 2) {
    // Analytic single-scattering sky with optical depth increasing at the horizon.
    float mass = 1./(0.12 + zenith);
    vec3 ray = rayleighColor * atmosphere.x;
    vec3 mie = mieColor * .25 * atmosphere.y;
    vec3 extinction = ray + mie + atmosphere.z * .12 * ozoneColor;
    vec3 scatter = ray * (1.+a*a) * 0.75 + mie * phaseHG(a,atmosphere.w);
    sky = skyColor * 2.2 * scatter * (1. - exp(-mass*extinction)) / max(vec3(.001),extinction);
  } else sky = skyMode == 0 ? mix(horizon,skyColor,sqrt(zenith)) : skyColor;
  sky *= skyPower;
  if (disk && sunDisk && a > cos(max(0.004,sunRadius))) sky += solar * 8.;
  return sky;
}

vec3 sunSample() {
  if (sunRadius == 0.) return sunDir;
  return basis(sunDir) * polar(mix(cos(sunRadius),1.,rand()),2.*PI*rand());
}

// In VOX glass the palette stores the transmittance at unit optical
// depth. Beer-Lambert extinction is -log(colour), not 1-colour. Keep a
// true black channel opaque for positive depths and avoid pow(0, 0).
vec3 transmittance(Material m, float distanceInMedium) {
  float depth = m.density * distanceInMedium;
  if (depth <= 0.) return vec3(1.);
  if (m.kind == 0) {
    // Some mobile/software GLSL implementations lower pow to exp2(log2)
    // and clamp zero to the smallest normal float. At low density this
    // leaks visible light. Select the exact zero channel explicitly.
    return mix(vec3(0.), pow(max(m.color,vec3(1.e-16)),vec3(depth)), greaterThan(m.color,vec3(0.)));
  }
  if (m.kind == 2 || m.kind == 4) return vec3(exp(-depth));
  return exp(-depth * (1. - m.color));
}

// A straight visibility path still records coloured Beer attenuation and
// transmission at boundaries. Refraction itself is sampled on the main path.
vec3 visibility(vec3 o, vec3 d, float limit, int medium) {
  if (!shadows) return vec3(1);
  vec3 weight = vec3(1);
  for (int stepIndex=0; stepIndex<12; ++stepIndex) {
    Hit h = march(o,d,medium,limit);
    if (medium != 0) {
      weight *= transmittance(material(medium),h.t);
    }
    if (h.t >= limit) return weight;
    if (h.id < 0) return vec3(0);
    if (h.id != 0) {
      Material m = material(h.id);
      if (m.trans == 0. || !translucentShadows) return vec3(0);
      weight *= m.trans * (1.-m.metal);
    }
    medium = h.id;
    o += h.t*d - h.n*EPS;
    limit -= h.t;
  }
  return vec3(0);
}

// Power heuristic for the two ways a scattering event can reach an emitter.
float powerWeight(float p, float q) {
  return p*p / max(1.e-18,p*p + q*q);
}

struct LightSample {
  vec3 d;
  vec3 radiance;
  float pdf;
};

LightSample sampleFace(vec3 o, int medium) {
  int pick = min(lightCount-1,int(rand()*float(lightCount)));
  vec4 face = texelFetch(lights,ivec2(pick%256,pick/256),0);
  int code = int(face.w);
  vec3 ln = vec3(0);
  ln[(code%8)/2] = (code%2==1) ? 1. : -1.;
  vec3 vector = inWorld(face.xyz + .5 + basis(ln) * vec3(rand()-.5,rand()-.5,.5)) - o;
  float d2 = dot(vector,vector);
  vec3 d = vector * inversesqrt(max(1.e-12,d2));
  float cosLight = -dot(d,ln);
  if (cosLight < .00001) return LightSample(d,vec3(0),1.);
  float p = d2 / (cosLight * float(lightCount) * faceArea(ln));
  vec4 emitter = texelFetch(palette,ivec2(code/8,0),0);
  float transmittance = medium==0 && fog>0. ? exp(-fog*sqrt(d2)) : 1.;
  return LightSample(d,emitter.rgb*emitter.a*transmittance*visibility(o,d,sqrt(d2)-EPS,medium),max(.0000001,p));
}

float geometryTerm(float nd, float alpha2) {
  return 2.*nd / max(.00001,nd + sqrt(alpha2 + (1.-alpha2)*nd*nd));
}

vec3 schlick(vec3 f0, float cosine) {
  return mix(f0, vec3(1), pow(clamp(1.-cosine,0.,1.),5.));
}

vec3 halfVector(vec3 n, float alpha2) {
  float u = rand();
  float cosTheta = sqrt((1.-u) / max(1.e-8,1. + (alpha2-1.)*u));
  return basis(n) * polar(cosTheta,2.*PI*rand());
}

vec3 directGGX(vec3 v, vec3 l, vec3 n, vec3 f0, float alpha2) {
  vec3 h = normalize(v+l);
  float nh = max(0.,dot(n,h)), nv = max(.00001,dot(n,v)), nl = max(0.,dot(n,l));
  float denom = nh*nh*(alpha2-1.) + 1.;
  float d = alpha2 / max(1.e-10,denom*denom);
  float g = geometryTerm(nl,alpha2)*geometryTerm(nv,alpha2);
  return schlick(f0,dot(v,h)) * d*g / (4.*nv);
}

float ggxPdf(vec3 v, vec3 h, vec3 n, float alpha2) {
  float nh=max(0.,dot(n,h));
  float denom=nh*nh*(alpha2-1.)+1.;
  return alpha2*nh / max(1.e-12,4.*PI*dot(v,h)*denom*denom);
}
`;
