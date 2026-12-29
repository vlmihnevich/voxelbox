import { intersection } from "./intersection.ts";
import { light } from "./light.ts";

export const vertex = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(p*2.-1.,0.,1.);
}
`;

// A one-pixel integer target lets picking use the exact same surface tests
// as rendering, including the space between individual rounded voxels.
export const probe =
  /* glsl */ `#version 300 es
#define PICK
precision highp float;
precision highp int;
precision highp sampler2D;
const float EPS=0.0008;
const float INF=1.e7;
uniform vec3 probeOrigin,probeDirection;
layout(location=0) out highp uvec4 result;
` +
  intersection +
  /* glsl */ `
void main() {
  Hit hit=march(probeOrigin,probeDirection,0,INF);
  result=hit.id<=0 ? uvec4(0) :
    uvec4(uint(queryCell.x),uint(queryCell.y),uint(queryCell.z | (hit.id<<16)),floatBitsToUint(hit.t));
}
`;

const common = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D previous;
uniform bool lowPrecision;
uniform vec2 resolution;
uniform vec2 imageSize, tileOrigin;
uniform int iteration, passType;
layout(location=0) out vec4 pixel;

const float PI = 3.14159265359;
const float EPS = 0.0008;
const float INF = 1.e7;

vec4 readHDR(ivec2 p) {
  vec4 value = texelFetch(previous,p,0);
  if (lowPrecision) value.rgb = exp2(value.rgb * 8.) - 1.;
  return value;
}
`;

export const primary =
  common +
  /* glsl */ `
layout(location=1) out vec4 guide;
uint state;
float rand() {
  // PCG permutation, independent stream for each pixel and sample.
  state = state * 747796405u + 2891336453u;
  uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return float(((word >> 22u) ^ word) >> 8u) / 16777216.;
}

mat3 basis(vec3 n) {
  vec3 x = normalize(cross(abs(n.z)>.95 ? vec3(0,1,0) : vec3(0,0,1),n));
  return mat3(x,cross(n,x),n);
}

vec3 polar(float c, float phi) {
  return vec3(vec2(cos(phi),sin(phi))*sqrt(max(0.,1.-c*c)),c);
}

` +
  intersection +
  light +
  /* glsl */ `

uniform vec3 eye, forward, up, right;
uniform vec4 frustum;
uniform bool orthographic, antiAlias;
uniform int projection, blades, bounces, diffuseDepth, scatterDepth, specularDepth;
uniform float distanceToTarget, aperture, bladeAngle, focusDepth, clampEnergy, lensAngle;
uniform float shutter, shutterSamples;

bool cameraRay(out vec3 o, out vec3 d) {
  vec2 jitter = antiAlias ? vec2(rand(),rand()) - .5 : vec2(0);
  vec2 uv = (gl_FragCoord.xy + tileOrigin + jitter) / imageSize * 2. - 1.;
  vec2 plane = (uv + frustum.zw) * frustum.xy;
  vec3 offset = right * plane.x + up * plane.y;
  o = eye;
  if (projection == 1) {
    float latitude = uv.y*lensAngle*.25;
    float longitude = uv.x*lensAngle*.5;
    d = cos(latitude)*(forward*cos(longitude) + right*sin(longitude)) + up*sin(latitude);
  } else if (projection == 2) {
    vec2 q = uv * vec2(imageSize.x/imageSize.y,1.)*tan(lensAngle*.25);
    d = normalize((1.-dot(q,q))*forward + 2.*(q.x*right+q.y*up));
  } else if (projection == 3) {
    vec2 q = uv*imageSize/min(imageSize.x,imageSize.y);
    float radius = length(q);
    if (radius>1.) { d=forward; return false; }
    float theta=radius*lensAngle*.5;
    d = cos(theta)*forward + sin(theta)*(q.x*right+q.y*up)/max(1.e-8,radius);
  } else if (orthographic) {
    o += offset;
    d = forward;
  } else d = normalize(forward + offset);
  if (aperture <= 0.) return true;
  float depth = focusDepth;
  vec3 point = o + d * ((projection == 0 || projection == 4) ? depth / max(1.e-8,dot(d,forward)) : depth);
  float angle = rand()*2.*PI;
  float radius = sqrt(rand());
  if (blades >= 3) {
    float halfAngle = PI/float(blades);
    radius *= cos(halfAngle) / cos(mod(angle+bladeAngle,2.*halfAngle)-halfAngle);
  }
  vec3 lens = (right * cos(angle) + up * sin(angle)) * (radius*aperture);
  if (projection == 0 && orthographic) {
    // An orthographic camera has a virtual entrance pupil near the scene.
    o += lens * depth / max(1.,frustum.y*2.);
  } else o += lens;
  d = normalize(point-o);
  return true;
}

vec3 surfaceColor(vec3 color, Hit h, vec3 p) {
  p=inGrid(p);
  if (h.id < 0 && gridWidth > 0.) {
    vec2 dist = abs(fract(p.xy/spacing+.5)-.5)*spacing;
    if (min(dist.x,dist.y) < gridWidth) return gridColor;
  }
  if (h.id>0 && gridWidth>0. && !gridGroundOnly) {
    vec3 dist = abs(fract(p/spacing+.5)-.5)*spacing + abs(h.n);
    if (min(dist.x,min(dist.y,dist.z))<gridWidth) return gridColor;
  }
  if (h.id > 0 && shape == 0 && edgeWidth > 0.) {
    vec3 dist = abs(fract(p+.5)-.5) + abs(h.n);
    if (min(dist.x,min(dist.y,dist.z)) < edgeWidth + .5*(1.-cellSize)) return edgeColor;
  }
  return color;
}

bool primaryRay(int path, out vec3 o, out vec3 d) {
  state = uint(gl_FragCoord.x + tileOrigin.x) + uint(gl_FragCoord.y + tileOrigin.y)*uint(imageSize.x) + uint(path)*2654435769u;
  bool onLens=cameraRay(o,d);
  if (shutter>0.) {
    // Integrate a real camera orbit over the shutter interval. Stratifying
    // the yaw by path gives every sample a disjoint time interval.
    float yaw = shutter * ((float(path)+rand())/shutterSamples-.5);
    mat2 turn = mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw));
    vec2 pivot = eye.xy + forward.xy*distanceToTarget;
    o.xy = pivot + turn*(o.xy-pivot);
    d.xy = turn*d.xy;
  }
  return onLens;
}
`;

