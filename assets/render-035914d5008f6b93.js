function ae(s,e){return Object.hasOwn(s,e)}function Mt(s){return s instanceof Error?s.message:String(s)}var Tu=5/Math.PI;function Ys(s,e,t,n=14){let i=Number(s.toPrecision(n));return e(i)===t?i:s}var st=s=>s/1e3,rn=s=>Ys(s*1e3,st,s);var Me={diffuse:{},metal:{metalness:[1,0,1],roughness:[.18,0,1],specular:[.5,0,1]},glass:{transmission:[1,0,1],roughness:[0,0,1],ior:[1.5,1,3],density:[.25,0,8],medium:["absorb",["absorb","scatter","sss","emit"]],phase:[0,-.95,.95],emission:[0,0,1e4],flux:[0,0,4,!0]},emit:{emission:[6,0,1e4],flux:[0,0,4,!0],ldr:[0,0,1]},blend:{metalness:[.2,0,1],transmission:[.3,0,1],roughness:[.1,0,1],specular:[.5,0,1],ior:[1.5,1,3],density:[.25,0,8],emission:[0,0,1e4],flux:[0,0,4,!0],medium:["absorb",["absorb","scatter","sss","emit"]],phase:[0,-.95,.95]},media:{medium:["scatter",["scatter","absorb","emit","sss"]],density:[.6,0,8],phase:[0,-.95,.95],emission:[0,0,1e4],flux:[0,0,4,!0],ior:[1,1,3]}},De={samples:[64,1,1e5,!0],bounces:[8,1,256,!0],specularDepth:[15,0,256,!0],diffuseDepth:[4,0,15,!0],scatterDepth:[6,0,15,!0],clamp:[20,0,5e3],antiAlias:[!0],globalIllumination:[!0],misReflect:[!0],misScatter:[!0],pixelated:[!1],sparseVolume:[!1],scale:[1,.25,2],sizeMode:["view",["view","custom"]],width:[1920,1,12e3,!0],height:[1080,1,12e3,!0],pass:["beauty",["beauty","clay","albedo","normal","depth","ao"]],shape:["cube",["cube","sphere","cylinder","brick","marching","clay"]],cellSize:[1,.1,1],scaleX:[1,.1,10],scaleY:[1,.1,10],scaleZ:[1,.1,10],edges:[!1],edgeWidth:[.025,.001,.4],edgeColor:[1579810,0,16777215,!0],grid:[!1],gridSpacing:[1,1,1024,!0],gridGroundOnly:[!0],gridWidth:[.02,.001,.4],gridColor:[7305096,0,16777215,!0],transparent:[!1],ground:[!0],groundColor:[11580604,0,16777215,!0],groundLevel:[0,-512,512],groundGloss:[0,0,1],groundRoughness:[.06,0,1],groundFade:[0,0,1],sun:[!0],sunPower:[1.8,0,32],sunColor:[16772046,0,16777215,!0],sunYaw:[-120,-180,180],sunPitch:[54,-90,90],sunSize:[4,0,45],sunDisk:[!0],shadows:[!0],translucentShadows:[!0],environmentMode:["auto",["auto","sky","ibl"]],sky:["gradient",["gradient","uniform","atmosphere"]],rayleigh:[.4,0,4],rayleighColor:[8566527,0,16777215,!0],mie:[.25,0,4],mieColor:[16777215,0,16777215,!0],ozone:[.5,0,4],ozoneColor:[16765259,0,16777215,!0],haze:[.8,-.9,.99],skyPower:[.72,0,32],skyColor:[12967167,0,16777215,!0],horizon:[15462134,0,16777215,!0],environmentRotation:[0,-180,360],environmentPower:[1,0,32],background:["sky",["sky","color"]],backgroundColor:[3422274,0,16777215,!0],fog:[0,0,st(5e3)],fogPhase:[0,-.95,.95],fogColor:[14280444,0,16777215,!0],projection:["camera",["camera","panorama","stereo","fisheye","perspective","vox"]],fov:[360,1,360,!0],aperture:[0,0,16],blades:[0,0,12,!0],bladeAngle:[0,-180,180],focus:[0,-1e6,1e6],focusLocked:[!1],focusDistance:[32,.01,1e6],tone:["aces",["aces","reinhard","linear"]],colorProfile:["srgb",["srgb","power"]],exposure:[-.5,-8,8],saturation:[1,0,2],contrast:[1,0,2],gamma:[2.2,.5,5],vignette:[0,0,1],denoise:[.45,0,1],guided:[!0],bloomEnabled:[!0],bloom:[0,0,2],threshold:[1,0,100],radius:[10,1,64],bloomAspect:[1,.1,4]};function rt(s){return typeof s=="object"&&s!==null}function Zs(s,e){if(e.length===1)return typeof s=="boolean"?s:e[0];if(e.length===2)return typeof s=="string"&&e[1].includes(s)?s:e[0];let[t,n,i,r]=e;return typeof s!="number"||!Number.isFinite(s)?t:Math.max(n,Math.min(i,r?Math.round(s):s))}function on(s,e,t=!1){let n=rt(s)?s:{},i={};for(let[r,o]of Object.entries(e)){let u=Zs(n[r],o);(!t||u!==o[0])&&(i[r]=u)}return i}var pe=Object.freeze(on({},De));function bt(s,e){return s.environmentMode==="ibl"||s.environmentMode==="auto"&&!!e}var Pe={camera:{max:360,initial:360},vox:{max:179,initial:45},perspective:{max:179,initial:45},panorama:{max:360,initial:360},stereo:{max:359,initial:180},fisheye:{max:360,initial:180}};function Ee(s){let e=on(s,De,!0);if(e.projection){let{max:t,initial:n}=Pe[e.projection],i=rt(s)?s.fov:void 0,r=typeof i=="number"&&Number.isFinite(i)?Math.max(1,Math.min(t,Math.round(i))):n;(r!==pe.fov||n!==pe.fov)&&(e.fov=r)}else delete e.fov;return e}function St(s){return typeof s=="string"&&Object.hasOwn(Me,s)}function xe(s){let e=rt(s)&&St(s.type)?s.type:"diffuse",t={type:e,...on(s,Me[e])};return e==="emit"&&t.ldr===0&&delete t.ldr,t.flux===0&&delete t.flux,(e==="glass"||e==="blend")&&(t.medium==="absorb"&&delete t.medium,t.phase||delete t.phase,t.emission||delete t.emission),t}function hi(s){return(s.emission??0)*10**(s.flux??0)}function qe(s){return s.type==="emit"||s.medium==="emit"||s.type==="blend"&&!s.medium}function an(s){let e={};if(!rt(s))return e;for(let t=1;t<=255;t++){if(!s[t])continue;let n=xe(s[t]);n.type!=="diffuse"&&(e[t]=n)}return e}var un=64*1024*1024;function di(s){return ln(s),s}function ln(s,e){let{name:t,bytes:n}=rt(s)?s:{};if(typeof t!="string"||!t.trim()||t.length>255||/[\\/:\x00-\x1f\x7f]/.test(t)||t==="."||t==="..")throw new Error("Недопустимое имя файла HDR. Укажите только имя без пути.");if(!(n instanceof Uint8Array)||n.length>un)throw new Error("Для окружения выберите файл HDR до 64 МиБ.");let i=new TextDecoder("latin1").decode(n.subarray(0,4096)),r=/^-Y[ \t]+(\d+)[ \t]+\+X[ \t]+(\d+)[ \t]*\r?\n/m.exec(i);if(!r||!/^#\?(?:RADIANCE|RGBE)[ \t]*\r?\n/.test(i)||!/^FORMAT=32-bit_rle_rgbe[ \t]*\r?$/m.test(i.slice(0,r.index)))throw new Error("Ожидается панорама Radiance HDR в формате RGBE с осями -Y +X.");let o=Number(r[1]),u=Number(r[2]);if(!o||!u||o>4096||u>8192||u*o>16777216)throw new Error("Размер HDR должен быть не больше 8192 × 4096 и 16 Мп.");let a=r.index+r[0].length,l=u>=8&&n[a]===2&&n[a+1]===2&&n[a+2]<128,c=()=>{throw new Error("Повреждены данные строки HDR.")};!l&&n.length-a!==u*o*4&&c();let h=e&&l?new Uint8Array(u*4):void 0;e?.start(u,o);for(let d=0;d<o;d++){if(!l){e?.row(n.subarray(a,a+4*u),4,1),a+=4*u;continue}(n[a]!==2||n[a+1]!==2||n[a+2]*256+n[a+3]!==u)&&c(),a+=4;for(let p=0;p<4;p++){let f=0;for(;f<u;){let m=n[a++],g=m>128,x=g?m-128:m;if((!x||f+x>u||a+(g?1:x)>n.length)&&c(),h){let _=p*u+f;g?h.fill(n[a],_,_+x):h.set(n.subarray(a,a+x),_)}a+=g?1:x,f+=x}}h&&e?.row(h,1,u)}a!==n.length&&c()}function X(s,e){return[e(s[0],0),e(s[1],1),e(s[2],2)]}var Ks=8,fi=Ks**3,Gu={cells:new Uint8Array(fi).fill(1),count:fi,shared:!0};function gi(s){return s?[256,Math.min(256,s*2),Math.ceil(s/128)]:[1,1,1]}function xi(s,e,t,n){return(s-1<<9)+(e&7)+((t&7)<<3)+((n&7)<<6)}var ot=([s,e,t])=>s*e*t,pi=([s,e,t])=>s+e+t-2,hn=8192,_i=8*1024*1024,mi=128,$s=_i/512,cn=(s,e,t,[n,i])=>s+n*(e+i*t);function Ve(s,e){if(s.forEach)s.forEach(e);else for(let t of s.occupied())e(...t)}function vi(s,e,t,n){if(!t){Ve(s,(i,r,o)=>n(i>>e,r>>e,o>>e));return}Ve(s,(i,r,o)=>{for(let u=o>>e;u<=o+1>>e;u++)for(let a=r>>e;a<=r+1>>e;a++)for(let l=i>>e;l<=i+1>>e;l++)n(l,a,u)})}function js(s,e,t){let n=X(e,l=>Math.ceil(l/64)),i=new Uint32Array(ot(n)),r=Math.ceil(i.length/512);vi(s,6,t,(l,c,h)=>{let d=cn(l,c,h,n);if(!i[d]){if(r===$s)throw new Error("Таблица адресов рендера превышает 32 МиБ. Скройте часть разнесённых объектов.");i[d]=++r}});let o=gi(r),u=new Uint32Array(ot(o));return u.set(i),{blocks:u,roots:n,tableSize:o,index:(l,c,h)=>{let d=u[cn(l>>3,c>>3,h>>3,n)];return xi(d,l,c,h)},firstLeaf:i.length}}function Et(s){if(s.length!==3||s.some(e=>!Number.isInteger(e)||e<1||e>8192))throw new Error("Для точного расчёта лучей нужно от 1 до 8192 ячеек по каждой оси. Сблизьте объекты.");return Math.max(...s)}function At(s,e,t=1024){let n=X(s.size,I=>I+Number(e)),i=X(n,I=>Math.ceil(I/8)),r=Math.max(...i)>256||ot(i)>_i,{blocks:o,roots:u,tableSize:a,index:l,firstLeaf:c}=r?js(s,n,e):{blocks:new Uint32Array(ot(i)),tableSize:i,roots:void 0,index:(I,S,M)=>cn(I,S,M,i),firstLeaf:0},h=e?2:1,d=mi*t,p=131072/h;function f(I){if(I>p)throw new Error("Атлас рендера превышает 64 МиБ. Уменьшите число занятых блоков 8³.");if(I>d)throw new Error("Атлас превышает предел 3D-текстуры видеокарты ("+t+"). Скройте часть объектов.")}let m=s.allocatedChunks,g=!e&&m!==void 0&&Number.isInteger(m),x=0;g||vi(s,3,e,(I,S,M)=>{let C=l(I,S,M);o[C]||(f(++x),o[C]=x)});let _=g?m:x;if(f(_),Math.min(pi(n),pi(i)+21*_)>hn)throw new Error("Путь луча может превысить 8192 шага. Сблизьте объекты или скройте часть сцены.");let v=gi(!g&&!e&&!r?Math.max(mi,_):_),E=new Uint8Array(ot(v)*h);function w(I,S,M){let C=l(I>>3,S>>3,M>>3);g&&!o[C]&&(o[C]=++x);let P=o[C];return xi(P,I,S,M)}return{grid:{size:n,coarse:i,blocks:o,...u&&{roots:u},tableSize:a,cells:E,atlasSize:v,paged:!0},offset:w,firstLeaf:c}}/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var Li=1;var Ni=3;var vn=0,yn=1,Mn=2,bn=3,Sn=4,En=5,An=6,wn=7,Bi=0,Ui=1,Oi=2;var kn=1,Vn=2,Gn=3,Hn=4,Wn=5,Xn=6,qn=7;var Yn=300;var zi=302;var Tn=1e3,ut=1001,Cn=1002;var ki=1006;var Vi=1008;var Gi=1009;var Hi=1023;var ct=2300,Ft=2301,Dt=2302,Rn=2303,Dn=2400,Pn=2401,In=2402;var Zn="",ge="srgb",Fn="srgb-linear",Ln="linear",Pt="srgb";var lt=2e3,Nn=2001;function Qs(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function Bn(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}var yi={},Lt=null;function Wi(s){let e=s[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=s[1];t&&t.isStackTrace?s[0]+=" "+t.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function $(...s){s=Wi(s);let e="THREE."+s.shift();if(Lt)Lt("warn",e,...s);else{let t=s[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...s)}}function Z(...s){s=Wi(s);let e="THREE."+s.shift();if(Lt)Lt("error",e,...s);else{let t=s[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...s)}}function It(...s){let e=s.join(" ");e in yi||(yi[e]=!0,$(...s))}var er={[vn]:vn,[Mn]:An,[Sn]:Sn,[bn]:En,[yn]:yn,[An]:Mn,[wn]:wn,[En]:bn},ht=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let i=n[e];if(i!==void 0){let r=i.indexOf(t);r!==-1&&i.splice(r,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,e);e.target=null}}},te=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var qu=Math.PI/180,tr=180/Math.PI;function Jn(){let s=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(te[s&255]+te[s>>8&255]+te[s>>16&255]+te[s>>24&255]+"-"+te[e&255]+te[e>>8&255]+"-"+te[e>>16&15|64]+te[e>>24&255]+"-"+te[t&63|128]+te[t>>8&255]+"-"+te[t>>16&255]+te[t>>24&255]+te[n&255]+te[n>>8&255]+te[n>>16&255]+te[n>>24&255]).toLowerCase()}function B(s,e,t){return Math.max(e,Math.min(t,s))}function nr(s,e){return(s%e+e)%e}function dn(s,e,t){return(1-t)*s+t*e}var ve=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=B(this.x,e.x,t.x),this.y=B(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=B(this.x,e,t),this.y=B(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(B(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(B(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),i=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*i+e.x,this.y=r*i+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Re=class{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,r,o,u){let a=n[i+0],l=n[i+1],c=n[i+2],h=n[i+3],d=r[o+0],p=r[o+1],f=r[o+2],m=r[o+3];if(h!==m||a!==d||l!==p||c!==f){let g=a*d+l*p+c*f+h*m;g<0&&(d=-d,p=-p,f=-f,m=-m,g=-g);let x=1-u;if(g<.9995){let _=Math.acos(g),b=Math.sin(_);x=Math.sin(x*_)/b,u=Math.sin(u*_)/b,a=a*x+d*u,l=l*x+p*u,c=c*x+f*u,h=h*x+m*u}else{a=a*x+d*u,l=l*x+p*u,c=c*x+f*u,h=h*x+m*u;let _=1/Math.sqrt(a*a+l*l+c*c+h*h);a*=_,l*=_,c*=_,h*=_}}e[t]=a,e[t+1]=l,e[t+2]=c,e[t+3]=h}static multiplyQuaternionsFlat(e,t,n,i,r,o){let u=n[i],a=n[i+1],l=n[i+2],c=n[i+3],h=r[o],d=r[o+1],p=r[o+2],f=r[o+3];return e[t]=u*f+c*h+a*p-l*d,e[t+1]=a*f+c*d+l*h-u*p,e[t+2]=l*f+c*p+u*d-a*h,e[t+3]=c*f-u*h-a*d-l*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,i=e._y,r=e._z,o=e._order,u=Math.cos,a=Math.sin,l=u(n/2),c=u(i/2),h=u(r/2),d=a(n/2),p=a(i/2),f=a(r/2);switch(o){case"XYZ":this._x=d*c*h+l*p*f,this._y=l*p*h-d*c*f,this._z=l*c*f+d*p*h,this._w=l*c*h-d*p*f;break;case"YXZ":this._x=d*c*h+l*p*f,this._y=l*p*h-d*c*f,this._z=l*c*f-d*p*h,this._w=l*c*h+d*p*f;break;case"ZXY":this._x=d*c*h-l*p*f,this._y=l*p*h+d*c*f,this._z=l*c*f+d*p*h,this._w=l*c*h-d*p*f;break;case"ZYX":this._x=d*c*h-l*p*f,this._y=l*p*h+d*c*f,this._z=l*c*f-d*p*h,this._w=l*c*h+d*p*f;break;case"YZX":this._x=d*c*h+l*p*f,this._y=l*p*h+d*c*f,this._z=l*c*f-d*p*h,this._w=l*c*h-d*p*f;break;case"XZY":this._x=d*c*h-l*p*f,this._y=l*p*h-d*c*f,this._z=l*c*f+d*p*h,this._w=l*c*h+d*p*f;break;default:$("Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],i=t[4],r=t[8],o=t[1],u=t[5],a=t[9],l=t[2],c=t[6],h=t[10],d=n+u+h;if(d>0){let p=.5/Math.sqrt(d+1);this._w=.25/p,this._x=(c-a)*p,this._y=(r-l)*p,this._z=(o-i)*p}else if(n>u&&n>h){let p=2*Math.sqrt(1+n-u-h);this._w=(c-a)/p,this._x=.25*p,this._y=(i+o)/p,this._z=(r+l)/p}else if(u>h){let p=2*Math.sqrt(1+u-n-h);this._w=(r-l)/p,this._x=(i+o)/p,this._y=.25*p,this._z=(a+c)/p}else{let p=2*Math.sqrt(1+h-n-u);this._w=(o-i)/p,this._x=(r+l)/p,this._y=(a+c)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(B(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,i=e._y,r=e._z,o=e._w,u=t._x,a=t._y,l=t._z,c=t._w;return this._x=n*c+o*u+i*l-r*a,this._y=i*c+o*a+r*u-n*l,this._z=r*c+o*l+n*a-i*u,this._w=o*c-n*u-i*a-r*l,this._onChangeCallback(),this}slerp(e,t){let n=e._x,i=e._y,r=e._z,o=e._w,u=this.dot(e);u<0&&(n=-n,i=-i,r=-r,o=-o,u=-u);let a=1-t;if(u<.9995){let l=Math.acos(u),c=Math.sin(l);a=Math.sin(a*l)/c,t=Math.sin(t*l)/c,this._x=this._x*a+n*t,this._y=this._y*a+i*t,this._z=this._z*a+r*t,this._w=this._w*a+o*t,this._onChangeCallback()}else this._x=this._x*a+n*t,this._y=this._y*a+i*t,this._z=this._z*a+r*t,this._w=this._w*a+o*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},W=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Mi.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Mi.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*i,this.y=r[1]*t+r[4]*n+r[7]*i,this.z=r[2]*t+r[5]*n+r[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,i=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(e){let t=this.x,n=this.y,i=this.z,r=e.x,o=e.y,u=e.z,a=e.w,l=2*(o*i-u*n),c=2*(u*t-r*i),h=2*(r*n-o*t);return this.x=t+a*l+o*h-u*c,this.y=n+a*c+u*l-r*h,this.z=i+a*h+r*c-o*l,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*i,this.y=r[1]*t+r[5]*n+r[9]*i,this.z=r[2]*t+r[6]*n+r[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=B(this.x,e.x,t.x),this.y=B(this.y,e.y,t.y),this.z=B(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=B(this.x,e,t),this.y=B(this.y,e,t),this.z=B(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(B(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,i=e.y,r=e.z,o=t.x,u=t.y,a=t.z;return this.x=i*a-r*u,this.y=r*o-n*a,this.z=n*u-i*o,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return fn.copy(this).projectOnVector(e),this.sub(fn)}reflect(e){return this.sub(fn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(B(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},fn=new W,Mi=new Re,N=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,i,r,o,u,a,l){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,u,a,l)}set(e,t,n,i,r,o,u,a,l){let c=this.elements;return c[0]=e,c[1]=i,c[2]=u,c[3]=t,c[4]=r,c[5]=a,c[6]=n,c[7]=o,c[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,i=t.elements,r=this.elements,o=n[0],u=n[3],a=n[6],l=n[1],c=n[4],h=n[7],d=n[2],p=n[5],f=n[8],m=i[0],g=i[3],x=i[6],_=i[1],b=i[4],y=i[7],v=i[2],E=i[5],w=i[8];return r[0]=o*m+u*_+a*v,r[3]=o*g+u*b+a*E,r[6]=o*x+u*y+a*w,r[1]=l*m+c*_+h*v,r[4]=l*g+c*b+h*E,r[7]=l*x+c*y+h*w,r[2]=d*m+p*_+f*v,r[5]=d*g+p*b+f*E,r[8]=d*x+p*y+f*w,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],u=e[5],a=e[6],l=e[7],c=e[8];return t*o*c-t*u*l-n*r*c+n*u*a+i*r*l-i*o*a}invert(){let e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],u=e[5],a=e[6],l=e[7],c=e[8],h=c*o-u*l,d=u*a-c*r,p=l*r-o*a,f=t*h+n*d+i*p;if(f===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/f;return e[0]=h*m,e[1]=(i*l-c*n)*m,e[2]=(u*n-i*o)*m,e[3]=d*m,e[4]=(c*t-i*a)*m,e[5]=(i*r-u*t)*m,e[6]=p*m,e[7]=(n*a-l*t)*m,e[8]=(o*t-n*r)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,r,o,u){let a=Math.cos(r),l=Math.sin(r);return this.set(n*a,n*l,-n*(a*o+l*u)+o+e,-i*l,i*a,-i*(-l*o+a*u)+u+t,0,0,1),this}scale(e,t){return It("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(pn.makeScale(e,t)),this}rotate(e){return It("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(pn.makeRotation(-e)),this}translate(e,t){return It("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(pn.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},pn=new N,bi=new N().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Si=new N().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function ir(){let s={enabled:!0,workingColorSpace:Fn,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===Pt&&(i.r=Te(i.r),i.g=Te(i.g),i.b=Te(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===Pt&&(i.r=je(i.r),i.g=je(i.g),i.b=je(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Zn?Ln:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[o].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Fn]:{primaries:e,whitePoint:n,transfer:Ln,toXYZ:bi,fromXYZ:Si,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:ge},outputColorSpaceConfig:{drawingBufferColorSpace:ge}},[ge]:{primaries:e,whitePoint:n,transfer:Pt,toXYZ:bi,fromXYZ:Si,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:ge}}}),s}var me=ir();function Te(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function je(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Ye,Nt=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Ye===void 0&&(Ye=Bn("canvas")),Ye.width=e.width,Ye.height=e.height;let i=Ye.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),n=Ye}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Bn("canvas");t.width=e.width,t.height=e.height;let n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);let i=n.getImageData(0,0,e.width,e.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=Te(r[o]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){let t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Te(t[n]/255)*255):t[n]=Te(t[n]);return{data:t,width:e.width,height:e.height}}else return $("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},sr=0,Bt=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:sr++}),this.uuid=Jn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,u=i.length;o<u;o++)i[o].isDataTexture?r.push(mn(i[o].image)):r.push(mn(i[o]))}else r=mn(i);n.url=r}return t||(e.images[this.uuid]=n),n}};function mn(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Nt.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:($("Texture: Unable to serialize Texture."),{})}var rr=0,gn=new W,Qe=class s extends ht{constructor(e=s.DEFAULT_IMAGE,t=s.DEFAULT_MAPPING,n=ut,i=ut,r=ki,o=Vi,u=Hi,a=Gi,l=s.DEFAULT_ANISOTROPY,c=Zn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:rr++}),this.uuid=Jn(),this.name="",this.source=new Bt(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=u,this.internalFormat=null,this.type=a,this.offset=new ve(0,0),this.repeat=new ve(1,1),this.center=new ve(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new N,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=c,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(gn).x}get height(){return this.source.getSize(gn).y}get depth(){return this.source.getSize(gn).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){$(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let i=this[t];if(i===void 0){$(`Texture.setValues(): property '${t}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Yn)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Tn:e.x=e.x-Math.floor(e.x);break;case ut:e.x=e.x<0?0:1;break;case Cn:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Tn:e.y=e.y-Math.floor(e.y);break;case ut:e.y=e.y<0?0:1;break;case Cn:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Qe.DEFAULT_IMAGE=null;Qe.DEFAULT_MAPPING=Yn;Qe.DEFAULT_ANISOTROPY=1;var Un=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,i=1){this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,i=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*i+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,r,a=e.elements,l=a[0],c=a[4],h=a[8],d=a[1],p=a[5],f=a[9],m=a[2],g=a[6],x=a[10];if(Math.abs(c-d)<.01&&Math.abs(h-m)<.01&&Math.abs(f-g)<.01){if(Math.abs(c+d)<.1&&Math.abs(h+m)<.1&&Math.abs(f+g)<.1&&Math.abs(l+p+x-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let b=(l+1)/2,y=(p+1)/2,v=(x+1)/2,E=(c+d)/4,w=(h+m)/4,R=(f+g)/4;return b>y&&b>v?b<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(b),i=E/n,r=w/n):y>v?y<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(y),n=E/i,r=R/i):v<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(v),n=w/r,i=R/r),this.set(n,i,r,t),this}let _=Math.sqrt((g-f)*(g-f)+(h-m)*(h-m)+(d-c)*(d-c));return Math.abs(_)<.001&&(_=1),this.x=(g-f)/_,this.y=(h-m)/_,this.z=(d-c)/_,this.w=Math.acos((l+p+x-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=B(this.x,e.x,t.x),this.y=B(this.y,e.y,t.y),this.z=B(this.z,e.z,t.z),this.w=B(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=B(this.x,e,t),this.y=B(this.y,e,t),this.z=B(this.z,e,t),this.w=B(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(B(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Ce=class s{static{this.prototype.isMatrix4=!0}constructor(e,t,n,i,r,o,u,a,l,c,h,d,p,f,m,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,u,a,l,c,h,d,p,f,m,g)}set(e,t,n,i,r,o,u,a,l,c,h,d,p,f,m,g){let x=this.elements;return x[0]=e,x[4]=t,x[8]=n,x[12]=i,x[1]=r,x[5]=o,x[9]=u,x[13]=a,x[2]=l,x[6]=c,x[10]=h,x[14]=d,x[3]=p,x[7]=f,x[11]=m,x[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,i=1/Ze.setFromMatrixColumn(e,0).length(),r=1/Ze.setFromMatrixColumn(e,1).length(),o=1/Ze.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,i=e.y,r=e.z,o=Math.cos(n),u=Math.sin(n),a=Math.cos(i),l=Math.sin(i),c=Math.cos(r),h=Math.sin(r);if(e.order==="XYZ"){let d=o*c,p=o*h,f=u*c,m=u*h;t[0]=a*c,t[4]=-a*h,t[8]=l,t[1]=p+f*l,t[5]=d-m*l,t[9]=-u*a,t[2]=m-d*l,t[6]=f+p*l,t[10]=o*a}else if(e.order==="YXZ"){let d=a*c,p=a*h,f=l*c,m=l*h;t[0]=d+m*u,t[4]=f*u-p,t[8]=o*l,t[1]=o*h,t[5]=o*c,t[9]=-u,t[2]=p*u-f,t[6]=m+d*u,t[10]=o*a}else if(e.order==="ZXY"){let d=a*c,p=a*h,f=l*c,m=l*h;t[0]=d-m*u,t[4]=-o*h,t[8]=f+p*u,t[1]=p+f*u,t[5]=o*c,t[9]=m-d*u,t[2]=-o*l,t[6]=u,t[10]=o*a}else if(e.order==="ZYX"){let d=o*c,p=o*h,f=u*c,m=u*h;t[0]=a*c,t[4]=f*l-p,t[8]=d*l+m,t[1]=a*h,t[5]=m*l+d,t[9]=p*l-f,t[2]=-l,t[6]=u*a,t[10]=o*a}else if(e.order==="YZX"){let d=o*a,p=o*l,f=u*a,m=u*l;t[0]=a*c,t[4]=m-d*h,t[8]=f*h+p,t[1]=h,t[5]=o*c,t[9]=-u*c,t[2]=-l*c,t[6]=p*h+f,t[10]=d-m*h}else if(e.order==="XZY"){let d=o*a,p=o*l,f=u*a,m=u*l;t[0]=a*c,t[4]=-h,t[8]=l*c,t[1]=d*h+m,t[5]=o*c,t[9]=p*h-f,t[2]=f*h-p,t[6]=u*c,t[10]=m*h+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(or,e,ar)}lookAt(e,t,n){let i=this.elements;return ue.subVectors(e,t),ue.lengthSq()===0&&(ue.z=1),ue.normalize(),Ie.crossVectors(n,ue),Ie.lengthSq()===0&&(Math.abs(n.z)===1?ue.x+=1e-4:ue.z+=1e-4,ue.normalize(),Ie.crossVectors(n,ue)),Ie.normalize(),wt.crossVectors(ue,Ie),i[0]=Ie.x,i[4]=wt.x,i[8]=ue.x,i[1]=Ie.y,i[5]=wt.y,i[9]=ue.y,i[2]=Ie.z,i[6]=wt.z,i[10]=ue.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,i=t.elements,r=this.elements,o=n[0],u=n[4],a=n[8],l=n[12],c=n[1],h=n[5],d=n[9],p=n[13],f=n[2],m=n[6],g=n[10],x=n[14],_=n[3],b=n[7],y=n[11],v=n[15],E=i[0],w=i[4],R=i[8],I=i[12],S=i[1],M=i[5],C=i[9],P=i[13],F=i[2],L=i[6],q=i[10],Q=i[14],k=i[3],O=i[7],ee=i[11],V=i[15];return r[0]=o*E+u*S+a*F+l*k,r[4]=o*w+u*M+a*L+l*O,r[8]=o*R+u*C+a*q+l*ee,r[12]=o*I+u*P+a*Q+l*V,r[1]=c*E+h*S+d*F+p*k,r[5]=c*w+h*M+d*L+p*O,r[9]=c*R+h*C+d*q+p*ee,r[13]=c*I+h*P+d*Q+p*V,r[2]=f*E+m*S+g*F+x*k,r[6]=f*w+m*M+g*L+x*O,r[10]=f*R+m*C+g*q+x*ee,r[14]=f*I+m*P+g*Q+x*V,r[3]=_*E+b*S+y*F+v*k,r[7]=_*w+b*M+y*L+v*O,r[11]=_*R+b*C+y*q+v*ee,r[15]=_*I+b*P+y*Q+v*V,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],i=e[8],r=e[12],o=e[1],u=e[5],a=e[9],l=e[13],c=e[2],h=e[6],d=e[10],p=e[14],f=e[3],m=e[7],g=e[11],x=e[15],_=a*p-l*d,b=u*p-l*h,y=u*d-a*h,v=o*p-l*c,E=o*d-a*c,w=o*h-u*c;return t*(m*_-g*b+x*y)-n*(f*_-g*v+x*E)+i*(f*b-m*v+x*w)-r*(f*y-m*E+g*w)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],i=e[8],r=e[1],o=e[5],u=e[9],a=e[2],l=e[6],c=e[10];return t*(o*c-u*l)-n*(r*c-u*a)+i*(r*l-o*a)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],u=e[5],a=e[6],l=e[7],c=e[8],h=e[9],d=e[10],p=e[11],f=e[12],m=e[13],g=e[14],x=e[15],_=t*u-n*o,b=t*a-i*o,y=t*l-r*o,v=n*a-i*u,E=n*l-r*u,w=i*l-r*a,R=c*m-h*f,I=c*g-d*f,S=c*x-p*f,M=h*g-d*m,C=h*x-p*m,P=d*x-p*g,F=_*P-b*C+y*M+v*S-E*I+w*R;if(F===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let L=1/F;return e[0]=(u*P-a*C+l*M)*L,e[1]=(i*C-n*P-r*M)*L,e[2]=(m*w-g*E+x*v)*L,e[3]=(d*E-h*w-p*v)*L,e[4]=(a*S-o*P-l*I)*L,e[5]=(t*P-i*S+r*I)*L,e[6]=(g*y-f*w-x*b)*L,e[7]=(c*w-d*y+p*b)*L,e[8]=(o*C-u*S+l*R)*L,e[9]=(n*S-t*C-r*R)*L,e[10]=(f*E-m*y+x*_)*L,e[11]=(h*y-c*E-p*_)*L,e[12]=(u*I-o*M-a*R)*L,e[13]=(t*M-n*I+i*R)*L,e[14]=(m*b-f*v-g*_)*L,e[15]=(c*v-h*b+d*_)*L,this}scale(e){let t=this.elements,n=e.x,i=e.y,r=e.z;return t[0]*=n,t[4]*=i,t[8]*=r,t[1]*=n,t[5]*=i,t[9]*=r,t[2]*=n,t[6]*=i,t[10]*=r,t[3]*=n,t[7]*=i,t[11]*=r,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),i=Math.sin(t),r=1-n,o=e.x,u=e.y,a=e.z,l=r*o,c=r*u;return this.set(l*o+n,l*u-i*a,l*a+i*u,0,l*u+i*a,c*u+n,c*a-i*o,0,l*a-i*u,c*a+i*o,r*a*a+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,r,o){return this.set(1,n,r,0,e,1,o,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){let i=this.elements,r=t._x,o=t._y,u=t._z,a=t._w,l=r+r,c=o+o,h=u+u,d=r*l,p=r*c,f=r*h,m=o*c,g=o*h,x=u*h,_=a*l,b=a*c,y=a*h,v=n.x,E=n.y,w=n.z;return i[0]=(1-(m+x))*v,i[1]=(p+y)*v,i[2]=(f-b)*v,i[3]=0,i[4]=(p-y)*E,i[5]=(1-(d+x))*E,i[6]=(g+_)*E,i[7]=0,i[8]=(f+b)*w,i[9]=(g-_)*w,i[10]=(1-(d+m))*w,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){let i=this.elements;e.x=i[12],e.y=i[13],e.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let o=Ze.set(i[0],i[1],i[2]).length(),u=Ze.set(i[4],i[5],i[6]).length(),a=Ze.set(i[8],i[9],i[10]).length();r<0&&(o=-o),_e.copy(this);let l=1/o,c=1/u,h=1/a;return _e.elements[0]*=l,_e.elements[1]*=l,_e.elements[2]*=l,_e.elements[4]*=c,_e.elements[5]*=c,_e.elements[6]*=c,_e.elements[8]*=h,_e.elements[9]*=h,_e.elements[10]*=h,t.setFromRotationMatrix(_e),n.x=o,n.y=u,n.z=a,this}makePerspective(e,t,n,i,r,o,u=lt,a=!1){let l=this.elements,c=2*r/(t-e),h=2*r/(n-i),d=(t+e)/(t-e),p=(n+i)/(n-i),f,m;if(a)f=r/(o-r),m=o*r/(o-r);else if(u===lt)f=-(o+r)/(o-r),m=-2*o*r/(o-r);else if(u===Nn)f=-o/(o-r),m=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+u);return l[0]=c,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=h,l[9]=p,l[13]=0,l[2]=0,l[6]=0,l[10]=f,l[14]=m,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(e,t,n,i,r,o,u=lt,a=!1){let l=this.elements,c=2/(t-e),h=2/(n-i),d=-(t+e)/(t-e),p=-(n+i)/(n-i),f,m;if(a)f=1/(o-r),m=o/(o-r);else if(u===lt)f=-2/(o-r),m=-(o+r)/(o-r);else if(u===Nn)f=-1/(o-r),m=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+u);return l[0]=c,l[4]=0,l[8]=0,l[12]=d,l[1]=0,l[5]=h,l[9]=0,l[13]=p,l[2]=0,l[6]=0,l[10]=f,l[14]=m,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},Ze=new W,_e=new Ce,or=new W(0,0,0),ar=new W(1,1,1),Ie=new W,wt=new W,ue=new W,Ei=new Ce,Ai=new Re,dt=class s{constructor(e=0,t=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let i=e.elements,r=i[0],o=i[4],u=i[8],a=i[1],l=i[5],c=i[9],h=i[2],d=i[6],p=i[10];switch(t){case"XYZ":this._y=Math.asin(B(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(-c,p),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,l),this._z=0);break;case"YXZ":this._x=Math.asin(-B(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(u,p),this._z=Math.atan2(a,l)):(this._y=Math.atan2(-h,r),this._z=0);break;case"ZXY":this._x=Math.asin(B(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-h,p),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(a,r));break;case"ZYX":this._y=Math.asin(-B(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(d,p),this._z=Math.atan2(a,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(B(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-c,l),this._y=Math.atan2(-h,r)):(this._x=0,this._y=Math.atan2(u,p));break;case"XZY":this._z=Math.asin(-B(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,l),this._y=Math.atan2(u,r)):(this._x=Math.atan2(-c,p),this._y=0);break;default:$("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Ei.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Ei,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Ai.setFromEuler(this),this.setFromQuaternion(Ai,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};dt.DEFAULT_ORDER="XYZ";var Ut=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},ur=0,wi=new W,Je=new Re,Ae=new Ce,Tt=new W,at=new W,lr=new W,cr=new Re,Ti=new W(1,0,0),Ci=new W(0,1,0),Ri=new W(0,0,1),Di={type:"added"},hr={type:"removed"},Ke={type:"childadded",child:null},xn={type:"childremoved",child:null},et=class s extends ht{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:ur++}),this.uuid=Jn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let e=new W,t=new dt,n=new Re,i=new W(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Ce},normalMatrix:{value:new N}}),this.matrix=new Ce,this.matrixWorld=new Ce,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ut,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Je.setFromAxisAngle(e,t),this.quaternion.multiply(Je),this}rotateOnWorldAxis(e,t){return Je.setFromAxisAngle(e,t),this.quaternion.premultiply(Je),this}rotateX(e){return this.rotateOnAxis(Ti,e)}rotateY(e){return this.rotateOnAxis(Ci,e)}rotateZ(e){return this.rotateOnAxis(Ri,e)}translateOnAxis(e,t){return wi.copy(e).applyQuaternion(this.quaternion),this.position.add(wi.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ti,e)}translateY(e){return this.translateOnAxis(Ci,e)}translateZ(e){return this.translateOnAxis(Ri,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Ae.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Tt.copy(e):Tt.set(e,t,n);let i=this.parent;this.updateWorldMatrix(!0,!1),at.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ae.lookAt(at,Tt,this.up):Ae.lookAt(Tt,at,this.up),this.quaternion.setFromRotationMatrix(Ae),i&&(Ae.extractRotation(i.matrixWorld),Je.setFromRotationMatrix(Ae),this.quaternion.premultiply(Je.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Z("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Di),Ke.child=e,this.dispatchEvent(Ke),Ke.child=null):Z("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(hr),xn.child=e,this.dispatchEvent(xn),xn.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Ae.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Ae.multiply(e.parent.matrixWorld)),e.applyMatrix4(Ae),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Di),Ke.child=e,this.dispatchEvent(Ke),Ke.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){let o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(at,e,lr),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(at,cr,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,i=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*i,r[13]+=n-r[1]*t-r[5]*n-r[9]*i,r[14]+=i-r[2]*t-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let r=this.children;for(let o=0,u=r.length;o<u;o++)r[o].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(u=>({...u,boundingBox:u.boundingBox?u.boundingBox.toJSON():void 0,boundingSphere:u.boundingSphere?u.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(u=>({...u})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(e),i.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(u,a){return u[a.uuid]===void 0&&(u[a.uuid]=a.toJSON(e)),a.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(e.geometries,this.geometry);let u=this.geometry.parameters;if(u!==void 0&&u.shapes!==void 0){let a=u.shapes;if(Array.isArray(a))for(let l=0,c=a.length;l<c;l++){let h=a[l];r(e.shapes,h)}else r(e.shapes,a)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let u=[];for(let a=0,l=this.material.length;a<l;a++)u.push(r(e.materials,this.material[a]));i.material=u}else i.material=r(e.materials,this.material);if(this.children.length>0){i.children=[];for(let u=0;u<this.children.length;u++)i.children.push(this.children[u].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let u=0;u<this.animations.length;u++){let a=this.animations[u];i.animations.push(r(e.animations,a))}}if(t){let u=o(e.geometries),a=o(e.materials),l=o(e.textures),c=o(e.images),h=o(e.shapes),d=o(e.skeletons),p=o(e.animations),f=o(e.nodes);u.length>0&&(n.geometries=u),a.length>0&&(n.materials=a),l.length>0&&(n.textures=l),c.length>0&&(n.images=c),h.length>0&&(n.shapes=h),d.length>0&&(n.skeletons=d),p.length>0&&(n.animations=p),f.length>0&&(n.nodes=f)}return n.object=i,n;function o(u){let a=[];for(let l in u){let c=u[l];delete c.metadata,a.push(c)}return a}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){let i=e.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};et.DEFAULT_UP=new W(0,1,0);et.DEFAULT_MATRIX_AUTO_UPDATE=!0;et.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Xi={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Fe={h:0,s:0,l:0},Ct={h:0,s:0,l:0};function _n(s,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?s+(e-s)*6*t:t<1/2?e:t<2/3?s+(e-s)*6*(2/3-t):s}var J=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=ge){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,me.colorSpaceToWorking(this,t),this}setRGB(e,t,n,i=me.workingColorSpace){return this.r=e,this.g=t,this.b=n,me.colorSpaceToWorking(this,i),this}setHSL(e,t,n,i=me.workingColorSpace){if(e=nr(e,1),t=B(t,0,1),n=B(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=_n(o,r,e+1/3),this.g=_n(o,r,e),this.b=_n(o,r,e-1/3)}return me.colorSpaceToWorking(this,i),this}setStyle(e,t=ge){function n(r){r!==void 0&&parseFloat(r)<1&&$("Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let r,o=i[1],u=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(u))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(u))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(u))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:$("Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){let r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);$("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=ge){let n=Xi[e.toLowerCase()];return n!==void 0?this.setHex(n,t):$("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Te(e.r),this.g=Te(e.g),this.b=Te(e.b),this}copyLinearToSRGB(e){return this.r=je(e.r),this.g=je(e.g),this.b=je(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=ge){return me.workingToColorSpace(ne.copy(this),e),Math.round(B(ne.r*255,0,255))*65536+Math.round(B(ne.g*255,0,255))*256+Math.round(B(ne.b*255,0,255))}getHexString(e=ge){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=me.workingColorSpace){me.workingToColorSpace(ne.copy(this),t);let n=ne.r,i=ne.g,r=ne.b,o=Math.max(n,i,r),u=Math.min(n,i,r),a,l,c=(u+o)/2;if(u===o)a=0,l=0;else{let h=o-u;switch(l=c<=.5?h/(o+u):h/(2-o-u),o){case n:a=(i-r)/h+(i<r?6:0);break;case i:a=(r-n)/h+2;break;case r:a=(n-i)/h+4;break}a/=6}return e.h=a,e.s=l,e.l=c,e}getRGB(e,t=me.workingColorSpace){return me.workingToColorSpace(ne.copy(this),t),e.r=ne.r,e.g=ne.g,e.b=ne.b,e}getStyle(e=ge){me.workingToColorSpace(ne.copy(this),e);let t=ne.r,n=ne.g,i=ne.b;return e!==ge?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(Fe),this.setHSL(Fe.h+e,Fe.s+t,Fe.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Fe),e.getHSL(Ct);let n=dn(Fe.h,Ct.h,t),i=dn(Fe.s,Ct.s,t),r=dn(Fe.l,Ct.l,t);return this.setHSL(n,i,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,i=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*i,this.g=r[1]*t+r[4]*n+r[7]*i,this.b=r[2]*t+r[5]*n+r[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ne=new J;J.NAMES=Xi;var we=dr();function dr(){let s=new ArrayBuffer(4),e=new Float32Array(s),t=new Uint32Array(s),n=new Uint32Array(512),i=new Uint32Array(512);for(let a=0;a<256;++a){let l=a-127;l<-27?(n[a]=0,n[a|256]=32768,i[a]=24,i[a|256]=24):l<-14?(n[a]=1024>>-l-14,n[a|256]=1024>>-l-14|32768,i[a]=-l-1,i[a|256]=-l-1):l<=15?(n[a]=l+15<<10,n[a|256]=l+15<<10|32768,i[a]=13,i[a|256]=13):l<128?(n[a]=31744,n[a|256]=64512,i[a]=24,i[a|256]=24):(n[a]=31744,n[a|256]=64512,i[a]=13,i[a|256]=13)}let r=new Uint32Array(2048),o=new Uint32Array(64),u=new Uint32Array(64);for(let a=1;a<1024;++a){let l=a<<13,c=0;for(;(l&8388608)===0;)l<<=1,c-=8388608;l&=-8388609,c+=947912704,r[a]=l|c}for(let a=1024;a<2048;++a)r[a]=939524096+(a-1024<<13);for(let a=1;a<31;++a)o[a]=a<<23;o[31]=1199570944,o[32]=2147483648;for(let a=33;a<63;++a)o[a]=2147483648+(a-32<<23);o[63]=3347054592;for(let a=1;a<64;++a)a!==32&&(u[a]=1024);return{floatView:e,uint32View:t,baseTable:n,shiftTable:i,mantissaTable:r,exponentTable:o,offsetTable:u}}function fr(s){Math.abs(s)>65504&&$("DataUtils.toHalfFloat(): Value out of range."),s=B(s,-65504,65504),we.floatView[0]=s;let e=we.uint32View[0],t=e>>23&511;return we.baseTable[t]+((e&8388607)>>we.shiftTable[t])}function pr(s){let e=s>>10;return we.uint32View[0]=we.mantissaTable[we.offsetTable[e]+(s&1023)]+we.exponentTable[e],we.floatView[0]}var ft=class{static toHalfFloat(e){return fr(e)}static fromHalfFloat(e){return pr(e)}};function qi(s){let e={};for(let t in s){e[t]={};for(let n in s[t]){let i=s[t][n];if(Pi(i))i.isRenderTargetTexture?($("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone();else if(Array.isArray(i))if(Pi(i[0])){let r=[];for(let o=0,u=i.length;o<u;o++)r[o]=i[o].clone();e[t][n]=r}else e[t][n]=i.slice();else e[t][n]=i}}return e}function re(s){let e={};for(let t=0;t<s.length;t++){let n=qi(s[t]);for(let i in n)e[i]=n[i]}return e}function Pi(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function $e(s,e){return!s||s.constructor===e?s:typeof e.BYTES_PER_ELEMENT=="number"?new e(s):Array.prototype.slice.call(s)}function Rt(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var Le=class{constructor(e,t,n,i){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,i=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<i)){for(let u=n+2;;){if(i===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===u)break;if(r=i,i=t[++n],e<i)break e}o=t.length;break t}if(!(e>=r)){let u=t[1];e<u&&(n=2,r=u);for(let a=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(i=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){let u=n+o>>>1;e<t[u]?o=u:n=u+1}if(i=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,e,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=e*i;for(let o=0;o!==i;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Ot=class extends Le{constructor(e,t,n,i){super(e,t,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Dn,endingEnd:Dn}}intervalChanged_(e,t,n){let i=this.parameterPositions,r=e-2,o=e+1,u=i[r],a=i[o];if(u===void 0)switch(this.getSettings_().endingStart){case Pn:r=e,u=2*t-n;break;case In:r=i.length-2,u=t+i[r]-i[r+1];break;default:r=e,u=n}if(a===void 0)switch(this.getSettings_().endingEnd){case Pn:o=e,a=2*n-t;break;case In:o=1,a=n+i[1]-i[0];break;default:o=e-1,a=t}let l=(n-t)*.5,c=this.valueSize;this._weightPrev=l/(t-u),this._weightNext=l/(a-n),this._offsetPrev=r*c,this._offsetNext=o*c}interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,u=this.valueSize,a=e*u,l=a-u,c=this._offsetPrev,h=this._offsetNext,d=this._weightPrev,p=this._weightNext,f=(n-t)/(i-t),m=f*f,g=m*f,x=-d*g+2*d*m-d*f,_=(1+d)*g+(-1.5-2*d)*m+(-.5+d)*f+1,b=(-1-p)*g+(1.5+p)*m+.5*f,y=p*g-p*m;for(let v=0;v!==u;++v)r[v]=x*o[c+v]+_*o[l+v]+b*o[a+v]+y*o[h+v];return r}},zt=class extends Le{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,u=this.valueSize,a=e*u,l=a-u,c=(n-t)/(i-t),h=1-c;for(let d=0;d!==u;++d)r[d]=o[l+d]*h+o[a+d]*c;return r}},kt=class extends Le{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e){return this.copySampleValue_(e-1)}},Vt=class extends Le{interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,u=this.valueSize,a=e*u,l=a-u,c=this.inTangents,h=this.outTangents;if(!c||!h){let f=(n-t)/(i-t),m=1-f;for(let g=0;g!==u;++g)r[g]=o[l+g]*m+o[a+g]*f;return r}let d=u*2,p=e-1;for(let f=0;f!==u;++f){let m=o[l+f],g=o[a+f],x=p*d+f*2,_=h[x],b=h[x+1],y=e*d+f*2,v=c[y],E=c[y+1],w=gr(n,t,_,v,i);r[f]=Yi(w,m,b,E,g)}return r}};function Yi(s,e,t,n,i){let r=1-s;return r*r*r*e+3*r*r*s*t+3*r*s*s*n+s*s*s*i}function mr(s,e,t,n,i){let r=1-s;return 3*r*r*(t-e)+6*r*s*(n-t)+3*s*s*(i-n)}function gr(s,e,t,n,i){let r=(s-e)/(i-e);for(let o=0;o<8;o++){let u=Yi(r,e,t,n,i)-s;if(Math.abs(u)<1e-10)break;let a=mr(r,e,t,n,i);if(Math.abs(a)<1e-10)break;r=Math.max(0,Math.min(1,r-u/a))}return r}var le=class{constructor(e,t,n,i){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=$e(t,this.TimeBufferType),this.values=$e(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:$e(e.times,Array),values:$e(e.values,Array)};let i=e.getInterpolation();i!==e.DefaultInterpolation&&(n.interpolation=i),Rt(e.settings)&&(n.settings={inTangents:$e(e.settings.inTangents,Array),outTangents:$e(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new kt(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new zt(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Ot(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Vt(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ct:t=this.InterpolantFactoryMethodDiscrete;break;case Ft:t=this.InterpolantFactoryMethodLinear;break;case Dt:t=this.InterpolantFactoryMethodSmooth;break;case Rn:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return $("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ct;case this.InterpolantFactoryMethodLinear:return Ft;case this.InterpolantFactoryMethodSmooth:return Dt;case this.InterpolantFactoryMethodBezier:return Rn}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]+=e;Rt(this.settings)&&(Ii(this.settings.inTangents,e),Ii(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]*=e;Rt(this.settings)&&(Fi(this.settings.inTangents,e),Fi(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,i=n.length,r=0,o=i-1;for(;r!==i&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);let u=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*u,o*u)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Z("KeyframeTrack: Invalid value size in track.",this),e=!1);let n=this.times,i=this.values,r=n.length;r===0&&(Z("KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let u=0;u!==r;u++){let a=n[u];if(typeof a=="number"&&isNaN(a)){Z("KeyframeTrack: Time is not a valid number.",this,u,a),e=!1;break}if(o!==null&&o>a){Z("KeyframeTrack: Out of order keys.",this,u,a,o),e=!1;break}o=a}if(i!==void 0&&Qs(i))for(let u=0,a=i.length;u!==a;++u){let l=i[u];if(isNaN(l)){Z("KeyframeTrack: Value is not a valid number.",this,u,l),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===Dt,r=e.length-1,o=1;for(let u=1;u<r;++u){let a=!1,l=e[u],c=e[u+1];if(l!==c&&(u!==1||l!==e[0]))if(i)a=!0;else{let h=u*n,d=h-n,p=h+n;for(let f=0;f!==n;++f){let m=t[h+f];if(m!==t[d+f]||m!==t[p+f]){a=!0;break}}}if(a){if(u!==o){e[o]=e[u];let h=u*n,d=o*n;for(let p=0;p!==n;++p)t[d+p]=t[h+p]}++o}}if(r>0){e[o]=e[r];for(let u=r*n,a=o*n,l=0;l!==n;++l)t[a+l]=t[u+l];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=this.constructor,i=new n(this.name,e,t);return i.createInterpolant=this.createInterpolant,Rt(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Ii(s,e){for(let t=0,n=s.length;t!==n;t+=2)s[t]+=e}function Fi(s,e){for(let t=0,n=s.length;t!==n;t+=2)s[t]*=e}le.prototype.ValueTypeName="";le.prototype.TimeBufferType=Float32Array;le.prototype.ValueBufferType=Float32Array;le.prototype.DefaultInterpolation=Ft;var Ne=class extends le{constructor(e,t,n){super(e,t,n)}};Ne.prototype.ValueTypeName="bool";Ne.prototype.ValueBufferType=Array;Ne.prototype.DefaultInterpolation=ct;Ne.prototype.InterpolantFactoryMethodLinear=void 0;Ne.prototype.InterpolantFactoryMethodSmooth=void 0;var Gt=class extends le{constructor(e,t,n,i){super(e,t,n,i)}};Gt.prototype.ValueTypeName="color";var Ht=class extends le{constructor(e,t,n,i){super(e,t,n,i)}};Ht.prototype.ValueTypeName="number";var Wt=class extends Le{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){let r=this.resultBuffer,o=this.sampleValues,u=this.valueSize,a=(n-t)/(i-t),l=e*u;for(let c=l+u;l!==c;l+=4)Re.slerpFlat(r,0,o,l-u,o,l,a);return r}},pt=class extends le{constructor(e,t,n,i){super(e,t,n,i)}InterpolantFactoryMethodLinear(e){return new Wt(this.times,this.values,this.getValueSize(),e)}};pt.prototype.ValueTypeName="quaternion";pt.prototype.InterpolantFactoryMethodSmooth=void 0;var Be=class extends le{constructor(e,t,n){super(e,t,n)}};Be.prototype.ValueTypeName="string";Be.prototype.ValueBufferType=Array;Be.prototype.DefaultInterpolation=ct;Be.prototype.InterpolantFactoryMethodLinear=void 0;Be.prototype.InterpolantFactoryMethodSmooth=void 0;var Xt=class extends le{constructor(e,t,n,i){super(e,t,n,i)}};Xt.prototype.ValueTypeName="vector";var qt=class{constructor(e,t,n){let i=this,r=!1,o=0,u=0,a,l=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(c){u++,r===!1&&i.onStart!==void 0&&i.onStart(c,o,u),r=!0},this.itemEnd=function(c){o++,i.onProgress!==void 0&&i.onProgress(c,o,u),o===u&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(c){i.onError!==void 0&&i.onError(c)},this.resolveURL=function(c){return c=c.normalize("NFC"),a?a(c):c},this.setURLModifier=function(c){return a=c,this},this.addHandler=function(c,h){return l.push(c,h),this},this.removeHandler=function(c){let h=l.indexOf(c);return h!==-1&&l.splice(h,2),this},this.getHandler=function(c){for(let h=0,d=l.length;h<d;h+=2){let p=l[h],f=l[h+1];if(p.global&&(p.lastIndex=0),p.test(c))return f}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Zi=new qt,Yt=class{constructor(e){this.manager=e!==void 0?e:Zi,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(i,r){n.load(e,i,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Yt.DEFAULT_MATERIAL_NAME="__DEFAULT";var Kn="\\[\\]\\.:\\/",xr=new RegExp("["+Kn+"]","g"),$n="[^"+Kn+"]",_r="[^"+Kn.replace("\\.","")+"]",vr=/((?:WC+[\/:])*)/.source.replace("WC",$n),yr=/(WCOD+)?/.source.replace("WCOD",_r),Mr=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",$n),br=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",$n),Sr=new RegExp("^"+vr+yr+Mr+br+"$"),Er=["material","materials","bones","map"],On=class{constructor(e,t,n){let i=n||G.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,i)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},G=class s{constructor(e,t,n){this.path=t,this.parsedPath=n||s.parseTrackName(t),this.node=s.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new s.Composite(e,t,n):new s(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(xr,"")}static parseTrackName(e){let t=Sr.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Er.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(r){for(let o=0;o<r.length;o++){let u=r[o];if(u.name===t||u.uuid===t)return u;let a=n(u.children);if(a)return a}return null},i=n(e.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)e[t++]=n[i]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,n=t.objectName,i=t.propertyName,r=t.propertyIndex;if(e||(e=s.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){$("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=t.objectIndex;switch(n){case"materials":if(!e.material){Z("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Z("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Z("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let c=0;c<e.length;c++)if(e[c].name===l){l=c;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Z("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Z("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Z("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(l!==void 0){if(e[l]===void 0){Z("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[l]}}let o=e[i];if(o===void 0){let l=t.nodeName;Z("PropertyBinding: Trying to update property for track: "+l+"."+i+" but it wasn't found.",e);return}let u=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?u=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(u=this.Versioning.MatrixWorldNeedsUpdate);let a=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!e.geometry){Z("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Z("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}a=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(a=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(a=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[a],this.setValue=this.SetterByBindingTypeAndVersioning[a][u]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};G.Composite=On;G.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};G.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};G.prototype.GetterByBindingType=[G.prototype._getValue_direct,G.prototype._getValue_array,G.prototype._getValue_arrayElement,G.prototype._getValue_toArray];G.prototype.SetterByBindingTypeAndVersioning=[[G.prototype._setValue_direct,G.prototype._setValue_direct_setNeedsUpdate,G.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[G.prototype._setValue_array,G.prototype._setValue_array_setNeedsUpdate,G.prototype._setValue_array_setMatrixWorldNeedsUpdate],[G.prototype._setValue_arrayElement,G.prototype._setValue_arrayElement_setNeedsUpdate,G.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[G.prototype._setValue_fromArray,G.prototype._setValue_fromArray_setNeedsUpdate,G.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Yu=new Float32Array(1);var zn=class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,i){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,i){let r=this.elements;return r[0]=e,r[2]=t,r[1]=n,r[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?$("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");/**
 * @license
 * Copyright 2010-2026 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var Ar=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,wr=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Tr=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Cr=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Rr=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Dr=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Pr=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Ir=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Fr=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,Lr=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Nr=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Br=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ur=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Or=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,zr=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,kr=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Vr=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Gr=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Hr=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Wr=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Xr=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,qr=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Yr=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Zr=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Jr=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,Kr=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,$r=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,jr=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Qr=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,eo="gl_FragColor = linearToOutputTexel( gl_FragColor );",to=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,no=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,io=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,so=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,ro=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,oo=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,ao=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,uo=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,lo=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,co=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ho=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,fo=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,po=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,mo=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,go=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,xo=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,_o=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,vo=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,yo=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Mo=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,bo=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,So=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Eo=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Ao=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,wo=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,To=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Co=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Ro=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Do=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Po=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Io=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Fo=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Lo=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,No=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Bo=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Uo=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Oo=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,zo=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,ko=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Vo=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Go=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ho=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Wo=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Xo=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,qo=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Yo=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Zo=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Jo=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Ko=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,$o=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,jo=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Qo=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ea=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,ta=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,na=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ia=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,sa=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,ra=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,oa=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,aa=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,ua=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,la=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,ca=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,ha=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,da=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,fa=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,pa=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,ma=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,ga=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,xa=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,_a=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,va=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,ya=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Ma=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,ba=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Sa=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Ea=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Aa=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,wa=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ta=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ca=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ra=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Da=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Pa=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Ia=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Fa=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,La=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,Na=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Ba=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ua=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Oa=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,za=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,ka=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Va=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ga=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ha=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Wa=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xa=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,qa=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Ya=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Za=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ja=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Ka=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,$a=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,ja=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Qa=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,eu=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,tu=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,nu=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,iu=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,su=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,U={alphahash_fragment:Ar,alphahash_pars_fragment:wr,alphamap_fragment:Tr,alphamap_pars_fragment:Cr,alphatest_fragment:Rr,alphatest_pars_fragment:Dr,aomap_fragment:Pr,aomap_pars_fragment:Ir,batching_pars_vertex:Fr,batching_vertex:Lr,begin_vertex:Nr,beginnormal_vertex:Br,bsdfs:Ur,iridescence_fragment:Or,bumpmap_pars_fragment:zr,clipping_planes_fragment:kr,clipping_planes_pars_fragment:Vr,clipping_planes_pars_vertex:Gr,clipping_planes_vertex:Hr,color_fragment:Wr,color_pars_fragment:Xr,color_pars_vertex:qr,color_vertex:Yr,common:Zr,defaultnormal_vertex:Jr,displacementmap_pars_vertex:Kr,displacementmap_vertex:$r,emissivemap_fragment:jr,emissivemap_pars_fragment:Qr,colorspace_fragment:eo,colorspace_pars_fragment:to,envmap_fragment:no,envmap_common_pars_fragment:io,envmap_pars_fragment:so,envmap_pars_vertex:ro,envmap_physical_pars_fragment:xo,envmap_vertex:oo,fog_vertex:ao,fog_pars_vertex:uo,fog_fragment:lo,fog_pars_fragment:co,gradientmap_pars_fragment:ho,lightmap_pars_fragment:fo,lights_lambert_fragment:po,lights_lambert_pars_fragment:mo,lights_pars_begin:go,lights_toon_fragment:_o,lights_toon_pars_fragment:vo,lights_phong_fragment:yo,lights_phong_pars_fragment:Mo,lights_physical_fragment:bo,lights_physical_pars_fragment:So,lights_fragment_begin:Eo,lights_fragment_maps:Ao,lights_fragment_end:wo,lightprobes_pars_fragment:To,logdepthbuf_fragment:Co,logdepthbuf_pars_fragment:Ro,logdepthbuf_pars_vertex:Do,logdepthbuf_vertex:Po,map_fragment:Io,map_pars_fragment:Fo,map_particle_fragment:Lo,map_particle_pars_fragment:No,metalnessmap_fragment:Bo,metalnessmap_pars_fragment:Uo,morphinstance_vertex:Oo,morphcolor_vertex:zo,morphnormal_vertex:ko,morphtarget_pars_vertex:Vo,morphtarget_vertex:Go,normal_fragment_begin:Ho,normal_fragment_maps:Wo,normal_pars_fragment:Xo,normal_pars_vertex:qo,normal_vertex:Yo,normalmap_pars_fragment:Zo,clearcoat_normal_fragment_begin:Jo,clearcoat_normal_fragment_maps:Ko,clearcoat_pars_fragment:$o,iridescence_pars_fragment:jo,opaque_fragment:Qo,packing:ea,premultiplied_alpha_fragment:ta,project_vertex:na,dithering_fragment:ia,dithering_pars_fragment:sa,roughnessmap_fragment:ra,roughnessmap_pars_fragment:oa,shadowmap_pars_fragment:aa,shadowmap_pars_vertex:ua,shadowmap_vertex:la,shadowmask_pars_fragment:ca,skinbase_vertex:ha,skinning_pars_vertex:da,skinning_vertex:fa,skinnormal_vertex:pa,specularmap_fragment:ma,specularmap_pars_fragment:ga,tonemapping_fragment:xa,tonemapping_pars_fragment:_a,transmission_fragment:va,transmission_pars_fragment:ya,uv_pars_fragment:Ma,uv_pars_vertex:ba,uv_vertex:Sa,worldpos_vertex:Ea,background_vert:Aa,background_frag:wa,backgroundCube_vert:Ta,backgroundCube_frag:Ca,cube_vert:Ra,cube_frag:Da,depth_vert:Pa,depth_frag:Ia,distance_vert:Fa,distance_frag:La,equirect_vert:Na,equirect_frag:Ba,linedashed_vert:Ua,linedashed_frag:Oa,meshbasic_vert:za,meshbasic_frag:ka,meshlambert_vert:Va,meshlambert_frag:Ga,meshmatcap_vert:Ha,meshmatcap_frag:Wa,meshnormal_vert:Xa,meshnormal_frag:qa,meshphong_vert:Ya,meshphong_frag:Za,meshphysical_vert:Ja,meshphysical_frag:Ka,meshtoon_vert:$a,meshtoon_frag:ja,points_vert:Qa,points_frag:eu,shadow_vert:tu,shadow_frag:nu,sprite_vert:iu,sprite_frag:su},T={common:{diffuse:{value:new J(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new N},alphaMap:{value:null},alphaMapTransform:{value:new N},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new N}},envmap:{envMap:{value:null},envMapRotation:{value:new N},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new N}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new N}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new N},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new N},normalScale:{value:new ve(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new N},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new N}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new N}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new N}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new J(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new J(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new N},alphaTest:{value:0},uvTransform:{value:new N}},sprite:{diffuse:{value:new J(16777215)},opacity:{value:1},center:{value:new ve(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new N},alphaMap:{value:null},alphaMapTransform:{value:new N},alphaTest:{value:0}}},Ji={basic:{uniforms:re([T.common,T.specularmap,T.envmap,T.aomap,T.lightmap,T.fog]),vertexShader:U.meshbasic_vert,fragmentShader:U.meshbasic_frag},lambert:{uniforms:re([T.common,T.specularmap,T.envmap,T.aomap,T.lightmap,T.emissivemap,T.bumpmap,T.normalmap,T.displacementmap,T.fog,T.lights,{emissive:{value:new J(0)},envMapIntensity:{value:1}}]),vertexShader:U.meshlambert_vert,fragmentShader:U.meshlambert_frag},phong:{uniforms:re([T.common,T.specularmap,T.envmap,T.aomap,T.lightmap,T.emissivemap,T.bumpmap,T.normalmap,T.displacementmap,T.fog,T.lights,{emissive:{value:new J(0)},specular:{value:new J(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:U.meshphong_vert,fragmentShader:U.meshphong_frag},standard:{uniforms:re([T.common,T.envmap,T.aomap,T.lightmap,T.emissivemap,T.bumpmap,T.normalmap,T.displacementmap,T.roughnessmap,T.metalnessmap,T.fog,T.lights,{emissive:{value:new J(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:U.meshphysical_vert,fragmentShader:U.meshphysical_frag},toon:{uniforms:re([T.common,T.aomap,T.lightmap,T.emissivemap,T.bumpmap,T.normalmap,T.displacementmap,T.gradientmap,T.fog,T.lights,{emissive:{value:new J(0)}}]),vertexShader:U.meshtoon_vert,fragmentShader:U.meshtoon_frag},matcap:{uniforms:re([T.common,T.bumpmap,T.normalmap,T.displacementmap,T.fog,{matcap:{value:null}}]),vertexShader:U.meshmatcap_vert,fragmentShader:U.meshmatcap_frag},points:{uniforms:re([T.points,T.fog]),vertexShader:U.points_vert,fragmentShader:U.points_frag},dashed:{uniforms:re([T.common,T.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:U.linedashed_vert,fragmentShader:U.linedashed_frag},depth:{uniforms:re([T.common,T.displacementmap]),vertexShader:U.depth_vert,fragmentShader:U.depth_frag},normal:{uniforms:re([T.common,T.bumpmap,T.normalmap,T.displacementmap,{opacity:{value:1}}]),vertexShader:U.meshnormal_vert,fragmentShader:U.meshnormal_frag},sprite:{uniforms:re([T.sprite,T.fog]),vertexShader:U.sprite_vert,fragmentShader:U.sprite_frag},background:{uniforms:{uvTransform:{value:new N},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:U.background_vert,fragmentShader:U.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new N}},vertexShader:U.backgroundCube_vert,fragmentShader:U.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:U.cube_vert,fragmentShader:U.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:U.equirect_vert,fragmentShader:U.equirect_frag},distance:{uniforms:re([T.common,T.displacementmap,{referencePosition:{value:new W},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:U.distance_vert,fragmentShader:U.distance_frag},shadow:{uniforms:re([T.lights,T.fog,{color:{value:new J(0)},opacity:{value:1}}]),vertexShader:U.shadow_vert,fragmentShader:U.shadow_frag}};Ji.physical={uniforms:re([Ji.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new N},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new N},clearcoatNormalScale:{value:new ve(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new N},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new N},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new N},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new N},sheen:{value:0},sheenColor:{value:new J(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new N},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new N},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new N},transmissionSamplerSize:{value:new ve},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new N},attenuationDistance:{value:0},attenuationColor:{value:new J(0)},specularColor:{value:new J(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new N},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new N},anisotropyVector:{value:new ve},anisotropyMap:{value:null},anisotropyMapTransform:{value:new N}}]),vertexShader:U.meshphysical_vert,fragmentShader:U.meshphysical_frag};var ru=new N;ru.set(-1,0,0,0,1,0,0,0,1);var Fp={[kn]:"LINEAR_TONE_MAPPING",[Vn]:"REINHARD_TONE_MAPPING",[Gn]:"CINEON_TONE_MAPPING",[Hn]:"ACES_FILMIC_TONE_MAPPING",[Xn]:"AGX_TONE_MAPPING",[qn]:"NEUTRAL_TONE_MAPPING",[Wn]:"CUSTOM_TONE_MAPPING"};var Lp=new Float32Array(16),Np=new Float32Array(9),Bp=new Float32Array(4);var Up={[kn]:"Linear",[Vn]:"Reinhard",[Gn]:"Cineon",[Hn]:"ACESFilmic",[Xn]:"AgX",[qn]:"Neutral",[Wn]:"Custom"};var Op={[Li]:"SHADOWMAP_TYPE_PCF",[Ni]:"SHADOWMAP_TYPE_VSM"};var zp={[zi]:"ENVMAP_MODE_REFRACTION"};var kp={[Bi]:"ENVMAP_BLENDING_MULTIPLY",[Ui]:"ENVMAP_BLENDING_MIX",[Oi]:"ENVMAP_BLENDING_ADD"};var ou=new N;ou.set(-1,0,0,0,1,0,0,0,1);var Vp=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var Wp=new Int32Array([0,265,515,778,1030,1295,1541,1804,2060,2309,2575,2822,3082,3331,3593,3840,400,153,915,666,1430,1183,1941,1692,2460,2197,2975,2710,3482,3219,3993,3728,560,825,51,314,1590,1855,1077,1340,2620,2869,2111,2358,3642,3891,3129,3376,928,681,419,170,1958,1711,1445,1196,2988,2725,2479,2214,4010,3747,3497,3232,1120,1385,1635,1898,102,367,613,876,3180,3429,3695,3942,2154,2403,2665,2912,1520,1273,2035,1786,502,255,1013,764,3580,3317,4095,3830,2554,2291,3065,2800,1616,1881,1107,1370,598,863,85,348,3676,3925,3167,3414,2650,2899,2137,2384,1984,1737,1475,1226,966,719,453,204,4044,3781,3535,3270,3018,2755,2505,2240,2240,2505,2755,3018,3270,3535,3781,4044,204,453,719,966,1226,1475,1737,1984,2384,2137,2899,2650,3414,3167,3925,3676,348,85,863,598,1370,1107,1881,1616,2800,3065,2291,2554,3830,4095,3317,3580,764,1013,255,502,1786,2035,1273,1520,2912,2665,2403,2154,3942,3695,3429,3180,876,613,367,102,1898,1635,1385,1120,3232,3497,3747,4010,2214,2479,2725,2988,1196,1445,1711,1958,170,419,681,928,3376,3129,3891,3642,2358,2111,2869,2620,1340,1077,1855,1590,314,51,825,560,3728,3993,3219,3482,2710,2975,2197,2460,1692,1941,1183,1430,666,915,153,400,3840,3593,3331,3082,2822,2575,2309,2060,1804,1541,1295,1030,778,515,265,0]),Zt=new Int32Array([-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,9,8,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,2,10,0,2,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,8,3,2,10,8,10,9,8,-1,-1,-1,-1,-1,-1,-1,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,8,11,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,11,2,1,9,11,9,8,11,-1,-1,-1,-1,-1,-1,-1,3,10,1,11,10,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,10,1,0,8,10,8,11,10,-1,-1,-1,-1,-1,-1,-1,3,9,0,3,11,9,11,10,9,-1,-1,-1,-1,-1,-1,-1,9,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,7,3,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,1,9,4,7,1,7,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,4,7,3,0,4,1,2,10,-1,-1,-1,-1,-1,-1,-1,9,2,10,9,0,2,8,4,7,-1,-1,-1,-1,-1,-1,-1,2,10,9,2,9,7,2,7,3,7,9,4,-1,-1,-1,-1,8,4,7,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,4,7,11,2,4,2,0,4,-1,-1,-1,-1,-1,-1,-1,9,0,1,8,4,7,2,3,11,-1,-1,-1,-1,-1,-1,-1,4,7,11,9,4,11,9,11,2,9,2,1,-1,-1,-1,-1,3,10,1,3,11,10,7,8,4,-1,-1,-1,-1,-1,-1,-1,1,11,10,1,4,11,1,0,4,7,11,4,-1,-1,-1,-1,4,7,8,9,0,11,9,11,10,11,0,3,-1,-1,-1,-1,4,7,11,4,11,9,9,11,10,-1,-1,-1,-1,-1,-1,-1,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,5,4,1,5,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,5,4,8,3,5,3,1,5,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,10,4,9,5,-1,-1,-1,-1,-1,-1,-1,5,2,10,5,4,2,4,0,2,-1,-1,-1,-1,-1,-1,-1,2,10,5,3,2,5,3,5,4,3,4,8,-1,-1,-1,-1,9,5,4,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,0,8,11,4,9,5,-1,-1,-1,-1,-1,-1,-1,0,5,4,0,1,5,2,3,11,-1,-1,-1,-1,-1,-1,-1,2,1,5,2,5,8,2,8,11,4,8,5,-1,-1,-1,-1,10,3,11,10,1,3,9,5,4,-1,-1,-1,-1,-1,-1,-1,4,9,5,0,8,1,8,10,1,8,11,10,-1,-1,-1,-1,5,4,0,5,0,11,5,11,10,11,0,3,-1,-1,-1,-1,5,4,8,5,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,9,7,8,5,7,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,3,0,9,5,3,5,7,3,-1,-1,-1,-1,-1,-1,-1,0,7,8,0,1,7,1,5,7,-1,-1,-1,-1,-1,-1,-1,1,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,7,8,9,5,7,10,1,2,-1,-1,-1,-1,-1,-1,-1,10,1,2,9,5,0,5,3,0,5,7,3,-1,-1,-1,-1,8,0,2,8,2,5,8,5,7,10,5,2,-1,-1,-1,-1,2,10,5,2,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,7,9,5,7,8,9,3,11,2,-1,-1,-1,-1,-1,-1,-1,9,5,7,9,7,2,9,2,0,2,7,11,-1,-1,-1,-1,2,3,11,0,1,8,1,7,8,1,5,7,-1,-1,-1,-1,11,2,1,11,1,7,7,1,5,-1,-1,-1,-1,-1,-1,-1,9,5,8,8,5,7,10,1,3,10,3,11,-1,-1,-1,-1,5,7,0,5,0,9,7,11,0,1,0,10,11,10,0,-1,11,10,0,11,0,3,10,5,0,8,0,7,5,7,0,-1,11,10,5,7,11,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,0,1,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,1,9,8,5,10,6,-1,-1,-1,-1,-1,-1,-1,1,6,5,2,6,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,6,5,1,2,6,3,0,8,-1,-1,-1,-1,-1,-1,-1,9,6,5,9,0,6,0,2,6,-1,-1,-1,-1,-1,-1,-1,5,9,8,5,8,2,5,2,6,3,2,8,-1,-1,-1,-1,2,3,11,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,0,8,11,2,0,10,6,5,-1,-1,-1,-1,-1,-1,-1,0,1,9,2,3,11,5,10,6,-1,-1,-1,-1,-1,-1,-1,5,10,6,1,9,2,9,11,2,9,8,11,-1,-1,-1,-1,6,3,11,6,5,3,5,1,3,-1,-1,-1,-1,-1,-1,-1,0,8,11,0,11,5,0,5,1,5,11,6,-1,-1,-1,-1,3,11,6,0,3,6,0,6,5,0,5,9,-1,-1,-1,-1,6,5,9,6,9,11,11,9,8,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,4,7,3,6,5,10,-1,-1,-1,-1,-1,-1,-1,1,9,0,5,10,6,8,4,7,-1,-1,-1,-1,-1,-1,-1,10,6,5,1,9,7,1,7,3,7,9,4,-1,-1,-1,-1,6,1,2,6,5,1,4,7,8,-1,-1,-1,-1,-1,-1,-1,1,2,5,5,2,6,3,0,4,3,4,7,-1,-1,-1,-1,8,4,7,9,0,5,0,6,5,0,2,6,-1,-1,-1,-1,7,3,9,7,9,4,3,2,9,5,9,6,2,6,9,-1,3,11,2,7,8,4,10,6,5,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,2,4,2,0,2,7,11,-1,-1,-1,-1,0,1,9,4,7,8,2,3,11,5,10,6,-1,-1,-1,-1,9,2,1,9,11,2,9,4,11,7,11,4,5,10,6,-1,8,4,7,3,11,5,3,5,1,5,11,6,-1,-1,-1,-1,5,1,11,5,11,6,1,0,11,7,11,4,0,4,11,-1,0,5,9,0,6,5,0,3,6,11,6,3,8,4,7,-1,6,5,9,6,9,11,4,7,9,7,11,9,-1,-1,-1,-1,10,4,9,6,4,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,10,6,4,9,10,0,8,3,-1,-1,-1,-1,-1,-1,-1,10,0,1,10,6,0,6,4,0,-1,-1,-1,-1,-1,-1,-1,8,3,1,8,1,6,8,6,4,6,1,10,-1,-1,-1,-1,1,4,9,1,2,4,2,6,4,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,9,2,4,9,2,6,4,-1,-1,-1,-1,0,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,3,2,8,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,10,4,9,10,6,4,11,2,3,-1,-1,-1,-1,-1,-1,-1,0,8,2,2,8,11,4,9,10,4,10,6,-1,-1,-1,-1,3,11,2,0,1,6,0,6,4,6,1,10,-1,-1,-1,-1,6,4,1,6,1,10,4,8,1,2,1,11,8,11,1,-1,9,6,4,9,3,6,9,1,3,11,6,3,-1,-1,-1,-1,8,11,1,8,1,0,11,6,1,9,1,4,6,4,1,-1,3,11,6,3,6,0,0,6,4,-1,-1,-1,-1,-1,-1,-1,6,4,8,11,6,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,10,6,7,8,10,8,9,10,-1,-1,-1,-1,-1,-1,-1,0,7,3,0,10,7,0,9,10,6,7,10,-1,-1,-1,-1,10,6,7,1,10,7,1,7,8,1,8,0,-1,-1,-1,-1,10,6,7,10,7,1,1,7,3,-1,-1,-1,-1,-1,-1,-1,1,2,6,1,6,8,1,8,9,8,6,7,-1,-1,-1,-1,2,6,9,2,9,1,6,7,9,0,9,3,7,3,9,-1,7,8,0,7,0,6,6,0,2,-1,-1,-1,-1,-1,-1,-1,7,3,2,6,7,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,11,10,6,8,10,8,9,8,6,7,-1,-1,-1,-1,2,0,7,2,7,11,0,9,7,6,7,10,9,10,7,-1,1,8,0,1,7,8,1,10,7,6,7,10,2,3,11,-1,11,2,1,11,1,7,10,6,1,6,7,1,-1,-1,-1,-1,8,9,6,8,6,7,9,1,6,11,6,3,1,3,6,-1,0,9,1,11,6,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,8,0,7,0,6,3,11,0,11,6,0,-1,-1,-1,-1,7,11,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,1,9,8,3,1,11,7,6,-1,-1,-1,-1,-1,-1,-1,10,1,2,6,11,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,8,6,11,7,-1,-1,-1,-1,-1,-1,-1,2,9,0,2,10,9,6,11,7,-1,-1,-1,-1,-1,-1,-1,6,11,7,2,10,3,10,8,3,10,9,8,-1,-1,-1,-1,7,2,3,6,2,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,0,8,7,6,0,6,2,0,-1,-1,-1,-1,-1,-1,-1,2,7,6,2,3,7,0,1,9,-1,-1,-1,-1,-1,-1,-1,1,6,2,1,8,6,1,9,8,8,7,6,-1,-1,-1,-1,10,7,6,10,1,7,1,3,7,-1,-1,-1,-1,-1,-1,-1,10,7,6,1,7,10,1,8,7,1,0,8,-1,-1,-1,-1,0,3,7,0,7,10,0,10,9,6,10,7,-1,-1,-1,-1,7,6,10,7,10,8,8,10,9,-1,-1,-1,-1,-1,-1,-1,6,8,4,11,8,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,6,11,3,0,6,0,4,6,-1,-1,-1,-1,-1,-1,-1,8,6,11,8,4,6,9,0,1,-1,-1,-1,-1,-1,-1,-1,9,4,6,9,6,3,9,3,1,11,3,6,-1,-1,-1,-1,6,8,4,6,11,8,2,10,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,11,0,6,11,0,4,6,-1,-1,-1,-1,4,11,8,4,6,11,0,2,9,2,10,9,-1,-1,-1,-1,10,9,3,10,3,2,9,4,3,11,3,6,4,6,3,-1,8,2,3,8,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,0,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,4,2,4,6,4,3,8,-1,-1,-1,-1,1,9,4,1,4,2,2,4,6,-1,-1,-1,-1,-1,-1,-1,8,1,3,8,6,1,8,4,6,6,10,1,-1,-1,-1,-1,10,1,0,10,0,6,6,0,4,-1,-1,-1,-1,-1,-1,-1,4,6,3,4,3,8,6,10,3,0,3,9,10,9,3,-1,10,9,4,6,10,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,5,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,5,11,7,6,-1,-1,-1,-1,-1,-1,-1,5,0,1,5,4,0,7,6,11,-1,-1,-1,-1,-1,-1,-1,11,7,6,8,3,4,3,5,4,3,1,5,-1,-1,-1,-1,9,5,4,10,1,2,7,6,11,-1,-1,-1,-1,-1,-1,-1,6,11,7,1,2,10,0,8,3,4,9,5,-1,-1,-1,-1,7,6,11,5,4,10,4,2,10,4,0,2,-1,-1,-1,-1,3,4,8,3,5,4,3,2,5,10,5,2,11,7,6,-1,7,2,3,7,6,2,5,4,9,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,6,0,6,2,6,8,7,-1,-1,-1,-1,3,6,2,3,7,6,1,5,0,5,4,0,-1,-1,-1,-1,6,2,8,6,8,7,2,1,8,4,8,5,1,5,8,-1,9,5,4,10,1,6,1,7,6,1,3,7,-1,-1,-1,-1,1,6,10,1,7,6,1,0,7,8,7,0,9,5,4,-1,4,0,10,4,10,5,0,3,10,6,10,7,3,7,10,-1,7,6,10,7,10,8,5,4,10,4,8,10,-1,-1,-1,-1,6,9,5,6,11,9,11,8,9,-1,-1,-1,-1,-1,-1,-1,3,6,11,0,6,3,0,5,6,0,9,5,-1,-1,-1,-1,0,11,8,0,5,11,0,1,5,5,6,11,-1,-1,-1,-1,6,11,3,6,3,5,5,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,11,9,11,8,11,5,6,-1,-1,-1,-1,0,11,3,0,6,11,0,9,6,5,6,9,1,2,10,-1,11,8,5,11,5,6,8,0,5,10,5,2,0,2,5,-1,6,11,3,6,3,5,2,10,3,10,5,3,-1,-1,-1,-1,5,8,9,5,2,8,5,6,2,3,8,2,-1,-1,-1,-1,9,5,6,9,6,0,0,6,2,-1,-1,-1,-1,-1,-1,-1,1,5,8,1,8,0,5,6,8,3,8,2,6,2,8,-1,1,5,6,2,1,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,6,1,6,10,3,8,6,5,6,9,8,9,6,-1,10,1,0,10,0,6,9,5,0,5,6,0,-1,-1,-1,-1,0,3,8,5,6,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,5,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,7,5,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,11,7,5,8,3,0,-1,-1,-1,-1,-1,-1,-1,5,11,7,5,10,11,1,9,0,-1,-1,-1,-1,-1,-1,-1,10,7,5,10,11,7,9,8,1,8,3,1,-1,-1,-1,-1,11,1,2,11,7,1,7,5,1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,7,1,7,5,7,2,11,-1,-1,-1,-1,9,7,5,9,2,7,9,0,2,2,11,7,-1,-1,-1,-1,7,5,2,7,2,11,5,9,2,3,2,8,9,8,2,-1,2,5,10,2,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,8,2,0,8,5,2,8,7,5,10,2,5,-1,-1,-1,-1,9,0,1,5,10,3,5,3,7,3,10,2,-1,-1,-1,-1,9,8,2,9,2,1,8,7,2,10,2,5,7,5,2,-1,1,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,7,0,7,1,1,7,5,-1,-1,-1,-1,-1,-1,-1,9,0,3,9,3,5,5,3,7,-1,-1,-1,-1,-1,-1,-1,9,8,7,5,9,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,5,8,4,5,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,5,0,4,5,11,0,5,10,11,11,3,0,-1,-1,-1,-1,0,1,9,8,4,10,8,10,11,10,4,5,-1,-1,-1,-1,10,11,4,10,4,5,11,3,4,9,4,1,3,1,4,-1,2,5,1,2,8,5,2,11,8,4,5,8,-1,-1,-1,-1,0,4,11,0,11,3,4,5,11,2,11,1,5,1,11,-1,0,2,5,0,5,9,2,11,5,4,5,8,11,8,5,-1,9,4,5,2,11,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,5,10,3,5,2,3,4,5,3,8,4,-1,-1,-1,-1,5,10,2,5,2,4,4,2,0,-1,-1,-1,-1,-1,-1,-1,3,10,2,3,5,10,3,8,5,4,5,8,0,1,9,-1,5,10,2,5,2,4,1,9,2,9,4,2,-1,-1,-1,-1,8,4,5,8,5,3,3,5,1,-1,-1,-1,-1,-1,-1,-1,0,4,5,1,0,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,4,5,8,5,3,9,0,5,0,3,5,-1,-1,-1,-1,9,4,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,11,7,4,9,11,9,10,11,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,7,9,11,7,9,10,11,-1,-1,-1,-1,1,10,11,1,11,4,1,4,0,7,4,11,-1,-1,-1,-1,3,1,4,3,4,8,1,10,4,7,4,11,10,11,4,-1,4,11,7,9,11,4,9,2,11,9,1,2,-1,-1,-1,-1,9,7,4,9,11,7,9,1,11,2,11,1,0,8,3,-1,11,7,4,11,4,2,2,4,0,-1,-1,-1,-1,-1,-1,-1,11,7,4,11,4,2,8,3,4,3,2,4,-1,-1,-1,-1,2,9,10,2,7,9,2,3,7,7,4,9,-1,-1,-1,-1,9,10,7,9,7,4,10,2,7,8,7,0,2,0,7,-1,3,7,10,3,10,2,7,4,10,1,10,0,4,0,10,-1,1,10,2,8,7,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,7,1,3,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,0,8,1,8,7,1,-1,-1,-1,-1,4,0,3,7,4,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,8,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,11,9,10,-1,-1,-1,-1,-1,-1,-1,0,1,10,0,10,8,8,10,11,-1,-1,-1,-1,-1,-1,-1,3,1,10,11,3,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,11,1,11,9,9,11,8,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,1,2,9,2,11,9,-1,-1,-1,-1,0,2,11,8,0,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,2,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,10,8,9,-1,-1,-1,-1,-1,-1,-1,9,10,2,0,9,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,0,1,8,1,10,8,-1,-1,-1,-1,1,10,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,8,9,1,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,9,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,3,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]);var au=[[.5,0,0],[1,.5,0],[.5,1,0],[0,.5,0],[.5,0,1],[1,.5,1],[.5,1,1],[0,.5,1],[0,0,.5],[1,0,.5],[1,1,.5],[0,1,.5]],mt=new Float32Array(256*16*4);for(let s=0;s<Zt.length;s++)Zt[s]<0?mt[s*4+3]=-1:mt.set(au[Zt[s]],s*4);var Ge=s=>s==="marching"||s==="clay";function Ki(s){if(Math.max(...s.size)>256)throw new Error("Для изоповерхности нужна модель до 256 ячеек по стороне.");let e=X(s.size,c=>c+1),[t,n,i]=e,r=t*n,o=X(e,c=>Math.ceil(c/8)),u=new Uint8Array(o[0]*o[1]*o[2]),a=new Uint8Array(2*r*i),l=[0,-1,-1-t,-t,-r,-r-1,-r-t-1,-r-t];s.forEach((c,h,d,p)=>{let f=c+1+t*(h+1)+r*(d+1);for(let m=0;m<8;m++){let g=(f+l[m])*2;a[g]=p,a[g+1]|=1<<m}});for(let c=0;c<i;c++)for(let h=0;h<n;h++)for(let d=0;d<t;d++){let p=2*(d+t*h+r*c),f=a[p+1];f===255?a[p]=0:f&&(u[(d>>3)+o[0]*((h>>3)+o[1]*(c>>3))]=1)}return{size:e,coarse:o,blocks:u,cells:a,atlasSize:e,paged:!1,marching:!0,lights:mt,lightCount:0}}function $i(s,e=!1,t=1024){let n=Et(s.size);if(!e&&n<=256&&n+1<=t)return Ki(s);let{grid:i,offset:r,firstLeaf:o}=At(s,!0,t),{blocks:u,cells:a}=i;function l(c,h,d,p,f){let m=2*r(c,h,d);a[m]=p,a[m+1]|=f}Ve(s,(c,h,d,p)=>{l(c+1,h+1,d+1,p,1),l(c,h+1,d+1,p,2),l(c,h,d+1,p,4),l(c+1,h,d+1,p,8),l(c+1,h+1,d,p,16),l(c,h+1,d,p,32),l(c,h,d,p,64),l(c+1,h,d,p,128)});for(let c=o;c<u.length;c++){if(!u[c])continue;let h=!1,d=(u[c]-1)*1024;for(let p=d;p<d+1024;p+=2)a[p+1]===255?a[p]=0:a[p]&&(h=!0);h||(u[c]=0)}return{...i,marching:!0,lights:mt,lightCount:0}}var ji=`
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
`;var tt=[{id:"full-hd",label:"Full HD · 16:9",width:1920,height:1080},{id:"hd",label:"HD · 16:9",width:1280,height:720},{id:"uhd",label:"4K UHD",width:3840,height:2160},{id:"panorama",label:"Панорама · 2:1",width:2048,height:1024},{id:"classic",label:"Стандарт · 4:3",width:1440,height:1080},{id:"square",label:"Квадрат · 1:1",width:1080,height:1080},{id:"portrait",label:"Портрет · 4:5",width:1080,height:1350},{id:"vertical",label:"Вертикальный · 9:16",width:1080,height:1920},{id:"portrait-hd",label:"Вертикальный HD",width:720,height:1280}];function nt({width:s,height:e}){return{sizeMode:"custom",width:s,height:e}}function jn(s,e,t){let n=s.sizeMode==="custom"?s.width:e*s.scale,i=s.sizeMode==="custom"?s.height:t*s.scale,r=Math.min(1,4096/Math.max(n,i),Math.sqrt(8388608/(n*i)));return[n,i].map(o=>Math.max(1,Math.round(o*r)))}var uu=s=>s<=.04045?s/12.92:((s+.055)/1.055)**2.4;function Jt({sunYaw:s,sunPitch:e}){let t=s*Math.PI/180,n=e*Math.PI/180;return[Math.cos(t)*Math.cos(n),Math.sin(t)*Math.cos(n),Math.sin(n)]}function Qn(s,e=0){return[s>>16,s>>8&255,s&255].map(t=>e?(t/255)**e:uu(t/255))}function Qi(s,e=0){let t=new Float32Array(4096);for(let n=1;n<256;n++){let i=xe(s.materials?.[n]),r=[null,"absorb","scatter","emit","sss"].indexOf(i.medium??null);t.set([...Qn(s.palette[n],e),qe(i)?hi(i):0],n*4),t.set([i.metalness??0,i.roughness??0,i.type==="media"?1:i.transmission??0,i.ior??1],(256+n)*4),t.set([i.density??0,i.specular??0,i.phase??0,r],(512+n)*4),t[(768+n)*4]=i.ldr??0}return t}function ei(s){let e="",t="";for(let n=1;n<=255;n++)s[n*4+3]>0&&!s[(512+n)*4+3]&&(e+=String.fromCharCode(n)),s[(256+n)*4+2]>0&&(t+=String.fromCharCode(n));return e?e+"\0"+t:""}var lu=65536;function es(s,e,t,n){return Ge(t.shape)?$i(s,t.sparseVolume,n):hu(s,e,t.sparseVolume,n)}function cu(s){let e=X(s,i=>Math.ceil(i/8)),t=new Uint8Array(e[0]*e[1]*e[2]),n=new Uint8Array(s[0]*s[1]*s[2]);return{size:s,coarse:e,blocks:t,cells:n,atlasSize:s,paged:!1}}function hu(s,e,t=!1,n){let[i,r]=s.size,o=Et(s.size)>256||t?At(s,!1,n):null,u=o?.grid??cu(s.size),{coarse:a,cells:l,blocks:c}=u,h=[],d=!1,p=(g,x,_,b)=>{if(d||!e[b*4+3]||e[(512+b)*4+3])return;let y=[g,x,_];for(let v=0;v<6;v++){let E=v>>1,w=v%2?1:-1;y[E]+=w;let R=s.get(...y);if(y[E]-=w,!(R&&!e[(256+R)*4+2])){if(h.length>=lu*4){d=!0,h.length=0;return}h.push(g,x,_,b*8+v)}}};o&&s.copyBlocksTo?(s.copyBlocksTo(l,o.offset),ei(e)&&Ve(s,p)):Ve(s,(g,x,_,b)=>{o?l[o.offset(g,x,_)]=b:(l[g+i*(x+r*_)]=b,c[(g>>3)+a[0]*((x>>3)+a[1]*(_>>3))]=1),p(g,x,_,b)});let f=h.length/4,m=new Float32Array(Math.max(1,Math.ceil(f/256))*256*4);return m.set(h),{...u,lights:m,lightCount:f}}function ts(s,e,t,n,i,r){let o=s.update(e,t),u=o.matrixWorld.elements,a=o.projectionMatrix.elements,l="isOrthographicCamera"in o&&o.isOrthographicCamera;i==="vox"&&(i=l?"camera":"perspective");let c=[u[0],u[1],u[2]],h=[u[4],u[5],u[6]],d=[-u[8],-u[9],-u[10]],p=[u[12],u[13],u[14]],f=d.reduce((b,y,v)=>b+(s.target[v]-p[v])*y,0);if(l){let b=r?[r.scaleX,r.scaleY,r.scaleZ].map((v,E)=>n[E]*Math.max(1,v)):n,y=i==="camera"?2+Math.hypot(...b)+Math.hypot(...s.target):Math.max(1,2/a[5]);for(let v=0;v<3;v++)p[v]+=d[v]*(f-y);f=y}let m=Pe[i],g=Math.min(m.max,r?.fov??m.initial)*Math.PI/180,x=i==="perspective"?Math.tan(g/2):0,_=i==="perspective"?[x*e/t,x,0,0]:[1/a[0],1/a[5],l?-a[12]:a[8],l?-a[13]:a[9]];return{right:c,up:h,forward:d,eye:p,distance:f,orthographic:l&&i==="camera",frustum:_,lensAngle:g}}function Kt(s,e){return s.focusLocked?s.focusDistance:Math.max(.01,e.distance+s.focus)}var du=new Set(["sparseVolume","samples","tone","exposure","saturation","gamma","contrast","vignette","denoise","guided","bloomEnabled","bloom","threshold","radius","bloomAspect"]);function ns(s,e,t,n){return JSON.stringify([e,t,n,Object.keys(s).filter(i=>!du.has(i)).sort().map(i=>[i,s[i]])])}function is(s,e,t,n,i,r,o){let{clientWidth:u,clientHeight:a}=t,l=Math.min(u/i,a/r),c=(2*s-u)/(i*l),h=(a-2*e)/(r*l);if(Math.abs(c)>1||Math.abs(h)>1||!l)return null;let{forward:d,right:p,up:f,eye:m,orthographic:g,frustum:x,lensAngle:_}=n,b=[...m],y=(c+x[2])*x[0],v=(h+x[3])*x[1],E=1;if(o==="panorama"){let M=h*_/4;y=Math.cos(M)*Math.sin(c*_/2),v=Math.sin(M),E=Math.cos(M)*Math.cos(c*_/2)}else if(o==="stereo"){let M=Math.tan(_/4),C=c*i/r*M,P=h*M;y=2*C,v=2*P,E=1-C*C-P*P}else if(o==="fisheye"){let M=Math.min(i,r),C=c*i/M,P=h*r/M,F=Math.hypot(C,P);if(F>1)return null;let L=F*_/2;y=F?C*Math.sin(L)/F:0,v=F?P*Math.sin(L)/F:0,E=Math.cos(L)}else if(g){for(let M=0;M<3;M++)b[M]+=p[M]*y+f[M]*v;y=v=0}let w=X(d,(M,C)=>M*E+p[C]*y+f[C]*v),R=Math.hypot(...w),I=X(w,M=>M/R),S=I.reduce((M,C,P)=>M+C*d[P],0);return{origin:b,direction:I,focusFactor:["camera","vox","perspective"].includes(o)?S:1}}var ti=`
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

${ji}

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
  int steps = min(size.x + size.y + size.z + 1,${hn+3});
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
`;var ss=`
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
`;var rs=`#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(p*2.-1.,0.,1.);
}
`,ni=`#version 300 es
#define PICK
precision highp float;
precision highp int;
precision highp sampler2D;
const float EPS=0.0008;
const float INF=1.e7;
uniform vec3 probeOrigin,probeDirection;
layout(location=0) out highp uvec4 result;
`+ti+`
void main() {
  Hit hit=march(probeOrigin,probeDirection,0,INF);
  result=hit.id<=0 ? uvec4(0) :
    uvec4(uint(queryCell.x),uint(queryCell.y),uint(queryCell.z | (hit.id<<16)),floatBitsToUint(hit.t));
}
`,os=`#version 300 es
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
`,fu=os+`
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

`+ti+ss+`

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
`,ii=fu+`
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
`,as=os+`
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
`;function pu(s,e,t){switch(e){case s.FLOAT:return n=>s.uniform1f(t,Number(n));case s.INT:case s.BOOL:case s.SAMPLER_2D:case s.UNSIGNED_INT_SAMPLER_3D:return n=>s.uniform1i(t,Number(n));case s.FLOAT_VEC2:return n=>s.uniform2fv(t,si(n));case s.FLOAT_VEC3:return n=>s.uniform3fv(t,si(n));case s.FLOAT_VEC4:return n=>s.uniform4fv(t,si(n));default:throw new Error("Неизвестный тип параметра WebGL: "+e)}}function si(s){if(typeof s!="object")throw new Error("Параметр шейдера должен быть вектором.");return s}function gt(s,e){let t=s,n=s.createProgram(),i=[];try{for(let[a,l]of[[s.VERTEX_SHADER,rs],[s.FRAGMENT_SHADER,e]]){let c=s.createShader(a);if(!c)throw new Error("Не удалось создать шейдер WebGL.");i.push(c),s.shaderSource(c,l),s.compileShader(c),s.attachShader(n,c)}if(s.linkProgram(n),t.getProgramParameter(n,s.LINK_STATUS)!==!0){let a=i.map(l=>s.getShaderInfoLog(l)).join(" ");throw new Error(a||s.getProgramInfoLog(n)||"Не удалось скомпоновать шейдеры.")}}catch(a){throw s.deleteProgram(n),a}finally{for(let a of i)s.deleteShader(a)}let r=new Map,o=Number(t.getProgramParameter(n,s.ACTIVE_UNIFORMS));for(let a=0;a<o;a++){let l=s.getActiveUniform(n,a);if(!l)continue;let{name:c,type:h}=l;r.set(c,pu(s,h,s.getUniformLocation(n,c)))}function u(a){s.useProgram(n);for(let l in a)r.get(l)?.(a[l])}return u.dispose=()=>s.deleteProgram(n),u}function Ue(s,e,t,n=s.NEAREST){let i=s.createTexture();return s.activeTexture(s.TEXTURE0+e),s.bindTexture(t,i),s.texParameteri(t,s.TEXTURE_MIN_FILTER,n),s.texParameteri(t,s.TEXTURE_MAG_FILTER,n),s.texParameteri(t,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(t,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),i}var ri=s=>s*Math.PI/180,He=(s,e)=>De[e][1].indexOf(s[e]);function mu(s,e,t,n,i,r,o,u){let a=h=>Qn(h,s.colorProfile==="power"?s.gamma:0),l=bt(s,o);return{...{imageSize:r.size??[t,n],tileOrigin:r.origin??[0,0]},shutter:r.shutter??0,shutterSamples:r.samples??1,...e,distanceToTarget:e.distance,antiAlias:s.antiAlias,passType:He(s,"pass"),globalIllumination:s.globalIllumination,misReflect:s.misReflect,misScatter:s.misScatter,pixelated:s.pixelated,bounces:i?Math.min(3,s.bounces):s.bounces,diffuseDepth:s.diffuseDepth,scatterDepth:s.scatterDepth,specularDepth:s.specularDepth,clampEnergy:s.clamp,shape:He(s,"shape"),cellSize:s.cellSize,voxelScale:[s.scaleX,s.scaleY,s.scaleZ],gridGroundOnly:s.gridGroundOnly,groundFade:s.groundFade,lightCount:s.shape==="cube"&&s.cellSize===1?u:0,edgeWidth:s.edges?s.edgeWidth:0,edgeColor:a(s.edgeColor),gridWidth:s.grid?s.gridWidth:0,gridColor:a(s.gridColor),spacing:s.gridSpacing,ground:s.ground,floorZ:s.groundLevel-.005,floorColor:a(s.groundColor),floorGloss:s.groundGloss,floorRoughness:s.groundRoughness,sunDir:Jt(s),solar:a(s.sunColor).map(h=>s.sun?s.sunPower*h:0),sunRadius:ri(s.sunSize),shadows:s.shadows,sunDisk:s.sunDisk,translucentShadows:s.translucentShadows,skyMode:l?3:He(s,"sky"),rotation:ri(s.environmentRotation),skyColor:a(s.skyColor),horizon:a(s.horizon),skyPower:l?s.environmentPower:s.skyPower,atmosphere:[s.rayleigh,s.mie,s.ozone,s.haze],rayleighColor:a(s.rayleighColor),mieColor:a(s.mieColor),ozoneColor:a(s.ozoneColor),transparent:s.transparent,flatBackground:s.background==="color",backgroundColor:a(s.backgroundColor),fog:s.fog,fogColor:a(s.fogColor),fogPhase:s.fogPhase,projection:s.projection==="vox"?0:He(s,"projection"),aperture:s.aperture,blades:s.blades,bladeAngle:ri(s.bladeAngle),focusDepth:Kt(s,e)}}var $t=class{canvas;gl;max3D;lowPrecision;cubes;display;targets;inputs;guide;units;trace;iso;surfaceQuery;shapeQuery;pickFbo;pickTexture;sync=null;surfaceGuides;cubeGuides;grid;rayParameters;filtered=null;lightCount=0;row=0;rowsPerTile=0;hasEnvironment=!1;marching=!1;samples=0;width=0;height=0;constructor(e){let t=e.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1});if(!t)throw new Error("Для рендера требуется WebGL 2");this.canvas=e,this.gl=t;let n=t;this.max3D=Number(n.getParameter(t.MAX_3D_TEXTURE_SIZE)),this.lowPrecision=!t.getExtension("EXT_color_buffer_float"),t.disable(t.DITHER),t.pixelStorei(t.UNPACK_ALIGNMENT,1),this.trace=this.cubes=gt(t,ii),this.display=gt(t,as),this.targets=[0,1].map(()=>({texture:Ue(t,0,t.TEXTURE_2D),fbo:t.createFramebuffer()})),this.inputs=[Ue(t,1,t.TEXTURE_3D),Ue(t,2,t.TEXTURE_3D),Ue(t,3,t.TEXTURE_2D),Ue(t,4,t.TEXTURE_2D),Ue(t,5,t.TEXTURE_2D,t.LINEAR)],this.guide=Ue(t,6,t.TEXTURE_2D),this.environment(null),this.units={previous:0,voxels:1,occupied:2,palette:3,lights:4,environment:5,guideTexture:6,lowPrecision:this.lowPrecision},this.trace(this.units),this.display(this.units)}environment(e){let t=this.gl,n=t;if(e&&Math.max(e.width,e.height)>Number(n.getParameter(t.MAX_TEXTURE_SIZE)))throw new Error("Размер панорамы превышает предел текстуры видеокарты.");t.activeTexture(t.TEXTURE5),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texImage2D(t.TEXTURE_2D,0,t.RGBA16F,e?.width||1,e?.height||1,0,t.RGBA,t.HALF_FLOAT,e?.data||null),this.hasEnvironment=!!e}upload(e,t){let n=this.gl,i=e.tableSize??e.coarse;if(Math.max(...e.atlasSize,...i)>this.max3D)throw new Error("Атлас или таблица адресов превышает предел 3D-текстуры видеокарты ("+this.max3D+").");this.trace=e.marching?this.iso??=gt(n,ii.replace("#version 300 es",`#version 300 es
#define MC`)):this.cubes;let r=e.size.map((u,a)=>a===2?0:(u-+!!e.marching)*.5);this.marching=!!e.marching,this.grid={paged:e.paged,gridSize:e.size,scaleOrigin:r,regionGrid:e.roots??[0,0,0]},this.trace({...this.units,...this.grid,resolution:[this.width||1,this.height||1]});for(let[u,a,l]of[[1,e.atlasSize,e.cells],[2,i,e.blocks]]){n.activeTexture(n.TEXTURE0+u);let c=l instanceof Uint32Array,h=e.marching&&u===1;n.texImage3D(n.TEXTURE_3D,0,c?n.R32UI:h?n.RG8UI:n.R8UI,...a,0,h?n.RG_INTEGER:n.RED_INTEGER,c?n.UNSIGNED_INT:n.UNSIGNED_BYTE,l)}this.updateMaterials(t),n.activeTexture(n.TEXTURE4);let o=e.marching?16:256;if(n.texImage2D(n.TEXTURE_2D,0,n.RGBA32F,o,e.lights.length/(4*o),0,n.RGBA,n.FLOAT,e.lights),n.getError()!==n.NO_ERROR)throw new Error("Не удалось загрузить текстуры сцены. Уменьшите её размер или скройте часть объектов.");this.lightCount=e.lightCount}updateMaterials(e){let t=this.gl;t.activeTexture(t.TEXTURE3),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,256,4,0,t.RGBA,t.FLOAT,e)}pick(e,t){if(!this.grid)return null;let n=this.gl;this.pickFbo||(this.pickTexture=Ue(n,7,n.TEXTURE_2D),n.texStorage2D(n.TEXTURE_2D,1,n.RGBA32UI,1,1),this.pickFbo=n.createFramebuffer(),n.bindFramebuffer(n.FRAMEBUFFER,this.pickFbo),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,this.pickTexture,0)),n.bindFramebuffer(n.FRAMEBUFFER,this.pickFbo),n.viewport(0,0,1,1);try{(this.marching?this.surfaceQuery??=gt(n,ni.replace("#version 300 es",`#version 300 es
#define MC`)):this.shapeQuery??=gt(n,ni))({...this.units,...this.grid,probeOrigin:e.origin,probeDirection:e.direction,shape:He(t,"shape"),cellSize:t.cellSize,voxelScale:[t.scaleX,t.scaleY,t.scaleZ],ground:t.ground,floorZ:t.groundLevel-.005}),n.drawArrays(n.TRIANGLES,0,3);let r=new Uint32Array(4);n.readPixels(0,0,1,1,n.RGBA_INTEGER,n.UNSIGNED_INT,r);let o=r[2]>>>16;return o?{cell:[r[0],r[1],r[2]&65535],index:o,t:new Float32Array(r.buffer)[3]}:null}finally{n.bindFramebuffer(n.FRAMEBUFFER,null),n.viewport(0,0,this.width,this.height)}}resize(e,t){if(e===this.width&&t===this.height)return;let n=this.gl;n.viewport(0,0,e,t),n.activeTexture(n.TEXTURE6),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null),n.activeTexture(n.TEXTURE0);for(let i of this.targets)if(n.bindTexture(n.TEXTURE_2D,i.texture),n.texImage2D(n.TEXTURE_2D,0,this.lowPrecision?n.RGBA8:n.RGBA32F,e,t,0,n.RGBA,this.lowPrecision?n.UNSIGNED_BYTE:n.FLOAT,null),n.bindFramebuffer(n.FRAMEBUFFER,i.fbo),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,i.texture,0),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT1,n.TEXTURE_2D,this.guide,0),n.drawBuffers([n.COLOR_ATTACHMENT0,n.COLOR_ATTACHMENT1]),n.checkFramebufferStatus(n.FRAMEBUFFER)!==n.FRAMEBUFFER_COMPLETE)throw new Error("Недостаточно видеопамяти. Уменьшите размер кадра.");this.width=e,this.height=t,this.trace({resolution:[e,t]}),this.display({resolution:[e,t]})}reset(e,t,n,i,r,o={}){this.clearFilter(),this.resize(n,i),this.samples=this.row=0,this.rayParameters=mu(e,t,n,i,r,o,this.hasEnvironment,this.lightCount);let{imageSize:u,tileOrigin:a}=this.rayParameters;this.display({imageSize:u,tileOrigin:a}),this.trace(this.rayParameters),this.rowsPerTile=Math.max(1,Math.floor(524288/n))}clearFilter(){this.filtered&&this.gl.deleteTexture(this.filtered),this.filtered=null}tile(){this.filtered&&this.clearFilter();let e=this.gl,[t,n]=this.targets;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,t.texture),e.bindFramebuffer(e.FRAMEBUFFER,n.fbo),this.trace({iteration:this.samples});let i=Math.min(this.rowsPerTile,this.height-this.row);return e.enable(e.SCISSOR_TEST),e.scissor(0,this.row,this.width,i),e.drawArrays(e.TRIANGLES,0,3),e.disable(e.SCISSOR_TEST),this.row+=i,this.row<this.height?!1:(this.row=0,this.targets.reverse(),this.samples++,!0)}show(e,t=0){let n=this.gl;this.canvas.width!==this.width&&(this.canvas.width=this.width),this.canvas.height!==this.height&&(this.canvas.height=this.height),n.viewport(0,0,this.width,this.height),n.bindFramebuffer(n.FRAMEBUFFER,null),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,this.targets[0].texture),this.display({compareCut:t,filtered:!!this.filtered,filteredTexture:this.filtered?8:0,tone:He(e,"tone"),iteration:this.samples,passType:He(e,"pass"),exposure:e.exposure,gamma:e.gamma,albedoGamma:e.colorProfile==="power"?e.gamma:2.2,saturation:e.saturation,contrast:e.contrast,vignette:e.vignette,denoise:e.denoise,bloom:e.bloomEnabled?e.bloom:0,threshold:e.threshold,radius:e.radius,bloomAspect:e.bloomAspect,guided:e.guided}),n.drawArrays(n.TRIANGLES,0,3)}fence(){let e=this.gl;this.sync&&e.deleteSync(this.sync),this.sync=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0),e.flush()}get busy(){let e=this.gl;return this.sync?e.clientWaitSync(this.sync,0,0)===e.TIMEOUT_EXPIRED?!0:(e.deleteSync(this.sync),this.sync=null,!1):!1}dispose(){let e=this.gl;this.clearFilter(),this.cubes.dispose(),this.iso?.dispose(),this.surfaceQuery?.dispose(),this.surfaceGuides?.dispose(),this.cubeGuides?.dispose(),this.shapeQuery?.dispose(),this.pickFbo&&(e.deleteFramebuffer(this.pickFbo),this.pickTexture&&e.deleteTexture(this.pickTexture)),this.display.dispose(),this.sync&&e.deleteSync(this.sync);for(let{fbo:t,texture:n}of this.targets)e.deleteFramebuffer(t),e.deleteTexture(n);for(let t of this.inputs)e.deleteTexture(t);e.deleteTexture(this.guide)}};var jt=()=>new DOMException("Рендер прерван","AbortError");function us(s){return new Promise((e,t)=>{s.toBlob(n=>n?e(n):t(new Error("Не удалось записать PNG.")),"image/png")})}var Qt=class{canvas;onProgress;onError;unbind;active=!1;paused=!1;oidn=!1;filterAuto=!0;frame=0;width=0;height=0;lost=!1;sceneDirty=!1;environmentDirty=!1;tableDirty=!1;preview=!1;pending=!1;refreshDisplay=!1;manualFilter=!1;resumeAt=0;cut=0;key;paletteKey;lightSignature;revision=-1;inputs;settings=pe;environment=null;gpu=null;error=null;request;filterQueue=Promise.resolve();filterJob;filterLifetime;model;filterMessage;get view(){return this.inputs?.view}get volume(){if(!this.inputs)throw new Error("Сцена ещё не подготовлена.");return this.inputs.volume}get materials(){if(!this.inputs)throw new Error("Палитра ещё не подготовлена.");return this.inputs.materials}constructor(e,t,n){this.canvas=e,this.onProgress=t,this.onError=n,this.unbind=new AbortController;let i={signal:this.unbind.signal};e.addEventListener("webglcontextlost",r=>{r.preventDefault(),this.lost=!0,this.gpu=null,this.fail(new Error("Контекст рендера потерян. Ожидаю восстановления WebGL."))},i),e.addEventListener("webglcontextrestored",()=>{this.lost=!1,this.sceneDirty=this.environmentDirty=!0,this.restart()},i)}draw(e,t,n=e.render,i=e.materials,r=0,o=e.palette){try{this.update(e,t,n,i,r,o)}catch(u){this.fail(u)}}update(e,t,n,i,r,o=e.palette){let u=this.canvas.clientWidth,a=this.canvas.clientHeight;if(!u||!a||this.lost)return;let l={...pe,...Ee(n)};l.groundLevel-=r;let[c,h]=jn(l,u,a),d=ts(t,c,h,e.size,l.projection,l),p=ns(l,d,c,h),f=e.visibleVolume,m=e.revision===this.revision?null:e.changedChunks?.(this.revision),g=l.colorProfile==="power"?l.gamma:0,x=JSON.stringify([i,[...o],g]),_=x!==this.paletteKey,b=f!==this.inputs?.volume||Ge(l.shape)!==Ge(this.settings.shape)||e.revision!==this.revision&&m?.size!==0;this.active=!0,this.gpu&&this.canvas.classList.remove("rt-unavailable"),this.revision=e.revision,this.paletteKey=x;let y=this.inputs?.materials;if(_||!y){y=Qi({palette:o,materials:i},g);let w=ei(y);!Ge(l.shape)&&w!==this.lightSignature&&(this.sceneDirty=!0),this.lightSignature=w,this.tableDirty=!0}let v=l.sparseVolume!==this.settings.sparseVolume&&Math.max(...f.size)<=256;(b||v)&&(this.sceneDirty=!0),this.inputs={view:d,volume:f,materials:y},this.width=c,this.height=h,this.canvas.classList.toggle("rt-alpha",l.transparent);let E=JSON.stringify(l)!==JSON.stringify(this.settings);this.settings=l,b||_||p!==this.key?(this.key=p,this.restart(!0)):E?(this.refreshDisplay=!0,this.schedule()):!this.error&&this.needsWork()&&this.schedule()}get samples(){return this.pending||this.preview?0:this.gpu?.samples||0}get goal(){return this.request?.samples??this.settings.samples}needsWork(){return this.pending||this.preview||this.refreshDisplay||!!this.request||!this.paused&&this.samples<this.goal}setEnvironment(e){this.environment=e,this.environmentDirty=!0,this.restart()}restart(e=!1){this.abort(),this.manualFilter=!1,this.error=null,this.pending=!0,this.preview=!1,this.resumeAt=e?performance.now()+140:0,this.schedule()}get useOIDN(){return this.oidn&&["beauty","clay"].includes(this.settings.pass)}get displayCut(){return this.filterAuto||this.manualFilter?this.cut:1}setFilterAuto(e){e!==this.filterAuto&&(this.filterAuto=e,this.manualFilter=!1,!e&&!this.request&&this.cancelFilter(),this.refreshDisplay=!0,this.schedule())}compare(e,t=!0){this.cut=e,this.manualFilter=t,this.refreshDisplay=!0,this.schedule()}async setOIDN(e){if(!e){this.oidn&&this.disableOIDN();return}if(!this.inputs||!["beauty","clay"].includes(this.settings.pass))throw new Error("OIDN доступен для каналов «Полный рендер» и «Глина».");this.oidn=!0,this.filterMessage="",this.compare(0),this.progress();let t=this.loadFilter(this.gpu);try{await t}catch(n){throw t!==this.model?jt():(this.disableOIDN(n),n)}if(t!==this.model)throw jt()}loadFilter(e){if(this.model)return this.model;let{signal:t}=this.filterLifetime=new AbortController;return this.model=(async()=>{if(!navigator.gpu||e?.lowPrecision)throw new Error("Для OIDN нужны WebGPU и HDR в WebGL 2. Рендер доступен без OIDN.");try{let{loadFilter:n}=await import(globalThis.voxelboxResource("src/render/oidn.ts"));return t.throwIfAborted(),await n(t)}catch(n){throw t.throwIfAborted(),new Error("Не удалось запустить OIDN. Проверьте поддержку WebGPU. Рендер доступен без OIDN.",{cause:n})}})(),this.model}disableOIDN(e){this.abort(e),this.manualFilter=!1,this.releaseFilter(),this.oidn=!1,this.filterMessage=e instanceof Error?e.message:void 0,this.refreshDisplay=!0,this.progress(),this.schedule()}releaseFilter(){this.filterLifetime?.abort(),this.filterLifetime=void 0,this.gpu?.clearFilter(),this.model?.then(e=>e.dispose(),()=>{}),this.model=void 0}async filterFrame(e,t){let n=async()=>{t.throwIfAborted();let r=await this.loadFilter(e);t.throwIfAborted();try{await r.filter(e,t)}catch(o){throw t.throwIfAborted(),new Error("Не удалось обработать кадр OIDN. Рендер доступен без OIDN.",{cause:o})}},i=this.filterQueue.then(n);return this.filterQueue=i.catch(()=>{}),i}async finishImage(e){let t=this.filterJob=new AbortController;this.progress();try{await this.filterFrame(e,t.signal)}catch(n){if(t.signal.aborted)return;this.disableOIDN(n);return}t.signal.aborted||(this.filterJob=void 0,this.refreshDisplay=!0,this.schedule())}pause(e){this.paused=e,this.progress(),(!e||this.useOIDN)&&this.schedule()}progress(){this.onProgress({samples:this.samples,goal:this.goal,paused:this.paused&&!this.request,width:this.width,height:this.height,preview:this.pending||this.preview,...this.gpu&&{lowPrecision:this.gpu.lowPrecision},capturing:!!this.request,displayCut:this.displayCut,oidn:this.useOIDN?this.filterJob?"working":(this.filterAuto||this.manualFilter)&&this.samples&&this.gpu?.filtered?"ready":"pending":"off",...this.filterMessage!==void 0&&{filterMessage:this.filterMessage}})}schedule(){!this.active||this.frame||this.lost||this.error||(this.frame=requestAnimationFrame(()=>{this.frame=0;try{this.advance()}catch(e){this.fail(e)}}))}advance(){if(!this.inputs)return;let{view:e,volume:t,materials:n}=this.inputs,i=this.gpu??=new $t(this.canvas);if(this.canvas.classList.remove("rt-unavailable"),i.busy)return this.schedule();if(this.environmentDirty&&(i.environment(this.environment),this.environmentDirty=!1),this.sceneDirty){let a=es(t,n,this.settings,i.max3D);i.upload(a,n),this.sceneDirty=!1}else this.tableDirty&&i.updateMaterials(n);if(this.tableDirty=!1,this.pending||this.preview){let a=!this.request&&performance.now()<this.resumeAt;if(this.preview&&a)return this.schedule();let l=a?Math.min(1,Math.sqrt(68e3/(this.width*this.height))):1;this.preview=l<1,this.pending=!1;let[c,h]=[this.width,this.height].map(d=>Math.max(1,Math.round(d*l)));i.reset(this.settings,e,c,h,this.preview,{shutter:this.request?.shutter??0,samples:this.goal}),this.progress()}let r=!i.samples||(!this.paused||this.request)&&i.samples<this.goal;r&&this.filterJob&&this.cancelFilter();let o=r&&i.tile();if(o&&i.samples>1&&!this.preview&&this.goal>4096){let a=Math.min(256,Math.floor(18e4/(i.width*i.height))),l=Math.min(this.goal,i.samples+a-1);for(;i.samples<l&&o;)o=i.tile()}(o||this.refreshDisplay&&i.samples)&&(i.show(this.settings,this.displayCut),this.refreshDisplay=!1,this.progress());let u=this.samples>=this.goal;if(this.useOIDN&&(this.request?!this.request.raw:this.filterAuto||this.manualFilter)&&this.samples&&!i.filtered&&(u||this.paused&&!this.request)){o?(i.fence(),this.schedule()):this.filterJob||this.finishImage(i);return}if(this.request&&u){i.show(this.settings,this.request.raw?1:0);let a=this.request;this.finishRequest(),this.progress(),a.resolve(us(this.canvas)),this.displayCut!==(a.raw?1:0)&&(this.refreshDisplay=!0)}i.fence(),(this.needsWork()||!i.samples)&&this.schedule()}fail(e){let t=e instanceof Error?e:new Error(String(e));cancelAnimationFrame(this.frame),this.frame=0,this.lost||(this.key=void 0),this.pending=!0,this.preview=!1,this.error=t,this.canvas.classList.add("rt-unavailable"),this.abort(t),this.onError(t)}capture({samples:e=this.settings.samples,signal:t,shutter:n=0,raw:i=!this.filterAuto}={}){return this.error?Promise.reject(this.error):!this.active||t?.aborted?Promise.reject(jt()):this.request?Promise.reject(new Error("Съёмка уже идёт.")):!Number.isInteger(e)||e<1||e>De.samples[2]?Promise.reject(new RangeError("Число выборок должно быть от 1 до 100 000.")):!Number.isFinite(n)||n<0||n>2*Math.PI?Promise.reject(new RangeError("Угол затвора должен быть от 0 до полного оборота.")):new Promise((r,o)=>{let u=()=>{this.abort(),this.progress(),this.schedule()};(n||this.samples>e)&&(this.cancelFilter(),this.pending=!0),this.request={samples:e,resolve:r,reject:o,...t&&{signal:t},abort:u,shutter:n,raw:i},t?.addEventListener("abort",u,{once:!0}),this.progress(),this.schedule()})}async snapshot(e=!1){let t=!e&&this.displayCut===1;if(!this.gpu||!this.samples||this.useOIDN&&!t&&!this.gpu.filtered)return this.capture({samples:this.samples||1,raw:t});this.gpu.show(this.settings,t?1:0);let n=us(this.canvas);return this.displayCut!==(t?1:0)&&(this.refreshDisplay=!0,this.schedule()),n}finishRequest(){this.request?.signal?.removeEventListener("abort",this.request.abort),this.request?.shutter&&(this.pending=!0),this.request=void 0}cancelFilter(){this.filterJob?.abort(),this.filterJob=void 0}abort(e=jt()){this.cancelFilter(),this.request&&(this.request.reject(e),this.finishRequest())}stop(){this.active=!1,this.abort(),this.releaseFilter(),cancelAnimationFrame(this.frame),this.frame=0,this.key=void 0}dispose(){this.stop(),this.unbind.abort(),this.gpu?.dispose(),this.gpu=null}};var xt;function gu(){if(xt)return xt;xt=new Uint16Array(65536);for(let s=1;s<256;s++){let e=2**(s-128)/255;for(let t=0;t<256;t++)xt[(s<<8)+t]=ft.toHalfFloat(Math.min(t*e,65504))}return xt}function oi(s){let e=di(s),t=gu(),n=0,i=0,r=new Uint16Array,o=0;return ln(e,{start(u,a){n=u,i=a,r=new Uint16Array(n*i*4)},row(u,a,l){for(let c=0;c<n;c++){let h=c*a,d=u[h+3*l]<<8;r[o++]=t[d+u[h]],r[o++]=t[d+u[h+l]],r[o++]=t[d+u[h+2*l]],r[o++]=15360}}}),{source:e,name:e.name,width:n,height:i,data:r}}async function ls(s){if(s.size>un)throw new Error("Для окружения выберите файл HDR до 64 МиБ.");let e=new Uint8Array(await s.arrayBuffer()),t=s.name.split(/[\\/]/).at(-1);return oi({name:t,bytes:e})}function xu(s,e){if(s===e)return!0;if(!s||!e||s.name!==e.name||s.bytes.length!==e.bytes.length)return!1;for(let t=0;t<e.bytes.length;t++)if(s.bytes[t]!==e.bytes[t])return!1;return!0}function cs(s,e,t=!1){let n=s.environment??null,i=s.render,r=e?"ibl":"auto",o=r!==(i?.environmentMode??"auto");if(xu(n,e)&&!o&&!(t&&Object.keys(i??{}).length))return null;let u=t?{}:o?Ee({...i,environmentMode:r}):i;return{shared:!0,chunks:[],bytes:256+(n?.bytes.length??0)+(e?.bytes.length??0),redo(){s.environment=e,i!==u&&(s.render=u)},undo(){s.environment=n,i!==u&&(s.render=i)}}}function hs({getSession:s,refresh:e,draw:t,engine:n,showError:i}){let r=0;function o(l){let c=l.environment??null;(n.environment?.source??null)!==c&&n.setEnvironment(c?oi(c):null)}function u(l,c=!1){r++,i("");let h=s(),d=cs(h.doc,l?.source??null,c);!d||!h.execute(d)||(n.setEnvironment(l),e(),t())}async function a(l){let c=s().doc,h=c.palette,d=c.environment,p=++r,f=()=>p===r&&s().doc.palette===h&&s().doc.environment===d;i("");try{let m=await ls(l);f()&&u(m)}catch(m){f()&&i(Mt(m))}}return{sync:o,load:a,reset(l){u(null,l)},cancel(){r++}}}var _t=s=>"#"+s.toString(16).padStart(6,"0");var ds={diffuse:"Матовый",metal:"Металл",glass:"Стекло",emit:"Свечение",blend:"Смесь",media:"Среда",absorb:"Поглощение",scatter:"Рассеяние",sss:"Подповерхностное",beauty:"Полный рендер",clay:"Глина",albedo:"Цвет",normal:"Нормали",depth:"Глубина",ao:"Затенение (AO)",cube:"Куб",sphere:"Сфера",cylinder:"Цилиндр",brick:"Кирпичик",marching:"Marching Cubes",view:"По окну",custom:"Задать размер",gradient:"Градиент",auto:"Авто",ibl:"Панорама HDR",uniform:"Однотонное",atmosphere:"Атмосфера",camera:"Как в редакторе",vox:"Камера VOX",panorama:"Панорама",stereo:"Стереография",fisheye:"Рыбий глаз",perspective:"Перспектива",aces:"ACES",srgb:"sRGB",power:"MagicaVoxel",reinhard:"Рейнхард",linear:"Линейная",sky:"Небо",color:"Цвет"},fs={colorProfile:"Профиль цвета",type:"Материал",metalness:"Металл",roughness:"Шероховатость",specular:"Блик",density:"Плотность",ior:"Преломление",transmission:"Прозрачность",emission:"Излучение",flux:"Мощность, 10ⁿ",medium:"Свойства",phase:"Фаза",ldr:"Доля LDR",groundRoughness:"Шероховатость",fogPhase:"Фаза",guided:"Сохранять грани",bloomAspect:"Растяжение",translucentShadows:"Тени через стекло",sun:"Солнце",sunPower:"Сила света",sunYaw:"Азимут",sunPitch:"Высота",sunSize:"Радиус",sunColor:"Цвет солнца",sunDisk:"Диск солнца",shadows:"Тени",environmentMode:"Источник",sky:"Небо",skyColor:"Цвет неба",skyPower:"Сила неба",horizon:"Горизонт",rayleigh:"Рэлей",mie:"Ми",ozone:"Озон",haze:"Фаза Ми",rayleighColor:"Цвет Рэлея",mieColor:"Цвет Ми",ozoneColor:"Цвет озона",scaleX:"Масштаб X",scaleY:"Масштаб Y",scaleZ:"Масштаб Z",groundFade:"Горизонт",gridGroundOnly:"Только на полу",environmentRotation:"Поворот",ground:"Пол",groundColor:"Цвет пола",groundLevel:"Уровень Z",groundGloss:"Зеркальность",environmentPower:"Сила HDR",fog:"Плотность",fogColor:"Цвет тумана",projection:"Проекция",aperture:"Диафрагма",focus:"Сдвиг фокуса",blades:"Лепестки",bladeAngle:"Угол",fov:"Угол обзора",focusLocked:"Фиксировать глубину",focusDistance:"Глубина фокуса",tone:"Тон",exposure:"Экспозиция",saturation:"Насыщенность",contrast:"Контраст",gamma:"Гамма",vignette:"Виньетка",bloomEnabled:"Включить свечение",bloom:"Сила ореола",threshold:"Порог",radius:"Радиус, px",denoise:"Шумоподавление",samples:"Выборок",bounces:"Глубина луча",scatterDepth:"Рассеяний",diffuseDepth:"Диффузных",specularDepth:"Отражений",clamp:"Лимит света",antiAlias:"Сглаживание",scale:"Масштаб",pass:"Канал",globalIllumination:"Вторичное освещение",misReflect:"MIS отражений",misScatter:"MIS рассеяния",pixelated:"Свет по ячейкам",sparseVolume:"Разреженная упаковка",transparent:"Прозрачный фон",background:"Фон",backgroundColor:"Цвет фона",sizeMode:"Размер",width:"Ширина, px",height:"Высота, px",shape:"Ячейка",cellSize:"Размер",grid:"Сетка пола",gridWidth:"Толщина",gridSpacing:"Шаг",gridColor:"Цвет сетки",edges:"Грани",edgeColor:"Цвет граней",edgeWidth:"Толщина"},_u={colorProfile:"В MagicaVoxel гамма применяется и к исходным цветам, и к кадру. В sRGB она меняет только вывод.",specular:"Сила отражения неметаллической части",ior:"Показатель преломления относительно воздуха",flux:"Множитель потока. Ступени 0, 1, 2, 3, 4 соответствуют ×1, ×10, ×100, ×1000, ×10000.",specularDepth:"Максимум зеркальных отражений и преломлений в пределах глубины луча.",sunYaw:"Направление света вокруг оси Z",sunSize:"Угловой радиус солнца. Увеличьте для мягких теней.",transparent:"Скрыть фон и пол в первом луче. Они продолжают влиять на освещение.",samples:"От 1 до 100 000 выборок на пиксель. Больше выборок — меньше шума. Ползунок до 256.",bounces:"Максимум шагов на пути луча. Для длинных цепочек отражений увеличьте и поле «Отражений».",diffuseDepth:"Максимум рассеянных отражений",scatterDepth:"Максимум рассеяний в объёмных средах",clamp:"Энергия одной выборки до 5000. Ноль отключает ограничение. Быстрый ползунок до 64.",focus:"Смещение относительно центра вращения в вокселях",blades:"Меньше трёх даёт круглую диафрагму",focusLocked:"Сохранить глубину при перемещении камеры. Для повторной фокусировки выберите точку.",focusDistance:"Расстояние до плоскости или сферы резкости в вокселях",aperture:"Размер диафрагмы в вокселях. Ноль даёт резкое изображение.",groundLevel:"Высота плоскости пола относительно нулевого слоя",gamma:"Степень гамма-коррекции",fog:"Плотность тумана MagicaVoxel. Быстрый ползунок до 10, числовой ввод до 5000.",environmentMode:"Авто использует загруженную панораму, а без неё — небо.",bloomEnabled:"Отключить вычисление ореола, сохранив его настройки.",bloomAspect:"Множитель ширины ореола. Единица даёт круглый ореол.",denoise:"Двусторонний фильтр с учётом разницы яркости и прозрачности",guided:"Учитывать нормаль поверхности и индекс материала на границе фильтра",ldr:"Уменьшить яркость самого источника в кадре, сохранив силу освещения сцены",translucentShadows:"Пропускать свет через стекло и объёмные материалы с учётом поглощения",misReflect:"Совмещать выборку светящихся граней и распределения микрограней GGX",misScatter:"Совмещать выборку источников и фазовой функции в рассеивающей среде",pixelated:"Считать свет в центре кубической грани для равномерной заливки внутри ячейки",sparseVolume:"Хранить непустые блоки 8 × 8 × 8. Для сцен длиннее 256 ячеек включается автоматически."},vu={sunPitch:1,sunYaw:1,bladeAngle:1,environmentRotation:1,focus:.1,groundLevel:.1,emission:.01,sunSize:.1,threshold:.1,fog:.1,edgeWidth:.001,gridWidth:.001,samples:1,radius:1},yu=new Set(["sunYaw","sunPitch","sunSize","bladeAngle","fov","environmentRotation"]),ps={samples:[1,256],emission:[0,20],clamp:[0,64],sunPower:[0,5],skyPower:[0,5],environmentPower:[0,5],fog:[0,10],aperture:[0,3],density:[0,2],focus:[-24,24],focusDistance:null,groundLevel:[-24,24],width:null,height:null};function A(s,e,t){let n=document.createElement(s);return e&&(n.className=e),t&&(n.textContent=t),n}function Mu(s){let e=A("select");for(let t of s)e.add(new Option(ae(ds,t)?ds[t]:t,t));return e}function ms(s){let e=(s.valueAsNumber-Number(s.min))/(Number(s.max)-Number(s.min));s.style.setProperty("--value",100*e+"%")}function vt(s,e,t,n){let i=n?Me[n]:De,r=e==="fog"?st:Number,o=e==="fog"?rn:Number,u=e==="type"?["diffuse",Object.keys(Me)]:i[e];if(!u)throw new Error("Нет параметра "+e);let a=u[0],l=yu.has(e),c=fs[e]+(l?", °":""),h=A("div",l?"rt-field rt-degrees":"rt-field"),d=A("label","",fs[e]),p=e.endsWith("Color")||e==="horizon",f=u.length===2?Mu(u[1]):A("input"),m;if(f instanceof HTMLInputElement){if(u.length===1)f.type="checkbox";else if(p)f.type="color";else if(u.length!==2){let[,_,b,y]=u;f.type="number";let v=f.value;if(f.onfocus=()=>{v=f.value},f.onkeydown=E=>{E.key!=="Enter"&&E.key!=="Escape"||(E.preventDefault(),E.stopPropagation(),E.key==="Escape"&&(f.value=v),f.blur())},f.min=String(o(_)),f.max=String(o(b)),f.step=String(vu[e]??(y?1:.01)),ps[e]!==null){let E=A("input");m=E,m.type="range",[m.min,m.max]=(ps[e]??[_,b]).map(String),m.step=f.step,m.setAttribute("aria-label",c+" · ползунок"),m.oninput=()=>{ms(E),f.value=E.value,t(e,r(E.valueAsNumber),!0)},m.onchange=()=>t(e,r(E.valueAsNumber),!1),h.classList.add("rt-number")}}}f.id="rt-"+e,l&&f.setAttribute("aria-label",c),d.htmlFor=f.id;let g=_u[e];g&&(h.title=g),h.append(d),m&&h.append(m),h.append(f),s.append(h);function x(_){f.type==="number"&&(_=o(Number(_))),f.type==="checkbox"?f.checked=!!_:p?f.value=_t(Number(_)):f.value!==String(_)&&(f.value=String(_)),m&&(m.value=String(_),ms(m))}return p&&(f.oninput=()=>t(e,parseInt(f.value.slice(1),16),!0)),f.onchange=()=>{f.type==="number"?t(e,Number.isFinite(f.valueAsNumber)?r(f.valueAsNumber):a,!1):f.type==="checkbox"?t(e,f.checked,!1):t(e,p?parseInt(f.value.slice(1),16):f.value,!1)},{row:h,input:f,...m&&{range:m},update:x,toInput:o}}var ai="M12 2 21 7V17L12 22 3 17V7ZM3 7l9 5 9-5M12 12v10",bu="M2 12Q12 -2 22 12 12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",gs="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5",xs={cube:ai,eye:bu,book:"M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1Zm0 0v15",terminal:"M4 5l7 7-7 7m8 0h8",sun:"M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",aperture:"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M6 4l6 10M2 13h11M7 21l6-10M18 20l-6-10M22 11H11M17 3l-6 10",document:"M5 2.5h9l5.5 5.5v13.5H5ZM14 2.5V8h5.5","mouse-left":"M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM5 10h14M12 2v8M7.5 8l2-3v3","mouse-right":"M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM5 10h14M12 2v8m2.5-2V5l2 3Z","mouse-middle":"M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM11 6h2v5h-2Z","mouse-scroll":"M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM9 9l3-3 3 3m-6 6 3 3 3-3",cut:"M8 16 20 3M8 8l12 13M8 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM8 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",paste:"M8 5H5v16h14V5h-3M8 3h8v4H8ZM9 12h6m-6 4h4",duplicate:"M9 9h12v12H9ZM4 15H3V3h12v2m-3 10h6m-3-3v6",shape:"M5 4h14v16H5ZM5 8l4-4m-4 9 9-9M5 18 19 4M8 20 19 9m-6 11 6-6",modifiers:"M5 5h14L12 12Zm0 14h14l-7-7Z",chevronRight:"m9 6 6 6-6 6",film:"M2 4h20v16H2Zm5 0v16M17 4v16M2 9h5m10 0h5M2 15h5m10 0h5",first:"M5 5v14m14-14L9 12l10 7Z",last:"M19 5v14M5 5l10 7-10 7Z",prev:"m15 5-7 7 7 7",next:"m9 5 7 7-7 7",nextkey:"M5 4v16M9 12l6-6 6 6-6 6Z",prevkey:"M19 4v16M3 12l6-6 6 6-6 6Z",play:"M6 4v16l13-8Z",pause:"M6 5h3v14H6Zm9 0h3v14h-3Z",keyframe:"M12 2 22 12 12 22 2 12ZM8 12h8m-4-4v8",export:"M4 15v5h16v-5M12 3v12m-5-7 5-5 5 5",download:"M4 15v5h16v-5M12 2v13m-5-5 5 5 5-5",more:"M5 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M19 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2",rename:"M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1ZM14 5l5 5",sortName:"M6 4v16m-4-4 4 4 4-4M11 5h10m-10 5h7m-5 5h3",link:"M9 15l6-6M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2M11 7l2-2a4.25 4.25 0 0 1 6 6l-2 2",unlink:"M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2M11 7l2-2a4.25 4.25 0 0 1 6 6l-2 2M3 3l18 18",filter:"M3 5h18l-7 8v5l-4 2v-7Z",gradient:"M3 5h18v14H3Zm3 0v14M9 5v14m5-14v14",hidden:"M3 3l18 18M5.8 7.5A19 19 0 0 0 2 12q5.7 8 13 6M10 5.3q6.2-1.5 12 6.7l-2.8 3.4M10 10a3 3 0 0 0 4 4",lock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",unlock:"M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0m-4 8v2",menu:"M3 6h18M3 12h18M3 18h18",chevron:"m6 9 6 6 6-6",close:"M6 6l12 12M6 18 18 6",plus:"M5 12h14M12 5v14",new:"M14 3H5v18h14V8zM14 3v5h5m-10 6h6m-3-3v6",open:"M3 19V5h7l2 3h8v3M3 19l3-8h16l-3 8Z",history:"M3 4v6h6M3 10a9 9 0 1 1 .6 6M12 7v6l3 2",save:"M3 3h14l4 4v14H3ZM8 3v6h8V3M7 21v-7h10v7","save-as":"M10 21H3V3h13l5 5M7 3v6h8V3m-3 15 7-7 3 3-7 7h-3Z",image:"M3 4h18v16H3ZM3 18l5-5 3 3 5-6 5 5M9 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0",mesh:ai+"M3 7l9 15 9-15H3ZM12 2v10",layers:"M12 3 22 8 12 13 2 8ZM2 12l10 5 10-5M2 16l10 5 10-5","layer-paint":"M11 3 20 7.5 11 12 2 7.5ZM2 12l9 4.5 3-1.5M2 16.5l9 4.5 3-1.5M19 12s-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z",world:"M12 2l6 3v6l-6 3-6-3V5ZM6 5l6 3 6-3M12 8v6M6 10l-4 3v5l5 3 5-3v-4M2 13l5 3v5m0-5 5-2M18 10l4 3v5l-5 3-5-3m10-5-5 3v5m0-5-5-2",render:"M7 7l2-3h6l2 3h4v13H3V7ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",undo:"M9 4 3 10l6 6M3 10h10q8 0 8 9",redo:"M15 4l6 6-6 6m6-6H11q-8 0-8 9",help:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3h.1",sliders:"M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 4h4v4H6Zm8 6h4v4h-4Zm-6 6h4v4H8Z",add:"M14 19l-4 2-8-4V8l8-4 7 4v3M2 8l8 4 7-4M10 12v9m5-6h7m-3.5-3.5v7",eraser:"M3 14 14 3l7 7-10 10H9ZM8 9l7 7m-4 4h10",brush:"M8 13C12 7 19 2 21 3c1 2-4 9-10 13M8 13q-4-1-4 4l-2 3q10 2 9-4Z",pipette:"M12 6l6 6m-4-4 4-5a2 2 0 1 1 3 3l-5 4m-3-3L4 16l-1 5 5-1 9-9",marquee:"M6 4H3v3m0 3v4m0 3v3h3m4 0h4m4 0h3v-3m0-3v-4m0-3V4h-3m-4 0h-4",line:"M3 16h5v5H3ZM16 3h5v5h-5ZM8 16l8-8",box:"M2 8h14v12H2zM2 8l6-5h14v12l-6 5M16 8l6-5",sphere:"M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 2C3 3 3 21 12 22M2 12c0 6 20 6 20 0",ellipse:"M21 8a10 6-30 1 1-18 8 10 6-30 1 1 18-8Z",cylinder:"M4 6a8 3.5 0 1 1 16 0 8 3.5 0 1 1-16 0Zm0 0v12a8 3.5 0 0 0 16 0V6",face:"M2 15l10 5 10-5-6-3M2 15l6-3M12 15V3M7 8l5-5 5 5",fill:"M3 12l9-9 8 8-9 9ZM7 2l7 7M4 12h15m2 3s-2 3-2 4a2 2 0 1 0 4 0c0-1-2-4-2-4Z",stamp:"M4 18v-3q0-3 5-3c3-1-4-10 3-10s0 9 3 10q5 0 5 3v3Zm2 3h12",lasso:"M5 14c-10-8 16-16 17-6 .4 6-8 9-13 8M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 19q4 5 9 1",connected:"M4 4h6v6H4Zm10 10h6v6h-6ZM7 10v7h7m0-10h4m-2-2v4",replace:"M5 5h14v14H5Z",union:"M3 3h12v6h6v12H9v-6H3ZM9 9v2m0-2h2m4 4v2h-2",subtract:"M3 3h12v6H9v6H3Zm6 15v3h3m5 0h4v-4m0-4V9h-3",intersect:"M9 9h6v6H9ZM3 7V3h4m5 0h3v2m-12 7v3h2m4 4v2h3m5 0h4v-4m0-4V9h-2",expand:"M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5M4 4l6 6m10 10-6-6M4 20l6-6M20 4l-6 6",shrink:"M4 4l6 6V5m0 5H5m15 10-6-6v5m0-5h5M4 20l6-6v5m0-5H5M20 4l-6 6V5m0 5h5",move:"M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3",repeat:"M3 11V6h17l-4-4m4 4-4 4m5 3v5H4l4 4m-4-4 4-4",resize:"M3 9V3h18v18h-6M3 13h8v8H3Zm8 0 6-6m-4 0h4v4",rotate:"M4 4v6h6M4 10a8.5 8.5 0 1 1 .7 6",flip:"M2 18 8 6v12Zm20 0L16 6v12ZM12 2v3m0 4v6m0 4v3",focus:gs+"M8 8h8v8H8Z",grid:"M4 4h16v16H4Zm5 0v16m6 0V4M4 9h16m0 6H4",edges:ai+"M3 12l9 5 9-5M8 10v9m8-9v9M8 5l9 4m-1-4-9 4",ground:"M2 12l10-5 10 5-10 5ZM2 16l10 5 10-5",shadow:"M13 8a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M6 16h12l4 5H10ZM12 16l4 5",copy:"M8 8h12v13H8ZM4 16H3V3h12v1",merge:"M3 3h6v5H3Zm12 0h6v5h-6ZM8 16h8v5H8ZM6 8v4h12V8m-6 4v4",trash:"M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7",up:"m5 15 7-7 7 7",down:"m5 9 7 7 7-7",solo:gs+"M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0"};function We(s){if(!ae(xs,s))throw Error("Не найден значок "+s);let e="http://www.w3.org/2000/svg",t=document.createElementNS(e,"svg");t.setAttribute("viewBox","0 0 24 24"),t.setAttribute("aria-hidden","true"),t.classList.add("icon"),t.dataset.glyph=s;let n=document.createElementNS(e,"path");return n.setAttribute("d",xs[s]),t.append(n),t}function _s(s,e,t){let n,i=()=>n?.abort();e.addEventListener("abort",i,{once:!0}),s.addEventListener("scroll",i,{signal:e});function r(o,u,a,l){let c=document.createElement("button");c.type="button",c.className="flat rt-menu-trigger",c.title=u,c.setAttribute("aria-label",u),c.setAttribute("aria-haspopup","menu"),c.setAttribute("aria-expanded","false"),c.append(a,We(a?"chevron":"more")),o.append(c);async function h(d){let p=c.getAttribute("aria-expanded")==="true";if(i(),p)return;let f=new AbortController,m=new AbortController;n=f,c.setAttribute("aria-expanded","true"),f.signal.addEventListener("abort",()=>{m.abort(),c.setAttribute("aria-expanded","false"),n=void 0},{once:!0}),document.addEventListener("pointerdown",g=>{g.target instanceof Node&&c.contains(g.target)||f.abort()},{signal:m.signal}),document.addEventListener("keydown",g=>{g.key==="Escape"?(g.preventDefault(),g.stopPropagation(),f.abort()):g.key==="Tab"&&f.abort()},{signal:m.signal});try{let{showActions:g}=await import(globalThis.voxelboxResource("src/ui/editor-chrome.tsx"));if(f.signal.aborted)return;if(!c.getClientRects().length)return i();g(c,l,d,f)}catch{f.abort(),t("Не удалось открыть меню. Повторите попытку.")}finally{m.abort()}}return c.onclick=d=>{h(d.detail?"pointer":"first")},c.onkeydown=d=>{d.key!=="ArrowDown"&&d.key!=="ArrowUp"||(d.preventDefault(),d.stopPropagation(),h(d.key==="ArrowUp"?"last":"first"))},c}return{addMenu:r,close:i}}function ce(s,e="элемент интерфейса"){if(s==null)throw Error("Не найден "+e+".");return s}function j(s,e){return ce(s.querySelector(e),e)}function H(s,e,t,n,i=!1){let r=A("button",i?"flat":"",i?"":e);return r.title=e,r.type="button",r.setAttribute("aria-label",e),n&&r.prepend(We(n)),r.onclick=t,s.append(r),r}function vs(s,e){let t=A("div","section-heading");return t.append(A("h2","",e)),s.append(t),t}function en(s,e){let t=A("details");return t.append(A("summary","",e)),s.append(t),t}function ys(s,e){let{changeSetting:t,applyPreset:n}=e,i=new Map,r=b=>ce(i.get(b),b),o=A("section","rt-settings"),u=A("div","rt-tabs"),{addMenu:a,close:l}=_s(o,e.signal,e.status),c=[];u.setAttribute("role","group"),u.setAttribute("aria-label","Параметры рендера"),j(s,".rt-top").append(u),s.append(o);function h(b){let y=A("div","rt-page");y.id="rt-page-"+c.length;let v=H(u,b,()=>{let w=c.find(R=>!R.pane.hidden);w&&(w.offset=o.scrollTop);for(let R of c)R.pane.hidden=R.tab!==v,R.tab.setAttribute("aria-pressed",String(R.tab===v));o.scrollTop=E.offset});v.setAttribute("aria-controls",y.id),y.hidden=c.length>0,v.setAttribute("aria-pressed",String(!y.hidden)),o.append(y);let E={tab:v,pane:y,offset:0};return c.push(E),y}function d(b,y,v="rt-group"){let E=A("div",v);for(let w of y)i.set(w,vt(E,w,t));return b.append(E),E}function p(b,y,v=!0){let E=A("section","rt-section"),w=A("div","rt-heading"),R=A("div","rt-body");R.id=b.id+"-section-"+b.childElementCount;let I=H(w,y,()=>{R.hidden=!R.hidden,I.setAttribute("aria-expanded",String(!R.hidden)),R.hidden||f(E)});I.className="rt-disclosure",I.removeAttribute("title"),I.setAttribute("aria-controls",R.id),I.setAttribute("aria-expanded",String(v)),R.hidden=!v;let S=A("span","rt-summary");return S.id=R.id+"-summary",I.setAttribute("aria-describedby",S.id),I.replaceChildren(A("span","",y),S),E.append(w,R),b.append(E),{toggle:I,header:w,body:R,summary:S}}function f(b){let y=b.getBoundingClientRect(),v=o.getBoundingClientRect();y.bottom<=v.bottom&&y.top>=v.top||b.scrollIntoView({block:y.height>v.height?"start":"nearest"})}o.addEventListener("toggle",b=>{b.target instanceof HTMLDetailsElement&&b.target.open&&f(b.target)},!0);function m(b,y,v=[]){let E=en(b,y),w=A("span","rt-summary"),R=A("span","",y);return j(E,"summary").replaceChildren(R,w),v.length&&d(E,v),{detail:E,title:R,summary:w}}function g(b,y){let v=d(b,y,"rt-tools-inline");for(let E of y){let{row:w,input:R}=r(E);R.title=j(w,"label").textContent,R.type==="checkbox"&&R.setAttribute("role","switch")}return v}function x(b,y,v,E){let w=a(b,y,v,Object.entries(E).map(([R,I])=>{let S={label:R,run:()=>n(I)};return typeof I=="function"?{...S,separate:!0}:I.width&&I.height?{...S,note:I.width+" × "+I.height,aspect:I.width/I.height}:S}));return w.dataset.guide=y==="Обработка кадра"?"rt-presets":y==="Световые схемы"?"rt-schemes":"rt-formats",w}let _=document.getElementById("frame-render");return a(j(s,".rt-actions"),"Другие действия рендера","",[..._?[{label:"Облёт и анимация…",run:()=>_.click()}]:[],{label:"Уроки рендера",run:()=>window.dispatchEvent(new Event("voxelbox-recipes"))},{label:"Сбросить настройки рендера",separate:!!_,run:()=>e.resetEnvironment(!0)}]),{page:h,group:d,section:p,extra:m,headerFields:g,fields:i,field:r,presetsFor:x,close:l}}function Ms(s,e){let t=A("div","rt-comparison"),n=A("div","row segments");n.dataset.slot="toggle-group",n.dataset.variant="segmented",n.setAttribute("role","group"),n.setAttribute("aria-label","Сравнение шумоподавления");let i=A("input");i.type="range",i.min="1",i.max="99",i.value="50",i.hidden=!0,i.setAttribute("aria-label","Разделитель до и после шумоподавления"),i.oninput=()=>e(i.valueAsNumber/100);function r(o){let u=o===1?0:o===0?1:2;for(let a of n.children)a.setAttribute("aria-pressed",String(a===n.children[u]));i.hidden=u!==2}for(let[o,u]of[["До",1],["После",0],["Сравнить",null]])H(n,o,()=>{r(u),e(u??i.valueAsNumber/100)});return t.append(n,i),s.append(t),(o,u,a)=>{let l=!t.hidden;t.hidden=!a&&(o.denoise===0||!["beauty","clay","ao"].includes(o.pass)),t.hidden?l&&u&&e(0,!1):r(u)}}function bs(s){let e=document.createElement("a"),t=document.getElementById("filename")?.textContent||"voxelbox";e.download=t.replace(/\.[^.]+$/,"")+".png",e.href=URL.createObjectURL(s),e.click(),setTimeout(()=>URL.revokeObjectURL(e.href),3e4)}function Ss({engine:s,camera:e,draw:t,status:n,report:i}){let r;function o(l=!1){return t(),s.snapshot(l)}async function u(l=!1){try{bs(await o(l)),n("Сохранён кадр PNG")}catch(c){i(c)}}async function a(){if(r||!s.active)return;let l=A("dialog","rt-photo-status"),c=new AbortController;r=c;let h=s.paused;s.pause(!0);let d=A("progress"),p=A("h2","","Подготовка фото"),f=s.settings,m=A("p","hint",f.width+" × "+f.height+" px · Выборок на пиксель "+f.samples);l.append(p,m,d),H(l,"Отменить",()=>c.abort()).dataset.i18n="photo-cancel",l.oncancel=()=>c.abort(),document.body.append(l),l.showModal();try{let{photo:g}=await import(globalThis.voxelboxResource("src/render/photo.ts"));c.signal.throwIfAborted();let x=await g(s,e,c.signal,(_,b)=>{d.value=_,p.textContent=(b?"Фильтр OIDN · ":"Съёмка фото · ")+(100*_).toFixed(1)+"%"});bs(x),n("Фото PNG сохранено")}catch(g){g instanceof Error&&g.name==="AbortError"?n("Съёмка отменена"):i(g)}finally{s.pause(h),r=void 0,l.close(),l.remove()}}return{save:()=>u(!1),saveFiltered:()=>u(!0),savePhoto:a,snapshot:o,capture(l){return t(),s.capture(l)},cancelPhoto(){r?.abort()}}}var Es={Вода:{type:"glass",ior:1.333,density:.035,roughness:.02},Лёд:{type:"glass",ior:1.31,density:.2,roughness:.24},Зеркало:{type:"metal",metalness:1,roughness:0},Пластик:{type:"metal",metalness:0,roughness:.24,specular:.6},Лампа:{type:"emit",emission:12,ldr:.5},Дым:{type:"media",medium:"scatter",density:.25,phase:.4},Воск:{type:"media",medium:"sss",density:.65,phase:.35,ior:1.44},Стекло:{type:"glass",ior:1.52,density:.08,roughness:0}};function As(s,e){let{currentMaterial:t,changeMaterial:n,changeProperty:i,status:r}=e,o=e.materialClipboard??{},u,a=new Map,l=k=>ce(a.get(k),k),c=A("section","rt-material"),h=vs(c,"Материал");c.setAttribute("aria-label","Материал выбранного цвета");let d=document.getElementById("palette"),p=document.getElementById("material-tab"),f=A("button","rt-index flat");f.type="button",f.disabled=!d,f.onclick=k=>{d&&(d.querySelector('#rt-palette-toggle[aria-expanded="false"]')?.click(),d.scrollIntoView({block:"start"}),d.querySelector("#swatches")?.scrollIntoView({block:"nearest"}),k.detail||d.querySelector(".pal-current")?.focus())};let m=A("i"),g=A("span");f.append(m,g),h.append(f);let x=A("div","rt-tools"),_=H(x,"Все",e.toggleAll);_.id="rt-all-materials",_.className="flat",_.title="Применять ко всем 255 цветам",_.setAttribute("aria-label",_.title);let b=H(x,"Скопировать материал",()=>{o.value=t(),y.disabled=!1,r("Материал скопирован")},"copy",!0),y=H(x,"Вставить материал",()=>{o.value&&n(o.value)},"paste",!0);y.disabled=!o.value,o.onCopy=()=>{y.disabled=!1},e.signal.addEventListener("abort",()=>{delete o.onCopy},{once:!0});let v=H(x,"Вернуть матовый материал",()=>n({type:"diffuse"}),"rotate",!0);h.append(x);let E=vt(c,"type",(k,O)=>{St(O)&&n({type:O})});j(E.row,"label").textContent="Тип материала",E.input.title="Тип материала",h.insertBefore(E.row,x);let w=d?.querySelector("#color-code");if(w){let k=new IntersectionObserver(([O])=>{c.classList.toggle("rt-color-in-view",O.isIntersecting)});k.observe(w),e.signal.addEventListener("abort",()=>k.disconnect(),{once:!0})}let R=A("p","hint rt-scope");R.setAttribute("role","status"),c.append(R);let I=en(c,"Готовые материалы");I.className="rt-samples";let S=A("span","rt-summary");j(I,"summary").append(S);let M=A("div","rt-presets");M.setAttribute("role","group"),M.setAttribute("aria-label","Готовые материалы"),M.dataset.slot="toggle-group",I.append(M);let C=Object.entries(Es).map(([k,O])=>({choice:H(M,k,()=>n(O)),values:xe(O)})),P=A("div","rt-properties");c.append(P);let F=en(c,"Среда");F.className="rt-medium";let L=A("span","rt-summary");j(F,"summary").append(L);let q=A("div");F.append(q);for(let k of[I,F])k.addEventListener("toggle",()=>{k.open&&k.contains(document.activeElement)&&k.scrollIntoView({block:"nearest"})});s.append(c);function Q(k,O,ee,V,ie){if(m.style.background=ee,g.textContent=O>1?"×"+O:String(k),_.setAttribute("aria-pressed",String(ie)),p?.classList.toggle("all-materials",ie),R.hidden=O<2,!R.hidden){let oe="Тип и образец применятся к "+(ie?"всем 255 цветам":"выбранным цветам ("+O+")")+". Свойства изменятся только у совместимых материалов.";R.textContent!==oe&&(R.textContent=oe)}f.title="К палитре · Индекс "+k+" · "+ee,f.setAttribute("aria-label",f.title),E.update(V.type);let K=Me[V.type],ye=Object.keys(K).filter(z=>ae(K,z)),he="";for(let{choice:z,values:oe}of C){let de=O===1&&V.type===oe.type&&ye.every(fe=>V[fe]===oe[fe]);z.setAttribute("aria-pressed",String(de)),de&&(he=z.textContent)}if(S.textContent!==he&&(S.textContent=he),u!==V.type){u=V.type,a.clear(),P.replaceChildren(),q.replaceChildren(),F.hidden=V.type!=="glass"&&V.type!=="blend";for(let z of ye){let oe=!F.hidden&&["density","medium","phase","emission","flux"].includes(z),de=vt(oe?q:P,z,i,V.type);z==="medium"&&(j(de.row,"label").textContent="Режим"),a.set(z,de)}F.hidden||q.prepend(l("medium").row)}for(let z of ye)l(z).update(V[z]??ce(K[z],z)[0]);if("medium"in Me[V.type]){let z=l("medium").input;z instanceof HTMLSelectElement&&!F.hidden&&(L.textContent=z.selectedOptions[0]?.textContent??""),l("emission").row.hidden=!qe(V),l("flux").row.hidden=l("emission").row.hidden,l("phase").row.hidden=V.medium!=="scatter"&&V.medium!=="sss"}}return{sync:Q,copy:b,paste:y,resetMaterial:v}}var ui={Нейтральная:{tone:"linear",exposure:-.5,contrast:1,saturation:1,vignette:0,bloom:0,gamma:2.2},Плёнка:{tone:"aces",exposure:-.65,contrast:1.08,saturation:.87,vignette:.38,bloom:.1,gamma:2.2},Монохром:{tone:"aces",exposure:-.45,contrast:1.15,saturation:0,vignette:.2,bloom:0,gamma:2.2},"Мягкий свет":{tone:"reinhard",exposure:.1,contrast:.95,saturation:1.06,vignette:.1,bloom:.55,threshold:.8,radius:16}};var ws={Студия:{sun:!0,sunPower:1.6,sunPitch:48,sunYaw:-115,sunSize:12,sunColor:16774372,sky:"gradient",skyPower:.9,skyColor:12703487,horizon:15331327,fog:0,shadows:!0},Облачно:{sun:!1,sky:"uniform",skyPower:1.35,skyColor:14478079,fog:.001},Закат:{sun:!0,sunPower:3.1,sunPitch:19,sunYaw:-155,sunSize:4,sunColor:16753234,sky:"gradient",skyPower:.78,skyColor:9017855,horizon:16766403,fog:.001,fogPhase:.12,shadows:!0},Ночь:{sun:!0,sunPower:.24,sunPitch:33,sunYaw:97,sunSize:6,sunColor:11389695,sky:"gradient",skyPower:.19,skyColor:3624094,horizon:6909338,fog:0,shadows:!0}},tn={"По окну":{sizeMode:"view",scale:1},...Object.fromEntries(tt.map(s=>[s.label,nt(s)])),"Поменять оси":s=>({sizeMode:"custom",width:s.height,height:s.width})};function Su(s){s.width=s.height=144;let t=s.getContext("2d");if(!t)return s.hidden=!0,()=>{};let n=t.createImageData(144,144),i=new Float32Array(20736*3);for(let r=0;r<20736;r++){let o=(r%144+.5-72)/72,u=(144/2-Math.floor(r/144)-.5)/(144/2),a=o*o+u*u;a>1||(i[r*3]=o,i[r*3+1]=-Math.sqrt(1-a),i[r*3+2]=u,n.data[4*r+3]=255)}return r=>{let[o,u,a]=Jt(r),{data:l}=n,c=r.sunColor>>16,h=r.sunColor>>8&255,d=r.sunColor&255;for(let p=0,f=0;p<l.length;p+=4,f+=3){if(!l[p+3])continue;let m=o*i[f]+u*i[f+1]+a*i[f+2],g=.81*Math.sqrt(Math.max(0,m)),x=40+11*i[f+2]+12*(1+i[f+1]);l[p]=x+c*g,l[p+1]=x+6+h*g,l[p+2]=x+16+d*g}t.putImageData(n,0,0)}}function Ts({sunYaw:s,sunPitch:e},t,n){let i=s+t;return{sunYaw:Math.abs(i)<=180?i:((i+180)%360+360)%360-180,sunPitch:Math.min(90,Math.max(-90,e-n))}}function Cs(s,e){let t=A("div","rt-direction"),n=A("canvas");n.id="rt-sun-direction",n.title="Потяните влево или вправо для изменения азимута, вверх или вниз для изменения высоты. Shift — точная настройка.",n.tabIndex=0,n.setAttribute("role","slider"),n.setAttribute("aria-label","Направление солнца"),n.setAttribute("aria-valuemin","-180"),n.setAttribute("aria-valuemax","180"),n.setAttribute("aria-description","Влево и вправо меняют азимут, вверх и вниз — высоту."),t.append(n),s.append(t);let i=Su(n),r=pe,o=-1,u;function a(){if(!u)return;let{pointer:d}=u;u=void 0,n.hasPointerCapture(d)&&n.releasePointerCapture(d)}function l(){u&&(a(),e.cancelSun())}n.onpointerdown=d=>{if(d.button||u||!d.isPrimary)return;let p=(d.shiftKey?15:90)/n.getBoundingClientRect().width;u={...r,pointer:d.pointerId,x:d.clientX,y:d.clientY,speed:p},n.focus({preventScroll:!0}),n.setPointerCapture(d.pointerId)};function c(d,p){if(!u||d.pointerId!==u.pointer)return;let{x:f,y:m,speed:g}=u,x=Ts(u,Math.round((d.clientX-f)*g),Math.round((d.clientY-m)*g));p||a(),(!p||x.sunYaw!==r.sunYaw||x.sunPitch!==r.sunPitch)&&e.changeSun(x,p)}n.onpointermove=d=>c(d,!0),n.onpointerup=d=>c(d,!1),n.onpointercancel=n.onlostpointercapture=n.onblur=l,n.onkeydown=d=>{let p=(d.ctrlKey||d.metaKey)&&d.code==="KeyZ"&&!d.shiftKey;if(u&&(d.key==="Escape"||p))return d.preventDefault(),d.stopPropagation(),l();if(d.ctrlKey||d.altKey||d.metaKey||u)return;let f=+(d.key==="ArrowRight")-+(d.key==="ArrowLeft"),m=+(d.key==="ArrowDown")-+(d.key==="ArrowUp");if(!f&&!m)return;d.preventDefault(),d.stopPropagation();let g=d.shiftKey?10:1;e.changeSun(Ts(r,f*g,m*g),!1)};function h(d){t.hidden=!d.sun,!(d.sunYaw===r.sunYaw&&d.sunPitch===r.sunPitch&&o===d.sunColor)&&(r={sunYaw:d.sunYaw,sunPitch:d.sunPitch},o=d.sunColor,n.setAttribute("aria-valuenow",String(d.sunYaw)),n.setAttribute("aria-valuetext","Азимут "+d.sunYaw+"°, высота "+d.sunPitch+"°"),i(d))}return{axes:t,sync:h,stop:a}}function Rs({page:s,section:e,group:t,headerFields:n,field:i,extra:r,presetsFor:o},u){let a=s("Свет"),l=e(a,"Солнце"),c=o(l.header,"Световые схемы","Схемы",ws);c.title="Схемы освещения меняют солнце, небо и туман",n(l.header,["sunColor","sun"]);let h=Cs(l.body,u);t(h.axes,["sunYaw","sunPitch"]),i("sunPitch").row.dataset.i18n="rt-sunPitch",t(l.body,["sunPower"]);let d=r(l.body,"Диск и тени",["sunSize","sunDisk","shadows","translucentShadows"]),p=e(a,"Окружение");t(p.body,["environmentMode","sky","skyPower"]),t(p.body,["skyColor","horizon"],"rt-sky-colors");let f=r(p.body,"Рассеяние");for(let M of[["rayleigh","rayleighColor"],["mie","mieColor"],["ozone","ozoneColor"]])t(f.detail,[...M],"rt-tint");t(f.detail,["haze"]),t(p.body,["environmentPower","environmentRotation"]);let m=A("div","row rt-hdr"),g=A("input");g.type="file",g.accept=".hdr",g.hidden=!0,g.id="rt-hdr",g.onchange=()=>{let M=g.files?.[0];g.value="",M&&u.loadHDR(M)};let x=H(p.header,"HDR",()=>g.click(),"open");x.className="flat rt-upload",x.title="Загрузить панораму HDR",x.setAttribute("aria-label",x.title);let _=H(m,"Загрузить HDR",()=>g.click(),"open"),b=H(m,"Убрать HDR",()=>u.resetEnvironment(!1),"close",!0);m.append(g);let y=A("p","hint"),v=A("p","rt-error");v.id="rt-environment-error",v.setAttribute("role","alert"),p.body.append(m,y,v);let E=e(a,"Пол",!1);n(E.header,["groundColor","ground"]);let w=t(E.body,["groundLevel","groundGloss","groundRoughness","groundFade"]),R=A("p","hint","Включите пол, чтобы настроить его высоту и отражения.");E.body.append(R);let I=e(a,"Туман",!1);t(I.body,["fog","fogColor","fogPhase"]);function S(M,C){let P=(L,...q)=>{for(let Q of q)i(Q).row.hidden=!L};P(M.sun,"sunColor","sunPower","sunSize","sunDisk"),h.sync(M),P(M.shadows,"translucentShadows"),d.title.textContent=M.sun?"Диск и тени":"Тени",d.summary.textContent=M.sun?M.shadows?M.sunSize+"°":"Без теней":M.shadows?"Вкл.":"Выкл.",P(M.ground,"groundColor"),w.hidden=!M.ground,R.hidden=M.ground,P(M.groundGloss>0,"groundRoughness"),I.summary.textContent=M.fog===0?"Выкл.":"Плотность "+i("fog").input.value;let F=bt(M,!!C);P(!F,"sky","skyColor","skyPower"),P(!F&&M.sky==="gradient","horizon"),f.detail.hidden=F||M.sky!=="atmosphere",P(F,"environmentPower","environmentRotation"),b.hidden=!C,m.hidden=!C&&!F,y.hidden=m.hidden,ce(_.lastChild).textContent=C?.name||"Загрузить HDR",_.title=C?"Заменить "+C.name:"Загрузить окружение Radiance HDR",_.setAttribute("aria-label",_.title),x.hidden=!m.hidden,p.summary.textContent=F?"HDR":i("sky").row.querySelector("option:checked")?.textContent??"",y.textContent=C?C.width+" × "+C.height+" px · Панорама сохраняется в проекте .vbox.":F?"Загрузите панораму HDR. Пока она не выбрана, окружение не даёт света.":""}return{sync:S,stop:h.stop,environmentError(M){v.textContent=M,M&&p.body.hidden&&p.toggle.click()}}}function Ds(s,e){let t=ys(s,e),{page:n,group:i,section:r,extra:o,headerFields:u,fields:a,field:l,presetsFor:c}=t,h=Rs(t,e),d=n("Оптика"),p=n("Эффекты"),f=n("Кадр"),m=r(d,"Камера");i(m.body,["projection","fov"]);let g=A("p","hint");m.body.append(g);let x=r(d,"Глубина резкости");i(x.body,["aperture","focusLocked","focus","focusDistance"]);function _(D){b.setAttribute("aria-pressed",String(D)),ce(b.lastChild).textContent=D?"Отменить выбор":"Выбрать точку фокуса",b.setAttribute("aria-label",b.textContent),b.title=b.textContent}let b=H(x.body,"Выбрать точку фокуса",e.toggleFocus,"focus"),y=A("p","hint");x.body.append(y);let v=r(d,"Лепестки диафрагмы",!1);i(v.body,["blades","bladeAngle"]);let E=r(p,"Цвет");c(E.header,"Обработка кадра","Пресеты",ui),i(E.body,["tone","exposure","contrast","saturation"]);let w=o(E.body,"Гамма и виньетка",["colorProfile","gamma","vignette"]),R=r(p,"Шумоподавление"),I=A("div","rt-field"),S=A("input");S.type="checkbox",S.id="rt-oidn";let M=A("label","","OIDN");S.setAttribute("aria-label","Шумоподавление OIDN"),M.htmlFor=S.id,I.title="Локальный фильтр Open Image Denoise для WebGPU",I.append(M,S);let C=A("p","hint");C.id="rt-oidn-hint",C.setAttribute("role","status"),S.setAttribute("aria-describedby",C.id),S.onchange=()=>e.setOIDN(S.checked);let P=A("div","rt-field"),F=A("input");F.type="checkbox",F.id="rt-filter-auto";let L=A("label","","Автофильтр");F.setAttribute("aria-label","Автофильтр шума"),L.htmlFor=F.id,P.title="Применять выбранный фильтр к предпросмотру, фото и кадрам анимации",F.onchange=()=>{e.setFilterAuto(F.checked),ee(e.currentCut())},P.append(L,F);let q=A("div","rt-filters");q.append(P,I),R.body.append(q,C),i(R.body,["denoise","guided"]);let Q=j(l("denoise").row,"label");l("denoise").input.setAttribute("aria-label",Q.textContent),Q.textContent="Сила";let k=Ms(R.body,e.compare),O;function ee(D){if(!O)return;F.checked=e.filterAuto(),P.hidden=!["beauty","clay","ao"].includes(O.pass),I.hidden=!["beauty","clay"].includes(O.pass);let Y=S.checked&&!I.hidden;Y&&(C.textContent=F.checked?"WebGPU обрабатывает кадр после расчёта или на паузе, а также при экспорте. Для отмены снимите флажок.":"Нажмите «После», чтобы обработать текущий кадр. Фото и анимация сохраняются без фильтра."),C.hidden=I.hidden||!C.textContent,l("denoise").row.hidden=Y,l("guided").row.hidden=Y||O.denoise===0,R.summary.textContent=Y?"OIDN":O.denoise>0?String(O.denoise):"Выкл.",k(O,D,Y)}function V(D,Y){S.checked=D!=="off",Y&&C.textContent!==Y&&e.status(Y),C.textContent=Y||"",ee(e.currentCut())}let ie=r(p,"Свечение",!1);ie.toggle.dataset.i18n="rt-bloomEnabled",u(ie.header,["bloomEnabled"]),i(ie.body,["bloom","threshold","radius","bloomAspect"]);let K=r(f,"Изображение"),ye=j(s,".rt-size"),he=c(j(s,".rt-state"),"Размеры кадра","Форматы",tn);he.classList.add("rt-quick-format"),ye.replaceWith(he),he.replaceChild(ye,ce(he.firstChild)),ye.textContent="Форматы",c(K.header,"Размеры кадра","Форматы",tn).classList.add("rt-small-format"),i(K.body,["pass","sizeMode"]),l("pass").row.dataset.i18n="rt-pass";let z=j(l("sizeMode").row,"select");z.replaceChildren(new Option("По окну","view"));for(let D of tt)z.add(new Option(D.label,D.id));z.add(new Option("Свой размер","custom")),z.onchange=()=>{let D=z.value,Y=tt.find(se=>se.id===D);if(Y?e.applyPreset(nt(Y)):e.changeSetting("sizeMode",D,!1),D==="custom"){z.value=D;let se=l("width").input;se.focus(),se instanceof HTMLInputElement&&se.select()}};let oe=i(K.body,["width","height"],"rt-dimensions");for(let D of["width","height"]){let{row:Y,input:se}=l(D),be=j(Y,"label");se.setAttribute("aria-label",be.textContent),be.dataset.i18n="frame-"+D,be.textContent=D==="width"?"Ш":"В"}let de=H(oe,"Поменять оси",()=>e.applyPreset(tn["Поменять оси"]),"repeat",!0);l("height").row.before(de),i(K.body,["scale","transparent","background","backgroundColor"]);let fe=H(K.body,"Снять фото",e.savePhoto,"render");fe.id="rt-photo";let Oe=A("p","hint","Фото до 12 000 px. Предпросмотр и PNG до 4096 px по стороне и 8 Мп.");Oe.id="rt-photo-info",fe.setAttribute("aria-describedby",Oe.id),K.body.append(Oe);let it=r(f,"Качество");i(it.header,["antiAlias"]),i(it.body,["samples","bounces","specularDepth"]);let li=A("p","hint");it.body.append(li);let sn=r(f,"Трассировка лучей",!1);i(sn.body,["diffuseDepth","scatterDepth","clamp"]),i(sn.body,["globalIllumination","misReflect","misScatter","pixelated","sparseVolume"],"rt-separate");let ze=r(f,"Геометрия и линии",!1);i(ze.body,["shape","cellSize"]);let Gs=o(ze.body,"Масштаб по осям",["scaleX","scaleY","scaleZ"]),Hs=i(ze.body,["edges","edgeColor"],"rt-separate rt-lines");i(ze.body,["edgeWidth"]),i(ze.body,["grid","gridColor"],"rt-separate rt-lines"),i(ze.body,["gridWidth","gridSpacing","gridGroundOnly"]);function Ws(D,Y,se){let{input:be,range:Xs}=l("fov");be.type==="number"&&(be.max=ce(Xs).max=String(Pe[D.projection].max));for(let[ke,Xe]of a)Xe.update(D[ke]);let Se=(ke,...Xe)=>{for(let qs of Xe)l(qs).row.hidden=!ke};Se(D.projection!=="camera","fov"),g.textContent={camera:"Кадр повторяет вид из редактора.",vox:"В перспективе используется угол объектива VOX. В ортографии сохраняется охват рабочей камеры.",perspective:"Угол по вертикали от 1 до 179°.",panorama:"По горизонтали от 1 до 360°. Для полной сферы выберите 360° и кадр 2:1.",stereo:"Стереографическая проекция с углом по вертикали от 1 до 359°.",fisheye:"Круговая проекция от 1 до 360°. Угол измеряется по диаметру круга."}[D.projection],Se(D.focusLocked,"focusDistance"),Se(!D.focusLocked,"focus"),y.textContent=D.aperture===0?"Диафрагма равна нулю. Весь кадр резкий.":D.focusLocked?"Глубина зафиксирована относительно камеры.":"Щёлкните по модели для фокусировки.",li.textContent=D.samples>4096?"Расчёт большого числа выборок может занять долгое время.":"",h.sync(D,Y),O=D,ee(se);let yt=ke=>l(ke).row.querySelector("option:checked")?.textContent??"";if(m.summary.textContent=yt("projection"),x.summary.textContent=D.aperture===0?"Весь кадр":String(D.aperture),v.summary.textContent=D.blades<3?"Круг":String(D.blades),E.summary.textContent=yt("tone"),w.summary.textContent=yt("colorProfile"),ie.summary.textContent=D.bloomEnabled?"Сила "+D.bloom:"",K.summary.textContent=D.sizeMode==="view"?"По окну":D.width+" × "+D.height,sn.summary.textContent=D.sparseVolume?"Блоки":"",ze.summary.textContent=yt("shape"),Gs.summary.textContent=[D.scaleX,D.scaleY,D.scaleZ].join(" × "),Se(D.sizeMode==="view","scale"),D.sizeMode==="custom"){let ke=tt.find(Xe=>Xe.width===D.width&&Xe.height===D.height);z.value=ke?.id??"custom"}oe.hidden=D.sizeMode!=="custom",fe.hidden=Oe.hidden=D.sizeMode!=="custom";let ci="Фото "+D.width+" × "+D.height;ce(fe.lastChild).textContent=ci,fe.setAttribute("aria-label",ci),Se(!D.transparent,"background"),Se(!D.transparent&&D.background==="color","backgroundColor"),Hs.hidden=D.shape!=="cube",Se(D.shape==="cube"&&D.edges,"edgeWidth","edgeColor"),Se(D.shape!=="marching"&&D.shape!=="clay","cellSize"),Se(D.grid,"gridSpacing","gridWidth","gridColor","gridGroundOnly")}return{sync:Ws,editSamples(){f.hidden&&j(s,`.rt-tabs [aria-controls="${f.id}"]`).click(),it.body.hidden&&it.toggle.click();let{input:D}=l("samples");D.focus(),D instanceof HTMLInputElement&&D.select()},filterState:V,selectFocus:_,photoButton:fe,checkRange(D,Y){let se=a.get(D)?.input;if(se?.type!=="number"||typeof Y!="number")return;let be=l(D).toInput(Y);(be<Number(se.min)||be>Number(se.max))&&e.status("Допустимый диапазон от "+se.min+" до "+se.max+". Применена ближайшая граница.")},environmentError:h.environmentError,stop(){t.close(),h.stop()}}}function Eu({active:s,toggle:e,signal:t},{copy:n,paste:i,resetMaterial:r}){window.addEventListener("keydown",o=>{if(!s()||!(o.ctrlKey||o.metaKey)||o.defaultPrevented||o.shiftKey||o.altKey||document.querySelector("dialog[open]")||o.target instanceof Element&&o.target.closest("input,select,textarea,[contenteditable]"))return;let u={KeyC:n,KeyV:i,KeyR:r},a=ae(u,o.code)?u[o.code]:void 0;a&&!a.disabled&&(o.preventDefault(),a.click());let l={KeyE:"edges",KeyG:"grid",KeyU:"ground",KeyW:"shadows",KeyB:"background"};ae(l,o.code)&&(o.preventDefault(),e(l[o.code]))},{signal:t})}function Ps(s,e){let{status:t}=e,n,i,r,o;s.replaceChildren();let u=A("section","rt-top");u.setAttribute("aria-label","Трассировка путей");let a=A("button","rt-count","0");a.type="button",a.id="rt-samples-done",a.title="Изменить число выборок на пиксель",a.setAttribute("aria-controls","rt-samples");let l=A("progress");l.setAttribute("aria-label","Готовность кадра");let c=A("div","row rt-state"),h=A("h2","","Подготовка"),d=A("span","rt-size");c.append(h,d,a);let p=A("div","row rt-actions"),f=A("div","rt-playback");p.append(f);let m=H(f,"Пауза",e.pause),g=A("span","","Пауза");m.replaceChildren(We("pause"),g);let x=H(f,"Перезапустить расчёт",e.restart,"rotate",!0);x.classList.remove("flat"),x.append(A("span","","Пересчитать"));let _=H(p,"PNG",e.save,"download");if(_.title="Сохранить текущий кадр в PNG",_.setAttribute("aria-label","Скачать PNG"),_.className="primary",_.id="rt-save",e.exportVideo){let P=H(p,"Видео",e.exportVideo,"film");P.id="rt-video",P.title="Видео и анимация"}let b=A("p","rt-error");b.id="rt-render-error",b.setAttribute("role","alert"),u.append(c,l,p,b),s.append(u);let y=As(s,e);Eu(e,y);let v=Ds(s,e);a.onclick=v.editSamples;let{photoButton:E,selectFocus:w,environmentError:R}=v;function I({index:P,selected:F,all:L=!1,palette:q,material:Q,options:k,environment:O,cut:ee}){let V=_t(q[P]),ie=JSON.stringify([P,F,L,V,Q]);n!==ie&&(n=ie,y.sync(P,F,V,Q,L));let K=JSON.stringify([k,O?.name,O?.width,O?.height]);i!==K&&(i=K,v.sync(k,O,ee))}function S(P){h.textContent="Недоступно",a.textContent="—",l.value=0,m.hidden=!0,x.disabled=!1,_.disabled=E.disabled=!0,s.dataset.samples="0",C(P)}function M({samples:P,goal:F,paused:L,width:q,height:Q,preview:k,lowPrecision:O,capturing:ee,oidn:V,filterMessage:ie,displayCut:K}){let ye=P>=F;b.textContent="",a.textContent=P+" / "+F,l.max=F,l.value=P;let he=q+" × "+Q;d.textContent!==he&&(d.textContent=he);let z=k?"Превью":ye?"Готово":L?"Пауза":"Расчёт";V==="working"&&(z="Фильтр OIDN"),V==="ready"&&(z+=" · OIDN"),(s.dataset.oidn!==V||ie!==r||o!==K)&&(o=K,r=ie,s.dataset.oidn=V,v.filterState(V,ie)),O&&(z+=" · 8 бит"),h.textContent!==z&&(h.textContent=z);let oe=z+" · "+he+" px";c.title!==oe&&(c.title=oe);let de=L?"Продолжить":"Пауза";g.textContent!==de&&(g.textContent=de,m.replaceChildren(We(L?"play":"pause"),g),m.setAttribute("aria-label",de),m.title=de);let fe=ye&&!L&&!k;m.hidden!==fe&&(m.hidden=fe);for(let Oe of[m,x,_,E,a])Oe.disabled!==ee&&(Oe.disabled=ee);s.dataset.samples=String(P)}function C(P){P instanceof Error&&P.name==="AbortError"||(b.textContent=Mt(P)||"Не удалось рассчитать кадр.",t(b.textContent))}return{sync:I,progress:M,fail:S,report:C,selectFocus:w,checkRange:v.checkRange,environmentError:R,stop:v.stop,invalidate(){n=i=void 0}}}function Is(s,e,t){let n=0,i=1/0,r=-1,o=t.map(Math.sign);if(o.every(h=>!h))return null;for(let h=0;h<3;h++){let d=e[h],p=t[h],f=s.size[h];if(!p){if(d<0||d>=f)return null;continue}let m=-d/p,g=(f-d)/p;Math.min(m,g)>=n&&(n=Math.min(m,g),r=h),i=Math.min(i,Math.max(m,g))}if(i<=n)return null;let u=X(e,(h,d)=>{let p=h+n*t[d],f=o[d]<0?Math.ceil(p)-1:Math.floor(p);return Math.max(0,Math.min(s.size[d]-1,f))}),a=t.map(h=>h?Math.abs(1/h):1/0),l=u.map((h,d)=>o[d]?(h+ +(o[d]>0)-e[d])/t[d]:1/0),c=n;for(;s.contains(...u);){let h=s.get(...u);if(h){let d=[0,0,0];return r>=0&&(d[r]=-o[r]),{cell:u,normal:d,index:h,t:c}}if(c=Math.min(...l),c>=i)break;r=l.indexOf(c);for(let d=0;d<3;d++)l[d]===c&&(u[d]+=o[d],l[d]+=a[d])}return null}function Fs(s,e,t,n){if(!s.active||!s.view||s.error||s.lost)return null;let i=is(e,t,s.canvas,s.view,s.width,s.height,s.settings.projection);if(!i)return null;let r=s.settings,o=[r.scaleX,r.scaleY,r.scaleZ],u=(l,c)=>{let h=c===2?0:s.volume.size[c]/2;return(l-h)/o[c]+h},a;if(r.shape==="cube"&&r.cellSize===1){a=Is(s.volume,X(i.origin,u),X(i.direction,(c,h)=>c/o[h]));let l=(r.groundLevel-.005-i.origin[2])/i.direction[2];if(r.ground&&i.direction[2]<0&&l>0&&a&&l<a.t)return null}else{if(!s.gpu||s.sceneDirty)return null;try{a=s.gpu.pick(i,r)}catch(l){return n(l),null}if(a&&s.gpu.marching){let{t:l}=a,c=X(i.origin,(p,f)=>u(p+i.direction[f]*l,f)),h=1/0,d;for(let p=0;p<8;p++){let f=X(a.cell,(g,x)=>g-(p>>x&1));if(s.volume.get(...f)!==a.index)continue;let m=f.reduce((g,x,_)=>g+((c[_]-x-.5)*o[_])**2,0);m<h&&(d=f,h=m)}if(!d)return null;a.cell=d}}return a?{index:a.index,cell:a.cell,depth:a.t*i.focusFactor}:null}var Au=Object.freeze(Array.from({length:256},(s,e)=>e));var Ls=Object.freeze(Array.from({length:255},(s,e)=>e+1));var Ns=new WeakMap;function nn(s){let e=s.getProject?.()??s.getSession(),t=Ns.get(e);return t||(t={all:!1},Ns.set(e,t)),t}function Bs(s,e=nn(s).all){return e?Ls:s.getIndices?.()??["getIndex"in s?s.getIndex():s.getColor()]}function Us(s,e){return Object.hasOwn(Me[s.type],e)?e==="phase"?s.medium==="scatter"||s.medium==="sss":e==="emission"||e==="flux"?qe(s):!0:!1}function Os({getSession:s,getIndex:e,getIndices:t,refresh:n},i){let r;function o(p,f){return(r?.palette!==p.palette||r?.index!==f)&&(r=void 0),{settings:r?.render??p.render,materials:r?.materials??p.materials}}function u(){return xe(s().doc.materials?.[e()])}function a(p,f,m=!1){let g=s(),x=g.doc;if(m){r={palette:x.palette,index:e(),[p]:f},i(!0);return}r=void 0;let _=x[p];JSON.stringify(_??{})!==JSON.stringify(f)&&(g.execute({shared:!0,chunks:[],redo(){x[p]=f},undo(){x[p]=_}}),n()),i(!1)}function l(p,f=!1){a("render",Ee({...s().doc.render,...p}),f)}function c(p){let f={...pe,...s().doc.render},m=typeof p=="function"?p(f):p;a("render",Ee({...f,...m}))}function h(p,f=!1){let m={...s().doc.materials};for(let g of t?.()??[e()])m[g]=p;a("materials",an(m),f)}function d(p,f,m=!1){let g={...s().doc.materials};for(let x of t?.()??[e()]){let _=xe(g[x]);if(!Us(_,p))continue;let b={..._,[p]:f};p==="medium"&&f==="emit"&&!_.emission&&(b.emission=6),g[x]=xe(b)}a("materials",g,m)}return{inputs:o,currentMaterial:u,applyPreset:c,changeSettings:l,changeMaterial:h,changeProperty:d,cancel(){r=void 0}}}var zs=new WeakMap,ks={pt_auto:!0,filter_auto:!0,pt_spin_frames:36,pt_spin_angle:360,pt_spin_blur:0};var wg=[...Object.keys(ks),"pt_anim_f0","pt_anim_f1"];function Vs(s){let e=zs.get(s);return e||(e={...ks},zs.set(s,e)),e}function kg(s){let{canvas:e,root:t,getSession:n,getIndex:i,getOrigin:r,camera:o,refresh:u,status:a}=s,l=()=>Bs(s),c,h=new Qt(e,S=>y.progress(S),S=>y.fail(S)),d=Os({...s,getIndices:l},S=>{S||y.invalidate(),w()}),p=hs({getSession:n,refresh:u,draw:w,engine:h,showError(S){y.environmentError(S),S&&a(S)}}),f=Ss({engine:h,camera:o,draw:w,status:a,report:S=>y.report(S)}),m,g=!1,x=()=>Vs(s.getProject?.()??n());function _(){let{pt_auto:S,filter_auto:M}=x(),C=!S;h.active?h.paused!==C&&h.pause(C):h.paused=C,h.filterAuto!==M&&(h.setFilterAuto(M),y.invalidate())}function b(S){x().pt_auto=!S,h.pause(S)}let y=Ps(t,{status:a,signal:h.unbind.signal,active:()=>h.active,pause:()=>b(!h.paused),restart(){b(!1),h.restart(),w()},save:f.save,...s.exportVideo&&{exportVideo:s.exportVideo},savePhoto:f.savePhoto,compare:(S,M)=>h.compare(S,M),filterAuto:()=>h.filterAuto,setFilterAuto(S){x().filter_auto=S,_()},setOIDN:S=>h.setOIDN(S).catch(y.report),currentCut:()=>h.displayCut,currentMaterial:d.currentMaterial,toggleAll(){d.cancel();let S=nn(s);S.all=!S.all,w()},...s.materialClipboard&&{materialClipboard:s.materialClipboard},changeMaterial:d.changeMaterial,changeProperty:d.changeProperty,changeSetting:E,changeSun:d.changeSettings,cancelSun(){d.cancel(),y.invalidate(),w()},applyPreset:d.applyPreset,loadHDR:p.load,resetEnvironment(S){S&&h.oidn&&h.setOIDN(!1),p.reset(S)},toggle(S){let M=h.settings[S];E(S,S==="background"?M==="color"?"sky":"color":!M,!1)},toggleFocus(){v(!g),a(g?"Щёлкните по модели, чтобы задать глубину резкости.":"Выбор точки отменён.")}});function v(S){g=S,y.selectFocus(S)}function E(S,M,C){let P={[S]:M};if(S==="projection"&&typeof M=="string"&&ae(Pe,M)&&(P.fov=Pe[M].initial),S==="focusLocked"&&h.view){v(!1);let F=Kt(h.settings,h.view);M?P.focusDistance=Number(F.toFixed(3)):(P.focus=Number((F-h.view.distance).toFixed(3)),P.focusDistance=pe.focusDistance)}C||y.checkRange(S,M),d.changeSettings(P,C)}function w(S){let M=n().doc,C=i();M.palette!==m&&(p.cancel(),y.environmentError(""),m=M.palette,v(!1),_());try{p.sync(M)}catch(q){h.fail(q);return}let{settings:P,materials:F}=d.inputs(M,C);y.sync({index:C,selected:l().length,all:nn(s).all,palette:S??M.palette,material:xe(F?.[C]),options:{...pe,...Ee(P)},environment:h.environment,cut:h.displayCut});let L=c?{...P,...nt(c),transparent:!1}:P;h.draw(M,o,L,F,r?.()?.[2]??0,S)}let R=(S,M)=>Fs(h,S,M,y.report);function I(){y.stop(),p.cancel(),d.cancel(),v(!1),f.cancelPhoto()}return{draw:w,syncCapture:_,save:f.save,saveFiltered:f.saveFiltered,applyFilter:()=>h.compare(0),pause(){f.cancelPhoto(),b(!0)},snapshot:f.snapshot,async capture(S,M){c=M;try{return await f.capture(S)}finally{c=void 0}},get oidn(){return h.oidn},setOIDN:S=>h.setOIDN(S),setDisplay(S,M){E(S,M,!1)},pick(S,M){return R(S,M)?.index||0},cellAt(S,M){return R(S,M)?.cell??null},focus(S,M){if(h.settings?.focusLocked&&!g)return a("Глубина зафиксирована. В «Оптике» нажмите «Выбрать точку фокуса»."),!1;let C=R(S,M);return!C||!h.view?(g&&a("Выберите точку на поверхности модели."),!1):(v(!1),h.settings.focusLocked?E("focusDistance",Number(C.depth.toFixed(3)),!1):E("focus",Number((C.depth-h.view.distance).toFixed(3)),!1),a("Фокус на материале № "+C.index),!0)},stop(){I(),h.stop()},dispose(){I(),h.dispose(),t.replaceChildren()}}}export{kg as renderPanel};
