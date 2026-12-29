import { packSurface as denseSurface, vertices } from "../io/mesh-isosurface.ts";
import { gridExtent, sparseGrid, visitVolume, type RenderVolume } from "./atlas.ts";

export { isSurface } from "../io/mesh-isosurface.ts";

// Marching Cubes has a second channel for its corner mask, and one more
// sample along every axis. Build directly in atlas space to avoid a dense
// RG8 staging image or copies of the triangle table used by mesh export.
export function packSurface(volume: RenderVolume, sparse = false, max3D = 1024) {
  const edge = gridExtent(volume.size);
  if (!sparse && edge <= 256 && edge + 1 <= max3D) return denseSurface(volume);
  const { grid, offset, firstLeaf } = sparseGrid(volume, true, max3D);
  const { blocks, cells } = grid;
  function corner(x: number, y: number, z: number, index: number, bit: number) {
    const at = 2 * offset(x, y, z);
    cells[at] = index;
    cells[at + 1] |= bit;
  }
  visitVolume(volume, (x, y, z, index) => {
    corner(x + 1, y + 1, z + 1, index, 1);
    corner(x, y + 1, z + 1, index, 2);
    corner(x, y, z + 1, index, 4);
    corner(x + 1, y, z + 1, index, 8);
    corner(x + 1, y + 1, z, index, 16);
    corner(x, y + 1, z, index, 32);
    corner(x, y, z, index, 64);
    corner(x + 1, y, z, index, 128);
  });
  for (let key = firstLeaf; key < blocks.length; key++) {
    if (!blocks[key]) continue;
    let visible = false;
    const start = (blocks[key] - 1) * 1024;
    for (let at = start; at < start + 1024; at += 2) {
      if (cells[at + 1] === 255) cells[at] = 0;
      else if (cells[at]) visible = true;
    }
    if (!visible) blocks[key] = 0;
  }
  return {
    ...grid,
    marching: true,
    lights: vertices,
    lightCount: 0,
  };
}

export const isosurface = /* glsl */ `
#ifdef MC
// The smooth mode blends normals toward the gradient of the trilinearly
// interpolated field. Surface positions remain coincident across cells.
vec3 fieldNormal(int bits, vec3 p) {
  vec4 bottom = vec4(ivec4(bits) >> ivec4(0,1,3,2) & 1);
  vec4 top = vec4(ivec4(bits) >> ivec4(4,5,7,6) & 1);
  vec4 z = mix(bottom,top,p.z);
  vec4 dz = top-bottom;
  return vec3(mix(z.y-z.x,z.w-z.z,p.y),mix(z.z-z.x,z.w-z.y,p.x),
              mix(mix(dz.x,dz.y,p.x),mix(dz.z,dz.w,p.x),p.y));
}

bool isoHit(vec3 o, vec3 d, int id, int code, int medium, inout Hit hit) {
  bool found=false;
  for (int i=0; i<15; i+=3) {
    vec4 point = texelFetch(lights,ivec2(i,code),0);
    if (point.w<0.) break;
    vec3 a=point.xyz;
    vec3 u=texelFetch(lights,ivec2(i+1,code),0).xyz-a;
    vec3 v=texelFetch(lights,ivec2(i+2,code),0).xyz-a;
    vec3 h=cross(d,v);
    float det=dot(u,h);
    if (abs(det)<.000001) continue;
    float b=dot(o-a,h)/det;
    vec3 q=cross(o-a,u);
    float c=dot(d,q)/det;
    if (min(b,c)<-.00001 || b+c>1.00001) continue;
    float t=dot(v,q)/det;
    if (t<-.00001 || t>=hit.t) continue;
    vec3 n=normalize(cross(u,v));
    if (dot(n,d)>0.) n=-n;
    if (shape==5) {
      vec3 g=fieldNormal(code,clamp(o+t*d,0.,1.));
      if (dot(g,g)>.00001) {
        g=normalize(g);
        if (dot(n,g)<0.) g=-g;
        vec3 smoothN=normalize(mix(n,g,.88));
        if (dot(smoothN,d)<-.001) n=smoothN;
      }
    }
    hit=Hit(max(0.,t),n,medium==0?id:0);
    found=true;
  }
  return found;
}
#endif
`;
