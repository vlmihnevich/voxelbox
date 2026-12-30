/*!
fflate - fast JavaScript compression/decompression
<https://101arrowz.github.io/fflate>
Licensed under MIT. https://github.com/101arrowz/fflate/blob/master/LICENSE
version 0.8.3
*/var N=Uint8Array,G=Uint16Array,be=Int32Array,we=new N([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),Ee=new N([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Ue=new N([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),He=function(e,t){for(var r=new G(31),i=0;i<31;++i)r[i]=t+=1<<e[i-1];for(var n=new be(r[30]),i=1;i<30;++i)for(var o=r[i];o<r[i+1];++o)n[o]=o-r[i]<<5|i;return{b:r,r:n}},Ve=He(we,2),bt=Ve.b,ge=Ve.r;bt[28]=258,ge[258]=28;var Xe=He(Ee,0),Wt=Xe.b,Ge=Xe.r,xe=new G(32768);for(y=0;y<32768;++y)V=(y&43690)>>1|(y&21845)<<1,V=(V&52428)>>2|(V&13107)<<2,V=(V&61680)>>4|(V&3855)<<4,xe[y]=((V&65280)>>8|(V&255)<<8)>>1;var V,y,ie=(function(e,t,r){for(var i=e.length,n=0,o=new G(t);n<i;++n)e[n]&&++o[e[n]-1];var s=new G(t);for(n=1;n<t;++n)s[n]=s[n-1]+o[n-1]<<1;var u;if(r){u=new G(1<<t);var l=15-t;for(n=0;n<i;++n)if(e[n])for(var c=n<<4|e[n],a=t-e[n],f=s[e[n]-1]++<<a,m=f|(1<<a)-1;f<=m;++f)u[xe[f]>>l]=c}else for(u=new G(i),n=0;n<i;++n)e[n]&&(u[n]=xe[s[e[n]-1]++]>>15-e[n]);return u}),W=new N(288);for(y=0;y<144;++y)W[y]=8;var y;for(y=144;y<256;++y)W[y]=9;var y;for(y=256;y<280;++y)W[y]=7;var y;for(y=280;y<288;++y)W[y]=8;var y,ae=new N(32);for(y=0;y<32;++y)ae[y]=5;var y,wt=ie(W,9,0);var Et=ie(ae,5,0);var qe=function(e){return(e+7)/8|0},zt=function(e,t,r){return(t==null||t<0)&&(t=0),(r==null||r>e.length)&&(r=e.length),new N(e.subarray(t,r))};var At=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],te=function(e,t,r){var i=new Error(t||At[e]);if(i.code=e,Error.captureStackTrace&&Error.captureStackTrace(i,te),!r)throw i;return i};var X=function(e,t,r){r<<=t&7;var i=t/8|0;e[i]|=r,e[i+1]|=r>>8},J=function(e,t,r){r<<=t&7;var i=t/8|0;e[i]|=r,e[i+1]|=r>>8,e[i+2]|=r>>16},pe=function(e,t){for(var r=[],i=0;i<e.length;++i)e[i]&&r.push({s:i,f:e[i]});var n=r.length,o=r.slice();if(!n)return{t:se,l:0};if(n==1){var s=new N(r[0].s+1);return s[r[0].s]=1,{t:s,l:1}}r.sort(function(g,M){return g.f-M.f}),r.push({s:-1,f:25001});var u=r[0],l=r[1],c=0,a=1,f=2;for(r[0]={s:-1,f:u.f+l.f,l:u,r:l};a!=n-1;)u=r[r[c].f<r[f].f?c++:f++],l=r[c!=a&&r[c].f<r[f].f?c++:f++],r[a++]={s:-1,f:u.f+l.f,l:u,r:l};for(var m=o[0].s,i=1;i<n;++i)o[i].s>m&&(m=o[i].s);var h=new G(m+1),x=ye(r[a-1],h,0);if(x>t){var i=0,v=0,w=x-t,A=1<<w;for(o.sort(function(M,E){return h[E.s]-h[M.s]||M.f-E.f});i<n;++i){var z=o[i].s;if(h[z]>t)v+=A-(1<<x-h[z]),h[z]=t;else break}for(v>>=w;v>0;){var C=o[i].s;h[C]<t?v-=1<<t-h[C]++-1:++i}for(;i>=0&&v;--i){var _=o[i].s;h[_]==t&&(--h[_],++v)}x=t}return{t:new N(h),l:x}},ye=function(e,t,r){return e.s==-1?Math.max(ye(e.l,t,r+1),ye(e.r,t,r+1)):t[e.s]=r},Oe=function(e){for(var t=e.length;t&&!e[--t];);for(var r=new G(++t),i=0,n=e[0],o=1,s=function(l){r[i++]=l},u=1;u<=t;++u)if(e[u]==n&&u!=t)++o;else{if(!n&&o>2){for(;o>138;o-=138)s(32754);o>2&&(s(o>10?o-11<<5|28690:o-3<<5|12305),o=0)}else if(o>3){for(s(n),--o;o>6;o-=6)s(8304);o>2&&(s(o-3<<5|8208),o=0)}for(;o--;)s(n);o=1,n=e[u]}return{c:r.subarray(0,i),n:t}},ee=function(e,t){for(var r=0,i=0;i<t.length;++i)r+=e[i]*t[i];return r},ze=function(e,t,r){var i=r.length,n=qe(t+2);e[n]=i&255,e[n+1]=i>>8,e[n+2]=e[n]^255,e[n+3]=e[n+1]^255;for(var o=0;o<i;++o)e[n+o+4]=r[o];return(n+4+i)*8},Le=function(e,t,r,i,n,o,s,u,l,c,a){X(t,a++,r),++n[256];for(var f=pe(n,15),m=f.t,h=f.l,x=pe(o,15),v=x.t,w=x.l,A=Oe(m),z=A.c,C=A.n,_=Oe(v),g=_.c,M=_.n,E=new G(19),p=0;p<z.length;++p)++E[z[p]&31];for(var p=0;p<g.length;++p)++E[g[p]&31];for(var d=pe(E,7),T=d.t,S=d.l,b=19;b>4&&!T[Ue[b-1]];--b);var O=c+5<<3,D=ee(n,W)+ee(o,ae)+s,B=ee(n,m)+ee(o,v)+s+14+3*b+ee(E,T)+2*E[16]+3*E[17]+7*E[18];if(l>=0&&O<=D&&O<=B)return ze(t,a,e.subarray(l,l+c));var U,k,I,P;if(X(t,a,1+(B<D)),a+=2,B<D){U=ie(m,h,0),k=m,I=ie(v,w,0),P=v;var R=ie(T,S,0);X(t,a,C-257),X(t,a+5,M-1),X(t,a+10,b-4),a+=14;for(var p=0;p<b;++p)X(t,a+3*p,T[Ue[p]]);a+=3*b;for(var L=[z,g],Q=0;Q<2;++Q)for(var K=L[Q],p=0;p<K.length;++p){var H=K[p]&31;X(t,a,R[H]),a+=T[H],H>15&&(X(t,a,K[p]>>5&127),a+=K[p]>>12)}}else U=wt,k=W,I=Et,P=ae;for(var p=0;p<u;++p){var F=i[p];if(F>255){var H=F>>18&31;J(t,a,U[H+257]),a+=k[H+257],H>7&&(X(t,a,F>>23&31),a+=we[H]);var $=F&31;J(t,a,I[$]),a+=P[$],$>3&&(J(t,a,F>>5&8191),a+=Ee[$])}else J(t,a,U[F]),a+=k[F]}return J(t,a,U[256]),a+k[256]},_t=new be([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),se=new N(0),Tt=function(e,t,r,i,n,o){var s=o.z||e.length,u=new N(i+s+5*(1+Math.ceil(s/7e3))+n),l=u.subarray(i,u.length-n),c=o.l,a=(o.r||0)&7;if(t){a&&(l[0]=o.r>>3);for(var f=_t[t-1],m=f>>13,h=f&8191,x=(1<<r)-1,v=o.p||new G(32768),w=o.h||new G(x+1),A=Math.ceil(r/3),z=2*A,C=function(me){return(e[me]^e[me+1]<<A^e[me+2]<<z)&x},_=new be(25e3),g=new G(288),M=new G(32),E=0,p=0,d=o.i||0,T=0,S=o.w||0,b=0;d+2<s;++d){var O=C(d),D=d&32767,B=w[O];if(v[D]=B,w[O]=D,S<=d){var U=s-d;if((E>7e3||T>24576)&&(U>423||!c)){a=Le(e,l,0,_,g,M,p,T,b,d-b,a),T=E=p=0,b=d;for(var k=0;k<286;++k)g[k]=0;for(var k=0;k<30;++k)M[k]=0}var I=2,P=0,R=h,L=D-B&32767;if(U>2&&O==C(d-L))for(var Q=Math.min(m,U)-1,K=Math.min(32767,d),H=Math.min(258,U);L<=K&&--R&&D!=B;){if(e[d+I]==e[d+I-L]){for(var F=0;F<H&&e[d+F]==e[d+F-L];++F);if(F>I){if(I=F,P=L,F>Q)break;for(var $=Math.min(L,F-2),Be=0,k=0;k<$;++k){var he=d-L+k&32767,yt=v[he],Ie=he-yt&32767;Ie>Be&&(Be=Ie,B=he)}}}D=B,B=v[D],L+=D-B&32767}if(P){_[T++]=268435456|ge[I]<<18|Ge[P];var Pe=ge[I]&31,Ne=Ge[P]&31;p+=we[Pe]+Ee[Ne],++g[257+Pe],++M[Ne],S=d+I,++E}else _[T++]=e[d],++g[e[d]]}}for(d=Math.max(d,S);d<s;++d)_[T++]=e[d],++g[e[d]];a=Le(e,l,c,_,g,M,p,T,b,d-b,a),c||(o.r=a&7|l[a/8|0]<<3,a-=7,o.h=w,o.p=v,o.i=d,o.w=S)}else{for(var d=o.w||0;d<s+c;d+=65535){var de=d+65535;de>=s&&(l[a/8|0]=c,de=s),a=ze(l,a+1,e.subarray(d,de))}o.i=s}return zt(u,0,i+qe(a)+n)};var je=function(){var e=1,t=0;return{p:function(r){for(var i=e,n=t,o=r.length|0,s=0;s!=o;){for(var u=Math.min(s+2655,o);s<u;++s)n+=i+=r[s];i=(i&65535)+15*(i>>16),n=(n&65535)+15*(n>>16)}e=i,t=n},d:function(){return e%=65521,t%=65521,(e&255)<<24|(e&65280)<<8|(t&255)<<8|t>>8}}},We=function(e,t,r,i,n){if(!n&&(n={l:1},t.dictionary)){var o=t.dictionary.subarray(-32768),s=new N(o.length+e.length);s.set(o),s.set(e,o.length),e=s,n.w=o.length}return Tt(e,t.level==null?6:t.level,t.mem==null?n.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,r,i,n)};var Ze=function(e,t,r){for(;r;++t)e[t]=r,r>>>=8};var Ct=function(e,t){var r=t.level,i=r==0?0:r<6?1:r==9?3:2;if(e[0]=120,e[1]=i<<6|(t.dictionary&&32),e[1]|=31-(e[0]<<8|e[1])%31,t.dictionary){var n=je();n.p(t.dictionary),Ze(e,2,n.d())}};var ve=(function(){function e(t,r){if(typeof t=="function"&&(r=t,t={}),this.ondata=r,this.o=t||{},this.s={l:0,i:32768,w:32768,z:32768},this.b=new N(98304),this.o.dictionary){var i=this.o.dictionary.subarray(-32768);this.b.set(i,32768-i.length),this.s.i=32768-i.length}}return e.prototype.p=function(t,r){this.ondata(We(t,this.o,0,0,this.s),r)},e.prototype.push=function(t,r){this.ondata||te(5),this.s.l&&te(4);var i=t.length+this.s.z;if(i>this.b.length){if(i>2*this.b.length-32768){var n=new N(i&-32768);n.set(this.b.subarray(0,this.s.z)),this.b=n}var o=this.b.length-this.s.z;this.b.set(t.subarray(0,o),this.s.z),this.s.z=this.b.length,this.p(this.b,!1),this.b.set(this.b.subarray(-32768)),this.b.set(t.subarray(o),32768),this.s.z=t.length-o+32768,this.s.i=32766,this.s.w=32768}else this.b.set(t,this.s.z),this.s.z+=t.length;this.s.l=r&1,(this.s.z>this.s.w+8191||r)&&(this.p(this.b,r||!1),this.s.w=this.s.i,this.s.i-=2),r&&(this.s=this.o={},this.b=se)},e.prototype.flush=function(t){if(this.ondata||te(5),this.s.l&&te(4),this.p(this.b,!1),this.s.w=this.s.i,this.s.i-=2,t){var r=new N(6);r[0]=this.s.r>>3;var i=ze(r,this.s.r,se);this.s.r=0,this.ondata(r.subarray(0,i>>3),!1)}},e})();var Ye=(function(){function e(t,r){this.c=je(),this.v=1,ve.call(this,t,r)}return e.prototype.push=function(t,r){this.c.p(t),ve.prototype.push.call(this,t,r)},e.prototype.p=function(t,r){var i=We(t,this.o,this.v&&(this.o.dictionary?6:2),r&&4,this.s);this.v&&(Ct(i,this.o),this.v=0),r&&Ze(i,i.length-4,this.c.d()),this.ondata(i,r)},e.prototype.flush=function(t){ve.prototype.flush.call(this,t)},e})();var Mt=typeof TextDecoder<"u"&&new TextDecoder,St=0;try{Mt.decode(se,{stream:!0}),St=1}catch{}function q(e,t){return[t(e[0],0),t(e[1],1),t(e[2],2)]}var kt=8,Ke=kt**3,Qt={cells:new Uint8Array(Ke).fill(1),count:Ke,shared:!0};function Je(e){return e?[256,Math.min(256,e*2),Math.ceil(e/128)]:[1,1,1]}function et(e,t,r,i){return(e-1<<9)+(t&7)+((r&7)<<3)+((i&7)<<6)}var re=([e,t,r])=>e*t*r,$e=([e,t,r])=>e+t+r-2,_e=8192,tt=8*1024*1024,Qe=128,Ft=tt/512,Ae=(e,t,r,[i,n])=>e+i*(t+n*r);function Z(e,t){if(e.forEach)e.forEach(t);else for(let r of e.occupied())t(...r)}function it(e,t,r,i){if(!r){Z(e,(n,o,s)=>i(n>>t,o>>t,s>>t));return}Z(e,(n,o,s)=>{for(let u=s>>t;u<=s+1>>t;u++)for(let l=o>>t;l<=o+1>>t;l++)for(let c=n>>t;c<=n+1>>t;c++)i(c,l,u)})}function Dt(e,t,r){let i=q(t,c=>Math.ceil(c/64)),n=new Uint32Array(re(i)),o=Math.ceil(n.length/512);it(e,6,r,(c,a,f)=>{let m=Ae(c,a,f,i);if(!n[m]){if(o===Ft)throw new Error("Таблица адресов рендера превышает 32 МиБ. Скройте часть разнесённых объектов.");n[m]=++o}});let s=Je(o),u=new Uint32Array(re(s));return u.set(n),{blocks:u,roots:i,tableSize:s,index:(c,a,f)=>{let m=u[Ae(c>>3,a>>3,f>>3,i)];return et(m,c,a,f)},firstLeaf:n.length}}function ue(e){if(e.length!==3||e.some(t=>!Number.isInteger(t)||t<1||t>8192))throw new Error("Для точного расчёта лучей нужно от 1 до 8192 ячеек по каждой оси. Сблизьте объекты.");return Math.max(...e)}function le(e,t,r=1024){let i=q(e.size,d=>d+Number(t)),n=q(i,d=>Math.ceil(d/8)),o=Math.max(...n)>256||re(n)>tt,{blocks:s,roots:u,tableSize:l,index:c,firstLeaf:a}=o?Dt(e,i,t):{blocks:new Uint32Array(re(n)),tableSize:n,roots:void 0,index:(d,T,S)=>Ae(d,T,S,n),firstLeaf:0},f=t?2:1,m=Qe*r,h=131072/f;function x(d){if(d>h)throw new Error("Атлас рендера превышает 64 МиБ. Уменьшите число занятых блоков 8³.");if(d>m)throw new Error("Атлас превышает предел 3D-текстуры видеокарты ("+r+"). Скройте часть объектов.")}let v=e.allocatedChunks,w=!t&&v!==void 0&&Number.isInteger(v),A=0;w||it(e,3,t,(d,T,S)=>{let b=c(d,T,S);s[b]||(x(++A),s[b]=A)});let z=w?v:A;if(x(z),Math.min($e(i),$e(n)+21*z)>_e)throw new Error("Путь луча может превысить 8192 шага. Сблизьте объекты или скройте часть сцены.");let g=Je(!w&&!t&&!o?Math.max(Qe,z):z),M=new Uint8Array(re(g)*f);function E(d,T,S){let b=c(d>>3,T>>3,S>>3);w&&!s[b]&&(s[b]=++A);let O=s[b];return et(O,d,T,S)}return{grid:{size:i,coarse:n,blocks:s,...u&&{roots:u},tableSize:l,cells:M,atlasSize:g,paged:!0},offset:E,firstLeaf:a}}var ii=new Int32Array([0,265,515,778,1030,1295,1541,1804,2060,2309,2575,2822,3082,3331,3593,3840,400,153,915,666,1430,1183,1941,1692,2460,2197,2975,2710,3482,3219,3993,3728,560,825,51,314,1590,1855,1077,1340,2620,2869,2111,2358,3642,3891,3129,3376,928,681,419,170,1958,1711,1445,1196,2988,2725,2479,2214,4010,3747,3497,3232,1120,1385,1635,1898,102,367,613,876,3180,3429,3695,3942,2154,2403,2665,2912,1520,1273,2035,1786,502,255,1013,764,3580,3317,4095,3830,2554,2291,3065,2800,1616,1881,1107,1370,598,863,85,348,3676,3925,3167,3414,2650,2899,2137,2384,1984,1737,1475,1226,966,719,453,204,4044,3781,3535,3270,3018,2755,2505,2240,2240,2505,2755,3018,3270,3535,3781,4044,204,453,719,966,1226,1475,1737,1984,2384,2137,2899,2650,3414,3167,3925,3676,348,85,863,598,1370,1107,1881,1616,2800,3065,2291,2554,3830,4095,3317,3580,764,1013,255,502,1786,2035,1273,1520,2912,2665,2403,2154,3942,3695,3429,3180,876,613,367,102,1898,1635,1385,1120,3232,3497,3747,4010,2214,2479,2725,2988,1196,1445,1711,1958,170,419,681,928,3376,3129,3891,3642,2358,2111,2869,2620,1340,1077,1855,1590,314,51,825,560,3728,3993,3219,3482,2710,2975,2197,2460,1692,1941,1183,1430,666,915,153,400,3840,3593,3331,3082,2822,2575,2309,2060,1804,1541,1295,1030,778,515,265,0]),ce=new Int32Array([-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,9,8,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,2,10,0,2,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,8,3,2,10,8,10,9,8,-1,-1,-1,-1,-1,-1,-1,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,8,11,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,11,2,1,9,11,9,8,11,-1,-1,-1,-1,-1,-1,-1,3,10,1,11,10,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,10,1,0,8,10,8,11,10,-1,-1,-1,-1,-1,-1,-1,3,9,0,3,11,9,11,10,9,-1,-1,-1,-1,-1,-1,-1,9,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,7,3,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,1,9,4,7,1,7,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,8,4,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,4,7,3,0,4,1,2,10,-1,-1,-1,-1,-1,-1,-1,9,2,10,9,0,2,8,4,7,-1,-1,-1,-1,-1,-1,-1,2,10,9,2,9,7,2,7,3,7,9,4,-1,-1,-1,-1,8,4,7,3,11,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,4,7,11,2,4,2,0,4,-1,-1,-1,-1,-1,-1,-1,9,0,1,8,4,7,2,3,11,-1,-1,-1,-1,-1,-1,-1,4,7,11,9,4,11,9,11,2,9,2,1,-1,-1,-1,-1,3,10,1,3,11,10,7,8,4,-1,-1,-1,-1,-1,-1,-1,1,11,10,1,4,11,1,0,4,7,11,4,-1,-1,-1,-1,4,7,8,9,0,11,9,11,10,11,0,3,-1,-1,-1,-1,4,7,11,4,11,9,9,11,10,-1,-1,-1,-1,-1,-1,-1,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,5,4,1,5,0,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,5,4,8,3,5,3,1,5,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,10,4,9,5,-1,-1,-1,-1,-1,-1,-1,5,2,10,5,4,2,4,0,2,-1,-1,-1,-1,-1,-1,-1,2,10,5,3,2,5,3,5,4,3,4,8,-1,-1,-1,-1,9,5,4,2,3,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,11,2,0,8,11,4,9,5,-1,-1,-1,-1,-1,-1,-1,0,5,4,0,1,5,2,3,11,-1,-1,-1,-1,-1,-1,-1,2,1,5,2,5,8,2,8,11,4,8,5,-1,-1,-1,-1,10,3,11,10,1,3,9,5,4,-1,-1,-1,-1,-1,-1,-1,4,9,5,0,8,1,8,10,1,8,11,10,-1,-1,-1,-1,5,4,0,5,0,11,5,11,10,11,0,3,-1,-1,-1,-1,5,4,8,5,8,10,10,8,11,-1,-1,-1,-1,-1,-1,-1,9,7,8,5,7,9,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,3,0,9,5,3,5,7,3,-1,-1,-1,-1,-1,-1,-1,0,7,8,0,1,7,1,5,7,-1,-1,-1,-1,-1,-1,-1,1,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,7,8,9,5,7,10,1,2,-1,-1,-1,-1,-1,-1,-1,10,1,2,9,5,0,5,3,0,5,7,3,-1,-1,-1,-1,8,0,2,8,2,5,8,5,7,10,5,2,-1,-1,-1,-1,2,10,5,2,5,3,3,5,7,-1,-1,-1,-1,-1,-1,-1,7,9,5,7,8,9,3,11,2,-1,-1,-1,-1,-1,-1,-1,9,5,7,9,7,2,9,2,0,2,7,11,-1,-1,-1,-1,2,3,11,0,1,8,1,7,8,1,5,7,-1,-1,-1,-1,11,2,1,11,1,7,7,1,5,-1,-1,-1,-1,-1,-1,-1,9,5,8,8,5,7,10,1,3,10,3,11,-1,-1,-1,-1,5,7,0,5,0,9,7,11,0,1,0,10,11,10,0,-1,11,10,0,11,0,3,10,5,0,8,0,7,5,7,0,-1,11,10,5,7,11,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,0,1,5,10,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,8,3,1,9,8,5,10,6,-1,-1,-1,-1,-1,-1,-1,1,6,5,2,6,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,6,5,1,2,6,3,0,8,-1,-1,-1,-1,-1,-1,-1,9,6,5,9,0,6,0,2,6,-1,-1,-1,-1,-1,-1,-1,5,9,8,5,8,2,5,2,6,3,2,8,-1,-1,-1,-1,2,3,11,10,6,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,0,8,11,2,0,10,6,5,-1,-1,-1,-1,-1,-1,-1,0,1,9,2,3,11,5,10,6,-1,-1,-1,-1,-1,-1,-1,5,10,6,1,9,2,9,11,2,9,8,11,-1,-1,-1,-1,6,3,11,6,5,3,5,1,3,-1,-1,-1,-1,-1,-1,-1,0,8,11,0,11,5,0,5,1,5,11,6,-1,-1,-1,-1,3,11,6,0,3,6,0,6,5,0,5,9,-1,-1,-1,-1,6,5,9,6,9,11,11,9,8,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,3,0,4,7,3,6,5,10,-1,-1,-1,-1,-1,-1,-1,1,9,0,5,10,6,8,4,7,-1,-1,-1,-1,-1,-1,-1,10,6,5,1,9,7,1,7,3,7,9,4,-1,-1,-1,-1,6,1,2,6,5,1,4,7,8,-1,-1,-1,-1,-1,-1,-1,1,2,5,5,2,6,3,0,4,3,4,7,-1,-1,-1,-1,8,4,7,9,0,5,0,6,5,0,2,6,-1,-1,-1,-1,7,3,9,7,9,4,3,2,9,5,9,6,2,6,9,-1,3,11,2,7,8,4,10,6,5,-1,-1,-1,-1,-1,-1,-1,5,10,6,4,7,2,4,2,0,2,7,11,-1,-1,-1,-1,0,1,9,4,7,8,2,3,11,5,10,6,-1,-1,-1,-1,9,2,1,9,11,2,9,4,11,7,11,4,5,10,6,-1,8,4,7,3,11,5,3,5,1,5,11,6,-1,-1,-1,-1,5,1,11,5,11,6,1,0,11,7,11,4,0,4,11,-1,0,5,9,0,6,5,0,3,6,11,6,3,8,4,7,-1,6,5,9,6,9,11,4,7,9,7,11,9,-1,-1,-1,-1,10,4,9,6,4,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,10,6,4,9,10,0,8,3,-1,-1,-1,-1,-1,-1,-1,10,0,1,10,6,0,6,4,0,-1,-1,-1,-1,-1,-1,-1,8,3,1,8,1,6,8,6,4,6,1,10,-1,-1,-1,-1,1,4,9,1,2,4,2,6,4,-1,-1,-1,-1,-1,-1,-1,3,0,8,1,2,9,2,4,9,2,6,4,-1,-1,-1,-1,0,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,3,2,8,2,4,4,2,6,-1,-1,-1,-1,-1,-1,-1,10,4,9,10,6,4,11,2,3,-1,-1,-1,-1,-1,-1,-1,0,8,2,2,8,11,4,9,10,4,10,6,-1,-1,-1,-1,3,11,2,0,1,6,0,6,4,6,1,10,-1,-1,-1,-1,6,4,1,6,1,10,4,8,1,2,1,11,8,11,1,-1,9,6,4,9,3,6,9,1,3,11,6,3,-1,-1,-1,-1,8,11,1,8,1,0,11,6,1,9,1,4,6,4,1,-1,3,11,6,3,6,0,0,6,4,-1,-1,-1,-1,-1,-1,-1,6,4,8,11,6,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,10,6,7,8,10,8,9,10,-1,-1,-1,-1,-1,-1,-1,0,7,3,0,10,7,0,9,10,6,7,10,-1,-1,-1,-1,10,6,7,1,10,7,1,7,8,1,8,0,-1,-1,-1,-1,10,6,7,10,7,1,1,7,3,-1,-1,-1,-1,-1,-1,-1,1,2,6,1,6,8,1,8,9,8,6,7,-1,-1,-1,-1,2,6,9,2,9,1,6,7,9,0,9,3,7,3,9,-1,7,8,0,7,0,6,6,0,2,-1,-1,-1,-1,-1,-1,-1,7,3,2,6,7,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,11,10,6,8,10,8,9,8,6,7,-1,-1,-1,-1,2,0,7,2,7,11,0,9,7,6,7,10,9,10,7,-1,1,8,0,1,7,8,1,10,7,6,7,10,2,3,11,-1,11,2,1,11,1,7,10,6,1,6,7,1,-1,-1,-1,-1,8,9,6,8,6,7,9,1,6,11,6,3,1,3,6,-1,0,9,1,11,6,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,8,0,7,0,6,3,11,0,11,6,0,-1,-1,-1,-1,7,11,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,8,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,1,9,11,7,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,1,9,8,3,1,11,7,6,-1,-1,-1,-1,-1,-1,-1,10,1,2,6,11,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,8,6,11,7,-1,-1,-1,-1,-1,-1,-1,2,9,0,2,10,9,6,11,7,-1,-1,-1,-1,-1,-1,-1,6,11,7,2,10,3,10,8,3,10,9,8,-1,-1,-1,-1,7,2,3,6,2,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,7,0,8,7,6,0,6,2,0,-1,-1,-1,-1,-1,-1,-1,2,7,6,2,3,7,0,1,9,-1,-1,-1,-1,-1,-1,-1,1,6,2,1,8,6,1,9,8,8,7,6,-1,-1,-1,-1,10,7,6,10,1,7,1,3,7,-1,-1,-1,-1,-1,-1,-1,10,7,6,1,7,10,1,8,7,1,0,8,-1,-1,-1,-1,0,3,7,0,7,10,0,10,9,6,10,7,-1,-1,-1,-1,7,6,10,7,10,8,8,10,9,-1,-1,-1,-1,-1,-1,-1,6,8,4,11,8,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,6,11,3,0,6,0,4,6,-1,-1,-1,-1,-1,-1,-1,8,6,11,8,4,6,9,0,1,-1,-1,-1,-1,-1,-1,-1,9,4,6,9,6,3,9,3,1,11,3,6,-1,-1,-1,-1,6,8,4,6,11,8,2,10,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,3,0,11,0,6,11,0,4,6,-1,-1,-1,-1,4,11,8,4,6,11,0,2,9,2,10,9,-1,-1,-1,-1,10,9,3,10,3,2,9,4,3,11,3,6,4,6,3,-1,8,2,3,8,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,0,4,2,4,6,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,9,0,2,3,4,2,4,6,4,3,8,-1,-1,-1,-1,1,9,4,1,4,2,2,4,6,-1,-1,-1,-1,-1,-1,-1,8,1,3,8,6,1,8,4,6,6,10,1,-1,-1,-1,-1,10,1,0,10,0,6,6,0,4,-1,-1,-1,-1,-1,-1,-1,4,6,3,4,3,8,6,10,3,0,3,9,10,9,3,-1,10,9,4,6,10,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,5,7,6,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,5,11,7,6,-1,-1,-1,-1,-1,-1,-1,5,0,1,5,4,0,7,6,11,-1,-1,-1,-1,-1,-1,-1,11,7,6,8,3,4,3,5,4,3,1,5,-1,-1,-1,-1,9,5,4,10,1,2,7,6,11,-1,-1,-1,-1,-1,-1,-1,6,11,7,1,2,10,0,8,3,4,9,5,-1,-1,-1,-1,7,6,11,5,4,10,4,2,10,4,0,2,-1,-1,-1,-1,3,4,8,3,5,4,3,2,5,10,5,2,11,7,6,-1,7,2,3,7,6,2,5,4,9,-1,-1,-1,-1,-1,-1,-1,9,5,4,0,8,6,0,6,2,6,8,7,-1,-1,-1,-1,3,6,2,3,7,6,1,5,0,5,4,0,-1,-1,-1,-1,6,2,8,6,8,7,2,1,8,4,8,5,1,5,8,-1,9,5,4,10,1,6,1,7,6,1,3,7,-1,-1,-1,-1,1,6,10,1,7,6,1,0,7,8,7,0,9,5,4,-1,4,0,10,4,10,5,0,3,10,6,10,7,3,7,10,-1,7,6,10,7,10,8,5,4,10,4,8,10,-1,-1,-1,-1,6,9,5,6,11,9,11,8,9,-1,-1,-1,-1,-1,-1,-1,3,6,11,0,6,3,0,5,6,0,9,5,-1,-1,-1,-1,0,11,8,0,5,11,0,1,5,5,6,11,-1,-1,-1,-1,6,11,3,6,3,5,5,3,1,-1,-1,-1,-1,-1,-1,-1,1,2,10,9,5,11,9,11,8,11,5,6,-1,-1,-1,-1,0,11,3,0,6,11,0,9,6,5,6,9,1,2,10,-1,11,8,5,11,5,6,8,0,5,10,5,2,0,2,5,-1,6,11,3,6,3,5,2,10,3,10,5,3,-1,-1,-1,-1,5,8,9,5,2,8,5,6,2,3,8,2,-1,-1,-1,-1,9,5,6,9,6,0,0,6,2,-1,-1,-1,-1,-1,-1,-1,1,5,8,1,8,0,5,6,8,3,8,2,6,2,8,-1,1,5,6,2,1,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,6,1,6,10,3,8,6,5,6,9,8,9,6,-1,10,1,0,10,0,6,9,5,0,5,6,0,-1,-1,-1,-1,0,3,8,5,6,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,10,5,6,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,7,5,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,11,5,10,11,7,5,8,3,0,-1,-1,-1,-1,-1,-1,-1,5,11,7,5,10,11,1,9,0,-1,-1,-1,-1,-1,-1,-1,10,7,5,10,11,7,9,8,1,8,3,1,-1,-1,-1,-1,11,1,2,11,7,1,7,5,1,-1,-1,-1,-1,-1,-1,-1,0,8,3,1,2,7,1,7,5,7,2,11,-1,-1,-1,-1,9,7,5,9,2,7,9,0,2,2,11,7,-1,-1,-1,-1,7,5,2,7,2,11,5,9,2,3,2,8,9,8,2,-1,2,5,10,2,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,8,2,0,8,5,2,8,7,5,10,2,5,-1,-1,-1,-1,9,0,1,5,10,3,5,3,7,3,10,2,-1,-1,-1,-1,9,8,2,9,2,1,8,7,2,10,2,5,7,5,2,-1,1,3,5,3,7,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,8,7,0,7,1,1,7,5,-1,-1,-1,-1,-1,-1,-1,9,0,3,9,3,5,5,3,7,-1,-1,-1,-1,-1,-1,-1,9,8,7,5,9,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,5,8,4,5,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,5,0,4,5,11,0,5,10,11,11,3,0,-1,-1,-1,-1,0,1,9,8,4,10,8,10,11,10,4,5,-1,-1,-1,-1,10,11,4,10,4,5,11,3,4,9,4,1,3,1,4,-1,2,5,1,2,8,5,2,11,8,4,5,8,-1,-1,-1,-1,0,4,11,0,11,3,4,5,11,2,11,1,5,1,11,-1,0,2,5,0,5,9,2,11,5,4,5,8,11,8,5,-1,9,4,5,2,11,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,5,10,3,5,2,3,4,5,3,8,4,-1,-1,-1,-1,5,10,2,5,2,4,4,2,0,-1,-1,-1,-1,-1,-1,-1,3,10,2,3,5,10,3,8,5,4,5,8,0,1,9,-1,5,10,2,5,2,4,1,9,2,9,4,2,-1,-1,-1,-1,8,4,5,8,5,3,3,5,1,-1,-1,-1,-1,-1,-1,-1,0,4,5,1,0,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,8,4,5,8,5,3,9,0,5,0,3,5,-1,-1,-1,-1,9,4,5,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,11,7,4,9,11,9,10,11,-1,-1,-1,-1,-1,-1,-1,0,8,3,4,9,7,9,11,7,9,10,11,-1,-1,-1,-1,1,10,11,1,11,4,1,4,0,7,4,11,-1,-1,-1,-1,3,1,4,3,4,8,1,10,4,7,4,11,10,11,4,-1,4,11,7,9,11,4,9,2,11,9,1,2,-1,-1,-1,-1,9,7,4,9,11,7,9,1,11,2,11,1,0,8,3,-1,11,7,4,11,4,2,2,4,0,-1,-1,-1,-1,-1,-1,-1,11,7,4,11,4,2,8,3,4,3,2,4,-1,-1,-1,-1,2,9,10,2,7,9,2,3,7,7,4,9,-1,-1,-1,-1,9,10,7,9,7,4,10,2,7,8,7,0,2,0,7,-1,3,7,10,3,10,2,7,4,10,1,10,0,4,0,10,-1,1,10,2,8,7,4,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,7,1,3,-1,-1,-1,-1,-1,-1,-1,4,9,1,4,1,7,0,8,1,8,7,1,-1,-1,-1,-1,4,0,3,7,4,3,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,4,8,7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,9,10,8,10,11,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,11,9,10,-1,-1,-1,-1,-1,-1,-1,0,1,10,0,10,8,8,10,11,-1,-1,-1,-1,-1,-1,-1,3,1,10,11,3,10,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,2,11,1,11,9,9,11,8,-1,-1,-1,-1,-1,-1,-1,3,0,9,3,9,11,1,2,9,2,11,9,-1,-1,-1,-1,0,2,11,8,0,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,3,2,11,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,10,8,9,-1,-1,-1,-1,-1,-1,-1,9,10,2,0,9,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,3,8,2,8,10,0,1,8,1,10,8,-1,-1,-1,-1,1,10,2,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,1,3,8,9,1,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,9,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,0,3,8,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1]);var Rt=[[.5,0,0],[1,.5,0],[.5,1,0],[0,.5,0],[.5,0,1],[1,.5,1],[.5,1,1],[0,.5,1],[0,0,.5],[1,0,.5],[1,1,.5],[0,1,.5]],ne=new Float32Array(256*16*4);for(let e=0;e<ce.length;e++)ce[e]<0?ne[e*4+3]=-1:ne.set(Rt[ce[e]],e*4);var Te=e=>e==="marching"||e==="clay";function rt(e){if(Math.max(...e.size)>256)throw new Error("Для изоповерхности нужна модель до 256 ячеек по стороне.");let t=q(e.size,a=>a+1),[r,i,n]=t,o=r*i,s=q(t,a=>Math.ceil(a/8)),u=new Uint8Array(s[0]*s[1]*s[2]),l=new Uint8Array(2*o*n),c=[0,-1,-1-r,-r,-o,-o-1,-o-r-1,-o-r];e.forEach((a,f,m,h)=>{let x=a+1+r*(f+1)+o*(m+1);for(let v=0;v<8;v++){let w=(x+c[v])*2;l[w]=h,l[w+1]|=1<<v}});for(let a=0;a<n;a++)for(let f=0;f<i;f++)for(let m=0;m<r;m++){let h=2*(m+r*f+o*a),x=l[h+1];x===255?l[h]=0:x&&(u[(m>>3)+s[0]*((f>>3)+s[1]*(a>>3))]=1)}return{size:t,coarse:s,blocks:u,cells:l,atlasSize:t,paged:!1,marching:!0,lights:ne,lightCount:0}}function nt(e,t=!1,r=1024){let i=ue(e.size);if(!t&&i<=256&&i+1<=r)return rt(e);let{grid:n,offset:o,firstLeaf:s}=le(e,!0,r),{blocks:u,cells:l}=n;function c(a,f,m,h,x){let v=2*o(a,f,m);l[v]=h,l[v+1]|=x}Z(e,(a,f,m,h)=>{c(a+1,f+1,m+1,h,1),c(a,f+1,m+1,h,2),c(a,f,m+1,h,4),c(a+1,f,m+1,h,8),c(a+1,f+1,m,h,16),c(a,f+1,m,h,32),c(a,f,m,h,64),c(a+1,f,m,h,128)});for(let a=s;a<u.length;a++){if(!u[a])continue;let f=!1,m=(u[a]-1)*1024;for(let h=m;h<m+1024;h+=2)l[h+1]===255?l[h]=0:l[h]&&(f=!0);f||(u[a]=0)}return{...n,marching:!0,lights:ne,lightCount:0}}var ot=`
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
`;var Ce=`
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

${ot}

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
  int steps = min(size.x + size.y + size.z + 1,${_e+3});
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
`;var at=`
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
`;var st=`#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position = vec4(p*2.-1.,0.,1.);
}
`,Me=`#version 300 es
#define PICK
precision highp float;
precision highp int;
precision highp sampler2D;
const float EPS=0.0008;
const float INF=1.e7;
uniform vec3 probeOrigin,probeDirection;
layout(location=0) out highp uvec4 result;
`+Ce+`
void main() {
  Hit hit=march(probeOrigin,probeDirection,0,INF);
  result=hit.id<=0 ? uvec4(0) :
    uvec4(uint(queryCell.x),uint(queryCell.y),uint(queryCell.z | (hit.id<<16)),floatBitsToUint(hit.t));
}
`,ut=`#version 300 es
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
`,Bt=ut+`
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

`+Ce+at+`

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
`,Se=Bt+`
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
`,lt=ut+`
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
`;var xi=5/Math.PI;var ct=e=>e/1e3;var ke={samples:[64,1,1e5,!0],bounces:[8,1,256,!0],specularDepth:[15,0,256,!0],diffuseDepth:[4,0,15,!0],scatterDepth:[6,0,15,!0],clamp:[20,0,5e3],antiAlias:[!0],globalIllumination:[!0],misReflect:[!0],misScatter:[!0],pixelated:[!1],sparseVolume:[!1],scale:[1,.25,2],sizeMode:["view",["view","custom"]],width:[1920,1,12e3,!0],height:[1080,1,12e3,!0],pass:["beauty",["beauty","clay","albedo","normal","depth","ao"]],shape:["cube",["cube","sphere","cylinder","brick","marching","clay"]],cellSize:[1,.1,1],scaleX:[1,.1,10],scaleY:[1,.1,10],scaleZ:[1,.1,10],edges:[!1],edgeWidth:[.025,.001,.4],edgeColor:[1579810,0,16777215,!0],grid:[!1],gridSpacing:[1,1,1024,!0],gridGroundOnly:[!0],gridWidth:[.02,.001,.4],gridColor:[7305096,0,16777215,!0],transparent:[!1],ground:[!0],groundColor:[11580604,0,16777215,!0],groundLevel:[0,-512,512],groundGloss:[0,0,1],groundRoughness:[.06,0,1],groundFade:[0,0,1],sun:[!0],sunPower:[1.8,0,32],sunColor:[16772046,0,16777215,!0],sunYaw:[-120,-180,180],sunPitch:[54,-90,90],sunSize:[4,0,45],sunDisk:[!0],shadows:[!0],translucentShadows:[!0],environmentMode:["auto",["auto","sky","ibl"]],sky:["gradient",["gradient","uniform","atmosphere"]],rayleigh:[.4,0,4],rayleighColor:[8566527,0,16777215,!0],mie:[.25,0,4],mieColor:[16777215,0,16777215,!0],ozone:[.5,0,4],ozoneColor:[16765259,0,16777215,!0],haze:[.8,-.9,.99],skyPower:[.72,0,32],skyColor:[12967167,0,16777215,!0],horizon:[15462134,0,16777215,!0],environmentRotation:[0,-180,360],environmentPower:[1,0,32],background:["sky",["sky","color"]],backgroundColor:[3422274,0,16777215,!0],fog:[0,0,ct(5e3)],fogPhase:[0,-.95,.95],fogColor:[14280444,0,16777215,!0],projection:["camera",["camera","panorama","stereo","fisheye","perspective","vox"]],fov:[360,1,360,!0],aperture:[0,0,16],blades:[0,0,12,!0],bladeAngle:[0,-180,180],focus:[0,-1e6,1e6],focusLocked:[!1],focusDistance:[32,.01,1e6],tone:["aces",["aces","reinhard","linear"]],colorProfile:["srgb",["srgb","power"]],exposure:[-.5,-8,8],saturation:[1,0,2],contrast:[1,0,2],gamma:[2.2,.5,5],vignette:[0,0,1],denoise:[.45,0,1],guided:[!0],bloomEnabled:[!0],bloom:[0,0,2],threshold:[1,0,100],radius:[10,1,64],bloomAspect:[1,.1,4]};function It(e){return typeof e=="object"&&e!==null}function Pt(e,t){if(t.length===1)return typeof e=="boolean"?e:t[0];if(t.length===2)return typeof e=="string"&&t[1].includes(e)?e:t[0];let[r,i,n,o]=t;return typeof e!="number"||!Number.isFinite(e)?r:Math.max(i,Math.min(n,o?Math.round(e):e))}function Nt(e,t,r=!1){let i=It(e)?e:{},n={};for(let[o,s]of Object.entries(t)){let u=Pt(i[o],s);(!r||u!==s[0])&&(n[o]=u)}return n}var Di=Object.freeze(Nt({},ke));function ft(e,t){return e.environmentMode==="ibl"||e.environmentMode==="auto"&&!!t}var ht={camera:{max:360,initial:360},vox:{max:179,initial:45},perspective:{max:179,initial:45},panorama:{max:360,initial:360},stereo:{max:359,initial:180},fisheye:{max:360,initial:180}};var Ri=64*1024*1024;var Ut=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4;function dt({sunYaw:e,sunPitch:t}){let r=e*Math.PI/180,i=t*Math.PI/180;return[Math.cos(r)*Math.cos(i),Math.sin(r)*Math.cos(i),Math.sin(i)]}function mt(e,t=0){return[e>>16,e>>8&255,e&255].map(r=>t?(r/255)**t:Ut(r/255))}function Gt(e){let t="",r="";for(let i=1;i<=255;i++)e[i*4+3]>0&&!e[(512+i)*4+3]&&(t+=String.fromCharCode(i)),e[(256+i)*4+2]>0&&(r+=String.fromCharCode(i));return t?t+"\0"+r:""}var Ot=65536;function pt(e,t,r,i){return Te(r.shape)?nt(e,r.sparseVolume,i):Ht(e,t,r.sparseVolume,i)}function Lt(e){let t=q(e,n=>Math.ceil(n/8)),r=new Uint8Array(t[0]*t[1]*t[2]),i=new Uint8Array(e[0]*e[1]*e[2]);return{size:e,coarse:t,blocks:r,cells:i,atlasSize:e,paged:!1}}function Ht(e,t,r=!1,i){let[n,o]=e.size,s=ue(e.size)>256||r?le(e,!1,i):null,u=s?.grid??Lt(e.size),{coarse:l,cells:c,blocks:a}=u,f=[],m=!1,h=(w,A,z,C)=>{if(m||!t[C*4+3]||t[(512+C)*4+3])return;let _=[w,A,z];for(let g=0;g<6;g++){let M=g>>1,E=g%2?1:-1;_[M]+=E;let p=e.get(..._);if(_[M]-=E,!(p&&!t[(256+p)*4+2])){if(f.length>=Ot*4){m=!0,f.length=0;return}f.push(w,A,z,C*8+g)}}};s&&e.copyBlocksTo?(e.copyBlocksTo(c,s.offset),Gt(t)&&Z(e,h)):Z(e,(w,A,z,C)=>{s?c[s.offset(w,A,z)]=C:(c[w+n*(A+o*z)]=C,a[(w>>3)+l[0]*((A>>3)+l[1]*(z>>3))]=1),h(w,A,z,C)});let x=f.length/4,v=new Float32Array(Math.max(1,Math.ceil(x/256))*256*4);return v.set(f),{...u,lights:v,lightCount:x}}function vt(e,t,r,i,n,o){let s=e.update(t,r),u=s.matrixWorld.elements,l=s.projectionMatrix.elements,c="isOrthographicCamera"in s&&s.isOrthographicCamera;n==="vox"&&(n=c?"camera":"perspective");let a=[u[0],u[1],u[2]],f=[u[4],u[5],u[6]],m=[-u[8],-u[9],-u[10]],h=[u[12],u[13],u[14]],x=m.reduce((C,_,g)=>C+(e.target[g]-h[g])*_,0);if(c){let C=o?[o.scaleX,o.scaleY,o.scaleZ].map((g,M)=>i[M]*Math.max(1,g)):i,_=n==="camera"?2+Math.hypot(...C)+Math.hypot(...e.target):Math.max(1,2/l[5]);for(let g=0;g<3;g++)h[g]+=m[g]*(x-_);x=_}let v=ht[n],w=Math.min(v.max,o?.fov??v.initial)*Math.PI/180,A=n==="perspective"?Math.tan(w/2):0,z=n==="perspective"?[A*t/r,A,0,0]:[1/l[0],1/l[5],c?-l[12]:l[8],c?-l[13]:l[9]];return{right:a,up:f,forward:m,eye:h,distance:x,orthographic:c&&n==="camera",frustum:z,lensAngle:w}}function gt(e,t){return e.focusLocked?e.focusDistance:Math.max(.01,t.distance+e.focus)}function Vt(e,t,r){switch(t){case e.FLOAT:return i=>e.uniform1f(r,Number(i));case e.INT:case e.BOOL:case e.SAMPLER_2D:case e.UNSIGNED_INT_SAMPLER_3D:return i=>e.uniform1i(r,Number(i));case e.FLOAT_VEC2:return i=>e.uniform2fv(r,Fe(i));case e.FLOAT_VEC3:return i=>e.uniform3fv(r,Fe(i));case e.FLOAT_VEC4:return i=>e.uniform4fv(r,Fe(i));default:throw new Error("Неизвестный тип параметра WebGL: "+t)}}function Fe(e){if(typeof e!="object")throw new Error("Параметр шейдера должен быть вектором.");return e}function oe(e,t){let r=e,i=e.createProgram(),n=[];try{for(let[l,c]of[[e.VERTEX_SHADER,st],[e.FRAGMENT_SHADER,t]]){let a=e.createShader(l);if(!a)throw new Error("Не удалось создать шейдер WebGL.");n.push(a),e.shaderSource(a,c),e.compileShader(a),e.attachShader(i,a)}if(e.linkProgram(i),r.getProgramParameter(i,e.LINK_STATUS)!==!0){let l=n.map(c=>e.getShaderInfoLog(c)).join(" ");throw new Error(l||e.getProgramInfoLog(i)||"Не удалось скомпоновать шейдеры.")}}catch(l){throw e.deleteProgram(i),l}finally{for(let l of n)e.deleteShader(l)}let o=new Map,s=Number(r.getProgramParameter(i,e.ACTIVE_UNIFORMS));for(let l=0;l<s;l++){let c=e.getActiveUniform(i,l);if(!c)continue;let{name:a,type:f}=c;o.set(a,Vt(e,f,e.getUniformLocation(i,a)))}function u(l){e.useProgram(i);for(let c in l)o.get(c)?.(l[c])}return u.dispose=()=>e.deleteProgram(i),u}function j(e,t,r,i=e.NEAREST){let n=e.createTexture();return e.activeTexture(e.TEXTURE0+t),e.bindTexture(r,n),e.texParameteri(r,e.TEXTURE_MIN_FILTER,i),e.texParameteri(r,e.TEXTURE_MAG_FILTER,i),e.texParameteri(r,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(r,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),n}var De=e=>e*Math.PI/180,Y=(e,t)=>ke[t][1].indexOf(e[t]);function Xt(e,t,r,i,n,o,s,u){let l=f=>mt(f,e.colorProfile==="power"?e.gamma:0),c=ft(e,s);return{...{imageSize:o.size??[r,i],tileOrigin:o.origin??[0,0]},shutter:o.shutter??0,shutterSamples:o.samples??1,...t,distanceToTarget:t.distance,antiAlias:e.antiAlias,passType:Y(e,"pass"),globalIllumination:e.globalIllumination,misReflect:e.misReflect,misScatter:e.misScatter,pixelated:e.pixelated,bounces:n?Math.min(3,e.bounces):e.bounces,diffuseDepth:e.diffuseDepth,scatterDepth:e.scatterDepth,specularDepth:e.specularDepth,clampEnergy:e.clamp,shape:Y(e,"shape"),cellSize:e.cellSize,voxelScale:[e.scaleX,e.scaleY,e.scaleZ],gridGroundOnly:e.gridGroundOnly,groundFade:e.groundFade,lightCount:e.shape==="cube"&&e.cellSize===1?u:0,edgeWidth:e.edges?e.edgeWidth:0,edgeColor:l(e.edgeColor),gridWidth:e.grid?e.gridWidth:0,gridColor:l(e.gridColor),spacing:e.gridSpacing,ground:e.ground,floorZ:e.groundLevel-.005,floorColor:l(e.groundColor),floorGloss:e.groundGloss,floorRoughness:e.groundRoughness,sunDir:dt(e),solar:l(e.sunColor).map(f=>e.sun?e.sunPower*f:0),sunRadius:De(e.sunSize),shadows:e.shadows,sunDisk:e.sunDisk,translucentShadows:e.translucentShadows,skyMode:c?3:Y(e,"sky"),rotation:De(e.environmentRotation),skyColor:l(e.skyColor),horizon:l(e.horizon),skyPower:c?e.environmentPower:e.skyPower,atmosphere:[e.rayleigh,e.mie,e.ozone,e.haze],rayleighColor:l(e.rayleighColor),mieColor:l(e.mieColor),ozoneColor:l(e.ozoneColor),transparent:e.transparent,flatBackground:e.background==="color",backgroundColor:l(e.backgroundColor),fog:e.fog,fogColor:l(e.fogColor),fogPhase:e.fogPhase,projection:e.projection==="vox"?0:Y(e,"projection"),aperture:e.aperture,blades:e.blades,bladeAngle:De(e.bladeAngle),focusDepth:gt(e,t)}}var fe=class{canvas;gl;max3D;lowPrecision;cubes;display;targets;inputs;guide;units;trace;iso;surfaceQuery;shapeQuery;pickFbo;pickTexture;sync=null;surfaceGuides;cubeGuides;grid;rayParameters;filtered=null;lightCount=0;row=0;rowsPerTile=0;hasEnvironment=!1;marching=!1;samples=0;width=0;height=0;constructor(t){let r=t.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1});if(!r)throw new Error("Для рендера требуется WebGL 2");this.canvas=t,this.gl=r;let i=r;this.max3D=Number(i.getParameter(r.MAX_3D_TEXTURE_SIZE)),this.lowPrecision=!r.getExtension("EXT_color_buffer_float"),r.disable(r.DITHER),r.pixelStorei(r.UNPACK_ALIGNMENT,1),this.trace=this.cubes=oe(r,Se),this.display=oe(r,lt),this.targets=[0,1].map(()=>({texture:j(r,0,r.TEXTURE_2D),fbo:r.createFramebuffer()})),this.inputs=[j(r,1,r.TEXTURE_3D),j(r,2,r.TEXTURE_3D),j(r,3,r.TEXTURE_2D),j(r,4,r.TEXTURE_2D),j(r,5,r.TEXTURE_2D,r.LINEAR)],this.guide=j(r,6,r.TEXTURE_2D),this.environment(null),this.units={previous:0,voxels:1,occupied:2,palette:3,lights:4,environment:5,guideTexture:6,lowPrecision:this.lowPrecision},this.trace(this.units),this.display(this.units)}environment(t){let r=this.gl,i=r;if(t&&Math.max(t.width,t.height)>Number(i.getParameter(r.MAX_TEXTURE_SIZE)))throw new Error("Размер панорамы превышает предел текстуры видеокарты.");r.activeTexture(r.TEXTURE5),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.REPEAT),r.texImage2D(r.TEXTURE_2D,0,r.RGBA16F,t?.width||1,t?.height||1,0,r.RGBA,r.HALF_FLOAT,t?.data||null),this.hasEnvironment=!!t}upload(t,r){let i=this.gl,n=t.tableSize??t.coarse;if(Math.max(...t.atlasSize,...n)>this.max3D)throw new Error("Атлас или таблица адресов превышает предел 3D-текстуры видеокарты ("+this.max3D+").");this.trace=t.marching?this.iso??=oe(i,Se.replace("#version 300 es",`#version 300 es
#define MC`)):this.cubes;let o=t.size.map((u,l)=>l===2?0:(u-+!!t.marching)*.5);this.marching=!!t.marching,this.grid={paged:t.paged,gridSize:t.size,scaleOrigin:o,regionGrid:t.roots??[0,0,0]},this.trace({...this.units,...this.grid,resolution:[this.width||1,this.height||1]});for(let[u,l,c]of[[1,t.atlasSize,t.cells],[2,n,t.blocks]]){i.activeTexture(i.TEXTURE0+u);let a=c instanceof Uint32Array,f=t.marching&&u===1;i.texImage3D(i.TEXTURE_3D,0,a?i.R32UI:f?i.RG8UI:i.R8UI,...l,0,f?i.RG_INTEGER:i.RED_INTEGER,a?i.UNSIGNED_INT:i.UNSIGNED_BYTE,c)}this.updateMaterials(r),i.activeTexture(i.TEXTURE4);let s=t.marching?16:256;if(i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,s,t.lights.length/(4*s),0,i.RGBA,i.FLOAT,t.lights),i.getError()!==i.NO_ERROR)throw new Error("Не удалось загрузить текстуры сцены. Уменьшите её размер или скройте часть объектов.");this.lightCount=t.lightCount}updateMaterials(t){let r=this.gl;r.activeTexture(r.TEXTURE3),r.texImage2D(r.TEXTURE_2D,0,r.RGBA32F,256,4,0,r.RGBA,r.FLOAT,t)}pick(t,r){if(!this.grid)return null;let i=this.gl;this.pickFbo||(this.pickTexture=j(i,7,i.TEXTURE_2D),i.texStorage2D(i.TEXTURE_2D,1,i.RGBA32UI,1,1),this.pickFbo=i.createFramebuffer(),i.bindFramebuffer(i.FRAMEBUFFER,this.pickFbo),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,this.pickTexture,0)),i.bindFramebuffer(i.FRAMEBUFFER,this.pickFbo),i.viewport(0,0,1,1);try{(this.marching?this.surfaceQuery??=oe(i,Me.replace("#version 300 es",`#version 300 es
#define MC`)):this.shapeQuery??=oe(i,Me))({...this.units,...this.grid,probeOrigin:t.origin,probeDirection:t.direction,shape:Y(r,"shape"),cellSize:r.cellSize,voxelScale:[r.scaleX,r.scaleY,r.scaleZ],ground:r.ground,floorZ:r.groundLevel-.005}),i.drawArrays(i.TRIANGLES,0,3);let o=new Uint32Array(4);i.readPixels(0,0,1,1,i.RGBA_INTEGER,i.UNSIGNED_INT,o);let s=o[2]>>>16;return s?{cell:[o[0],o[1],o[2]&65535],index:s,t:new Float32Array(o.buffer)[3]}:null}finally{i.bindFramebuffer(i.FRAMEBUFFER,null),i.viewport(0,0,this.width,this.height)}}resize(t,r){if(t===this.width&&r===this.height)return;let i=this.gl;i.viewport(0,0,t,r),i.activeTexture(i.TEXTURE6),i.texImage2D(i.TEXTURE_2D,0,i.RGBA8,t,r,0,i.RGBA,i.UNSIGNED_BYTE,null),i.activeTexture(i.TEXTURE0);for(let n of this.targets)if(i.bindTexture(i.TEXTURE_2D,n.texture),i.texImage2D(i.TEXTURE_2D,0,this.lowPrecision?i.RGBA8:i.RGBA32F,t,r,0,i.RGBA,this.lowPrecision?i.UNSIGNED_BYTE:i.FLOAT,null),i.bindFramebuffer(i.FRAMEBUFFER,n.fbo),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,n.texture,0),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT1,i.TEXTURE_2D,this.guide,0),i.drawBuffers([i.COLOR_ATTACHMENT0,i.COLOR_ATTACHMENT1]),i.checkFramebufferStatus(i.FRAMEBUFFER)!==i.FRAMEBUFFER_COMPLETE)throw new Error("Недостаточно видеопамяти. Уменьшите размер кадра.");this.width=t,this.height=r,this.trace({resolution:[t,r]}),this.display({resolution:[t,r]})}reset(t,r,i,n,o,s={}){this.clearFilter(),this.resize(i,n),this.samples=this.row=0,this.rayParameters=Xt(t,r,i,n,o,s,this.hasEnvironment,this.lightCount);let{imageSize:u,tileOrigin:l}=this.rayParameters;this.display({imageSize:u,tileOrigin:l}),this.trace(this.rayParameters),this.rowsPerTile=Math.max(1,Math.floor(524288/i))}clearFilter(){this.filtered&&this.gl.deleteTexture(this.filtered),this.filtered=null}tile(){this.filtered&&this.clearFilter();let t=this.gl,[r,i]=this.targets;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,r.texture),t.bindFramebuffer(t.FRAMEBUFFER,i.fbo),this.trace({iteration:this.samples});let n=Math.min(this.rowsPerTile,this.height-this.row);return t.enable(t.SCISSOR_TEST),t.scissor(0,this.row,this.width,n),t.drawArrays(t.TRIANGLES,0,3),t.disable(t.SCISSOR_TEST),this.row+=n,this.row<this.height?!1:(this.row=0,this.targets.reverse(),this.samples++,!0)}show(t,r=0){let i=this.gl;this.canvas.width!==this.width&&(this.canvas.width=this.width),this.canvas.height!==this.height&&(this.canvas.height=this.height),i.viewport(0,0,this.width,this.height),i.bindFramebuffer(i.FRAMEBUFFER,null),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.targets[0].texture),this.display({compareCut:r,filtered:!!this.filtered,filteredTexture:this.filtered?8:0,tone:Y(t,"tone"),iteration:this.samples,passType:Y(t,"pass"),exposure:t.exposure,gamma:t.gamma,albedoGamma:t.colorProfile==="power"?t.gamma:2.2,saturation:t.saturation,contrast:t.contrast,vignette:t.vignette,denoise:t.denoise,bloom:t.bloomEnabled?t.bloom:0,threshold:t.threshold,radius:t.radius,bloomAspect:t.bloomAspect,guided:t.guided}),i.drawArrays(i.TRIANGLES,0,3)}fence(){let t=this.gl;this.sync&&t.deleteSync(this.sync),this.sync=t.fenceSync(t.SYNC_GPU_COMMANDS_COMPLETE,0),t.flush()}get busy(){let t=this.gl;return this.sync?t.clientWaitSync(this.sync,0,0)===t.TIMEOUT_EXPIRED?!0:(t.deleteSync(this.sync),this.sync=null,!1):!1}dispose(){let t=this.gl;this.clearFilter(),this.cubes.dispose(),this.iso?.dispose(),this.surfaceQuery?.dispose(),this.surfaceGuides?.dispose(),this.cubeGuides?.dispose(),this.shapeQuery?.dispose(),this.pickFbo&&(t.deleteFramebuffer(this.pickFbo),this.pickTexture&&t.deleteTexture(this.pickTexture)),this.display.dispose(),this.sync&&t.deleteSync(this.sync);for(let{fbo:r,texture:i}of this.targets)t.deleteFramebuffer(r),t.deleteTexture(i);for(let r of this.inputs)t.deleteTexture(r);t.deleteTexture(this.guide)}};var xt=new Uint32Array(256);for(let e=0;e<256;e++){let t=e;for(let r=0;r<8;r++)t=t>>>1^(t&1?3988292384:0);xt[e]=t}function Re(e,t){let r=new Uint8Array(t.length+12),i=new DataView(r.buffer);i.setUint32(0,t.length),r.set(new TextEncoder().encode(e),4),r.set(t,8);let n=4294967295;for(let o=4;o<t.length+8;o++)n=xt[(n^r[o])&255]^n>>>8;return i.setUint32(t.length+8,~n),r}function qt(e,t){let r=new Uint8Array(13),i=new DataView(r.buffer);i.setUint32(0,e),i.setUint32(4,t),r.set([8,6],8);let n=[Uint8Array.of(137,80,78,71,13,10,26,10),Re("IHDR",r)],o=new Ye({level:3},u=>{u.length&&n.push(Re("IDAT",u))}),s=0;return{write(u){let l=4*e+1;if(s+=u.length/l,!Number.isInteger(s)||s>t)throw new Error("Неверное число строк PNG.");for(let c=0;c<u.length;c+=l){for(let a=c+l-1;a>c+4;a--)u[a]-=u[a-4];u[c]=1}o.push(u,s===t)},finish(){if(s!==t)throw new Error("Не все строки PNG готовы.");return new Blob([...n,Re("IEND",new Uint8Array)],{type:"image/png"})}}}var jt=()=>new Promise(e=>requestAnimationFrame(e));async function Ji(e,t,r,i){let n={...e.settings};e.filterAuto===!1&&(n.denoise=0);let{width:o,height:s,samples:u}=n,l=vt(t,o,s,e.volume.size,n.projection,n),c=document.createElement("canvas"),a=new fe(c),f=qt(o,s),m=4*o+1,h=e.filterAuto!==!1&&e.useOIDN,x=h?576:768,v=384,w=n.denoise>0?n.guided?2:1:0,A=n.bloomEnabled&&n.bloom>0?n.radius*2:0,z=E=>h?Math.max(96,16*Math.ceil(E/16)):Math.max(w,Math.ceil(E)),C=z(A*n.bloomAspect),_=z(A),g=o*s*u,M=0;try{a.upload(pt(e.volume,e.materials,n,a.max3D),e.materials),e.environment&&a.environment(e.environment);for(let E=0;E<s;E+=v){let p=Math.min(v,s-E),d=new Uint8Array(m*p),T=s-E-p;for(let S=0;S<o;S+=x){r.throwIfAborted();let b=Math.min(x,o-S),O=Math.min(C,S),D=Math.min(_+(h?T%16:0),T),B=b+O+Math.min(C,o-S-b),U=p+D+Math.min(_,E);a.reset(n,l,B,U,!1,{size:[o,s],origin:[S-O,T-D]});let k=Math.min(u>4096?256:16,Math.max(1,Math.floor(38e4/(B*U))));for(;a.samples<u;){let R=Math.min(u,a.samples+k);for(;a.samples<R;)a.tile();a.fence();do if(await jt(),r.throwIfAborted(),a.gl.isContextLost())throw new Error("Контекст WebGL потерян во время съёмки.");while(a.busy);i((M+b*p*R)/g)}if(h){i((M+b*p*u)/g,!0);try{await e.filterFrame(a,r)}catch(R){throw r.aborted||e.disableOIDN(R),R}r.throwIfAborted()}a.show(n);let I=new Uint8Array(b*p*4),P=a.gl;if(P.readPixels(O,D,b,p,P.RGBA,P.UNSIGNED_BYTE,I),P.getError()!==P.NO_ERROR)throw new Error("Не удалось прочитать фрагмент кадра.");for(let R=0;R<p;R++)d.set(I.subarray(4*b*R,4*b*(R+1)),(p-R-1)*m+1+4*S);M+=b*p*u}f.write(d)}return f.finish()}finally{a.dispose(),a.gl.getExtension("WEBGL_lose_context")?.loseContext()}}export{Ji as photo,qt as pngStream};
