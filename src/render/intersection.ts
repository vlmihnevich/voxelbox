import { maxRaySteps } from "./atlas.ts";
import { isosurface } from "./isosurface.ts";

export const intersection = /* glsl */ `
uniform sampler2D lights;
uniform highp usampler3D voxels, occupied;
uniform bool paged;
uniform vec3 gridSize, regionGrid;
uniform vec3 voxelScale, scaleOrigin;
uniform int shape;
uniform float cellSize;
uniform bool ground;
uniform float floorZ;
#ifdef PICK
ivec3 queryCell;
#endif

struct Hit {
  float t;
  vec3 n; // points against the incoming ray, even when leaving a medium
  int id; // material on the far side of this interface, 0 is air, -1 is ground
};

${isosurface}

vec3 invRay(vec3 d) {
  return mix(vec3(-1), vec3(1), greaterThanEqual(d, vec3(0))) / max(abs(d), vec3(1.e-9));
}

vec3 normalAxis(vec3 times, vec3 d) {
  vec3 axis = times.x <= min(times.y, times.z) ? vec3(1,0,0) :
              times.y <= times.z ? vec3(0,1,0) : vec3(0,0,1);
  return -axis * sign(d);
}

ivec3 atlasCoord(int at) {
  return ivec3(at&255,(at>>8)&255,at>>16);
}

ivec3 brickCoord(int page, ivec3 cell) {
  int at = ((page-1)<<9) + (cell.x&7) + ((cell.y&7)<<3) + ((cell.z&7)<<6);
  return atlasCoord(at);
}

// The optional first level occupies the beginning of the address texture.
// A negative result means the entire 64³ region can be skipped.
int pageAt(ivec3 block) {
  if (regionGrid.x==0.) return int(texelFetch(occupied,block,0).r);
  ivec3 region = block >> 3;
  int slot = region.x+int(regionGrid.x)*(region.y+int(regionGrid.y)*region.z);
  int leaf = int(texelFetch(occupied,atlasCoord(slot),0).r);
  if (leaf==0) return -1;
  return int(texelFetch(occupied,brickCoord(leaf,block),0).r);
}

int voxelAt(ivec3 p) {
  if (any(lessThan(p,ivec3(0))) || any(greaterThanEqual(p,ivec3(gridSize)))) return 0;
  if (paged) {
    int page = pageAt(p>>3);
    if (page <= 0) return 0;
    p = brickCoord(page,p);
  }
  return int(texelFetch(voxels,p,0).r);
}

// The stud and the body meet on one coplanar cap. A stacked brick has a
// nearly full-height body instead, leaving only a small seam to its neighbour.
bool brick(vec3 o, vec3 d, vec3 inv, int id, int medium, bool covered, inout Hit hit) {
  float r=.5*cellSize, top=covered ? r*.98 : r*.58;
  vec3 a=(vec3(-r*.98,-r*.98,-r)-o)*inv, b=(vec3(r*.98,r*.98,top)-o)*inv;
  vec3 low=min(a,b), high=max(a,b);
  float lo=max(low.x,max(low.y,low.z)), hi=min(high.x,min(high.y,high.z));
  bool inside=medium==id;
  float t=inside ? hi : lo;
  if (hi>lo && t>=-.00001 && t<hit.t) {
    hit=Hit(max(0.,t),normalAxis(inside ? high : -low,d),inside ? 0 : id);
  }
  bool found = hit.id!=0 || (inside && length(hit.n)>.01);
  if (covered) return found;
  float k=max(1.e-12,dot(d.xy,d.xy)), m=dot(d.xy,o.xy), radius=r*.59;
  float disc=m*m-k*(dot(o.xy,o.xy)-radius*radius);
  if (disc<0.) return found;
  vec2 z=(vec2(top,r)-o.z)*inv.z;
  float lower=max((-m-sqrt(disc))/k,min(z.x,z.y));
  float upper=min((-m+sqrt(disc))/k,max(z.x,z.y));
  if (upper<=lower) return found;
  t=inside ? upper : lower;
  if (t<-.00001 || (!inside && t>=hit.t)) return found;
  // Ignore the shared cap when a transmitted ray crosses both parts.
  if (inside && found && (abs(lo-upper)<.0001 || abs(hi-lower)<.0001) && hi>upper) return true;
  vec3 p=o+t*d;
  vec3 n=abs(p.z-r)<.0001 ? vec3(0,0,1) :
         abs(p.z-top)<.0001 ? vec3(0,0,-1) : vec3(normalize(p.xy),0.);
  hit=Hit(max(0.,t),inside ? -n : n,inside ? 0 : id);
  return true;
}

// Intersect the primitive inside a candidate voxel. Full cubes use the DDA
// entry boundary directly, with no quadratic or second slab test.
bool primitive(vec3 o, vec3 d, vec3 inv, int id, int medium, inout Hit hit) {
  float r = cellSize * 0.5;
  float lo, hi;
  vec3 n;
  bool inside = medium == id;
  if (shape == 0) {
    vec3 a = (-r - o) * inv;
    vec3 b = ( r - o) * inv;
    vec3 lower = min(a,b), upper = max(a,b);
    lo = max(lower.x,max(lower.y,lower.z));
    hi = min(upper.x,min(upper.y,upper.z));
    n = normalAxis(inside ? upper : -lower,d);
  } else {
    vec3 mask = vec3(1,1,shape == 1 ? 1 : 0);
    float a = max(1.e-12, dot(d*mask,d));
    float b = dot(o*mask,d);
    float c = dot(o*mask,o) - r*r;
    float delta = b*b - a*c;
    if (delta < 0.) return false;
    float root = sqrt(delta);
    lo = (-b - root) / a;
    hi = (-b + root) / a;
    if (shape == 2) {
      vec2 z = (vec2(-r,r) - o.z) * inv.z;
      lo = max(lo,min(z.x,z.y));
      hi = min(hi,max(z.x,z.y));
    }
    vec3 p = o + d * (inside ? hi : lo);
    n = (shape == 2 && abs(p.z) > r - 0.0001)
        ? vec3(0,0,sign(p.z)) : normalize(p * mask);
    if (inside) n = -n;
  }
  float t = inside ? hi : lo;
  if (hi <= lo || t < -.00001 || t >= hit.t) return false;
  hit = Hit(max(0.,t),n,inside ? 0 : id);
  return true;
}

Hit gridMarch(vec3 o, vec3 d, int medium, Hit hit) {
#ifdef MC
  o += .5;
#endif

  ivec3 size = ivec3(gridSize);
  vec3 inv = invRay(d);
  vec3 t0 = -o * inv, t1 = (vec3(size)-o) * inv;
  vec3 lower = min(t0,t1), upper = max(t0,t1);
  float t = max(0.,max(lower.x,max(lower.y,lower.z)));
  float leave = min(upper.x,min(upper.y,upper.z));
  if (t >= min(hit.t,leave)) return hit;
  vec3 n = normalAxis(-lower,d);
  vec3 positive = step(vec3(0),d);
  ivec3 dir = ivec3(positive) * 2 - 1;
  vec3 delta = abs(inv);
  ivec3 cell = clamp(ivec3(floor(o + d * (t + EPS*0.25))),ivec3(0),size-1);
  vec3 next = (vec3(cell) + positive - o) * inv;
  ivec3 lastBlock = ivec3(-1);
  int page = 0;
  bool full = shape == 0 && cellSize == 1.;
  // A monotone ray crosses at most nx+ny+nz grid planes.
  // sparseGrid checks the upper bound before upload. Allow the same
  // three extra iterations for boundary roundoff as on a dense grid.
  int steps = min(size.x + size.y + size.z + 1,${maxRaySteps + 3});
  for (int i=0; i<steps; ++i) {
#ifdef PICK
    queryCell=cell;
#endif
    ivec3 block = cell >> 3;
    if (any(notEqual(block,lastBlock))) {
      lastBlock = block;
      page = pageAt(block);
    }
    bool solid = page > 0;
    ivec3 coord = cell;
    if (solid && paged) coord = brickCoord(page,cell);
    int id = solid ? int(texelFetch(voxels,coord,0).r) : 0;
#ifdef MC
    if (id!=0) {
      int code = int(texelFetch(voxels,coord,0).g);
      Hit local = Hit(hit.t-t,vec3(0),0);
      if (isoHit(o+t*d-vec3(cell),d,id,code,medium,local))
        return Hit(t+local.t,local.n,local.id);
    }
#else
    if (full) {
      if (id != medium) return Hit(t,n,id);
    } else if (id != 0) {
      // Move the origin onto the cell to keep the quadratic well conditioned.
      Hit local = Hit(hit.t - t,vec3(0),0);
      vec3 p = o + t*d - vec3(cell) - 0.5;
      bool found;
      if (shape==3) found=brick(p,d,inv,id,medium,voxelAt(cell+ivec3(0,0,1))!=0,local);
      else found=primitive(p,d,inv,id,medium,local);
      if (found)
        return Hit(t+local.t,local.n,local.id);
    }
#endif
    int stride = page < 0 ? 64 : 8;
    if (!solid) {
      if (page < 0) block >>= 3;
      next = ((vec3(block) + positive) * float(stride) - o) * inv;
    }
    t = min(next.x,min(next.y,next.z));
    if (t >= hit.t) return hit;
    n = normalAxis(next,d);
    if (t >= leave) break;
    if (solid) {
      // Advance tied axes together. Corner contacts have zero path length.
      vec3 crossed = step(next,vec3(t));
      cell += ivec3(crossed)*dir;
      // Recompute from the integer plane on long rays. Repeated float
      // additions can drift across a face after thousands of crossings.
      if (regionGrid.x>0.) next = (vec3(cell) + positive - o) * inv;
      else next += crossed*delta;
    } else {
      cell = ivec3(floor(o + d * (t + EPS*0.25)));
      // Axis-aligned boundaries must advance even at grazing angles.
      ivec3 edge = block*stride + ivec3(positive)*(stride+1) - 1;
      cell = ivec3(mix(vec3(cell), vec3(edge), lessThanEqual(next,vec3(t))));
      next = (vec3(cell) + positive - o) * inv;
    }
    if (any(lessThan(cell,ivec3(0))) || any(greaterThanEqual(cell,size))) break;
  }
  if (medium != 0 && full && leave < hit.t) return Hit(leave,normalAxis(upper,d),0);
  return hit;
}

vec3 inGrid(vec3 p) { return (p-scaleOrigin)/voxelScale + scaleOrigin; }
vec3 inWorld(vec3 p) { return (p-scaleOrigin)*voxelScale + scaleOrigin; }
float faceArea(vec3 n) {
  return dot(abs(n),voxelScale.yzx*voxelScale.zxy);
}

Hit march(vec3 o, vec3 d, int medium, float limit) {
  Hit hit = Hit(limit, vec3(0), 0);
  if (ground && d.z < -1.e-7) {
    float t = (floorZ - o.z) / d.z;
    if (t > 0. && t < limit) hit = Hit(t,vec3(0,0,1),-1);
  }
  // Keep t in world units, including for Beer absorption and depth of field.
  hit=gridMarch(inGrid(o),d/voxelScale,medium,hit);
  if (hit.t<limit) hit.n=normalize(hit.n/voxelScale);
  return hit;
}
`;