export const trace =
  primary +
  /* glsl */ `
// One scattering event in the air for each unobstructed path segment.
// The sampled incident sky direction follows the HG phase function, giving
// unit importance weight. The separate finite sun disk uses its own PDF.
vec3 fogLight(vec3 q, vec3 direction) {
  float u=rand(), g=fogPhase;
  float ratio=(1.-g*g)/max(.000001,1.-g+2.*g*u);
  float c=abs(g)<.001 ? 2.*u-1. : (1.+g*g-ratio*ratio)/(2.*g);
  vec3 ambient=basis(direction)*polar(clamp(c,-1.,1.),2.*PI*rand());
  vec3 value=skyLight(ambient,false);
  if(shadows && march(q,ambient,0,INF).t<INF) value=vec3(0);
  if(any(greaterThan(solar,vec3(0)))){
    vec3 l=sunSample();
    value+=.25*solar*phaseHG(dot(direction,l),g)*visibility(q,l,INF,0);
  }
  return value*fogColor;
}

vec4 integrate(vec3 o, vec3 d) {
  vec3 radiance = vec3(0), weight = vec3(1);
  int medium = 0, diffuse = 0, scatters = 0, specularEvents = 0;
  float bsdfPdf = 0., previousTravel=0.;
  bool primary = true, showSun = true;
  guide=vec4(0);
  for (int bounce=0; bounce<bounces; bounce++) {
    Hit hit = march(o,d,medium,INF);
    if (primary && transparent && (hit.t >= INF || hit.id < 0)) return vec4(0);
    if (primary && hit.t<INF) guide=vec4(hit.n*.5+.5,float(max(hit.id,0))/255.);
    if (medium != 0) {
      Material inside = material(medium);
      if (inside.kind == 2 || inside.kind == 4) {
        // Analog free-flight sampling. Escape already includes the probability
        // of survival, so no additional Beer factor is applied here.
        // SSS uses a reduced scattering coefficient and separate chromatic
        // absorption along the travelled distance (random-walk transport).
        bool sss = inside.kind == 4;
        float rate = sss ? inside.density / (1.-inside.phase) : inside.density;
        float travel = -log(max(1.e-7,1.-rand()))/max(.0000001,rate);
        if (sss) weight *= exp(-inside.density * min(hit.t,travel) * (1.-inside.color));
        if (travel < hit.t) {
          if (scatters++ >= scatterDepth) break;
          o += travel*d;
          if (!sss) weight *= inside.color;
          vec3 l = sunSample();
          float g = inside.phase;
          radiance += weight * solar * .25 * phaseHG(dot(l,d),g) * visibility(o,l,INF,medium);
          bool directScatter=lightCount>0 && misScatter && inside.ior==1. && translucentShadows;
          if (directScatter) {
            LightSample emitter=sampleFace(o,medium);
            float q=phaseHG(dot(d,emitter.d),g)/(4.*PI);
            radiance += weight*emitter.radiance*q*powerWeight(emitter.pdf,q)/emitter.pdf;
          }
          float u = rand();
          float r = (1.-g*g)/(1.-g + 2.*g*u);
          float c = abs(g) < 0.001 ? 2.*u-1. : (1.+g*g-r*r)/(2.*g);
          d = basis(d) * polar(clamp(c,-1.,1.),2.*PI*rand());
          bsdfPdf=directScatter ? phaseHG(c,g)/(4.*PI) : 0.;
          previousTravel=0.;
          showSun=false;
          continue;
        }
      } else {
        vec3 attenuation = exp(-inside.density * hit.t * (1. - inside.color));
        if (inside.kind == 3) {
          float light = inside.emission * (1. - exp(-inside.density * hit.t));
          radiance += weight * inside.color * light;
        }
        weight *= attenuation;
      }
    }
    if(fog>0. && medium==0 && passType<=1 && !(primary && flatBackground && hit.t>=INF)) {
      // Infinite sky rays also pass through the medium. Previously unfiltered
      // sky illuminated the background and all diffuse bounces even through
      // perfectly absorbing fog. Keep the flat/transparent output independent.
      float nearOffset=primary && orthographic && projection==0 ? max(0.,distanceToTarget-frustum.y):0.;
      float path=max(0.,hit.t-nearOffset);
      float f=hit.t>=INF ? 0. : exp(-fog*path);
      if(any(greaterThan(fogColor,vec3(0))) && f<1.){
        float travel=-log(max(1.e-7,1.-rand()*(1.-f)))/fog;
        radiance+=weight*(1.-f)*fogLight(o+d*(nearOffset+travel),d);
      }
      if(hit.t>=INF)break;
      weight*=f;
    }
    if (hit.t >= INF) {
      vec3 sky = primary && flatBackground ? backgroundColor : skyLight(d,showSun);
      radiance += weight * sky;
      break;
    }
    vec3 p = o + d*hit.t;
    vec3 n = hit.n;
    Material m = material(hit.id != 0 ? hit.id : medium);
    m.color = surfaceColor(m.color,hit,p);
    if (medium!=0 && hit.id==0 && m.ior==1.) {
      // Preserve the sampled direction and its density at a null interface.
      previousTravel+=hit.t;
      medium=0;
      o=p-n*EPS;
      continue;
    }
    if (primary) {
      if (hit.id < 0 && groundFade>0.) {
        float fade = 1.-smoothstep(0.,groundFade,-d.z);
        radiance += weight * fade * skyLight(d,false);
        weight *= 1.-fade;
      }
      if (passType == 2) return vec4(m.color,1.);
      if (passType == 3) return vec4(n*.5+.5,1.);
      if (passType == 4) return vec4(vec3(clamp(.5 + (distanceToTarget-hit.t)/gridSize.z,0.,1.)),1.);
      if (passType == 5) {
        vec3 probe = basis(n)*polar(sqrt(rand()),rand()*2.*PI);
        float ao = march(p+n*EPS,probe,0,8.).t;
        return vec4(vec3(smoothstep(0.,8.,ao)),1.);
      }
    }
    bool cameraHit = primary;
    primary = false;
    if (passType == 1) m = Material(vec3(.7),0.,0.,0.,0.,1.,0.,0.,0.,0);
    if (m.emission > 0. && m.kind == 0) {
      float mis = 1.;
      if (lightCount > 0 && bsdfPdf > 0.) {
        float distance=previousTravel+hit.t;
        float lightPdf = distance*distance / max(.000001,-dot(n,d)*float(lightCount)*faceArea(n));
        mis = powerWeight(bsdfPdf,lightPdf);
      }
      float intensity=m.emission;
      if (cameraHit && hit.id>0) {
        float ldr=texelFetch(palette,ivec2(hit.id,3),0).r;
        intensity=mix(intensity,min(1.,intensity),ldr);
      }
      radiance += weight * intensity * m.color * mis;
    }
    bsdfPdf = 0.;
    previousTravel=0.;
    float alpha2 = max(1.e-8, pow(m.rough,4.));
    bool transmitted = hit.id == 0 || (m.trans > 0. && rand() < m.trans*(1.-m.metal));
    vec3 v = -d;
    if (transmitted) {
      float before = medium == 0 ? 1. : material(medium).ior;
      float after = hit.id == 0 ? 1. : m.ior;
      vec3 h = m.rough < .01 ? n : halfVector(n,alpha2);
      if (dot(h,v) <= 0.) h = n;
      float eta = before / after;
      if (before!=after && specularEvents++>=specularDepth) break;
      float f0 = (before-after)/(before+after);
      float f = before == after ? 0. : schlick(vec3(f0*f0),dot(h,v)).x;
      vec3 r = refract(d,h,eta);
      if (dot(r,n) >= 0. || rand() < f) {
        d = reflect(d,h);
        if (dot(d,n) < 0.) d = reflect(-v,n);
        o = p + n*EPS;
      } else {
        medium = hit.id;
        d = r;
        o = p - n*EPS;
      }
      showSun = true;
      continue;
    }

    if (pixelated && cameraHit && shape==0 && hit.id>0 && m.trans==0. && m.metal==0.) {
      vec3 cell=floor(inGrid(p)-n*EPS);
      p=inWorld(cell+.5+n*.5*cellSize);
      state=uint(cell.x)+uint(cell.y)*104729u+uint(cell.z)*228017u+uint(iteration)*2654435769u;
    }
    o = p + n*EPS;
    float metal = m.metal / max(0.00001,1.-m.trans*(1.-m.metal));
    vec3 f0 = mix(vec3(m.spec*.08),m.color,metal);
    float specular = max(metal,m.spec*.08);
    vec3 albedo = m.color * (1.-metal) * (1.-m.spec*.08);
    float nv = max(0.0001,dot(n,v));
    bool glossyMIS=misReflect && specular>0. && m.rough>=.03;
    bool diffusePath=globalIllumination && diffuse<diffuseDepth;
    if (!globalIllumination) radiance+=weight*albedo*skyLight(n,false)*(fog>0.?fogColor:vec3(1));
    if (lightCount > 0 && (metal<1. || glossyMIS) && passType!=1) {
      LightSample emitter=sampleFace(o,0);
      float nl=dot(n,emitter.d);
      if (nl>0.) {
        float pLight=emitter.pdf;
        float q=diffusePath && bounce+1<bounces ? (1.-specular)*nl/PI : 0.;
        vec3 direct=albedo*nl*powerWeight(pLight,q);
        if (glossyMIS) {
          vec3 h=normalize(v+emitter.d);
          float qSpec=bounce+1<bounces && specularEvents<specularDepth ? specular*ggxPdf(v,h,n,alpha2) : 0.;
          direct+=directGGX(v,emitter.d,n,f0,alpha2)*powerWeight(pLight,qSpec);
        }
        radiance+=weight*direct*emitter.radiance/(PI*pLight);
      }
    }
    if (max(solar.r,max(solar.g,solar.b)) > 0.) {
      vec3 l = sunSample();
      float nl = dot(n,l);
      if (nl > 0.) {
        vec3 direct = albedo*nl;
        if (specular > 0. && m.rough >= .03) direct += directGGX(v,l,n,f0,alpha2);
        radiance += weight * direct * solar * visibility(o,l,INF,0);
      }
    }
    if (rand() < specular) {
      if (specularEvents++>=specularDepth) break;
      vec3 h = m.rough < .01 ? n : halfVector(n,alpha2);
      d = reflect(d,h);
      float nl = dot(n,d), vh = dot(v,h);
      if (nl <= 0. || vh <= 0.) break;
      float g = geometryTerm(nl,alpha2)*geometryTerm(nv,alpha2);
      weight *= schlick(f0,vh) * (g*vh / max(1.e-8,nv*dot(n,h)*specular));
      if (glossyMIS) bsdfPdf=specular*ggxPdf(v,h,n,alpha2);
      showSun = m.rough < .03;
    } else {
      if (!diffusePath) break;
      diffuse++;
      d = basis(n) * polar(sqrt(rand()),rand()*2.*PI);
      bsdfPdf = (1.-specular)*dot(d,n)/PI;
      weight *= albedo / max(1.e-6,1.-specular);
      showSun = false;
    }
    if (bounce >= 3) {
      float survival = clamp(max(weight.r,max(weight.g,weight.b)),.05,.95);
      if (rand() >= survival) break;
      weight /= survival;
    }
  }
  if (clampEnergy > 0.) {
    float peak = max(max(radiance.r,radiance.g),radiance.b);
    radiance *= min(1.,clampEnergy/max(1.e-8,peak));
  }
  return vec4(max(vec3(0),radiance),1.);
}

void main() {
  vec3 o,d;
  bool onLens=primaryRay(iteration,o,d);
  guide=vec4(0.);
  vec4 value = onLens ? integrate(o,d) : vec4(0,0,0,transparent?0.:1.);
  if (any(isnan(value)) || any(isinf(value))) value = vec4(0,0,0,1);
  if (iteration != 0) value = mix(readHDR(ivec2(gl_FragCoord.xy)),value,1./float(iteration+1));
  if (lowPrecision) {
    // Stochastic rounding avoids freezing a running mean in an RGBA8 target.
    value.rgb = log2(1.+value.rgb)/8.;
    value += vec4(rand()-.5)/255.;
  }
  pixel = value;
}
`;

