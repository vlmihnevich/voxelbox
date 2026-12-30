function Qa(r,e){return r.channels===e.channels}var se=8,Je=class{autoUpdateOutputBuffer=!0;_label;_device;_outputBuffers={};_pipeline;_bindGroups=[];_needsUpdatePipeline=!0;_needsResizeBuffer=!0;_inputs=[];_outputs=[];_uniforms=[];_uniformBuffers={};_width=10;_height=10;_execWidth;_execHeight;_csCode="";_csMain;_csDefine;_groupOffsets={inputs:0,uniforms:1,outputs:2};constructor(e,t,i){this._label=e,this._device=t,this._csMain=i.csMain,this._csDefine=i.csDefine,this._inputs=i.inputs,this._outputs=i.outputs,this._uniforms=i.uniforms,this.autoUpdateOutputBuffer=i.autoUpdateOutputBuffer??!0,i.uniforms.forEach(o=>{this._uniformBuffers[o.label]=t.createBuffer({label:this._label,size:o.data.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this._device.queue.writeBuffer(this._uniformBuffers[o.label],0,o.data)})}setCSCode({csDefine:e,csMain:t}){this._csDefine=e,this._csMain=t,this._needsUpdatePipeline=!0}setSize(e,t){e=Math.ceil(e),t=Math.ceil(t);let i=e!==this._width||t!==this._height;this._width=e,this._height=t,i&&(this._needsResizeBuffer=!0,this._needsUpdatePipeline=!0)}setExecuteSize(e,t){e=Math.ceil(e),t=Math.ceil(t),this._execWidth=e,this._execHeight=t}setOutputParams(e){this.autoUpdateOutputBuffer&&this._updateOutputBuffers(e),this._needsUpdatePipeline=!0}setOutputBuffers(e){this._outputBuffers=Object.keys(e).reduce((t,i)=>(t[i]={buffer:e[i],params:{channels:4}},t),{})}setUniform(e,t){let i=this._uniformBuffers[e];this._device.queue.writeBuffer(i,0,t)}getOutput(e){return this._needsResizeBuffer&&this.autoUpdateOutputBuffer&&(this._resizeOutputBuffers(),this._needsResizeBuffer=!1),this._outputBuffers[e].buffer}bufferBytes(e=!0){let t=0;for(let i of Object.values(this._uniformBuffers))t+=i.size;if(e)for(let i of Object.values(this._outputBuffers))t+=i.buffer.size;return t}dispose(e=!0){Object.keys(this._uniformBuffers).forEach(t=>{this._uniformBuffers[t].destroy()}),e&&Object.keys(this._outputBuffers).forEach(t=>{this._outputBuffers[t].buffer.destroy()})}_createBuffer(e){let t=this._width*this._height*4*4;return this._device.createBuffer({label:this._label,size:Math.max(t,80),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})}_resizeOutputBuffers(){let e=this._outputBuffers;for(let t in e){let{buffer:i,params:o}=e[t];i.destroy(),e[t].buffer=this._createBuffer(o)}}_updateOutputBuffers(e){let t=this._outputBuffers;for(let i in e){let o=e[i];if(!Qa(o,t[i]?.params||{})){t[i]?.buffer.destroy();let n=this._createBuffer(o);t[i]={buffer:n,params:o}}}}_updatePipeline(e,t){if(!this._needsUpdatePipeline)return;this._needsUpdatePipeline=!1;let i=this._device,o=this._getFullCs(e,t);o!==this._csCode&&(this._csCode=o,this._pipeline=i.createComputePipeline({label:this._label,layout:"auto",compute:{module:i.createShaderModule({label:this._label,code:o}),entryPoint:"main"}}),this._updateBindGroups())}_getFullCs(e,t){let i=this._inputs,o=this._uniforms,n=0,a=this._groupOffsets={inputs:0,uniforms:0,outputs:0};return i.length>0&&n++,o.length>0&&(a.uniforms=n,n++),a.outputs=n,`
${i.sort().map((u,l)=>{let c=`@group(${a.inputs}) @binding(${l}) `,p=`in_${u}`;return t[u]==="texture"?`${c} var ${p}: texture_2d<f32>;`:`${c} var<storage, read> ${p}: array<vec${e[u].channels}f>;`}).join(`
`)}
${this._uniforms.map((u,l)=>`@group(${a.uniforms}) @binding(${l}) var<uniform> ${u.label}: ${u.type};`).join(`
`)}

${this._outputs.map((u,l)=>`@group(${a.outputs}) @binding(${l}) var<storage, read_write> out_${u}: array<vec${this._outputBuffers[u].params.channels}f>;`).join(`
`)}
${this._csDefine??""}
@compute @workgroup_size(${se}, ${se}, 1)
fn main(@builtin(global_invocation_id) globalId: vec3u) {
${this._csMain}
}
`}_updateBindGroups(){let e=[],t=this._device,i=this._groupOffsets;this._uniforms.length>0&&(e[i.uniforms]=t.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(i.uniforms),entries:this._uniforms.map((o,n)=>({binding:n,resource:{buffer:this._uniformBuffers[o.label]}}))})),this._bindGroups=e}createPass(e,t){this._needsResizeBuffer&&this.autoUpdateOutputBuffer&&(this._resizeOutputBuffers(),this._needsResizeBuffer=!1);let i=this._inputs.reduce((a,s)=>(a[s]=t[s].buffer?"buffer":"texture",a),{});this._updatePipeline(t,i);let o=this._groupOffsets;this._inputs.length>0&&(this._bindGroups[o.inputs]=this._device.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(o.inputs),entries:this._inputs.map((a,s)=>({binding:s,resource:t[a].buffer?{buffer:t[a].buffer}:t[a].texture.createView()}))})),this._bindGroups[o.outputs]=this._device.createBindGroup({label:this._label,layout:this._pipeline.getBindGroupLayout(o.outputs),entries:this._outputs.map((a,s)=>({binding:s,resource:{buffer:this._outputBuffers[a].buffer}}))});let n=e.beginComputePass();n.setPipeline(this._pipeline),this._bindGroups.forEach((a,s)=>{n.setBindGroup(s,a)}),n.dispatchWorkgroups(Math.ceil((this._execWidth??this._width)/se),Math.ceil((this._execHeight??this._height)/se),1),n.end()}};var ht=34028234663852886e22;function mt(r,e,t){return Number.isNaN(r)?0:Math.min(Math.max(r,e),t)}var Lt=`
const FLT_MAX = 3.4028234663852886e38;
fn sanitize(v: vec3f, lo: f32, hi: f32) -> vec3f {
  let bits = bitcast<vec3u>(v);
  let magnitude = bits & vec3u(0x7fffffffu);
  let negative = (bits & vec3u(0x80000000u)) != vec3u(0u);
  let infinite = select(vec3f(hi), vec3f(lo), negative);
  let clamped = select(clamp(v, vec3f(lo), vec3f(hi)), infinite, magnitude == vec3u(0x7f800000u));
  return select(clamped, vec3f(0.0), magnitude > vec3u(0x7f800000u));
}
`;var Qi=1412.83765,Zi=1.64593172,Ji=.431384981,er=-.00294139609,tr=.192653254,ir=.00626026094,rr=.998620152,po=15794576e-13,fo=.0322087631,ho=.00223151711,mo=.370974749,go=65504,xo=bo(go),_o=1/xo,vo=xo,si=Math.log(go+1),yo=1/si;function bo(r){return r<=po?Qi*r:r<=fo?Zi*Math.pow(r,Ji)+er:tr*Math.log(r+ir)+rr}function Za(r){return r<=ho?r/Qi:r<=mo?Math.pow((r-er)/Zi,1/Ji):Math.exp((r-rr)/tr)-ir}function Ja(r,e){return e==="log"?Math.log(r+1)*yo:bo(r)*_o}function es(r,e){return e==="log"?Math.exp(r*si)-1:Za(r*vo)}function or({data:r,channels:e,inputScale:t,transfer:i="pu"}){let o=new Float32Array(r);for(let n=0;n<o.length;n+=e)for(let a=0;a<3;a++)o[n+a]=Ja(mt(o[n+a]*t,0,ht),i);return o}function nr({data:r,channels:e,inputScale:t,transfer:i="pu"}){let o=new Float32Array(r),n=1/t;for(let a=0;a<o.length;a+=e)for(let s=0;s<3;s++)o[a+s]=es(mt(o[a+s],0,ht),i)*n;return o}function ar({data:r,channels:e}){let t=0;for(let a=0;a<r.length;a+=e){let s=mt(r[a],0,ht),u=mt(r[a+1],0,ht),l=mt(r[a+2],0,ht),c=.212671*s+.71516*u+.072169*l;t+=Math.log2(c+1e-4)}let i=r.length/e,o=t/i;return .18/Math.pow(2,o)}var wo=`
const a = ${Qi};
const b = ${Zi};
const c = ${Ji};
const d = ${er};
const e = ${tr};
const f = ${ir};
const g = ${rr};
const y0 =${po};
const y1 =${fo};
const x0 =${ho};
const x1 =${mo};

const normScale = ${_o};
const rcpNormScale = ${vo};
`;function sr(r){return`
${wo}
const logXMax = ${si};
const logNormScale = ${yo};
${r==="log"?"fn HDRForward(y: f32) -> f32 { return log(y + 1.0) * logNormScale; }":`fn HDRForward(y: f32) -> f32 {
  if (y <= y0) { return a * y * normScale; }
  else if (y <= y1) { return (b * pow(y, c) + d) * normScale; }
  else { return (e * log(y + f) + g) * normScale; }
}`}`}function ur(r){return`
${wo}
const logXMax = ${si};
${r==="log"?"fn HDRInverse(x: f32) -> f32 { return exp(x * logXMax) - 1.0; }":`fn HDRInverse(x: f32) -> f32 {
  let y = x * rcpNormScale;
  if (y <= x0) { return y / a; }
  else if (y <= x1) { return pow((y - d) / b, 1 / c); }
  else { return exp((y - g) / e) - f; }
}`}
`}var et=class{x;y;width;height;constructor(e,t,i,o){this.x=e,this.y=t,this.width=i,this.height=o}};function ko(r,e,t){return e?"let color = sanitize(vec3f(1.0 - col.a), 0.0, 1.0);":r?`let scaled = sanitize(col.rgb * ${t}, 0.0, FLT_MAX);
let color = vec3f(HDRForward(scaled.r), HDRForward(scaled.g), HDRForward(scaled.b));`:"let color = sanitize(col.rgb, 0.0, 1.0);"}function To(r,e){return`
// The network output may contain negative values or NaNs.
let denoised = sanitize(col.rgb, 0.0, ${r&&!e?"FLT_MAX":"1.0"});
if (${e}) {
  out_color[outIdx] = vec4f(raw.rgb, 1.0 - denoised.r);
}
else if (${r}) {
  out_color[outIdx] = vec4f(
    vec3f(HDRInverse(denoised.r), HDRInverse(denoised.g), HDRInverse(denoised.b)) / inputScale,
    // Pick the alpha
    raw.a
  );
}
else {
  out_color[outIdx] = vec4f(denoised, raw.a);
}
`}function cr(r,e,t=!1){return`
${ur(e)}
${Lt}
struct Params {
  width: u32, networkWidth: u32, firstRow: u32, rows: u32, sourceRow: u32, inputScale: f32,
  outputX: u32, sourceX: u32, outputWidth: u32,
}
@group(0) @binding(0) var<storage, read> in_color: array<vec4f>;
@group(0) @binding(1) var<storage, read> in_raw: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> out_color: array<vec4f>;
@group(0) @binding(3) var<uniform> params: Params;

@compute @workgroup_size(${se}, ${se})
fn main(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= params.outputWidth || gid.y >= params.rows) { return; }
  let row = gid.y + params.firstRow;
  let x = gid.x + params.outputX;
  let inIdx = (row - params.sourceRow) * params.networkWidth + x - params.sourceX;
  let outIdx = row * params.width + x;
  let col = in_color[inIdx];
  let raw = in_raw[outIdx];
  let inputScale = params.inputScale;
  ${To(r,t)}
}
`}function ci(r,e,t,i,o=!1){let n=["color","albedo","normal"].slice(0,e),a=n.flatMap(l=>["r","g","b"].map(c=>`${l}.${c}`)),s=Math.ceil(a.length/4),u=r==="fp16"?"vec4<f16>":"vec4f";return`
${r==="fp16"?"enable f16;":""}
${sr(i)}
${Lt}
struct Params {
  imageSize: vec2i,
  tileSize: vec2i,
  tileOffset: vec2i,
  inputScale: f32,
}
${n.map((l,c)=>`@group(0) @binding(${c}) var<storage, read> in_${l}: array<vec4f>;`).join(`
`)}
@group(0) @binding(${n.length}) var<storage, read_write> outData: array<${u}>;
@group(0) @binding(${n.length+1}) var<uniform> params: Params;

@compute @workgroup_size(${se}, ${se})
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let xy = vec2i(gid.xy);
  if (any(xy >= params.tileSize)) { return; }
  let outIdx = (xy.y * params.tileSize.x + xy.x) * ${s};
  let position = xy + params.tileOffset;
  if (any(position < vec2i(0)) || any(position >= params.imageSize)) {
${Array.from({length:s},(l,c)=>`outData[outIdx + ${c}] = ${u}(0.0);`).join(`
    `)}
return;
  }
  let inIdx = position.y * params.imageSize.x + position.x;
  let col = in_color[inIdx];
  ${ko(t,o,"params.inputScale")}
  ${n.slice(1).map(l=>`let ${l} = sanitize(in_${l}[inIdx].rgb, 0.0, 1.0);`).join(`
  `)}
  ${Array.from({length:s},(l,c)=>{let p=[0,1,2,3].map(f=>a[c*4+f]??"0.0");return`outData[outIdx + ${c}] = ${u}(vec4f(${p.join(", ")}));`}).join(`
  `)}
}`}var $o=32,ui=class{_device;_isHDR;_hdrTransfer;_inputPassAux;_inputPassColor;_outputPass;_copyPass;_packedInputPipelines=new Map;_packedInputUniform;_inputScale=1;_isInputTexture;_denoiseAlpha;constructor(e,t,i="pu"){this._device=e,this._isHDR=t,this._hdrTransfer=i;let o=[{label:"inputScale",type:"f32",data:new Float32Array([1])},{label:"inputSize",type:"vec2i",data:new Int32Array(2)},{label:"outputSize",type:"vec2i",data:new Int32Array(2)},{label:"inputOffset",type:"vec2i",data:new Int32Array(2)}];this._inputPassAux=new Je("inputPassAux",this._device,{inputs:["color","albedo","normal"],outputs:["color","albedo","normal"],uniforms:o,csDefine:"",csMain:""}),this._inputPassColor=new Je("inputPassColor",this._device,{inputs:["color"],outputs:["color"],uniforms:o,csDefine:"",csMain:""}),this._outputPass=new Je("outputPass",this._device,{inputs:["color","raw"],outputs:["color"],uniforms:[{label:"inputScale",type:"f32",data:new Float32Array([1])},{label:"inputSize",type:"vec2i",data:new Int32Array(2)},{label:"outputSize",type:"vec2i",data:new Int32Array(2)},{label:"imageSize",type:"vec2i",data:new Int32Array(2)},{label:"inputOffset",type:"vec2i",data:new Int32Array(2)},{label:"outputOffset",type:"vec2i",data:new Int32Array(2)}],csDefine:"",csMain:""}),this._copyPass=new Je("copyPass",this._device,{inputs:["color"],outputs:["color"],autoUpdateOutputBuffer:!1,uniforms:[{label:"size",type:"vec2i",data:new Int32Array(2)}],csMain:`
if (any(globalId.xy >= vec2u(size))) {
  return;
}
let outIdx = i32(globalId.x + globalId.y * u32(size.x));
out_color[outIdx] = textureLoad(in_color, globalId.xy, 0);
`}),this._inputPassAux.setOutputParams({color:{channels:3},albedo:{channels:3},normal:{channels:3}}),this._inputPassColor.setOutputParams({color:{channels:3}}),this._outputPass.setOutputParams({color:{channels:4}})}_updatePasses(e,t=!1){if(this._isInputTexture===e&&this._denoiseAlpha===t)return;this._isInputTexture=e,this._denoiseAlpha=t;let i=this._isHDR,o=sr(this._hdrTransfer)+Lt;function n(u){return e?`textureLoad(in_${u}, vec2u(inputPosition), 0)`:`in_${u}[inIdx]`}function a(u){return`
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let outIdx = y * outputSize.x + x;
let inputPosition = vec2i(x, y) + inputOffset;
// Padding is zero in network space, including when denoising inverted alpha.
if (any(inputPosition < vec2i(0)) || any(inputPosition >= inputSize)) {
  ${u.map(c=>`out_${c}[outIdx] = vec3f(0.0);`).join(`
  `)}
  return;
}
`}let s=`
let inIdx = inputPosition.y * inputSize.x + inputPosition.x;
let col = ${n("color")};

${ko(i,t,"inputScale")}
out_color[outIdx] = color;
`;this._inputPassAux.setCSCode({csDefine:o,csMain:`
${a(["color","albedo","normal"])}
${s}
let alb = ${n("albedo")};
let nor = ${n("normal")};
// Normals arrive [0, 1]-encoded, so OIDN's [-1, 1] clamp becomes [0, 1].
out_normal[outIdx] = sanitize(nor.rgb, 0.0, 1.0);
out_albedo[outIdx] = sanitize(alb.rgb, 0.0, 1.0);
  `}),this._inputPassColor.setCSCode({csDefine:o,csMain:`
${a(["color"])}
${s}
`}),this._outputPass.setCSCode({csDefine:ur(this._hdrTransfer)+Lt,csMain:`
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let inIdx = (y + inputOffset.y) * inputSize.x + x + inputOffset.x;
let outIdx = (y + outputOffset.y) * imageSize.x + x + outputOffset.x;
let col = in_color[inIdx];
let raw = ${e?"textureLoad(in_raw, globalId.xy + vec2u(outputOffset), 0)":"in_raw[outIdx]"};

${To(i,t)}
`})}setInputScale(e){if(e===this._inputScale)return;this._inputScale=e;let t=new Float32Array([e]);this._inputPassAux.setUniform("inputScale",t),this._inputPassColor.setUniform("inputScale",t),this._outputPass.setUniform("inputScale",t)}setImageSize(e,t){this._outputPass.setUniform("imageSize",new Int32Array([e,t])),this._outputPass.setSize(e,t),this._copyPass.setSize(e,t),this._copyPass.setUniform("size",new Int32Array([e,t]))}setInputTile(e){let t=new Int32Array([e.width,e.height]);this._outputPass.setUniform("inputSize",t)}setOutputTile(e,t){let i=this._outputPass,o=new Int32Array([e.width,e.height]),n=e.x-t.x,a=e.y-t.y;i.setUniform("outputSize",o),i.setUniform("inputOffset",new Int32Array([n,a])),i.setUniform("outputOffset",new Int32Array([e.x,e.y])),i.setExecuteSize(o[0],o[1])}forward(e,t,i,o,n,a,s,u){let l=o instanceof GPUTexture;this._updatePasses(l,s);let c=n&&a?this._inputPassAux:this._inputPassColor;c.setUniform("inputSize",new Int32Array([e,t])),c.setUniform("inputOffset",new Int32Array([i.x,i.y])),c.setUniform("outputSize",new Int32Array([i.width,i.height])),c.setSize(i.width,i.height);let p=u??this._device.createCommandEncoder();function f(d){return d instanceof GPUTexture?{texture:d,channels:4}:{buffer:d,channels:4}}return n&&a?this._inputPassAux.createPass(p,{color:f(o),albedo:f(n),normal:f(a)}):this._inputPassColor.createPass(p,{color:f(o)}),u||this._device.queue.submit([p.finish()]),n&&a?{color:this._inputPassAux.getOutput("color"),albedo:this._inputPassAux.getOutput("albedo"),normal:this._inputPassAux.getOutput("normal")}:{color:this._inputPassColor.getOutput("color")}}forwardPacked(e,t,i,o,n,a,s,u=!1){let l=this._device;this._updatePasses(!1,u);let c=`${o}/${t.length}/${u}`,p=this._packedInputPipelines.get(c);if(!p){let g=ci(o,t.length,this._isHDR,this._hdrTransfer,u);p=l.createComputePipeline({label:"oidn/forward-packed",layout:"auto",compute:{module:l.createShaderModule({code:g}),entryPoint:"main"}}),this._packedInputPipelines.set(c,p)}let f=this._packedInputUniform??=l.createBuffer({label:"oidn/forward-packed/params",size:$o,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),d=new ArrayBuffer($o);new Int32Array(d,0,6).set([n,a,s.width,s.height,s.x,s.y]),new Float32Array(d,24,1)[0]=this._inputScale,l.queue.writeBuffer(f,0,d);let h=l.createBindGroup({layout:p.getBindGroupLayout(0),entries:[...t,i,f].map((g,y)=>({binding:y,resource:{buffer:g}}))}),m=e.beginComputePass({label:"oidn/forward-packed"});m.setPipeline(p),m.setBindGroup(0,h),m.dispatchWorkgroups(Math.ceil(s.width/se),Math.ceil(s.height/se)),m.end()}inverse(e,t,i){let o=this._device,n=i??o.createCommandEncoder(),a=this._outputPass;return a.createPass(n,{color:{buffer:e,channels:4},raw:t instanceof GPUBuffer?{buffer:t,channels:4}:{texture:t,channels:4}}),i||this._device.queue.submit([n.finish()]),a.getOutput("color")}copyInputDataToOutput(e,t){let i=t??this._device.createCommandEncoder(),n=this._outputPass.getOutput("color"),a=this._copyPass;e instanceof GPUTexture?(a.setOutputBuffers({color:n}),a.createPass(i,{color:{texture:e,channels:4}})):i.copyBufferToBuffer(e,0,n,0,n.size),t||this._device.queue.submit([i.finish()])}bufferBytes(){return this._inputPassAux.bufferBytes()+this._inputPassColor.bufferBytes()+this._outputPass.bufferBytes()+this._copyPass.bufferBytes(!1)+(this._packedInputUniform?.size??0)}dispose(){this._packedInputUniform?.destroy(),this._packedInputPipelines.clear(),this._outputPass.dispose(),this._inputPassAux.dispose(),this._inputPassColor.dispose(),this._copyPass.dispose(!1)}};function ze(r,e){return Math.ceil(r/e)*e}function dr(r,e){return Math.floor(r/e)*e}function pr(r,e,t){let i=Math.round(t*r/e),o=Math.round((t+1)*r/e);return{start:i,end:o}}function gt(r,e,t,i=0){let o=dr(r,16),n=ze(e,16),a=ze(t,16),s=Math.max(i,n-o),u=Math.min(o,a-s);return{start:u,end:u+s}}function So(r){r.sort((o,n)=>o-n);let e=r[r.length-1],t=e,i=e*r.length;for(let o=1;o<r.length;o++){let n=r[o-1],a=n*o+e*(r.length-o);a<i&&(t=n,i=a)}return{smaller:t,largest:e,total:i}}function Fe(r,e,t,i){if(!Number.isInteger(r)||r<=0||!Number.isInteger(e)||e<=0)throw new Error("Tile grid dimensions must be positive integers");if(!Number.isFinite(t)||t<=0)throw new Error("Maximum tile size must be positive");if(!Number.isFinite(i)||i<0)throw new Error("Tile overlap must be non-negative");let o=Math.max(16,dr(t,16)),n=ze(i,16),a=Math.max(1,Math.ceil(r/o)),s=Math.max(1,Math.ceil(e/o)),u=[],l=0,c=0;for(let h=0;h<s;h++){let m=pr(e,s,h);for(let g=0;g<a;g++){let y=pr(r,a,g),v={start:g===0?y.start:Math.max(0,y.start-n),end:g===a-1?y.end:Math.min(r,y.end+n)},w={start:h===0?m.start:Math.max(0,m.start-n),end:h===s-1?m.end:Math.min(e,m.end+n)},x=gt(v.start,v.end,r),b=gt(w.start,w.end,e),_={x:y.start,y:m.start,width:y.end-y.start,height:m.end-m.start},$={x:x.start,y:b.start,width:x.end-x.start,height:b.end-b.start};l=Math.max(l,_.width),c=Math.max(c,_.height),u.push({column:g,row:h,input:$,output:_})}}let p=()=>new Set(u.map(({input:h})=>`${h.width}x${h.height}`));if(p().size>2){let h=So(u.slice(0,a).map(({input:w})=>w.width)),m=So(u.filter(({column:w})=>w===0).map(({input:w})=>w.height)),g=h.largest*a*m.total,y=m.largest*s*h.total,v=g<=y;for(let{input:w}of u){let x=v||w.width>h.smaller?h.largest:h.smaller,b=!v||w.height>m.smaller?m.largest:m.smaller,_=gt(w.x,w.x+w.width,r,x),$=gt(w.y,w.y+w.height,e,b);w.x=_.start,w.width=_.end-_.start,w.y=$.start,w.height=$.end-$.start}}let f=p(),d=u.reduce((h,{input:m})=>h+m.width*m.height,0);return{columns:a,rows:s,overlap:n,maxOutputWidth:l,maxOutputHeight:c,inputPixelCount:d,inputShapeCount:f.size,tiles:u}}function li(r){return ze(r/2,16)}function Eo(r,e,t){let i=ze(t,16),o=Array.from({length:e},(s,u)=>{let l=pr(r,e,u),c=u===0?l.start:Math.max(0,l.start-i),p=u===e-1?l.end:Math.min(r,l.end+i);return{output:l,input:gt(c,p,r)}}),n=Math.max(...o.map(({input:s})=>s.end-s.start)),a=o.map(({output:s,input:u})=>({inputX:gt(u.start,u.end,r,n).start,outputX:s.start,outputWidth:s.end-s.start}));return{inputWidth:n,overlap:e>1?i:0,windows:a}}function lr(r,e,t){return Math.min(Math.max(r,e),t)}function ts(r,e){let t=[...r].sort((i,o)=>i-o);return t[Math.ceil(t.length*e)-1]}var Ft=class{enabled;maxTileSize;minTileSize;targetTileTimeMs;_tileSize;_adjustmentStep;_smoothedTileTimeMs;_completeExecutionsSinceChange=0;constructor(e,t=!0){let i=typeof t=="object"?t:{};this.enabled=t!==!1,this.maxTileSize=Math.max(16,dr(e,16)),this.minTileSize=lr(ze(i.minTileSize??256,16),16,this.maxTileSize),this.targetTileTimeMs=Math.max(1,i.targetTileTimeMs??16),this._adjustmentStep=Math.max(16,ze(i.adjustmentStep??16,16)),this._tileSize=this.enabled?lr(ze(i.initialTileSize??432,16),this.minTileSize,this.maxTileSize):this.maxTileSize}get tileSize(){return this._tileSize}observe(e){if(!this.enabled||e.length===0)return!1;let t=e.filter(a=>Number.isFinite(a)&&a>=0);if(t.length===0)return!1;let i=t.length>=3?t.slice(1):t,o=ts(i,.75);if(this._smoothedTileTimeMs=this._smoothedTileTimeMs===void 0?o:this._smoothedTileTimeMs*.65+o*.35,this._completeExecutionsSinceChange++,this._completeExecutionsSinceChange<2)return!1;let n=this._tileSize;return this._smoothedTileTimeMs>this.targetTileTimeMs*1.25?n-=this._adjustmentStep:this._smoothedTileTimeMs<this.targetTileTimeMs*.65&&(n+=this._adjustmentStep),n=lr(ze(n,16),this.minTileSize,this.maxTileSize),n===this._tileSize?!1:(this._tileSize=n,this._smoothedTileTimeMs=void 0,this._completeExecutionsSinceChange=0,!0)}};var Po=256*1024*1024,is=16*1024,rs=1.2;function xt(r){return[...new Map(r.tiles.map(({input:e})=>[`${e.width}x${e.height}`,{width:e.width,height:e.height}])).values()]}function Ao(r){return Math.max(...xt(r).map(({width:e,height:t})=>e*t))}var pi=class{width;height;_tileTimePerPixel;_recentRates=[];_active;_candidates;_allocationPixelLimit=1/0;_ranWholeTile=!1;constructor(e,t){this.width=e,this.height=t}get hasWarmTimings(){return this._recentRates.length>=2}observe(e,t,i=!1){e.tiles.length===1&&(this._ranWholeTile=!0);let o=this._candidates?.find(u=>u.plan===e);if((o!==this._active||i)&&(this._active=o,this._recentRates.length=0),i){this._tileTimePerPixel=void 0;return}let n=t.length>=3?1:0,a=t.slice(n).map((u,l)=>{let{input:c}=e.tiles[n+l];return u/(c.width*c.height)}).filter(u=>Number.isFinite(u)&&u>0).sort((u,l)=>u-l);if(!a.length)return;let s=a[Math.ceil(a.length*.75)-1];this._recentRates.push(s),this._recentRates.length>3&&this._recentRates.shift(),this._tileTimePerPixel=this._tileTimePerPixel===void 0?s:this._tileTimePerPixel*.65+s*.35}rejectAllocation(e){this._allocationPixelLimit=Math.min(this._allocationPixelLimit,Ao(e)-1)}select(e,t,i,o,n,a,s=!1){let u=this._tileTimePerPixel;if(e.tiles.length<=1)return;let{_recentRates:l,_active:c}=this,p=({plan:g,largestPixels:y})=>y<=this._allocationPixelLimit&&g.tiles.length<e.tiles.length&&g.inputPixelCount<e.inputPixelCount,f=c&&p(c);if(u===void 0||!this.hasWarmTimings)return f?c.plan:void 0;let d=this._candidates??=this._buildCandidates(e.overlap,t,o,n,a),h=Math.max(u,...l.slice(-2)),m=d.find(g=>{let y=s&&!this._ranWholeTile&&g.plan.tiles.length===1;return p(g)&&g.largestPixels*h*(y?1:rs)<=i});return f&&(l.length<3||u*c.largestPixels<=i||l.some(g=>g*c.largestPixels<=i))?m&&d.indexOf(m)<d.indexOf(c)?m.plan:c.plan:m?.plan}_buildCandidates(e,t,i,o,n){let{width:a,height:s}=this,u=Math.min(i.maxStorageBufferBindingSize,i.maxBufferSize),l=i.maxComputeWorkgroupsPerDimension,c=Math.max(80,a*s*16),p=c+o+is,f=[];if(c>u||p>=Po)return f;let d=g=>Math.ceil(g/16)*16,h=new Map,m=d(Math.max(a,s));for(;m>t;){let g=Fe(a,s,m,e);if(m=d(Math.max(a/g.columns,s/g.rows))-16,Math.ceil(Math.max(g.maxOutputWidth,g.maxOutputHeight)/se)>l)continue;let v=p,w=!0;for(let x of xt(g)){let b=`${x.width}x${x.height}`;h.has(b)||h.set(b,n(x.width,x.height));let _=h.get(b);if(!_||_.largestStorageBuffer>u||_.maxWorkgroups>l||Math.ceil(Math.max(x.width,x.height)/se)>l){w=!1;break}v+=_.bytes}w&&v<=Po&&f.push({plan:g,largestPixels:Ao(g),bytes:v})}return f.sort((g,y)=>g.plan.inputPixelCount-y.plan.inputPixelCount||g.plan.tiles.length-y.plan.tiles.length||g.bytes-y.bytes)}};function z(r,e){return{op:"conv2d",id:r,input:e,weight:`${r}.weight`,bias:`${r}.bias`,activation:"relu",padding:"same"}}function We(r,e){return{op:"maxPool2d",id:r,input:e,size:2,stride:2,padding:"same"}}function Ge(r,e){return{op:"upsample2d",id:r,input:e,scale:2,mode:"nearest"}}function Xe(r,e,t){return{op:"concat",id:r,inputs:[e,t],axis:"channels"}}var Wt={schemaVersion:1,id:"oidn-unet-small-v1",family:"oidn-unet-small",input:"input",output:"dec_conv0",receptiveField:174,nodes:[z("enc_conv0","input"),z("enc_conv1","enc_conv0"),We("pool1","enc_conv1"),z("enc_conv2","pool1"),We("pool2","enc_conv2"),z("enc_conv3","pool2"),We("pool3","enc_conv3"),z("enc_conv4","pool3"),We("pool4","enc_conv4"),z("enc_conv5a","pool4"),z("enc_conv5b","enc_conv5a"),Ge("up4","enc_conv5b"),Xe("concat4","up4","pool3"),z("dec_conv4a","concat4"),z("dec_conv4b","dec_conv4a"),Ge("up3","dec_conv4b"),Xe("concat3","up3","pool2"),z("dec_conv3a","concat3"),z("dec_conv3b","dec_conv3a"),Ge("up2","dec_conv3b"),Xe("concat2","up2","pool1"),z("dec_conv2a","concat2"),z("dec_conv2b","dec_conv2a"),Ge("up1","dec_conv2b"),Xe("concat1","up1","input"),z("dec_conv1a","concat1"),z("dec_conv1b","dec_conv1a"),z("dec_conv0","dec_conv1b")]},tt={schemaVersion:1,id:"oidn-unet-large-v1",family:"oidn-unet-large",input:"input",output:"dec_conv1c",receptiveField:202,nodes:[z("enc_conv1a","input"),z("enc_conv1b","enc_conv1a"),We("pool1","enc_conv1b"),z("enc_conv2a","pool1"),z("enc_conv2b","enc_conv2a"),We("pool2","enc_conv2b"),z("enc_conv3a","pool2"),z("enc_conv3b","enc_conv3a"),We("pool3","enc_conv3b"),z("enc_conv4a","pool3"),z("enc_conv4b","enc_conv4a"),We("pool4","enc_conv4b"),z("enc_conv5a","pool4"),z("enc_conv5b","enc_conv5a"),Ge("up4","enc_conv5b"),Xe("concat4","up4","pool3"),z("dec_conv4a","concat4"),z("dec_conv4b","dec_conv4a"),Ge("up3","dec_conv4b"),Xe("concat3","up3","pool2"),z("dec_conv3a","concat3"),z("dec_conv3b","dec_conv3a"),Ge("up2","dec_conv3b"),Xe("concat2","up2","pool1"),z("dec_conv2a","concat2"),z("dec_conv2b","dec_conv2a"),Ge("up1","dec_conv2b"),Xe("concat1","up1","input"),z("dec_conv1a","concat1"),z("dec_conv1b","dec_conv1a"),z("dec_conv1c","dec_conv1b")]},os=[Wt,tt];function Bo(r){let e=new Set;for(let t of r.nodes)t.op==="conv2d"&&(e.add(t.weight),e.add(t.bias));return e}function Io(r){return r.desc.getByteSize()}function Mo(r){return[...r].sort().join(", ")}function Gt(r,e=os){let t=e.filter(i=>{let o=Bo(i);return[...o].some(n=>!r.has(n))?!1:i.allowAdditionalTensors===!0||[...r.keys()].every(n=>o.has(n))});if(t.length===1)return t[0];throw t.length>1?new Error(`Ambiguous OIDN model topology: ${t.map(i=>i.id).join(", ")}`):new Error(`Unsupported OIDN model topology. TZA tensors: ${Mo([...r.keys()])}`)}function Co(r,e,t){let i=r.get(e);if(!i)throw new Error(`Model ${t} is missing tensor ${e}`);if(i.data.byteLength!==Io(i))throw new Error(`Tensor ${e} has ${i.data.byteLength} bytes, expected ${Io(i)}`);return i}function di(r,e=Gt(r)){if(e.schemaVersion!==1)throw new Error(`Unsupported model descriptor schema ${e.schemaVersion}`);let t=Bo(e);if(!e.allowAdditionalTensors){let p=[...r.keys()].filter(f=>!t.has(f));if(p.length>0)throw new Error(`Model ${e.id} has unexpected tensors: ${Mo(p)}`)}let i=new Map,o=new Map,n=new Map,a=new Set([e.input]),s,u,l=(p,f)=>{let d=i.get(p);if(d===void 0)throw new Error(`Model ${e.id} node ${f} reads unknown or forward value ${p}`);return d};for(let p of e.nodes){if(a.has(p.id))throw new Error(`Model ${e.id} produces duplicate value ${p.id}`);if(p.op==="conv2d"){let f=Co(r,p.weight,e.id),d=Co(r,p.bias,e.id),h=f.desc.dims;if(f.desc.layout!=="oihw"||h.length!==4)throw new Error(`Tensor ${p.weight} must use OIHW layout`);if(h[2]!==3||h[3]!==3)throw new Error(`Tensor ${p.weight} must use a 3x3 kernel`);if(d.desc.layout!=="x"||d.desc.dims.length!==1)throw new Error(`Tensor ${p.bias} must be a one-dimensional bias`);if(d.desc.dims[0]!==h[0])throw new Error(`Tensor ${p.bias} has ${d.desc.dims[0]} channels, expected ${h[0]}`);if(f.desc.dataType!==d.desc.dataType)throw new Error(`Weight and bias dtype differ for ${p.id}`);if(u&&u!==f.desc.dataType)throw new Error(`Mixed tensor dtypes are not supported by model ${e.id}`);u=f.desc.dataType,p.input===e.input&&s===void 0&&(s=h[1],i.set(e.input,s));let m=l(p.input,p.id);if(m!==h[1])throw new Error(`Tensor ${p.weight} expects ${h[1]} input channels, but ${p.input} provides ${m}`);i.set(p.id,h[0]),o.set(p.id,{weight:f,bias:d,inputChannels:h[1],outputChannels:h[0],kernelHeight:h[2],kernelWidth:h[3]}),n.set(p.id,{inputChannels:h[1],outputChannels:h[0]})}else if(p.op==="concat"){if(p.inputs.length<2)throw new Error(`Concat ${p.id} requires at least two inputs`);let f=p.inputs.reduce((d,h)=>d+l(h,p.id),0);i.set(p.id,f)}else i.set(p.id,l(p.input,p.id));a.add(p.id)}if(s===void 0||u===void 0)throw new Error(`Model ${e.id} has no convolution reading its input`);let c=i.get(e.output);if(c===void 0)throw new Error(`Model ${e.id} output ${e.output} is not produced`);if(c!==3)throw new Error(`Model ${e.id} must produce 3 channels, got ${c}`);return{spec:e,inputChannels:s,outputChannels:c,tensorDataType:u,channelsByValue:i,convChannels:n,convTensors:o}}function ns(r){return r.op==="concat"?r.inputs:[r.input]}function as(r){let e=new Map;for(let t of r.nodes)for(let i of ns(t)){let o=e.get(i)??[];o.push(t),e.set(i,o)}return e}function fr(r,e,t){let i=r.get(e);if(!(i===void 0||i.length!==1||i[0].op!==t))return i[0]}function He(r,e={}){let t=r.spec,i=as(t),o=new Map(t.nodes.map(c=>[c.id,c])),n=new Set,a=new Map,s=0,u=0;if(e.fuseConvPool!==!1)for(let c of t.nodes){if(c.op!=="conv2d"||c.activation!=="relu")continue;let p=fr(i,c.id,"maxPool2d");!p||p.op!=="maxPool2d"||p.size!==2||p.stride!==2||e.fuseConvPoolLayers&&!e.fuseConvPoolLayers.has(c.id)||(n.add(c.id),a.set(p.id,{op:"fusedConvReluMaxPool2d",id:p.id,input:c.input,conv:c,pool:p}),s++)}if(e.fuseUpsampleConcatConv!==!1)for(let c of t.nodes){if(c.op!=="conv2d")continue;let p=o.get(c.input);if(p?.op!=="concat"||p.inputs.length!==2||fr(i,p.id,"conv2d")?.id!==c.id)continue;let f=r.channelsByValue.get(p.inputs[0]);if(f===void 0||f%4!==0)continue;let d=p.inputs.map(m=>{let g=o.get(m);return g?.op==="upsample2d"&&g.scale===2&&g.mode==="nearest"&&fr(i,g.id,"concat")?.id===p.id?{value:g.input,upsample:g}:{value:m}});if(d.filter(m=>m.upsample).length===1){n.add(p.id);for(let m of p.inputs){let g=o.get(m);g?.op==="upsample2d"&&n.add(g.id)}a.set(c.id,{op:"fusedUpsampleConcatConv2d",id:c.id,inputs:d,conv:c}),u++}}let l=[];for(let c of t.nodes){let p=a.get(c.id);p?l.push(p):n.has(c.id)||l.push(c)}return{spec:t,nodes:l,fusions:{convPool:s,upsampleConcatConv:u}}}function ss(r){return r.op==="concat"?r.inputs:r.op==="fusedUpsampleConcatConv2d"?r.inputs.map(e=>e.value):[r.input]}function Ro(r,e){return r.width===e.width&&r.height===e.height}function it(r,e,t,i){if(!Number.isInteger(e)||e<=0||!Number.isInteger(t)||t<=0)throw new Error(`Invalid model input size ${e}x${t}`);let o=He(r,i),n={width:e,height:t,channels:r.inputChannels},a=new Map([[r.spec.input,n]]),s=[],u=(p,f)=>{let d=a.get(p);if(!d)throw new Error(`Planned node ${f} reads missing value ${p}`);return d};for(let p of o.nodes){let f;if(p.op==="conv2d"){let d=u(p.input,p.id);f={width:d.width,height:d.height,channels:r.convChannels.get(p.id).outputChannels}}else if(p.op==="maxPool2d"){let d=u(p.input,p.id);f={width:Math.ceil(d.width/2),height:Math.ceil(d.height/2),channels:d.channels}}else if(p.op==="upsample2d"){let d=u(p.input,p.id);f={width:d.width*2,height:d.height*2,channels:d.channels}}else if(p.op==="concat"){let d=p.inputs.map(h=>u(h,p.id));if(d.some(h=>!Ro(h,d[0])))throw new Error(`Concat ${p.id} has mismatched spatial shapes`);f={width:d[0].width,height:d[0].height,channels:d.reduce((h,m)=>h+m.channels,0)}}else if(p.op==="fusedConvReluMaxPool2d"){let d=u(p.input,p.id);f={width:Math.ceil(d.width/2),height:Math.ceil(d.height/2),channels:r.convChannels.get(p.conv.id).outputChannels}}else{let d=p.inputs.map(h=>{let m=u(h.value,p.id);return h.upsample?{...m,width:m.width*2,height:m.height*2}:m});if(d.some(h=>!Ro(h,d[0])))throw new Error(`Fused decoder ${p.id} has mismatched spatial shapes`);f={width:d[0].width,height:d[0].height,channels:r.convChannels.get(p.conv.id).outputChannels}}a.set(p.id,f),s.push(f)}let l=new Map;o.nodes.forEach((p,f)=>{for(let d of ss(p))l.set(d,f)}),l.set(r.spec.output,o.nodes.length);let c=o.nodes.map((p,f)=>({node:p,outputShape:s[f],lastUse:l.get(p.id)??f}));return{...o,inputShape:n,valueShapes:a,plannedNodes:c}}var hr=[256,128,64,32,16,8,4,1],fi=448*1024*1024,mr=256*1024,zo=4,gr=64;function xr(r,e){let t=e.rows.end-e.rows.start;if(!e.node)return 25e6+t*r.image.inputShape.width*32;let{node:i,outputShape:o}=e.node,n=l=>Math.ceil(r.image.valueShapes.get(l).channels/4)*4,a=Math.ceil(o.channels/4)*4,s;i.op==="fusedUpsampleConcatConv2d"?s=i.inputs.reduce((l,{value:c,upsample:p})=>l+n(c)*(p?4:9),0):s=n(_t(i)[0])*(i.op==="maxPool2d"?1:9);let u=i.op==="fusedConvReluMaxPool2d"?i.pool.stride**2:1;return 25e6+t*o.width*a*s*u}function No(r,e){let t=r.jobs.flatMap(i=>{if(!i.node)return[i];let{start:o,end:n}=i.rows,a=n-o,s=xr(r,i),u=Math.max(1,Math.floor(a*3e9/s)),c=e&&i.stage>=1&&i.stage<=3?Math.min(u,Math.ceil(i.node.outputShape.height/2)):u;if(c>=a)return[i];let p=Math.max(1,c-c%2),f=[];for(let d=o;d<n;d+=p)f.push({...i,rows:{start:d,end:Math.min(n,d+p)}});return f});return{...r,jobs:t}}function _t(r){switch(r.op){case"fusedUpsampleConcatConv2d":return r.inputs.map(({value:e})=>e);case"conv2d":case"fusedConvReluMaxPool2d":case"maxPool2d":return[r.input];default:throw new Error(`Unsupported layered operator ${r.op}`)}}function us(r,e){let t=(i,o)=>({start:i-1,end:o+1});switch(r.op){case"conv2d":return[t(e.start,e.end)];case"maxPool2d":return[{start:e.start*r.stride,end:(e.end-1)*r.stride+r.size}];case"fusedConvReluMaxPool2d":return[t(e.start*r.pool.stride,(e.end-1)*r.pool.stride+r.pool.size)];case"fusedUpsampleConcatConv2d":{let{start:i,end:o}=t(e.start,e.end);return r.inputs.map(({upsample:n})=>n?{start:Math.floor(i/n.scale),end:Math.ceil(o/n.scale)}:{start:i,end:o})}default:throw new Error(`Unsupported layered operator ${r.op}`)}}function cs(r,e,t){let i=new Map([[e.at(-1).node.id,t]]);for(let{node:o}of e.toReversed()){let n=us(o,i.get(o.id));_t(o).forEach((a,s)=>{let{start:u,end:l}=n[s],c=i.get(a);i.set(a,{start:Math.max(0,Math.min(u,c?.start??u)),end:Math.min(r.valueShapes.get(a).height,Math.max(l,c?.end??l))})})}return i}function Do(r){let e=r.plannedNodes,t=r.inputShape.width,i=f=>e.findIndex(({outputShape:d})=>d.width*f===t),o=f=>e.findLastIndex(({outputShape:d})=>d.width*f===t),n=i(2),a=i(4),s=o(4),u=o(2);if(!(0<n&&n<a&&a<s&&s<u&&u<e.length-1))return;let l=[e.slice(0,n+1),e.slice(n+1,a+1),e.slice(a+1,s+1),e.slice(s+1,u+1),e.slice(u+1)],c=l.map(f=>f.at(-1).node.id),p=[[],[c[0]],[c[1]],[c[0],c[2]],[c[3]]];for(let[f,d]of l.entries()){let h=new Set([...p[f],...f===0||f===4?[r.spec.input]:[]]);for(let{node:m}of d){if(!_t(m).every(g=>h.has(g)))return;h.add(m.id)}}return l}function Uo(r,e,t,i){let o=r.width*e*Math.ceil(r.channels/4)*4*t;return Math.ceil(o/i)*i}function Lo(r,e){let t=Do(r);if(t)return[0,2,3].reduce((i,o)=>{let{outputShape:n}=t[o].at(-1);return i+Uo(n,n.height,2,e)},0)}function Oo(r,e,t,i){let o=[...t].sort((a,s)=>s[1]-a[1]),n=new Map;i&&n.set(i,{offset:0,size:t.get(i)});for(let[a,s]of o){if(a===i)continue;let u=e.get(a),l=[...n].filter(([p])=>{let f=e.get(p);return f.first<=u.last&&f.last>=u.first}).map(([,p])=>p).sort((p,f)=>p.offset-f.offset),c=0;for(let p of l){if(c+s<=p.offset)break;c=Math.max(c,p.offset+p.size)}n.set(a,{offset:c,size:s})}for(let[a,s]of n)r.set(a,s);return Math.max(0,...[...n.values()].map(({offset:a,size:s})=>a+s))}function Fo(r,e,t,i,o,n=[{inputX:0,outputX:0,outputWidth:e}],a=0){let s=Do(r);if(!s)return;let u=s.map(T=>T.at(-1).node.id),l=new Map,c=new Map,p=Array.from({length:s.length},()=>new Map),f=new Map,d=[],h=0,m=(T,C)=>{let J=r.valueShapes.get(T);return Uo(J,C??J.height,T===r.spec.output?4:2,o)},g=new Set(u.slice(0,-1));for(let T of g)l.set(T,m(T));let y=T=>{let C=c.get(T);C?C.last=d.length:c.set(T,{first:d.length,last:d.length})},v=T=>{for(let C of T.inputs)y(C.surface);T.output&&y(T.output.surface),d.push(T)};for(let[T,C]of s.entries()){let J=T!==2,B=T===1||T===3,ee=T===0||T===4,ie=C.at(-1).outputShape.height,Ie=J?Math.max(1,Math.floor(i*ie/r.inputShape.height)):ie,Ue=[];for(let le=0;le<ie;le+=Ie)Ue.push(cs(r,C,{start:le,end:Math.min(le+Ie,ie)}));let Qe=new Map;if(B)for(let{node:le}of C.slice(0,-1)){let O=Math.max(...Ue.map(F=>{let{start:N,end:Y}=F.get(le.id);return Y-N}))+2;Qe.set(le.id,O),p[T].set(le.id,m(le.id,O))}let Ze=new Map;for(let[le,O]of Ue.entries()){let F=N=>{if(g.has(N))return{surface:N,origin:0,ring:0};let Y=Qe.get(N);if(Y)return{surface:N,origin:0,ring:Y};let ve=O.get(N),Le=`${T}/${le}/${N}`;return p[T].set(Le,m(N,ve.end-ve.start)),{surface:Le,origin:ve.start,ring:0}};if(ee){let N=O.get(r.spec.input);v({kind:"pack",column:0,stage:T,rows:N,inputs:[],output:F(r.spec.input)}),h+=(N.end-N.start)*r.inputShape.width}for(let N of C){let{node:Y}=N,{start:ve,end:Le}=O.get(Y.id),Dt=B?Math.max(ve,Ze.get(Y.id)??0):ve;Dt!==Le&&(v({kind:"network",column:0,stage:T,node:N,rows:{start:Dt,end:Le},inputs:_t(Y).map(F),output:F(Y.id)}),Ze.set(Y.id,Le))}if(T===4){let{start:N,end:Y}=O.get(r.spec.output);N<t&&v({kind:"output",column:0,stage:T,rows:{start:N,end:Math.min(Y,t)},inputs:[F(r.spec.output)]})}}}let[w,x,b,_]=u,$=l.get(w),E=l.get(b),k=l.get(_),A=l.get(x);p[1].set(x,A),p[2].set(x,A);let I=p.map((T,C)=>{if(C===1||C===3)return[...T.values()].reduce((B,ee)=>B+ee,0);if(C===2)return Oo(f,c,T,x);let J=new Map;for(let[B,ee]of T){let be=B.split("/",2).join("/"),ie=J.get(be);ie||J.set(be,ie=new Map),ie.set(B,ee)}return Math.max(...[...J.values()].map(B=>Oo(f,c,B)))}),P=Math.max($+I[0],$+I[1],$+E+I[2],$+E+k+I[3],k+I[4]);f.set(w,{size:$,offset:P-$}),f.set(b,{size:E,offset:P-$-E}),f.set(_,{size:k,offset:0});let S=A;for(let[T,C]of p[1])T!==x&&(f.set(T,{size:C,offset:S}),S+=C);S=k;for(let[T,C]of p[3])f.set(T,{size:C,offset:S}),S+=C;for(let T of p[4].keys())f.get(T).offset+=k;let R=Math.max(80,e*t*16),Q=Math.max(R,...[...f.values()].map(({size:T})=>T));return{image:r,columns:n,overlap:a,surfaces:f,arenaBytes:P,outputBytes:R,largestBinding:Q,band:i,jobs:n.flatMap((T,C)=>d.map(J=>({...J,column:C}))),inputPixelCount:h*n.length}}var hi=class{_rates=new Map;_rate(e){let t=this._rates.get(e);if(!t?.length)return 1e-9;let i=t.toSorted((o,n)=>o-n);return i[Math.ceil(i.length*.75)-1]}next(e,t,i){let o=t,n=0,a=new Map;for(;o<e.length;){let{stage:s,work:u}=e[o],l=a.get(s)??this._rate(s),c=l*u;if(o>t&&(n+c)*1.2>i)break;n+=c,a.set(s,l),o++}return{end:o,expected:n,stageRates:a}}observe(e,t){if(!(t>0&&Number.isFinite(t)))return;let i=Math.max(.25,Math.min(4,t/e.expected));for(let[o,n]of e.stageRates){let a=n*i,s=this._rates.get(o);s||this._rates.set(o,s=[]),s.push(a),s.length>8&&s.shift()}}};function X(r){return r?.arena?"read_write":"read"}function $e(r){return r?.rows?`
  firstRow: u32, endRow: u32, inputOrigin0: u32, inputOrigin1: u32,
  outputOrigin: u32, inputRing0: u32, inputRing1: u32, outputRing: u32,`:""}function Wo(r,e,t,i){switch(e){case"image":return r;case"window":return`(${r} - params.${t})`;case"ring":return`(${r} % params.${i})`}}function ke(r,e,t=0){let i=r?.rows;return i?Wo(e,i.inputs[t],`inputOrigin${t}`,`inputRing${t}`):e}function ye(r,e){let t=r?.rows;return t?Wo(e,t.output,"outputOrigin","outputRing"):e}function mi(r){let e=r?.rows;return(r?.arena?"arena/":"")+(e?`rows/${e.inputs.join("+")}/${e.output}/`:"")}var Xo={arena:!0};function Go({origin:r,ring:e}){return e?"ring":r?"window":"image"}function Ho(r,e){let{start:t,end:i}=r.rows;return t===0&&i===e&&r.inputs.every(({origin:o,ring:n})=>!o&&!n)&&r.output.origin===0&&r.output.ring===0}function Yo(r){return{arena:!0,rows:{inputs:r.inputs.map(Go),output:Go(r.output)}}}function Vo(r,e,t,i){let{start:o,end:n}=t.rows,a=n-o;switch(r.kind){case"gemm":return[Math.ceil(i.width*a/r.width),e[1],e[2]];case"subpixel":{let s=Math.ceil(n/2)-Math.floor(o/2);return[Math.ceil(Math.ceil(i.width/2)*s/r.width),e[1],e[2]]}case"quad-decoder":case"quad":return[e[0],Math.ceil((a+o%2)/r.height),1];case"quad-pool":return[e[0],Math.ceil(a*2/r.height),1];case"pool":case"rgb":return[e[0],Math.ceil(a/8),e[2]]}}var Xt=r=>Math.ceil(r.channels/4),jo=(r,e)=>[Math.ceil(r/8),Math.ceil(e/8),1],Ht=4096,_r=class{_resources;_queries=[];_resolve;_readback;_indices=new Map;constructor(e,t,i){this._resources=t;for(let[n,a]of i.entries()){let s=a.node?.node;if(!s)continue;let u=s.op==="fusedConvReluMaxPool2d"?`${s.conv.id}+${s.id}`:s.id;this._indices.set(n,{index:this._indices.size*2,id:u})}let o=this._indices.size*2;try{for(let n=0;n<o;n+=Ht)this._queries.push(t.track("gpu-query-set",e.createQuerySet({type:"timestamp",count:Math.min(Ht,o-n)})));this._resolve=t.track("gpu-buffer",e.createBuffer({size:o*8,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})),this._readback=t.track("gpu-buffer",e.createBuffer({size:o*8,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}))}catch(n){throw this.dispose(),n}}writes(e){let t=this._indices.get(e);if(!t)return;let i=t.index%Ht;return{querySet:this._queries[Math.floor(t.index/Ht)],beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1}}resolve(e){for(let[t,i]of this._queries.entries())e.resolveQuerySet(i,0,i.count,this._resolve,t*Ht*8);e.copyBufferToBuffer(this._resolve,0,this._readback,0,this._readback.size)}async read(){await this._readback.mapAsync(GPUMapMode.READ);let e=new BigUint64Array(this._readback.getMappedRange()),t=new Map;for(let{index:o,id:n}of this._indices.values()){let a=Number(e[o+1]-e[o])/1e6;t.set(n,(t.get(n)??0)+a)}let i=[...t].map(([o,n])=>({id:o,durationMs:n}));return{totalMs:i.reduce((o,n)=>o+n.durationMs,0),layers:i}}dispose(){let{_resolve:e,_readback:t}=this;t?.mapState==="mapped"&&t.unmap();for(let i of this._queries)this._resources.release("gpu-query-set",i,()=>i.destroy());e&&this._resources.release("gpu-buffer",e,()=>e.destroy()),t&&this._resources.release("gpu-buffer",t,()=>t.destroy())}},vt=class r{_device;_resources;plan;width;height;output;_jobs;_arena;_params;_pacing=new hi;_work;_lastBindings;_lastAlpha=!1;_inputScale=1;_disposed=!1;static describe(e,t,i,o,n,a,s){let u=e.image.inputShape.channels/3,l={key:`rows/pack/${u}/${o}/${n}`,code:ci("fp16",u,o,n)},c={key:`${l.key}/alpha`,code:ci("fp16",u,o,n,!0)},p={key:`rows/output/${o}/${n}`,code:cr(o,n)},f={key:`${p.key}/alpha`,code:cr(o,n,!0)},d=new Map,h=new Map,m=(y,v,w)=>{let x=`${mi(w)}${v.spec.key}`,b=h.get(x);return b||(b=s(y,w),h.set(x,b)),b},g=[];for(let y of e.jobs){let{rows:{start:v,end:w}}=y,x=e.image.inputShape.width,{inputX:b,outputX:_,outputWidth:$}=e.columns[y.column];if(y.kind==="pack"){g.push({job:y,pipeline:l,alpha:c,groups:jo(x,w-v),params:[t,i,x,w-v,b,v,0],scaleWord:6});continue}if(y.kind==="output"){g.push({job:y,pipeline:p,alpha:f,groups:jo($,w-v),params:[t,x,v,w-v,y.inputs[0].origin,0,_,b,$],scaleWord:5});continue}let{node:E,outputShape:k}=y.node,A=d.get(E.id);A||(A=a(E,k),d.set(E.id,A));let[I,P]=_t(E).map(Q=>e.image.valueShapes.get(Q)),S;if(P?S=[k.width,k.height,Xt(k),Xt(I)+Xt(P),I.width,I.height,P.width,P.height]:(S=[I.width,I.height,k.width,k.height],E.op!=="maxPool2d"&&!A.spec.quad&&S.push(Xt(I)),A.spec.quad||S.push(Xt(k))),Ho(y,k.height)){g.push({job:y,pipeline:m(E,A,Xo),groups:A.dispatch,params:S,node:A});continue}let R=m(E,A,Yo(y));g.push({job:y,pipeline:R,groups:Vo(R.rowTile,A.dispatch,y,k),params:[v,w,y.inputs[0].origin,y.inputs[1]?.origin??0,y.output.origin,y.inputs[0].ring,y.inputs[1]?.ring??0,y.output.ring,...S],node:A})}return g}static uniformStride(e){return Math.ceil(64/e.minUniformBufferOffsetAlignment)*e.minUniformBufferOffsetAlignment}constructor(e,t,i,o,n,a,s,u){this._device=e,this._resources=t,this.plan=i,this.width=o,this.height=n,this.output=a,this._work=i.jobs.map(p=>({stage:p.stage,work:xr(i,p)})),this._arena=t.track("gpu-buffer",e.createBuffer({label:"oidn/rows/activations",size:i.arenaBytes,usage:GPUBufferUsage.STORAGE}));let l=r.uniformStride(e.limits),c;try{this._params=c=t.track("gpu-buffer",e.createBuffer({label:"oidn/rows/params",size:l*s.length,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,mappedAtCreation:!0}));let p=c.getMappedRange(),f=new Uint32Array(p),d=new Float32Array(p);for(let[h,m]of s.entries())f.set(m.params,h*l/4),m.scaleWord!==void 0&&(d[h*l/4+m.scaleWord]=this._inputScale);c.unmap(),this._jobs=s.map((h,m)=>{let{job:g}=h,y=g.inputs.map(({surface:_})=>this._binding(_));h.node?.weights&&h.node.bias&&y.push({buffer:h.node.weights},{buffer:h.node.bias}),g.output&&y.push(this._binding(g.output.surface)),y.push({buffer:this._params,offset:m*l,size:Math.ceil(h.params.length/4)*16});let v=u.get(h.pipeline.key),w=h.alpha&&u.get(h.alpha.key),x=y.map((_,$)=>({resource:_,binding:$})),b=g.kind==="network"?this._bindings(v,x):void 0;return{spec:h,pipeline:v,alphaPipeline:w,inputs:x,group:b}})}catch(p){throw t.release("gpu-buffer",c,()=>c.destroy()),t.release("gpu-buffer",this._arena,()=>this._arena.destroy()),p}}_binding(e){return{buffer:this._arena,...this.plan.surfaces.get(e)}}_bindings(e,t){return this._device.createBindGroup({layout:e.getBindGroupLayout(0),entries:t})}createProfile(){return new _r(this._device,this._resources,this.plan.jobs)}setInputScale(e){if(e===this._inputScale)return;this._inputScale=e;let t=r.uniformStride(this._device.limits),i=new Float32Array([e]);for(let[o,{spec:n}]of this._jobs.entries())n.scaleWord!==void 0&&this._device.queue.writeBuffer(this._params,o*t+n.scaleWord*4,i)}nextBatch(e,t){return this._pacing.next(this._work,e,t)}observeBatch(e,t){this._pacing.observe(e,t)}_pipeline(e,t){return t?e.alphaPipeline??e.pipeline:e.pipeline}submit(e,t,i,o,n,a){if(this._disposed)throw new Error("Layered OIDN workspace is disposed");if(!this._lastBindings||n!==this._lastAlpha||e.some((u,l)=>this._lastBindings[l]!==u)){for(let u of this._jobs){if(u.spec.job.kind==="network")continue;let l=u.spec.job.kind==="pack"?[...e.map(c=>({buffer:c})),...u.inputs.map(({resource:c})=>c)]:[u.inputs[0].resource,{buffer:e[0]},{buffer:this.output},u.inputs[1].resource];u.group=this._bindings(this._pipeline(u,n),l.map((c,p)=>({resource:c,binding:p})))}this._lastBindings=[...e],this._lastAlpha=n}let s=this._device.createCommandEncoder({label:"oidn/rows"});o&&s.copyBufferToBuffer(e[0],0,this.output,0,this.width*this.height*16);for(let u=t;u<i;u++){let l=this._jobs[u],{spec:c,group:p}=l,f=this._pipeline(l,n),d=c.job.node?.node.id??c.job.kind,h=s.beginComputePass({label:`oidn/rows/${d}`,timestampWrites:a?.writes(u)});h.setPipeline(f),h.setBindGroup(0,p),h.dispatchWorkgroups(...c.groups),h.end()}i===this._jobs.length&&a?.resolve(s),this._device.queue.submit([s.finish()])}get bytes(){return this._params.size+this._arena.size+this.output.size}dispose(){this._disposed=!0;for(let e of[this._params,this._arena,this.output])this._resources.release("gpu-buffer",e,()=>e.destroy());this._lastBindings=void 0}};var re={MAP_READ:1,MAP_WRITE:2,COPY_SRC:4,COPY_DST:8,INDEX:16,VERTEX:32,UNIFORM:64,STORAGE:128,INDIRECT:256,QUERY_RESOLVE:512},vr={READ:1,WRITE:2};var yt=class{_stats=new Map;track(e,t){let i=this._stats.get(e);return i||(i={created:0,destroyed:0,live:0,peakLive:0,resources:new Set},this._stats.set(e,i)),i.resources.has(t)||(i.resources.add(t),i.created++,i.live++,i.peakLive=Math.max(i.peakLive,i.live)),t}release(e,t,i){if(!t)return!1;let o=this._stats.get(e);if(!o?.resources.delete(t))return!1;try{i()}finally{o.destroyed++,o.live--}return!0}snapshot(e=0){let t=0,i=0,o=0,n=0,a={};for(let[s,u]of this._stats){let l={created:u.created,destroyed:u.destroyed,live:u.live,peakLive:u.peakLive};a[s]=l,t+=l.live,i+=l.created,o+=l.destroyed,n+=l.peakLive}return{live:t,created:i,destroyed:o,peakLive:n,pending:e,byKind:a}}};var Be=8,rt=Be+2,qo=9;function yr(r,e,t=!1){let i=r==="fp16"?2:4,o=rt*rt*e,n=t?qo*e*4:0;return(o+n)*4*i}function ls(r){return r==="fp16"?"vec4<f16>":"vec4<f32>"}function ps(r){return r==="fp16"?`enable f16;
`:""}function ds(r,e,t){let i=o=>`${t}[weightBase + ${o}u]`;return r==="fp16"?`
        let inputValue = vec4<f16>(${e});
        var partial = vec4<f16>(0.0h);
        partial = fma(${i(0)}, vec4<f16>(inputValue.x), partial);
        partial = fma(${i(1)}, vec4<f16>(inputValue.y), partial);
        partial = fma(${i(2)}, vec4<f16>(inputValue.z), partial);
        partial = fma(${i(3)}, vec4<f16>(inputValue.w), partial);
        acc += vec4<f32>(partial);
`:`
        let inputValue = vec4<f32>(${e});
        acc = fma(vec4<f32>(${i(0)}), vec4<f32>(inputValue.x), acc);
        acc = fma(vec4<f32>(${i(1)}), vec4<f32>(inputValue.y), acc);
        acc = fma(vec4<f32>(${i(2)}), vec4<f32>(inputValue.z), acc);
        acc = fma(vec4<f32>(${i(3)}), vec4<f32>(inputValue.w), acc);
`}function Ko(r,e,t,i=!1,o){if(!Number.isInteger(t)||t<1)throw new Error(`Final RGB shader requires positive input blocks, got ${t}`);let n=ls(r),a="vec4<f32>",s=rt*rt*t,u=qo*t*4,l=e==="relu"?"max(acc, vec4<f32>(0.0))":"acc",c=ds(r,"inputTile[patchBase + inputBlock]",i?"weightTile":"weights"),p=o?.rows!==void 0,f=p?"(gid.y + params.firstRow)":"gid.y";return`${ps(r)}
struct Params {${$e(o)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, ${X(o)}> inputData: array<${n}>;
@group(0) @binding(1) var<storage, read> weights: array<${n}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${a}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${n}, ${s}>;
${i?`var<workgroup> weightTile: array<${n}, ${u}>;`:""}

@compute @workgroup_size(${Be}, ${Be}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear = localId.y * ${Be}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${s}u;
    loadIndex += ${Be*Be}u
  ) {
    let tilePixel = loadIndex / ${t}u;
    let inputBlock = loadIndex % ${t}u;
    let tileX = tilePixel % ${rt}u;
    let tileY = tilePixel / ${rt}u;
    let inputX = i32(workgroupId.x * ${Be}u + tileX) - 1;
    let inputY = i32(workgroupId.y * ${Be}u + tileY${p?" + params.firstRow":""}) - 1;
    var value = ${n}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (${ke(o,"u32(inputY)")} * params.inputWidth + u32(inputX)) *
        ${t}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputTile[loadIndex] = value;
  }

${i?`  for (
    var loadIndex = localLinear;
    loadIndex < ${u}u;
    loadIndex += ${Be*Be}u
  ) {
    weightTile[loadIndex] = weights[loadIndex];
  }

`:""}  // Out-of-range invocations must reach this barrier before returning.
  workgroupBarrier();

  let outputInBounds =
    gid.x < params.outputWidth &&
    ${f} < params.${p?"endRow":"outputHeight"} &&
    gid.z < params.outputBlocks;
  if (!outputInBounds) {
    return;
  }

  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(${f}) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) {
      continue;
    }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) {
        continue;
      }
      let patchBase =
        ((localId.y + ky) * ${rt}u + localId.x + kx) *
        ${t}u;
      for (var inputBlock = 0u; inputBlock < ${t}u; inputBlock++) {
        let weightBase =
          ((ky * 3u + kx) * ${t}u + inputBlock) * 4u;
        ${c}
      }
    }
  }

  let outputIndex =
    (${ye(o,f)} * params.outputWidth + gid.x) * 1u + gid.z;
  outputData[outputIndex] = ${l};
}
`}function Yt(r,e){return Math.ceil(r/e)*e}function D(r){return Math.ceil(r/4)}function U(r){return r==="fp16"?"vec4<f16>":"vec4<f32>"}function pe(r){return r==="fp16"?`enable f16;
`:""}function oe(r,e){return e==="fp16"?`vec4<f16>(${r})`:r}function ue(r,e){return e==="relu"?`max(${r}, vec4<f32>(0.0))`:r}function ot(r,e,t){return t==="fp32"?`
let inputValue = vec4<f32>(${r});
let weightBase = ${e};
acc = fma(vec4<f32>(weights[weightBase]), vec4<f32>(inputValue.x), acc);
acc = fma(vec4<f32>(weights[weightBase + 1u]), vec4<f32>(inputValue.y), acc);
acc = fma(vec4<f32>(weights[weightBase + 2u]), vec4<f32>(inputValue.z), acc);
acc = fma(vec4<f32>(weights[weightBase + 3u]), vec4<f32>(inputValue.w), acc);
`:`
let inputValue = vec4<f16>(${r});
let weightBase = ${e};
var partial = vec4<f16>(0.0h);
partial = fma(weights[weightBase], vec4<f16>(inputValue.x), partial);
partial = fma(weights[weightBase + 1u], vec4<f16>(inputValue.y), partial);
partial = fma(weights[weightBase + 2u], vec4<f16>(inputValue.z), partial);
partial = fma(weights[weightBase + 3u], vec4<f16>(inputValue.w), partial);
acc += vec4<f32>(partial);
`}function Qo(r,e,t){let i=t==="fp16"?"vec4<f16>":"vec4<f32>",o=t==="fp16"?`var partial = vec4<f16>(0.0h);
partial = fma(subgroupBroadcast(weights[weightBase], 0u), ${i}(inputValue.x), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), ${i}(inputValue.y), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), ${i}(inputValue.z), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), ${i}(inputValue.w), partial);
acc += vec4<f32>(partial);`:`acc = fma(subgroupBroadcast(weights[weightBase], 0u), vec4<f32>(inputValue.x), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), vec4<f32>(inputValue.y), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), vec4<f32>(inputValue.z), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), vec4<f32>(inputValue.w), acc);`;return`
let inputValue = ${i}(${r});
let weightBase = ${e};
${o}
`}var Vt=[[-1,0],[0,1]],br=[[[0],[1,2]],[[0,1],[2]]],Me=16;function Zo(r,e,t,i,o,n){let a=U(r),s=U(r),u=U(e),l=oe(ue("acc",t),e);return`${pe(r)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, ${X(n)}> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${s}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${o}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
      let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${i}u;
      for (var inputBlock = 0u; inputBlock < ${i}u; inputBlock++) {
        ${ot("inputData[pixelBase + inputBlock]",`((((gid.z * 3u + ky) * 3u + kx) * ${i}u + inputBlock) * 4u)`,r)}
      }
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${o}u + gid.z;
  outputData[outputIndex] = ${l};
}
`}function Jo(r,e,t,i,o,n){let a=U(r),s=U(r),u=U(e),l=oe(ue("acc",t),e);return`${pe(r)}
enable subgroups;
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${X(n)}> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${s}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let outputInBounds =
    gid.x < params.outputWidth && gid.y < params.outputHeight;
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    let clampedY = u32(clamp(inputY, 0, i32(params.inputHeight) - 1));
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      let clampedX = u32(clamp(inputX, 0, i32(params.inputWidth) - 1));
      let inputInBounds =
        outputInBounds && inputX >= 0 && inputY >= 0 &&
        inputX < i32(params.inputWidth) && inputY < i32(params.inputHeight);
      let pixelBase =
        (clampedY * params.inputWidth + clampedX) * ${i}u;
      for (var inputBlock = 0u; inputBlock < ${i}u; inputBlock++) {
        ${Qo(`select(${a}(0.0), inputData[pixelBase + inputBlock], inputInBounds)`,`((((gid.z * 3u + ky) * 3u + kx) * ${i}u + inputBlock) * 4u)`,r)}
      }
    }
  }
  if (outputInBounds) {
    let outputIndex =
      (gid.y * params.outputWidth + gid.x) * ${o}u + gid.z;
    outputData[outputIndex] = ${l};
  }
}
`}function en(r,e,t,i,o,n){let a=U(r),s=U(e),u=oe(ue("acc",t),e),l=100*i,c=64;return`${pe(r)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${X(n)}> inputData: array<${a}>;
@group(0) @binding(1) var<storage, read> weights: array<${a}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputPatch: array<${a}, ${l}>;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * ${8}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${l}u;
    loadIndex += ${c}u
  ) {
    let patchPixel = loadIndex / ${i}u;
    let inputBlock = loadIndex % ${i}u;
    let patchX = patchPixel % ${10}u;
    let patchY = patchPixel / ${10}u;
    let inputX =
      i32(workgroupId.x * ${8}u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * ${8}u + patchY) - 1;
    var value = ${a}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (u32(inputY) * params.inputWidth + u32(inputX)) *
        ${i}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * ${8}u + localId.x;
  let outputY =
    workgroupId.y * ${8}u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${o}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * ${10}u + localId.x + kx) *
        ${i}u;
      for (var inputBlock = 0u; inputBlock < ${i}u; inputBlock++) {
        ${ot("inputPatch[patchBase + inputBlock]",`((((outputBlock * 3u + ky) * 3u + kx) * ${i}u + inputBlock) * 4u)`,r)}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${o}u + outputBlock;
  outputData[outputIndex] = ${u};
}
`}function tn(r,e,t,i,o){let n=U(r),a=ue("acc",e);return`${pe(r)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${X(o)}> inputData: array<${n}>;
@group(0) @binding(1) var<storage, read> weights: array<${n}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${n}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${i}u) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let centerY = gid.y * 2u + py;
    if (centerY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let centerX = gid.x * 2u + px;
      if (centerX >= params.inputWidth) { continue; }
      var acc = bias[gid.z];
      for (var ky = 0u; ky < 3u; ky++) {
        let inputY = i32(centerY) + i32(ky) - 1;
        if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
        for (var kx = 0u; kx < 3u; kx++) {
          let inputX = i32(centerX) + i32(kx) - 1;
          if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
          let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${t}u;
          for (var inputBlock = 0u; inputBlock < ${t}u; inputBlock++) {
            ${ot("inputData[pixelBase + inputBlock]",`((((gid.z * 3u + ky) * 3u + kx) * ${t}u + inputBlock) * 4u)`,r)}
          }
        }
      }
      pooled = max(pooled, ${a});
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${i}u + gid.z;
  outputData[outputIndex] = ${oe("pooled",r)};
}
`}function rn(r,e,t,i){let o=U(r),n=i?.rows!==void 0,a=n?"(gid.y + params.firstRow)":"gid.y";return`${pe(r)}
struct Params {${$e(i)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${X(i)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read_write> outputData: array<${o}>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(
  @builtin(global_invocation_id) gid: vec3<u32>${t?`,
  @builtin(num_workgroups) groupCount: vec3<u32>`:""}
) {
  ${t?`let linearX = gid.x + gid.z * groupCount.x * ${8}u;
  let outputBlock = linearX % ${e}u;
  let outputX = linearX / ${e}u;`:`let outputBlock = gid.z;
  let outputX = gid.x;`}
  if (
    outputX >= params.outputWidth ||
    ${a} >= params.${n?"endRow":"outputHeight"} ||
    outputBlock >= ${e}u
  ) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let inputY = ${a} * 2u + py;
    if (inputY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let inputX = outputX * 2u + px;
      if (inputX >= params.inputWidth) { continue; }
      let inputIndex =
        (${ke(i,"inputY")} * params.inputWidth + inputX) * ${e}u + outputBlock;
      pooled = max(pooled, vec4<f32>(inputData[inputIndex]));
    }
  }
  let outputIndex =
    (${ye(i,a)} * params.outputWidth + outputX) * ${e}u + outputBlock;
  outputData[outputIndex] = ${oe("pooled",r)};
}
`}function ce(r){let[e,t]=r.workgroupSize;return{workgroupX:e,workgroupY:t,rowsPerThread:r.rowsPerThread,tileM:t*r.rowsPerThread,tileNBlocks:e,tileKBlocks:8}}function Te(r){let e=ce(r),t=r.sharedLayout==="padded"||r.sharedLayout==="padded-input",i=r.sharedLayout==="padded"||r.sharedLayout==="padded-weights";return{input:e.tileM*e.tileKBlocks+(t?e.workgroupY:0),weights:e.tileKBlocks*e.tileNBlocks*(i?5:4)}}function at(r,e){return e.sharedLayout==="padded"||e.sharedLayout==="padded-input"?`(${r}) + (${r}) / ${e.rowsPerThread*8}u`:r}function gi(r,e){return e.sharedLayout==="padded"||e.sharedLayout==="padded-weights"?`(${r}) + (${r}) / 4u`:r}function nt(r,e,t){return r==="fp16"&&(e.loadMode==="packed-all"||t&&e.loadMode==="packed-weights")}function Ye(r,e){return e?`bitcast<vec4<f16>>(${r})`:r}function xi(r,e){let{rowsPerThread:t,tileNBlocks:i,tileKBlocks:o}=ce(e);if(!e.unrollRows||e.accumulationOrder==="row-major")return fs(r,e);let n=`(tileK * ${i}u + localId.x) * ${e.sharedLayout==="padded"||e.sharedLayout==="padded-weights"?5:4}u`,a=Array.from({length:t},(u,l)=>l),s=U(r);return`
    ${r==="fp16"?a.map(u=>`var partial${u} = vec4<f16>(0.0h);`).join(`
    `):""}
    for (var tileK = 0u; tileK < ${o}u; tileK++) {
      let weightBase = ${n};
      let w0 = weightTile[weightBase];
      let w1 = weightTile[weightBase + 1u];
      let w2 = weightTile[weightBase + 2u];
      let w3 = weightTile[weightBase + 3u];
      ${a.map(u=>{let l=at(`(localId.y * ${t}u + ${u}u) * ${o}u + tileK`,e),c=r==="fp16"?`partial${u}`:`acc[${u}]`;return`let v${u} = inputTile[${l}];
      `+["x","y","z","w"].map((p,f)=>`${c} = fma(w${f}, ${s}(v${u}.${p}), ${c});`).join(`
      `)}).join(`
      `)}
    }
    ${r==="fp16"?a.map(u=>`acc[${u}] += vec4<f32>(partial${u});`).join(`
    `):""}
`}function fs(r,e){let{rowsPerThread:t,tileNBlocks:i,tileKBlocks:o}=ce(e),n=at(`tileSpatial * ${o}u + tileK`,e),a=`(tileK * ${i}u + localId.x) * ${e.sharedLayout==="padded"||e.sharedLayout==="padded-weights"?5:4}u`;if(e.accumulationOrder==="row-major"){let s=U(r),u=r==="fp16"?"partial":"acc[row]";return`
    for (var row = 0u; row < ${t}u; row++) {
      ${r==="fp16"?"var partial = vec4<f16>(0.0h);":""}
      let tileSpatial = localId.y * ${t}u + row;
      for (var tileK = 0u; tileK < ${o}u; tileK++) {
        let weightBase = ${a};
        let inputValue = inputTile[${n}];
        ${u} = fma(weightTile[weightBase], ${s}(inputValue.x), ${u});
        ${u} = fma(weightTile[weightBase + 1u], ${s}(inputValue.y), ${u});
        ${u} = fma(weightTile[weightBase + 2u], ${s}(inputValue.z), ${u});
        ${u} = fma(weightTile[weightBase + 3u], ${s}(inputValue.w), ${u});
      }
      ${r==="fp16"?"acc[row] += vec4<f32>(partial);":""}
    }
`}return r==="fp16"?`
    var partial: array<vec4<f16>, ${t}>;
    for (var row = 0u; row < ${t}u; row++) {
      partial[row] = vec4<f16>(0.0h);
    }
    for (var tileK = 0u; tileK < ${o}u; tileK++) {
      let weightBase =
        ${a};
      for (var row = 0u; row < ${t}u; row++) {
        let tileSpatial =
          localId.y * ${t}u + row;
        let inputValue =
          inputTile[${n}];
        partial[row] = fma(
          weightTile[weightBase],
          vec4<f16>(inputValue.x),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f16>(inputValue.y),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f16>(inputValue.z),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f16>(inputValue.w),
          partial[row]
        );
      }
    }
    for (var row = 0u; row < ${t}u; row++) {
      acc[row] += vec4<f32>(partial[row]);
    }
`:`
    for (var tileK = 0u; tileK < ${o}u; tileK++) {
      let weightBase =
        ${a};
      for (var row = 0u; row < ${t}u; row++) {
        let tileSpatial =
          localId.y * ${t}u + row;
        let inputValue =
          inputTile[${n}];
        acc[row] = fma(
          weightTile[weightBase],
          vec4<f32>(inputValue.x),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f32>(inputValue.y),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f32>(inputValue.z),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f32>(inputValue.w),
          acc[row]
        );
      }
    }
`}function wr(r,e,t,i,o=""){let{workgroupX:n,workgroupY:a,tileM:s,tileKBlocks:u}=ce(t),l=e?"params.outputWidth":"params.inputWidth",c=e?"params.outputHeight":"params.inputHeight",p=t.addressMode==="base-offset",f=i?i.blocks.map((h,m)=>`cachedBase${m}[load] = (${m===i.upsampled?"y / 2u":"y"} * params.source${m}Width + ${m===i.upsampled?"x / 2u":"x"}) * ${h}u;`).join(`
    `):`cachedBase0[load] = (y * params.inputWidth + x) * ${r}u;`,d=s*u/(n*a);return`
  ${p?`var cachedBase0: array<u32, ${d}>;
  ${i?`var cachedBase1: array<u32, ${d}>;`:""}`:`var cachedX: array<u32, ${d}>;
  var cachedY: array<u32, ${d}>;`}
  var cachedMask: array<u32, ${d}>;
  for (var load = 0u; load < ${d}u; load++) {
    let loadIndex = localLinear + load * ${n*a}u;
    let spatial = workgroupId.x * ${s}u + ${o}loadIndex / ${u}u;
    let x = spatial % params.outputWidth;
    let y = spatial / params.outputWidth;
    ${p?f:`cachedX[load] = x;
    cachedY[load] = y;`}
    let columns =
      select(0u, 0x049u, x > 0u && x - 1u < ${l}) |
      select(0u, 0x092u, x < ${l}) |
      select(0u, 0x124u, x + 1u < ${l});
    let rows =
      select(0u, 0x007u, y > 0u && y - 1u < ${c}) |
      select(0u, 0x038u, y < ${c}) |
      select(0u, 0x1c0u, y + 1u < ${c});
    cachedMask[load] = select(0u, columns & rows, spatial < spatialCount)${p&&i?" | ((x & 1u) << 9u) | ((y & 1u) << 10u)":""};
  }
  var channelBlock = (localLinear % ${u}u) % ${r}u;
  var filterPosition = (localLinear % ${u}u) / ${r}u;
`}function $r(r,e){let{tileKBlocks:t}=ce(e);return`
    channelBlock += ${t%r}u;
    let carry = channelBlock >= ${r}u;
    channelBlock -= select(0u, ${r}u, carry);
    filterPosition += ${Math.floor(t/r)}u + select(0u, 1u, carry);
`}function jt(r,e,t){let{workgroupX:i,workgroupY:o,tileM:n,tileKBlocks:a}=ce(t);return`
    let inputBlock = channelBlock;
    let kernelY = filterPosition / 3u;
    let kernelX = filterPosition % 3u;
    for (var load = 0u; load < ${n*a/(i*o)}u; load++) {
      let loadIndex = localLinear + load * ${i*o}u;
      var value = ${r}(0.0);
      if (filterPosition < 9u && (cachedMask[load] & (1u << filterPosition)) != 0u) {
        ${t.addressMode==="base-offset"?"":`let inputX = i32(cachedX[load]) + i32(kernelX) - 1;
        let inputY = i32(cachedY[load]) + i32(kernelY) - 1;`}
        ${e}
      }
      inputTile[${at("loadIndex",t)}] = value;
    }
`}function on(r,e,t,i,o,n,a){let{workgroupX:s,workgroupY:u,rowsPerThread:l,tileM:c,tileNBlocks:p,tileKBlocks:f}=ce(n),{addressMode:d,weightLayout:h}=n,m=U(r),g=U(e),y=nt(r,n,!1),v=nt(r,n,!0),w=y?"vec2<u32>":m,x=v?"vec2<u32>":m,b=oe(ue("acc[row]",t),e),_=s*u,$=c*f,E=f*p*4,k=a?.rows;if(k&&d!=="incremental")throw new Error(`Row kernels need incremental GEMM addressing, got ${d}`);let A=k?"params.firstRow * params.outputWidth + ":"",I=k&&k.output!=="image"?`(${ye(a,"spatialIndex / params.outputWidth")} * params.outputWidth + spatialIndex % params.outputWidth)`:"spatialIndex";return`${pe(r)}
struct Params {${$e(a)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${X(a)}> inputData: array<${w}>;
@group(0) @binding(1) var<storage, read> weights: array<${x}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${g}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${m}, ${Te(n).input}>;
var<workgroup> weightTile: array<${m}, ${Te(n).weights}>;

@compute @workgroup_size(${s}, ${u}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${c}u +${k?" params.firstRow * params.outputWidth +":""}
    localId.y * ${l}u;
  let outputBlock =
    workgroupId.y * ${p}u + localId.x;
  let spatialCount = params.outputWidth * params.${k?"endRow":"outputHeight"};
  var acc: array<vec4<f32>, ${l}>;
  if (outputBlock < ${o}u) {
    for (var row = 0u; row < ${l}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${s}u + localId.x;
  ${d!=="analytic"?wr(i,!1,n,void 0,A):""}
  let totalK = ${i*9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${f}u) {
    ${d!=="analytic"?jt(m,`
        ${d==="base-offset"?`let offset = (i32(kernelY) - 1) * i32(params.inputWidth) + i32(kernelX) - 1;
        let inputIndex = cachedBase0[load] + u32(offset * ${i}) + inputBlock;`:`let inputIndex = (${ke(a,"u32(inputY)")} * params.inputWidth + u32(inputX)) *
          ${i}u + inputBlock;`}
        value = ${Ye("inputData[inputIndex]",y)};
    `,n):`
    for (
      var loadIndex = localLinear;
      loadIndex < ${$}u;
      loadIndex += ${_}u
    ) {
      let tileSpatial = loadIndex / ${f}u;
      let tileK = loadIndex % ${f}u;
      let inputSpatialIndex =
        workgroupId.x * ${c}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${m}(0.0);
      if (inputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = inputSpatialIndex / params.outputWidth;
        let outputX = inputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${i}u;
        let kernelIndex = kIndex / ${i}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.inputHeight) &&
          inputX >= 0 && inputX < i32(params.inputWidth)
        ) {
          let inputIndex =
            (u32(inputY) * params.inputWidth + u32(inputX)) *
            ${i}u + inputBlock;
          value = ${Ye("inputData[inputIndex]",y)};
        }
      }
      inputTile[${at("loadIndex",n)}] = value;
    }
    `}

    for (
      var loadIndex = localLinear;
      loadIndex < ${E}u;
      loadIndex += ${_}u
    ) {
      let tileK = loadIndex / ${p*4}u;
      let outputRemainder = loadIndex % ${p*4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${p}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${m}(0.0);
      if (loadedOutputBlock < ${o}u && kIndex < totalK) {
        ${h==="k-major"?`
        let weightIndex = (kIndex * ${o}u + loadedOutputBlock) * 4u + outputLane;
        `:d!=="analytic"?`
        let weightIndex = (loadedOutputBlock * ${i*9}u + kIndex) * 4u + outputLane;
        `:`
        let inputBlock = kIndex % ${i}u;
        let kernelIndex = kIndex / ${i}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${i}u + inputBlock) * 4u + outputLane);
        `}
        value = ${Ye("weights[weightIndex]",v)};
      }
      weightTile[${gi("loadIndex",n)}] = value;
    }

    workgroupBarrier();
    ${xi(r,n)}
    workgroupBarrier();
    ${d!=="analytic"?$r(i,n):""}
  }

  if (outputBlock < ${o}u) {
    for (var row = 0u; row < ${l}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = ${I} * ${o}u + outputBlock;
        outputData[outputIndex] = ${b};
      }
    }
  }
}
`}function nn(r,e,t,i,o,n,a,s){let{workgroupX:u,workgroupY:l,rowsPerThread:c,tileM:p,tileNBlocks:f,tileKBlocks:d}=ce(a),{addressMode:h,weightLayout:m}=a,g=U(r),y=U(e),v=nt(r,a,!1),w=nt(r,a,!0),x=v?"vec2<u32>":g,b=w?"vec2<u32>":g,_=i[0]+i[1],$=oe(ue("acc[row]",t),e),E=u*l,k=p*d,A=d*f*4,I=(P,S)=>`
          {
            let sourceBlock = ${S};
            ${h==="base-offset"?`let dx = ${P===o?"(i32((cachedMask[load] >> 9u) & 1u) + i32(kernelX) - 1) >> 1u":"i32(kernelX) - 1"};
            let dy = ${P===o?"(i32((cachedMask[load] >> 10u) & 1u) + i32(kernelY) - 1) >> 1u":"i32(kernelY) - 1"};
            let offset = (dy * i32(params.source${P}Width) + dx) * ${i[P]};
            let sourceIndex = cachedBase${P}[load] + u32(offset) + sourceBlock;`:`let sourceX = ${P===o?"u32(inputX) / 2u":"u32(inputX)"};
            let sourceY = ${P===o?"u32(inputY) / 2u":"u32(inputY)"};
            let sourceIndex =
              (sourceY * params.source${P}Width + sourceX) *
              ${i[P]}u + sourceBlock;`}
            value = ${Ye(`input${P}[sourceIndex]`,v)};
          }`;return`${pe(r)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${X(s)}> input0: array<${x}>;
@group(0) @binding(1) var<storage, ${X(s)}> input1: array<${x}>;
@group(0) @binding(2) var<storage, read> weights: array<${b}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${y}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${g}, ${Te(a).input}>;
var<workgroup> weightTile: array<${g}, ${Te(a).weights}>;

@compute @workgroup_size(${u}, ${l}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${p}u +
    localId.y * ${c}u;
  let outputBlock =
    workgroupId.y * ${f}u + localId.x;
  let spatialCount = params.outputWidth * params.outputHeight;
  var acc: array<vec4<f32>, ${c}>;
  if (outputBlock < ${n}u) {
    for (var row = 0u; row < ${c}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${u}u + localId.x;
  ${h!=="analytic"?wr(_,!0,a,{blocks:i,upsampled:o}):""}
  let totalK = ${_*9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${d}u) {
    ${h!=="analytic"?a.decoderLoad==="source-first"?`
    if (channelBlock < ${i[0]}u) {
      ${jt(g,I(0,"inputBlock"),a)}
    } else {
      ${jt(g,I(1,`inputBlock - ${i[0]}u`),a)}
    }
    `:jt(g,`
        if (inputBlock < ${i[0]}u) {
          ${I(0,"inputBlock")}
        } else {
          ${I(1,`inputBlock - ${i[0]}u`)}
        }
    `,a):`
    for (
      var loadIndex = localLinear;
      loadIndex < ${k}u;
      loadIndex += ${E}u
    ) {
      let tileSpatial = loadIndex / ${d}u;
      let tileK = loadIndex % ${d}u;
      let outputSpatialIndex =
        workgroupId.x * ${p}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${g}(0.0);
      if (outputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = outputSpatialIndex / params.outputWidth;
        let outputX = outputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${_}u;
        let kernelIndex = kIndex / ${_}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.outputHeight) &&
          inputX >= 0 && inputX < i32(params.outputWidth)
        ) {
          if (inputBlock < ${i[0]}u) {
            ${I(0,"inputBlock")}
          } else {
            ${I(1,`inputBlock - ${i[0]}u`)}
          }
        }
      }
      inputTile[${at("loadIndex",a)}] = value;
    }
    `}

    for (
      var loadIndex = localLinear;
      loadIndex < ${A}u;
      loadIndex += ${E}u
    ) {
      let tileK = loadIndex / ${f*4}u;
      let outputRemainder = loadIndex % ${f*4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${f}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${g}(0.0);
      if (loadedOutputBlock < ${n}u && kIndex < totalK) {
        ${m==="k-major"?`
        let weightIndex = (kIndex * ${n}u + loadedOutputBlock) * 4u + outputLane;
        `:h!=="analytic"?`
        let weightIndex = (loadedOutputBlock * ${_*9}u + kIndex) * 4u + outputLane;
        `:`
        let inputBlock = kIndex % ${_}u;
        let kernelIndex = kIndex / ${_}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${_}u + inputBlock) * 4u + outputLane);
        `}
        value = ${Ye("weights[weightIndex]",w)};
      }
      weightTile[${gi("loadIndex",a)}] = value;
    }

    workgroupBarrier();
    ${xi(r,a)}
    workgroupBarrier();
    ${h!=="analytic"?$r(_,a):""}
  }

  if (outputBlock < ${n}u) {
    for (var row = 0u; row < ${c}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = spatialIndex * ${n}u + outputBlock;
        outputData[outputIndex] = ${$};
      }
    }
  }
}
`}function an(r,e,t,i,o,n,a,s){let u=ce(a),{workgroupX:l,workgroupY:c,rowsPerThread:p,tileM:f,tileNBlocks:d,tileKBlocks:h}=u,m=l*c,g=f*h/m,y=U(r),v=nt(r,a,!1),w=nt(r,a,!0),x=i[o],b=1-o,_=i[b],$=s?.rows,E=$?" (params.firstRow / 2u) * phaseWidth +":"",k=S=>$!==void 0&&$.inputs[S]!=="image",A="";for(let S of[0,1])k(S)&&(A+=`
fn inputPixel${S}(globalPixel: u32) -> u32 {
  let w = params.source${S}Width;
  return ${ke(s,"globalPixel / w",S)} * w + globalPixel % w;
}
`);let I=(S,R)=>{let Q=i[S],T=R?4:9,C=R?`phase * ${4*x*n*4}u`:`${Me*x*n*4}u`,J=R?`(i32(tap / 2u) + i32(phaseY) - 1) * i32(params.source${S}Width) + i32(tap % 2u) + i32(phaseX) - 1`:`(i32(tap / 3u) - 1) * i32(params.source${S}Width) + i32(tap % 3u) - 1`;return`
  for (var kBase = 0u; kBase < ${T*Q}u; kBase += ${h}u) {
    let inputK = kBase + localLinear % ${h}u;
    let tap = inputK / ${Q}u;
    let channel = inputK % ${Q}u;
    for (var load = 0u; load < ${g}u; load++) {
      let i = localLinear + load * ${m}u;
      var value = ${y}(0.0);
      if (tap < ${T}u && (mask${S}[load] & (1u << tap)) != 0u) {
        let offset = ${J};
        let index = ${k(S)?`inputPixel${S}(u32(base${S}[load] + offset))`:`u32(base${S}[load] + offset)`} * ${Q}u + channel;
        value = ${Ye(`input${S}[index]`,v)};
      }
      inputTile[${at("i",a)}] = value;
    }
    for (var i = localLinear; i < ${h*d*4}u; i += ${m}u) {
      let k = kBase + i / ${d*4}u;
      let outputBlock = workgroupId.y * ${d}u + (i % ${d*4}u) / 4u;
      var value = ${y}(0.0);
      if (k < ${T*Q}u && outputBlock < ${n}u) {
        let index = ${C} + (k * ${n}u + outputBlock) * 4u + i % 4u;
        value = ${Ye("weights[index]",w)};
      }
      weightTile[${gi("i",a)}] = value;
    }
    workgroupBarrier();
    ${xi(r,a)}
    workgroupBarrier();
  }`},P=(S,R)=>{let Q=R?4:9,T=R?2:3;return`
    let x${S} = i32(${R?"x":"x * 2u + phaseX"});
    let y${S} = i32(${R?"y":"y * 2u + phaseY"});
    base${S}[load] = y${S} * i32(params.source${S}Width) + x${S};
    var bits${S} = 0u;
    for (var tap = 0u; tap < ${Q}u; tap++) {
      let sx = x${S} + i32(tap % ${T}u) ${R?"+ i32(phaseX)":""} - 1;
      let sy = y${S} + i32(tap / ${T}u) ${R?"+ i32(phaseY)":""} - 1;
      if (valid && sx >= 0 && sy >= 0 && sx < i32(params.source${S}Width) && sy < i32(params.source${S}Height)) {
        bits${S} |= 1u << tap;
      }
    }
    mask${S}[load] = bits${S};`};return`${pe(r)}
struct Params {${$e(s)}
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  source0Width: u32, source0Height: u32, source1Width: u32, source1Height: u32,
}
@group(0) @binding(0) var<storage, ${X(s)}> input0: array<${v?"vec2<u32>":y}>;
@group(0) @binding(1) var<storage, ${X(s)}> input1: array<${v?"vec2<u32>":y}>;
@group(0) @binding(2) var<storage, read> weights: array<${w?"vec2<u32>":y}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${U(e)}>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> inputTile: array<${y}, ${Te(a).input}>;
var<workgroup> weightTile: array<${y}, ${Te(a).weights}>;

@compute @workgroup_size(${l}, ${c}, 1)
fn main(@builtin(local_invocation_id) localId: vec3<u32>, @builtin(workgroup_id) workgroupId: vec3<u32>) {
  let phase = workgroupId.z;
  let phaseX = phase & 1u;
  let phaseY = phase >> 1u;
  let phaseWidth = (params.outputWidth + 1u) / 2u;
  let localLinear = localId.y * ${l}u + localId.x;
  let outputBlock = workgroupId.y * ${d}u + localId.x;
  var acc: array<vec4<f32>, ${p}>;
  if (outputBlock < ${n}u) {
    for (var row = 0u; row < ${p}u; row++) { acc[row] = bias[outputBlock]; }
  }
  var base0: array<i32, ${g}>;
  var base1: array<i32, ${g}>;
  var mask0: array<u32, ${g}>;
  var mask1: array<u32, ${g}>;
  for (var load = 0u; load < ${g}u; load++) {
    let spatial = workgroupId.x * ${f}u +${E} (localLinear + load * ${m}u) / ${h}u;
    let x = spatial % phaseWidth;
    let y = spatial / phaseWidth;
    let valid = x * 2u + phaseX < params.outputWidth && y * 2u + phaseY < params.${$?"endRow":"outputHeight"};
    ${P(o,!0)}
    ${P(b,!1)}
  }
  ${I(o,!0)}
  ${I(b,!1)}
  if (outputBlock < ${n}u) {
    for (var row = 0u; row < ${p}u; row++) {
      let spatial = workgroupId.x * ${f}u +${E} localId.y * ${p}u + row;
      let x = (spatial % phaseWidth) * 2u + phaseX;
      let y = (spatial / phaseWidth) * 2u + phaseY;
      if (x < params.outputWidth && ${$?"y >= params.firstRow && y < params.endRow":"y < params.outputHeight"}) {
        outputData[(${ye(s,"y")} * params.outputWidth + x) * ${n}u + outputBlock] = ${oe(ue("acc[row]",t),e)};
      }
    }
  }
}
${A}`}function sn(r,e,t,i,o,n,a){let s=U(r),u=U(e),l=i[0]+i[1],c=(f,d)=>{let h=f===o;return`
      {
        let sourceX = ${h?"u32(inputX) / 2u":"u32(inputX)"};
        let sourceY = ${h?"u32(inputY) / 2u":"u32(inputY)"};
        let sourcePixelBase = (sourceY * params.source${f}Width + sourceX) * ${i[f]}u;
        for (var sourceBlock = 0u; sourceBlock < ${i[f]}u; sourceBlock++) {
          let inputBlock = ${d}u + sourceBlock;
          ${ot(`input${f}[sourcePixelBase + sourceBlock]`,`((((gid.z * 3u + ky) * 3u + kx) * ${l}u + inputBlock) * 4u)`,r)}
        }
      }
`},p=oe(ue("acc",t),e);return`${pe(r)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${X(a)}> input0: array<${s}>;
@group(0) @binding(1) var<storage, ${X(a)}> input1: array<${s}>;
@group(0) @binding(2) var<storage, read> weights: array<${s}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(5) var<uniform> params: Params;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${n}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.outputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.outputWidth)) { continue; }
      ${c(0,0)}
      ${c(1,i[0])}
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${n}u + gid.z;
  outputData[outputIndex] = ${p};
}
`}function un(r,e,t,i,o,n,a){let s=U(r),u=U(e),l=i[0]+i[1],c=100*l,p=64,f=oe(ue("acc",t),e),d=(h,m)=>`
      let sourceBlock = ${m};
      let sourceIndex =
        (${h===o?"u32(inputY) / 2u":"u32(inputY)"} * params.source${h}Width + ${h===o?"u32(inputX) / 2u":"u32(inputX)"}) *
        ${i[h]}u + sourceBlock;
      value = input${h}[sourceIndex];`;return`${pe(r)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${X(a)}> input0: array<${s}>;
@group(0) @binding(1) var<storage, ${X(a)}> input1: array<${s}>;
@group(0) @binding(2) var<storage, read> weights: array<${s}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputPatch: array<${s}, ${c}>;

@compute @workgroup_size(${8}, ${8}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * ${8}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${c}u;
    loadIndex += ${p}u
  ) {
    let patchPixel = loadIndex / ${l}u;
    let inputBlock = loadIndex % ${l}u;
    let patchX = patchPixel % ${10}u;
    let patchY = patchPixel / ${10}u;
    let inputX =
      i32(workgroupId.x * ${8}u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * ${8}u + patchY) - 1;
    var value = ${s}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.outputWidth) &&
      inputY >= 0 && inputY < i32(params.outputHeight)
    ) {
      if (inputBlock < ${i[0]}u) {
        ${d(0,"inputBlock")}
      } else {
        ${d(1,`inputBlock - ${i[0]}u`)}
      }
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * ${8}u + localId.x;
  let outputY =
    workgroupId.y * ${8}u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${n}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * ${10}u + localId.x + kx) *
        ${l}u;
      for (var inputBlock = 0u; inputBlock < ${l}u; inputBlock++) {
        ${ot("inputPatch[patchBase + inputBlock]",`((((outputBlock * 3u + ky) * 3u + kx) * ${l}u + inputBlock) * 4u)`,r)}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${n}u + outputBlock;
  outputData[outputIndex] = ${f};
}
`}var ge=16,de=8,st=ge+2,wt=8,$t=8,_i=$t/2;function vi(r,e){return st*(e+2)*(r+1)*8}function cn(r,e,t,i){let o=$t,n=_i,a=ge*t/4*n,s=st*(t+2),u=r+1,l=r/wt,c=[0,1,2,3],p=[0,1],f=["x","y","z","w"],d=p.flatMap(_=>c.map($=>`var acc${_}${$} = bias[outputBlock + ${_}u];`)).join(`
  `),h=p.flatMap(_=>c.map($=>`var partial${_}${$} = vec4<f16>(0.0h);`)).join(`
      `),m=c.map(_=>`let v${_} = halo[patchBase + ${(_%2+Math.floor(_/2)*st)*u}u];`).join(`
        `),g=p.map(_=>`let weightBase${_} = ((outputBlock + ${_}u) * ${9*r}u + tap * ${r}u + chunk * ${wt}u + b) * 4u;
        `+f.map(($,E)=>`let w${_}${E} = weights[weightBase${_} + ${E}u];
        `+c.map(k=>`partial${_}${k} = fma(w${_}${E}, vec4<f16>(v${k}.${$}), partial${_}${k});`).join(`
        `)).join(`
        `)).join(`
        `),y=p.flatMap(_=>c.map($=>`acc${_}${$} += vec4f(partial${_}${$});`)).join(`
      `),v=i?.rows!==void 0,w=_=>v?`${_}.y >= params.firstRow && ${_}.y < params.endRow`:`${_}.y < params.outputHeight`,x=v?` + vec2u(0u, ${e?"params.firstRow * 2u":"(params.firstRow & ~1u)"})`:"",b=e?`
  let position = origin / 2u;
  if (position.x < params.outputWidth && ${w("position")}) {
    let index = (${ye(i,"position.y")} * params.outputWidth + position.x) * ${o}u + outputBlock;
    let right = origin.x + 1u < params.inputWidth;
    let bottom = origin.y + 1u < params.inputHeight;
    ${p.map(_=>`outputData[index + ${_}u] = vec4<f16>(max(max(max(acc${_}0, vec4f(0.0)),
      select(vec4f(0.0), acc${_}1, right)), max(select(vec4f(0.0), acc${_}2, bottom),
      select(vec4f(0.0), acc${_}3, right && bottom))));`).join(`
    `)}
  }`:c.map(_=>`
  let position${_} = origin + vec2u(${_%2}u, ${Math.floor(_/2)}u);
  if (position${_}.x < params.outputWidth && ${w(`position${_}`)}) {
    let index = (${ye(i,`position${_}.y`)} * params.outputWidth + position${_}.x) * ${o}u + outputBlock;
    ${p.map($=>`outputData[index + ${$}u] = vec4<f16>(max(acc${$}${_}, vec4f(0.0)));`).join(`
    `)}
  }`).join("");return`enable f16;
struct Params {${$e(i)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
}
@group(0) @binding(0) var<storage, ${X(i)}> inputData: array<vec4<f16>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> outputData: array<vec4<f16>>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> halo: array<vec4<f16>, ${s*u}>;

@compute @workgroup_size(${ge/2}, ${t/2}, ${n})
fn main(
  @builtin(local_invocation_id) localId: vec3u,
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) groupId: vec3u,
) {
  let tile = groupId.xy * vec2u(${ge}u, ${t}u)${x};
  let localOrigin = localId.xy * 2u;
  let origin = tile + localOrigin;
  let outputBlock = localId.z * 2u;
  ${d}
  for (var i = localIndex; i < ${s*r}u; i += ${a}u) {
    let pixel = i / ${r}u;
    let channel = i % ${r}u;
    let xy = vec2i(tile + vec2u(pixel % ${st}u, pixel / ${st}u)) - vec2i(1);
    var value = vec4<f16>(0.0h);
    if (all(xy >= vec2i(0)) && xy.x < i32(params.inputWidth) && xy.y < i32(params.inputHeight)) {
      let offset = (${ke(i,"u32(xy.y)")} * params.inputWidth + u32(xy.x)) * ${r}u;
      value = inputData[offset + channel];
    }
    halo[pixel * ${u}u + channel] = value;
  }
  workgroupBarrier();
  for (var tap = 0u; tap < 9u; tap++) {
    let tapPosition = localOrigin + vec2u(tap % 3u, tap / 3u);
    let patchStart = (tapPosition.y * ${st}u + tapPosition.x) * ${u}u;
    for (var chunk = 0u; chunk < ${l}u; chunk++) {
      ${h}
      for (var b = 0u; b < ${wt}u; b++) {
        let patchBase = patchStart + chunk * ${wt}u + b;
        ${m}
        ${g}
      }
      ${y}
    }
  }
  ${b}
}
`}function ln(r,e,t){let i=$t,o=ge/2+2,n=de/2+2,a=st,s=de+2,u=ge*de/4*_i,l=[0,1,2,3],c=[0,1],p=["x","y","z","w"],f=r+1,d=e+1,h=v=>{let w=v?o:a,x=v?n:s,b=v?e:r,_=v?d:f,$=v?"up":"skip",E=v?"upHalo":"skipHalo";return`
      for (var i = localIndex; i < ${w*x*b}u; i += ${u}u) {
        let pixel = i / ${b}u;
        let block = i % ${b}u;
        let xy = vec2i(tile${v?" / 2u":""} + vec2u(pixel % ${w}u, pixel / ${w}u)) - vec2i(1);
        var v = vec4<f16>(0.0h);
        if (all(xy >= vec2i(0)) && xy.x < i32(params.${$}Width) && xy.y < i32(params.${$}Height)) {
          v = ${$}Input[(${ke(t,"u32(xy.y)",v?0:1)} * params.${$}Width + u32(xy.x)) * ${b}u + block];
        }
        ${E}[pixel * ${_}u + block] = v;
      }`},m=v=>{let w=v?e:r,x=(v?4:9)*w,b=4*e*i*4,_=v?0:Me*e*i*4,$=l.map(k=>{let A=k%2,I=Math.floor(k/2);return v?`let v${k} = upHalo[((localId.y + tap / 2u + ${I}u) * ${o}u + localId.x + tap % 2u + ${A}u) * ${d}u + channel];`:`let v${k} = skipHalo[((localId.y * 2u + tap / 3u + ${I}u) * ${a}u + localId.x * 2u + tap % 3u + ${A}u) * ${f}u + channel];`}).join(`
        `),E=c.map(k=>p.map((A,I)=>{let P=`weightBase${k}`,S=l.map(R=>{let Q=v?`weights[${P} + ${I+R*b}u]`:`w${k}${I}`;return`partial${k}${R} = fma(${Q}, vec4<f16>(v${R}.${A}), partial${k}${R});`}).join(`
        `);return v?S:`let w${k}${I} = weights[${P} + ${I}u];
        ${S}`}).join(`
        `)).join(`
        `);return`
      for (var kBase = 0u; kBase < ${x}u; kBase += ${8}u) {
        ${c.flatMap(k=>l.map(A=>`var partial${k}${A} = vec4<f16>(0.0h);`)).join(`
        `)}
        for (var k = kBase; k < min(kBase + ${8}u, ${x}u); k++) {
          let tap = k / ${w}u;
          let channel = k % ${w}u;
          ${$}
          let weightBase0 = (k * ${i}u + outputBlock) * 4u + ${_}u;
          let weightBase1 = weightBase0 + 4u;
          ${E}
        }
        ${c.flatMap(k=>l.map(A=>`acc${k}${A} += vec4f(partial${k}${A});`)).join(`
        `)}
      }`},g=t?.rows!==void 0,y=l.map(v=>`
    let p${v} = xy + vec2u(${v%2}u, ${Math.floor(v/2)}u);
    if (p${v}.x < params.outputWidth && ${g?`p${v}.y >= params.firstRow && p${v}.y < params.endRow`:`p${v}.y < params.outputHeight`}) {
      let dst = (${ye(t,`p${v}.y`)} * params.outputWidth + p${v}.x) * ${i}u + outputBlock;
      ${c.map(w=>`outData[dst + ${w}u] = vec4<f16>(max(acc${w}${v}, vec4f(0.0)));`).join(`
      `)}
    }`).join("");return`enable f16;
struct Params {${$e(t)}
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  upWidth: u32, upHeight: u32, skipWidth: u32, skipHeight: u32,
}
@group(0) @binding(0) var<storage, ${X(t)}> upInput: array<vec4<f16>>;
@group(0) @binding(1) var<storage, ${X(t)}> skipInput: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(3) var<storage, read> bias: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> outData: array<vec4<f16>>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> upHalo: array<vec4<f16>, ${o*n*d}>;
var<workgroup> skipHalo: array<vec4<f16>, ${a*s*f}>;
@compute @workgroup_size(${ge/2}, ${de/2}, ${i/2})
fn main(@builtin(local_invocation_id) localId: vec3u, @builtin(local_invocation_index) localIndex: u32,
        @builtin(workgroup_id) groupId: vec3u) {
  let tile = groupId.xy * vec2u(${ge}u, ${de}u)${g?" + vec2u(0u, (params.firstRow & ~1u))":""};
  let xy = tile + localId.xy * 2u;
  let outputBlock = 2u * localId.z;
  ${h(!0)}
  ${h(!1)}
  workgroupBarrier();
  ${c.flatMap(v=>l.map(w=>`var acc${v}${w} = bias[outputBlock + ${v}u];`)).join(`
  `)}
  ${m(!0)}
  ${m(!1)}
  ${y}
}`}var hs="chromium-experimental-subgroup-matrix",ms="wgpu-cooperative-matrix",ut=32,ct=8,Ve=4,pn=1024;function yi(r,e="f32"){let t=r.features.has(hs)?"tint":r.features.has(ms)?"naga":void 0;if(!t||!r.features.has("subgroups"))return;let i=r.adapterInfo,o=i?.subgroupMaxSize??0;if(!i||!o||i.subgroupMinSize!==o)return;let n=e==="f16"?[["f16","f16"],["f16","f32"],["f32","f32"]]:[["f16","f32"],["f32","f32"],["f16","f16"]],a=r.features.has("shader-f16");for(let[s,u]of n)if(!(!a&&(s==="f16"||u==="f16"))){for(let l of[8,16])if(i.subgroupMatrixConfigs?.find(p=>p.componentType===s&&p.resultComponentType===u&&p.M===l&&p.N===l&&p.K===l))return{componentType:s,resultType:u,size:l,subgroupSize:o,dialect:t}}}function dn(r,e){return e.outputFragments??2}function fn(r,e,t,i){let o=r.componentType==="f16"?2:4,n=r.resultType==="f16"?2:4,a=r.size,s=(ct+2)*(ut+2)*a,u=t?16:9;return o*(i?2:1)*(s+u*a*a*e)+n*Ve*ut*a}function hn(r){let e=r.size,t=r.dialect==="naga",i=(n,a,s)=>t?`coop_mat${e}x${e}<${n}, ${s}>`:`subgroup_matrix_${a}<${n}, ${e}, ${e}>`,o=i(r.resultType,"result","C");return{left:i(r.componentType,"left","A"),right:i(r.componentType,"right","B"),result:o,load:(n,a,s,u)=>t?`coopLoadT<${n}>(&${a}[${s}], ${u})`:`subgroupMatrixLoad<${n}, row_major>(&${a}, ${s}, ${u})`,store:(n,a,s,u)=>t?`coopStoreT(${s}, &${n}[${a}], ${u});`:`subgroupMatrixStore<row_major>(&${n}, ${a}, ${s}, ${u});`,multiplyAdd:t?"coopMultiplyAdd":"subgroupMatrixMultiplyAccumulate",declare:n=>t?`var ${n}: ${o};`:`var ${n} = ${o}();`,extensions:t?"enable wgpu_cooperative_matrix;":`enable subgroups;
enable chromium_experimental_subgroup_matrix;
diagnostic(off, chromium_experimental.subgroup_matrix_uniformity);`}}function kr(r,e,t,i,o,n,a){let s=(h,m,g)=>`{
        let staged = vec4<${n}>(${m});
        let base = ${g} + i * 4u;
        ${h.array}[base] = staged.x;
        ${h.array}[base + 1u] = staged.y;
        ${h.array}[base + 2u] = staged.z;
        ${h.array}[base + 3u] = staged.w;
      }`,u=h=>e.map(m=>`
    for (var batch = 0u; batch < ${Math.ceil(m.vectors/i)}u; batch++) {
      let i = localIndex + batch * ${i}u;
      if (i < ${m.vectors}u) {
        var value = ${o}(0.0);
        ${m.read}
        ${s(m,"value",h(m))}
      }
    }`).join(""),l=h=>e.map(m=>`let ${m.array}Base = ${h} * ${(m.stride??m.vectors)*4}u;`).join(`
    `);if(!a||r<2)return`
  for (var chunk = 0u; chunk < ${r}u; chunk++) {
    let stageChunk = chunk;
    ${l("0u")}
    ${u(h=>`${h.array}Base`)}
    workgroupBarrier();
    ${t}
    workgroupBarrier();
  }`;let c=e.map(h=>Math.ceil(h.vectors/i)),p=e.map((h,m)=>Array.from({length:c[m]},(g,y)=>`
      {
        let i = localIndex + ${y*i}u;
        var value = ${o}(0.0);
        if (i < ${h.vectors}u) {
          ${h.read}
        }
        prefetch${m}_${y} = value;
      }`).join("")).join(""),f=e.map((h,m)=>Array.from({length:c[m]},(g,y)=>`var prefetch${m}_${y} = ${o}(0.0);`).join(`
    `)).join(`
    `),d=e.map((h,m)=>Array.from({length:c[m]},(g,y)=>`
      {
        let i = localIndex + ${y*i}u;
        if (i < ${h.vectors}u) ${s(h,`prefetch${m}_${y}`,`next * ${(h.stride??h.vectors)*4}u`)}
      }`).join("")).join("");return`
  {
    let stageChunk = 0u;
    ${u(()=>"0u")}
  }
  workgroupBarrier();
  for (var chunk = 0u; chunk < ${r}u; chunk++) {
    let buffer = chunk & 1u;
    let next = 1u - buffer;
    ${l("buffer")}
    ${f}
    if (chunk + 1u < ${r}u) {
      let stageChunk = chunk + 1u;
      ${p}
    }
    ${t}
    if (chunk + 1u < ${r}u) {
      ${d}
    }
    workgroupBarrier();
  }`}function mn(r,e){return r.dialect==="naga"?Array.from({length:9},(t,i)=>`{ let tap = ${i}u; ${e} }`).join(`
`):`for (var tap = 0u; tap < 9u; tap++) { ${e} }`}function gn(r,e,t,i,o,n,a,s,u,l=!1,c){let p=n.size,f=n.componentType,d=n.resultType,h=ut,m=h+2,g=ct+2,y=s?2:1,v=p/4,w=Math.ceil(i/v),x=a*p,b=h/p,_=Ve*n.subgroupSize,$=U(r),E=U(e),{left:k,right:A,load:I,store:P,multiplyAdd:S,declare:R,extensions:Q}=hn(n),T=[];for(let O=0;O<2;O++)for(let F=0;F<b;F++)for(let N=0;N<a;N++)T.push(`acc${O}_${F}_${N}`);let C=T.map(R).join(`
  `),J=Array.from({length:a},(O,F)=>`let b${F} = ${I(A,"weightTile",`weightTileBase + tap * ${p*x}u + ${F*p}u`,`${x}u`)};`).join(`
      `),B=[];for(let O=0;O<2;O++)for(let F=0;F<b;F++)B.push(`{
        let a = ${I(k,"inputTile",`inputTileBase + ((rowBase + ${O}u + ky) * ${m}u + ${F*p}u + kx) * ${p}u`,`${p}u`)};
        ${Array.from({length:a},(N,Y)=>`acc${O}_${F}_${Y} = ${S}(a, b${Y}, acc${O}_${F}_${Y});`).join(`
        `)}
      }`);let ee=`let ky = tap / 3u;
      let kx = tap % 3u;
      ${J}
      ${B.join(`
      `)}`,be=mn(n,ee),ie=[];if(l)for(let O=0;O<a;O++)ie.push(`{
    var pooled = vec4<f32>(-3.402823e38);
    let pixel = lane / ${v}u;
    let outputBlock = blockBase + ${O*v}u + lane % ${v}u;
    ${Array.from({length:2},(F,N)=>`
    ${Array.from({length:b},(Y,ve)=>P("resultTile",`resultBase + ${ve*p*p}u`,`acc${N}_${ve}_${O}`,`${p}u`)).join(`
    `)}
    workgroupBarrier();
    {
      let base = resultBase + pixel * ${p*2}u + (lane % ${v}u) * 4u;
      let first = vec4<f32>(resultTile[base], resultTile[base + 1u], resultTile[base + 2u], resultTile[base + 3u]);
      let second = vec4<f32>(resultTile[base + ${p}u], resultTile[base + ${p+1}u], resultTile[base + ${p+2}u], resultTile[base + ${p+3}u]);
      if (tileY + rowBase + ${N}u < params.inputHeight) {
        pooled = max(pooled, first);
        if (tileX + pixel * 2u + 1u < params.inputWidth) { pooled = max(pooled, second); }
      }
    }
    workgroupBarrier();`).join(`
    `)}
    let outputX = tileX / 2u + pixel;
    let outputY = (tileY + rowBase) / 2u;
    if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${o}u) {
      let acc = pooled + bias[outputBlock];
      outputData[(outputY * params.outputWidth + outputX) * ${o}u + outputBlock] = ${oe(ue("acc",t),e)};
    }
  }`);else for(let O=0;O<2;O++)for(let F=0;F<a;F++)ie.push(`{
    ${Array.from({length:b},(N,Y)=>P("resultTile",`resultBase + ${Y*p*p}u`,`acc${O}_${Y}_${F}`,`${p}u`)).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + rowBase + ${O}u;
    for (var e = lane; e < ${h*v}u; e += ${n.subgroupSize}u) {
      let pixel = e / ${v}u;
      let outputX = tileX + pixel;
      let outputBlock = blockBase + ${F*v}u + e % ${v}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${o}u) {
        let base = resultBase + pixel * ${p}u + (e % ${v}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${o}u + outputBlock] = ${oe(ue("acc",t),e)};
      }
    }
    workgroupBarrier();
  }`);let Ie=u?(()=>{let[O,F]=u.sourceBlocks,N=Y=>Y===u.upsampledSource?`min(u32(inputY) / 2u, params.source${Y}Height - 1u) * params.source${Y}Width + min(u32(inputX) / 2u, params.source${Y}Width - 1u)`:`u32(inputY) * params.source${Y}Width + u32(inputX)`;return`if (block < ${O}u) {
          value = input0[(${N(0)}) * ${O}u + block];
        } else {
          value = input1[(${N(1)}) * ${F}u + block - ${O}u];
        }`})():`value = inputData[(u32(inputY) * params.inputWidth + u32(inputX)) * ${i}u + block];`,Ue=u?`struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${X(c)}> input0: array<${$}>;
@group(0) @binding(1) var<storage, ${X(c)}> input1: array<${$}>;
@group(0) @binding(2) var<storage, read> weights: array<${$}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${E}>;
@group(0) @binding(5) var<uniform> params: Params;`:`struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${X(c)}> inputData: array<${$}>;
@group(0) @binding(1) var<storage, read> weights: array<${$}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${E}>;
@group(0) @binding(4) var<uniform> params: Params;`,Qe=u?"params.outputWidth":"params.inputWidth",Ze=u?"params.outputHeight":"params.inputHeight";return`${r==="fp16"||e==="fp16"||f==="f16"||d==="f16"?`enable f16;
`:""}${Q}
${Ue}

var<workgroup> inputTile: array<${f}, ${y*g*m*p}>;
var<workgroup> weightTile: array<${f}, ${y*9*p*x}>;
var<workgroup> resultTile: array<${d}, ${Ve*h*p}>;

@compute @workgroup_size(${_})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * ${h}u;
  let tileY = workgroupId.y * ${ct}u;
  let blockBase = workgroupId.z * ${x/4}u;
  let rowBase = subgroup * 2u;
  let resultBase = subgroup * ${h*p}u;
  ${C}

  ${kr(w,[{array:"inputTile",vectors:g*m*v,read:`let pixel = i / ${v}u;
      let block = stageChunk * ${v}u + i % ${v}u;
      let inputX = i32(tileX + pixel % ${m}u) - 1;
      let inputY = i32(tileY + pixel / ${m}u) - 1;
      if (block < ${i}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(${Qe}) && inputY < i32(${Ze})) {
        ${Ie}
      }`},{array:"weightTile",vectors:9*p*x/4,read:`let quad = i % ${x/4}u;
      let row = i / ${x/4}u;
      let tap = row / ${p}u;
      let inputChannel = stageChunk * ${p}u + row % ${p}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${i*4}u && outputBlock < ${o}u) {
        value = weights[((tap * ${i}u + inputChannel / 4u) * ${o}u + outputBlock) * 4u + inputChannel % 4u];
      }`}],be,_,$,f,s)}

  ${ie.join(`
  `)}
}
`}function xn(r,e,t,i,o,n,a,s,u,l){let c=o.size,p=u?2:1,f=o.componentType,d=o.resultType,h=ut,m=ct,g=h+2,y=m+2,v=h/2+2,w=m/2+2,x=c/4,b=a[s],_=a[1-s],$=Math.ceil(b/x),E=Math.ceil(_/x),k=n*c,A=m/2,I=h/2/c,P=Ve*o.subgroupSize,S=U(r),R=U(e),{left:Q,right:T,load:C,store:J,multiplyAdd:B,declare:ee,extensions:be}=hn(o),ie=(G,V,te)=>`acc${G}_${V}_${te}`,Ie=[];for(let G=0;G<A;G++)for(let V=0;V<I;V++)for(let te=0;te<n;te++)Ie.push(ee(ie(G,V,te)));let Ue=(G,V)=>{let te=[];for(let Ce=0;Ce<A;Ce++)for(let Ut=0;Ut<I;Ut++)te.push(`{
        let a = ${C(Q,"inputTile",`inputTileBase + ${G(Ce,Ut)}`,V)};
        ${Array.from({length:n},(vu,Ki)=>`${ie(Ce,Ut,Ki)} = ${B}(a, b${Ki}, ${ie(Ce,Ut,Ki)});`).join(`
        `)}
      }`);return te.join(`
      `)},Qe=G=>Array.from({length:n},(V,te)=>`let b${te} = ${C(T,"weightTile",`weightTileBase + ${G} * ${c*k}u + ${te*c}u`,`${k}u`)};`).join(`
      `),Ze=(G,V,te)=>`(${te} * params.source${G}Width + ${V}) * ${a[G]}u`,le=Math.max(y*g,w*v)*x,O=Me*c*k/4,F=(G,V,te)=>({array:"weightTile",vectors:G*c*k/4,stride:O,read:`let quad = i % ${k/4}u;
      let row = i / ${k/4}u;
      let matrix = row / ${c}u;
      let inputChannel = stageChunk * ${c}u + row % ${c}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${V*4}u && outputBlock < ${i}u) {
        value = weights[${te}u + ((matrix * ${V}u + inputChannel / 4u) * ${i}u + outputBlock) * 4u + inputChannel % 4u];
      }`}),N=(G,V,te)=>({array:"inputTile",vectors:G*V*x,stride:le,read:`let pixel = i / ${x}u;
      let block = stageChunk * ${x}u + i % ${x}u;
      ${te}`}),Y=`let inputX = i32(tileX / 2u + pixel % ${v}u) - 1;
      let inputY = i32(tileY / 2u + pixel / ${v}u) - 1;
      if (block < ${b}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.source${s}Width) && inputY < i32(params.source${s}Height)) {
        value = input${s}[${Ze(s,"u32(inputX)","u32(inputY)")} + block];
      }`,ve=1-s,Le=`let inputX = i32(tileX + pixel % ${g}u) - 1;
      let inputY = i32(tileY + pixel / ${g}u) - 1;
      if (block < ${_}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.outputWidth) && inputY < i32(params.outputHeight)) {
        value = input${ve}[${Ze(ve,"u32(inputX)","u32(inputY)")} + block];
      }`,Dt=[];for(let G=0;G<2;G++)for(let V=0;V<2;V++)Dt.push(`{
      let matrix = phase * 4u + ${G*2+V}u;
      let offsetY = select(${Vt[0][G]+1}u, ${Vt[1][G]+1}u, phaseY == 1u);
      let offsetX = select(${Vt[0][V]+1}u, ${Vt[1][V]+1}u, phaseX == 1u);
      ${Qe("matrix")}
      ${Ue((te,Ce)=>`((${te}u + offsetY) * ${v}u + ${Ce*c}u + offsetX) * ${c}u`,`${c}u`)}
    }`);let qa=`let ky = tap / 3u;
      let kx = tap % 3u;
      ${Qe("tap")}
      ${Ue((G,V)=>`((phaseY + ${G*2}u + ky) * ${g}u + phaseX + kx + ${V*c*2}u) * ${c}u`,`${c*2}u`)}`,Ka=mn(o,qa),lo=[];for(let G=0;G<A;G++)for(let V=0;V<n;V++)lo.push(`{
    ${Array.from({length:I},(te,Ce)=>J("resultTile",`resultBase + ${Ce*c*c}u`,ie(G,Ce,V),`${c}u`)).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + phaseY + ${G*2}u;
    for (var e = lane; e < ${h/2*x}u; e += ${o.subgroupSize}u) {
      let pixel = e / ${x}u;
      let outputX = tileX + phaseX + pixel * 2u;
      let outputBlock = blockBase + ${V*x}u + e % ${x}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${i}u) {
        let base = resultBase + pixel * ${c}u + (e % ${x}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${i}u + outputBlock] = ${oe(ue("acc",t),e)};
      }
    }
    workgroupBarrier();
  }`);return`${r==="fp16"||e==="fp16"||f==="f16"||d==="f16"?`enable f16;
`:""}${be}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${X(l)}> input0: array<${S}>;
@group(0) @binding(1) var<storage, ${X(l)}> input1: array<${S}>;
@group(0) @binding(2) var<storage, read> weights: array<${S}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${R}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${f}, ${p*le*4}>;
var<workgroup> weightTile: array<${f}, ${p*O*4}>;
var<workgroup> resultTile: array<${d}, ${Ve*(h/2)*c}>;

@compute @workgroup_size(${P})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * ${h}u;
  let tileY = workgroupId.y * ${m}u;
  let blockBase = workgroupId.z * ${k/4}u;
  let phase = subgroup;
  let phaseY = subgroup >> 1u;
  let phaseX = subgroup & 1u;
  let resultBase = subgroup * ${h/2*c}u;
  ${Ie.join(`
  `)}

  ${kr($,[N(w,v,Y),F(Me,b,0)],Dt.join(`
    `),P,S,f,u)}

  ${kr(E,[N(y,g,Le),F(9,_,Me*b*i*4)],Ka,P,S,f,u)}

  ${lo.join(`
  `)}
}
`}function Tr(r,e="auto"){let t=r.features.has("shader-f16");if(e==="fp16"&&!t)throw new Error("OIDN FP16 was requested but the OIDNGPUDevice does not have shader-f16 enabled");return e==="auto"?t?"fp16":"fp32":e}var bi=class{_device;precision;kernelSetting;gemm;maxSpatialInputBlocks;subgroupsAvailable;subgroupMatrix;subgroupMatrixOutputFragments;subgroupMatrixSubPixel;subgroupMatrixDoubleBuffer;model;subPixelDecoders=new Map;_subgroupMatrixFixedFragments;_quadConvEnabled;_quadConvLayers=new Set;_gemmByOutputBlocks=new Map;constructor(e,t,i,o){this._device=e,this.precision=Tr(e,i.precision??"auto"),this.kernelSetting=i.kernel??"auto";let n=i.gemm?.workgroupSize??[8,8];if(this.gemm=Object.freeze({tilePolicy:i.gemm?.tilePolicy??(i.gemm?.workgroupSize?"fixed":"output-aligned"),decoderLoad:i.gemm?.decoderLoad??"per-load",decoderSubPixel:i.gemm?.decoderSubPixel??this.precision==="fp16",unrollRows:i.gemm?.unrollRows??!1,poolLayout:i.gemm?.poolLayout??"channels",sharedLayout:i.gemm?.sharedLayout??(this.precision==="fp16"?"padded-input":"padded"),accumulationOrder:i.gemm?.accumulationOrder??"k-major",finalLayer:i.gemm?.finalLayer??"shared-auto",loadMode:i.gemm?.loadMode??"native",addressMode:i.gemm?.addressMode??"incremental",weightLayout:i.gemm?.weightLayout??"k-major",rowsPerThread:i.gemm?.rowsPerThread??8,workgroupSize:Object.freeze([n[0],n[1]])}),!["fixed","output-aligned"].includes(this.gemm.tilePolicy))throw new Error(`Unsupported GEMM tile policy: ${this.gemm.tilePolicy}`);if(!["per-load","source-first"].includes(this.gemm.decoderLoad))throw new Error(`Unsupported GEMM decoder load: ${this.gemm.decoderLoad}`);if(!["spatial","channels"].includes(this.gemm.poolLayout))throw new Error(`Unsupported GEMM pool layout: ${this.gemm.poolLayout}`);if(!["linear","padded","padded-input","padded-weights"].includes(this.gemm.sharedLayout))throw new Error(`Unsupported GEMM shared layout: ${this.gemm.sharedLayout}`);if(!["k-major","row-major"].includes(this.gemm.accumulationOrder))throw new Error(`Unsupported GEMM accumulation order: ${this.gemm.accumulationOrder}`);if(!["direct","shared-input","shared-input-weights","shared-auto"].includes(this.gemm.finalLayer))throw new Error(`Unsupported GEMM final layer: ${this.gemm.finalLayer}`);if(!["native","packed-weights","packed-all"].includes(this.gemm.loadMode))throw new Error(`Unsupported GEMM load mode: ${this.gemm.loadMode}`);if(!["analytic","incremental","base-offset"].includes(this.gemm.addressMode))throw new Error(`Unsupported GEMM address mode: ${this.gemm.addressMode}`);if(!["output-major","k-major"].includes(this.gemm.weightLayout))throw new Error(`Unsupported GEMM weight layout: ${this.gemm.weightLayout}`);let a=ce(this.gemm),s=(Te(this.gemm).input+Te(this.gemm).weights)*4*(this.precision==="fp16"?2:4);if(![2,4,8].includes(a.rowsPerThread)||![4,8,16].includes(a.workgroupX)||![4,8].includes(a.workgroupY)||n.length!==2||a.workgroupX>e.limits.maxComputeWorkgroupSizeX||a.workgroupY>e.limits.maxComputeWorkgroupSizeY||a.workgroupX*a.workgroupY>e.limits.maxComputeInvocationsPerWorkgroup||s>e.limits.maxComputeWorkgroupStorageSize)throw new Error("Unsupported GEMM tile configuration for this OIDNGPUDevice");this.subgroupsAvailable=e.features.has("subgroups");let u=e.limits;this._quadConvEnabled=o&&this.kernelSetting==="auto"&&!i.gemm&&this.precision==="fp16"&&this.subgroupsAvailable&&t.spec.family==="oidn-unet-small"&&u.maxComputeWorkgroupSizeX>=ge/2&&u.maxComputeWorkgroupSizeY>=de/2&&u.maxComputeInvocationsPerWorkgroup>=ge*de/4*_i&&u.maxComputeWorkgroupStorageSize>=vi(wt,de);let l=i.subgroupMatrix??{},c=this.kernelSetting==="subgroup-matrix"?yi(e,l.accumulation):void 0;this.subgroupMatrixOutputFragments=c?dn(c,l):0,this.subgroupMatrixSubPixel=l.subPixel??!0,this._subgroupMatrixFixedFragments=l.outputFragments!==void 0;let p=d=>c!==void 0&&fn(c,this.subgroupMatrixOutputFragments,this.subgroupMatrixSubPixel,d)<=e.limits.maxComputeWorkgroupStorageSize;if(c&&l.outputFragments===void 0&&!p(!1)&&(this.subgroupMatrixOutputFragments=1),this.subgroupMatrixDoubleBuffer=(l.doubleBuffer??!1)&&p(!0),c&&Ve*c.subgroupSize<=e.limits.maxComputeInvocationsPerWorkgroup&&Ve*c.subgroupSize<=e.limits.maxComputeWorkgroupSizeX&&p(this.subgroupMatrixDoubleBuffer)&&(this.subgroupMatrix=c),this.maxSpatialInputBlocks=this.precision==="fp16"&&e.limits.maxComputeInvocationsPerWorkgroup>=64&&e.limits.maxComputeWorkgroupSizeX>=8&&e.limits.maxComputeWorkgroupSizeY>=8?Math.floor(e.limits.maxComputeWorkgroupStorageSize/(400*2)):0,t.inputChannels%3!==0||t.inputChannels<3||t.inputChannels>9)throw new Error(`Native OIDN expects 3, 6, or 9 input channels, got ${t.inputChannels}`);this.model={spec:t.spec,inputChannels:t.inputChannels,outputChannels:t.outputChannels,channelsByValue:new Map(t.channelsByValue),convChannels:new Map(t.convChannels)};let f=He(this.model,{fuseConvPool:!1});if(this._quadConvEnabled)for(let d of f.nodes){if(d.op!=="conv2d"||d.activation!=="relu"||d.id===this.model.spec.output)continue;let{inputChannels:h,outputChannels:m}=this.model.convChannels.get(d.id);if(m!==$t*4||u.maxComputeWorkgroupStorageSize<vi(D(h),de/2))continue;((d.id==="enc_conv1"||d.id==="enc_conv2"||d.id==="enc_conv3"||d.id==="enc_conv4")&&h===32||d.id==="dec_conv1b"&&(h===32||h===64)||d.id==="dec_conv2b"&&h===64)&&this._quadConvLayers.add(d.id)}for(let d of f.nodes){if(d.op==="fusedUpsampleConcatConv2d"){let h=this.subPixelDecoder(d);h&&this.subPixelDecoders.set(d.conv.id,h)}if(d.op!=="conv2d"&&d.op!=="maxPool2d"&&d.op!=="fusedUpsampleConcatConv2d")throw new Error(`Native OIDN descriptor ${t.spec.id} leaves unsupported ${d.op} node ${d.id} after graph optimization`)}}isQuadLayer(e){return this._quadConvLayers.has(e)}pipelineSpec(e,t,i=this.subgroupMatrixOutputFragments,o){let n=this._kernelSpec(e,t,i,o);if(o?.rows&&!n.rowTile)throw new Error(`Unsupported layered kernel ${n.key}`);return o?{...n,key:mi(o)+n.key}:n}_kernelSpec(e,t,i,o){let n=o?.rows!==void 0;if(e.op==="conv2d"){let a=t?"fp32":this.precision,s=D(this.model.convChannels.get(e.id).inputChannels),u=D(this.model.convChannels.get(e.id).outputChannels),l=this._gemmForOutput(u),c=this.selectConvKernel(s,t,e.id),p=l.finalLayer==="shared-input-weights"||l.finalLayer==="shared-auto"&&yr(this.precision,s,!0)<=this._device.limits.maxComputeWorkgroupStorageSize;return c!=="subgroup-matrix"&&t&&this.model.convChannels.get(e.id).outputChannels===3&&(this.kernelSetting==="auto"||this.kernelSetting==="implicit-gemm"||this.kernelSetting==="subgroup-matrix")&&l.finalLayer!=="direct"&&this._device.limits.maxComputeWorkgroupSizeX>=8&&this._device.limits.maxComputeWorkgroupSizeY>=8&&this._device.limits.maxComputeInvocationsPerWorkgroup>=64&&yr(this.precision,s,p)<=this._device.limits.maxComputeWorkgroupStorageSize?{key:`conv-final-rgb/${this.precision}/${e.activation}/in${s}/weights-${p?"shared":"storage"}`,kernel:"direct",code:Ko(this.precision,e.activation,s,p,o),rowTile:n?{kind:"rgb",width:8,height:8}:void 0}:this._quadConvLayers.has(e.id)?this._quadPipelineSpec(s,!1,o):c==="subgroup-matrix"?this._subgroupMatrixSpec(`conv/${e.activation}/in${s}/out${u}`,a,e.activation,s,u,i,void 0,!1,o):{key:`conv-${c}/${this.precision}/${a}/${e.activation}/in${s}/out${u}`+(c==="implicit-gemm"?`/address-${l.addressMode}/weights-${l.weightLayout}-v1/tile-${l.workgroupSize.join("x")}-r${l.rowsPerThread}/loads-${l.loadMode}/shared-${l.sharedLayout}/acc-${l.accumulationOrder}/unroll-${Number(l.unrollRows)}`:""),kernel:c,code:c==="implicit-gemm"?on(this.precision,a,e.activation,s,u,l,o):c==="spatial"?en(this.precision,a,e.activation,s,u,o):c==="subgroup"?Jo(this.precision,a,e.activation,s,u,o):Zo(this.precision,a,e.activation,s,u,o),rowTile:n&&c==="implicit-gemm"?{kind:"gemm",width:ce(l).tileM,height:1}:void 0}}if(e.op==="maxPool2d"){let a=D(this.model.channelsByValue.get(e.id)),s=this._coalescedPool();return{key:`max-pool/${this.precision}/out${a}/${s?"channels":"spatial"}`,kernel:"direct",code:rn(this.precision,a,s,o),rowTile:n?{kind:"pool",width:8,height:8}:void 0}}if(e.op==="fusedConvReluMaxPool2d"){let a=D(this.model.convChannels.get(e.conv.id).inputChannels),s=D(this.model.convChannels.get(e.conv.id).outputChannels);return this._quadConvLayers.has(e.conv.id)?this._quadPipelineSpec(a,!0,o):this._matrixPool()?this._subgroupMatrixSpec(`conv-pool/${e.conv.activation}/in${a}/out${s}`,this.precision,e.conv.activation,a,s,i,void 0,!0,o):{key:`conv-pool/${this.precision}/${e.conv.activation}/in${a}/out${s}`,kernel:"direct",code:tn(this.precision,e.conv.activation,a,s,o)}}if(e.op==="fusedUpsampleConcatConv2d"){if(e.inputs.length!==2)throw new Error(`Native fused decoder ${e.id} requires two inputs`);let a=e.inputs.map(g=>D(this.model.channelsByValue.get(g.value))),s=e.inputs.findIndex(g=>g.upsample);if(s!==0&&s!==1)throw new Error(`Native fused decoder ${e.id} has no upsample input`);let u=a[0]+a[1],l=t?"fp32":this.precision,c=this.selectConvKernel(u,t),p=c==="subgroup"?"direct":c,f=D(this.model.convChannels.get(e.conv.id).outputChannels);if(this._quadConvEnabled&&e.id==="dec_conv1a"&&e.conv.activation==="relu"&&s===0&&a[0]===8&&a[1]<=3&&f===$t&&this.subPixelDecoder(e))return{key:`decoder-spatial-quad/in${a.join("+")}`,kernel:"spatial",quad:!0,code:ln(a[1],a[0],o),rowTile:n?{kind:"quad-decoder",width:ge,height:de}:void 0};if(p==="subgroup-matrix"&&this.subPixelDecoder(e)){let g=this.subgroupMatrix;return{key:`subgroup-matrix-subpixel/${this.precision}/${l}/${g.dialect}/${g.componentType}-${g.resultType}-${g.size}-sg${g.subgroupSize}/n${i}${this.subgroupMatrixDoubleBuffer?"-db":""}/${e.conv.activation}/${a.join("+")}/out${f}/up${s}`,kernel:"subgroup-matrix",code:xn(this.precision,l,e.conv.activation,f,g,i,a,s,this.subgroupMatrixDoubleBuffer,o)}}if(p==="subgroup-matrix")return this._subgroupMatrixSpec(`decoder/${e.conv.activation}/${a.join("+")}/out${f}/up${s}`,l,e.conv.activation,u,f,i,{sourceBlocks:a,upsampledSource:s},!1,o);let d=this._gemmForOutput(f),h=p==="implicit-gemm"&&this.subPixelDecoder(e)!==void 0;return{key:`decoder-${p}${h?"-subpixel":""}/${this.precision}/${l}/${e.conv.activation}/${a.join("+")}/out${f}/up${s}`+(p==="implicit-gemm"?`/address-${d.addressMode}/weights-${d.weightLayout}-v1/tile-${d.workgroupSize.join("x")}-r${d.rowsPerThread}/loads-${d.loadMode}/shared-${d.sharedLayout}/acc-${d.accumulationOrder}/unroll-${Number(d.unrollRows)}/decoder-${d.decoderLoad}`:""),kernel:p,code:p==="implicit-gemm"?(h?an:nn)(this.precision,l,e.conv.activation,a,s,f,d,o):p==="spatial"?un(this.precision,l,e.conv.activation,a,s,f,o):sn(this.precision,l,e.conv.activation,a,s,f,o),rowTile:n&&h?{kind:"subpixel",width:ce(d).tileM,height:1}:void 0}}throw new Error(`Native OIDN does not implement unfused ${e.op} node ${e.id}`)}subPixelDecoder(e){if(e.id===this.model.spec.output||e.inputs.length!==2)return;let t=this.selectConvKernel(D(this.model.convChannels.get(e.conv.id).inputChannels),!1);if(!(t==="subgroup-matrix"&&this.subgroupMatrixSubPixel)&&!(t==="implicit-gemm"&&this.gemm.decoderSubPixel&&this.gemm.weightLayout==="k-major"))return;let i=e.inputs[0].upsample?0:e.inputs[1].upsample?1:-1;if(i!==-1)return{sourceBlocks:e.inputs.map(o=>D(this.model.channelsByValue.get(o.value))),upsampledSource:i}}_subgroupMatrixSpec(e,t,i,o,n,a,s,u=!1,l){let c=this.subgroupMatrix;return{key:`subgroup-matrix/${this.precision}/${t}/${c.dialect}/${c.componentType}-${c.resultType}-${c.size}-sg${c.subgroupSize}/n${a}${this.subgroupMatrixDoubleBuffer?"-db":""}/${e}`,kernel:"subgroup-matrix",code:gn(this.precision,t,i,o,n,c,a,this.subgroupMatrixDoubleBuffer,s,u,l)}}fragmentsFor(e){let t=Math.min(this.subgroupMatrixOutputFragments,Math.ceil(D(e.channels)*4/this.subgroupMatrix.size));return this._subgroupMatrixFixedFragments||t===1?t:Math.ceil(e.width/ut)*Math.ceil(e.height/ct)*Math.ceil(D(e.channels)*4/(t*this.subgroupMatrix.size))<pn?1:t}_gemmForOutput(e){if(this.gemm.tilePolicy!=="output-aligned"||this.gemm.workgroupSize[0]!==8||e<=0||e%16!==0)return this.gemm;let t=this._gemmByOutputBlocks.get(e);if(t)return t;let i=Object.freeze({...this.gemm,workgroupSize:Object.freeze([16,this.gemm.workgroupSize[1]])}),o=ce(i),n=Te(i),a=this._device.limits,u=o.workgroupX<=a.maxComputeWorkgroupSizeX&&o.workgroupY<=a.maxComputeWorkgroupSizeY&&o.workgroupX*o.workgroupY<=a.maxComputeInvocationsPerWorkgroup&&(n.input+n.weights)*4*(this.precision==="fp16"?2:4)<=a.maxComputeWorkgroupStorageSize?i:this.gemm;return this._gemmByOutputBlocks.set(e,u),u}_matrixPool(){let e=this.subgroupMatrix;return this.model.spec.family==="oidn-unet-large"&&this.precision==="fp16"&&e?.dialect==="naga"&&e.size===8&&e.subgroupSize===32&&e.componentType==="f16"&&e.resultType==="f32"}convPoolOptions(){return this._matrixPool()?{fuseConvPool:!0}:{fuseConvPool:this._quadConvLayers.size>0,fuseConvPoolLayers:this._quadConvLayers}}_quadTileHeight(e){return this._device.limits.maxComputeWorkgroupStorageSize>=vi(e,de)?de:de/2}_quadPipelineSpec(e,t,i){let o=this._quadTileHeight(e);return{key:`conv-spatial-quad/in${e}/${t?"pool":"relu"}/h${o}`,kernel:"spatial",quad:!0,code:cn(e,t,o,i),rowTile:i?.rows?{kind:t?"quad-pool":"quad",width:ge,height:o}:void 0}}_coalescedPool(){return this.gemm.poolLayout==="channels"&&(this.kernelSetting==="auto"||this.kernelSetting==="implicit-gemm"||this.kernelSetting==="subgroup-matrix")}selectConvKernel(e,t,i){let o=this.precision==="fp16"&&e<=this.maxSpatialInputBlocks;return this.kernelSetting==="direct"?"direct":this.kernelSetting==="spatial"?o?"spatial":"direct":this.kernelSetting==="implicit-gemm"?t?"direct":"implicit-gemm":this.kernelSetting==="subgroup"?this.subgroupsAvailable?"subgroup":"direct":this.kernelSetting==="subgroup-matrix"?t?this.subgroupMatrix?.dialect==="naga"?"subgroup-matrix":"direct":this.subgroupMatrix?"subgroup-matrix":"implicit-gemm":t?"direct":i&&this._quadConvLayers.has(i)?"spatial":"implicit-gemm"}dispatchGroups(e,t,i,o,n){let a=D(t.channels);if(e.op==="maxPool2d"&&this._coalescedPool()){let s=Math.ceil(t.width*a/8),u=this._device.limits.maxComputeWorkgroupsPerDimension;return[Math.min(s,u),Math.ceil(t.height/8),Math.ceil(s/u)]}if(i==="subgroup-matrix"){let s=e.op==="fusedConvReluMaxPool2d"?2:1;return[Math.ceil(t.width*s/ut),Math.ceil(t.height*s/ct),Math.ceil(a/(n*this.subgroupMatrix.size/4))]}if(o){let s=e.op==="fusedConvReluMaxPool2d",u=s?e.conv.id:e.id,l=D(this.model.convChannels.get(u).inputChannels),c=s?2:1,p=e.op==="fusedUpsampleConcatConv2d"?de:this._quadTileHeight(l);return[Math.ceil(t.width*c/ge),Math.ceil(t.height*c/p),1]}if(i==="implicit-gemm"){let s=ce(this._gemmForOutput(a)),u=e.op==="fusedUpsampleConcatConv2d"&&this.subPixelDecoder(e)!==void 0,l=u?Math.ceil(t.width/2)*Math.ceil(t.height/2):t.width*t.height;return[Math.ceil(l/s.tileM),Math.ceil(a/s.tileNBlocks),u?4:1]}return[Math.ceil(t.width/8),Math.ceil(t.height/8),a]}};function gs(r,e){return r.width*r.height*D(r.channels)*4*e}function xs(r){return r.op==="concat"?r.inputs:r.op==="fusedUpsampleConcatConv2d"?r.inputs.map(e=>e.value):[r.input]}function _n(r,e){let t=r.nodes.some(s=>s.op==="fusedConvReluMaxPool2d"),i=[],o=new Map;r.nodes.forEach((s,u)=>{for(let l of xs(s))o.set(l,u)}),o.set(r.spec.output,r.nodes.length);let n=(s,u,l,c)=>{let p=gs(u,l),f=i.filter(h=>h.lastUse<c),d=f.filter(h=>h.capacity>=p).sort((h,m)=>h.capacity-m.capacity)[0];!d&&t&&(d=f.sort((h,m)=>m.capacity-h.capacity)[0]),d||(d={capacity:0,lastUse:-2,values:[]},i.push(d)),d.capacity=Math.max(d.capacity,p),d.lastUse=o.get(s)??-1,d.values.push(s)},a=e==="fp16"?2:4;return n(r.spec.input,r.inputShape,a,-1),r.plannedNodes.forEach(({node:s,outputShape:u},l)=>{n(s.id,u,s.id===r.spec.output?4:a,l)}),i}function wi(r,e){let t=U(r),i=Array.from({length:e},(s,u)=>`@group(0) @binding(${u}) var<storage, read> input${u}: array<vec4<f32>>;`).join(`
`),o=Array.from({length:e},(s,u)=>{let l=u*3;return`if (channel < ${l+3}u) { return input${u}[pixel][channel - ${l}u]; }`}).join(`
  `),n=e,a=e+1;return`${pe(r)}
struct Params {
  width: u32,
  height: u32,
  outputBlocks: u32,
  inputChannels: u32,
}
${i}
@group(0) @binding(${n}) var<storage, read_write> outputData: array<${t}>;
@group(0) @binding(${a}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${o}
  return 0.0;
}

@compute @workgroup_size(${8}, ${8}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.outputBlocks) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let firstChannel = gid.z * 4u;
  let value = vec4<f32>(
    readChannel(pixel, firstChannel),
    readChannel(pixel, firstChannel + 1u),
    readChannel(pixel, firstChannel + 2u),
    readChannel(pixel, firstChannel + 3u)
  );
  outputData[pixel * params.outputBlocks + gid.z] = ${oe("value",r)};
}
`}var qt;function yn(r){let e=r&32768?-1:1,t=r>>>10&31,i=r&1023;return t===0?e*i*2**-24:t===31?i===0?e*(1/0):NaN:e*(1+i/1024)*2**(t-15)}var vn=new DataView(new ArrayBuffer(4));function bn(r){vn.setFloat32(0,r);let e=vn.getUint32(0),t=e>>>16&32768,i=e>>>23&255,o=e&8388607;if(i===255)return t|31744|(o?512:0);let n=i-127+15;if(n>=31)return t|31744;if(n<=0){if(n<-10)return t;let u=o|8388608,l=14-n,c=u>>>l,p=u&(1<<l)-1,f=1<<l-1,d=p>f||p===f&&c&1?c+1:c;return t|d}let a=n<<10|o>>>13,s=o&8191;return t|(s>4096||s===4096&&a&1?a+1:a)}function _s(){if(!qt){qt=new Float32Array(65536);for(let r=0;r<qt.length;r++)qt[r]=yn(r)}return qt}function $i(r){if(r.desc.dataType==="Float32")return new Float32Array(r.data.buffer,r.data.byteOffset,r.data.byteLength/4);let e=new Uint16Array(r.data.buffer,r.data.byteOffset,r.data.byteLength/2),t=new Float32Array(e.length);if(e.length<4096)for(let i=0;i<e.length;i++)t[i]=yn(e[i]);else{let i=_s();for(let o=0;o<e.length;o++)t[o]=i[e[o]]}return t}function Kt(r,e,t,i){let o=Yt(t.byteLength,4),n=r.createBuffer({label:e,size:o,usage:i,mappedAtCreation:!0});return new Uint8Array(n.getMappedRange()).set(t),n.unmap(),n}function Sr(r,e,t){let i=new Uint32Array(Yt(t.length,4));return i.set(t),Kt(r,e,new Uint8Array(i.buffer,i.byteOffset,i.byteLength),re.UNIFORM)}function wn(r,e,t,i,o){let n=D(t.inputChannels),a=D(t.outputChannels),s=a*t.kernelHeight*t.kernelWidth*n*4*4,u=i==="fp16"&&t.weight.desc.dataType==="Float16",l=i==="fp16"?new Uint16Array(s):void 0,c=l?void 0:new Float32Array(s),p=u?new Uint16Array(t.weight.data.buffer,t.weight.data.byteOffset,t.weight.data.byteLength/2):void 0,f=p?void 0:$i(t.weight);for(let m=0;m<a;m++)for(let g=0;g<t.kernelHeight;g++)for(let y=0;y<t.kernelWidth;y++)for(let v=0;v<n;v++)for(let w=0;w<4;w++){let x=m*4+w;for(let b=0;b<4;b++){let _=v*4+b,E=(o==="k-major"?(((g*t.kernelWidth+y)*n+v)*a+m)*16:(((m*t.kernelHeight+g)*t.kernelWidth+y)*n+v)*16)+b*4+w;if(x<t.outputChannels&&_<t.inputChannels){let k=((x*t.inputChannels+_)*t.kernelHeight+g)*t.kernelWidth+y;l?l[E]=p?p[k]:bn(f[k]):c[E]=f[k]}}}let d=new Float32Array(a*4);d.set($i(t.bias));let h=Kt(r,`oidn/${e}/weights/${i}/${o}`,l?new Uint8Array(l.buffer):new Uint8Array(c.buffer),re.STORAGE);try{return{weights:h,weightLayout:o,bias:Kt(r,`oidn/${e}/bias`,new Uint8Array(d.buffer),re.STORAGE)}}catch(m){throw h.destroy(),m}}function $n(r,e,t,i,o,n){let a=D(t.outputChannels),s=o[n],u=o[1-n],l=n===0?0:o[0]*4,c=n===0?o[0]*4:0,p=Me*s*a*16,f=new Float32Array(p+9*u*a*16),d=$i(t.weight),h=(v,w,x,b)=>v<t.outputChannels&&w<t.inputChannels?d[((v*t.inputChannels+w)*3+x)*3+b]:0;for(let v=0;v<a*4;v++){let w=v>>2,x=v&3;for(let b=0;b<s*4;b++)for(let _=0;_<4;_++)for(let $=0;$<4;$++){let E=0;for(let A of br[_>>1][$>>1])for(let I of br[_&1][$&1])E+=h(v,l+b,A,I);let k=((_*4+$)*s+(b>>2))*a+w;f[k*16+(b&3)*4+x]=E}for(let b=0;b<u*4;b++)for(let _=0;_<9;_++){let $=(_*u+(b>>2))*a+w;f[p+$*16+(b&3)*4+x]=h(v,c+b,_/3|0,_%3)}}let m;if(i==="fp16"){let v=new Uint16Array(f.length);for(let w=0;w<f.length;w++)v[w]=bn(f[w]);m=new Uint8Array(v.buffer)}else m=new Uint8Array(f.buffer);let g=new Float32Array(a*4);g.set($i(t.bias));let y=Kt(r,`oidn/${e}/weights/${i}/subpixel`,m,re.STORAGE);try{return{weights:y,weightLayout:"k-major",bias:Kt(r,`oidn/${e}/bias`,new Uint8Array(g.buffer),re.STORAGE)}}catch(v){throw y.destroy(),v}}var kn=new WeakMap;function vs(r){let e=kn.get(r);return e||(e=new Map,kn.set(r,e)),e}var ki=class{_device;usedKernels=new Set;get weightBuffers(){return[...this._packedConvs.values()].flatMap(e=>[e.weights,e.bias])}precision;kernelSetting;gemm;maxSpatialInputBlocks;subgroupsAvailable;subgroupMatrix;subgroupMatrixOutputFragments;subgroupMatrixSubPixel;subgroupMatrixDoubleBuffer;_model;_kernels;_packedConvs=new Map;_pipelineCache;_executionCache=new Map;_retiredExecutions=new Set;_clock=0;_shapeCacheSize;_profileNextExecution=!1;_profileOperations=0;_resources=new yt;_disposed=!1;constructor(e,t,i={},o=!1){this._device=e,this._pipelineCache=vs(e);let n=new bi(e,t,i,o);this._kernels=n,this.precision=n.precision,this.kernelSetting=n.kernelSetting,this.gemm=n.gemm,this.maxSpatialInputBlocks=n.maxSpatialInputBlocks,this.subgroupsAvailable=n.subgroupsAvailable,this.subgroupMatrix=n.subgroupMatrix,this.subgroupMatrixOutputFragments=n.subgroupMatrixOutputFragments,this.subgroupMatrixSubPixel=n.subgroupMatrixSubPixel,this.subgroupMatrixDoubleBuffer=n.subgroupMatrixDoubleBuffer,this._model=n.model,this._shapeCacheSize=Math.max(1,i.shapeCacheSize??2);try{for(let[a,s]of t.convTensors){let u=this._kernels.selectConvKernel(D(s.inputChannels),a===t.spec.output,a),l=u==="implicit-gemm"?this.gemm.weightLayout:u==="subgroup-matrix"?"k-major":"output-major",c=n.subPixelDecoders.get(a),p=c?$n(e,a,s,this.precision,c.sourceBlocks,c.upsampledSource):wn(e,a,s,this.precision,l);this._resources.track("gpu-buffer",p.weights),this._resources.track("gpu-buffer",p.bias),this._packedConvs.set(a,p)}}catch(a){for(let s of this._packedConvs.values())this._releaseBuffer(s.weights),this._releaseBuffer(s.bias);throw this._packedConvs.clear(),a}}_pipeline(e,t){let i=this._pipelineCache.get(e);return i||(i=this._device.createComputePipeline({label:`oidn/${e}`,layout:"auto",compute:{module:this._device.createShaderModule({label:`oidn/${e}`,code:t}),entryPoint:"main"}}),this._pipelineCache.set(e,i)),i}_nodePipelineSpec(e,t,i,o){return this._kernels.pipelineSpec(e,t,i,o)}_convPoolOptions(){return this._kernels.convPoolOptions()}_nodePipeline(e,t){let{key:i,code:o}=this._nodePipelineSpec(e,t);return this._pipeline(i,o)}_planActivationSlots(e){return _n(e,this.precision)}_createExecution(e,t){let i=it(this._model,e,t,this._convPoolOptions()),o=new Map,n=[],a=this._planActivationSlots(i),s=[],u=l=>(s.push(l),this._resources.track("gpu-buffer",l));try{a.forEach((x,b)=>{let _=u(this._device.createBuffer({label:`oidn/activation/${e}x${t}/${b}`,size:Yt(x.capacity,4),usage:re.STORAGE|re.COPY_SRC|re.COPY_DST}));n.push({buffer:_,capacity:x.capacity});for(let $ of x.values)o.set($,_)});let l=this._model.inputChannels/3,c=`pack/${this.precision}/${l}`,p=this._pipeline(c,wi(this.precision,l)),f=[],d=[],h=[],m=[],g=[],y=[],v=[];i.plannedNodes.forEach(({node:x,outputShape:b},_)=>{let $=x.id===i.spec.output,E=this.subgroupMatrix?this._kernels.fragmentsFor(b):0,k=this._nodePipelineSpec(x,$,E);k.kernel&&this.usedKernels.add(k.kernel);let A=this._pipeline(k.key,k.code);f.push(A),d.push(k.kernel??"direct"),h.push(k.quad??!1),m.push(k.kernel==="subgroup-matrix"?E:0),g.push(this._nodeDispatchGroups(x,b,d[_],h[_],m[_]));let I=o.get(x.id),P,S,R;if(x.op==="conv2d"){let T=i.valueShapes.get(x.input);R=x.id,S=[T.width,T.height,b.width,b.height,D(T.channels),D(b.channels)];let C=this._packedConvs.get(R);P=[{binding:0,resource:{buffer:o.get(x.input)}},{binding:1,resource:{buffer:C.weights}},{binding:2,resource:{buffer:C.bias}},{binding:3,resource:{buffer:I}}]}else if(x.op==="maxPool2d"){let T=i.valueShapes.get(x.input);S=[T.width,T.height,b.width,b.height,D(b.channels)],P=[{binding:0,resource:{buffer:o.get(x.input)}},{binding:1,resource:{buffer:I}}]}else if(x.op==="fusedConvReluMaxPool2d"){let T=i.valueShapes.get(x.input);R=x.conv.id,S=[T.width,T.height,b.width,b.height,D(T.channels),D(b.channels)];let C=this._packedConvs.get(R);P=[{binding:0,resource:{buffer:o.get(x.input)}},{binding:1,resource:{buffer:C.weights}},{binding:2,resource:{buffer:C.bias}},{binding:3,resource:{buffer:I}}]}else if(x.op==="fusedUpsampleConcatConv2d"){R=x.conv.id;let T=i.valueShapes.get(x.inputs[0].value),C=i.valueShapes.get(x.inputs[1].value);S=[b.width,b.height,D(b.channels),D(this._model.convChannels.get(R).inputChannels),T.width,T.height,C.width,C.height];let J=this._packedConvs.get(R);P=[{binding:0,resource:{buffer:o.get(x.inputs[0].value)}},{binding:1,resource:{buffer:o.get(x.inputs[1].value)}},{binding:2,resource:{buffer:J.weights}},{binding:3,resource:{buffer:J.bias}},{binding:4,resource:{buffer:I}}]}else throw new Error(`Unexpected native node ${x.op}`);let Q=u(Sr(this._device,`oidn/${x.id}/params/${e}x${t}`,S));v.push(Q),P.push({binding:P.length,resource:{buffer:Q}}),y.push(this._device.createBindGroup({label:`oidn/${x.id}/bindings`,layout:A.getBindGroupLayout(0),entries:P}))});let w=u(Sr(this._device,`oidn/input/params/${e}x${t}`,[e,t,D(this._model.inputChannels),this._model.inputChannels]));return v.push(w),{plan:i,valueBuffers:o,slots:n,nodeBindings:y,nodePipelines:f,nodeKernels:d,nodeQuads:h,nodeFragments:m,nodeDispatches:g,inputPipeline:p,inputUniform:w,ownedBuffers:v,lastUsed:++this._clock}}catch(l){for(let c of s)this._releaseBuffer(c);throw l}}_execution(e,t){if(this._disposed)throw new Error("Native OIDN executor is disposed");let i=`${e}x${t}`,o=this._executionCache.get(i);if(!o&&(o=this._createExecution(e,t),this._executionCache.set(i,o),this._executionCache.size>this._shapeCacheSize)){let n=[...this._executionCache.entries()].filter(([a])=>a!==i).sort((a,s)=>a[1].lastUsed-s[1].lastUsed)[0];n&&(this._executionCache.delete(n[0]),this._retireExecution(n[1]))}return o.lastUsed=++this._clock,o}_retireExecution(e){this._destroyExecution(e)}prewarm(e){for(let t of e)this._execution(t.width,t.height)}profileNextExecution(){return this._device.features.has("timestamp-query")?(this._profileNextExecution=!0,!0):!1}packedInputBuffer(e,t){let i=this._execution(e,t);return i.valueBuffers.get(i.plan.spec.input)}executePacked(e,t){return this._execute([],e,t,!0)}execute(e,t,i){return this._execute(e,t,i,!1)}_nodeDispatchGroups(e,t,i,o,n){return this._kernels.dispatchGroups(e,t,i,o,n)}_execute(e,t,i,o,n,a){let s=this._model.inputChannels/3;if(!o&&e.length!==s)throw new Error(`Native OIDN expected ${s} input buffers, got ${e.length}`);let u=this._execution(t,i),l=u.valueBuffers.get(u.plan.spec.output),c=[...o?[]:["input-pack"],...u.plan.nodes.map(w=>w.op==="fusedConvReluMaxPool2d"&&this._kernels.isQuadLayer(w.conv.id)?`${w.conv.id}+${w.id}`:w.id)],p=this._profileNextExecution&&this._device.features.has("timestamp-query");this._profileNextExecution=!1;let f=c.length*2,d=p?this._resources.track("gpu-query-set",this._device.createQuerySet({type:"timestamp",count:f})):void 0,h=f*8,m,g;try{m=p?this._resources.track("gpu-buffer",this._device.createBuffer({label:`oidn/profile/resolve/${t}x${i}`,size:h,usage:re.QUERY_RESOLVE|re.COPY_SRC})):void 0,g=p?this._resources.track("gpu-buffer",this._device.createBuffer({label:`oidn/profile/readback/${t}x${i}`,size:h,usage:re.COPY_DST|re.MAP_READ})):void 0}catch(w){throw this._releaseBuffer(g),this._releaseBuffer(m),this._releaseQuerySet(d),w}let y=(w,x)=>({label:w,...d?{timestampWrites:{querySet:d,beginningOfPassWriteIndex:x*2,endOfPassWriteIndex:x*2+1}}:{}}),v=l;try{let w=n??this._device.createCommandEncoder({label:`oidn/native/${t}x${i}`});if(!o){let x=e.map(($,E)=>({binding:E,resource:{buffer:$}}));x.push({binding:s,resource:{buffer:u.valueBuffers.get(u.plan.spec.input)}}),x.push({binding:s+1,resource:{buffer:u.inputUniform}});let b=this._device.createBindGroup({label:"oidn/input/bindings",layout:u.inputPipeline.getBindGroupLayout(0),entries:x}),_=w.beginComputePass(y("oidn/input-pack",0));_.setPipeline(u.inputPipeline),_.setBindGroup(0,b),_.dispatchWorkgroups(Math.ceil(t/8),Math.ceil(i/8),D(this._model.inputChannels)),_.end()}u.plan.plannedNodes.forEach(({node:x},b)=>{let _=w.beginComputePass(y(`oidn/${x.id}`,b+(o?0:1)));_.setPipeline(u.nodePipelines[b]),_.setBindGroup(0,u.nodeBindings[b]);let $=u.nodeDispatches[b];_.dispatchWorkgroups($[0],$[1],$[2]),_.end()}),d&&(w.resolveQuerySet(d,0,f,m,0),w.copyBufferToBuffer(m,0,g,0,h)),a&&(v=a(l)),this._device.queue.submit([w.finish()])}catch(w){throw this._releaseBuffer(g),this._releaseBuffer(m),this._releaseQuerySet(d),w}return d&&(this._profileOperations++,this._readProfile(d,m,g,c)),v}_readProfile(e,t,i,o){this._releaseQuerySet(e),this._releaseBuffer(t),this._releaseBuffer(i),this._profileOperations--}_releaseBuffer(e){this._resources.release("gpu-buffer",e,()=>e.destroy())}_releaseQuerySet(e){this._resources.release("gpu-query-set",e,()=>e.destroy())}_destroyExecution(e){e.slots.forEach(t=>this._releaseBuffer(t.buffer)),e.ownedBuffers.forEach(t=>this._releaseBuffer(t))}getResourceInfo(){return this._resources.snapshot(this._retiredExecutions.size+this._profileOperations)}dispose(){if(!this._disposed){this._disposed=!0;for(let e of this._packedConvs.values())this._releaseBuffer(e.weights),this._releaseBuffer(e.bias);this._packedConvs.clear();for(let e of this._executionCache.values())this._destroyExecution(e);this._executionCache.clear();for(let e of this._retiredExecutions)this._destroyExecution(e);this._retiredExecutions.clear()}}};var Tn=new WeakMap,kt=class extends ki{_lastExecutionProfile;_tileKernels;_layered;_layeredMiss;_tileWorkspaceVersion=0;_cpuRun;constructor(e,t,i){super(e,t,i,!0)}get tileWorkspaceVersion(){return this._tileWorkspaceVersion}_execution(e,t){let i=this._executionCache.has(`${e}x${t}`),o=super._execution(e,t);return i||this._tileWorkspaceVersion++,o}execute(e,t,i){return super.execute(e,t,i)}executeTile(e,t,i,o,n){return this._execute(t??[],i,o,t===void 0,e,a=>n(a))}get _asyncDevice(){return this._device}get _pipelinePromises(){let e=Tn.get(this._device);return e||(e=new Map,Tn.set(this._device,e)),e}getLastExecutionProfile(){return this._lastExecutionProfile}_pipelineAsync(e,t){let i=this._pipelineCache.get(e);if(i)return Promise.resolve(i);let o=this._pipelinePromises.get(e);if(o)return o;let n=this._asyncDevice.createComputePipelineAsync({label:`oidn/${e}`,layout:"auto",compute:{module:this._device.createShaderModule({label:`oidn/${e}`,code:t}),entryPoint:"main"}}).then(a=>(this._pipelineCache.set(e,a),this._pipelinePromises.delete(e),a),a=>{throw this._pipelinePromises.delete(e),a});return this._pipelinePromises.set(e,n),n}_retireExecution(e){this._retiredExecutions.add(e),this._asyncDevice.queue.onSubmittedWorkDone().catch(()=>{}).then(()=>{this._retiredExecutions.delete(e),this._destroyExecution(e)})}tileFootprint(e,t){let i=this._tileKernels;if(!i)return;let o=it(this._model,e,t,this._convPoolOptions()),n=this._planActivationSlots(o),a=16+32*o.plannedNodes.length,s=0,u=0;for(let{capacity:l}of n)a+=l,s=Math.max(s,l);for(let{node:l,outputShape:c}of o.plannedNodes){let p=i.get(l.id);if(!p)return;let{kernel:f,quad:d}=p,h=f==="subgroup-matrix"?this._kernels.fragmentsFor(c):0,[m,g,y]=this._nodeDispatchGroups(l,c,f,d,h);u=Math.max(u,m,g,y)}return{bytes:a,largestStorageBuffer:s,maxWorkgroups:u}}currentLayered(e,t){let i=this._layered;return i?.width===e&&i.height===t?i:void 0}_tileWorkspaceBytes(e){let t=0;for(let i of[...this._executionCache.values(),...this._retiredExecutions]){for(let o of i.slots)t+=o.buffer.size;for(let o of i.ownedBuffers)t+=o.size}for(let{width:i,height:o}of e)this._executionCache.has(`${i}x${o}`)||(t+=this.tileFootprint(i,o)?.bytes??1/0);return t}prepareLayered(e,t,i,o,n,a,s,u){let l=this._device,{limits:c}=l,p=this._layeredMiss;if(p?.width===e&&p.height===t&&p.band===u)return;let f=this.weightBuffers.reduce((m,g)=>m+g.size,0),d=Math.max(80,e*t*16),h=d>Math.min(c.maxStorageBufferBindingSize,c.maxBufferSize)?[]:this._layeredWindows(e,t,f+d);if(!h.length){this._layeredMiss={width:e,height:t,band:u};return}return this._compileLayered(h,e,t,f,i,o,n,a,s,u)}_layeredWindows(e,t,i){let{limits:o}=this._device,n=li(this._model.spec.receptiveField),a=[],s=1/0;for(let u=1;u<=zo;u++){let l=Eo(e,u,n);if(l.inputWidth>=s)continue;s=l.inputWidth;let c=it(this._model,l.inputWidth,Math.ceil(t/16)*16,this._convPoolOptions()),p=Lo(c,o.minStorageBufferOffsetAlignment);if(p===void 0)break;p<=o.maxBufferSize&&p+i+mr<=fi&&a.push({image:c,windows:l.windows,overlap:l.overlap})}return a}async _compileLayered(e,t,i,o,n,a,s,u,l,c){let p=this._device,{limits:f}=p,d=vt.uniformStride(f),h=[],m=this._model.spec.family==="oidn-unet-large",g=m&&t*i>=1920*1080,y=m&&t===1920&&i===1080?hr.slice(1):hr,v=c===void 0?[y.filter(x=>x>=gr),y.filter(x=>x<gr)]:[[c]],w=0;for(let x of v)for(let[b,{image:_,windows:$,overlap:E}]of e.entries()){if(b<w)continue;let k=h.length;for(let A of x){if(!s()||this._disposed)return;let I=Fo(_,t,i,A,f.minStorageBufferOffsetAlignment,$,E);if(!I)return;let P=No(I,g),S=o+P.arenaBytes+P.outputBytes+Math.max(mr,d*P.jobs.length);if(S>fi||P.arenaBytes>f.maxBufferSize||P.largestBinding>Math.min(f.maxStorageBufferBindingSize,f.maxBufferSize)||d*P.jobs.length>f.maxBufferSize)continue;let R=vt.describe(P,t,i,n,a,(B,ee)=>{let be=this._nodePipelineSpec(B,B.id===_.spec.output),ie=B.op==="fusedConvReluMaxPool2d"||B.op==="fusedUpsampleConcatConv2d"?B.conv.id:B.id,Ie=this._packedConvs.get(ie);return{spec:be,dispatch:this._nodeDispatchGroups(B,ee,be.kernel??"direct",be.quad??!1,0),weights:Ie?.weights,bias:Ie?.bias}},(B,ee)=>this._nodePipelineSpec(B,B.id===_.spec.output,void 0,ee));if(R.some(({groups:B})=>B.some(ee=>ee>f.maxComputeWorkgroupsPerDimension)))continue;let Q=new Map(R.flatMap(({pipeline:B,alpha:ee})=>ee?[B,ee]:[B]).map(B=>[B.key,B])),T=new Map(await Promise.all([...Q.values()].map(async({key:B,code:ee})=>[B,await this._pipelineAsync(B,ee)])));if(!s()||this._disposed)return;let C={plan:P,width:t,height:i,jobs:R,pipelines:T},J=this._layered?.bytes??0;if(!h.length&&S+J+this._tileWorkspaceBytes(u)+l()<=fi){let B=await this._allocateLayered(C);if(!s()||this._disposed){B?.dispose();return}if(B)return{workspace:B,bands:[C]}}h.push(C)}if(h.length>k){w=b;break}}if(h.length)return{bands:h};this._layeredMiss={width:t,height:i,band:c}}async _allocateLayered({plan:e,width:t,height:i,jobs:o,pipelines:n}){let a=this._device;a.pushErrorScope("validation"),a.pushErrorScope("out-of-memory");let s,u,l;try{s=this._resources.track("gpu-buffer",a.createBuffer({label:"oidn/rows/output",size:e.outputBytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC})),u=new vt(a,this._resources,e,t,i,s,o,n)}catch(f){l=f}let[c,p]=await Promise.all([a.popErrorScope(),a.popErrorScope()]);if(u&&!c&&!p)return u;if(u?u.dispose():this._releaseBuffer(s),!c&&(l||p))throw l??p}async activateLayered(e,t,i){let o=e.workspace;try{if(await this._asyncDevice.queue.onSubmittedWorkDone(),!t()||this._disposed)return;if(this._destroyLayered(),this._retainTileShapes([]),i(),!o){for(let n of e.bands)if(o=await this._allocateLayered(n),o||!t()||this._disposed)break}return!t()||this._disposed?void 0:(this._layered=o,o=void 0,this._layered)}finally{o?.dispose()}}retireLayered(){if(this._layered)return this._asyncDevice.queue.onSubmittedWorkDone().then(()=>this._destroyLayered())}_destroyLayered(){this._layered?.dispose(),this._layered=void 0}dispose(){this._destroyLayered(),super.dispose()}prepareLargerTileShapes(e,t){if(!(this._retiredExecutions.size===0&&this._executionCache.size===e.length&&e.every(({width:i,height:o})=>this._executionCache.has(`${i}x${o}`))))return this._allocateTileShapes(e,t)}async _allocateTileShapes(e,t){let i=this._device;if(await i.queue.onSubmittedWorkDone(),!t())return!1;this._retainTileShapes(e);try{i.pushErrorScope("validation"),i.pushErrorScope("out-of-memory");let o;try{this.prewarm(e)}catch(s){o=s}let[n,a]=await Promise.all([i.popErrorScope(),i.popErrorScope()]);if(n)return this._retainTileShapes([]),!1;if(o||a)throw o??a;return!0}catch(o){throw this._retainTileShapes([]),o}}_retainTileShapes(e){let t=new Set(e.map(({width:i,height:o})=>`${i}x${o}`));for(let[i,o]of this._executionCache)t.has(i)||(this._executionCache.delete(i),this._destroyExecution(o))}async prepare(){if(this._disposed)throw new Error("Native OIDN executor is disposed");let e=He(this._model,this.subgroupMatrix?{fuseConvPool:!1}:this._convPoolOptions()),t=this._model.inputChannels/3,i=e.nodes.map(s=>this._nodePipelineSpec(s,s.id===e.spec.output)),o=[{key:`pack/${this.precision}/${t}`,code:wi(this.precision,t)},...i];await Promise.all(o.map(({key:s,code:u})=>this._pipelineAsync(s,u)));let n=this.subgroupMatrix?He(this._model,this._convPoolOptions()):e,a=n===e?i:n.nodes.map(s=>this._nodePipelineSpec(s,s.id===n.spec.output));this._tileKernels=new Map(n.nodes.map(({id:s},u)=>{let{kernel:l,quad:c}=a[u];return[s,{kernel:l??"direct",quad:c??!1}]}))}_readProfile(e,t,i,o){this._lastExecutionProfile=(async()=>{try{await i.mapAsync(vr.READ);let n=new Uint32Array(i.getMappedRange()),a=u=>n[u*2+1]*4294967296+n[u*2],s=o.map((u,l)=>({id:u,durationMs:(a(l*2+1)-a(l*2))/1e6}));return{totalMs:s.reduce((u,l)=>u+l.durationMs,0),layers:s}}finally{i.mapState==="mapped"&&i.unmap(),this._releaseQuerySet(e),this._releaseBuffer(t),this._releaseBuffer(i),this._profileOperations--}})()}async executeCPU(e,t,i,o){let n=this._cpuRun,a,s=new Promise(u=>{a=u});this._cpuRun=s;try{if(n&&await n,o&&!o.isActive())throw new DOMException("The CPU run was cancelled","AbortError");let l=(o?.scoped??(c=>c()))(()=>this._submitCPU(e,t,i));return await this._readCPU(l,t*i)}finally{this._cpuRun===s&&(this._cpuRun=void 0),a()}}_submitCPU(e,t,i){let o=t*i*this._model.inputChannels;if(e.length!==o)throw new Error(`Native OIDN CPU input has ${e.length} values, expected ${o}`);let n=this._execution(t,i),a=this._model.inputChannels/3,s=t*i;n.cpuInputBuffers||(n.cpuInputBuffers=Array.from({length:a},(c,p)=>{let f=this._device.createBuffer({label:`oidn/cpu-input/${t}x${i}/${p}`,size:s*16,usage:re.STORAGE|re.COPY_DST});return this._resources.track("gpu-buffer",f),n.ownedBuffers.push(f),f}),n.cpuReadbackBuffer=this._device.createBuffer({label:`oidn/cpu-readback/${t}x${i}`,size:s*16,usage:re.COPY_DST|re.MAP_READ}),this._resources.track("gpu-buffer",n.cpuReadbackBuffer),n.ownedBuffers.push(n.cpuReadbackBuffer));for(let c=0;c<a;c++){let p=new Float32Array(s*4);for(let f=0;f<s;f++){let d=f*this._model.inputChannels+c*3,h=f*4;p[h]=e[d],p[h+1]=e[d+1],p[h+2]=e[d+2]}this._device.queue.writeBuffer(n.cpuInputBuffers[c],0,new Uint8Array(p.buffer,p.byteOffset,p.byteLength))}let u=super.execute(n.cpuInputBuffers,t,i),l=this._device.createCommandEncoder({label:`oidn/cpu-readback/${t}x${i}`});return l.copyBufferToBuffer(u,0,n.cpuReadbackBuffer,0,s*16),this._device.queue.submit([l.finish()]),n.cpuReadbackBuffer}async _readCPU(e,t){await e.mapAsync(vr.READ);let i=new Float32Array(e.getMappedRange()),o=new Float32Array(t*3);for(let n=0;n<t;n++)o[n*3]=i[n*4],o[n*3+1]=i[n*4+1],o[n*3+2]=i[n*4+2];return e.unmap(),o}};var Sn="This is not an object",En="This is not a Float16Array object",Er="This constructor is not a subclass of Float16Array",Ti="The constructor property value is not an object",Pn="Species constructor didn't return TypedArray object",An="Derived constructor created TypedArray object which was too small length",Tt="Attempting to access detached ArrayBuffer",Qt="Cannot convert undefined or null to object",Si="Cannot mix BigInt and other types, use explicit conversions",Pr="@@iterator property is not callable",Ar="Reduce of empty array with no initial value",In="The comparison function must be either a function or undefined",Ei="Offset is out of bounds";function j(r){return(e,...t)=>fe(r,e,t)}function St(r,e){return j(je(r,e).get)}var{apply:fe,construct:Et,defineProperty:Cr,get:Ai,getOwnPropertyDescriptor:je,getPrototypeOf:Pt,has:Zt,ownKeys:Ii,set:Br,setPrototypeOf:Mr}=Reflect,Cn=Proxy,{EPSILON:Bn,MAX_SAFE_INTEGER:Rr,isFinite:Ci,isNaN:Ne}=Number,{iterator:xe,species:Mn,toStringTag:Bi,for:Rn}=Symbol,lt=Object,{create:Jt,defineProperty:pt,freeze:On,is:Or}=lt,Ir=lt.prototype,zn=Ir.__lookupGetter__?j(Ir.__lookupGetter__):(r,e)=>{if(r==null)throw q(Qt);let t=lt(r);do{let i=je(t,e);if(i!==void 0)return Re(i,"get")?i.get:void 0}while((t=Pt(t))!==null)},Re=lt.hasOwn||j(Ir.hasOwnProperty),Nn=Array,zr=Nn.isArray,Mi=Nn.prototype,Dn=j(Mi.join),Un=j(Mi.push),Ln=j(Mi.toLocaleString),ei=Mi[xe],Fn=j(ei),{abs:Wn,trunc:Ri}=Math,At=ArrayBuffer,Gn=At.isView,Xn=At.prototype,Hn=j(Xn.slice),Yn=St(Xn,"byteLength"),Pi=typeof SharedArrayBuffer<"u"?SharedArrayBuffer:null,Vn=Pi&&St(Pi.prototype,"byteLength"),Oi=Pt(Uint8Array),ys=Oi.from,ne=Oi.prototype,jn=ne[xe],qn=j(ne.keys),Kn=j(ne.values),Qn=j(ne.entries),Zn=j(ne.set),Nr=j(ne.reverse),Jn=j(ne.fill),ea=j(ne.copyWithin),Dr=j(ne.sort),It=j(ne.slice),ta=j(ne.subarray),ae=St(ne,"buffer"),qe=St(ne,"byteOffset"),L=St(ne,"length"),Ur=St(ne,Bi),ia=Uint8Array,he=Uint16Array,Lr=(...r)=>fe(ys,he,r),zi=Uint32Array,ra=Float32Array,De=Pt([][xe]()),Ct=j(De.next),oa=j((function*(){})().next),na=Pt(De),aa=DataView.prototype,qc=j(aa.getUint16),Kc=j(aa.setUint16),q=TypeError,Ni=RangeError,Fr=WeakSet,sa=Fr.prototype,ua=j(sa.add),ca=j(sa.has),Bt=WeakMap,Wr=Bt.prototype,Mt=j(Wr.get),la=j(Wr.has),ti=j(Wr.set);var pa=new Bt,bs=Jt(null,{next:{value:function(){let e=Mt(pa,this);return Ct(e)}},[xe]:{value:function(){return this}}});function ii(r){if(r[xe]===ei&&De.next===Ct)return r;let e=Jt(bs);return ti(pa,e,Fn(r)),e}var da=new Bt,fa=Jt(na,{next:{value:function(){let e=Mt(da,this);return oa(e)},writable:!0,configurable:!0}});for(let r of Ii(De))r!=="next"&&pt(fa,r,je(De,r));function Gr(r){let e=Jt(fa);return ti(da,e,r),e}function dt(r){return r!==null&&typeof r=="object"||typeof r=="function"}function Xr(r){return r!==null&&typeof r=="object"}function ri(r){return Ur(r)!==void 0}function Di(r){let e=Ur(r);return e==="BigInt64Array"||e==="BigUint64Array"}function ws(r){try{return zr(r)?!1:(Yn(r),!0)}catch{return!1}}function Hr(r){if(Pi===null)return!1;try{return Vn(r),!0}catch{return!1}}function ha(r){return ws(r)||Hr(r)}function Yr(r){return zr(r)?r[xe]===ei&&De.next===Ct:!1}function ma(r){return ri(r)?r[xe]===jn&&De.next===Ct:!1}function oi(r){if(typeof r!="string")return!1;let e=+r;return r!==e+""||!Ci(e)?!1:e===Ri(e)}var ni=Rn("__Float16Array__");function ga(r){if(!Xr(r))return!1;let e=Pt(r);if(!Xr(e))return!1;let t=e.constructor;if(t===void 0)return!1;if(!dt(t))throw q(Ti);return Zt(t,ni)}var Vr=1/Bn;function $s(r){return r+Vr-Vr}var _a=6103515625e-14,ks=65504,va=.0009765625,xa=va*_a,Ts=va*Vr;function Ss(r){let e=+r;if(!Ci(e)||e===0)return e;let t=e>0?1:-1,i=Wn(e);if(i<_a)return t*$s(i/xa)*xa;let o=(1+Ts)*i,n=o-(o-i);return n>ks||Ne(n)?t*(1/0):t*n}var ya=new At(4),ba=new ra(ya),wa=new zi(ya),Se=new he(512),Ee=new ia(512);for(let r=0;r<256;++r){let e=r-127;e<-24?(Se[r]=0,Se[r|256]=32768,Ee[r]=24,Ee[r|256]=24):e<-14?(Se[r]=1024>>-e-14,Se[r|256]=1024>>-e-14|32768,Ee[r]=-e-1,Ee[r|256]=-e-1):e<=15?(Se[r]=e+15<<10,Se[r|256]=e+15<<10|32768,Ee[r]=13,Ee[r|256]=13):e<128?(Se[r]=31744,Se[r|256]=64512,Ee[r]=24,Ee[r|256]=24):(Se[r]=31744,Se[r|256]=64512,Ee[r]=13,Ee[r|256]=13)}function Pe(r){ba[0]=Ss(r);let e=wa[0],t=e>>23&511;return Se[t]+((e&8388607)>>Ee[t])}var jr=new zi(2048);for(let r=1;r<1024;++r){let e=r<<13,t=0;for(;(e&8388608)===0;)e<<=1,t-=8388608;e&=-8388609,t+=947912704,jr[r]=e|t}for(let r=1024;r<2048;++r)jr[r]=939524096+(r-1024<<13);var Rt=new zi(64);for(let r=1;r<31;++r)Rt[r]=r<<23;Rt[31]=1199570944;Rt[32]=2147483648;for(let r=33;r<63;++r)Rt[r]=2147483648+(r-32<<23);Rt[63]=3347054592;var $a=new he(64);for(let r=1;r<64;++r)r!==32&&($a[r]=1024);function H(r){let e=r>>10;return wa[0]=jr[$a[e]+(r&1023)]+Rt[e],ba[0]}function Oe(r){let e=+r;return Ne(e)||e===0?0:Ri(e)}function Ui(r){let e=Oe(r);return e<0?0:e<Rr?e:Rr}function ai(r,e){if(!dt(r))throw q(Sn);let t=r.constructor;if(t===void 0)return e;if(!dt(t))throw q(Ti);let i=t[Mn];return i??e}function Ot(r){if(Hr(r))return!1;try{return Hn(r,0,0),!1}catch{}return!0}function qr(r,e){let t=Ne(r),i=Ne(e);if(t&&i)return 0;if(t)return 1;if(i||r<e)return-1;if(r>e)return 1;if(r===0&&e===0){let o=Or(r,0),n=Or(e,0);if(!o&&n)return-1;if(o&&!n)return 1}return 0}var Kr=2,Fi=new Bt;function ft(r){return la(Fi,r)||!Gn(r)&&ga(r)}function W(r){if(!ft(r))throw q(En)}function Li(r,e){let t=ft(r),i=ri(r);if(!t&&!i)throw q(Pn);if(typeof e=="number"){let o;if(t){let n=M(r);o=L(n)}else o=L(r);if(o<e)throw q(An)}if(Di(r))throw q(Si)}function M(r){let e=Mt(Fi,r);if(e!==void 0){let o=ae(e);if(Ot(o))throw q(Tt);return e}let t=r.buffer;if(Ot(t))throw q(Tt);let i=Et(_e,[t,r.byteOffset,r.length],r.constructor);return Mt(Fi,i)}function ka(r){let e=L(r),t=[];for(let i=0;i<e;++i)t[i]=H(r[i]);return t}var Ta=new Fr;for(let r of Ii(ne)){if(r===Bi)continue;let e=je(ne,r);Re(e,"get")&&typeof e.get=="function"&&ua(Ta,e.get)}var Es=On({get(r,e,t){return oi(e)&&Re(r,e)?H(Ai(r,e)):ca(Ta,zn(r,e))?Ai(r,e):Ai(r,e,t)},set(r,e,t,i){return oi(e)&&Re(r,e)?Br(r,e,Pe(t)):Br(r,e,t,i)},getOwnPropertyDescriptor(r,e){if(oi(e)&&Re(r,e)){let t=je(r,e);return t.value=H(t.value),t}return je(r,e)},defineProperty(r,e,t){return oi(e)&&Re(r,e)&&Re(t,"value")?(t.value=Pe(t.value),Cr(r,e,t)):Cr(r,e,t)}}),_e=class r{constructor(e,t,i){let o;if(ft(e))o=Et(he,[M(e)],new.target);else if(dt(e)&&!ha(e)){let a,s;if(ri(e)){a=e,s=L(e);let u=ae(e);if(Ot(u))throw q(Tt);if(Di(e))throw q(Si);let l=new At(s*Kr);o=Et(he,[l],new.target)}else{let u=e[xe];if(u!=null&&typeof u!="function")throw q(Pr);u!=null?Yr(e)?(a=e,s=e.length):(a=[...e],s=a.length):(a=e,s=Ui(a.length)),o=Et(he,[s],new.target)}for(let u=0;u<s;++u)o[u]=Pe(a[u])}else o=Et(he,arguments,new.target);let n=new Cn(o,Es);return ti(Fi,n,o),n}static from(e,...t){let i=this;if(!Zt(i,ni))throw q(Er);if(i===r){if(ft(e)&&t.length===0){let c=M(e),p=new he(ae(c),qe(c),L(c));return new r(ae(It(p)))}if(t.length===0)return new r(ae(Lr(e,Pe)));let u=t[0],l=t[1];return new r(ae(Lr(e,function(c,...p){return Pe(fe(u,this,[c,...ii(p)]))},l)))}let o,n,a=e[xe];if(a!=null&&typeof a!="function")throw q(Pr);if(a!=null)Yr(e)?(o=e,n=e.length):ma(e)?(o=e,n=L(e)):(o=[...e],n=o.length);else{if(e==null)throw q(Qt);o=lt(e),n=Ui(o.length)}let s=new i(n);if(t.length===0)for(let u=0;u<n;++u)s[u]=o[u];else{let u=t[0],l=t[1];for(let c=0;c<n;++c)s[c]=fe(u,l,[o[c],c])}return s}static of(...e){let t=this;if(!Zt(t,ni))throw q(Er);let i=e.length;if(t===r){let n=new r(i),a=M(n);for(let s=0;s<i;++s)a[s]=Pe(e[s]);return n}let o=new t(i);for(let n=0;n<i;++n)o[n]=e[n];return o}keys(){W(this);let e=M(this);return qn(e)}values(){W(this);let e=M(this);return Gr((function*(){for(let t of Kn(e))yield H(t)})())}entries(){W(this);let e=M(this);return Gr((function*(){for(let[t,i]of Qn(e))yield[t,H(i)]})())}at(e){W(this);let t=M(this),i=L(t),o=Oe(e),n=o>=0?o:i+o;if(!(n<0||n>=i))return H(t[n])}with(e,t){W(this);let i=M(this),o=L(i),n=Oe(e),a=n>=0?n:o+n,s=+t;if(a<0||a>=o)throw Ni(Ei);let u=new he(ae(i),qe(i),L(i)),l=new r(ae(It(u))),c=M(l);return c[a]=Pe(s),l}map(e,...t){W(this);let i=M(this),o=L(i),n=t[0],a=ai(i,r);if(a===r){let u=new r(o),l=M(u);for(let c=0;c<o;++c){let p=H(i[c]);l[c]=Pe(fe(e,n,[p,c,this]))}return u}let s=new a(o);Li(s,o);for(let u=0;u<o;++u){let l=H(i[u]);s[u]=fe(e,n,[l,u,this])}return s}filter(e,...t){W(this);let i=M(this),o=L(i),n=t[0],a=[];for(let l=0;l<o;++l){let c=H(i[l]);fe(e,n,[c,l,this])&&Un(a,c)}let s=ai(i,r),u=new s(a);return Li(u),u}reduce(e,...t){W(this);let i=M(this),o=L(i);if(o===0&&t.length===0)throw q(Ar);let n,a;t.length===0?(n=H(i[0]),a=1):(n=t[0],a=0);for(let s=a;s<o;++s)n=e(n,H(i[s]),s,this);return n}reduceRight(e,...t){W(this);let i=M(this),o=L(i);if(o===0&&t.length===0)throw q(Ar);let n,a;t.length===0?(n=H(i[o-1]),a=o-2):(n=t[0],a=o-1);for(let s=a;s>=0;--s)n=e(n,H(i[s]),s,this);return n}forEach(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=0;a<o;++a)fe(e,n,[H(i[a]),a,this])}find(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=0;a<o;++a){let s=H(i[a]);if(fe(e,n,[s,a,this]))return s}}findIndex(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=0;a<o;++a){let s=H(i[a]);if(fe(e,n,[s,a,this]))return a}return-1}findLast(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=o-1;a>=0;--a){let s=H(i[a]);if(fe(e,n,[s,a,this]))return s}}findLastIndex(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=o-1;a>=0;--a){let s=H(i[a]);if(fe(e,n,[s,a,this]))return a}return-1}every(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=0;a<o;++a)if(!fe(e,n,[H(i[a]),a,this]))return!1;return!0}some(e,...t){W(this);let i=M(this),o=L(i),n=t[0];for(let a=0;a<o;++a)if(fe(e,n,[H(i[a]),a,this]))return!0;return!1}set(e,...t){W(this);let i=M(this),o=Oe(t[0]);if(o<0)throw Ni(Ei);if(e==null)throw q(Qt);if(Di(e))throw q(Si);if(ft(e))return Zn(M(this),M(e),o);if(ri(e)){let u=ae(e);if(Ot(u))throw q(Tt)}let n=L(i),a=lt(e),s=Ui(a.length);if(o===1/0||s+o>n)throw Ni(Ei);for(let u=0;u<s;++u)i[u+o]=Pe(a[u])}reverse(){W(this);let e=M(this);return Nr(e),this}toReversed(){W(this);let e=M(this),t=new he(ae(e),qe(e),L(e)),i=new r(ae(It(t))),o=M(i);return Nr(o),i}fill(e,...t){W(this);let i=M(this);return Jn(i,Pe(e),...ii(t)),this}copyWithin(e,t,...i){W(this);let o=M(this);return ea(o,e,t,...ii(i)),this}sort(e){W(this);let t=M(this),i=e!==void 0?e:qr;return Dr(t,(o,n)=>i(H(o),H(n))),this}toSorted(e){W(this);let t=M(this);if(e!==void 0&&typeof e!="function")throw new q(In);let i=e!==void 0?e:qr,o=new he(ae(t),qe(t),L(t)),n=new r(ae(It(o))),a=M(n);return Dr(a,(s,u)=>i(H(s),H(u))),n}slice(e,t){W(this);let i=M(this),o=ai(i,r);if(o===r){let h=new he(ae(i),qe(i),L(i));return new r(ae(It(h,e,t)))}let n=L(i),a=Oe(e),s=t===void 0?n:Oe(t),u;a===-1/0?u=0:a<0?u=n+a>0?n+a:0:u=n<a?n:a;let l;s===-1/0?l=0:s<0?l=n+s>0?n+s:0:l=n<s?n:s;let c=l-u>0?l-u:0,p=new o(c);if(Li(p,c),c===0)return p;let f=ae(i);if(Ot(f))throw q(Tt);let d=0;for(;u<l;)p[d]=H(i[u]),++u,++d;return p}subarray(e,t){W(this);let i=M(this),o=ai(i,r),n=new he(ae(i),qe(i),L(i)),a=ta(n,e,t),s=new o(ae(a),qe(a),L(a));return Li(s),s}indexOf(e,...t){W(this);let i=M(this),o=L(i),n=Oe(t[0]);if(n===1/0)return-1;n<0&&(n+=o,n<0&&(n=0));for(let a=n;a<o;++a)if(Re(i,a)&&H(i[a])===e)return a;return-1}lastIndexOf(e,...t){W(this);let i=M(this),o=L(i),n=t.length>=1?Oe(t[0]):o-1;if(n===-1/0)return-1;n>=0?n=n<o-1?n:o-1:n+=o;for(let a=n;a>=0;--a)if(Re(i,a)&&H(i[a])===e)return a;return-1}includes(e,...t){W(this);let i=M(this),o=L(i),n=Oe(t[0]);if(n===1/0)return!1;n<0&&(n+=o,n<0&&(n=0));let a=Ne(e);for(let s=n;s<o;++s){let u=H(i[s]);if(a&&Ne(u)||u===e)return!0}return!1}join(e){W(this);let t=M(this),i=ka(t);return Dn(i,e)}toLocaleString(...e){W(this);let t=M(this),i=ka(t);return Ln(i,...ii(e))}get[Bi](){if(ft(this))return"Float16Array"}};pt(_e,"BYTES_PER_ELEMENT",{value:Kr});pt(_e,ni,{});Mr(_e,Oi);var Wi=_e.prototype;pt(Wi,"BYTES_PER_ELEMENT",{value:Kr});pt(Wi,xe,{value:Wi.values,writable:!0,configurable:!0});Mr(Wi,ne);var Sa=new WeakMap;function Ps(r,e){let t=Sa.get(r);t||(t=new Map,Sa.set(r,t));let i=t.get(e);if(!i){let o=r.createShaderModule({label:`oidn/webnn/input-pack/${e}`,code:Cs(e)}),n=r.createShaderModule({label:"oidn/webnn/output-unpack",code:Bs()});i={input:r.createComputePipeline({label:`oidn/webnn/input-pack/${e}`,layout:"auto",compute:{module:o,entryPoint:"main"}}),output:r.createComputePipeline({label:"oidn/webnn/output-unpack",layout:"auto",compute:{module:n,entryPoint:"main"}})},t.set(e,i)}return i}var Ke=8;function Pa(r,e){return Math.ceil(r/e)*e}function As(r,e,t,i){let o=r.createBuffer({label:e,size:Pa(t.byteLength,4),usage:i,mappedAtCreation:!0});return new Uint8Array(o.getMappedRange()).set(new Uint8Array(t.buffer,t.byteOffset,t.byteLength)),o.unmap(),o}function Ea(r,e,t){let i=new Uint32Array(Pa(t.length,4));return i.set(t),As(r,e,i,GPUBufferUsage.UNIFORM)}function Qr(r,e,t,i){return!!r?.[e]?.[t]?.dataTypes?.includes?.(i)}function Is(r,e){if(e==="fp16"&&r.desc.dataType==="Float16")return new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength);if(e==="fp32"&&r.desc.dataType==="Float32")return new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength);let t=r.desc.dataType==="Float32"?new Float32Array(r.data.buffer,r.data.byteOffset,r.data.byteLength/4):new _e(r.data.buffer,r.data.byteOffset,r.data.byteLength/2),i=e==="fp16"?new _e(t):new Float32Array(t);return new Uint8Array(i.buffer,i.byteOffset,i.byteLength)}function Cs(r){let e=Array.from({length:r},(i,o)=>`@group(0) @binding(${o}) var<storage, read> input${o}: array<vec4<f32>>;`).join(`
`),t=Array.from({length:r},(i,o)=>{let n=o*3;return`if (channel < ${n+3}u) {
      return input${o}[pixel][channel - ${n}u];
    }`}).join(`
  `);return`enable f16;
struct Params { width: u32, height: u32, channels: u32, padding: u32 }
${e}
@group(0) @binding(${r}) var<storage, read_write> outputData: array<f16>;
@group(0) @binding(${r+1}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${t}
  return 0.0;
}

@compute @workgroup_size(${Ke}, ${Ke}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.channels) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let outputIndex = (gid.z * params.height + gid.y) * params.width + gid.x;
  outputData[outputIndex] = f16(readChannel(pixel, gid.z));
}
`}function Bs(){return`enable f16;
struct Params { width: u32, height: u32, padding0: u32, padding1: u32 }
@group(0) @binding(0) var<storage, read> inputData: array<f16>;
@group(0) @binding(1) var<storage, read_write> outputData: array<vec4<f32>>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(${Ke}, ${Ke}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let pixel = gid.y * params.width + gid.x;
  let plane = params.width * params.height;
  outputData[pixel] = vec4<f32>(
    f32(inputData[pixel]),
    f32(inputData[plane + pixel]),
    f32(inputData[plane * 2u + pixel]),
    0.0
  );
}
`}function Ms(r,e){if(e==="fp32")throw new Error("OIDN WebNN GPU interop currently requires FP16 exportable tensors");if(!r.features.has("shader-f16"))throw new Error("OIDN WebNN requires shader-f16 on the shared GPUDevice");return"fp16"}function Rs(r,e,t){return t==="relu"?r.relu(e):e}var zt=class{_device;_model;precision;support;_context;_builderConstructor;_shapeCache=new Map;_shapePromises=new Map;_retiredExecutions=new Set;_pendingCreationCount=0;_shapeCacheSize;_clock=0;_inputPipeline;_outputPipeline;_resources=new yt;_disposed=!1;constructor(e,t,i={}){this._device=e,this._model=t,this.precision=Ms(e,i.precision??"auto"),this._shapeCacheSize=Math.max(1,i.shapeCacheSize??2),this.support={available:!1,fp16Conv:!1,gpuInterop:!1};let o=Ps(e,t.inputChannels/3);this._inputPipeline=o.input,this._outputPipeline=o.output}async prepare(){if(this._disposed)throw new Error("OIDN WebNN executor is disposed");let e=globalThis.navigator?.ml,t=globalThis.MLGraphBuilder;if(!e?.createContext||typeof t!="function")throw this.support.reason="WebNN is not exposed by this browser",new Error(this.support.reason);this._builderConstructor=t;try{try{this._context=await e.createContext({deviceType:"gpu",powerPreference:"high-performance"})}catch{this._context=await e.createContext({deviceType:"gpu"})}if(this._resources.track("ml-context",this._context),this._disposed)throw new Error("OIDN WebNN executor is disposed");if(typeof this._context.createExportableTensor!="function"||typeof this._context.exportToGPU!="function")throw this.support.reason="WebNN WebGPU tensor interop is unavailable",new Error(this.support.reason);let i=this._context.opSupportLimits?.()??{};if(this.support.fp16Conv=Qr(i,"conv2d","input","float16")&&Qr(i,"conv2d","filter","float16")&&Qr(i,"conv2d","output","float16"),!this.support.fp16Conv)throw this.support.reason="WebNN does not support FP16 conv2d",new Error(this.support.reason);let o,n;try{o=this._resources.track("ml-tensor",await this._context.createExportableTensor({dataType:"float16",shape:[4]},this._device)),n=this._resources.track("gpu-buffer",await this._context.exportToGPU(o)),this.support.gpuInterop=!0}catch(a){throw this.support.reason=`WebNN FP16 WebGPU interop failed: ${String(a)}`,new Error(this.support.reason)}finally{this._releaseBuffer(n),this._releaseTensor(o)}this.support.available=!0}catch(i){throw this._releaseContext(),i}}_constant(e,t){return e.constant({dataType:"float16",shape:[...t.desc.dims]},Is(t,this.precision))}async _createExecution(e,t){if(this._disposed)throw new Error("OIDN WebNN executor is disposed");let i=new this._builderConstructor(this._context),o=new Map,n=new Map;o.set(this._model.spec.input,i.input("input",{dataType:"float16",shape:[1,this._model.inputChannels,t,e]})),n.set(this._model.spec.input,[this._model.inputChannels,t,e]);for(let f of this._model.spec.nodes){let d,h;if(f.op==="conv2d"){let m=n.get(f.input),g=this._model.convTensors.get(f.id),y=i.conv2d(o.get(f.input),this._constant(i,g.weight),{bias:this._constant(i,g.bias),padding:[1,1,1,1],inputLayout:"nchw",filterLayout:"oihw"});d=Rs(i,y,f.activation),h=[g.outputChannels,m[1],m[2]]}else if(f.op==="maxPool2d"){let m=n.get(f.input);d=i.maxPool2d(o.get(f.input),{windowDimensions:[2,2],strides:[2,2],padding:[0,m[1]%2,0,m[2]%2],layout:"nchw"}),h=[m[0],Math.ceil(m[1]/2),Math.ceil(m[2]/2)]}else if(f.op==="upsample2d"){let m=n.get(f.input);d=i.resample2d(o.get(f.input),{mode:"nearest-neighbor",axes:[2,3],scales:[2,2]}),h=[m[0],m[1]*2,m[2]*2]}else{let m=f.inputs.map(g=>n.get(g));if(m.some(g=>g[1]!==m[0][1]||g[2]!==m[0][2]))throw new Error(`WebNN concat ${f.id} has mismatched spatial shapes`);d=i.concat(f.inputs.map(g=>o.get(g)),1),h=[m.reduce((g,y)=>g+y[0],0),m[0][1],m[0][2]]}o.set(f.id,d),n.set(f.id,h)}let a,s,u,l,c,p;try{return a=this._resources.track("ml-graph",await i.build({output:o.get(this._model.spec.output)})),s=this._resources.track("ml-tensor",await this._context.createExportableTensor({dataType:"float16",shape:[1,this._model.inputChannels,t,e],writable:!0},this._device)),u=this._resources.track("ml-tensor",await this._context.createExportableTensor({dataType:"float16",shape:[1,this._model.outputChannels,t,e],readable:!0},this._device)),l=this._resources.track("gpu-buffer",this._device.createBuffer({label:`oidn/webnn/output/${e}x${t}`,size:e*t*4*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST})),c=this._resources.track("gpu-buffer",Ea(this._device,`oidn/webnn/input/${e}x${t}`,[e,t,this._model.inputChannels])),p=this._resources.track("gpu-buffer",Ea(this._device,`oidn/webnn/output/${e}x${t}`,[e,t])),{graph:a,inputTensor:s,outputTensor:u,outputBuffer:l,inputUniform:c,outputUniform:p,width:e,height:t,lastUsed:++this._clock}}catch(f){throw this._releaseBuffer(p),this._releaseBuffer(c),this._releaseBuffer(l),this._releaseTensor(u),this._releaseTensor(s),this._releaseGraph(a),f}}async _execution(e,t){let i=`${e}x${t}`,o=this._shapeCache.get(i);if(!o){let n=this._shapePromises.get(i);n||(n=(async()=>{this._pendingCreationCount++;try{return await this._createExecution(e,t)}finally{this._pendingCreationCount--}})(),this._shapePromises.set(i,n));try{if(o=await n,this._disposed)throw this._destroyExecution(o),new Error("OIDN WebNN executor is disposed");this._shapeCache.set(i,o)}finally{this._shapePromises.get(i)===n&&this._shapePromises.delete(i)}if(this._shapeCache.size>this._shapeCacheSize){let a=[...this._shapeCache.entries()].filter(([s])=>s!==i).sort((s,u)=>s[1].lastUsed-u[1].lastUsed)[0];a&&(this._shapeCache.delete(a[0]),this._retireExecution(a[1]))}}return o.lastUsed=++this._clock,o}async prewarm(e){for(let t of e)await this._execution(t.width,t.height)}async execute(e,t,i){let o=this._model.inputChannels/3;if(e.length!==o)throw new Error(`OIDN WebNN expected ${o} input buffers, got ${e.length}`);let n=await this._execution(t,i),a=this._resources.track("gpu-buffer",await this._context.exportToGPU(n.inputTensor));try{let u=e.map((f,d)=>({binding:d,resource:{buffer:f}}));u.push({binding:o,resource:{buffer:a}}),u.push({binding:o+1,resource:{buffer:n.inputUniform}});let l=this._device.createBindGroup({label:"oidn/webnn/input-bindings",layout:this._inputPipeline.getBindGroupLayout(0),entries:u}),c=this._device.createCommandEncoder({label:"oidn/webnn/input-pack"}),p=c.beginComputePass();p.setPipeline(this._inputPipeline),p.setBindGroup(0,l),p.dispatchWorkgroups(Math.ceil(t/Ke),Math.ceil(i/Ke),this._model.inputChannels),p.end(),this._device.queue.submit([c.finish()])}finally{this._releaseBuffer(a)}this._context.dispatch(n.graph,{input:n.inputTensor},{output:n.outputTensor});let s=this._resources.track("gpu-buffer",await this._context.exportToGPU(n.outputTensor));try{let u=this._device.createBindGroup({label:"oidn/webnn/output-bindings",layout:this._outputPipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:{buffer:n.outputBuffer}},{binding:2,resource:{buffer:n.outputUniform}}]}),l=this._device.createCommandEncoder({label:"oidn/webnn/output-unpack"}),c=l.beginComputePass();c.setPipeline(this._outputPipeline),c.setBindGroup(0,u),c.dispatchWorkgroups(Math.ceil(t/Ke),Math.ceil(i/Ke)),c.end(),this._device.queue.submit([l.finish()])}finally{this._releaseBuffer(s)}return n.outputBuffer}async executeCPU(e,t,i){let o=await this._execution(t,i),n=t*i,a=new _e(n*this._model.inputChannels);for(let l=0;l<n;l++)for(let c=0;c<this._model.inputChannels;c++)a[c*n+l]=e[l*this._model.inputChannels+c];this._context.writeTensor(o.inputTensor,a),this._context.dispatch(o.graph,{input:o.inputTensor},{output:o.outputTensor});let s=new _e(await this._context.readTensor(o.outputTensor)),u=new Float32Array(n*this._model.outputChannels);for(let l=0;l<n;l++)for(let c=0;c<this._model.outputChannels;c++)u[l*this._model.outputChannels+c]=s[c*n+l];return u}_destroyExecution(e){this._releaseGraph(e.graph),this._releaseTensor(e.inputTensor),this._releaseTensor(e.outputTensor),this._releaseBuffer(e.outputBuffer),this._releaseBuffer(e.inputUniform),this._releaseBuffer(e.outputUniform)}_retireExecution(e){this._retiredExecutions.add(e),this._device.queue.onSubmittedWorkDone().catch(()=>{}).then(()=>{this._retiredExecutions.delete(e),this._destroyExecution(e)})}_releaseBuffer(e){this._resources.release("gpu-buffer",e,()=>e.destroy())}_releaseTensor(e){this._resources.release("ml-tensor",e,()=>e.destroy())}_releaseGraph(e){this._resources.release("ml-graph",e,()=>e.destroy?.())}_releaseContext(){this._resources.release("ml-context",this._context,()=>this._context.destroy?.())}getResourceInfo(){return this._resources.snapshot(this._pendingCreationCount+this._retiredExecutions.size)}dispose(){if(!this._disposed){this._disposed=!0;for(let e of this._shapeCache.values())this._destroyExecution(e);this._shapeCache.clear();for(let e of this._retiredExecutions)this._destroyExecution(e);this._retiredExecutions.clear(),this._shapePromises.clear(),this._releaseContext()}}};var Os="https://github.com/pissang/oidn-webgpu/blob/main/docs/migration-0.7.md",zs={maxTileSize:"`maxTileSize` is deprecated and has no effect. Remove it.",dynamicTile:"`dynamicTile` is deprecated and has no effect. Remove it; `targetSubmitMs` sets the GPU time per submission.",tileOverlap:"`tileOverlap` is deprecated and has no effect; tiles always use the default overlap. Remove it.",tiling:"`tiling` was removed and has no effect, except that `'none'` still selects `priority: 'throughput'`. Pass `priority: 'throughput'` to `denoise` instead of `tiling: 'none'`, and remove other values.",quality:"`quality` was removed and has no effect. Remove it.",wholeImage:"`wholeImage` is deprecated. Pass `priority: 'throughput'` instead of `wholeImage: true`, and remove `wholeImage: false` (`priority: 'responsive'` is the default).",tileExecute:"`tileExecute` is deprecated. Use `denoise`, which returns a promise and takes an AbortSignal.",initUNetFromURL:"`initUNetFromURL` is deprecated. Use `loadDenoiser(url, { device, ...options })`.",initUNetFromBuffer:"`initUNetFromBuffer` is deprecated. Use `loadDenoiser(buffer, { device, ...options })`.",engine:"The top-level `engine` option is deprecated. Use `experimental.engine`.",kernel:"The top-level `kernel` option is deprecated. Use `experimental.kernel`.",gemm:"The top-level `gemm` option is deprecated. Use `experimental.gemm`.",subgroupMatrix:"The top-level `subgroupMatrix` option is deprecated. Use `experimental.subgroupMatrix`.",aux:"`aux` is deprecated; it is inferred from the weights. Remove it.",profileNextExecution:"`profileNextExecution` is deprecated. Pass `profile: true` to `denoise`; the profile is in its result.",getLastExecutionProfile:"`getLastExecutionProfile` is deprecated. Pass `profile: true` to `denoise`; the profile is in its result."},Ns=r=>console.warn(r),Ds=Ns,Aa=new Set;function Us(r){return`oidn-webgpu: ${zs[r]} See ${Os}`}function Ae(r){Aa.has(r)||(Aa.add(r),Ds(Us(r)))}var Ls=512;function Ia(r){r.tiling!==void 0&&Ae("tiling"),r.quality!==void 0&&Ae("quality")}function Fs(r){if(r!==void 0&&r!=="responsive"&&r!=="throughput")throw new Error(`Unsupported priority: ${JSON.stringify(r)}`)}function Ca(r){let e=r.experimental??{};for(let t of["engine","kernel","gemm","subgroupMatrix","aux","maxTileSize","dynamicTile"])r[t]!==void 0&&Ae(t);return Ia(r),{aux:r.aux,hdr:r.hdr||!1,hdrTransfer:r.hdrTransfer??"pu",precision:r.precision,modelSpec:r.modelSpec,engine:e.engine??r.engine??"auto",kernel:e.kernel??r.kernel,gemm:e.gemm??r.gemm,subgroupMatrix:e.subgroupMatrix??r.subgroupMatrix,targetSubmitMs:r.targetSubmitMs,defaultPriority:r.tiling==="none"?"throughput":"responsive"}}function Zr(r,e){return Fs(r.priority),Ia(r),r.wholeImage!==void 0&&Ae("wholeImage"),r.tileOverlap!==void 0&&Ae("tileOverlap"),r.priority?r.priority:r.wholeImage!==void 0?r.wholeImage?"throughput":"responsive":r.tiling==="none"?"throughput":e}function Jr(r,e){return{priority:Zr(r,e),inputScale:Xs(r.inputScale)}}var Ws=2**-126,Gs=2**126;function Xs(r){if(r===void 0)return;let e=Math.fround(r);if(!(e>=Ws&&e<=Gs))throw new Error(`inputScale must be between 2^-126 and 2^126, got ${r}`);return e}var Gi=class{automaticKernels;fixedTileSize;controller;constructor(e,t,i){this.automaticKernels=t,this.fixedTileSize=i,this.controller=i===void 0?new Ft(Ls,e===void 0?{}:{targetTileTimeMs:e}):new Ft(i,!1)}resolve(e,t){return{whole:e==="throughput"&&t(),controller:this.controller,automatic:(this.automaticKernels??!1)&&this.fixedTileSize===void 0}}};var Hs=100;function Ys(r,e){return Math.ceil(r/e)*e}function Xi(r){return r.data instanceof GPUBuffer||r.data instanceof GPUTexture}var Nt=()=>typeof performance>"u"?Date.now():performance.now();function Vs(r){let e=[...r].sort((i,o)=>i-o),t=Math.floor(e.length/2);return{min:e[0],median:e.length%2?e[t]:(e[t-1]+e[t])/2,mean:e.reduce((i,o)=>i+o,0)/e.length,max:e[e.length-1]}}var Hi=class{_session;_params;_done;_state="active";_scheduledTimer;_scheduledAnimationFrame;_resumeLayered;_unregisterDeviceLoss=()=>!1;_gpuErrors=[];_cpuControl={isActive:()=>this._active,scoped:e=>this._scoped(e)};_width;_height;_imageSize;_route;_fallbackPlan;_plan;_defaultPlanner;_hdr;_rawData;_inputScale=1;_outputImageData;_scheduling;_executionStartTime;_tileTimesMs=[];_profileImage;_layerTimes=new Map;_imageProfile;constructor(e,t,i,o){this._session=e,this._params=t,this._done=o;let n=e,{color:a,albedo:s,normal:u}=t;if(this._scheduling=t.scheduling??"event-loop",n.aux&&(!s||!u))throw new Error("Normal map and albedo map are both required");if(!n.aux&&(s||u))throw new Error("Normal map and albedo map are not required");let l=this._width=a.width,c=this._height=a.height;this._imageSize=`${l}x${c}`;let p=this._route=n.resolveRoute(l,c,t.priority),f=p.whole?Ys(Math.max(l,c),16):p.controller.tileSize;this._fallbackPlan=Fe(l,c,f,n.defaultTileOverlap),this._plan=this._fallbackPlan;let d;if(p.automatic&&!p.whole){let m=n.device.limits,g=Math.min(m.maxStorageBufferBindingSize,m.maxBufferSize);if([a,s,u].every(y=>y===void 0||y.data instanceof GPUBuffer&&y.data.size<=g)){let y=n.defaultGPUTilePlanner;d=y?.width===l&&y.height===c?y:n.createTilePlanner(l,c)}}this._defaultPlanner=d,n.defaultGPUTilePlanner=d;let h=this._hdr=n.hdr;if(Xi(a))h&&t.inputScale!==void 0&&(this._inputScale=t.inputScale);else{let m=this._rawData=n.tiles.processImageData(a,s,u,h);if(h){let g=n.aux?9:3;this._inputScale=t.inputScale??ar({data:m.subarray(0,l*c*g),channels:g})}}this._outputImageData=Xi(a)?void 0:this._makeImageData(l,c),this._executionStartTime=Nt(),this._profileImage=n.profileNextImage===!0||i&&n.canProfile(),n.profileNextImage=!1}start(){return this._unregisterDeviceLoss=this._session.deviceLoss.register(this._settleError),this._startExecution().catch(this._settleError),this.abort}abort=()=>{this._state==="active"&&(this._state="aborted",this._cancelScheduledTile(),this._unregisterDeviceLoss())};get _active(){return this._state==="active"}_makeImageData(e,t){return this._hdr?{data:new Float32Array(e*t*4),width:e,height:t}:new ImageData(e,t)}_cancelScheduledTile(){this._scheduledTimer!==void 0&&(clearTimeout(this._scheduledTimer),this._scheduledTimer=void 0),this._scheduledAnimationFrame!==void 0&&typeof cancelAnimationFrame<"u"&&(cancelAnimationFrame(this._scheduledAnimationFrame),this._scheduledAnimationFrame=void 0),this._resumeLayered?.(),this._resumeLayered=void 0}_scheduleNextTile(e){if(this._scheduling==="event-loop"||typeof requestAnimationFrame>"u")this._scheduledTimer=setTimeout(()=>{this._scheduledTimer=void 0,e()},0);else{let t=()=>{this._cancelScheduledTile(),e()};this._scheduledAnimationFrame=requestAnimationFrame(t),this._scheduledTimer=setTimeout(t,Hs)}}_settleError=e=>{if(this._state!=="active")return;this._state="settled",this._cancelScheduledTile(),this._unregisterDeviceLoss();let{error:t}=this._params;if(t)try{Promise.resolve(t(e)).catch(Ba)}catch(i){Ba(i)}else console.error("OIDN execution failed",e)};_scoped(e){let t=this._session.device;t.pushErrorScope("out-of-memory"),t.pushErrorScope("validation");try{return e()}finally{let i=t.popErrorScope(),o=t.popErrorScope();this._gpuErrors.push(i.catch(()=>null),o.catch(()=>null))}}async _submissionsSucceeded(){let e=await Promise.all(this._gpuErrors.splice(0));if(!this._active)return!1;let t=e.find(i=>i!==null);return t&&this._settleError(t),!t}async _complete(e,t){this._session.lastExecution=t;let{route:i,parts:o,durationMs:n,submitMs:a}=t,s={route:i,parts:o,durationMs:n,submitMs:a};await this._done(e,s,this._imageProfile),this._state==="active"&&(this._state="settled")}async _prepare(e){let t=this._session;t.automaticTilePreparation=e;try{return await e}finally{t.automaticTilePreparation===e&&(t.automaticTilePreparation=void 0)}}async _startExecution(){let e=this._session;for(;this._active&&e.automaticTilePreparation;)await e.automaticTilePreparation.catch(()=>{});if(!this._active)return;let t=e.native,i=this._defaultPlanner;if(i&&t){let{minTileSize:o,targetTileTimeMs:n}=this._route.controller,a=e.device.limits,s=e.layeredRoutes.get(this._imageSize),u=e.layeredInUse||s==="tiles"?void 0:t.currentLayered?.(this._width,this._height);if(!u&&!e.layeredInUse&&!this._profileImage&&e.layeredKernels(t)&&s!=="tiles"&&this._fallbackPlan.tiles.length>1){if(u=await this._prepare(e.activateLayeredNow(t,this._width,this._height,this._hdr,()=>this._active)),!this._active)return;e.layeredRoutes.set(this._imageSize,u?"strips":"tiles")}if(u){await this._runLayered(u);return}let l=e.releaseStagedBuffers();if(l&&await this._prepare(l),!this._active)return;let c=e.layeredInUse?void 0:t.retireLayered?.();if(c&&await this._prepare(c),!this._active)return;if(this._params.denoiseAlpha){this._defaultPlanner=e.defaultGPUTilePlanner=void 0,await this._executeTile(0);return}let p=()=>{let d=t.weightBuffers.reduce((h,m)=>h+m.size,0);return i.select(this._fallbackPlan,o,n,a,d,(h,m)=>t.tileFootprint(h,m))},f=p();for(;f;){let d=xt(f),h=t.prepareLargerTileShapes(d,()=>this._active);if(!h||await this._prepare(h)){this._plan=f;break}if(!this._active)return;i.rejectAllocation(f),f=p()}}else{let o=e.releaseStagedBuffers();if(o&&await this._prepare(o),!this._active)return;let n=e.layeredInUse?void 0:t?.retireLayered?.();n&&await this._prepare(n)}await this._executeTile(0)}async _executeTile(e){if(!this._active)return;let t=this._session,i=this._plan,{color:o,albedo:n,normal:a,progress:s}=this._params,u=this._width,l=this._height,c=i.tiles[e],p=Xi(o)?void 0:this._makeImageData(c.output.width,c.output.height),f=Nt();this._profileImage&&t.native.profileNextExecution();let d=Xi(o)?{color:o.data,albedo:n?.data,normal:a?.data}:this._rawData,h=await this._scoped(()=>t.executeTile(d,p,this._outputImageData,c,e===0&&i.tiles.length>1,u,l,this._hdr,this._params.denoiseAlpha,this._inputScale,this._cpuControl));if(!this._active)return;let m=t.device.queue.onSubmittedWorkDone().then(Nt);if(m.catch(()=>{}),this._profileImage){let w=await t.native.getLastExecutionProfile();for(let x of w?.layers??[])this._layerTimes.set(x.id,(this._layerTimes.get(x.id)??0)+x.durationMs)}if(!this._active)return;let g=this._outputImageData||{data:h,width:u,height:l};if(s&&await s({output:g,region:{...c.output},data:p,index:e,count:i.tiles.length}),!this._active)return;let y=e+1<i.tiles.length,v=await m;this._tileTimesMs.push(v-f),this._active&&(y?this._scheduleNextTile(()=>{this._active&&this._executeTile(e+1).catch(this._settleError)}):await this._finishTiles(g))}async _finishTiles(e){if(!await this._submissionsSucceeded())return;let t=this._session,i=this._plan,o=this._tileTimesMs,n=this._executionInfo(i.tiles.length===1?"whole":"tiles",i),a=!1,s=this._defaultPlanner;if(s&&s===t.defaultGPUTilePlanner){let l=t.native.tileWorkspaceVersion,c=t.tiles.conversion;a=!t.isWarmGPUTileWorkspace(this._imageSize,l),t.defaultGPUWorkspace={size:this._imageSize,version:l,conversion:c},(a||!this._profileImage)&&s.observe(i,o,a)}else t.defaultGPUWorkspace=void 0;let u=this._route.controller;if(!a&&!this._profileImage&&i===this._fallbackPlan&&i.tiles.length>1&&u.enabled&&u.observe(o),this._unregisterDeviceLoss(),this._profileImage){let l=[...this._layerTimes].map(([c,p])=>({id:c,durationMs:p}));this._imageProfile=t.lastImageProfile={totalMs:l.reduce((c,p)=>c+p.durationMs,0),layers:l}}await this._complete(e,n)}_executionInfo(e,t){let i=t.columns*t.rows,o=Vs(this._tileTimesMs);return{route:e,parts:i,durationMs:Nt()-this._executionStartTime,submitMs:o,width:this._width,height:this._height,columns:t.columns,rows:t.rows,overlap:t.overlap,inputPixelCount:t.inputPixelCount,inputShapeCount:t.inputShapeCount,tileCount:i,tileTimeMs:o,tileColumns:t.columns,tileRows:t.rows,tileOverlap:t.overlap}}async _runLayered(e){let t=this._session,{color:i,albedo:o,normal:n,progress:a}=this._params,s=this._width,u=this._height,l=[i.data,o?.data,n?.data].filter(d=>d instanceof GPUBuffer);t.layeredInUse=!0;let c={data:e.output,width:s,height:u},p,f;try{e.setInputScale(this._hdr?this._inputScale:1),this._profileImage&&(p=e.createProfile());let d=e.plan.jobs,h=d.filter(({kind:y})=>y==="output").length,m=0;for(let y=0;y<d.length;){if(!this._active)return;let v=e.nextBatch(y,this._route.controller.targetTileTimeMs),w=Nt();this._scoped(()=>e.submit(l,y,v.end,y===0&&!!a,!!this._params.denoiseAlpha,p));let x=t.device.queue.onSubmittedWorkDone().then(Nt);if(x.catch(()=>{}),a)for(let _ of d.slice(y,v.end)){if(!this._active)return;if(_.kind!=="output")continue;let{start:$,end:E}=_.rows,{outputX:k,outputWidth:A}=e.plan.columns[_.column];await a({output:c,region:{x:k,y:$,width:A,height:E-$},data:void 0,index:m++,count:h})}let b=await x-w;if(!await this._submissionsSucceeded())return;this._tileTimesMs.push(b),!this._profileImage&&this._active&&e.observeBatch(v,b),y=v.end,y<d.length&&this._active&&await new Promise(_=>{this._resumeLayered=_,this._scheduleNextTile(()=>{this._resumeLayered=void 0,_()})})}if(!this._active||(p&&(this._imageProfile=t.lastImageProfile=await p.read()),!this._active))return;let g=e.plan.columns.length;f=this._executionInfo("strips",{columns:g,rows:h/g,overlap:e.plan.overlap,inputPixelCount:e.plan.inputPixelCount,inputShapeCount:1}),this._unregisterDeviceLoss()}finally{p?.dispose(),t.layeredInUse=!1}await this._complete(c,f)}};function Ba(r){console.error("OIDN error callback failed",r)}var Yi=class{_device;_aux;_hdrTransfer;_native;_webnn;_conversion;constructor(e,t,i,o,n){this._device=e,this._aux=t,this._hdrTransfer=i,this._native=o,this._webnn=n}get conversion(){return this._conversion}releaseConversion(){this._conversion?.dispose(),this._conversion=void 0}processImageData(e,t,i,o){let n=e.data,a=n.length/4,s=this._aux?9:3,u=new Float32Array(a*s);if(t&&!i||i&&!t)throw new Error("Normal map and albedo map are both required");if(t&&i&&(t.width!==i.width||t.height!==i.height||e.width!==t.width||e.height!==t.height))throw new Error("Image size mismatch");let l=t?.data,c=i?.data,p=l instanceof Float32Array?1:255,f=c instanceof Float32Array?1:255;for(let d=0;d<n.length;d+=4){let h=d/4*s;for(let m=0;m<3;m++)o?u[h+m]=n[d+m]:u[h+m]=n[d+m]/255,l&&(u[h+m+3]=l[d+m]/p),c&&(u[h+m+6]=c[d+m]/f)}return u}_processCPUTile(e,t,i,o,n,a,s){let u=Math.min(i.width,o-i.x),l=Math.min(i.height,n-i.y),c=u*t,p=new Float32Array(c*l);for(let f=0;f<l;f++){let d=((f+i.y)*o+i.x)*t;p.set(e.subarray(d,d+c),f*c)}if(a&&(p=or({data:p,channels:t,inputScale:s,transfer:this._hdrTransfer})),u!==i.width||l!==i.height){let f=i.width*t,d=new Float32Array(f*i.height);for(let h=0;h<l;h++){let m=h*c;d.set(p.subarray(m,m+c),h*f)}p=d}return p}_writeTile(e,t,i,o,n,a){let{data:s,width:u}=e,l=i.x-t.x,c=i.y-t.y;for(let p=0;p<i.height;p++)for(let f=0;f<i.width;f++){let d=((p+c)*n+f+l)*3,h=((p+i.y)*u+(f+i.x))*4;for(let m=0;m<3;m++)a?s[h+m]=o[d+m]:s[h+m]=Math.min(Math.max(o[d+m]*255,0),255);e.data[h+3]=a?1:255}}executeTile=async(e,t,i,o,n,a,s,u,l,c,p)=>{let f=this._aux?9:3,d=new et(o.input.x,o.input.y,o.input.width,o.input.height),h=new et(o.output.x,o.output.y,o.output.width,o.output.height),m=d.width,g=d.height,y=this._device;if(!(e instanceof Float32Array)){let x=this._conversion??=new ui(y,u,this._hdrTransfer),b=this._native,_=b?y.createCommandEncoder({label:"oidn/tile"}):void 0,{color:$,albedo:E,normal:k}=e;x.setImageSize(a,s),x.setInputScale(u?c:1),x.setInputTile(d),n&&x.copyInputDataToOutput($,_);let A;if(b&&_&&$ instanceof GPUBuffer&&(!this._aux||E instanceof GPUBuffer&&k instanceof GPUBuffer))x.forwardPacked(_,this._aux?[$,E,k]:[$],b.packedInputBuffer(m,g),b.precision,a,s,d,l);else{let P=x.forward(a,s,d,$,this._aux?E:void 0,this._aux?k:void 0,l,_);A=this._aux?[P.color,P.albedo,P.normal]:[P.color]}if(b&&_)return x.setOutputTile(h,d),b.executeTile(_,A,m,g,P=>x.inverse(P,$,_));let I=await this._webnn.execute(A,m,g);return x.setOutputTile(h,d),x.inverse(I,$)}let v=this._processCPUTile(e,f,d,a,s,u,c),w=await(this._webnn?this._webnn.executeCPU(v,m,g):this._native.executeCPU(v,m,g,p));u&&(w=nr({data:w,channels:3,inputScale:c,transfer:this._hdrTransfer})),this._writeTile(i,d,h,w,d.width,u);for(let x=0;x<h.height;x++)for(let b=0;b<h.width;b++){let _=(x*h.width+b)*4,$=((x+h.y)*a+(b+h.x))*4;for(let E=0;E<4;E++)t.data[_+E]=i.data[$+E]}};dispose(){this.releaseConversion()}};function Ma(r,e){return Math.ceil(r/e)*e}var Vi=class{_active=new Set;_settled=!1;_reason;constructor(e){let t=e.lost;if(!t)return;let i=o=>{if(this._settled)return;this._settled=!0,this._reason=o;let n=[...this._active];this._active.clear();for(let a of n)a(o)};t.then(o=>i(new Error(`WebGPU device lost: ${o.message}`)),i)}get lost(){return this._settled}get activeCount(){return this._active.size}register(e){return this._active.add(e),this._settled&&(this._active.delete(e),queueMicrotask(()=>e(this._reason))),()=>this._active.delete(e)}},ji=class{device;modelSpec;inputChannels;deviceLoss;aux;hdr;hdrTransfer;tiling;defaultPriority;tiles;native;webnn;executeTile;createTilePlanner;layeredRoutes=new Map;_staged;_layeredQueue=Promise.resolve();_layeredPending=0;defaultGPUTilePlanner;defaultGPUWorkspace;automaticTilePreparation;layeredInUse=!1;lastExecution;profileNextImage=!1;lastImageProfile;constructor(e,t,i,o,n,a,s,u,l){this.device=e,this.modelSpec=t,this.inputChannels=i,this.deviceLoss=u,this.aux=o,this.hdr=n.hdr,this.hdrTransfer=n.hdrTransfer,this.native=a.native,this.webnn=a.webnn,this.defaultPriority=n.defaultPriority,this.tiling=new Gi(n.targetSubmitMs,s,l),this.tiles=new Yi(e,o,n.hdrTransfer,a.native,a.webnn),this.executeTile=a.executeTile??this.tiles.executeTile,this.createTilePlanner=a.createTilePlanner??((c,p)=>new pi(c,p))}get defaultTileOverlap(){return li(this.modelSpec.receptiveField)}resolveRoute(e,t,i){return this.tiling.resolve(i,()=>this.wholeImageFits(e,t))}wholeImageFits(e,t){let i=this.native;if(!i)return!0;let o=this.device.limits,n=Math.min(o.maxStorageBufferBindingSize,o.maxBufferSize),a=o.maxComputeWorkgroupsPerDimension;if(e*t*16>n)return!1;let s=Ma(e,16),u=Ma(t,16);if(Math.ceil(Math.max(s,u)/se)>a)return!1;let l=i.tileFootprint(s,u);return l!==void 0&&l.largestStorageBuffer<=n&&l.maxWorkgroups<=a}layeredKernels(e){return e.subgroupsAvailable||this.modelSpec===tt}isWarmGPUTileWorkspace(e,t){let i=this.defaultGPUWorkspace;return i?.size===e&&i.version===t&&i.conversion===this.tiles.conversion}stageLayered(e,t,i,o){return this._serializeLayered(()=>this._stageLayered(e,t,i,o))}async _stageLayered(e,t,i,o){let n=`${t}x${i}`;if(this._staged?.size===n)return!0;this._discardStaged();let a=()=>!this.deviceLoss.lost,s=await this._prepareLayered(e,t,i,o,a);return s?(this._discardStaged(),this._staged={size:n,prepared:s},!0):!1}activateLayeredNow(e,t,i,o,n){return this._serializeLayered(()=>this._activateLayered(e,t,i,o,n))}_serializeLayered(e){this._layeredPending++;let t=this._layeredQueue.then(e,e).finally(()=>{this._layeredPending--});return this._layeredQueue=t.catch(()=>{}),t}async _activateLayered(e,t,i,o,n){let a=()=>n()&&!this.deviceLoss.lost,s=this._staged,u;if(s?.size===`${t}x${i}`?(this._staged=void 0,u=s.prepared):(this._discardStaged(),u=await this._prepareLayered(e,t,i,o,a)),!!u){if(!a()){u.workspace?.dispose();return}return this.defaultGPUWorkspace=void 0,e.activateLayered(u,a,()=>this.tiles.releaseConversion())}}async _prepareLayered(e,t,i,o,n){let a;try{a=await e.prepareLayered(t,i,o,this.hdrTransfer,n,[],()=>this.tiles.conversion?.bufferBytes()??0)}catch{return}if(a&&!n()){a.workspace?.dispose();return}return a}get stagedLayeredSize(){return this._staged?.size}_discardStaged(){let e=this._staged;this._staged=void 0,e?.prepared.workspace?.dispose()}releaseStagedBuffers(){if(!(!this._layeredPending&&!this._staged?.prepared.workspace))return this._serializeLayered(async()=>{let e=this._staged;e?.prepared.workspace&&(e.prepared.workspace.dispose(),this._staged={size:e.size,prepared:{bands:e.prepared.bands}})})}canProfile(){return!!this.native&&!!this.device.features?.has("timestamp-query")}dispose(){this._discardStaged(),this.layeredRoutes.clear(),this.tiles.dispose(),this.native?.dispose(),this.webnn?.dispose()}};function Ra(){return new DOMException("The denoise operation was aborted.","AbortError")}function js(r,e,t){return t.engine==="webnn"?{webnn:new zt(r,e,{precision:t.precision})}:{native:new kt(r,e,{precision:t.precision,kernel:t.kernel,gemm:t.gemm,subgroupMatrix:t.subgroupMatrix})}}function qs(r){let{enabled:e,tileSize:t,minTileSize:i,maxTileSize:o,targetTileTimeMs:n}=r.tiling.controller;return{enabled:e,currentTileSize:t,minTileSize:i,maxTileSize:o,targetTileTimeMs:n}}function Ks(r){return{configured:r.kernelSetting,gemm:r.gemm,maxSpatialInputBlocks:r.maxSpatialInputBlocks,subgroupsAvailable:r.subgroupsAvailable,subgroupMatrix:r.subgroupMatrix}}var eo=class{_device;_engine;_session;constructor(e,t,i={},o={}){let n=Ca(i);this._engine=n.engine;let a=n.modelSpec??Gt(e),s=di(e,a),u=n.aux??s.inputChannels===9,l=u?9:3;if(s.inputChannels!==l)throw new Error(`OIDN model expects ${s.inputChannels} input channels, but aux=${u} provides ${l}`);this._device=t;let c=new Vi(t),p=(o.backend??js)(t,s,n),f=p.native,d=f?(a===Wt||a===tt)&&f.precision==="fp16"&&f.kernelSetting==="auto"&&n.gemm===void 0&&n.subgroupMatrix===void 0:void 0;this._session=new ji(t,s.spec,s.inputChannels,u,n,p,d,c,o.tileSize)}getDevice(){return this._device}async prepare(){let e=this._session;if(e.webnn){await e.webnn.prepare();let t=e.defaultTileOverlap,{tileSize:i,minTileSize:o}=e.tiling.controller;await e.webnn.prewarm([...new Set([i,o])].map(n=>({width:n+2*t,height:n+2*t})));return}await e.native.prepare()}async prepareForImage(e,t,i={}){let o=this._session,n=Zr(i,o.defaultPriority),a=o.resolveRoute(e,t,n),s=Fe(e,t,a.whole?Math.ceil(Math.max(e,t)/16)*16:a.controller.tileSize,o.defaultTileOverlap),u=xt(s),l=o.automaticTilePreparation;l&&await l.catch(()=>{});let c=`${e}x${t}`,p=o.native,f=o.layeredRoutes.get(c);if(!a.whole&&p&&a.automatic&&f!=="tiles"&&o.layeredKernels(p)&&s.tiles.length>1){if(p.currentLayered(e,t))return;let d=await o.stageLayered(p,e,t,o.hdr);if(o.layeredRoutes.set(c,d?"strips":"tiles"),d)return}await o.webnn?.prewarm(u),o.native?.prewarm(u)}getRuntimeInfo(){let e=this._session,t=e.native,i=e.webnn??t,o={kernel:t?Ks(t):void 0,webnn:e.webnn?.support,tileController:qs(e)};return{configuredEngine:this._engine,gpuEngine:e.webnn?"webnn":"wgsl",precision:i.precision,aux:e.aux,hdr:e.hdr,hdrTransfer:e.hdrTransfer,model:e.modelSpec.id,modelFamily:e.modelSpec.family,inputChannels:e.inputChannels,targetSubmitMs:e.tiling.controller.targetTileTimeMs,resources:i.getResourceInfo(),lastExecution:e.lastExecution,activeExecutionCount:e.deviceLoss.activeCount,debug:o,kernel:o.kernel,webnn:o.webnn,dynamicTile:o.tileController}}profileNextExecution(){return Ae("profileNextExecution"),this._session.canProfile()?(this._session.profileNextImage=!0,!0):!1}getLastExecutionProfile(){Ae("getLastExecutionProfile");let e=this._session.lastImageProfile;return e?Promise.resolve(e):void 0}denoise(e,t={}){let{signal:i,profile:o,progress:n,scheduling:a,denoiseAlpha:s}=t;return new Promise((u,l)=>{if(i?.aborted){l(Ra());return}let c=!1,p=()=>{c=!0,i?.removeEventListener("abort",f)},f=()=>{c||(p(),d.abort(),l(Ra()))},d=this._createRun({color:e.color,albedo:e.albedo,normal:e.normal,...Jr(t,this._session.defaultPriority),progress:n,scheduling:a,denoiseAlpha:s,error:h=>{c||(p(),l(h))}},o===!0,(h,m,g)=>{c||(p(),u(o===!0&&g?{output:h,stats:m,profile:g}:{output:h,stats:m}))});i?.addEventListener("abort",f,{once:!0}),d.start()})}tileExecute(e){Ae("tileExecute");let{color:t,albedo:i,normal:o,denoiseAlpha:n,scheduling:a,progress:s,done:u,error:l}=e;return this._createRun({color:t,albedo:i,normal:o,denoiseAlpha:n,scheduling:a,error:l,...Jr(e,this._session.defaultPriority),progress:s&&(({output:c,data:p,region:f,index:d,count:h})=>s(c,p,new et(f.x,f.y,f.width,f.height),d,h))},!1,c=>u(c)).start()}_createRun(e,t,i){return new Hi(this._session,e,t,i)}dispose(){this._session.dispose()}};var Oa=eo;async function za(){if(!navigator.gpu)throw new Error("WebGPU is not available");let r={powerPreference:"high-performance"},e=await navigator.gpu.requestAdapter(r);if(!e)throw new Error("No WebGPU adapter is available");let t={},i=[];e.features.has("timestamp-query")&&i.push("timestamp-query"),e.features.has("bgra8unorm-storage")&&i.push("bgra8unorm-storage"),e.features.has("shader-f16")&&i.push("shader-f16");for(let n of["subgroups","chromium-experimental-subgroup-matrix"])e.features.has(n)&&i.push(n);t.requiredFeatures=i;let o=e.limits;return t.requiredLimits={maxComputeWorkgroupStorageSize:o.maxComputeWorkgroupStorageSize,maxComputeWorkgroupsPerDimension:o.maxComputeWorkgroupsPerDimension,maxStorageBufferBindingSize:o.maxStorageBufferBindingSize,maxBufferSize:o.maxBufferSize,maxComputeWorkgroupSizeX:o.maxComputeWorkgroupSizeX,maxComputeInvocationsPerWorkgroup:o.maxComputeInvocationsPerWorkgroup},e.requestDevice(t)}var to=class{dims=[];paddedDims=[];layout="x";dataType="Float32";getByteSize(){let e=1;for(let t of this.paddedDims)e*=t;return this.dataType==="Float32"?e*=4:this.dataType==="Float16"&&(e*=2),e}},io=class{desc;data;constructor(e,t){this.desc=e,this.data=t}},ro=class{_view;offset=0;constructor(e){this._view=e}read(e){let t=this._view,i=this.offset;switch(this.offset+=e,e){case 1:return t.getUint8(i);case 2:return t.getUint16(i,!0);case 4:return t.getUint32(i,!0);case 8:return Number(t.getBigUint64(i,!0));default:throw new Error("unsupported read size")}}};function oo(r){let e=new Uint8Array(r),t=new ro(new DataView(r));if(t.read(2)!==16855)throw new Error("invalid or corrupted weights blob");let o=t.read(1),n=t.read(1);if(o!==2)throw new Error("unsupported weights blob version");let a=t.read(8);t.offset=a;let s=t.read(4),u=new Map;for(let l=0;l<s;++l){let c=new to,p=t.read(2),f=new TextDecoder().decode(e.subarray(t.offset,t.offset+p));t.offset+=p;let d=t.read(1);for(let v=0;v<d;++v)c.dims.push(t.read(4));c.paddedDims=[...c.dims],new TextDecoder().decode(e.subarray(t.offset,t.offset+d))==="oihw"&&(c.layout="oihw"),t.offset+=d;let m=String.fromCharCode(t.read(1));if(m==="f")c.dataType="Float32";else if(m==="h")c.dataType="Float16";else throw new Error("invalid tensor data type");let g=t.read(8),y=e.slice(g,g+c.getByteSize());u.set(f,new io(c,y))}return u}async function eu(r,e={}){let{device:t,...i}=e,o=t??await za(),n=oo(r),a=new Oa(n,o,i);return await a.prepare(),a}function tu(r){return r.buffer instanceof ArrayBuffer&&r.byteOffset===0&&r.byteLength===r.buffer.byteLength?r.buffer:new Uint8Array(r).buffer}async function Na(r,e){let t;if(typeof r=="string"||r instanceof URL){let i=await fetch(r);if(!i.ok)throw new Error(`Failed to load denoiser weights from ${String(r)}: HTTP ${i.status}`);t=await i.arrayBuffer()}else r instanceof Uint8Array?t=tu(r):t=r;return eu(t,e)}var iu=8,Da=iu**3,hp={cells:new Uint8Array(Da).fill(1),count:Da,shared:!0};var La=8192,ru=8*1024*1024;var xp=ru/512;var vp=new Int32Array([0,265,515,778,1030,1295,1541,1804,2060,2309,2575,2822,3082,3331,3593,3840,400,153,915,666,1430,1183,1941,1692,2460,2197,2975,2710,3482,3219,3993,3728,560,825,51,314,1590,1855,1077,1340,2620,2869,2111,2358,3642,3891,3129,3376,928,681,419,170,1958,1711,1445,1196,2988,2725,2479,2214,4010,3747,3497,3232,1120,1385,1635,1898,102,367,613,876,3180,3429,3695,3942,2154,2403,2665,2912,1520,1273,2035,1786,502,255,1013,764,3580,3317,4095,3830,2554,2291,3065,2800,1616,1881,1107,1370,598,863,85,348,3676,3925,3167,3414,2650,2899,2137,2384,1984,1737,1475,1226,966,719,453,204,4044,3781,3535,3270,3018,2755,2505,2240,2240,2505,2755,3018,3270,3535,3781,4044,204,453,719,966,1226,1475,1737,1984,2384,2137,2899,2650,3414,3167,3925,3676,348,85,863,598,1370,1107,1881,1616,2800,3065,2291,2554,3830,4095,3317,3580,764,1013,255,502,1786,2035,1273,1520,2912,2665,2403,2154,3942,3695,3429,3180,876,613,367,102,1898,1635,1385,1120,3232,3497,3747,4010,2214,2479,2725,2988,1196,1445,1711,1958,170,419,681,928,3376,3129,3891,3642,2358,2111,2869,2620,1340,1077,1855,1590,314,51,825,560,3728,3993,3219,3482,2710,2975,2197,2460,1692,1941,1183,1430,666,915,153,400,3840,3593,3331,3082,2822,2575,2309,2060,1804,1541,1295,1030,778,515,265,0]),qi=new Int32Array([-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,9,8,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,2,10,0,2,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,8,3,2,10,8,10,9,8,-1,-1,-1,-1,-1,-1,-1,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,8,11,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,11,2,1,9,11,9,8,11,-1,-1,-1,-1,-1,-1,-1,3,10,1,11,10,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,10,1,0,8,10,8,11,10,-1,-1,-1,-1,-1,-1,-1,3,9,0,3,11,9,11,10,9,-1,-1,-1,-1,-1,-1,-1,9,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,7,3,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,1,9,4,7,1,7,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,4,7,3,0,4,1,2,10,-1,-1,-1,-1,-1,-1,-1,9,2,10,9,0,2,8,4,7,-1,-1,-1,-1,-1,-1,-1,2,10,9,2,9,7,2,7,3,7,9,4,-1,-1,-1,-1,8,4,7,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,4,7,11,2,4,2,0,4,-1,-1,-1,-1,-1,-1,-1,9,0,1,8,4,7,2,3,11,-1,-1,-1,-1,-1,-1,-1,4,7,11,9,4,11,9,11,2,9,2,1,-1,-1,-1,-1,3,10,1,3,11,10,7,8,4,-1,-1,-1,-1,-1,-1,-1,1,11,10,1,4,11,1,0,4,7,11,4,-1,-1,-1,-1,4,7,8,9,0,11,9,11,10,11,0,3,-1,-1,-1,-1,4,7,11,4,11,9,9,11,10,-1,-1,-1,-1,-1,-1,-1,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,5,4,1,5,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,5,4,8,3,5,3,1,5,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,10,4,9,5,-1,-1,-1,-1,-1,-1,-1,5,2,10,5,4,2,4,0,2,-1,-1,-1,-1,-1,-1,-1,2,10,5,3,2,5,3,5,4,3,4,8,-1,-1,-1,-1,9,5,4,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,0,8,11,4,9,5,-1,-1,-1,-1,-1,-1,-1,0,5,4,0,1,5,2,3,11,-1,-1,-1,-1,-1,-1,-1,2,1,5,2,5,8,2,8,11,4,8,5,-1,-1,-1,-1,10,3,11,10,1,3,9,5,4,-1,-1,-1,-1,-1,-1,-1,4,9,5,0,8,1,8,10,1,8,11,10,-1,-1,-1,-1,5,4,0,5,0,11,5,11,10,11,0,3,-1,-1,-1,-1,5,4,8,5,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,9,7,8,5,7,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,3,0,9,5,3,5,7,3,-1,-1,-1,-1,-1,-1,-1,0,7,8,0,1,7,1,5,7,-1,-1,-1,-1,-1,-1,-1,1,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,7,8,9,5,7,10,1,2,-1,-1,-1,-1,-1,-1,-1,10,1,2,9,5,0,5,3,0,5,7,3,-1,-1,-1,-1,8,0,2,8,2,5,8,5,7,10,5,2,-1,-1,-1,-1,2,10,5,2,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,7,9,5,7,8,9,3,11,2,-1,-1,-1,-1,-1,-1,-1,9,5,7,9,7,2,9,2,0,2,7,11,-1,-1,-1,-1,2,3,11,0,1,8,1,7,8,1,5,7,-1,-1,-1,-1,11,2,1,11,1,7,7,1,5,-1,-1,-1,-1,-1,-1,-1,9,5,8,8,5,7,10,1,3,10,3,11,-1,-1,-1,-1,5,7,0,5,0,9,7,11,0,1,0,10,11,10,0,-1,11,10,0,11,0,3,10,5,0,8,0,7,5,7,0,-1,11,10,5,7,11,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,0,1,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,1,9,8,5,10,6,-1,-1,-1,-1,-1,-1,-1,1,6,5,2,6,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,6,5,1,2,6,3,0,8,-1,-1,-1,-1,-1,-1,-1,9,6,5,9,0,6,0,2,6,-1,-1,-1,-1,-1,-1,-1,5,9,8,5,8,2,5,2,6,3,2,8,-1,-1,-1,-1,2,3,11,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,0,8,11,2,0,10,6,5,-1,-1,-1,-1,-1,-1,-1,0,1,9,2,3,11,5,10,6,-1,-1,-1,-1,-1,-1,-1,5,10,6,1,9,2,9,11,2,9,8,11,-1,-1,-1,-1,6,3,11,6,5,3,5,1,3,-1,-1,-1,-1,-1,-1,-1,0,8,11,0,11,5,0,5,1,5,11,6,-1,-1,-1,-1,3,11,6,0,3,6,0,6,5,0,5,9,-1,-1,-1,-1,6,5,9,6,9,11,11,9,8,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,4,7,3,6,5,10,-1,-1,-1,-1,-1,-1,-1,1,9,0,5,10,6,8,4,7,-1,-1,-1,-1,-1,-1,-1,10,6,5,1,9,7,1,7,3,7,9,4,-1,-1,-1,-1,6,1,2,6,5,1,4,7,8,-1,-1,-1,-1,-1,-1,-1,1,2,5,5,2,6,3,0,4,3,4,7,-1,-1,-1,-1,8,4,7,9,0,5,0,6,5,0,2,6,-1,-1,-1,-1,7,3,9,7,9,4,3,2,9,5,9,6,2,6,9,-1,3,11,2,7,8,4,10,6,5,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,2,4,2,0,2,7,11,-1,-1,-1,-1,0,1,9,4,7,8,2,3,11,5,10,6,-1,-1,-1,-1,9,2,1,9,11,2,9,4,11,7,11,4,5,10,6,-1,8,4,7,3,11,5,3,5,1,5,11,6,-1,-1,-1,-1,5,1,11,5,11,6,1,0,11,7,11,4,0,4,11,-1,0,5,9,0,6,5,0,3,6,11,6,3,8,4,7,-1,6,5,9,6,9,11,4,7,9,7,11,9,-1,-1,-1,-1,10,4,9,6,4,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,10,6,4,9,10,0,8,3,-1,-1,-1,-1,-1,-1,-1,10,0,1,10,6,0,6,4,0,-1,-1,-1,-1,-1,-1,-1,8,3,1,8,1,6,8,6,4,6,1,10,-1,-1,-1,-1,1,4,9,1,2,4,2,6,4,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,9,2,4,9,2,6,4,-1,-1,-1,-1,0,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,3,2,8,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,10,4,9,10,6,4,11,2,3,-1,-1,-1,-1,-1,-1,-1,0,8,2,2,8,11,4,9,10,4,10,6,-1,-1,-1,-1,3,11,2,0,1,6,0,6,4,6,1,10,-1,-1,-1,-1,6,4,1,6,1,10,4,8,1,2,1,11,8,11,1,-1,9,6,4,9,3,6,9,1,3,11,6,3,-1,-1,-1,-1,8,11,1,8,1,0,11,6,1,9,1,4,6,4,1,-1,3,11,6,3,6,0,0,6,4,-1,-1,-1,-1,-1,-1,-1,6,4,8,11,6,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,10,6,7,8,10,8,9,10,-1,-1,-1,-1,-1,-1,-1,0,7,3,0,10,7,0,9,10,6,7,10,-1,-1,-1,-1,10,6,7,1,10,7,1,7,8,1,8,0,-1,-1,-1,-1,10,6,7,10,7,1,1,7,3,-1,-1,-1,-1,-1,-1,-1,1,2,6,1,6,8,1,8,9,8,6,7,-1,-1,-1,-1,2,6,9,2,9,1,6,7,9,0,9,3,7,3,9,-1,7,8,0,7,0,6,6,0,2,-1,-1,-1,-1,-1,-1,-1,7,3,2,6,7,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,11,10,6,8,10,8,9,8,6,7,-1,-1,-1,-1,2,0,7,2,7,11,0,9,7,6,7,10,9,10,7,-1,1,8,0,1,7,8,1,10,7,6,7,10,2,3,11,-1,11,2,1,11,1,7,10,6,1,6,7,1,-1,-1,-1,-1,8,9,6,8,6,7,9,1,6,11,6,3,1,3,6,-1,0,9,1,11,6,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,8,0,7,0,6,3,11,0,11,6,0,-1,-1,-1,-1,7,11,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,1,9,8,3,1,11,7,6,-1,-1,-1,-1,-1,-1,-1,10,1,2,6,11,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,8,6,11,7,-1,-1,-1,-1,-1,-1,-1,2,9,0,2,10,9,6,11,7,-1,-1,-1,-1,-1,-1,-1,6,11,7,2,10,3,10,8,3,10,9,8,-1,-1,-1,-1,7,2,3,6,2,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,0,8,7,6,0,6,2,0,-1,-1,-1,-1,-1,-1,-1,2,7,6,2,3,7,0,1,9,-1,-1,-1,-1,-1,-1,-1,1,6,2,1,8,6,1,9,8,8,7,6,-1,-1,-1,-1,10,7,6,10,1,7,1,3,7,-1,-1,-1,-1,-1,-1,-1,10,7,6,1,7,10,1,8,7,1,0,8,-1,-1,-1,-1,0,3,7,0,7,10,0,10,9,6,10,7,-1,-1,-1,-1,7,6,10,7,10,8,8,10,9,-1,-1,-1,-1,-1,-1,-1,6,8,4,11,8,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,6,11,3,0,6,0,4,6,-1,-1,-1,-1,-1,-1,-1,8,6,11,8,4,6,9,0,1,-1,-1,-1,-1,-1,-1,-1,9,4,6,9,6,3,9,3,1,11,3,6,-1,-1,-1,-1,6,8,4,6,11,8,2,10,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,11,0,6,11,0,4,6,-1,-1,-1,-1,4,11,8,4,6,11,0,2,9,2,10,9,-1,-1,-1,-1,10,9,3,10,3,2,9,4,3,11,3,6,4,6,3,-1,8,2,3,8,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,0,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,4,2,4,6,4,3,8,-1,-1,-1,-1,1,9,4,1,4,2,2,4,6,-1,-1,-1,-1,-1,-1,-1,8,1,3,8,6,1,8,4,6,6,10,1,-1,-1,-1,-1,10,1,0,10,0,6,6,0,4,-1,-1,-1,-1,-1,-1,-1,4,6,3,4,3,8,6,10,3,0,3,9,10,9,3,-1,10,9,4,6,10,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,5,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,5,11,7,6,-1,-1,-1,-1,-1,-1,-1,5,0,1,5,4,0,7,6,11,-1,-1,-1,-1,-1,-1,-1,11,7,6,8,3,4,3,5,4,3,1,5,-1,-1,-1,-1,9,5,4,10,1,2,7,6,11,-1,-1,-1,-1,-1,-1,-1,6,11,7,1,2,10,0,8,3,4,9,5,-1,-1,-1,-1,7,6,11,5,4,10,4,2,10,4,0,2,-1,-1,-1,-1,3,4,8,3,5,4,3,2,5,10,5,2,11,7,6,-1,7,2,3,7,6,2,5,4,9,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,6,0,6,2,6,8,7,-1,-1,-1,-1,3,6,2,3,7,6,1,5,0,5,4,0,-1,-1,-1,-1,6,2,8,6,8,7,2,1,8,4,8,5,1,5,8,-1,9,5,4,10,1,6,1,7,6,1,3,7,-1,-1,-1,-1,1,6,10,1,7,6,1,0,7,8,7,0,9,5,4,-1,4,0,10,4,10,5,0,3,10,6,10,7,3,7,10,-1,7,6,10,7,10,8,5,4,10,4,8,10,-1,-1,-1,-1,6,9,5,6,11,9,11,8,9,-1,-1,-1,-1,-1,-1,-1,3,6,11,0,6,3,0,5,6,0,9,5,-1,-1,-1,-1,0,11,8,0,5,11,0,1,5,5,6,11,-1,-1,-1,-1,6,11,3,6,3,5,5,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,11,9,11,8,11,5,6,-1,-1,-1,-1,0,11,3,0,6,11,0,9,6,5,6,9,1,2,10,-1,11,8,5,11,5,6,8,0,5,10,5,2,0,2,5,-1,6,11,3,6,3,5,2,10,3,10,5,3,-1,-1,-1,-1,5,8,9,5,2,8,5,6,2,3,8,2,-1,-1,-1,-1,9,5,6,9,6,0,0,6,2,-1,-1,-1,-1,-1,-1,-1,1,5,8,1,8,0,5,6,8,3,8,2,6,2,8,-1,1,5,6,2,1,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,6,1,6,10,3,8,6,5,6,9,8,9,6,-1,10,1,0,10,0,6,9,5,0,5,6,0,-1,-1,-1,-1,0,3,8,5,6,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,5,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,7,5,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,11,7,5,8,3,0,-1,-1,-1,-1,-1,-1,-1,5,11,7,5,10,11,1,9,0,-1,-1,-1,-1,-1,-1,-1,10,7,5,10,11,7,9,8,1,8,3,1,-1,-1,-1,-1,11,1,2,11,7,1,7,5,1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,7,1,7,5,7,2,11,-1,-1,-1,-1,9,7,5,9,2,7,9,0,2,2,11,7,-1,-1,-1,-1,7,5,2,7,2,11,5,9,2,3,2,8,9,8,2,-1,2,5,10,2,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,8,2,0,8,5,2,8,7,5,10,2,5,-1,-1,-1,-1,9,0,1,5,10,3,5,3,7,3,10,2,-1,-1,-1,-1,9,8,2,9,2,1,8,7,2,10,2,5,7,5,2,-1,1,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,7,0,7,1,1,7,5,-1,-1,-1,-1,-1,-1,-1,9,0,3,9,3,5,5,3,7,-1,-1,-1,-1,-1,-1,-1,9,8,7,5,9,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,5,8,4,5,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,5,0,4,5,11,0,5,10,11,11,3,0,-1,-1,-1,-1,0,1,9,8,4,10,8,10,11,10,4,5,-1,-1,-1,-1,10,11,4,10,4,5,11,3,4,9,4,1,3,1,4,-1,2,5,1,2,8,5,2,11,8,4,5,8,-1,-1,-1,-1,0,4,11,0,11,3,4,5,11,2,11,1,5,1,11,-1,0,2,5,0,5,9,2,11,5,4,5,8,11,8,5,-1,9,4,5,2,11,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,5,10,3,5,2,3,4,5,3,8,4,-1,-1,-1,-1,5,10,2,5,2,4,4,2,0,-1,-1,-1,-1,-1,-1,-1,3,10,2,3,5,10,3,8,5,4,5,8,0,1,9,-1,5,10,2,5,2,4,1,9,2,9,4,2,-1,-1,-1,-1,8,4,5,8,5,3,3,5,1,-1,-1,-1,-1,-1,-1,-1,0,4,5,1,0,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,4,5,8,5,3,9,0,5,0,3,5,-1,-1,-1,-1,9,4,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,11,7,4,9,11,9,10,11,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,7,9,11,7,9,10,11,-1,-1,-1,-1,1,10,11,1,11,4,1,4,0,7,4,11,-1,-1,-1,-1,3,1,4,3,4,8,1,10,4,7,4,11,10,11,4,-1,4,11,7,9,11,4,9,2,11,9,1,2,-1,-1,-1,-1,9,7,4,9,11,7,9,1,11,2,11,1,0,8,3,-1,11,7,4,11,4,2,2,4,0,-1,-1,-1,-1,-1,-1,-1,11,7,4,11,4,2,8,3,4,3,2,4,-1,-1,-1,-1,2,9,10,2,7,9,2,3,7,7,4,9,-1,-1,-1,-1,9,10,7,9,7,4,10,2,7,8,7,0,2,0,7,-1,3,7,10,3,10,2,7,4,10,1,10,0,4,0,10,-1,1,10,2,8,7,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,7,1,3,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,0,8,1,8,7,1,-1,-1,-1,-1,4,0,3,7,4,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,8,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,11,9,10,-1,-1,-1,-1,-1,-1,-1,0,1,10,0,10,8,8,10,11,-1,-1,-1,-1,-1,-1,-1,3,1,10,11,3,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,11,1,11,9,9,11,8,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,1,2,9,2,11,9,-1,-1,-1,-1,0,2,11,8,0,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,2,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,10,8,9,-1,-1,-1,-1,-1,-1,-1,9,10,2,0,9,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,0,1,8,1,10,8,-1,-1,-1,-1,1,10,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,8,9,1,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,9,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,3,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]);var ou=[[.5,0,0],[1,.5,0],[.5,1,0],[0,.5,0],[.5,0,1],[1,.5,1],[.5,1,1],[0,.5,1],[0,0,.5],[1,0,.5],[1,1,.5],[0,1,.5]],no=new Float32Array(256*16*4);for(let r=0;r<qi.length;r++)qi[r]<0?no[r*4+3]=-1:no.set(ou[qi[r]],r*4);var Fa=`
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
`;var ao=`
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

${Fa}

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
  int steps = min(size.x + size.y + size.z + 1,${La+3});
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
`;var Wa=`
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
`;var Ga=`#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(p*2.-1.,0.,1.);
}
`,cu=`#version 300 es
#define PICK
precision highp float;
precision highp int;
precision highp sampler2D;
const float EPS=0.0008;
const float INF=1.e7;
uniform vec3 probeOrigin,probeDirection;
layout(location=0) out highp uvec4 result;
`+ao+`
void main() {
  Hit hit=march(probeOrigin,probeDirection,0,INF);
  result=hit.id<=0 ? uvec4(0) :
    uvec4(uint(queryCell.x),uint(queryCell.y),uint(queryCell.z | (hit.id<<16)),floatBitsToUint(hit.t));
}
`,Xa=`#version 300 es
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
`,so=Xa+`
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

`+ao+Wa+`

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
`,lu=so+`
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
        vec3 attenuation = transmittance(inside,hit.t);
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
`,pu=Xa+`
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
`;var zp=5/Math.PI;var Ha=r=>r/1e3;var Ya={samples:[64,1,1e5,!0],bounces:[8,1,256,!0],specularDepth:[15,0,256,!0],diffuseDepth:[4,0,15,!0],scatterDepth:[6,0,15,!0],clamp:[20,0,5e3],antiAlias:[!0],globalIllumination:[!0],misReflect:[!0],misScatter:[!0],pixelated:[!1],sparseVolume:[!1],scale:[1,.25,2],sizeMode:["view",["view","custom"]],width:[1920,1,12e3,!0],height:[1080,1,12e3,!0],pass:["beauty",["beauty","clay","albedo","normal","depth","ao"]],shape:["cube",["cube","sphere","cylinder","brick","marching","clay"]],cellSize:[1,.1,1],scaleX:[1,.1,10],scaleY:[1,.1,10],scaleZ:[1,.1,10],edges:[!1],edgeWidth:[.025,.001,.4],edgeColor:[1579810,0,16777215,!0],grid:[!1],gridSpacing:[1,1,1024,!0],gridGroundOnly:[!0],gridWidth:[.02,.001,.4],gridColor:[7305096,0,16777215,!0],transparent:[!1],ground:[!0],groundColor:[11580604,0,16777215,!0],groundLevel:[0,-512,512],groundGloss:[0,0,1],groundRoughness:[.06,0,1],groundFade:[0,0,1],sun:[!0],sunPower:[1.8,0,32],sunColor:[16772046,0,16777215,!0],sunYaw:[-120,-180,180],sunPitch:[54,-90,90],sunSize:[4,0,45],sunDisk:[!0],shadows:[!0],translucentShadows:[!0],environmentMode:["auto",["auto","sky","ibl"]],sky:["gradient",["gradient","uniform","atmosphere"]],rayleigh:[.4,0,4],rayleighColor:[8566527,0,16777215,!0],mie:[.25,0,4],mieColor:[16777215,0,16777215,!0],ozone:[.5,0,4],ozoneColor:[16765259,0,16777215,!0],haze:[.8,-.9,.99],skyPower:[.72,0,32],skyColor:[12967167,0,16777215,!0],horizon:[15462134,0,16777215,!0],environmentRotation:[0,-180,360],environmentPower:[1,0,32],background:["sky",["sky","color"]],backgroundColor:[3422274,0,16777215,!0],fog:[0,0,Ha(5e3)],fogPhase:[0,-.95,.95],fogColor:[14280444,0,16777215,!0],projection:["camera",["camera","panorama","stereo","fisheye","perspective","vox"]],fov:[360,1,360,!0],aperture:[0,0,16],blades:[0,0,12,!0],bladeAngle:[0,-180,180],focus:[0,-1e6,1e6],focusLocked:[!1],focusDistance:[32,.01,1e6],tone:["aces",["aces","reinhard","linear"]],colorProfile:["srgb",["srgb","power"]],exposure:[-.5,-8,8],saturation:[1,0,2],contrast:[1,0,2],gamma:[2.2,.5,5],vignette:[0,0,1],denoise:[.45,0,1],guided:[!0],bloomEnabled:[!0],bloom:[0,0,2],threshold:[1,0,100],radius:[10,1,64],bloomAspect:[1,.1,4]};function du(r){return typeof r=="object"&&r!==null}function fu(r,e){if(e.length===1)return typeof r=="boolean"?r:e[0];if(e.length===2)return typeof r=="string"&&e[1].includes(r)?r:e[0];let[t,i,o,n]=e;return typeof r!="number"||!Number.isFinite(r)?t:Math.max(i,Math.min(o,n?Math.round(r):r))}function hu(r,e,t=!1){let i=du(r)?r:{},o={};for(let[n,a]of Object.entries(e)){let s=fu(i[n],a);(!t||s!==a[0])&&(o[n]=s)}return o}var Kp=Object.freeze(hu({},Ya));var Qp=64*1024*1024;function mu(r,e,t){switch(e){case r.FLOAT:return i=>r.uniform1f(t,Number(i));case r.INT:case r.BOOL:case r.SAMPLER_2D:case r.UNSIGNED_INT_SAMPLER_3D:return i=>r.uniform1i(t,Number(i));case r.FLOAT_VEC2:return i=>r.uniform2fv(t,uo(i));case r.FLOAT_VEC3:return i=>r.uniform3fv(t,uo(i));case r.FLOAT_VEC4:return i=>r.uniform4fv(t,uo(i));default:throw new Error("Неизвестный тип параметра WebGL: "+e)}}function uo(r){if(typeof r!="object")throw new Error("Параметр шейдера должен быть вектором.");return r}function Va(r,e){let t=r,i=r.createProgram(),o=[];try{for(let[u,l]of[[r.VERTEX_SHADER,Ga],[r.FRAGMENT_SHADER,e]]){let c=r.createShader(u);if(!c)throw new Error("Не удалось создать шейдер WebGL.");o.push(c),r.shaderSource(c,l),r.compileShader(c),r.attachShader(i,c)}if(r.linkProgram(i),t.getProgramParameter(i,r.LINK_STATUS)!==!0){let u=o.map(l=>r.getShaderInfoLog(l)).join(" ");throw new Error(u||r.getProgramInfoLog(i)||"Не удалось скомпоновать шейдеры.")}}catch(u){throw r.deleteProgram(i),u}finally{for(let u of o)r.deleteShader(u)}let n=new Map,a=Number(t.getProgramParameter(i,r.ACTIVE_UNIFORMS));for(let u=0;u<a;u++){let l=r.getActiveUniform(i,u);if(!l)continue;let{name:c,type:p}=l;n.set(c,mu(r,p,r.getUniformLocation(i,c)))}function s(u){r.useProgram(i);for(let l in u)n.get(l)?.(u[l])}return s.dispose=()=>r.deleteProgram(i),s}function co(r,e,t,i=r.NEAREST){let o=r.createTexture();return r.activeTexture(r.TEXTURE0+e),r.bindTexture(t,o),r.texParameteri(t,r.TEXTURE_MIN_FILTER,i),r.texParameteri(t,r.TEXTURE_MAG_FILTER,i),r.texParameteri(t,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(t,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),o}var ja=so+`
void main() {
  vec3 albedo = vec3(0.), normal = vec3(0.);
  int count = min(4,iteration);
  for (int i=0; i<count; ++i) {
    vec3 o,d;
    int path = int((float(i)+.5)*float(iteration)/float(count));
    if (!primaryRay(path,o,d)) continue;
    Hit hit = march(o,d,0,INF);
    if (hit.t>=INF || (transparent && hit.id<0)) continue;
    vec3 color = surfaceColor(material(hit.id).color,hit,o+d*hit.t);
    albedo += passType==1 ? vec3(.7) : color;
    normal += hit.n;
  }
  pixel = vec4(albedo/float(count),1.);
  guide = vec4(normal*(.5/float(count))+.5,1.);
}
`;function gu(r,e,t,i,o){let{gl:n,rayParameters:a,marching:s,samples:u}=r;if(!a||!r.grid)throw new Error("Кадр для фильтра ещё не подготовлен.");let l=s?"surfaceGuides":"cubeGuides",c=s?ja.replace("#version 300 es",`#version 300 es
#define MC`):ja,p=r[l]??=Va(n,c),f=n.createFramebuffer(),d=[n.COLOR_ATTACHMENT0,n.COLOR_ATTACHMENT1],h=[];try{n.bindFramebuffer(n.FRAMEBUFFER,r.targets[0].fbo);let m=new Float32Array(4*i*o);n.readPixels(e,t,i,o,n.RGBA,n.FLOAT,m);for(let x=3;x<m.length;x+=4){let b=m[x];b>0&&b<1&&(m[x-3]/=b,m[x-2]/=b,m[x-1]/=b)}n.bindFramebuffer(n.FRAMEBUFFER,f);for(let x of d){let b=co(n,9,n.TEXTURE_2D);h.push(b),n.texStorage2D(n.TEXTURE_2D,1,n.RGBA8,i,o),n.framebufferTexture2D(n.FRAMEBUFFER,x,n.TEXTURE_2D,b,0)}if(n.drawBuffers(d),n.checkFramebufferStatus(n.FRAMEBUFFER)!==n.FRAMEBUFFER_COMPLETE)throw new Error("Не хватает видеопамяти для карт поверхностей.");n.viewport(0,0,i,o);let[g,y]=a.tileOrigin;p({...r.units,...r.grid,...a,iteration:u,tileOrigin:[g+e,y+t]}),n.drawArrays(n.TRIANGLES,0,3);let[v,w]=d.map(x=>{let b=new ImageData(i,o);return n.readBuffer(x),n.readPixels(0,0,i,o,n.RGBA,n.UNSIGNED_BYTE,b.data),b});if(n.getError()!==n.NO_ERROR||n.isContextLost())throw new Error("Не удалось прочитать данные WebGL.");return{color:{data:m,width:i,height:o},albedo:v,normal:w}}finally{n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,r.width,r.height),n.deleteFramebuffer(f);for(let m of h)n.deleteTexture(m)}}async function xu(r,e,t){let{gl:i,width:o,height:n}=e,a=768,s=96,u=co(i,8,i.TEXTURE_2D);try{i.texStorage2D(i.TEXTURE_2D,1,i.RGBA16F,o,n);for(let l=0;l<n;l+=a)for(let c=0;c<o;c+=a){t.throwIfAborted();let p=Math.min(c,s),f=Math.min(l,s),d=Math.min(a,o-c),h=Math.min(a,n-l),m=p+Math.min(d+s,o-c),g=f+Math.min(h+s,n-l),y=gu(e,c-p,l-f,m,g),v=await r.denoise(y,{signal:t,inputScale:1});t.throwIfAborted(),i.activeTexture(i.TEXTURE8),i.bindTexture(i.TEXTURE_2D,u),i.pixelStorei(i.UNPACK_ROW_LENGTH,m);try{i.texSubImage2D(i.TEXTURE_2D,0,c,l,d,h,i.RGBA,i.FLOAT,v.output.data,4*(f*m+p))}finally{i.pixelStorei(i.UNPACK_ROW_LENGTH,0)}if(i.getError()!==i.NO_ERROR||i.isContextLost())throw new Error("Не удалось записать результат OIDN.")}e.filtered=u}catch(l){throw i.deleteTexture(u),l}}async function $d(r){let e=await fetch(new URL(globalThis.voxelboxResource("src/render/rt_hdr_alb_nrm.tza")),{signal:r});if(!e.ok)throw new Error("Не удалось прочитать локальные веса OIDN.");let t=await e.arrayBuffer();r?.throwIfAborted();let i=await Na(t,{hdr:!0});return{filter:(o,n)=>xu(i,o,n),dispose:()=>i.dispose()}}export{$d as loadFilter};