export const display =
  common +
  /* glsl */ `
uniform int tone;
uniform float exposure, gamma, albedoGamma, saturation, contrast, vignette, denoise;
uniform float bloom, threshold, radius, bloomAspect;
uniform sampler2D guideTexture, filteredTexture;
uniform bool filtered;
uniform bool guided;
uniform float compareCut;

vec4 tap(ivec2 pos) {
  return readHDR(clamp(pos,ivec2(0),ivec2(resolution)-1));
}

vec3 bilateral(vec4 center, ivec2 p) {
  float scale = max(.06, .65/sqrt(float(max(1,iteration))));
  vec3 total = center.rgb;
  float norm = 1.;
  vec4 surface=texelFetch(guideTexture,p,0);
  int extent=guided ? 2 : 1;
  for (int y=-extent; y<=extent; ++y) for (int x=-extent; x<=extent; ++x) {
    if (x == 0 && y == 0) continue;
    ivec2 pos=clamp(p+ivec2(x,y),ivec2(0),ivec2(resolution)-1);
    vec4 neighbor = readHDR(pos);
    if (guided) {
      vec4 guideValue=texelFetch(guideTexture,pos,0);
      if (surface.w!=guideValue.w || distance(surface.xyz,guideValue.xyz)>.17) continue;
    }
    vec3 diff = (center.rgb-neighbor.rgb)/(1.+center.rgb+neighbor.rgb);
    float dist = dot(diff,diff)/(scale*scale) + 8.*abs(neighbor.a-center.a);
    float w = exp(-dist - .3 * float(x*x + y*y));
    total += neighbor.rgb * w;
    norm += w;
  }
  return mix(center.rgb,total/norm,denoise);
}

vec3 glow(ivec2 p) {
  vec3 sum = vec3(0);
  float norm = 0.;
  const mat2 turn = mat2(-.737369,.67549,-.67549,-.737369);
  vec2 dir = vec2(1,0);
  for (int i=1; i<=40; ++i) {
    float r = float(i) / 40.;
    vec3 light = tap(p+ivec2(round(dir*radius*r*2.*vec2(bloomAspect,1.)))).rgb;
    float w = exp(-r*r*2.);
    sum += max(light-vec3(threshold),vec3(0.))*w;
    norm += w;
    dir = turn*dir;
  }
  return sum/norm;
}

vec3 aces(vec3 x) {
  return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 center = tap(p);
  vec3 c = center.rgb;
  if (gl_FragCoord.x>=resolution.x*compareCut) {
    if (filtered) c = texelFetch(filteredTexture,p,0).rgb * center.a;
    else if (denoise > 0. && (passType <= 1 || passType == 5)) c = bilateral(center,p);
  }
  if (bloom > 0.) c += glow(p)*bloom;
  c /= max(center.a,0.00001);
  if (passType <= 1) {
    // Lens falloff uses the vertical frame as its unit, including in photos.
    vec2 uv = (2.*(gl_FragCoord.xy + tileOrigin)-imageSize) / imageSize.y;
    float falloff=1.+5.*vignette*vignette*dot(uv,uv);
    c *= exp2(exposure)/(falloff*falloff);
    if (tone == 0) c = aces(c);
    if (tone == 1) c = c/(1.+c);
    c = mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,saturation);
    c = pow(max(c,vec3(0)),vec3(1./gamma));
    c = (c-.5)*contrast+.5;
  } else if (passType == 2) c = pow(c,vec3(1./albedoGamma));
  pixel = vec4(clamp(c,0.,1.),center.a);
  if (compareCut>0. && compareCut<1. && p.x==int(resolution.x*compareCut))
    pixel=vec4(1.,.73,.33,1.);
}
`;
