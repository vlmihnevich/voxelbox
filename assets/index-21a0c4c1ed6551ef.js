var $y=Object.create;var Gm=Object.defineProperty;var Ky=Object.getOwnPropertyDescriptor;var Qy=Object.getOwnPropertyNames;var Jy=Object.getPrototypeOf,Iy=Object.prototype.hasOwnProperty;var Ge=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(n){throw e=0,n}};var Wy=(t,e,n,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of Qy(e))!Iy.call(t,o)&&o!==n&&Gm(t,o,{get:()=>e[o],enumerable:!(a=Ky(e,o))||a.enumerable});return t};var X=(t,e,n)=>(n=t!=null?$y(Jy(t)):{},Wy(e||!t||!t.__esModule?Gm(n,"default",{value:t,enumerable:!0}):n,t));var Wm=Ge(A=>{"use strict";/**
 * @license React
 * react.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Fi=Symbol.for("react.transitional.element"),t1=Symbol.for("react.portal"),e1=Symbol.for("react.fragment"),n1=Symbol.for("react.strict_mode"),a1=Symbol.for("react.profiler"),o1=Symbol.for("react.consumer"),l1=Symbol.for("react.context"),u1=Symbol.for("react.forward_ref"),r1=Symbol.for("react.suspense"),i1=Symbol.for("react.memo"),Zm=Symbol.for("react.lazy"),c1=Symbol.for("react.activity"),d1=Symbol.for("react.view_transition"),Vm=Symbol.iterator;function s1(t){return t===null||typeof t!="object"?null:(t=Vm&&t[Vm]||t["@@iterator"],typeof t=="function"?t:null)}var Fm={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},Pm=Object.assign,$m={};function ka(t,e,n){this.props=t,this.context=e,this.refs=$m,this.updater=n||Fm}ka.prototype.isReactComponent={};ka.prototype.setState=function(t,e){if(typeof t!="object"&&typeof t!="function"&&t!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,t,e,"setState")};ka.prototype.forceUpdate=function(t){this.updater.enqueueForceUpdate(this,t,"forceUpdate")};function Km(){}Km.prototype=ka.prototype;function Pi(t,e,n){this.props=t,this.context=e,this.refs=$m,this.updater=n||Fm}var $i=Pi.prototype=new Km;$i.constructor=Pi;Pm($i,ka.prototype);$i.isPureReactComponent=!0;var Xm=Array.isArray;function Zi(){}var nt={H:null,A:null,T:null,S:null},Qm=Object.prototype.hasOwnProperty;function Ki(t,e,n){var a=n.ref;return{$$typeof:Fi,type:t,key:e,ref:a!==void 0?a:null,props:n}}function m1(t,e){return Ki(t.type,e,t.props)}function Qi(t){return typeof t=="object"&&t!==null&&t.$$typeof===Fi}function f1(t){var e={"=":"=0",":":"=2"};return"$"+t.replace(/[=:]/g,function(n){return e[n]})}var Ym=/\/+/g;function ki(t,e){return typeof t=="object"&&t!==null&&t.key!=null?f1(""+t.key):e.toString(36)}function p1(t){switch(t.status){case"fulfilled":return t.value;case"rejected":throw t.reason;default:switch(typeof t.status=="string"?t.then(Zi,Zi):(t.status="pending",t.then(function(e){t.status==="pending"&&(t.status="fulfilled",t.value=e)},function(e){t.status==="pending"&&(t.status="rejected",t.reason=e)})),t.status){case"fulfilled":return t.value;case"rejected":throw t.reason}}throw t}function Ya(t,e,n,a,o){var l=typeof t;(l==="undefined"||l==="boolean")&&(t=null);var u=!1;if(t===null)u=!0;else switch(l){case"bigint":case"string":case"number":u=!0;break;case"object":switch(t.$$typeof){case Fi:case t1:u=!0;break;case Zm:return u=t._init,Ya(u(t._payload),e,n,a,o)}}if(u)return o=o(t),u=a===""?"."+ki(t,0):a,Xm(o)?(n="",u!=null&&(n=u.replace(Ym,"$&/")+"/"),Ya(o,e,n,"",function(c){return c})):o!=null&&(Qi(o)&&(o=m1(o,n+(o.key==null||t&&t.key===o.key?"":(""+o.key).replace(Ym,"$&/")+"/")+u)),e.push(o)),1;u=0;var r=a===""?".":a+":";if(Xm(t))for(var i=0;i<t.length;i++)a=t[i],l=r+ki(a,i),u+=Ya(a,e,n,l,o);else if(i=s1(t),typeof i=="function")for(t=i.call(t),i=0;!(a=t.next()).done;)a=a.value,l=r+ki(a,i++),u+=Ya(a,e,n,l,o);else if(l==="object"){if(typeof t.then=="function")return Ya(p1(t),e,n,a,o);throw e=String(t),Error("Objects are not valid as a React child (found: "+(e==="[object Object]"?"object with keys {"+Object.keys(t).join(", ")+"}":e)+"). If you meant to render a collection of children, use an array instead.")}return u}function wu(t,e,n){if(t==null)return t;var a=[],o=0;return Ya(t,a,"","",function(l){return e.call(n,l,o++)}),a}function b1(t){if(t._status===-1){var e=t._result,n=e();n.then(function(a){(t._status===0||t._status===-1)&&(t._status=1,t._result=a,n.status===void 0&&(n.status="fulfilled",n.value=a))},function(a){(t._status===0||t._status===-1)&&(t._status=2,t._result=a,n.status===void 0&&(n.status="rejected",n.reason=a))}),t._status===-1&&(t._status=0,t._result=n)}if(t._status===1)return t._result.default;throw t._result}var km=typeof reportError=="function"?reportError:function(t){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var e=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof t=="object"&&t!==null&&typeof t.message=="string"?String(t.message):String(t),error:t});if(!window.dispatchEvent(e))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",t);return}console.error(t)};function Jm(t){var e=nt.T,n={};n.types=e!==null?e.types:null,nt.T=n;try{var a=t(),o=nt.S;o!==null&&o(n,a),typeof a=="object"&&a!==null&&typeof a.then=="function"&&a.then(Zi,km)}catch(l){km(l)}finally{e!==null&&n.types!==null&&(e.types=n.types),nt.T=e}}function Im(t){var e=nt.T;if(e!==null){var n=e.types;n===null?e.types=[t]:n.indexOf(t)===-1&&n.push(t)}else Jm(Im.bind(null,t))}var h1={map:wu,forEach:function(t,e,n){wu(t,function(){e.apply(this,arguments)},n)},count:function(t){var e=0;return wu(t,function(){e++}),e},toArray:function(t){return wu(t,function(e){return e})||[]},only:function(t){if(!Qi(t))throw Error("React.Children.only expected to receive a single React element child.");return t}};A.Activity=c1;A.Children=h1;A.Component=ka;A.Fragment=e1;A.Profiler=a1;A.PureComponent=Pi;A.StrictMode=n1;A.Suspense=r1;A.ViewTransition=d1;A.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=nt;A.__COMPILER_RUNTIME={__proto__:null,c:function(t){return nt.H.useMemoCache(t)}};A.addTransitionType=Im;A.cache=function(t){return function(){return t.apply(null,arguments)}};A.cacheSignal=function(){return null};A.cloneElement=function(t,e,n){if(t==null)throw Error("The argument must be a React element, but you passed "+t+".");var a=Pm({},t.props),o=t.key;if(e!=null)for(l in e.key!==void 0&&(o=""+e.key),e)!Qm.call(e,l)||l==="key"||l==="__self"||l==="__source"||l==="ref"&&e.ref===void 0||(a[l]=e[l]);var l=arguments.length-2;if(l===1)a.children=n;else if(1<l){for(var u=Array(l),r=0;r<l;r++)u[r]=arguments[r+2];a.children=u}return Ki(t.type,o,a)};A.createContext=function(t){return t={$$typeof:l1,_currentValue:t,_currentValue2:t,_threadCount:0,Provider:null,Consumer:null},t.Provider=t,t.Consumer={$$typeof:o1,_context:t},t};A.createElement=function(t,e,n){var a,o={},l=null;if(e!=null)for(a in e.key!==void 0&&(l=""+e.key),e)Qm.call(e,a)&&a!=="key"&&a!=="__self"&&a!=="__source"&&(o[a]=e[a]);var u=arguments.length-2;if(u===1)o.children=n;else if(1<u){for(var r=Array(u),i=0;i<u;i++)r[i]=arguments[i+2];o.children=r}if(t&&t.defaultProps)for(a in u=t.defaultProps,u)o[a]===void 0&&(o[a]=u[a]);return Ki(t,l,o)};A.createRef=function(){return{current:null}};A.forwardRef=function(t){return{$$typeof:u1,render:t}};A.isValidElement=Qi;A.lazy=function(t){return{$$typeof:Zm,_payload:{_status:-1,_result:t},_init:b1}};A.memo=function(t,e){return{$$typeof:i1,type:t,compare:e===void 0?null:e}};A.startTransition=Jm;A.unstable_useCacheRefresh=function(){return nt.H.useCacheRefresh()};A.use=function(t){return nt.H.use(t)};A.useActionState=function(t,e,n){return nt.H.useActionState(t,e,n)};A.useCallback=function(t,e){return nt.H.useCallback(t,e)};A.useContext=function(t){return nt.H.useContext(t)};A.useDebugValue=function(){};A.useDeferredValue=function(t,e){return nt.H.useDeferredValue(t,e)};A.useEffect=function(t,e){return nt.H.useEffect(t,e)};A.useEffectEvent=function(t){return nt.H.useEffectEvent(t)};A.useId=function(){return nt.H.useId()};A.useImperativeHandle=function(t,e,n){return nt.H.useImperativeHandle(t,e,n)};A.useInsertionEffect=function(t,e){return nt.H.useInsertionEffect(t,e)};A.useLayoutEffect=function(t,e){return nt.H.useLayoutEffect(t,e)};A.useMemo=function(t,e){return nt.H.useMemo(t,e)};A.useOptimistic=function(t,e){return nt.H.useOptimistic(t,e)};A.useReducer=function(t,e,n){return nt.H.useReducer(t,e,n)};A.useRef=function(t){return nt.H.useRef(t)};A.useState=function(t){return nt.H.useState(t)};A.useSyncExternalStore=function(t,e,n){return nt.H.useSyncExternalStore(t,e,n)};A.useTransition=function(){return nt.H.useTransition()};A.version="19.3.1"});var At=Ge((gx,tf)=>{"use strict";tf.exports=Wm()});var lf=Ge(Cu=>{"use strict";/**
 * @license React
 * react-jsx-runtime.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var y1=Symbol.for("react.transitional.element"),v1=Symbol.for("react.fragment");function of(t,e,n){var a=null;if(n!==void 0&&(a=""+n),e.key!==void 0&&(a=""+e.key),"key"in e){n={};for(var o in e)o!=="key"&&(n[o]=e[o])}else n=e;return e=n.ref,{$$typeof:y1,type:t,key:a,ref:e!==void 0?e:null,props:n}}Cu.Fragment=v1;Cu.jsx=of;Cu.jsxs=of});var zt=Ge((xx,uf)=>{"use strict";uf.exports=lf()});var vf=Ge(rt=>{"use strict";/**
 * @license React
 * scheduler.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */function tc(t,e){var n=t.length;t.push(e);t:for(;0<n;){var a=n-1>>>1,o=t[a];if(0<Du(o,e))t[a]=e,t[n]=o,n=a;else break t}}function Ve(t){return t.length===0?null:t[0]}function Mu(t){if(t.length===0)return null;var e=t[0],n=t.pop();if(n!==e){t[0]=n;t:for(var a=0,o=t.length,l=o>>>1;a<l;){var u=2*(a+1)-1,r=t[u],i=u+1,c=t[i];if(0>Du(r,n))i<o&&0>Du(c,r)?(t[a]=c,t[i]=n,a=i):(t[a]=r,t[u]=n,a=u);else if(i<o&&0>Du(c,n))t[a]=c,t[i]=n,a=i;else break t}}return e}function Du(t,e){var n=t.sortIndex-e.sortIndex;return n!==0?n:t.id-e.id}rt.unstable_now=void 0;typeof performance=="object"&&typeof performance.now=="function"?(df=performance,rt.unstable_now=function(){return df.now()}):(Ji=Date,sf=Ji.now(),rt.unstable_now=function(){return Ji.now()-sf});var df,Ji,sf,ln=[],Cn=[],x1=1,xe=null,Gt=3,ec=!1,il=!1,cl=!1,nc=!1,pf=typeof setTimeout=="function"?setTimeout:null,bf=typeof clearTimeout=="function"?clearTimeout:null,mf=typeof setImmediate<"u"?setImmediate:null;function Tu(t){for(var e=Ve(Cn);e!==null;){if(e.callback===null)Mu(Cn);else if(e.startTime<=t)Mu(Cn),e.sortIndex=e.expirationTime,tc(ln,e);else break;e=Ve(Cn)}}function ac(t){if(cl=!1,Tu(t),!il)if(Ve(ln)!==null)il=!0,Pa||(Pa=!0,Fa());else{var e=Ve(Cn);e!==null&&oc(ac,e.startTime-t)}}var Pa=!1,dl=-1,hf=5,gf=-1;function yf(){return nc?!0:!(rt.unstable_now()-gf<hf)}function Ii(){if(nc=!1,Pa){var t=rt.unstable_now();gf=t;var e=!0;try{t:{il=!1,cl&&(cl=!1,bf(dl),dl=-1),ec=!0;var n=Gt;try{e:{for(Tu(t),xe=Ve(ln);xe!==null&&!(xe.expirationTime>t&&yf());){var a=xe.callback;if(typeof a=="function"){xe.callback=null,Gt=xe.priorityLevel;var o=a(xe.expirationTime<=t);if(t=rt.unstable_now(),typeof o=="function"){xe.callback=o,Tu(t),e=!0;break e}xe===Ve(ln)&&Mu(ln),Tu(t)}else Mu(ln);xe=Ve(ln)}if(xe!==null)e=!0;else{var l=Ve(Cn);l!==null&&oc(ac,l.startTime-t),e=!1}}break t}finally{xe=null,Gt=n,ec=!1}e=void 0}}finally{e?Fa():Pa=!1}}}var Fa;typeof mf=="function"?Fa=function(){mf(Ii)}:typeof MessageChannel<"u"?(Wi=new MessageChannel,ff=Wi.port2,Wi.port1.onmessage=Ii,Fa=function(){ff.postMessage(null)}):Fa=function(){pf(Ii,0)};var Wi,ff;function oc(t,e){dl=pf(function(){t(rt.unstable_now())},e)}rt.unstable_IdlePriority=5;rt.unstable_ImmediatePriority=1;rt.unstable_LowPriority=4;rt.unstable_NormalPriority=3;rt.unstable_Profiling=null;rt.unstable_UserBlockingPriority=2;rt.unstable_cancelCallback=function(t){t.callback=null};rt.unstable_forceFrameRate=function(t){0>t||125<t?console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported"):hf=0<t?Math.floor(1e3/t):5};rt.unstable_getCurrentPriorityLevel=function(){return Gt};rt.unstable_next=function(t){switch(Gt){case 1:case 2:case 3:var e=3;break;default:e=Gt}var n=Gt;Gt=e;try{return t()}finally{Gt=n}};rt.unstable_requestPaint=function(){nc=!0};rt.unstable_runWithPriority=function(t,e){switch(t){case 1:case 2:case 3:case 4:case 5:break;default:t=3}var n=Gt;Gt=t;try{return e()}finally{Gt=n}};rt.unstable_scheduleCallback=function(t,e,n){var a=rt.unstable_now();switch(typeof n=="object"&&n!==null?(n=n.delay,n=typeof n=="number"&&0<n?a+n:a):n=a,t){case 1:var o=-1;break;case 2:o=250;break;case 5:o=1073741823;break;case 4:o=1e4;break;default:o=5e3}return o=n+o,t={id:x1++,callback:e,priorityLevel:t,startTime:n,expirationTime:o,sortIndex:-1},n>a?(t.sortIndex=n,tc(Cn,t),Ve(ln)===null&&t===Ve(Cn)&&(cl?(bf(dl),dl=-1):cl=!0,oc(ac,n-a))):(t.sortIndex=o,tc(ln,t),il||ec||(il=!0,Pa||(Pa=!0,Fa()))),t};rt.unstable_shouldYield=yf;rt.unstable_wrapCallback=function(t){var e=Gt;return function(){var n=Gt;Gt=e;try{return t.apply(this,arguments)}finally{Gt=n}}}});var Rf=Ge((wx,xf)=>{"use strict";xf.exports=vf()});var wf=Ge(Vt=>{"use strict";/**
 * @license React
 * react-dom.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var R1=At();function Sf(t){var e="https://react.dev/errors/"+t;if(1<arguments.length){e+="?args[]="+encodeURIComponent(arguments[1]);for(var n=2;n<arguments.length;n++)e+="&args[]="+encodeURIComponent(arguments[n])}return"Minified React error #"+t+"; visit "+e+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function Dn(){}var Yt={d:{f:Dn,r:function(){throw Error(Sf(522))},D:Dn,C:Dn,L:Dn,m:Dn,X:Dn,S:Dn,M:Dn},p:0,findDOMNode:null},E1=Symbol.for("react.portal"),S1=Symbol.for("react.recoverable"),Ef=Symbol.for("react.optimistic_key");function w1(t,e,n){var a=3<arguments.length&&arguments[3]!==void 0?arguments[3]:null;return{$$typeof:E1,key:a==null?null:a===Ef?Ef:""+a,children:t,containerInfo:e,implementation:n}}var sl=R1.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;function Nu(t,e){if(t==="font")return"";if(typeof e=="string")return e==="use-credentials"?e:""}Vt.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=Yt;Vt.browser=function(t){return{$$typeof:S1,_reason:t}};Vt.createPortal=function(t,e){var n=2<arguments.length&&arguments[2]!==void 0?arguments[2]:null;if(!e||e.nodeType!==1&&e.nodeType!==9&&e.nodeType!==11)throw Error(Sf(299));return w1(t,e,null,n)};Vt.flushSync=function(t){var e=sl.T,n=Yt.p;try{if(sl.T=null,Yt.p=2,t)return t()}finally{sl.T=e,Yt.p=n,Yt.d.f()}};Vt.preconnect=function(t,e){typeof t=="string"&&(e?(e=e.crossOrigin,e=typeof e=="string"?e==="use-credentials"?e:"":void 0):e=null,Yt.d.C(t,e))};Vt.prefetchDNS=function(t){typeof t=="string"&&Yt.d.D(t)};Vt.preinit=function(t,e){if(typeof t=="string"&&e&&typeof e.as=="string"){var n=e.as,a=Nu(n,e.crossOrigin),o=typeof e.integrity=="string"?e.integrity:void 0,l=typeof e.fetchPriority=="string"?e.fetchPriority:void 0;n==="style"?Yt.d.S(t,typeof e.precedence=="string"?e.precedence:void 0,{crossOrigin:a,integrity:o,fetchPriority:l}):n==="script"&&Yt.d.X(t,{crossOrigin:a,integrity:o,fetchPriority:l,nonce:typeof e.nonce=="string"?e.nonce:void 0})}};Vt.preinitModule=function(t,e){if(typeof t=="string")if(typeof e=="object"&&e!==null){if(e.as==null||e.as==="script"){var n=Nu(e.as,e.crossOrigin);Yt.d.M(t,{crossOrigin:n,integrity:typeof e.integrity=="string"?e.integrity:void 0,nonce:typeof e.nonce=="string"?e.nonce:void 0,fetchPriority:typeof e.fetchPriority=="string"?e.fetchPriority:void 0})}}else e==null&&Yt.d.M(t)};Vt.preload=function(t,e){if(typeof t=="string"&&typeof e=="object"&&e!==null&&typeof e.as=="string"){var n=e.as,a=Nu(n,e.crossOrigin);Yt.d.L(t,n,{crossOrigin:a,integrity:typeof e.integrity=="string"?e.integrity:void 0,nonce:typeof e.nonce=="string"?e.nonce:void 0,type:typeof e.type=="string"?e.type:void 0,fetchPriority:typeof e.fetchPriority=="string"?e.fetchPriority:void 0,referrerPolicy:typeof e.referrerPolicy=="string"?e.referrerPolicy:void 0,imageSrcSet:typeof e.imageSrcSet=="string"?e.imageSrcSet:void 0,imageSizes:typeof e.imageSizes=="string"?e.imageSizes:void 0,media:typeof e.media=="string"?e.media:void 0})}};Vt.preloadModule=function(t,e){if(typeof t=="string")if(e){var n=Nu(e.as,e.crossOrigin);Yt.d.m(t,{as:typeof e.as=="string"&&e.as!=="script"?e.as:void 0,crossOrigin:n,integrity:typeof e.integrity=="string"?e.integrity:void 0,nonce:typeof e.nonce=="string"?e.nonce:void 0,fetchPriority:typeof e.fetchPriority=="string"?e.fetchPriority:void 0})}else Yt.d.m(t)};Vt.requestFormReset=function(t){Yt.d.r(t)};Vt.unstable_batchedUpdates=function(t,e){return t(e)};Vt.useFormState=function(t,e,n){return sl.H.useFormState(t,e,n)};Vt.useFormStatus=function(){return sl.H.useHostTransitionStatus()};Vt.version="19.3.1"});var Tf=Ge((Dx,Df)=>{"use strict";function Cf(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Cf)}catch(t){console.error(t)}}Cf(),Df.exports=wf()});var fg=Ge(di=>{"use strict";/**
 * @license React
 * react-dom-client.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Rt=Rf(),m0=At(),C1=Tf();function R(t){var e="https://react.dev/errors/"+t;if(1<arguments.length){e+="?args[]="+encodeURIComponent(arguments[1]);for(var n=2;n<arguments.length;n++)e+="&args[]="+encodeURIComponent(arguments[n])}return"Minified React error #"+t+"; visit "+e+" for the full message or use the non-minified dev environment for full errors and additional helpful warnings."}function f0(t){return!(!t||t.nodeType!==1&&t.nodeType!==9&&t.nodeType!==11)}function Il(t){for(var e=t,n=e;n&&!n.alternate;)e=n,(e.flags&4098)!==0&&(t=e.return),n=e.return;for(;e.return;)e=e.return;return e.tag===3?t:null}function p0(t){if(t.tag===13){var e=t.memoizedState;if(e===null&&(t=t.alternate,t!==null&&(e=t.memoizedState)),e!==null)return e.dehydrated}return null}function b0(t){if(t.tag===31){var e=t.memoizedState;if(e===null&&(t=t.alternate,t!==null&&(e=t.memoizedState)),e!==null)return e.dehydrated}return null}function Mf(t){if(Il(t)!==t)throw Error(R(188))}function D1(t){var e=t.alternate;if(!e){if(e=Il(t),e===null)throw Error(R(188));return e!==t?null:t}for(var n=t,a=e;;){var o=n.return;if(o===null)break;var l=o.alternate;if(l===null){if(a=o.return,a!==null){n=a;continue}break}if(o.child===l.child){for(l=o.child;l;){if(l===n)return Mf(o),t;if(l===a)return Mf(o),e;l=l.sibling}throw Error(R(188))}if(n.return!==a.return)n=o,a=l;else{for(var u=!1,r=o.child;r;){if(r===n){u=!0,n=o,a=l;break}if(r===a){u=!0,a=o,n=l;break}r=r.sibling}if(!u){for(r=l.child;r;){if(r===n){u=!0,n=l,a=o;break}if(r===a){u=!0,a=l,n=o;break}r=r.sibling}if(!u)throw Error(R(189))}}if(n.alternate!==a)throw Error(R(190))}if(n.tag!==3)throw Error(R(188));return n.stateNode.current===n?t:e}function h0(t){var e=t.tag;if(e===5||e===26||e===27||e===6)return t;for(t=t.child;t!==null;){if(e=h0(t),e!==null)return e;t=t.sibling}return null}function Wt(t,e,n,a,o,l){for(;t!==null;){if((t.tag===5||t.tag===27||t.tag===6)&&n(t,a,o,l)||(t.tag!==22||t.memoizedState===null)&&(e||t.tag!==5&&t.tag!==27)&&Wt(t.child,e,n,a,o,l))return!0;t=t.sibling}return!1}function Ta(t){for(t=t.return;t!==null;){if(t.tag===3||t.tag===5||t.tag===27)return t;t=t.return}return null}function Nf(t){var e=!1;for(t=t.return;t!==null&&(t.tag===4&&(e=!0),!(t.tag===3||t.tag===5||t.tag===27));)t=t.return;return e}function g0(t){var e=[null,null],n=Ta(t);return n===null||y0(e,t,n.child,{foundSelf:!1}),e}function y0(t,e,n,a){for(;n!==null;){if(n===e)a.foundSelf=!0;else if(n.tag===5||n.tag===27||n.tag===6){if(a.foundSelf)return t[1]=n,!0;t[0]=n}else if((n.tag!==22||n.memoizedState===null)&&y0(t,e,n.child,a))return!0;n=n.sibling}return!1}function xt(t){switch(t.tag){case 5:case 27:case 6:return t.stateNode;case 3:return t.stateNode.containerInfo;default:throw Error(R(559))}}var to=null,Uc=null;function T1(t,e,n){return t===n?!0:t===e?(to=t,!0):!1}function M1(t,e,n){return t===n?(Uc=t,!1):t===e?(Uc!==null&&(to=t),!0):!1}function Af(t){if(t===null)return null;do t=t===null?null:t.return;while(t&&t.tag!==5&&t.tag!==27&&t.tag!==3);return t||null}function Bc(t,e,n){for(var a=0,o=t;o;o=n(o))a++;o=0;for(var l=e;l;l=n(l))o++;for(;0<a-o;)t=n(t),a--;for(;0<o-a;)e=n(e),o--;for(;a--;){if(t===e||e!==null&&t===e.alternate)return t;t=n(t),e=n(e)}return null}var tt=Object.assign,N1=Symbol.for("react.element"),Au=Symbol.for("react.transitional.element"),yl=Symbol.for("react.portal"),eo=Symbol.for("react.fragment"),v0=Symbol.for("react.strict_mode"),jc=Symbol.for("react.profiler"),x0=Symbol.for("react.consumer"),Pe=Symbol.for("react.context"),Pd=Symbol.for("react.forward_ref"),qc=Symbol.for("react.suspense"),Gc=Symbol.for("react.suspense_list"),$d=Symbol.for("react.memo"),An=Symbol.for("react.lazy"),Vc=Symbol.for("react.activity"),A1=Symbol.for("react.legacy_hidden"),z1=Symbol.for("react.memo_cache_sentinel"),Xc=Symbol.for("react.view_transition"),O1=Symbol.for("react.recoverable"),zf=Symbol.iterator;function ml(t){return t===null||typeof t!="object"?null:(t=zf&&t[zf]||t["@@iterator"],typeof t=="function"?t:null)}var _1=Symbol.for("react.client.reference");function Yc(t){if(t==null)return null;if(typeof t=="function")return t.$$typeof===_1?null:t.displayName||t.name||null;if(typeof t=="string")return t;switch(t){case eo:return"Fragment";case jc:return"Profiler";case v0:return"StrictMode";case qc:return"Suspense";case Gc:return"SuspenseList";case Vc:return"Activity";case Xc:return"ViewTransition"}if(typeof t=="object")switch(t.$$typeof){case yl:return"Portal";case Pe:return t.displayName||"Context";case x0:return(t._context.displayName||"Context")+".Consumer";case Pd:var e=t.render;return t=t.displayName,t||(t=e.displayName||e.name||"",t=t!==""?"ForwardRef("+t+")":"ForwardRef"),t;case $d:return e=t.displayName||null,e!==null?e:Yc(t.type)||"Memo";case An:e=t._payload,t=t._init;try{return Yc(t(e))}catch{}}return null}var vl=Array.isArray,N=m0.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,k=C1.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE,pa={pending:!1,data:null,method:null,action:null},kc=[],no=-1;function tn(t){return{current:t}}function Ht(t){0>no||(t.current=kc[no],kc[no]=null,no--)}function lt(t,e){no++,kc[no]=t.current,t.current=e}var Je=tn(null),Ul=tn(null),qn=tn(null),hr=tn(null);function gr(t,e){switch(lt(qn,e),lt(Ul,t),lt(Je,null),e.nodeType){case 9:case 11:t=(t=e.documentElement)&&(t=t.namespaceURI)?Zp(t):0;break;default:if(t=e.tagName,e=e.namespaceURI)e=Zp(e),t=Xh(e,t);else switch(t){case"svg":t=1;break;case"math":t=2;break;default:t=0}}Ht(Je),lt(Je,t)}function So(){Ht(Je),Ht(Ul),Ht(qn)}function Zc(t){var e=t.memoizedState;e!==null&&(_o._currentValue=e.memoizedState,lt(hr,t)),e=Je.current;var n=Xh(e,t.type);e!==n&&(lt(Ul,t),lt(Je,n))}function yr(t){Ul.current===t&&(Ht(Je),Ht(Ul)),hr.current===t&&(Ht(hr),_o._currentValue=pa)}var lc,Of;function Mn(t){if(lc===void 0)try{throw Error()}catch(n){var e=n.stack.trim().match(/\n( *(at )?)/);lc=e&&e[1]||"",Of=-1<n.stack.indexOf(`
    at`)?" (<anonymous>)":-1<n.stack.indexOf("@")?"@unknown:0:0":""}return`
`+lc+t+Of}var uc=!1;function rc(t,e){if(!t||uc)return"";uc=!0;var n=Error.prepareStackTrace;Error.prepareStackTrace=void 0;try{var a={DetermineComponentFrameRoot:function(){try{if(e){var m=function(){throw Error()};if(Object.defineProperty(m.prototype,"props",{set:function(){throw Error()}}),typeof Reflect=="object"&&Reflect.construct){try{Reflect.construct(m,[])}catch(g){var d=g}Reflect.construct(t,[],m)}else{try{m.call()}catch(g){d=g}m=!1;try{var b=Object.getOwnPropertyDescriptor(t.prototype,"props");Object.defineProperty(t.prototype,"props",{configurable:!0,set:function(){throw Error()}}),m=!0,new t}finally{m&&(b!==void 0?Object.defineProperty(t.prototype,"props",b):delete t.prototype.props)}}}else{try{throw Error()}catch(g){d=g}(m=t())&&typeof m.catch=="function"&&m.catch(function(){})}}catch(g){if(g&&d&&typeof g.stack=="string")return[g.stack,d.stack]}return[null,null]}};a.DetermineComponentFrameRoot.displayName="DetermineComponentFrameRoot";var o=Object.getOwnPropertyDescriptor(a.DetermineComponentFrameRoot,"name");o&&o.configurable&&Object.defineProperty(a.DetermineComponentFrameRoot,"name",{value:"DetermineComponentFrameRoot"});var l=a.DetermineComponentFrameRoot(),u=l[0],r=l[1];if(u&&r){var i=u.split(`
`),c=r.split(`
`);for(o=a=0;a<i.length&&!i[a].includes("DetermineComponentFrameRoot");)a++;for(;o<c.length&&!c[o].includes("DetermineComponentFrameRoot");)o++;if(a===i.length||o===c.length)for(a=i.length-1,o=c.length-1;1<=a&&0<=o&&i[a]!==c[o];)o--;for(;1<=a&&0<=o;a--,o--)if(i[a]!==c[o]){if(a!==1||o!==1)do if(a--,o--,0>o||i[a]!==c[o]){var s=`
`+i[a].replace(" at new "," at ");return t.displayName&&s.includes("<anonymous>")&&(s=s.replace("<anonymous>",t.displayName)),s}while(1<=a&&0<=o);break}}}finally{uc=!1,Error.prepareStackTrace=n}return(n=t?t.displayName||t.name:"")?Mn(n):""}function L1(t,e){switch(t.tag){case 26:case 27:case 5:return Mn(t.type);case 16:return Mn("Lazy");case 13:return t.child!==e&&e!==null?Mn("Suspense Fallback"):Mn("Suspense");case 19:return Mn("SuspenseList");case 0:case 15:return rc(t.type,!1);case 11:return rc(t.type.render,!1);case 1:return rc(t.type,!0);case 31:return Mn("Activity");case 30:return Mn("ViewTransition");default:return""}}function _f(t){try{var e="",n=null;do e+=L1(t,n),n=t,t=t.return;while(t);return e}catch(a){return`
Error generating stack: `+a.message+`
`+a.stack}}var Fc=Object.prototype.hasOwnProperty,Kd=Rt.unstable_scheduleCallback,ic=Rt.unstable_cancelCallback,H1=Rt.unstable_shouldYield,U1=Rt.unstable_requestPaint,ce=Rt.unstable_now,B1=Rt.unstable_getCurrentPriorityLevel,R0=Rt.unstable_ImmediatePriority,E0=Rt.unstable_UserBlockingPriority,vr=Rt.unstable_NormalPriority,j1=Rt.unstable_LowPriority,S0=Rt.unstable_IdlePriority,q1=Rt.log,G1=Rt.unstable_setDisableYieldValue,Wl=null,de=null;function _n(t){if(typeof q1=="function"&&G1(t),de&&typeof de.setStrictMode=="function")try{de.setStrictMode(Wl,t)}catch{}}var se=Math.clz32?Math.clz32:Y1,V1=Math.log,X1=Math.LN2;function Y1(t){return t>>>=0,t===0?32:31-(V1(t)/X1|0)|0}var zu=256,Ou=262144,_u=4194304;function ca(t){var e=t&42;if(e!==0)return e;switch(t&-t){case 1:return 1;case 2:return 2;case 4:return 4;case 8:return 8;case 16:return 16;case 32:return 32;case 64:return 64;case 128:return 128;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:return t&-t;case 262144:case 524288:case 1048576:case 2097152:return t&3932160;case 4194304:case 8388608:case 16777216:case 33554432:return t&62914560;case 67108864:return 67108864;case 134217728:return 134217728;case 268435456:return 268435456;case 536870912:return 536870912;case 1073741824:return 0;default:return t}}function Zr(t,e,n){var a=t.pendingLanes;if(a===0)return 0;var o=0,l=t.suspendedLanes,u=t.pingedLanes;t=t.warmLanes;var r=a&134217727;return r!==0?(a=r&~l,a!==0?o=ca(a):(u&=r,u!==0?o=ca(u):n||(n=r&~t,n!==0&&(o=ca(n))))):(r=a&~l,r!==0?o=ca(r):u!==0?o=ca(u):n||(n=a&~t,n!==0&&(o=ca(n)))),o===0?0:e!==0&&e!==o&&(e&l)===0&&(l=o&-o,n=e&-e,l>=n||l===32&&(n&4194048)!==0)?e:o}function tu(t,e){return(t.pendingLanes&~(t.suspendedLanes&~t.pingedLanes)&e)===0}function w0(t,e){(e&8)!==0&&(e|=e&32);var n=t.entangledLanes;if(n!==0)for(t=t.entanglements,n&=e;0<n;){var a=31-se(n),o=1<<a;e|=t[a],n&=~o}return e}function k1(t,e){switch(t){case 1:case 2:case 4:case 8:case 64:return e+250;case 16:case 32:case 128:case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:return e+5e3;case 4194304:case 8388608:case 16777216:case 33554432:return-1;case 67108864:case 134217728:case 268435456:case 536870912:case 1073741824:return-1;default:return-1}}function C0(){var t=_u;return _u<<=1,(_u&62914560)===0&&(_u=4194304),t}function cc(t){for(var e=[],n=0;31>n;n++)e.push(t);return e}function eu(t,e){t.pendingLanes|=e,e!==268435456&&(t.suspendedLanes=0,t.pingedLanes=0,t.warmLanes=0)}function Z1(t,e,n,a,o,l){var u=t.pendingLanes;t.pendingLanes=n,t.suspendedLanes=0,t.pingedLanes=0,t.warmLanes=0,t.expiredLanes&=n,t.entangledLanes&=n,t.errorRecoveryDisabledLanes&=n,t.shellSuspendCounter=0;var r=t.entanglements,i=t.expirationTimes,c=t.hiddenUpdates;for(n=u&~n;0<n;){var s=31-se(n),m=1<<s;r[s]=0,i[s]=-1;var d=c[s];if(d!==null)for(c[s]=null,s=0;s<d.length;s++){var b=d[s];b!==null&&(b.lane&=-536870913)}n&=~m}a!==0&&D0(t,a,0),l!==0&&o===0&&t.tag!==0&&(t.suspendedLanes|=l&~(u&~e))}function D0(t,e,n){t.pendingLanes|=e,t.suspendedLanes&=~e;var a=31-se(e);t.entangledLanes|=e,t.entanglements[a]=t.entanglements[a]|1073741824|n&261930}function T0(t,e){var n=t.entangledLanes|=e;for(t=t.entanglements;n;){var a=31-se(n),o=1<<a;o&e|t[a]&e&&(t[a]|=e),n&=~o}}function M0(t,e){var n=e&-e;return n=(n&42)!==0?1:Qd(n),(n&(t.suspendedLanes|e))!==0?0:n}function Qd(t){switch(t){case 2:t=1;break;case 8:t=4;break;case 32:t=16;break;case 256:case 512:case 1024:case 2048:case 4096:case 8192:case 16384:case 32768:case 65536:case 131072:case 262144:case 524288:case 1048576:case 2097152:case 4194304:case 8388608:case 16777216:case 33554432:t=128;break;case 268435456:t=134217728;break;default:t=0}return t}function Jd(t){return t&=-t,2<t?8<t?(t&134217727)!==0?32:268435456:8:2}function N0(){var t=k.p;return t!==0?t:(t=window.event,t===void 0?32:dg(t.type))}function Lf(t,e){var n=k.p;try{return k.p=t,e()}finally{k.p=n}}var vn=Math.random().toString(36).slice(2),_t="__reactFiber$"+vn,te="__reactProps$"+vn,Uo="__reactContainer$"+vn,Hf="__reactEvents$"+vn,F1="__reactListeners$"+vn,P1="__reactHandles$"+vn,Uf="__reactResources$"+vn,nu="__reactMarker$"+vn,xr="__reactLoad$"+vn;function Fr(t){delete t[_t],delete t[te],delete t[F1],delete t[P1]}function ma(t){var e;if(e=t[_t])return e;for(var n=t.parentNode;n;){if(e=n[Uo]||n[_t]){if(n=e.alternate,e.child!==null||n!==null&&n.child!==null)for(t=Wp(t);t!==null;){if(n=t[_t])return n;t=Wp(t)}return e}t=n,n=t.parentNode}return null}function Bo(t){if(t=t[_t]||t[Uo]){var e=t.tag;if(e===5||e===6||e===13||e===31||e===26||e===27||e===3)return t}return null}function xl(t){var e=t.tag;if(e===5||e===26||e===27||e===6)return t.stateNode;throw Error(R(33))}function fo(t){var e=t[Uf];return e||(e=t[Uf]={hoistableStyles:new Map,hoistableScripts:new Map}),e}function Dt(t){t[nu]=!0}function A0(t){t[xr]=void 0}var z0=new Set,O0={};function Ma(t,e){wo(t,e),wo(t+"Capture",e)}function wo(t,e){for(O0[t]=e,t=0;t<e.length;t++)z0.add(e[t])}var $1=RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"),Bf={},jf={};function K1(t){return Fc.call(jf,t)?!0:Fc.call(Bf,t)?!1:$1.test(t)?jf[t]=!0:(Bf[t]=!0,!1)}var V=!1;function qf(){var t=V;return V=!1,t}function Ju(t,e,n){if(K1(e))if(n===null)t.removeAttribute(e);else{switch(typeof n){case"undefined":case"function":case"symbol":t.removeAttribute(e);return;case"boolean":var a=e.toLowerCase().slice(0,5);if(a!=="data-"&&a!=="aria-"){t.removeAttribute(e);return}}t.setAttribute(e,n)}}function Lu(t,e,n){if(n===null)t.removeAttribute(e);else{switch(typeof n){case"undefined":case"function":case"symbol":case"boolean":t.removeAttribute(e);return}t.setAttribute(e,n)}}function un(t,e,n,a){if(a===null)t.removeAttribute(n);else{switch(typeof a){case"undefined":case"function":case"symbol":case"boolean":t.removeAttribute(n);return}t.setAttributeNS(e,n,a)}}function le(t){switch(typeof t){case"bigint":case"boolean":case"number":case"string":case"undefined":return t;case"object":return t;default:return""}}function _0(t){var e=t.type;return(t=t.nodeName)&&t.toLowerCase()==="input"&&(e==="checkbox"||e==="radio")}function Q1(t,e,n){var a=Object.getOwnPropertyDescriptor(t.constructor.prototype,e);if(!t.hasOwnProperty(e)&&typeof a<"u"&&typeof a.get=="function"&&typeof a.set=="function"){var o=a.get,l=a.set;return Object.defineProperty(t,e,{configurable:!0,get:function(){return o.call(this)},set:function(u){n=""+u,l.call(this,u)}}),Object.defineProperty(t,e,{enumerable:a.enumerable}),{getValue:function(){return n},setValue:function(u){n=""+u},stopTracking:function(){t._valueTracker=null,delete t[e]}}}}function Pc(t){if(!t._valueTracker){var e=_0(t)?"checked":"value";t._valueTracker=Q1(t,e,""+t[e])}}function L0(t){if(!t)return!1;var e=t._valueTracker;if(!e)return!0;var n=e.getValue(),a="";return t&&(a=_0(t)?t.checked?"true":"false":t.value),t=a,t!==n?(e.setValue(t),!0):!1}var J1=/[\n"\\]/g;function Ce(t){return t.replace(J1,function(e){return"\\"+e.charCodeAt(0).toString(16)+" "})}function $c(t,e,n,a,o,l,u,r){t.name="",u!=null&&typeof u!="function"&&typeof u!="symbol"&&typeof u!="boolean"?t.type=u:t.removeAttribute("type"),e!=null?u==="number"?(e===0&&t.value===""||t.value!=e)&&(t.value=""+le(e)):t.value!==""+le(e)&&(t.value=""+le(e)):u!=="submit"&&u!=="reset"||t.removeAttribute("value"),e!=null?u==="number"&&t.value==e?dc(t,le(t.value)):dc(t,le(e)):n!=null?dc(t,le(n)):a!=null&&t.removeAttribute("value"),o==null&&l!=null&&(t.defaultChecked=!!l),o!=null&&(t.checked=o&&typeof o!="function"&&typeof o!="symbol"),r!=null&&typeof r!="function"&&typeof r!="symbol"&&typeof r!="boolean"?t.name=""+le(r):t.removeAttribute("name")}function H0(t,e,n,a,o,l,u,r){if(l!=null&&typeof l!="function"&&typeof l!="symbol"&&typeof l!="boolean"&&(t.type=l),e!=null||n!=null){if(!(l!=="submit"&&l!=="reset"||e!=null)){Pc(t);return}n=n!=null?""+le(n):"",e=e!=null?""+le(e):n,r||e===t.value||(t.value=e),t.defaultValue=e}a=a??o,a=typeof a!="function"&&typeof a!="symbol"&&!!a,t.checked=r?t.checked:!!a,t.defaultChecked=!!a,u!=null&&typeof u!="function"&&typeof u!="symbol"&&typeof u!="boolean"&&(t.name=u),Pc(t)}function dc(t,e){t.defaultValue!==""+e&&(t.defaultValue=""+e)}function po(t,e,n,a){if(t=t.options,e){e={};for(var o=0;o<n.length;o++)e["$"+n[o]]=!0;for(n=0;n<t.length;n++)o=e.hasOwnProperty("$"+t[n].value),t[n].selected!==o&&(t[n].selected=o),o&&a&&(t[n].defaultSelected=!0)}else{for(n=""+le(n),e=null,o=0;o<t.length;o++){if(t[o].value===n){t[o].selected=!0,a&&(t[o].defaultSelected=!0);return}e!==null||t[o].disabled||(e=t[o])}e!==null&&(e.selected=!0)}}function U0(t,e,n){if(e!=null&&(e=""+le(e),e!==t.value&&(t.value=e),n==null)){t.defaultValue!==e&&(t.defaultValue=e);return}t.defaultValue=n!=null?""+le(n):""}function B0(t,e,n,a){if(e==null){if(a!=null){if(n!=null)throw Error(R(92));if(vl(a)){if(1<a.length)throw Error(R(93));a=a[0]}n=a}n==null&&(n=""),e=n}n=le(e),t.defaultValue=n,a=t.textContent,a===n&&a!==""&&a!==null&&(t.value=a),Pc(t)}function Co(t,e){if(e){var n=t.firstChild;if(n&&n===t.lastChild&&n.nodeType===3){n.nodeValue=e;return}}t.textContent=e}var I1=new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));function Gf(t,e,n){var a=e.indexOf("--")===0;n==null||typeof n=="boolean"||n===""?a?t.setProperty(e,""):e==="float"?t.cssFloat="":t[e]="":a?t.setProperty(e,n):typeof n!="number"||n===0||I1.has(e)?e==="float"?t.cssFloat=n:t[e]=(""+n).trim():t[e]=n+"px"}function j0(t,e,n){if(e!=null&&typeof e!="object")throw Error(R(62));if(t=t.style,n!=null){for(var a in n)!n.hasOwnProperty(a)||e!=null&&e.hasOwnProperty(a)||(a.indexOf("--")===0?t.setProperty(a,""):a==="float"?t.cssFloat="":t[a]="",V=!0);for(var o in e)a=e[o],e.hasOwnProperty(o)&&n[o]!==a&&(Gf(t,o,a),V=!0)}else for(var l in e)e.hasOwnProperty(l)&&Gf(t,l,e[l])}function Id(t){if(t.indexOf("-")===-1)return!1;switch(t){case"annotation-xml":case"color-profile":case"font-face":case"font-face-src":case"font-face-uri":case"font-face-format":case"font-face-name":case"missing-glyph":return!1;default:return!0}}var W1=new Map([["acceptCharset","accept-charset"],["htmlFor","for"],["httpEquiv","http-equiv"],["crossOrigin","crossorigin"],["accentHeight","accent-height"],["alignmentBaseline","alignment-baseline"],["arabicForm","arabic-form"],["baselineShift","baseline-shift"],["capHeight","cap-height"],["clipPath","clip-path"],["clipRule","clip-rule"],["colorInterpolation","color-interpolation"],["colorInterpolationFilters","color-interpolation-filters"],["colorProfile","color-profile"],["colorRendering","color-rendering"],["dominantBaseline","dominant-baseline"],["enableBackground","enable-background"],["fillOpacity","fill-opacity"],["fillRule","fill-rule"],["floodColor","flood-color"],["floodOpacity","flood-opacity"],["fontFamily","font-family"],["fontSize","font-size"],["fontSizeAdjust","font-size-adjust"],["fontStretch","font-stretch"],["fontStyle","font-style"],["fontVariant","font-variant"],["fontWeight","font-weight"],["glyphName","glyph-name"],["glyphOrientationHorizontal","glyph-orientation-horizontal"],["glyphOrientationVertical","glyph-orientation-vertical"],["horizAdvX","horiz-adv-x"],["horizOriginX","horiz-origin-x"],["imageRendering","image-rendering"],["letterSpacing","letter-spacing"],["lightingColor","lighting-color"],["markerEnd","marker-end"],["markerMid","marker-mid"],["markerStart","marker-start"],["maskType","mask-type"],["overlinePosition","overline-position"],["overlineThickness","overline-thickness"],["paintOrder","paint-order"],["panose-1","panose-1"],["pointerEvents","pointer-events"],["renderingIntent","rendering-intent"],["shapeRendering","shape-rendering"],["stopColor","stop-color"],["stopOpacity","stop-opacity"],["strikethroughPosition","strikethrough-position"],["strikethroughThickness","strikethrough-thickness"],["strokeDasharray","stroke-dasharray"],["strokeDashoffset","stroke-dashoffset"],["strokeLinecap","stroke-linecap"],["strokeLinejoin","stroke-linejoin"],["strokeMiterlimit","stroke-miterlimit"],["strokeOpacity","stroke-opacity"],["strokeWidth","stroke-width"],["textAnchor","text-anchor"],["textDecoration","text-decoration"],["textRendering","text-rendering"],["transformOrigin","transform-origin"],["underlinePosition","underline-position"],["underlineThickness","underline-thickness"],["unicodeBidi","unicode-bidi"],["unicodeRange","unicode-range"],["unitsPerEm","units-per-em"],["vAlphabetic","v-alphabetic"],["vHanging","v-hanging"],["vIdeographic","v-ideographic"],["vMathematical","v-mathematical"],["vectorEffect","vector-effect"],["vertAdvY","vert-adv-y"],["vertOriginX","vert-origin-x"],["vertOriginY","vert-origin-y"],["wordSpacing","word-spacing"],["writingMode","writing-mode"],["xmlnsXlink","xmlns:xlink"],["xHeight","x-height"]]),t4=/^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;function Iu(t){return t4.test(""+t)?"javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')":t}function $e(){}var Kc=null;function Wd(t){return t=t.target||t.srcElement||window,t.correspondingUseElement&&(t=t.correspondingUseElement),t.nodeType===3?t.parentNode:t}var ao=null,bo=null;function Vf(t){var e=Bo(t);if(e&&(t=e.stateNode)){var n=t[te]||null;t:switch(t=e.stateNode,e.type){case"input":if($c(t,n.value,n.defaultValue,n.defaultValue,n.checked,n.defaultChecked,n.type,n.name),e=n.name,n.type==="radio"&&e!=null){for(n=t;n.parentNode;)n=n.parentNode;for(n=n.querySelectorAll('input[name="'+Ce(""+e)+'"][type="radio"]'),e=0;e<n.length;e++){var a=n[e];if(a!==t&&a.form===t.form){var o=a[te]||null;if(!o)throw Error(R(90));$c(a,o.value,o.defaultValue,o.defaultValue,o.checked,o.defaultChecked,o.type,o.name)}}for(e=0;e<n.length;e++)a=n[e],a.form===t.form&&L0(a)}break t;case"textarea":U0(t,n.value,n.defaultValue);break t;case"select":e=n.value,e!=null&&po(t,!!n.multiple,e,!1)}}}var sc=!1;function q0(t,e,n){if(sc)return t(e,n);sc=!0;try{var a=t(e);return a}finally{if(sc=!1,(ao!==null||bo!==null)&&(ui(),ao&&(e=ao,t=bo,bo=ao=null,Vf(e),t)))for(e=0;e<t.length;e++)Vf(t[e])}}function Bl(t,e){var n=t.stateNode;if(n===null)return null;var a=n[te]||null;if(a===null)return null;n=a[e];t:switch(e){case"onClick":case"onClickCapture":case"onDoubleClick":case"onDoubleClickCapture":case"onMouseDown":case"onMouseDownCapture":case"onMouseMove":case"onMouseMoveCapture":case"onMouseUp":case"onMouseUpCapture":case"onMouseEnter":(a=!a.disabled)||(t=t.type,a=!(t==="button"||t==="input"||t==="select"||t==="textarea")),t=!a;break t;default:t=!1}if(t)return null;if(n&&typeof n!="function")throw Error(R(231,e,typeof n));return n}var fn=!(typeof window>"u"||typeof window.document>"u"||typeof window.document.createElement>"u"),Qc=!1;if(fn)try{$a={},Object.defineProperty($a,"passive",{get:function(){Qc=!0}}),window.addEventListener("test",$a,$a),window.removeEventListener("test",$a,$a)}catch{Qc=!1}var $a,Ln=null,ts=null,Wu=null;function G0(){if(Wu)return Wu;var t,e=ts,n=e.length,a,o="value"in Ln?Ln.value:Ln.textContent,l=o.length;for(t=0;t<n&&e[t]===o[t];t++);var u=n-t;for(a=1;a<=u&&e[n-a]===o[l-a];a++);return Wu=o.slice(t,1<a?1-a:void 0)}function tr(t){var e=t.keyCode;return"charCode"in t?(t=t.charCode,t===0&&e===13&&(t=13)):t=e,t===10&&(t=13),32<=t||t===13?t:0}function Hu(){return!0}function Xf(){return!1}function Pt(t){function e(n,a,o,l,u){this._reactName=n,this._targetInst=o,this.type=a,this.nativeEvent=l,this.target=u,this.currentTarget=null;for(var r in t)t.hasOwnProperty(r)&&(n=t[r],this[r]=n?n(l):l[r]);return this.isDefaultPrevented=(l.defaultPrevented!=null?l.defaultPrevented:l.returnValue===!1)?Hu:Xf,this.isPropagationStopped=Xf,this}return tt(e.prototype,{preventDefault:function(){this.defaultPrevented=!0;var n=this.nativeEvent;n&&(n.preventDefault?n.preventDefault():typeof n.returnValue!="unknown"&&(n.returnValue=!1),this.isDefaultPrevented=Hu)},stopPropagation:function(){var n=this.nativeEvent;n&&(n.stopPropagation?n.stopPropagation():typeof n.cancelBubble!="unknown"&&(n.cancelBubble=!0),this.isPropagationStopped=Hu)},persist:function(){},isPersistent:Hu}),e}var ta={eventPhase:0,bubbles:0,cancelable:0,timeStamp:function(t){return t.timeStamp||Date.now()},defaultPrevented:0,isTrusted:0},Pr=Pt(ta),au=tt({},ta,{view:0,detail:0}),e4=Pt(au),mc,fc,fl,$r=tt({},au,{screenX:0,screenY:0,clientX:0,clientY:0,pageX:0,pageY:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,getModifierState:es,button:0,buttons:0,relatedTarget:function(t){return t.relatedTarget===void 0?t.fromElement===t.srcElement?t.toElement:t.fromElement:t.relatedTarget},movementX:function(t){return"movementX"in t?t.movementX:(t!==fl&&(fl&&t.type==="mousemove"?(mc=t.screenX-fl.screenX,fc=t.screenY-fl.screenY):fc=mc=0,fl=t),mc)},movementY:function(t){return"movementY"in t?t.movementY:fc}}),Yf=Pt($r),n4=tt({},$r,{dataTransfer:0}),a4=Pt(n4),o4=tt({},au,{relatedTarget:0}),pc=Pt(o4),l4=tt({},ta,{animationName:0,elapsedTime:0,pseudoElement:0}),u4=Pt(l4),r4=tt({},ta,{clipboardData:function(t){return"clipboardData"in t?t.clipboardData:window.clipboardData}}),i4=Pt(r4),c4=tt({},ta,{data:0}),kf=Pt(c4),d4={Esc:"Escape",Spacebar:" ",Left:"ArrowLeft",Up:"ArrowUp",Right:"ArrowRight",Down:"ArrowDown",Del:"Delete",Win:"OS",Menu:"ContextMenu",Apps:"ContextMenu",Scroll:"ScrollLock",MozPrintableKey:"Unidentified"},s4={8:"Backspace",9:"Tab",12:"Clear",13:"Enter",16:"Shift",17:"Control",18:"Alt",19:"Pause",20:"CapsLock",27:"Escape",32:" ",33:"PageUp",34:"PageDown",35:"End",36:"Home",37:"ArrowLeft",38:"ArrowUp",39:"ArrowRight",40:"ArrowDown",45:"Insert",46:"Delete",112:"F1",113:"F2",114:"F3",115:"F4",116:"F5",117:"F6",118:"F7",119:"F8",120:"F9",121:"F10",122:"F11",123:"F12",144:"NumLock",145:"ScrollLock",224:"Meta"},m4={Alt:"altKey",Control:"ctrlKey",Meta:"metaKey",Shift:"shiftKey"};function f4(t){var e=this.nativeEvent;return e.getModifierState?e.getModifierState(t):(t=m4[t])?!!e[t]:!1}function es(){return f4}var p4=tt({},au,{key:function(t){if(t.key){var e=d4[t.key]||t.key;if(e!=="Unidentified")return e}return t.type==="keypress"?(t=tr(t),t===13?"Enter":String.fromCharCode(t)):t.type==="keydown"||t.type==="keyup"?s4[t.keyCode]||"Unidentified":""},code:0,location:0,ctrlKey:0,shiftKey:0,altKey:0,metaKey:0,repeat:0,locale:0,getModifierState:es,charCode:function(t){return t.type==="keypress"?tr(t):0},keyCode:function(t){return t.type==="keydown"||t.type==="keyup"?t.keyCode:0},which:function(t){return t.type==="keypress"?tr(t):t.type==="keydown"||t.type==="keyup"?t.keyCode:0}}),b4=Pt(p4),h4=tt({},$r,{pointerId:0,width:0,height:0,pressure:0,tangentialPressure:0,tiltX:0,tiltY:0,twist:0,pointerType:0,isPrimary:0}),Zf=Pt(h4),g4=tt({},ta,{submitter:0}),y4=Pt(g4),v4=tt({},au,{touches:0,targetTouches:0,changedTouches:0,altKey:0,metaKey:0,ctrlKey:0,shiftKey:0,getModifierState:es}),x4=Pt(v4),R4=tt({},ta,{propertyName:0,elapsedTime:0,pseudoElement:0}),E4=Pt(R4),S4=tt({},$r,{deltaX:function(t){return"deltaX"in t?t.deltaX:"wheelDeltaX"in t?-t.wheelDeltaX:0},deltaY:function(t){return"deltaY"in t?t.deltaY:"wheelDeltaY"in t?-t.wheelDeltaY:"wheelDelta"in t?-t.wheelDelta:0},deltaZ:0,deltaMode:0}),w4=Pt(S4),C4=tt({},ta,{newState:0,oldState:0,source:0}),D4=Pt(C4),T4=[9,13,27,32],ns=fn&&"CompositionEvent"in window,Sl=null;fn&&"documentMode"in document&&(Sl=document.documentMode);var M4=fn&&"TextEvent"in window&&!Sl,V0=fn&&(!ns||Sl&&8<Sl&&11>=Sl),Ff=" ",Pf=!1;function X0(t,e){switch(t){case"keyup":return T4.indexOf(e.keyCode)!==-1;case"keydown":return e.keyCode!==229;case"keypress":case"mousedown":case"focusout":return!0;default:return!1}}function Y0(t){return t=t.detail,typeof t=="object"&&"data"in t?t.data:null}var oo=!1;function N4(t,e){switch(t){case"compositionend":return Y0(e);case"keypress":return e.which!==32?null:(Pf=!0,Ff);case"textInput":return t=e.data,t===Ff&&Pf?null:t;default:return null}}function A4(t,e){if(oo)return t==="compositionend"||!ns&&X0(t,e)?(t=G0(),Wu=ts=Ln=null,oo=!1,t):null;switch(t){case"paste":return null;case"keypress":if(!(e.ctrlKey||e.altKey||e.metaKey)||e.ctrlKey&&e.altKey){if(e.char&&1<e.char.length)return e.char;if(e.which)return String.fromCharCode(e.which)}return null;case"compositionend":return V0&&e.locale!=="ko"?null:e.data;default:return null}}var z4={color:!0,date:!0,datetime:!0,"datetime-local":!0,email:!0,month:!0,number:!0,password:!0,range:!0,search:!0,tel:!0,text:!0,time:!0,url:!0,week:!0};function $f(t){var e=t&&t.nodeName&&t.nodeName.toLowerCase();return e==="input"?!!z4[t.type]:e==="textarea"}function k0(t,e,n,a){ao?bo?bo.push(a):bo=[a]:ao=a,e=Xr(e,"onChange"),0<e.length&&(n=new Pr("onChange","change",null,n,a),t.push({event:n,listeners:e}))}var wl=null,jl=null;function O4(t){qh(t,0)}function Kr(t){var e=xl(t);if(L0(e))return t}function Kf(t,e){if(t==="change")return e}var Z0=!1;fn&&(fn?(Bu="oninput"in document,Bu||(bc=document.createElement("div"),bc.setAttribute("oninput","return;"),Bu=typeof bc.oninput=="function"),Uu=Bu):Uu=!1,Z0=Uu&&(!document.documentMode||9<document.documentMode));var Uu,Bu,bc;function Qf(){wl&&(wl.detachEvent("onpropertychange",F0),jl=wl=null)}function F0(t){if(t.propertyName==="value"&&Kr(jl)){var e=[];k0(e,jl,t,Wd(t)),q0(O4,e)}}function _4(t,e,n){t==="focusin"?(Qf(),wl=e,jl=n,wl.attachEvent("onpropertychange",F0)):t==="focusout"&&Qf()}function L4(t){if(t==="selectionchange"||t==="keyup"||t==="keydown")return Kr(jl)}function H4(t,e){if(t==="click")return Kr(e)}function U4(t,e){if(t==="input"||t==="change")return Kr(e)}function B4(t,e){return t===e&&(t!==0||1/t===1/e)||t!==t&&e!==e}var fe=typeof Object.is=="function"?Object.is:B4;function ql(t,e){if(fe(t,e))return!0;if(typeof t!="object"||t===null||typeof e!="object"||e===null)return!1;var n=Object.keys(t),a=Object.keys(e);if(n.length!==a.length)return!1;for(a=0;a<n.length;a++){var o=n[a];if(!Fc.call(e,o)||!fe(t[o],e[o]))return!1}return!0}function Jc(t){if(t=t||(typeof document<"u"?document:void 0),typeof t>"u")return null;try{return t.activeElement||t.body}catch{return t.body}}function Jf(t){for(;t&&t.firstChild;)t=t.firstChild;return t}function If(t,e){var n=Jf(t);t=0;for(var a;n;){if(n.nodeType===3){if(a=t+n.textContent.length,t<=e&&a>=e)return{node:n,offset:e-t};t=a}t:{for(;n;){if(n.nextSibling){n=n.nextSibling;break t}n=n.parentNode}n=void 0}n=Jf(n)}}function P0(t,e){return t&&e?t===e?!0:t&&t.nodeType===3?!1:e&&e.nodeType===3?P0(t,e.parentNode):"contains"in t?t.contains(e):t.compareDocumentPosition?!!(t.compareDocumentPosition(e)&16):!1:!1}function $0(t){t=t!=null&&t.ownerDocument!=null&&t.ownerDocument.defaultView!=null?t.ownerDocument.defaultView:window;for(var e=Jc(t.document);e instanceof t.HTMLIFrameElement;){try{var n=typeof e.contentWindow.location.href=="string"}catch{n=!1}if(n)t=e.contentWindow;else break;e=Jc(t.document)}return e}function as(t){var e=t&&t.nodeName&&t.nodeName.toLowerCase();return e&&(e==="input"&&(t.type==="text"||t.type==="search"||t.type==="tel"||t.type==="url"||t.type==="password")||e==="textarea"||t.contentEditable==="true")}var j4=fn&&"documentMode"in document&&11>=document.documentMode,lo=null,Ic=null,Cl=null,Wc=!1;function Wf(t,e,n){var a=n.window===n?n.document:n.nodeType===9?n:n.ownerDocument;Wc||lo==null||lo!==Jc(a)||(a=lo,"selectionStart"in a&&as(a)?a={start:a.selectionStart,end:a.selectionEnd}:(a=(a.ownerDocument&&a.ownerDocument.defaultView||window).getSelection(),a={anchorNode:a.anchorNode,anchorOffset:a.anchorOffset,focusNode:a.focusNode,focusOffset:a.focusOffset}),Cl&&ql(Cl,a)||(Cl=a,a=Xr(Ic,"onSelect"),0<a.length&&(e=new Pr("onSelect","select",null,e,n),t.push({event:e,listeners:a}),e.target=lo)))}function ra(t,e){var n={};return n[t.toLowerCase()]=e.toLowerCase(),n["Webkit"+t]="webkit"+e,n["Moz"+t]="moz"+e,n}var uo={animationend:ra("Animation","AnimationEnd"),animationiteration:ra("Animation","AnimationIteration"),animationstart:ra("Animation","AnimationStart"),transitionrun:ra("Transition","TransitionRun"),transitionstart:ra("Transition","TransitionStart"),transitioncancel:ra("Transition","TransitionCancel"),transitionend:ra("Transition","TransitionEnd")},hc={},K0={};fn&&(K0=document.createElement("div").style,"AnimationEvent"in window||(delete uo.animationend.animation,delete uo.animationiteration.animation,delete uo.animationstart.animation),"TransitionEvent"in window||delete uo.transitionend.transition);function Na(t){if(hc[t])return hc[t];if(!uo[t])return t;var e=uo[t],n;for(n in e)if(e.hasOwnProperty(n)&&n in K0)return hc[t]=e[n];return t}var Q0=Na("animationend"),J0=Na("animationiteration"),I0=Na("animationstart"),q4=Na("transitionrun"),G4=Na("transitionstart"),V4=Na("transitioncancel"),W0=Na("transitionend"),tb=new Map,td="abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");td.push("scrollEnd");function je(t,e){tb.set(t,e),Ma(e,[t])}var X4=0;function pn(t,e){if(t.name!=null&&t.name!=="auto")return t.name;if(e.autoName!==null)return e.autoName;t=Be.identifierPrefix;var n=X4++;return t="_"+t+"t_"+n.toString(32)+"_",e.autoName=t}function tp(t){if(t==null||typeof t=="string")return t;var e=null,n=Eo;if(n!==null)for(var a=0;a<n.length;a++){var o=t[n[a]];if(o!=null){if(o==="none")return"none";e=e==null?o:e+(" "+o)}}return e??t.default}function xn(t,e){return t=tp(t),e=tp(e),e==null?t==="auto"?null:t:e==="auto"?null:e}var Rr=typeof reportError=="function"?reportError:function(t){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var e=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof t=="object"&&t!==null&&typeof t.message=="string"?String(t.message):String(t),error:t});if(!window.dispatchEvent(e))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",t);return}console.error(t)},Ee=[],ro=0,os=0;function Qr(){for(var t=ro,e=os=ro=0;e<t;){var n=Ee[e];Ee[e++]=null;var a=Ee[e];Ee[e++]=null;var o=Ee[e];Ee[e++]=null;var l=Ee[e];if(Ee[e++]=null,a!==null&&o!==null){var u=a.pending;u===null?o.next=o:(o.next=u.next,u.next=o),a.pending=o}l!==0&&eb(n,o,l)}}function Jr(t,e,n,a){Ee[ro++]=t,Ee[ro++]=e,Ee[ro++]=n,Ee[ro++]=a,os|=a,t.lanes|=a,t=t.alternate,t!==null&&(t.lanes|=a)}function ls(t,e,n,a){return Jr(t,e,n,a),Er(t)}function Aa(t,e){return Jr(t,null,null,e),Er(t)}function eb(t,e,n){t.lanes|=n;var a=t.alternate;a!==null&&(a.lanes|=n);for(var o=!1,l=t.return;l!==null;)l.childLanes|=n,a=l.alternate,a!==null&&(a.childLanes|=n),l.tag===22&&(t=l.stateNode,t===null||t._visibility&1||(o=!0)),t=l,l=l.return;return t.tag===3?(l=t.stateNode,o&&e!==null&&(o=31-se(n),t=l.hiddenUpdates,a=t[o],a===null?t[o]=[e]:a.push(e),e.lane=n|536870912),l):null}function Er(t){if(50<Hl)throw Hl=0,dr=null,Error(R(185));for(var e=t.return;e!==null;)t=e,e=t.return;return t.tag===3?t.stateNode:null}var io={};function Y4(t,e,n,a){this.tag=t,this.key=n,this.sibling=this.child=this.return=this.stateNode=this.type=this.elementType=null,this.index=0,this.refCleanup=this.ref=null,this.pendingProps=e,this.dependencies=this.memoizedState=this.updateQueue=this.memoizedProps=null,this.mode=a,this.subtreeFlags=this.flags=0,this.deletions=null,this.childLanes=this.lanes=0,this.alternate=null}function Jt(t,e,n,a){return new Y4(t,e,n,a)}function us(t){return t=t.prototype,!(!t||!t.isReactComponent)}function sn(t,e){var n=t.alternate;return n===null?(n=Jt(t.tag,e,t.key,t.mode),n.elementType=t.elementType,n.type=t.type,n.stateNode=t.stateNode,n.alternate=t,t.alternate=n):(n.pendingProps=e,n.type=t.type,n.flags=0,n.subtreeFlags=0,n.deletions=null),n.flags=t.flags&1206910976,n.childLanes=t.childLanes,n.lanes=t.lanes,n.child=t.child,n.memoizedProps=t.memoizedProps,n.memoizedState=t.memoizedState,n.updateQueue=t.updateQueue,e=t.dependencies,n.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext},n.sibling=t.sibling,n.index=t.index,n.ref=t.ref,n.refCleanup=t.refCleanup,n}function nb(t,e){t.flags&=1206910978;var n=t.alternate;return n===null?(t.childLanes=0,t.lanes=e,t.child=null,t.subtreeFlags=0,t.memoizedProps=null,t.memoizedState=null,t.updateQueue=null,t.dependencies=null,t.stateNode=null):(t.childLanes=n.childLanes,t.lanes=n.lanes,t.child=n.child,t.subtreeFlags=0,t.deletions=null,t.memoizedProps=n.memoizedProps,t.memoizedState=n.memoizedState,t.updateQueue=n.updateQueue,t.type=n.type,e=n.dependencies,t.dependencies=e===null?null:{lanes:e.lanes,firstContext:e.firstContext}),t}function er(t,e,n,a,o,l){var u=0;if(a=t,typeof a=="function")us(a)&&(u=1);else if(typeof a=="string")u=b3(t,n,Je.current)?26:t==="html"||t==="head"||t==="body"?27:5;else t:switch(a){case Vc:return t=Jt(31,n,e,o),t.elementType=Vc,t.lanes=l,t;case eo:return ba(n.children,o,l,e);case v0:u=8,o|=24;break;case jc:return t=Jt(12,n,e,o|2),t.elementType=jc,t.lanes=l,t;case qc:return t=Jt(13,n,e,o),t.elementType=qc,t.lanes=l,t;case Gc:return t=Jt(19,n,e,o),t.elementType=Gc,t.lanes=l,t;case A1:case Xc:return t=o|32,t=Jt(30,n,e,t),t.elementType=Xc,t.lanes=l,t.stateNode={autoName:null,paired:null,clones:null,ref:null},t;default:if(typeof a=="object"&&a!==null)switch(a.$$typeof){case Pe:u=10;break t;case x0:u=9;break t;case Pd:u=11;break t;case $d:u=14;break t;case An:u=16,a=null;break t}u=29,n=Error(R(130,t===null?"null":typeof t,"")),a=null}return e=Jt(u,n,e,o),e.elementType=t,e.type=a,e.lanes=l,e}function ba(t,e,n,a){return t=Jt(7,t,a,e),t.lanes=n,t}function gc(t,e,n){return t=Jt(6,t,null,e),t.lanes=n,t}function ab(t){var e=Jt(18,null,null,0);return e.stateNode=t,e}function yc(t,e,n){return e=Jt(4,t.children!==null?t.children:[],t.key,e),e.lanes=n,e.stateNode={containerInfo:t.containerInfo,pendingChildren:null,implementation:t.implementation},e}var ep=new WeakMap;function De(t,e){if(typeof t=="object"&&t!==null){var n=ep.get(t);return n!==void 0?n:(e={value:t,source:e,stack:_f(e)},ep.set(t,e),e)}return{value:t,source:e,stack:_f(e)}}var co=[],so=0,Sr=null,Gl=0,Se=[],we=0,Kn=null,Ke=1,Qe="";function cn(t,e){co[so++]=Gl,co[so++]=Sr,Sr=t,Gl=e}function ob(t,e,n){Se[we++]=Ke,Se[we++]=Qe,Se[we++]=Kn,Kn=t;var a=Ke;t=Qe;var o=32-se(a)-1;a&=~(1<<o),n+=1;var l=32-se(e)+o;if(30<l){var u=o-o%5;l=(a&(1<<u)-1).toString(32),a>>=u,o-=u,Ke=1<<32-se(e)+o|n<<o|a,Qe=l+t}else Ke=1<<l|n<<o|a,Qe=t}function Ir(t){t.return!==null&&(cn(t,1),ob(t,1,0))}function rs(t){for(;t===Sr;)Sr=co[--so],co[so]=null,Gl=co[--so],co[so]=null;for(;t===Kn;)Kn=Se[--we],Se[we]=null,Qe=Se[--we],Se[we]=null,Ke=Se[--we],Se[we]=null}function lb(t,e){Se[we++]=Ke,Se[we++]=Qe,Se[we++]=Kn,Ke=e.id,Qe=e.overflow,Kn=t}var Tt=null,ot=null,_=!1,Gn=null,Te=!1,ed=Error(R(519));function Qn(t){var e=Error(R(418,1<arguments.length&&arguments[1]!==void 0&&arguments[1]?"text":"HTML",""));throw Vl(De(e,t)),ed}function np(t){var e=t.stateNode,n=t.type,a=t.memoizedProps;switch(e[_t]=t,e[te]=a,n){case"dialog":L("cancel",e),L("close",e);break;case"iframe":case"object":case"embed":L("load",e);break;case"video":case"audio":for(n=0;n<Zl.length;n++)L(Zl[n],e);break;case"source":L("error",e);break;case"img":case"image":case"link":L("error",e),L("load",e);break;case"details":L("toggle",e);break;case"input":L("invalid",e),H0(e,a.value,a.defaultValue,a.checked,a.defaultChecked,a.type,a.name,!0);break;case"select":L("invalid",e);break;case"textarea":L("invalid",e),B0(e,a.value,a.defaultValue,a.children)}n=a.children,typeof n!="string"&&typeof n!="number"&&typeof n!="bigint"||e.textContent===""+n||a.suppressHydrationWarning===!0||Vh(e.textContent,n)?(a.popover!=null&&(L("beforetoggle",e),L("toggle",e)),a.onScroll!=null&&L("scroll",e),a.onScrollEnd!=null&&L("scrollend",e),a.onClick!=null&&(e.onclick=$e),e=!0):e=!1,e||Qn(t,!0)}function wr(t){for(Tt=t.return;Tt;)switch(Tt.tag){case 5:case 31:case 13:Te=!1;return;case 27:case 3:Te=!0;return;default:Tt=Tt.return}}function Ka(t){if(t!==Tt)return!1;if(!_)return wr(t),_=!0,!1;var e=t.tag,n;if((n=e!==3&&e!==27)&&((n=e===5)&&(n=t.type,n=!(n!=="form"&&n!=="button")||qd(t.type,t.memoizedProps)),n=!n),n&&ot&&Qn(t),wr(t),e===13){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(R(317));ot=Ip(t)}else if(e===31){if(t=t.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(R(317));ot=Ip(t)}else e===27?(e=ot,ea(t.type)?(t=Yd,Yd=null,ot=t):ot=e):ot=Tt?Me(t.stateNode.nextSibling):null;return!0}function va(){ot=Tt=null,_=!1}function vc(){var t=Gn;return t!==null&&(Kt===null?Kt=t:Kt.push.apply(Kt,t),Gn=null),t}function Vl(t){Gn===null?Gn=[t]:Gn.push(t)}var nd=tn(null),za=null,dn=null;function Hn(t,e,n){lt(nd,e._currentValue),e._currentValue=n}function mn(t){t._currentValue=nd.current,Ht(nd)}function nr(t,e,n){for(;t!==null;){var a=t.alternate;if((t.childLanes&e)!==e?(t.childLanes|=e,a!==null&&(a.childLanes|=e)):a!==null&&(a.childLanes&e)!==e&&(a.childLanes|=e),t===n)break;t=t.return}}function ad(t,e,n,a){var o=t.child;for(o!==null&&(o.return=t);o!==null;){var l=o.dependencies;if(l!==null){var u=o.child;l=l.firstContext;t:for(;l!==null;){var r=l;l=o;for(var i=0;i<e.length;i++)if(r.context===e[i]){l.lanes|=n,r=l.alternate,r!==null&&(r.lanes|=n),nr(l.return,n,t),a||(u=null);break t}l=r.next}}else if(o.tag===18){if(u=o.return,u===null)throw Error(R(341));u.lanes|=n,l=u.alternate,l!==null&&(l.lanes|=n),nr(u,n,t),u=null}else o.tag===13&&o.memoizedState!==null&&o.memoizedState.dehydrated===null?(o.lanes|=n,u=o.alternate,u!==null&&(u.lanes|=n),nr(o.return,n,t),u=o.child,u=u!==null?u.sibling:null):u=o.child;if(u!==null)u.return=o;else for(u=o;u!==null;){if(u===t){u=null;break}if(o=u.sibling,o!==null){o.return=u.return,u=o;break}u=u.return}o=u}}function xa(t,e,n,a){t=null;for(var o=e,l=!1;o!==null;){if(!l){if((o.flags&524288)!==0)l=!0;else if((o.flags&262144)!==0)break}if(o.tag===10){var u=o.alternate;if(u===null)throw Error(R(387));if(u=u.memoizedProps,u!==null){var r=o.type;fe(o.pendingProps.value,u.value)||(t!==null?t.push(r):t=[r])}}else if(o===hr.current){if(u=o.alternate,u===null)throw Error(R(387));u.memoizedState.memoizedState!==o.memoizedState.memoizedState&&(t!==null?t.push(_o):t=[_o])}o=o.return}return t!==null&&ad(e,t,n,a),e.flags|=262144,t!==null}function Cr(t){for(t=t.firstContext;t!==null;){if(!fe(t.context._currentValue,t.memoizedValue))return!0;t=t.next}return!1}function Ra(t){za=t,dn=null,t=t.dependencies,t!==null&&(t.firstContext=null)}function Lt(t){return ub(za,t)}function ju(t,e){return za===null&&Ra(t),ub(t,e)}function ub(t,e){var n=e._currentValue;if(e={context:e,memoizedValue:n,next:null},dn===null){if(t===null)throw Error(R(308));dn=e,t.dependencies={lanes:0,firstContext:e},t.flags|=524288}else dn=dn.next=e;return n}var k4=typeof AbortController<"u"?AbortController:function(){var t=[],e=this.signal={aborted:!1,addEventListener:function(n,a){t.push(a)}};this.abort=function(){e.aborted=!0,t.forEach(function(n){return n()})}},Z4=Rt.unstable_scheduleCallback,F4=Rt.unstable_NormalPriority,ht={$$typeof:Pe,Consumer:null,Provider:null,_currentValue:null,_currentValue2:null,_threadCount:0};function is(){return{controller:new k4,data:new Map,refCount:0}}function ou(t){t.refCount--,t.refCount===0&&Z4(F4,function(){t.controller.abort()})}function ap(t,e){if((t.pendingLanes&4194048)!==0){var n=t.transitionTypes;for(n===null&&(n=t.transitionTypes=[]),t=0;t<e.length;t++){var a=e[t];n.indexOf(a)===-1&&n.push(a)}}}var Rl=null;function P4(t){var e=t.transitionTypes;return t.transitionTypes=null,e}var Dl=null,od=0,Ea=0,ho=null;function $4(t,e){if(Dl===null){var n=Dl=[];od=0,Ea=Us(),ho={status:"pending",value:void 0,then:function(a){n.push(a)}}}return od++,e.then(op,op),e}function op(){if(--od===0&&(Rl=null,Dl!==null)){ho!==null&&(ho.status="fulfilled");var t=Dl;Dl=null,Ea=0,ho=null;for(var e=0;e<t.length;e++)(0,t[e])()}}function K4(t,e){var n=[],a={status:"pending",value:null,reason:null,then:function(o){n.push(o)}};return t.then(function(){a.status="fulfilled",a.value=e;for(var o=0;o<n.length;o++)(0,n[o])(e)},function(o){for(a.status="rejected",a.reason=o,o=0;o<n.length;o++)(0,n[o])(void 0)}),a}var lp=N.S;N.S=function(t,e){if(wh=ce(),typeof e=="object"&&e!==null&&typeof e.then=="function"&&$4(t,e),Rl!==null)for(var n=Ao;n!==null;)ap(n,Rl),n=n.next;if(n=t.types,n!==null){for(var a=Ao;a!==null;)ap(a,n),a=a.next;if(Ea!==0){a=Rl,a===null&&(a=Rl=[]);for(var o=0;o<n.length;o++){var l=n[o];a.indexOf(l)===-1&&a.push(l)}}}lp!==null&&lp(t,e)};var ha=tn(null);function cs(){var t=ha.current;return t!==null?t:W.pooledCache}function ar(t,e){e===null?lt(ha,ha.current):lt(ha,e.pool)}function rb(){var t=cs();return t===null?null:{parent:ht._currentValue,pool:t}}var jo=Error(R(460)),ds=Error(R(474)),Wr=Error(R(542)),Dr={then:function(){}};function up(t){return t=t.status,t==="fulfilled"||t==="rejected"}function ib(t,e,n){switch(n=t[n],n===void 0?t.push(e):n!==e&&(e.then($e,$e),e=n),e.status){case"fulfilled":return e.value;case"rejected":throw t=e.reason,ip(t),t===void 0&&!("reason"in e)?Error(R(600)):t;default:if(typeof e.status=="string")e.then($e,$e);else{if(t=W,t!==null&&100<t.shellSuspendCounter)throw Error(R(482));t=e,t.status="pending",t.then(function(a){if(e.status==="pending"){var o=e;o.status="fulfilled",o.value=a}},function(a){if(e.status==="pending"){var o=e;o.status="rejected",o.reason=a}})}switch(e.status){case"fulfilled":return e.value;case"rejected":throw t=e.reason,ip(t),t}throw ga=e,jo}}function da(t){try{var e=t._init;return e(t._payload)}catch(n){throw n!==null&&typeof n=="object"&&typeof n.then=="function"?(ga=n,jo):n}}var ga=null;function rp(){if(ga===null)throw Error(R(459));var t=ga;return ga=null,t}function ip(t){if(t===jo||t===Wr)throw Error(R(483))}var go=null,Xl=0;function qu(t){var e=Xl;return Xl+=1,go===null&&(go=[]),ib(go,t,e)}function Tn(t,e){e=e.props.ref,t.ref=e!==void 0?e:null}function Gu(t,e){throw e.$$typeof===N1?Error(R(525)):(t=Object.prototype.toString.call(e),Error(R(31,t==="[object Object]"?"object with keys {"+Object.keys(e).join(", ")+"}":t)))}function cb(t){function e(f,p){if(t){var h=f.deletions;h===null?(f.deletions=[p],f.flags|=16):h.push(p)}}function n(f,p){if(!t)return null;for(;p!==null;)e(f,p),p=p.sibling;return null}function a(f){for(var p=new Map;f!==null;)f.key===null?p.set(f.index,f):p.set(f.key,f),f=f.sibling;return p}function o(f,p){return f=sn(f,p),f.index=0,f.sibling=null,f}function l(f,p,h){return f.index=h,t?(h=f.alternate,h!==null?(h=h.index,h<p?(f.flags|=2,p):h):(f.flags|=134217730,p)):(f.flags|=1048576,p)}function u(f){return t&&f.alternate===null&&(f.flags|=134217730),f}function r(f,p,h,y){return p===null||p.tag!==6?(p=gc(h,f.mode,y),p.return=f,p):(p=o(p,h),p.return=f,p)}function i(f,p,h,y){var S=h.type;return S===eo?(f=s(f,p,h.props.children,y,h.key),Tn(f,h),f):p!==null&&(p.elementType===S||typeof S=="object"&&S!==null&&S.$$typeof===An&&da(S)===p.type)?(p=o(p,h.props),Tn(p,h),p.return=f,p):(p=er(h.type,h.key,h.props,null,f.mode,y),Tn(p,h),p.return=f,p)}function c(f,p,h,y){return p===null||p.tag!==4||p.stateNode.containerInfo!==h.containerInfo||p.stateNode.implementation!==h.implementation?(p=yc(h,f.mode,y),p.return=f,p):(p=o(p,h.children||[]),p.return=f,p)}function s(f,p,h,y,S){return p===null||p.tag!==7?(p=ba(h,f.mode,y,S),p.return=f,p):(p=o(p,h),p.return=f,p)}function m(f,p,h){if(typeof p=="string"&&p!==""||typeof p=="number"||typeof p=="bigint")return p=gc(""+p,f.mode,h),p.return=f,p;if(typeof p=="object"&&p!==null){switch(p.$$typeof){case Au:return h=er(p.type,p.key,p.props,null,f.mode,h),Tn(h,p),h.return=f,h;case yl:return p=yc(p,f.mode,h),p.return=f,p;case An:return p=da(p),m(f,p,h)}if(vl(p)||ml(p))return p=ba(p,f.mode,h,null),p.return=f,p;if(typeof p.then=="function")return m(f,qu(p),h);if(p.$$typeof===Pe)return m(f,ju(f,p),h);Gu(f,p)}return null}function d(f,p,h,y){var S=p!==null?p.key:null;if(typeof h=="string"&&h!==""||typeof h=="number"||typeof h=="bigint")return S!==null?null:r(f,p,""+h,y);if(typeof h=="object"&&h!==null){switch(h.$$typeof){case Au:return h.key===S?i(f,p,h,y):null;case yl:return h.key===S?c(f,p,h,y):null;case An:return h=da(h),d(f,p,h,y)}if(vl(h)||ml(h))return S!==null?null:s(f,p,h,y,null);if(typeof h.then=="function")return d(f,p,qu(h),y);if(h.$$typeof===Pe)return d(f,p,ju(f,h),y);Gu(f,h)}return null}function b(f,p,h,y,S){if(typeof y=="string"&&y!==""||typeof y=="number"||typeof y=="bigint")return f=f.get(h)||null,r(p,f,""+y,S);if(typeof y=="object"&&y!==null){switch(y.$$typeof){case Au:return f=f.get(y.key===null?h:y.key)||null,i(p,f,y,S);case yl:return f=f.get(y.key===null?h:y.key)||null,c(p,f,y,S);case An:return y=da(y),b(f,p,h,y,S)}if(vl(y)||ml(y))return f=f.get(h)||null,s(p,f,y,S,null);if(typeof y.then=="function")return b(f,p,h,qu(y),S);if(y.$$typeof===Pe)return b(f,p,h,ju(p,y),S);Gu(p,y)}return null}function g(f,p,h,y){for(var S=null,M=null,C=p,T=p=0,P=null;C!==null&&T<h.length;T++){C.index>T?(P=C,C=null):P=C.sibling;var O=d(f,C,h[T],y);if(O===null){C===null&&(C=P);break}t&&C&&O.alternate===null&&e(f,C),p=l(O,p,T),M===null?S=O:M.sibling=O,M=O,C=P}if(T===h.length)return n(f,C),_&&cn(f,T),S;if(C===null){for(;T<h.length;T++)C=m(f,h[T],y),C!==null&&(p=l(C,p,T),M===null?S=C:M.sibling=C,M=C);return _&&cn(f,T),S}for(C=a(C);T<h.length;T++)P=b(C,f,T,h[T],y),P!==null&&(t&&(O=P.alternate,O!==null&&C.delete(O.key===null?T:O.key)),p=l(P,p,T),M===null?S=P:M.sibling=P,M=P);return t&&C.forEach(function(yt){return e(f,yt)}),_&&cn(f,T),S}function x(f,p,h,y){if(h==null)throw Error(R(151));for(var S=null,M=null,C=p,T=p=0,P=null,O=h.next();C!==null&&!O.done;T++,O=h.next()){C.index>T?(P=C,C=null):P=C.sibling;var yt=d(f,C,O.value,y);if(yt===null){C===null&&(C=P);break}t&&C&&yt.alternate===null&&e(f,C),p=l(yt,p,T),M===null?S=yt:M.sibling=yt,M=yt,C=P}if(O.done)return n(f,C),_&&cn(f,T),S;if(C===null){for(;!O.done;T++,O=h.next())O=m(f,O.value,y),O!==null&&(p=l(O,p,T),M===null?S=O:M.sibling=O,M=O);return _&&cn(f,T),S}for(C=a(C);!O.done;T++,O=h.next())O=b(C,f,T,O.value,y),O!==null&&(t&&(P=O.alternate,P!==null&&C.delete(P.key===null?T:P.key)),p=l(O,p,T),M===null?S=O:M.sibling=O,M=O);return t&&C.forEach(function(on){return e(f,on)}),_&&cn(f,T),S}function E(f,p,h,y){if(typeof h=="object"&&h!==null&&h.type===eo&&h.key===null&&h.props.ref===void 0&&(h=h.props.children),typeof h=="object"&&h!==null){switch(h.$$typeof){case Au:t:{for(var S=h.key;p!==null;){if(p.key===S){if(S=h.type,S===eo){if(p.tag===7){n(f,p.sibling),y=o(p,h.props.children),Tn(y,h),y.return=f,f=y;break t}}else if(p.elementType===S||typeof S=="object"&&S!==null&&S.$$typeof===An&&da(S)===p.type){n(f,p.sibling),y=o(p,h.props),Tn(y,h),y.return=f,f=y;break t}n(f,p);break}else e(f,p);p=p.sibling}h.type===eo?(y=ba(h.props.children,f.mode,y,h.key),Tn(y,h),y.return=f,f=y):(y=er(h.type,h.key,h.props,null,f.mode,y),Tn(y,h),y.return=f,f=y)}return u(f);case yl:t:{for(S=h.key;p!==null;){if(p.key===S)if(p.tag===4&&p.stateNode.containerInfo===h.containerInfo&&p.stateNode.implementation===h.implementation){n(f,p.sibling),y=o(p,h.children||[]),y.return=f,f=y;break t}else{n(f,p);break}else e(f,p);p=p.sibling}y=yc(h,f.mode,y),y.return=f,f=y}return u(f);case An:return h=da(h),E(f,p,h,y)}if(vl(h))return g(f,p,h,y);if(ml(h)){if(S=ml(h),typeof S!="function")throw Error(R(150));return h=S.call(h),x(f,p,h,y)}if(typeof h.then=="function")return E(f,p,qu(h),y);if(h.$$typeof===Pe)return E(f,p,ju(f,h),y);Gu(f,h)}return typeof h=="string"&&h!==""||typeof h=="number"||typeof h=="bigint"?(h=""+h,p!==null&&p.tag===6?(n(f,p.sibling),y=o(p,h),y.return=f,f=y):(n(f,p),y=gc(h,f.mode,y),y.return=f,f=y),u(f)):n(f,p)}return function(f,p,h,y){try{Xl=0;var S=E(f,p,h,y);return go=null,S}catch(C){if(C===jo||C===Wr)throw C;var M=Jt(29,C,null,f.mode);return M.lanes=y,M.return=f,M}}}var Sa=cb(!0),db=cb(!1),zn=!1;function ss(t){t.updateQueue={baseState:t.memoizedState,firstBaseUpdate:null,lastBaseUpdate:null,shared:{pending:null,lanes:0,hiddenCallbacks:null},callbacks:null}}function ld(t,e){t=t.updateQueue,e.updateQueue===t&&(e.updateQueue={baseState:t.baseState,firstBaseUpdate:t.firstBaseUpdate,lastBaseUpdate:t.lastBaseUpdate,shared:t.shared,callbacks:null})}function Vn(t){return{lane:t,tag:0,payload:null,callback:null,next:null}}function Xn(t,e,n){var a=t.updateQueue;if(a===null)return null;if(a=a.shared,(Y&2)!==0){var o=a.pending;return o===null?e.next=e:(e.next=o.next,o.next=e),a.pending=e,e=Er(t),eb(t,null,n),e}return Jr(t,a,e,n),Er(t)}function Tl(t,e,n){if(e=e.updateQueue,e!==null&&(e=e.shared,(n&4194048)!==0)){var a=e.lanes;a&=t.pendingLanes,n|=a,e.lanes=n,T0(t,n)}}function xc(t,e){var n=t.updateQueue,a=t.alternate;if(a!==null&&(a=a.updateQueue,n===a)){var o=null,l=null;if(n=n.firstBaseUpdate,n!==null){do{var u={lane:n.lane,tag:n.tag,payload:n.payload,callback:null,next:null};l===null?o=l=u:l=l.next=u,n=n.next}while(n!==null);l===null?o=l=e:l=l.next=e}else o=l=e;n={baseState:a.baseState,firstBaseUpdate:o,lastBaseUpdate:l,shared:a.shared,callbacks:a.callbacks},t.updateQueue=n;return}t=n.lastBaseUpdate,t===null?n.firstBaseUpdate=e:t.next=e,n.lastBaseUpdate=e}var ud=!1;function Ml(){if(ud){var t=ho;if(t!==null)throw t}}function Nl(t,e,n,a){ud=!1;var o=t.updateQueue;zn=!1;var l=o.firstBaseUpdate,u=o.lastBaseUpdate,r=o.shared.pending;if(r!==null){o.shared.pending=null;var i=r,c=i.next;i.next=null,u===null?l=c:u.next=c,u=i;var s=t.alternate;s!==null&&(s=s.updateQueue,r=s.lastBaseUpdate,r!==u&&(r===null?s.firstBaseUpdate=c:r.next=c,s.lastBaseUpdate=i))}if(l!==null){var m=o.baseState;u=0,s=c=i=null,r=l;do{var d=r.lane&-536870913,b=d!==r.lane;if(b?(U&d)===d:(a&d)===d){d!==0&&d===Ea&&(ud=!0),s!==null&&(s=s.next={lane:0,tag:r.tag,payload:r.payload,callback:null,next:null});t:{var g=t,x=r;d=e;var E=n;switch(x.tag){case 1:if(g=x.payload,typeof g=="function"){m=g.call(E,m,d);break t}m=g;break t;case 3:g.flags=g.flags&-65537|128;case 0:if(g=x.payload,d=typeof g=="function"?g.call(E,m,d):g,d==null)break t;m=tt({},m,d);break t;case 2:zn=!0}}d=r.callback,d!==null&&(t.flags|=64,b&&(t.flags|=8192),b=o.callbacks,b===null?o.callbacks=[d]:b.push(d))}else b={lane:d,tag:r.tag,payload:r.payload,callback:r.callback,next:null},s===null?(c=s=b,i=m):s=s.next=b,u|=d;if(r=r.next,r===null){if(r=o.shared.pending,r===null)break;b=r,r=b.next,b.next=null,o.lastBaseUpdate=b,o.shared.pending=null}}while(!0);s===null&&(i=m),o.baseState=i,o.firstBaseUpdate=c,o.lastBaseUpdate=s,l===null&&(o.shared.lanes=0),Wn|=u,t.lanes=u,t.memoizedState=m}}function sb(t,e){if(typeof t!="function")throw Error(R(191,t));t.call(e)}function mb(t,e){var n=t.callbacks;if(n!==null)for(t.callbacks=null,t=0;t<n.length;t++)sb(n[t],e)}var Jn=tn(null),Tr=tn(0);function cp(t,e){t=yn,lt(Tr,t),lt(Jn,e),yn=t|e.baseLanes}function rd(){lt(Tr,yn),lt(Jn,Jn.current)}function ms(){yn=Tr.current,Ht(Jn),Ht(Tr)}var jt=tn(null),Xt=null;function Yn(t){var e=t.alternate;lt(Ut,Ut.current&1),lt(jt,t),Xt===null&&(e===null||Jn.current!==null||e.memoizedState!==null)&&(Xt=t)}function id(t){lt(Ut,Ut.current),lt(jt,t),Xt===null&&(Xt=t)}function fb(t){t.tag===22?(lt(Ut,Ut.current),lt(jt,t),Xt===null&&(Xt=t)):kn()}function kn(){lt(Ut,Ut.current),lt(jt,jt.current)}function ue(t){Ht(jt),Xt===t&&(Xt=null),Ht(Ut)}var Ut=tn(0);function Yl(t,e){lt(jt,jt.current),lt(Ut,e)}function fs(t){Ht(Ut),Ht(jt),Xt===t&&(Xt=null)}function Mr(t){for(var e=t;e!==null;){if(e.tag===13){var n=e.memoizedState;if(n!==null&&(n=n.dehydrated,n===null||Xd(n)||Gs(n)))return e}else if(e.tag===19&&e.memoizedProps.revealOrder!=="independent"){if((e.flags&128)!==0)return e}else if(e.child!==null){e.child.return=e,e=e.child;continue}if(e===t)break;for(;e.sibling===null;){if(e.return===null||e.return===t)return null;e=e.return}e.sibling.return=e.return,e=e.sibling}return null}var bn=0,z=null,J=null,bt=null,Nr=!1,yo=!1,wa=!1,Ar=0,kl=0,vo=null,Q4=0;function dt(){throw Error(R(321))}function ps(t,e){if(e===null)return!1;for(var n=0;n<e.length&&n<t.length;n++)if(!fe(t[n],e[n]))return!1;return!0}function bs(t,e,n,a,o,l){return bn=l,z=e,e.memoizedState=null,e.updateQueue=null,e.lanes=0,N.H=t===null||t.memoizedState===null?kb:Zb,wa=!1,l=n(a,o),wa=!1,yo&&(l=bb(e,n,a,o)),pb(t),l}function pb(t){N.H=zr;var e=J!==null&&J.next!==null;if(bn=0,bt=J=z=null,Nr=!1,kl=0,vo=null,e)throw Error(R(300));t===null||gt||(t=t.dependencies,t!==null&&Cr(t)&&(gt=!0))}function bb(t,e,n,a){z=t;var o=0;do{if(yo&&(vo=null),kl=0,yo=!1,25<=o)throw Error(R(301));if(o+=1,bt=J=null,t.updateQueue!=null){var l=t.updateQueue;l.lastEffect=null,l.events=null,l.stores=null,l.memoCache!=null&&(l.memoCache.index=0)}N.H=ov,l=e(n,a)}while(yo);return l}function J4(){var t=N.H,e=t.useState()[0];return e=typeof e.then=="function"?lu(e):e,t=t.useState()[0],(J!==null?J.memoizedState:null)!==t&&(z.flags|=1024),e}function hs(){var t=Ar!==0;return Ar=0,t}function gs(t,e,n){e.updateQueue=t.updateQueue,e.flags&=-2053,t.lanes&=~n}function ys(t){if(Nr){for(t=t.memoizedState;t!==null;){var e=t.queue;e!==null&&(e.pending=null),t=t.next}Nr=!1}bn=0,bt=J=z=null,yo=!1,kl=Ar=0,vo=null}function Ft(){var t={memoizedState:null,baseState:null,baseQueue:null,queue:null,next:null};return bt===null?z.memoizedState=bt=t:bt=bt.next=t,bt}function ft(){if(J===null){var t=z.alternate;t=t!==null?t.memoizedState:null}else t=J.next;var e=bt===null?z.memoizedState:bt.next;if(e!==null)bt=e,J=t;else{if(t===null)throw z.alternate===null?Error(R(467)):Error(R(310));J=t,t={memoizedState:J.memoizedState,baseState:J.baseState,baseQueue:J.baseQueue,queue:J.queue,next:null},bt===null?z.memoizedState=bt=t:bt=bt.next=t}return bt}function ti(){return{lastEffect:null,events:null,stores:null,memoCache:null}}function lu(t){var e=kl;return kl+=1,vo===null&&(vo=[]),t=ib(vo,t,e),e=z,(bt===null?e.memoizedState:bt.next)===null&&(e=e.alternate,N.H=e===null||e.memoizedState===null?kb:Zb),t}function ei(t){if(t!==null&&typeof t=="object"){if(typeof t.then=="function")return lu(t);if(t.$$typeof===O1)return;if(t.$$typeof===Pe)return Lt(t)}throw Error(R(438,String(t)))}function vs(t){var e=null,n=z.updateQueue;if(n!==null&&(e=n.memoCache),e==null){var a=z.alternate;a!==null&&(a=a.updateQueue,a!==null&&(a=a.memoCache,a!=null&&(e={data:a.data.map(function(o){return o.slice()}),index:0})))}if(e==null&&(e={data:[],index:0}),n===null&&(n=ti(),z.updateQueue=n),n.memoCache=e,n=e.data[e.index],n===void 0)for(n=e.data[e.index]=Array(t),a=0;a<t;a++)n[a]=z1;return e.index++,n}function hn(t,e){return typeof e=="function"?e(t):e}function or(t){var e=ft();return xs(e,J,t)}function xs(t,e,n){var a=t.queue;if(a===null)throw Error(R(311));a.lastRenderedReducer=n;var o=t.baseQueue,l=a.pending;if(l!==null){if(o!==null){var u=o.next;o.next=l.next,l.next=u}e.baseQueue=o=l,a.pending=null}if(l=t.baseState,o===null)t.memoizedState=l;else{e=o.next;var r=u=null,i=null,c=e,s=!1;do{var m=c.lane&-536870913;if(m!==c.lane?(U&m)===m:(bn&m)===m){var d=c.revertLane;if(d===0)i!==null&&(i=i.next={lane:0,revertLane:0,gesture:null,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null}),m===Ea&&(s=!0);else if((bn&d)===d){c=c.next,d===Ea&&(s=!0);continue}else m={lane:0,revertLane:c.revertLane,gesture:null,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null},i===null?(r=i=m,u=l):i=i.next=m,z.lanes|=d,Wn|=d;m=c.action,wa&&n(l,m),l=c.hasEagerState?c.eagerState:n(l,m)}else d={lane:m,revertLane:c.revertLane,gesture:c.gesture,action:c.action,hasEagerState:c.hasEagerState,eagerState:c.eagerState,next:null},i===null?(r=i=d,u=l):i=i.next=d,z.lanes|=m,Wn|=m;c=c.next}while(c!==null&&c!==e);if(i===null?u=l:i.next=r,!fe(l,t.memoizedState)&&(gt=!0,s&&(n=ho,n!==null)))throw n;t.memoizedState=l,t.baseState=u,t.baseQueue=i,a.lastRenderedState=l}return o===null&&(a.lanes=0),[t.memoizedState,a.dispatch]}function Rc(t){var e=ft(),n=e.queue;if(n===null)throw Error(R(311));n.lastRenderedReducer=t;var a=n.dispatch,o=n.pending,l=e.memoizedState;if(o!==null){n.pending=null;var u=o=o.next;do l=t(l,u.action),u=u.next;while(u!==o);fe(l,e.memoizedState)||(gt=!0),e.memoizedState=l,e.baseQueue===null&&(e.baseState=l),n.lastRenderedState=l}return[l,a]}function hb(t,e,n){var a=z,o=ft(),l=_;if(l){if(n===void 0)throw Error(R(407));n=n()}else n=e();var u=!fe((J||o).memoizedState,n);if(u&&(o.memoizedState=n,gt=!0),o=o.queue,Rs(vb.bind(null,a,o,t),[t]),t=o.getSnapshot!==e||u||bt!==null&&(bt.memoizedState.tag&1)!==0,Do(t?9:8,{destroy:void 0},yb.bind(null,a,o,n,e),null),t){if(a.flags|=2048,W===null)throw Error(R(349));l||(bn&127)!==0||gb(a,e,n)}return n}function gb(t,e,n){t.flags|=16384,t={getSnapshot:e,value:n},e=z.updateQueue,e===null?(e=ti(),z.updateQueue=e,e.stores=[t]):(n=e.stores,n===null?e.stores=[t]:n.push(t))}function yb(t,e,n,a){e.value=n,e.getSnapshot=a,xb(e)&&Rb(t)}function vb(t,e,n){return n(function(){xb(e)&&Rb(t)})}function xb(t){var e=t.getSnapshot;t=t.value;try{var n=e();return!fe(t,n)}catch{return!0}}function Rb(t){var e=Aa(t,2);e!==null&&It(e,t,2)}function cd(t){var e=Ft();if(typeof t=="function"){var n=t;if(t=n(),wa){_n(!0);try{n()}finally{_n(!1)}}}return e.memoizedState=e.baseState=t,e.queue={pending:null,lanes:0,dispatch:null,lastRenderedReducer:hn,lastRenderedState:t},e}function Eb(t,e,n,a){return t.baseState=n,xs(t,J,typeof a=="function"?a:hn)}function I4(t,e,n,a,o){if(ai(t))throw Error(R(485));if(t=e.action,t!==null){var l={payload:o,action:t,next:null,isTransition:!0,status:"pending",value:null,reason:null,listeners:[],then:function(u){l.listeners.push(u)}};N.T!==null?n(!0):l.isTransition=!1,a(l),n=e.pending,n===null?(l.next=e.pending=l,Sb(e,l)):(l.next=n.next,e.pending=n.next=l)}}function Sb(t,e){var n=e.action,a=e.payload,o=t.state;if(e.isTransition){var l=N.T,u={};u.types=l!==null?l.types:null,N.T=u;try{var r=n(o,a),i=N.S;i!==null&&i(u,r),dp(t,e,r)}catch(c){dd(t,e,c)}finally{l!==null&&u.types!==null&&(l.types=u.types),N.T=l}}else try{l=n(o,a),dp(t,e,l)}catch(c){dd(t,e,c)}}function dp(t,e,n){n!==null&&typeof n=="object"&&typeof n.then=="function"?n.then(function(a){sp(t,e,a)},function(a){return dd(t,e,a)}):sp(t,e,n)}function sp(t,e,n){e.status="fulfilled",e.value=n,wb(e),t.state=n,e=t.pending,e!==null&&(n=e.next,n===e?t.pending=null:(n=n.next,e.next=n,Sb(t,n)))}function dd(t,e,n){var a=t.pending;if(t.pending=null,a!==null){a=a.next;do e.status="rejected",e.reason=n,wb(e),e=e.next;while(e!==a)}t.action=null}function wb(t){t=t.listeners;for(var e=0;e<t.length;e++)(0,t[e])()}function Cb(t,e){return e}function mp(t,e){if(_){var n=W.formState;if(n!==null){t:{var a=z;if(_){if(ot){e:{for(var o=ot,l=Te;o.nodeType!==8;){if(!l){o=null;break e}if(o=Me(o.nextSibling),o===null){o=null;break e}}l=o.data,o=l==="F!"||l==="F"?o:null}if(o){ot=Me(o.nextSibling),a=o.data==="F!";break t}}Qn(a)}a=!1}a&&(e=n[0])}}return n=Ft(),n.memoizedState=n.baseState=e,a={pending:null,lanes:0,dispatch:null,lastRenderedReducer:Cb,lastRenderedState:e},n.queue=a,n=Vb.bind(null,z,a),a.dispatch=n,a=cd(!1),l=Cs.bind(null,z,!1,a.queue),a=Ft(),o={state:e,dispatch:null,action:t,pending:null},a.queue=o,n=I4.bind(null,z,o,l,n),o.dispatch=n,a.memoizedState=t,[e,n,!1]}function fp(t){var e=ft();return Db(e,J,t)}function Db(t,e,n){if(e=xs(t,e,Cb)[0],t=or(hn)[0],typeof e=="object"&&e!==null&&typeof e.then=="function")try{var a=lu(e)}catch(u){throw u===jo?Wr:u}else a=e;e=ft();var o=e.queue,l=o.dispatch;return n!==e.memoizedState&&(z.flags|=2048,Do(9,{destroy:void 0},W4.bind(null,o,n),null)),[a,l,t]}function W4(t,e){t.action=e}function pp(t){var e=ft(),n=J;if(n!==null)return Db(e,n,t);ft(),e=e.memoizedState,n=ft();var a=n.queue.dispatch;return n.memoizedState=t,[e,a,!1]}function Do(t,e,n,a){return t={tag:t,create:n,deps:a,inst:e,next:null},e=z.updateQueue,e===null&&(e=ti(),z.updateQueue=e),n=e.lastEffect,n===null?e.lastEffect=t.next=t:(a=n.next,n.next=t,t.next=a,e.lastEffect=t),t}function Tb(){return ft().memoizedState}function lr(t,e,n,a){var o=Ft();z.flags|=t,o.memoizedState=Do(1|e,{destroy:void 0},n,a===void 0?null:a)}function ni(t,e,n,a){var o=ft();a=a===void 0?null:a;var l=o.memoizedState.inst;J!==null&&a!==null&&ps(a,J.memoizedState.deps)?o.memoizedState=Do(e,l,n,a):(z.flags|=t,o.memoizedState=Do(1|e,l,n,a))}function bp(t,e){lr(8390656,8,t,e)}function Rs(t,e){ni(2048,8,t,e)}function tv(t){z.flags|=4;var e=z.updateQueue;if(e===null)e=ti(),z.updateQueue=e,e.events=[t];else{var n=e.events;n===null?e.events=[t]:n.push(t)}}function Mb(t){var e=ft().memoizedState;return tv({ref:e,nextImpl:t}),function(){if((Y&2)!==0)throw Error(R(440));return e.impl.apply(void 0,arguments)}}function Nb(t,e){return ni(4,2,t,e)}function Ab(t,e){return ni(4,4,t,e)}function zb(t,e){if(typeof e=="function"){t=t();var n=e(t);return function(){typeof n=="function"?n():e(null)}}if(e!=null)return t=t(),e.current=t,function(){e.current=null}}function Ob(t,e,n){n=n!=null?n.concat([t]):null,ni(4,4,zb.bind(null,e,t),n)}function Es(){}function _b(t,e){var n=ft();e=e===void 0?null:e;var a=n.memoizedState;return e!==null&&ps(e,a[1])?a[0]:(n.memoizedState=[t,e],t)}function Lb(t,e){var n=ft();e=e===void 0?null:e;var a=n.memoizedState;if(e!==null&&ps(e,a[1]))return a[0];if(a=t(),wa){_n(!0);try{t()}finally{_n(!1)}}return n.memoizedState=[a,e],a}function Ss(t,e,n){return n===void 0||(bn&1073741824)!==0&&(U&261930)===0?t.memoizedState=e:(t.memoizedState=n,t=Dh(),z.lanes|=t,Wn|=t,n)}function Hb(t,e,n,a){return fe(n,e)?n:Jn.current!==null?(t=Ss(t,n,a),fe(t,e)||(gt=!0),t):(bn&106)===0||(bn&1073741824)!==0&&(U&261930)===0?(gt=!0,t.memoizedState=n):(t=Dh(),z.lanes|=t,Wn|=t,e)}function Ub(t,e,n,a,o){var l=k.p;k.p=l!==0&&8>l?l:8;var u=N.T,r={};r.types=u!==null?u.types:null,N.T=r,Cs(t,!1,e,n);try{var i=o(),c=N.S;if(c!==null&&c(r,i),i!==null&&typeof i=="object"&&typeof i.then=="function"){var s=K4(i,a);Al(t,e,s,me(t))}else Al(t,e,a,me(t))}catch(m){Al(t,e,{then:function(){},status:"rejected",reason:m},me())}finally{k.p=l,u!==null&&r.types!==null&&(u.types=r.types),N.T=u}}function ev(){}function sd(t,e,n,a){if(t.tag!==5)throw Error(R(476));var o=Bb(t).queue;Ub(t,o,e,pa,n===null?ev:function(){return jb(t),n(a)})}function Bb(t){var e=t.memoizedState;if(e!==null)return e;e={memoizedState:pa,baseState:pa,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:hn,lastRenderedState:pa},next:null};var n={};return e.next={memoizedState:n,baseState:n,baseQueue:null,queue:{pending:null,lanes:0,dispatch:null,lastRenderedReducer:hn,lastRenderedState:n},next:null},t.memoizedState=e,t=t.alternate,t!==null&&(t.memoizedState=e),e}function jb(t){var e=Bb(t);e.next===null&&(e=t.alternate.memoizedState),Al(t,e.next.queue,{},me())}function ws(){return Lt(_o)}function qb(){return ft().memoizedState}function Gb(){return ft().memoizedState}function nv(t){for(var e=t.return;e!==null;){switch(e.tag){case 24:case 3:var n=me();t=Vn(n);var a=Xn(e,t,n);a!==null&&(It(a,e,n),Tl(a,e,n)),e={cache:is()},t.payload=e;return}e=e.return}}function av(t,e,n){var a=me();n={lane:a,revertLane:0,gesture:null,action:n,hasEagerState:!1,eagerState:null,next:null},ai(t)?Xb(e,n):(n=ls(t,e,n,a),n!==null&&(It(n,t,a),Yb(n,e,a)))}function Vb(t,e,n){var a=me();Al(t,e,n,a)}function Al(t,e,n,a){var o={lane:a,revertLane:0,gesture:null,action:n,hasEagerState:!1,eagerState:null,next:null};if(ai(t))Xb(e,o);else{var l=t.alternate;if(t.lanes===0&&(l===null||l.lanes===0)&&(l=e.lastRenderedReducer,l!==null))try{var u=e.lastRenderedState,r=l(u,n);if(o.hasEagerState=!0,o.eagerState=r,fe(r,u))return Jr(t,e,o,0),W===null&&Qr(),!1}catch{}if(n=ls(t,e,o,a),n!==null)return It(n,t,a),Yb(n,e,a),!0}return!1}function Cs(t,e,n,a){if(a={lane:2,revertLane:Us(),gesture:null,action:a,hasEagerState:!1,eagerState:null,next:null},ai(t)){if(e)throw Error(R(479))}else e=ls(t,n,a,2),e!==null&&It(e,t,2)}function ai(t){var e=t.alternate;return t===z||e!==null&&e===z}function Xb(t,e){yo=Nr=!0;var n=t.pending;n===null?e.next=e:(e.next=n.next,n.next=e),t.pending=e}function Yb(t,e,n){if((n&4194048)!==0){var a=e.lanes;a&=t.pendingLanes,n|=a,e.lanes=n,T0(t,n)}}var zr={readContext:Lt,use:ei,useCallback:dt,useContext:dt,useEffect:dt,useImperativeHandle:dt,useLayoutEffect:dt,useInsertionEffect:dt,useMemo:dt,useReducer:dt,useRef:dt,useState:dt,useDebugValue:dt,useDeferredValue:dt,useTransition:dt,useSyncExternalStore:dt,useId:dt,useHostTransitionStatus:dt,useFormState:dt,useActionState:dt,useOptimistic:dt,useMemoCache:dt,useCacheRefresh:dt,useEffectEvent:dt},kb={readContext:Lt,use:ei,useCallback:function(t,e){return Ft().memoizedState=[t,e===void 0?null:e],t},useContext:Lt,useEffect:bp,useImperativeHandle:function(t,e,n){n=n!=null?n.concat([t]):null,lr(4194308,4,zb.bind(null,e,t),n)},useLayoutEffect:function(t,e){return lr(4194308,4,t,e)},useInsertionEffect:function(t,e){lr(4,2,t,e)},useMemo:function(t,e){var n=Ft();e=e===void 0?null:e;var a=t();if(wa){_n(!0);try{t()}finally{_n(!1)}}return n.memoizedState=[a,e],a},useReducer:function(t,e,n){var a=Ft();if(n!==void 0){var o=n(e);if(wa){_n(!0);try{n(e)}finally{_n(!1)}}}else o=e;return a.memoizedState=a.baseState=o,t={pending:null,lanes:0,dispatch:null,lastRenderedReducer:t,lastRenderedState:o},a.queue=t,t=t.dispatch=av.bind(null,z,t),[a.memoizedState,t]},useRef:function(t){var e=Ft();return t={current:t},e.memoizedState=t},useState:function(t){t=cd(t);var e=t.queue,n=Vb.bind(null,z,e);return e.dispatch=n,[t.memoizedState,n]},useDebugValue:Es,useDeferredValue:function(t,e){var n=Ft();return Ss(n,t,e)},useTransition:function(){var t=cd(!1);return t=Ub.bind(null,z,t.queue,!0,!1),Ft().memoizedState=t,[!1,t]},useSyncExternalStore:function(t,e,n){var a=z,o=Ft();if(_){if(n===void 0)throw Error(R(407));n=n()}else{if(n=e(),W===null)throw Error(R(349));(U&127)!==0||gb(a,e,n)}o.memoizedState=n;var l={value:n,getSnapshot:e};return o.queue=l,bp(vb.bind(null,a,l,t),[t]),a.flags|=2048,Do(9,{destroy:void 0},yb.bind(null,a,l,n,e),null),n},useId:function(){var t=Ft(),e=W.identifierPrefix;if(_){var n=Qe,a=Ke;n=(a&~(1<<32-se(a)-1)).toString(32)+n,e="_"+e+"R_"+n,n=Ar++,0<n&&(e+="H"+n.toString(32)),e+="_"}else n=Q4++,e="_"+e+"r_"+n.toString(32)+"_";return t.memoizedState=e},useHostTransitionStatus:ws,useFormState:mp,useActionState:mp,useOptimistic:function(t){var e=Ft();e.memoizedState=e.baseState=t;var n={pending:null,lanes:0,dispatch:null,lastRenderedReducer:null,lastRenderedState:null};return e.queue=n,e=Cs.bind(null,z,!0,n),n.dispatch=e,[t,e]},useMemoCache:vs,useCacheRefresh:function(){return Ft().memoizedState=nv.bind(null,z)},useEffectEvent:function(t){var e=Ft(),n={impl:t};return e.memoizedState=n,function(){if((Y&2)!==0)throw Error(R(440));return n.impl.apply(void 0,arguments)}}},Zb={readContext:Lt,use:ei,useCallback:_b,useContext:Lt,useEffect:Rs,useImperativeHandle:Ob,useInsertionEffect:Nb,useLayoutEffect:Ab,useMemo:Lb,useReducer:or,useRef:Tb,useState:function(){return or(hn)},useDebugValue:Es,useDeferredValue:function(t,e){var n=ft();return Hb(n,J.memoizedState,t,e)},useTransition:function(){var t=or(hn)[0],e=ft().memoizedState;return[typeof t=="boolean"?t:lu(t),e]},useSyncExternalStore:hb,useId:qb,useHostTransitionStatus:ws,useFormState:fp,useActionState:fp,useOptimistic:function(t,e){var n=ft();return Eb(n,J,t,e)},useMemoCache:vs,useCacheRefresh:Gb,useEffectEvent:Mb},ov={readContext:Lt,use:ei,useCallback:_b,useContext:Lt,useEffect:Rs,useImperativeHandle:Ob,useInsertionEffect:Nb,useLayoutEffect:Ab,useMemo:Lb,useReducer:Rc,useRef:Tb,useState:function(){return Rc(hn)},useDebugValue:Es,useDeferredValue:function(t,e){var n=ft();return J===null?Ss(n,t,e):Hb(n,J.memoizedState,t,e)},useTransition:function(){var t=Rc(hn)[0],e=ft().memoizedState;return[typeof t=="boolean"?t:lu(t),e]},useSyncExternalStore:hb,useId:qb,useHostTransitionStatus:ws,useFormState:pp,useActionState:pp,useOptimistic:function(t,e){var n=ft();return J!==null?Eb(n,J,t,e):(n.baseState=t,[t,n.queue.dispatch])},useMemoCache:vs,useCacheRefresh:Gb,useEffectEvent:Mb};function Ec(t,e,n,a){e=t.memoizedState,n=n(a,e),n=n==null?e:tt({},e,n),t.memoizedState=n,t.lanes===0&&(t.updateQueue.baseState=n)}var md={enqueueSetState:function(t,e,n){t=t._reactInternals;var a=me(),o=Vn(a);o.payload=e,n!=null&&(o.callback=n),e=Xn(t,o,a),e!==null&&(It(e,t,a),Tl(e,t,a))},enqueueReplaceState:function(t,e,n){t=t._reactInternals;var a=me(),o=Vn(a);o.tag=1,o.payload=e,n!=null&&(o.callback=n),e=Xn(t,o,a),e!==null&&(It(e,t,a),Tl(e,t,a))},enqueueForceUpdate:function(t,e){t=t._reactInternals;var n=me(),a=Vn(n);a.tag=2,e!=null&&(a.callback=e),e=Xn(t,a,n),e!==null&&(It(e,t,n),Tl(e,t,n))}};function hp(t,e,n,a,o,l,u){return t=t.stateNode,typeof t.shouldComponentUpdate=="function"?t.shouldComponentUpdate(a,l,u):e.prototype&&e.prototype.isPureReactComponent?!ql(n,a)||!ql(o,l):!0}function gp(t,e,n,a){t=e.state,typeof e.componentWillReceiveProps=="function"&&e.componentWillReceiveProps(n,a),typeof e.UNSAFE_componentWillReceiveProps=="function"&&e.UNSAFE_componentWillReceiveProps(n,a),e.state!==t&&md.enqueueReplaceState(e,e.state,null)}function Ca(t,e){var n=e;if("ref"in e){n={};for(var a in e)a!=="ref"&&(n[a]=e[a])}if(t=t.defaultProps){n===e&&(n=tt({},n));for(var o in t)n[o]===void 0&&(n[o]=t[o])}return n}function Fb(t){Rr(t)}function Pb(t){console.error(t)}function $b(t){Rr(t)}function Or(t,e){try{var n=t.onUncaughtError;n(e.value,{componentStack:e.stack})}catch(a){setTimeout(function(){throw a})}}function yp(t,e,n){try{var a=t.onCaughtError;a(n.value,{componentStack:n.stack,errorBoundary:e.tag===1?e.stateNode:null})}catch(o){setTimeout(function(){throw o})}}function fd(t,e,n){return n=Vn(n),n.tag=3,n.payload={element:null},n.callback=function(){Or(t,e)},n}function Kb(t){return t=Vn(t),t.tag=3,t}function Qb(t,e,n,a){var o=n.type.getDerivedStateFromError;if(typeof o=="function"){var l=a.value;t.payload=function(){return o(l)},t.callback=function(){yp(e,n,a)}}var u=n.stateNode;u!==null&&typeof u.componentDidCatch=="function"&&(t.callback=function(){yp(e,n,a),typeof o!="function"&&(Zn===null?Zn=new Set([this]):Zn.add(this));var r=a.stack;this.componentDidCatch(a.value,{componentStack:r!==null?r:""})})}function lv(t,e,n,a,o){if(n.flags|=32768,a!==null&&typeof a=="object"&&typeof a.then=="function"){if(e=n.alternate,e!==null&&xa(e,n,o,!0),n=jt.current,n!==null){switch(n.tag){case 31:case 13:case 19:return Xt===null?Gr():n.alternate===null&&st===0&&(st=3),n.flags&=-257,n.flags|=65536,n.lanes=o,a===Dr?n.flags|=16384:(e=n.updateQueue,e===null?n.updateQueue=new Set([a]):e.add(a),Nc(t,a,o)),!1;case 22:return n.flags|=65536,a===Dr?n.flags|=16384:(e=n.updateQueue,e===null?(e={transitions:null,markerInstances:null,retryQueue:new Set([a])},n.updateQueue=e):(n=e.retryQueue,n===null?e.retryQueue=new Set([a]):n.add(a)),Nc(t,a,o)),!1}throw Error(R(435,n.tag))}return Nc(t,a,o),Gr(),!1}if(_)return e=jt.current,e!==null?((e.flags&65536)===0&&(e.flags|=256),e.flags|=65536,e.lanes=o,a!==ed&&(t=Error(R(422),{cause:a}),Vl(De(t,n)))):(a!==ed&&(e=Error(R(423),{cause:a}),Vl(De(e,n))),t=t.current.alternate,t.flags|=65536,o&=-o,t.lanes|=o,a=De(a,n),o=fd(t.stateNode,a,o),xc(t,o),st!==4&&(st=2)),!1;var l=Error(R(520),{cause:a});if(l=De(l,n),Ll===null?Ll=[l]:Ll.push(l),st!==4&&(st=2),e===null)return!0;a=De(a,n),n=e;do{switch(n.tag){case 3:return n.flags|=65536,t=o&-o,n.lanes|=t,t=fd(n.stateNode,a,t),xc(n,t),!1;case 1:if(e=n.type,l=n.stateNode,(n.flags&128)===0&&(typeof e.getDerivedStateFromError=="function"||l!==null&&typeof l.componentDidCatch=="function"&&(Zn===null||!Zn.has(l))))return n.flags|=65536,o&=-o,n.lanes|=o,o=Kb(o),Qb(o,t,n,a),xc(n,o),!1;break;case 22:if(n.memoizedState!==null)return n.flags|=65536,!1}n=n.return}while(n!==null);return!1}var Ds=Error(R(461)),gt=!1;function vt(t,e,n,a){e.child=t===null?db(e,null,n,a):Sa(e,t.child,n,a)}function vp(t,e,n,a,o){n=n.render;var l=e.ref;if("ref"in a){var u={};for(var r in a)r!=="ref"&&(u[r]=a[r])}else u=a;return Ra(e),a=bs(t,e,n,u,l,o),r=hs(),t!==null&&!gt?(gs(t,e,o),gn(t,e,o)):(_&&r&&Ir(e),e.flags|=1,vt(t,e,a,o),e.child)}function xp(t,e,n,a,o){if(t===null){var l=n.type;return typeof l=="function"&&!us(l)&&l.defaultProps===void 0&&n.compare===null?(e.tag=15,e.type=l,Jb(t,e,l,a,o)):(t=er(n.type,null,a,e,e.mode,o),t.ref=e.ref,t.return=e,e.child=t)}if(l=t.child,!Ms(t,o)){var u=l.memoizedProps;if(n=n.compare,n=n!==null?n:ql,n(u,a)&&t.ref===e.ref)return gn(t,e,o)}return e.flags|=1,t=sn(l,a),t.ref=e.ref,t.return=e,e.child=t}function Jb(t,e,n,a,o){if(t!==null){var l=t.memoizedProps;if(ql(l,a)&&t.ref===e.ref)if(gt=!1,e.pendingProps=a=l,Ms(t,o))(t.flags&131072)!==0&&(gt=!0);else return e.lanes=t.lanes,gn(t,e,o)}return pd(t,e,n,a,o)}function Ib(t,e,n,a){var o=a.children,l=t!==null?t.memoizedState:null;if(t===null&&e.stateNode===null&&(e.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),a.mode==="hidden"){if((e.flags&128)!==0){if(l=l!==null?l.baseLanes|n:n,t!==null){for(a=e.child=t.child,o=0;a!==null;)o=o|a.lanes|a.childLanes,a=a.sibling;a=o&~l}else a=0,e.child=null;return Rp(t,e,l,n,a)}if((n&536870912)!==0)e.memoizedState={baseLanes:0,cachePool:null},t!==null&&ar(e,l!==null?l.cachePool:null),l!==null?cp(e,l):rd(),fb(e);else return a=e.lanes=536870912,Rp(t,e,l!==null?l.baseLanes|n:n,n,a)}else l!==null?(ar(e,l.cachePool),cp(e,l),kn(),e.memoizedState=null):(t!==null&&ar(e,null),rd(),kn());return vt(t,e,o,n),e.child}function zl(t,e){return t!==null&&t.tag===22||e.stateNode!==null||(e.stateNode={_visibility:1,_pendingMarkers:null,_retryCache:null,_transitions:null}),e.sibling}function Rp(t,e,n,a,o){var l=cs();return l=l===null?null:{parent:ht._currentValue,pool:l},e.memoizedState={baseLanes:n,cachePool:l},t!==null&&ar(e,null),rd(),fb(e),t!==null&&xa(t,e,a,!0),e.childLanes=o,null}function ur(t,e){return e=oi({mode:e.mode,children:e.children},t.mode),e.ref=t.ref,t.child=e,e.return=t,e}function Ep(t,e,n){return Sa(e,t.child,null,n),t=ur(e,e.pendingProps),t.flags|=2,ue(e),e.memoizedState=null,t}function uv(t,e,n){var a=e.pendingProps,o=(e.flags&128)!==0;if(e.flags&=-129,t===null){if(_){if(a.mode==="hidden")return t=ur(e,a),e.lanes=536870912,t.memoizedState={baseLanes:0,cachePool:null},zl(null,t);if(id(e),(t=ot)?(t=Ih(t,Te),t=t!==null&&t.data==="&"?t:null,t!==null&&(e.memoizedState={dehydrated:t,treeContext:Kn!==null?{id:Ke,overflow:Qe}:null,retryLane:536870912,hydrationErrors:null},n=ab(t),n.return=e,e.child=n,Tt=e,ot=null)):t=null,t===null)throw Qn(e);return e.lanes=536870912,null}return ur(e,a)}var l=t.memoizedState;if(l!==null){var u=l.dehydrated;if(id(e),o)if(e.flags&256)e.flags&=-257,e=Ep(t,e,n);else if(e.memoizedState!==null)e.child=t.child,e.flags|=128,e=null;else throw Error(R(558));else if(gt||xa(t,e,n,!1),o=(n&t.childLanes)!==0,gt||o){if(Jn.current===null){if(a=W,a!==null&&(u=M0(a,n),u!==0&&u!==l.retryLane))throw l.retryLane=u,Aa(t,u),It(a,t,u),Ds;Gr()}e=Ep(t,e,n)}else t=l.treeContext,ot=Me(u.nextSibling),Tt=e,_=!0,Gn=null,Te=!1,t!==null&&lb(e,t),e=ur(e,a),e.flags|=134221824;return e}return t=sn(t.child,{mode:a.mode,children:a.children}),t.ref=e.ref,e.child=t,t.return=e,t}function Ja(t,e){var n=e.ref;if(n===null)t!==null&&t.ref!==null&&(e.flags|=4194816);else{if(typeof n!="function"&&typeof n!="object")throw Error(R(284));(t===null||t.ref!==n)&&(e.flags|=4194816)}}function pd(t,e,n,a,o){return Ra(e),n=bs(t,e,n,a,void 0,o),a=hs(),t!==null&&!gt?(gs(t,e,o),gn(t,e,o)):(_&&a&&Ir(e),e.flags|=1,vt(t,e,n,o),e.child)}function Sp(t,e,n,a,o,l){return Ra(e),e.updateQueue=null,n=bb(e,a,n,o),pb(t),a=hs(),t!==null&&!gt?(gs(t,e,l),gn(t,e,l)):(_&&a&&Ir(e),e.flags|=1,vt(t,e,n,l),e.child)}function wp(t,e,n,a,o){if(Ra(e),e.stateNode===null){var l=io,u=n.contextType;typeof u=="object"&&u!==null&&(l=Lt(u)),l=new n(a,l),e.memoizedState=l.state!==null&&l.state!==void 0?l.state:null,l.updater=md,e.stateNode=l,l._reactInternals=e,l=e.stateNode,l.props=a,l.state=e.memoizedState,l.refs={},ss(e),u=n.contextType,l.context=typeof u=="object"&&u!==null?Lt(u):io,l.state=e.memoizedState,u=n.getDerivedStateFromProps,typeof u=="function"&&(Ec(e,n,u,a),l.state=e.memoizedState),typeof n.getDerivedStateFromProps=="function"||typeof l.getSnapshotBeforeUpdate=="function"||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(u=l.state,typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount(),u!==l.state&&md.enqueueReplaceState(l,l.state,null),Nl(e,a,l,o),Ml(),l.state=e.memoizedState),typeof l.componentDidMount=="function"&&(e.flags|=4194308),a=!0}else if(t===null){l=e.stateNode;var r=e.memoizedProps,i=Ca(n,r);l.props=i;var c=l.context,s=n.contextType;u=io,typeof s=="object"&&s!==null&&(u=Lt(s));var m=n.getDerivedStateFromProps;s=typeof m=="function"||typeof l.getSnapshotBeforeUpdate=="function",r=e.pendingProps!==r,s||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(r||c!==u)&&gp(e,l,a,u),zn=!1;var d=e.memoizedState;l.state=d,Nl(e,a,l,o),Ml(),c=e.memoizedState,r||d!==c||zn?(typeof m=="function"&&(Ec(e,n,m,a),c=e.memoizedState),(i=zn||hp(e,n,i,a,d,c,u))?(s||typeof l.UNSAFE_componentWillMount!="function"&&typeof l.componentWillMount!="function"||(typeof l.componentWillMount=="function"&&l.componentWillMount(),typeof l.UNSAFE_componentWillMount=="function"&&l.UNSAFE_componentWillMount()),typeof l.componentDidMount=="function"&&(e.flags|=4194308)):(typeof l.componentDidMount=="function"&&(e.flags|=4194308),e.memoizedProps=a,e.memoizedState=c),l.props=a,l.state=c,l.context=u,a=i):(typeof l.componentDidMount=="function"&&(e.flags|=4194308),a=!1)}else{l=e.stateNode,ld(t,e),u=e.memoizedProps,s=Ca(n,u),l.props=s,m=e.pendingProps,d=l.context,c=n.contextType,i=io,typeof c=="object"&&c!==null&&(i=Lt(c)),r=n.getDerivedStateFromProps,(c=typeof r=="function"||typeof l.getSnapshotBeforeUpdate=="function")||typeof l.UNSAFE_componentWillReceiveProps!="function"&&typeof l.componentWillReceiveProps!="function"||(u!==m||d!==i)&&gp(e,l,a,i),zn=!1,d=e.memoizedState,l.state=d,Nl(e,a,l,o),Ml();var b=e.memoizedState;u!==m||d!==b||zn||t!==null&&t.dependencies!==null&&Cr(t.dependencies)?(typeof r=="function"&&(Ec(e,n,r,a),b=e.memoizedState),(s=zn||hp(e,n,s,a,d,b,i)||t!==null&&t.dependencies!==null&&Cr(t.dependencies))?(c||typeof l.UNSAFE_componentWillUpdate!="function"&&typeof l.componentWillUpdate!="function"||(typeof l.componentWillUpdate=="function"&&l.componentWillUpdate(a,b,i),typeof l.UNSAFE_componentWillUpdate=="function"&&l.UNSAFE_componentWillUpdate(a,b,i)),typeof l.componentDidUpdate=="function"&&(e.flags|=4),typeof l.getSnapshotBeforeUpdate=="function"&&(e.flags|=1024)):(typeof l.componentDidUpdate!="function"||u===t.memoizedProps&&d===t.memoizedState||(e.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||u===t.memoizedProps&&d===t.memoizedState||(e.flags|=1024),e.memoizedProps=a,e.memoizedState=b),l.props=a,l.state=b,l.context=i,a=s):(typeof l.componentDidUpdate!="function"||u===t.memoizedProps&&d===t.memoizedState||(e.flags|=4),typeof l.getSnapshotBeforeUpdate!="function"||u===t.memoizedProps&&d===t.memoizedState||(e.flags|=1024),a=!1)}return l=a,Ja(t,e),a=(e.flags&128)!==0,l||a?(l=e.stateNode,n=a&&typeof n.getDerivedStateFromError!="function"?null:l.render(),e.flags|=1,t!==null&&a?(e.child=Sa(e,t.child,null,o),e.child=Sa(e,null,n,o)):vt(t,e,n,o),e.memoizedState=l.state,t=e.child):t=gn(t,e,o),t}function Cp(t,e,n,a){return va(),e.flags|=256,vt(t,e,n,a),e.child}var bd={dehydrated:null,treeContext:null,retryLane:0,hydrationErrors:null};function hd(t){return{baseLanes:t,cachePool:rb()}}function gd(t,e,n){return t=t!==null?t.childLanes&~n:0,e&&(t|=ie),t}function Wb(t,e,n){var a=e.pendingProps,o=!1,l=(e.flags&128)!==0,u;if((u=l)||(u=t!==null&&t.memoizedState===null?!1:(Ut.current&2)!==0),u&&(o=!0,e.flags&=-129),u=(e.flags&32)!==0,e.flags&=-33,t===null){if(_){if(o?Yn(e):kn(),(t=ot)?(t=Ih(t,Te),t=t!==null&&t.data!=="&"?t:null,t!==null&&(e.memoizedState={dehydrated:t,treeContext:Kn!==null?{id:Ke,overflow:Qe}:null,retryLane:536870912,hydrationErrors:null},n=ab(t),n.return=e,e.child=n,Tt=e,ot=null)):t=null,t===null)throw Qn(e);return Gs(t)?e.lanes=32:e.lanes=536870912,null}return l=a.children,a=a.fallback,o?(kn(),o=e.mode,l=oi({mode:"hidden",children:l},o),a=ba(a,o,n,null),l.return=e,a.return=e,l.sibling=a,e.child=l,a=e.child,a.memoizedState=hd(n),a.childLanes=gd(t,u,n),e.memoizedState=bd,zl(null,a)):(Yn(e),Ts(e,l))}var r=t.memoizedState;if(r!==null){var i=r.dehydrated;if(i!==null)return rv(t,e,l,u,a,i,r,n)}return o?(kn(),o=a.fallback,l=e.mode,r=t.child,i=r.sibling,a=sn(r,{mode:"hidden",children:a.children}),a.subtreeFlags=r.subtreeFlags&1206910976,i!==null?o=sn(i,o):(o=ba(o,l,n,null),o.flags|=2),o.return=e,a.return=e,a.sibling=o,e.child=a,zl(null,a),a=e.child,o=t.child.memoizedState,o===null?o=hd(n):(l=o.cachePool,l!==null?(r=ht._currentValue,l=l.parent!==r?{parent:r,pool:r}:l):l=rb(),o={baseLanes:o.baseLanes|n,cachePool:l}),a.memoizedState=o,a.childLanes=gd(t,u,n),e.memoizedState=bd,zl(t.child,a)):(Yn(e),n=t.child,t=n.sibling,n=sn(n,{mode:"visible",children:a.children}),n.return=e,n.sibling=null,t!==null&&(u=e.deletions,u===null?(e.deletions=[t],e.flags|=16):u.push(t)),e.child=n,e.memoizedState=null,n)}function Ts(t,e){return e=oi({mode:"visible",children:e},t.mode),e.return=t,t.child=e}function oi(t,e){return t=Jt(22,t,null,e),t.lanes=0,t}function Vu(t,e,n){return Sa(e,t.child,null,n),t=Ts(e,e.pendingProps.children),t.flags|=2,e.memoizedState=null,t}function rv(t,e,n,a,o,l,u,r){if(n)return e.flags&256?(Yn(e),e.flags&=-257,Vu(t,e,r)):e.memoizedState!==null?(kn(),e.child=t.child,e.flags|=128,null):(kn(),l=o.fallback,u=e.mode,o=oi({mode:"visible",children:o.children},u),l=ba(l,u,r,null),l.flags|=2,o.return=e,l.return=e,o.sibling=l,e.child=o,Sa(e,t.child,null,r),o=e.child,o.memoizedState=hd(r),o.childLanes=gd(t,a,r),e.memoizedState=bd,zl(null,o));if(Yn(e),Gs(l)){if(a=l.nextSibling&&l.nextSibling.dataset,a)var i=a.dgst;return a=i,a!==""&&(o=Error(R(419)),o.stack="",o.digest=a,Vl({value:o,source:null,stack:null})),Vu(t,e,r)}if(gt||xa(t,e,r,!1),a=(r&t.childLanes)!==0,gt||a){if(Jn.current!==null)return Vu(t,e,r);if(a=W,a!==null&&(o=M0(a,r),o!==0&&o!==u.retryLane))throw u.retryLane=o,Aa(t,o),It(a,t,o),Ds;return Xd(l)||Gr(),Vu(t,e,r)}return Xd(l)?(e.flags|=192,e.child=t.child,null):(t=u.treeContext,ot=Me(l.nextSibling),Tt=e,_=!0,Gn=null,Te=!1,t!==null&&lb(e,t),e=Ts(e,o.children),e.flags|=134221824,e)}function Dp(t,e,n){t.lanes|=e;var a=t.alternate;a!==null&&(a.lanes|=e),nr(t.return,e,n)}function Tp(t){for(var e=null;t!==null;){var n=t.alternate;n!==null&&Mr(n)===null&&(e=t),t=t.sibling}return e}function Xu(t,e,n,a,o,l){var u=t.memoizedState;u===null?t.memoizedState={isBackwards:e,rendering:null,renderingStartTime:0,last:a,tail:n,tailMode:o,treeForkCount:l}:(u.isBackwards=e,u.rendering=null,u.renderingStartTime=0,u.last=a,u.tail=n,u.tailMode=o,u.treeForkCount=l)}function Sc(t){var e=t.child;for(t.child=null;e!==null;){var n=e.sibling;e.sibling=t.child,t.child=e,e=n}}function yd(t,e,n){var a=e.pendingProps,o=a.revealOrder,l=a.tail;a=a.children;var u=Ut.current;if(e.flags&128)return Yl(e,u),null;var r=(u&2)!==0;if(r?(u=u&1|2,e.flags|=128):u&=1,Yl(e,u),o==="backwards"&&t!==null?(Sc(t),vt(t,e,a,n),Sc(t)):vt(t,e,a,n),a=_?Gl:0,!r&&t!==null&&(t.flags&128)!==0)t:for(t=e.child;t!==null;){if(t.tag===13)t.memoizedState!==null&&Dp(t,n,e);else if(t.tag===19)Dp(t,n,e);else if(t.child!==null){t.child.return=t,t=t.child;continue}if(t===e)break t;for(;t.sibling===null;){if(t.return===null||t.return===e)break t;t=t.return}t.sibling.return=t.return,t=t.sibling}switch(o){case"backwards":n=Tp(e.child),n===null?(o=e.child,e.child=null):(o=n.sibling,n.sibling=null,Sc(e)),Xu(e,!0,o,null,l,a);break;case"unstable_legacy-backwards":for(n=null,o=e.child,e.child=null;o!==null;){if(t=o.alternate,t!==null&&Mr(t)===null){e.child=o;break}t=o.sibling,o.sibling=n,n=o,o=t}Xu(e,!0,n,null,l,a);break;case"together":Xu(e,!1,null,null,void 0,a);break;case"independent":e.memoizedState=null;break;default:n=Tp(e.child),n===null?(o=e.child,e.child=null):(o=n.sibling,n.sibling=null),Xu(e,!1,o,n,l,a)}return e.child}function Mp(t,e,n){var a=e.pendingProps;return Hn(e,e.type,a.value),vt(t,e,a.children,n),e.child}function gn(t,e,n){if(t!==null&&(e.dependencies=t.dependencies),Wn|=e.lanes,(n&e.childLanes)===0)if(t!==null){if(xa(t,e,n,!1),(n&e.childLanes)===0)return null}else return null;if(t!==null&&e.child!==t.child)throw Error(R(153));if(e.child!==null){for(t=e.child,n=sn(t,t.pendingProps),e.child=n,n.return=e;t.sibling!==null;)t=t.sibling,n=n.sibling=sn(t,t.pendingProps),n.return=e;n.sibling=null}return e.child}function Ms(t,e){return(t.lanes&e)!==0?!0:(t=t.dependencies,!!(t!==null&&Cr(t)))}function iv(t,e,n){switch(e.tag){case 3:gr(e,e.stateNode.containerInfo),Hn(e,ht,t.memoizedState.cache),va();break;case 27:case 5:Zc(e);break;case 4:gr(e,e.stateNode.containerInfo);break;case 10:Hn(e,e.type,e.memoizedProps.value);break;case 31:if(e.memoizedState!==null)return e.flags|=128,id(e),null;break;case 13:var a=e.memoizedState;if(a!==null){if(a.dehydrated!==null)return Yn(e),e.flags|=128,null;a=xa(t,e,n,!1);var o=e.child.childLanes;return a||(n&o)!==0?Wb(t,e,n):(Yn(e),t=gn(t,e,n),t!==null?t.sibling:null)}Yn(e);break;case 19:if(e.flags&128)return yd(t,e,n);if(o=(t.flags&128)!==0,a=(n&e.childLanes)!==0,a||(xa(t,e,n,!1),a=(n&e.childLanes)!==0),o){if(a)return yd(t,e,n);e.flags|=128}if(o=e.memoizedState,o!==null&&(o.rendering=null,o.tail=null,o.lastEffect=null),Yl(e,Ut.current),a)break;return null;case 22:return e.lanes=0,Ib(t,e,n,e.pendingProps);case 24:Hn(e,ht,t.memoizedState.cache)}return gn(t,e,n)}function th(t,e,n){if(t!==null)if(t.memoizedProps!==e.pendingProps)gt=!0;else{if(!Ms(t,n)&&(e.flags&128)===0)return gt=!1,iv(t,e,n);gt=(t.flags&131072)!==0}else gt=!1,_&&(e.flags&1048576)!==0&&ob(e,Gl,e.index);switch(e.lanes=0,e.tag){case 16:t:{var a=e.pendingProps;if(t=da(e.elementType),e.type=t,typeof t=="function")us(t)?(a=Ca(t,a),e.tag=1,e=wp(null,e,t,a,n)):(e.tag=0,e=pd(null,e,t,a,n));else{if(t!=null){var o=t.$$typeof;if(o===Pd){e.tag=11,e=vp(null,e,t,a,n);break t}else if(o===$d){e.tag=14,e=xp(null,e,t,a,n);break t}else if(o===Pe){e.tag=10,e.type=t,e=Mp(null,e,n);break t}}throw e=Yc(t)||t,Error(R(306,e,""))}}return e;case 0:return pd(t,e,e.type,e.pendingProps,n);case 1:return a=e.type,o=Ca(a,e.pendingProps),wp(t,e,a,o,n);case 3:t:{if(gr(e,e.stateNode.containerInfo),t===null)throw Error(R(387));a=e.pendingProps;var l=e.memoizedState;o=l.element,ld(t,e),Nl(e,a,null,n);var u=e.memoizedState;if(a=u.cache,Hn(e,ht,a),a!==l.cache&&ad(e,[ht],n,!0),Ml(),a=u.element,l.isDehydrated)if(l={element:a,isDehydrated:!1,cache:u.cache},e.updateQueue.baseState=l,e.memoizedState=l,e.flags&256){e=Cp(t,e,a,n);break t}else if(a!==o){o=De(Error(R(424)),e),Vl(o),e=Cp(t,e,a,n);break t}else for(t=e.stateNode.containerInfo,t.nodeType===9?t=t.body:t=t.nodeName==="HTML"?t.ownerDocument.body:t,ot=Me(t.firstChild),Tt=e,_=!0,Gn=null,Te=!0,n=db(e,null,a,n),e.child=n;n;)n.flags=n.flags&-3|134221824,n=n.sibling;else{if(va(),a===o){e=gn(t,e,n);break t}vt(t,e,a,n)}e=e.child}return e;case 26:return Ja(t,e),t===null?(n=e0(e.type,null,e.pendingProps,null))?e.memoizedState=n:_||(e.stateNode=Yh(e.type,e.pendingProps,qn.current,e)):e.memoizedState=e0(e.type,t.memoizedProps,e.pendingProps,t.memoizedState),null;case 27:return Zc(e),t===null&&_&&(a=e.stateNode=Wh(e.type,e.pendingProps,qn.current),Tt=e,Te=!0,o=ot,ea(e.type)?(Yd=o,ot=Me(a.firstChild)):ot=o),vt(t,e,e.pendingProps.children,n),Ja(t,e),t===null&&(e.flags|=4194304),e.child;case 5:return t===null&&_&&((o=a=ot)&&(a=t3(a,e.type,e.pendingProps,Te),a!==null?(e.stateNode=a,Tt=e,ot=Me(a.firstChild),Te=!1,o=!0):o=!1),o||Qn(e)),Zc(e),o=e.type,l=e.pendingProps,u=t!==null?t.memoizedProps:null,a=l.children,qd(o,l)?a=null:u!==null&&qd(o,u)&&(e.flags|=32),e.memoizedState!==null&&(o=bs(t,e,J4,null,null,n),_o._currentValue=o),Ja(t,e),vt(t,e,a,n),e.child;case 6:return t===null&&_&&((t=n=ot)&&(n=e3(n,e.pendingProps,Te),n!==null?(e.stateNode=n,Tt=e,ot=null,t=!0):t=!1),t||Qn(e)),null;case 13:return Wb(t,e,n);case 4:return gr(e,e.stateNode.containerInfo),a=e.pendingProps,t===null?e.child=Sa(e,null,a,n):vt(t,e,a,n),e.child;case 11:return vp(t,e,e.type,e.pendingProps,n);case 7:return a=e.pendingProps,Ja(t,e),vt(t,e,a,n),e.child;case 8:return vt(t,e,e.pendingProps.children,n),e.child;case 12:return vt(t,e,e.pendingProps.children,n),e.child;case 10:return Mp(t,e,n);case 9:return o=e.type._context,a=e.pendingProps.children,Ra(e),o=Lt(o),a=a(o),e.flags|=1,vt(t,e,a,n),e.child;case 14:return xp(t,e,e.type,e.pendingProps,n);case 15:return Jb(t,e,e.type,e.pendingProps,n);case 19:return yd(t,e,n);case 31:return uv(t,e,n);case 22:return Ib(t,e,n,e.pendingProps);case 24:return Ra(e),a=Lt(ht),t===null?(o=cs(),o===null&&(o=W,l=is(),o.pooledCache=l,l.refCount++,l!==null&&(o.pooledCacheLanes|=n),o=l),e.memoizedState={parent:a,cache:o},ss(e),Hn(e,ht,o)):((t.lanes&n)!==0&&(ld(t,e),Nl(e,null,null,n),Ml()),o=t.memoizedState,l=e.memoizedState,o.parent!==a?(o={parent:a,cache:a},e.memoizedState=o,e.lanes===0&&(e.memoizedState=e.updateQueue.baseState=o),Hn(e,ht,a)):(a=l.cache,Hn(e,ht,a),a!==o.cache&&ad(e,[ht],n,!0))),vt(t,e,e.pendingProps.children,n),e.child;case 30:return e.stateNode===null&&(e.stateNode={autoName:null,paired:null,clones:null,ref:null}),a=e.pendingProps,a.name!=null&&a.name!=="auto"?e.flags|=t===null?18882560:18874368:_&&Ir(e),t!==null&&t.memoizedProps.name!==a.name?e.flags|=4194816:Ja(t,e),vt(t,e,a.children,n),e.child;case 29:throw e.pendingProps}throw Error(R(156,e.tag))}function rn(t){t.flags|=4}function wc(t,e,n,a,o){var l;if((l=(t.mode&32)!==0)&&(l=n===null?o0(e,a):o0(e,a)&&(a.src!==n.src||a.srcSet!==n.srcSet)),l){if(t.flags|=16777216,(o&335544128)===o)if(t.stateNode.complete)t.flags|=8192;else if(Nh())t.flags|=8192;else throw ga=Dr,ds}else t.flags&=-16777217}function Np(t,e){if(e.type!=="stylesheet"||(e.state.loading&4)!==0)t.flags&=-16777217;else if(t.flags|=16777216,!ag(e))if(Nh())t.flags|=8192;else throw ga=Dr,ds}function Yu(t,e){e!==null&&(t.flags|=4),t.flags&16384&&(e=t.tag!==22?C0():536870912,t.lanes|=e,To|=e)}function pl(t,e){if(!_)switch(t.tailMode){case"visible":break;case"collapsed":for(var n=t.tail,a=null;n!==null;)n.alternate!==null&&(a=n),n=n.sibling;a===null?e||t.tail===null?t.tail=null:t.tail.sibling=null:a.sibling=null;break;default:for(e=t.tail,n=null;e!==null;)e.alternate!==null&&(n=e),e=e.sibling;n===null?t.tail=null:n.sibling=null}}function at(t){var e=t.alternate!==null&&t.alternate.child===t.child,n=0,a=0;if(e)for(var o=t.child;o!==null;)n|=o.lanes|o.childLanes,a|=o.subtreeFlags&1206910976,a|=o.flags&1206910976,o.return=t,o=o.sibling;else for(o=t.child;o!==null;)n|=o.lanes|o.childLanes,a|=o.subtreeFlags,a|=o.flags,o.return=t,o=o.sibling;return t.subtreeFlags|=a,t.childLanes=n,e}function cv(t,e,n){var a=e.pendingProps;switch(rs(e),e.tag){case 16:case 15:case 0:case 11:case 7:case 8:case 12:case 9:case 14:return at(e),null;case 1:return at(e),null;case 3:return n=e.stateNode,a=null,t!==null&&(a=t.memoizedState.cache),e.memoizedState.cache!==a&&(e.flags|=2048),mn(ht),So(),n.pendingContext&&(n.context=n.pendingContext,n.pendingContext=null),(t===null||t.child===null)&&(Ka(e)?rn(e):t===null||t.memoizedState.isDehydrated&&(e.flags&256)===0||(e.flags|=1024,vc())),at(e),null;case 26:var o=e.type,l=e.memoizedState;return t===null?(rn(e),l!==null?(at(e),Np(e,l)):(at(e),wc(e,o,null,a,n))):l?l!==t.memoizedState?(rn(e),at(e),Np(e,l)):(at(e),e.flags&=-16777217):(t=t.memoizedProps,t!==a&&rn(e),at(e),wc(e,o,t,a,n)),null;case 27:if(yr(e),n=qn.current,o=e.type,t!==null&&e.stateNode!=null)t.memoizedProps!==a&&rn(e);else{if(!a){if(e.stateNode===null)throw Error(R(166));return at(e),e.subtreeFlags&=-33554433,null}t=Je.current,Ka(e)?np(e,t):(t=Wh(o,a,n),e.stateNode=t,rn(e))}return at(e),e.subtreeFlags&=-33554433,null;case 5:if(yr(e),o=e.type,t!==null&&e.stateNode!=null)t.memoizedProps!==a&&rn(e);else{if(!a){if(e.stateNode===null)throw Error(R(166));return at(e),e.subtreeFlags&=-33554433,null}if(l=Je.current,Ka(e))np(e,l);else{var u=Pl(qn.current);switch(l){case 1:l=u.createElementNS("http://www.w3.org/2000/svg",o);break;case 2:l=u.createElementNS("http://www.w3.org/1998/Math/MathML",o);break;default:switch(o){case"svg":l=u.createElementNS("http://www.w3.org/2000/svg",o);break;case"math":l=u.createElementNS("http://www.w3.org/1998/Math/MathML",o);break;case"script":l=u.createElement("div"),l.innerHTML="<script><\/script>",l=l.removeChild(l.firstChild);break;case"select":l=typeof a.is=="string"?u.createElement("select",{is:a.is}):u.createElement("select"),a.multiple?l.multiple=!0:a.size&&(l.size=a.size);break;default:l=typeof a.is=="string"?u.createElement(o,{is:a.is}):u.createElement(o)}}l[_t]=e,l[te]=a;t:for(u=e.child;u!==null;){if(u.tag===5||u.tag===6)l.appendChild(u.stateNode);else if(u.tag!==4&&u.tag!==27&&u.child!==null){u.child.return=u,u=u.child;continue}if(u===e)break t;for(;u.sibling===null;){if(u.return===null||u.return===e)break t;u=u.return}u.sibling.return=u.return,u=u.sibling}e.stateNode=l;t:switch(Bt(l,o,a),o){case"button":case"input":case"select":case"textarea":a=!!a.autoFocus;break t;case"img":a=!0;break t;default:a=!1}a&&rn(e)}}return at(e),e.subtreeFlags&=-33554433,wc(e,e.type,t===null?null:t.memoizedProps,e.pendingProps,n),null;case 6:if(t&&e.stateNode!=null)t.memoizedProps!==a&&rn(e);else{if(typeof a!="string"&&e.stateNode===null)throw Error(R(166));if(t=qn.current,Ka(e)){if(t=e.stateNode,n=e.memoizedProps,a=null,o=Tt,o!==null)switch(o.tag){case 27:case 5:a=o.memoizedProps}t[_t]=e,t=!!(t.nodeValue===n||a!==null&&a.suppressHydrationWarning===!0||Vh(t.nodeValue,n)),t||Qn(e,!0)}else t=Pl(t).createTextNode(a),t[_t]=e,e.stateNode=t}return at(e),null;case 31:if(n=e.memoizedState,t===null||t.memoizedState!==null){if(a=Ka(e),n!==null){if(t===null){if(!a)throw Error(R(318));if(t=e.memoizedState,t=t!==null?t.dehydrated:null,!t)throw Error(R(557));t[_t]=e}else va(),(e.flags&128)===0&&(e.memoizedState=null),e.flags|=4;at(e),t=!1}else n=vc(),t!==null&&t.memoizedState!==null&&(t.memoizedState.hydrationErrors=n),t=!0;if(!t)return e.flags&256?(ue(e),e):(ue(e),null);if((e.flags&128)!==0)throw Error(R(558))}return at(e),null;case 13:if(a=e.memoizedState,t===null||t.memoizedState!==null&&t.memoizedState.dehydrated!==null){if(o=Ka(e),a!==null&&a.dehydrated!==null){if(t===null){if(!o)throw Error(R(318));if(o=e.memoizedState,o=o!==null?o.dehydrated:null,!o)throw Error(R(317));o[_t]=e}else va(),(e.flags&128)===0&&(e.memoizedState=null),e.flags|=4;at(e),o=!1}else o=vc(),t!==null&&t.memoizedState!==null&&(t.memoizedState.hydrationErrors=o),o=!0;if(!o)return e.flags&256?(ue(e),e):(ue(e),null)}return ue(e),(e.flags&128)!==0?(e.lanes=n,e):(n=a!==null,t=t!==null&&t.memoizedState!==null,n&&(a=e.child,o=null,a.alternate!==null&&a.alternate.memoizedState!==null&&a.alternate.memoizedState.cachePool!==null&&(o=a.alternate.memoizedState.cachePool.pool),l=null,a.memoizedState!==null&&a.memoizedState.cachePool!==null&&(l=a.memoizedState.cachePool.pool),l!==o&&(a.flags|=2048)),n!==t&&n&&(e.child.flags|=8192),Yu(e,e.updateQueue),at(e),null);case 4:return So(),t===null&&Bs(e.stateNode.containerInfo),e.flags|=67108864,at(e),null;case 10:return mn(e.type),at(e),null;case 19:if(fs(e),a=e.memoizedState,a===null)return at(e),null;if(o=(e.flags&128)!==0,l=a.rendering,l===null)if(o)pl(a,!1);else{if(st!==0||t!==null&&(t.flags&128)!==0)for(t=e.child;t!==null;){if(l=Mr(t),l!==null){for(e.flags|=128,pl(a,!1),t=l.updateQueue,e.updateQueue=t,Yu(e,t),e.subtreeFlags=0,t=n,n=e.child;n!==null;)nb(n,t),n=n.sibling;return Yl(e,Ut.current&1|2),_&&cn(e,a.treeForkCount),e.child}t=t.sibling}a.tail!==null&&ce()>jr&&(e.flags|=128,o=!0,pl(a,!1),e.lanes=4194304)}else{if(!o)if(t=Mr(l),t!==null){if(e.flags|=128,o=!0,t=t.updateQueue,e.updateQueue=t,Yu(e,t),pl(a,!0),a.tail===null&&a.tailMode!=="collapsed"&&a.tailMode!=="visible"&&!l.alternate&&!_)return at(e),null}else 2*ce()-a.renderingStartTime>jr&&n!==536870912&&(e.flags|=128,o=!0,pl(a,!1),e.lanes=4194304);a.isBackwards?(l.sibling=e.child,e.child=l):(t=a.last,t!==null?t.sibling=l:e.child=l,a.last=l)}if(a.tail!==null){t=a.tail;t:{for(n=t;n!==null;){if(n.alternate!==null){n=!1;break t}n=n.sibling}n=!0}return a.rendering=t,a.tail=t.sibling,a.renderingStartTime=ce(),t.sibling=null,l=Ut.current,l=o?l&1|2:l&1,a.tailMode==="visible"||a.tailMode==="collapsed"||!n||_?Yl(e,l):(n=l,lt(jt,e),lt(Ut,n),Xt===null&&(Xt=e)),_&&cn(e,a.treeForkCount),t}return at(e),null;case 22:case 23:return ue(e),ms(),a=e.memoizedState!==null,t!==null?t.memoizedState!==null!==a&&(e.flags|=8192):a&&(e.flags|=8192),a?(n&536870912)!==0&&(e.flags&128)===0&&(at(e),e.subtreeFlags&6&&(e.flags|=8192)):at(e),n=e.updateQueue,n!==null&&Yu(e,n.retryQueue),n=null,t!==null&&t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(n=t.memoizedState.cachePool.pool),a=null,e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(a=e.memoizedState.cachePool.pool),a!==n&&(e.flags|=2048),t!==null&&Ht(ha),null;case 24:return n=null,t!==null&&(n=t.memoizedState.cache),e.memoizedState.cache!==n&&(e.flags|=2048),mn(ht),at(e),null;case 25:return null;case 30:return e.flags|=33554432,at(e),null}throw Error(R(156,e.tag))}function dv(t,e){switch(rs(e),e.tag){case 1:return t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 3:return mn(ht),So(),t=e.flags,(t&65536)!==0&&(t&128)===0?(e.flags=t&-65537|128,e):null;case 26:case 27:case 5:return yr(e),null;case 31:if(e.memoizedState!==null){if(ue(e),e.alternate===null)throw Error(R(340));va()}return t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 13:if(ue(e),t=e.memoizedState,t!==null&&t.dehydrated!==null){if(e.alternate===null)throw Error(R(340));va()}return t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 19:return fs(e),t=e.flags,t&65536?(e.flags=t&-65537|128,t=e.memoizedState,t!==null&&(t.rendering=null,t.tail=null),e.flags|=4,e):null;case 4:return So(),null;case 10:return mn(e.type),null;case 22:case 23:return ue(e),ms(),t!==null&&Ht(ha),t=e.flags,t&65536?(e.flags=t&-65537|128,e):null;case 24:return mn(ht),null;case 25:return null;default:return null}}function eh(t,e){switch(rs(e),e.tag){case 3:mn(ht),So();break;case 26:case 27:case 5:yr(e);break;case 4:So();break;case 31:e.memoizedState!==null&&ue(e);break;case 13:ue(e);break;case 19:fs(e);break;case 10:mn(e.type);break;case 22:case 23:ue(e),ms(),t!==null&&Ht(ha);break;case 24:mn(ht)}}function uu(t,e){try{var n=e.updateQueue,a=n!==null?n.lastEffect:null;if(a!==null){var o=a.next;n=o;do{if((n.tag&t)===t){a=void 0;var l=n.create,u=n.inst;a=l(),u.destroy=a}n=n.next}while(n!==o)}}catch(r){Q(e,e.return,r)}}function In(t,e,n){try{var a=e.updateQueue,o=a!==null?a.lastEffect:null;if(o!==null){var l=o.next;a=l;do{if((a.tag&t)===t){var u=a.inst,r=u.destroy;if(r!==void 0){u.destroy=void 0,o=e;var i=n,c=r;try{c()}catch(s){Q(o,i,s)}}}a=a.next}while(a!==l)}}catch(s){Q(e,e.return,s)}}function nh(t){var e=t.updateQueue;if(e!==null){var n=t.stateNode;try{mb(e,n)}catch(a){Q(t,t.return,a)}}}function ah(t,e,n){n.props=Ca(t.type,t.memoizedProps),n.state=t.memoizedState;try{n.componentWillUnmount()}catch(a){Q(t,e,a)}}function Ze(t,e){try{var n=t.ref;if(n!==null){switch(t.tag){case 26:case 27:case 5:var a=t.stateNode;break;case 30:var o=t.stateNode,l=pn(t.memoizedProps,o);(o.ref===null||o.ref.name!==l)&&(o.ref=Ph(l)),a=o.ref;break;case 7:if(t.stateNode===null){var u=new pe(t);Wt(t.child,!1,Iv,u,void 0,void 0),t.stateNode=u}a=t.stateNode;break;default:a=t.stateNode}typeof n=="function"?t.refCleanup=n(a):n.current=a}}catch(r){Q(t,e,r)}}function Ot(t,e){var n=t.ref,a=t.refCleanup;if(n!==null)if(typeof a=="function")try{a()}catch(o){Q(t,e,o)}finally{t.refCleanup=null,t=t.alternate,t!=null&&(t.refCleanup=null)}else if(typeof n=="function")try{n(null)}catch(o){Q(t,e,o)}else n.current=null}function _r(t,e){if((t.tag===5||t.tag===27||t.tag===6)&&t.alternate===null&&e!==null)for(var n=0;n<e.length;n++)Jh(t.stateNode,e[n])}function Ap(t){for(var e=t.return;e!==null&&(As(e)&&Jh(t.stateNode,e.stateNode),!Ns(e));)e=e.return}function Ol(t){for(var e=t.return;e!==null&&(As(e)&&Wv(t.stateNode,e.stateNode),!Ns(e));)e=e.return}function Ns(t){return t.tag===5||t.tag===3||t.tag===27}function As(t){return t&&t.tag===7&&t.stateNode!==null}function vd(t){var e=t.type,n=t.memoizedProps,a=t.stateNode;try{t:switch(e){case"button":case"input":case"select":case"textarea":n.autoFocus&&a.focus();break t;case"img":n.src?a.src=n.src:n.srcSet&&(a.srcset=n.srcSet)}}catch(o){Q(t,t.return,o)}}function Cc(t,e,n){try{var a=t.stateNode;Lv(a,t.type,n,e),a[te]=e}catch(o){Q(t,t.return,o)}}function oh(t){return t.tag===5||t.tag===3||t.tag===26||t.tag===27&&ea(t.type)||t.tag===4}function Dc(t){t:for(;;){for(;t.sibling===null;){if(t.return===null||oh(t.return))return null;t=t.return}for(t.sibling.return=t.return,t=t.sibling;t.tag!==5&&t.tag!==6&&t.tag!==18;){if(t.tag===27&&ea(t.type)||t.flags&2||t.child===null||t.tag===4)continue t;t.child.return=t,t=t.child}if(!(t.flags&2))return t.stateNode}}function xd(t,e,n,a){var o=t.tag;if(o===5||o===6)o=t.stateNode,e?(n.nodeType===9?n.body:n.nodeName==="HTML"?n.ownerDocument.body:n).insertBefore(o,e):(e=n.nodeType===9?n.body:n.nodeName==="HTML"?n.ownerDocument.body:n,e.appendChild(o),n=n._reactRootContainer,n!=null||e.onclick!==null||(e.onclick=$e)),_r(t,a),V=!0;else if(o!==4&&(o===27&&(_r(t,a),a=null,ea(t.type)&&(n=t.stateNode,e=null)),t=t.child,t!==null))for(xd(t,e,n,a),t=t.sibling;t!==null;)xd(t,e,n,a),t=t.sibling}function Lr(t,e,n,a){var o=t.tag;if(o===5||o===6)o=t.stateNode,e?n.insertBefore(o,e):n.appendChild(o),_r(t,a),V=!0;else if(o!==4&&(o===27&&(_r(t,a),a=null,ea(t.type)&&(n=t.stateNode)),t=t.child,t!==null))for(Lr(t,e,n,a),t=t.sibling;t!==null;)Lr(t,e,n,a),t=t.sibling}function lh(t){var e=t.stateNode,n=t.memoizedProps;try{for(var a=t.type,o=e.attributes;o.length;)e.removeAttributeNode(o[0]);Bt(e,a,n),e[_t]=t,e[te]=n}catch(l){Q(t,t.return,l)}}var Hr=!1,re=null;function zp(t){(t.tag===30||(t.subtreeFlags&33554432)!==0)&&(Hr=!0)}var Fe=null;function Op(){var t=Fe;return Fe=null,t}var Qt=0;function qo(t,e,n,a,o){return Qt=0,uh(t.child,e,n,a,o)}function uh(t,e,n,a,o){for(var l=!1;t!==null;){if(t.tag===5){var u=t.stateNode;if(a!==null){var r=Gd(u);a.push(r),r.view&&(l=!0)}else l||Gd(u).view&&(l=!0);Hr=!0,kh(u,Qt===0?e:e+"_"+Qt,n),Qt++}else(t.tag!==22||t.memoizedState===null)&&(t.tag===30&&o||uh(t.child,e,n,a,o)&&(l=!0));t=t.sibling}return l}function We(t,e){for(;t!==null;)t.tag===5?Zh(t.stateNode,t.memoizedProps):(t.tag!==22||t.memoizedState===null)&&(t.tag===30&&e||We(t.child,e)),t=t.sibling}function rr(t){if((t.subtreeFlags&18874368)!==0)for(t=t.child;t!==null;){if((t.tag!==22||t.memoizedState===null)&&(rr(t),t.tag===30&&(t.flags&18874368)!==0&&t.stateNode.paired)){var e=t.memoizedProps;if(e.name==null||e.name==="auto")throw Error(R(544));var n=e.name;e=xn(e.default,e.share),e!=="none"&&(qo(t,n,e,null,!1)||We(t.child,!1))}t=t.sibling}}function Rd(t,e){if(t.tag===30){var n=t.stateNode,a=t.memoizedProps,o=pn(a,n),l=xn(a.default,n.paired?a.share:a.enter);l!=="none"?qo(t,o,l,null,!1)?(rr(t),n.paired||e||Mo(t,a.onEnter)):We(t.child,!1):rr(t)}else if((t.subtreeFlags&33554432)!==0)for(t=t.child;t!==null;)Rd(t,e),t=t.sibling;else rr(t)}function Ed(t){if(re!==null&&re.size!==0){var e=re;if((t.subtreeFlags&18874368)!==0)for(t=t.child;t!==null;){if(t.tag!==22||t.memoizedState===null){if(t.tag===30&&(t.flags&18874368)!==0){var n=t.memoizedProps,a=n.name;if(a!=null&&a!=="auto"){var o=e.get(a);if(o!==void 0){var l=xn(n.default,n.share);if(l!=="none"&&(qo(t,a,l,null,!1)?(l=t.stateNode,o.paired=l,l.paired=o,Mo(t,n.onShare)):We(t.child,!1)),e.delete(a),e.size===0)break}}}Ed(t)}t=t.sibling}}}function Sd(t){if(t.tag===30){var e=t.memoizedProps,n=pn(e,t.stateNode),a=re!==null?re.get(n):void 0,o=xn(e.default,a!==void 0?e.share:e.exit);o!=="none"&&(qo(t,n,o,null,!1)?a!==void 0?(o=t.stateNode,a.paired=o,o.paired=a,re.delete(n),Mo(t,e.onShare)):Mo(t,e.onExit):We(t.child,!1)),re!==null&&Ed(t)}else if((t.subtreeFlags&33554432)!==0)for(t=t.child;t!==null;)Sd(t),t=t.sibling;else re!==null&&Ed(t)}function rh(t){for(t=t.child;t!==null;){if(t.tag===30){var e=t.memoizedProps,n=pn(e,t.stateNode);e=xn(e.default,e.update),t.flags&=-5,e!=="none"&&qo(t,n,e,t.memoizedState=[],!1)}else(t.subtreeFlags&33554432)!==0&&rh(t);t=t.sibling}}function wd(t){if((t.subtreeFlags&18874368)!==0)for(t=t.child;t!==null;){if(t.tag!==22||t.memoizedState===null){if(t.tag===30&&(t.flags&18874368)!==0){var e=t.stateNode;e.paired!==null&&(e.paired=null,We(t.child,!1))}wd(t)}t=t.sibling}}function ir(t){if(t.tag===30)t.stateNode.paired=null,We(t.child,!1),wd(t);else if((t.subtreeFlags&33554432)!==0)for(t=t.child;t!==null;)ir(t),t=t.sibling;else wd(t)}function ih(t){for(t=t.child;t!==null;)t.tag===30?We(t.child,!1):(t.subtreeFlags&33554432)!==0&&ih(t),t=t.sibling}function zs(t,e,n,a,o,l,u){for(var r=!1;e!==null;){if(e.tag===5){var i=e.stateNode;if(l!==null&&Qt<l.length){var c=l[Qt],s=Gd(i);(c.view||s.view)&&(r=!0);var m;if(m=(t.flags&4)===0)if(s.clip)m=!0;else{m=c.rect;var d=s.rect;m=m.y!==d.y||m.x!==d.x||m.height!==d.height||m.width!==d.width}m&&(t.flags|=4),s.abs?s=!c.abs:(c=c.rect,s=s.rect,s=c.height!==s.height||c.width!==s.width),s&&(t.flags|=32)}else t.flags|=32;(t.flags&4)!==0&&kh(i,Qt===0?n:n+"_"+Qt,o),r&&(t.flags&4)!==0||(Fe===null&&(Fe=[]),Fe.push(i,Qt===0?a:a+"_"+Qt,e.memoizedProps)),Qt++}else(e.tag!==22||e.memoizedState===null)&&(e.tag===30&&u?t.flags|=e.flags&32:zs(t,e.child,n,a,o,l,u)&&(r=!0));e=e.sibling}return r}function ch(t,e){for(t=t.child;t!==null;){if(t.tag===30){var n=t.memoizedProps,a=t.stateNode,o=pn(n,a),l=xn(n.default,n.update);if(e){a=a.clones;var u=a===null?null:a.map(Gv)}else u=t.memoizedState,t.memoizedState=null;a=t;var r=t.child;Qt=0,o=zs(a,r,o,o,l,u,!1),(t.flags&4)!==0&&o&&(e||Mo(t,n.onUpdate))}else(t.subtreeFlags&33554432)!==0&&ch(t,e);t=t.sibling}}var wt=!1,Z=!1,Xe=!1,Tc=!1,_p=typeof WeakSet=="function"?WeakSet:Set,Ct=null,Ye=!1,El=!1,Ur=!1,Cd=!1;function sv(t,e,n){if(t=t.containerInfo,Bd=Lo,t=$0(t),as(t)){if("selectionStart"in t)var a={start:t.selectionStart,end:t.selectionEnd};else t:{a=(a=t.ownerDocument)&&a.defaultView||window;var o=a.getSelection&&a.getSelection();if(o&&o.rangeCount!==0){a=o.anchorNode;var l=o.anchorOffset,u=o.focusNode;o=o.focusOffset;try{a.nodeType,u.nodeType}catch{a=null;break t}var r=0,i=-1,c=-1,s=0,m=0,d=t,b=null;e:for(;;){for(var g;d!==a||l!==0&&d.nodeType!==3||(i=r+l),d!==u||o!==0&&d.nodeType!==3||(c=r+o),d.nodeType===3&&(r+=d.nodeValue.length),(g=d.firstChild)!==null;)b=d,d=g;for(;;){if(d===t)break e;if(b===a&&++s===l&&(i=r),b===u&&++m===o&&(c=r),(g=d.nextSibling)!==null)break;d=b,b=d.parentNode}d=g}a=i===-1||c===-1?null:{start:i,end:c}}else a=null}a=a||{start:0,end:0}}else a=null;for(jd={focusedElem:t,selectionRange:a},Lo=!1,n=(n&335544064)===n,Ct=e,e=n?9270:1024;Ct!==null;){if(t=Ct,n&&(a=t.deletions,a!==null))for(l=0;l<a.length;l++)n&&Sd(a[l]);if(t.alternate===null&&(t.flags&2)!==0)n&&zp(t),ku(n);else{if(t.tag===22){if(a=t.alternate,t.memoizedState!==null){a!==null&&a.memoizedState===null&&n&&Sd(a),ku(n);continue}else if(a!==null&&a.memoizedState!==null){n&&zp(t),ku(n);continue}}a=t.child,(t.subtreeFlags&e)!==0&&a!==null?(a.return=t,Ct=a):(n&&rh(t),ku(n))}}re=null}function ku(t){for(;Ct!==null;){var e=Ct,n=t,a=e.alternate,o=e.flags;switch(e.tag){case 0:case 11:case 15:break;case 1:if((o&1024)!==0&&a!==null){n=void 0,o=a.memoizedProps,a=a.memoizedState;var l=e.stateNode;try{var u=Ca(e.type,o);n=l.getSnapshotBeforeUpdate(u,a),l.__reactInternalSnapshotBeforeUpdate=n}catch(r){Q(e,e.return,r)}}break;case 3:if((o&1024)!==0){if(a=e.stateNode.containerInfo,n=a.nodeType,n===9)Vd(a);else if(n===1)switch(a.nodeName){case"HEAD":case"HTML":case"BODY":Vd(a);break;default:a.textContent=""}}break;case 5:case 26:case 27:case 6:case 4:case 17:break;case 30:n&&a!==null&&(n=pn(a.memoizedProps,a.stateNode),o=e.memoizedProps,o=xn(o.default,o.update),o!=="none"&&qo(a,n,o,a.memoizedState=[],!0));break;default:if((o&1024)!==0)throw Error(R(163))}if(a=e.sibling,a!==null){a.return=e.return,Ct=a;break}Ct=e.return}}function dh(t,e,n){var a=n.flags;switch(n.tag){case 0:case 11:case 15:ke(t,n),a&4&&uu(5,n);break;case 1:if(ke(t,n),a&4)if(t=n.stateNode,e===null)try{t.componentDidMount()}catch(u){Q(n,n.return,u)}else{var o=Ca(n.type,e.memoizedProps);e=e.memoizedState;try{t.componentDidUpdate(o,e,t.__reactInternalSnapshotBeforeUpdate)}catch(u){Q(n,n.return,u)}}a&64&&nh(n),a&512&&Ze(n,n.return);break;case 3:if(ke(t,n),a&64&&(t=n.updateQueue,t!==null)){if(e=null,n.child!==null)switch(n.child.tag){case 27:case 5:e=n.child.stateNode;break;case 1:e=n.child.stateNode}try{mb(t,e)}catch(u){Q(n,n.return,u)}}break;case 27:e===null&&a&4&&lh(n);case 26:case 5:ke(t,n),e===null&&a&4&&vd(n),a&512&&Ze(n,n.return);break;case 12:ke(t,n);break;case 31:ke(t,n),a&4&&ph(t,n);break;case 13:ke(t,n),a&4&&bh(t,n),a&64&&(t=n.memoizedState,t!==null&&(t=t.dehydrated,t!==null&&(n=Sv.bind(null,n),n3(t,n))));break;case 22:if(a=n.memoizedState!==null||wt,!a){var l=e!==null&&e.memoizedState!==null||Z;e=wt,o=Z,wt=a,(Z=l)&&!o?(a=2,(n.subtreeFlags&8772)!==0&&(a|=1),Le(t,n,a)):ke(t,n),wt=e,Z=o}break;case 30:ke(t,n),a&512&&Ze(n,n.return);break;case 7:a&512&&Ze(n,n.return);default:ke(t,n)}}function Dd(t,e){for(t=t.child;t!==null;)sh(t,e),t=t.sibling}function sh(t,e){switch(t.tag){case 5:case 26:try{var n=t.stateNode;if(e){var a=n.style;typeof a.setProperty=="function"?a.setProperty("display","none","important"):a.display="none"}else{var o=t.stateNode,l=t.memoizedProps.style,u=l!=null&&l.hasOwnProperty("display")?l.display:null;o.style.display=u==null||typeof u=="boolean"?"":(""+u).trim()}}catch(i){Q(t,t.return,i)}Td(t,e);break;case 6:try{t.stateNode.nodeValue=e?"":t.memoizedProps,V=!0}catch(i){Q(t,t.return,i)}break;case 18:try{var r=t.stateNode;e?Kp(r,!0):Kp(t.stateNode,!1)}catch(i){Q(t,t.return,i)}break;case 22:case 23:t.memoizedState===null&&Dd(t,e);break;default:Dd(t,e)}}function Td(t,e){if(t.subtreeFlags&67108864)for(t=t.child;t!==null;){t:{var n=t,a=e;switch(n.tag){case 4:sh(n,a);break t;case 22:n.memoizedState===null&&Td(n,a);break t;default:Td(n,a)}}t=t.sibling}}function mh(t){var e=t.alternate;e!==null&&(t.alternate=null,mh(e)),t.child=null,t.deletions=null,t.sibling=null,t.tag===5&&(e=t.stateNode,e!==null&&Fr(e)),t.stateNode=null,t.return=null,t.dependencies=null,t.memoizedProps=null,t.memoizedState=null,t.pendingProps=null,t.stateNode=null,t.updateQueue=null}var it=null,$t=!1;function _e(t,e,n){for(n=n.child;n!==null;)fh(t,e,n),n=n.sibling}function fh(t,e,n){if(de&&typeof de.onCommitFiberUnmount=="function")try{de.onCommitFiberUnmount(Wl,n)}catch{}switch(n.tag){case 26:Z||Ot(n,e),_e(t,e,n),n.memoizedState?n.memoizedState.count--:n.stateNode&&!Z&&(n=n.stateNode,n.parentNode.removeChild(n));break;case 27:Z||Ot(n,e),Ol(n);var a=it,o=$t;ea(n.type)&&(it=n.stateNode,$t=!1),_e(t,e,n),tg(n.stateNode,n.type,n.memoizedProps),it=a,$t=o;break;case 5:Z||Ot(n,e),Ol(n);case 6:if(n.tag===6&&Ol(n),a=it,o=$t,it=null,_e(t,e,n),it=a,$t=o,it!==null)if($t)try{(it.nodeType===9?it.body:it.nodeName==="HTML"?it.ownerDocument.body:it).removeChild(n.stateNode),V=!0}catch(l){Q(n,e,l)}else try{it.removeChild(n.stateNode),V=!0}catch(l){Q(n,e,l)}break;case 18:it!==null&&($t?(t=it,$p(t.nodeType===9?t.body:t.nodeName==="HTML"?t.ownerDocument.body:t,n.stateNode),Ho(t)):$p(it,n.stateNode));break;case 4:a=it,o=$t,it=n.stateNode.containerInfo,$t=!0,_e(t,e,n),it=a,$t=o;break;case 0:case 11:case 14:case 15:In(2,n,e),Z||In(4,n,e),_e(t,e,n);break;case 1:Z||(Ot(n,e),a=n.stateNode,typeof a.componentWillUnmount=="function"&&ah(n,e,a)),_e(t,e,n);break;case 21:_e(t,e,n);break;case 22:Z=(a=Z)||n.memoizedState!==null,_e(t,e,n),Z=a;break;case 30:Ot(n,e),_e(t,e,n);break;case 7:Z||Ot(n,e),_e(t,e,n);break;default:_e(t,e,n)}}function ph(t,e){if(e.memoizedState===null&&(t=e.alternate,t!==null&&(t=t.memoizedState,t!==null))){t=t.dehydrated;try{Ho(t)}catch(n){Q(e,e.return,n)}}}function bh(t,e){if(e.memoizedState===null&&(t=e.alternate,t!==null&&(t=t.memoizedState,t!==null&&(t=t.dehydrated,t!==null))))try{Ho(t)}catch(n){Q(e,e.return,n)}}function mv(t){switch(t.tag){case 31:case 13:case 19:var e=t.stateNode;return e===null&&(e=t.stateNode=new _p),e;case 22:return t=t.stateNode,e=t._retryCache,e===null&&(e=t._retryCache=new _p),e;default:throw Error(R(435,t.tag))}}function Zu(t,e){var n=mv(t);e.forEach(function(a){if(!n.has(a)){n.add(a);var o=wv.bind(null,t,a);a.then(o,o)}})}function kt(t,e,n){var a=e.deletions;if(a!==null)for(var o=0;o<a.length;o++){var l=a[o],u=t,r=e,i=r;t:for(;i!==null;){switch(i.tag){case 27:if(ea(i.type)){it=i.stateNode,$t=!1;break t}break;case 5:it=i.stateNode,$t=!1;break t;case 3:case 4:it=i.stateNode.containerInfo,$t=!0;break t}i=i.return}if(it===null)throw Error(R(160));fh(u,r,l),it=null,$t=!1,u=l.alternate,u!==null&&(u.return=null),l.return=null}if(e.subtreeFlags&13886)for(e=e.child;e!==null;)hh(e,t,n),e=e.sibling}var He=null;function hh(t,e,n){var a=t.alternate,o=t.flags;switch(t.tag){case 0:case 11:case 14:case 15:if(o&4&&(a=t.updateQueue,a=a!==null?a.events:null,a!==null))for(var l=0;l<a.length;l++){var u=a[l];u.ref.impl=u.nextImpl}kt(e,t,n),Zt(t),o&4&&(In(3,t,t.return),uu(3,t),In(5,t,t.return));break;case 1:kt(e,t,n),Zt(t),o&512&&(Z||a===null||Ot(a,a.return)),o&64&&wt&&(t=t.updateQueue,t!==null&&(e=t.callbacks,e!==null&&(n=t.shared.hiddenCallbacks,t.shared.hiddenCallbacks=n===null?e:n.concat(e))));break;case 26:if(l=He,kt(e,t,n),Zt(t),o&512&&(Z||a===null||Ot(a,a.return)),o&4)if(o=a!==null?a.memoizedState:null,n=t.memoizedState,a===null)if(n===null)if(t.stateNode===null)if(wt)t.stateNode=Yh(t.type,t.memoizedProps,e.containerInfo,t);else{t:{e=t.type,n=t.memoizedProps,o=l.ownerDocument||l;e:switch(e){case"title":a=o.getElementsByTagName("title")[0],(!a||a[nu]||a[_t]||a.namespaceURI==="http://www.w3.org/2000/svg"||a.hasAttribute("itemprop"))&&(a=o.createElement(e),o.head.insertBefore(a,o.querySelector("head > title"))),Bt(a,e,n),a[_t]=t,Dt(a),e=a;break t;case"link":if(l=a0("link","href",o).get(e+(n.href||""))){for(u=0;u<l.length;u++)if(a=l[u],a.getAttribute("href")===(n.href==null||n.href===""?null:n.href)&&a.getAttribute("rel")===(n.rel==null?null:n.rel)&&a.getAttribute("title")===(n.title==null?null:n.title)&&a.getAttribute("crossorigin")===(n.crossOrigin==null?null:n.crossOrigin)){l.splice(u,1);break e}}a=o.createElement(e),Bt(a,e,n),o.head.appendChild(a);break;case"meta":if(l=a0("meta","content",o).get(e+(n.content||""))){for(u=0;u<l.length;u++)if(a=l[u],a.getAttribute("content")===(n.content==null?null:""+n.content)&&a.getAttribute("name")===(n.name==null?null:n.name)&&a.getAttribute("property")===(n.property==null?null:n.property)&&a.getAttribute("http-equiv")===(n.httpEquiv==null?null:n.httpEquiv)&&a.getAttribute("charset")===(n.charSet==null?null:n.charSet)){l.splice(u,1);break e}}a=o.createElement(e),Bt(a,e,n),o.head.appendChild(a);break;default:throw Error(R(468,e))}a[_t]=t,Dt(a),e=a}t.stateNode=e}else wt||kd(l,t.type,t.stateNode);else t.stateNode=n0(l,n,t.memoizedProps);else o!==n?(o===null?(e=a.stateNode,e===null||Z||e.parentNode.removeChild(e)):o.count--,n===null?wt||kd(l,t.type,t.stateNode):n0(l,n,t.memoizedProps)):n===null&&t.stateNode!==null&&Cc(t,t.memoizedProps,a.memoizedProps);break;case 27:kt(e,t,n),Zt(t),o&512&&(Z||a===null||Ot(a,a.return)),a!==null&&o&4&&Cc(t,t.memoizedProps,a.memoizedProps);break;case 5:if(l=Xe,Xe=!1,kt(e,t,n),Xe=l,Zt(t),o&512&&(Z||a===null||Ot(a,a.return)),t.flags&32){e=t.stateNode;try{Co(e,""),V=!0}catch(s){Q(t,t.return,s)}}o&4&&t.stateNode!=null&&(e=t.memoizedProps,Cc(t,e,a!==null?a.memoizedProps:e)),o&1024&&(Tc=!0);break;case 6:if(kt(e,t,n),Zt(t),o&4){if(t.stateNode===null)throw Error(R(162));e=t.memoizedProps,n=t.stateNode;try{n.nodeValue=e,V=!0}catch(s){Q(t,t.return,s)}}break;case 3:if(V=!1,mr=null,l=He,He=$l(e.containerInfo),kt(e,t,n),He=l,Zt(t),o&4&&a!==null&&a.memoizedState.isDehydrated)try{Ho(e.containerInfo)}catch(s){Q(t,t.return,s)}Tc&&(Tc=!1,gh(t)),V=!1;break;case 4:o=Xe,Xe=wt,a=qf(),l=He,He=$l(t.stateNode.containerInfo),kt(e,t,n),Zt(t),He=l,V&&El&&(Ur=!0),V=a,Xe=o;break;case 12:kt(e,t,n),Zt(t);break;case 31:kt(e,t,n),Zt(t),o&4&&(e=t.updateQueue,e!==null&&(t.updateQueue=null,Zu(t,e)));break;case 13:kt(e,t,n),Zt(t),t.child.flags&8192&&t.memoizedState!==null!=(a!==null&&a.memoizedState!==null)&&(li=ce()),o&4&&(e=t.updateQueue,e!==null&&(t.updateQueue=null,Zu(t,e)));break;case 22:l=t.memoizedState!==null,u=a!==null&&a.memoizedState!==null;var r=wt,i=Z,c=Xe;wt=r||l,Xe=c||l,Z=i||u,kt(e,t,n),Z=i,Xe=c,wt=r,Zt(t),o&8192&&(e=t.stateNode,e._visibility=l?e._visibility&-2:e._visibility|1,!l||a===null||u||wt||Z||(e=u||Z,n=wt,a=Z,wt=l||wt,Z=e,Nn(t,2),wt=n,Z=a),!l&&Xe||Dd(t,l)),o&4&&(e=t.updateQueue,e!==null&&(n=e.retryQueue,n!==null&&(e.retryQueue=null,Zu(t,n))));break;case 19:kt(e,t,n),Zt(t),o&4&&(e=t.updateQueue,e!==null&&(t.updateQueue=null,Zu(t,e)));break;case 30:o&512&&(Z||a===null||Ot(a,a.return)),o=qf(),l=El,u=(n&335544064)===n,r=t.memoizedProps,El=u&&xn(r.default,r.update)!=="none",kt(e,t,n),Zt(t),u&&a!==null&&V&&(t.flags|=4),El=l,V=o;break;case 21:break;case 7:o&512&&(Z||a===null||Ot(a,a.return)),a&&a.stateNode!==null&&(a.stateNode._fragmentFiber=t);default:kt(e,t,n),Zt(t)}}function Zt(t){var e=t.flags;if(e&2){try{for(var n,a=t.return;a!==null;){if(oh(a)){n=a;break}a=a.return}a=null;for(var o=t.return;o!==null;){if(As(o)){var l=o.stateNode;a===null?a=[l]:a.push(l)}if(Ns(o))break;o=o.return}var u=a;if(n==null)throw Error(R(160));switch(n.tag){case 27:var r=n.stateNode,i=Dc(t);Lr(t,i,r,u);break;case 5:var c=n.stateNode;n.flags&32&&(Co(c,""),n.flags&=-33);var s=Dc(t);Lr(t,s,c,u);break;case 3:case 4:var m=n.stateNode.containerInfo,d=Dc(t);xd(t,d,m,u);break;default:throw Error(R(161))}}catch(b){Q(t,t.return,b)}t.flags&=-3}e&4096&&(t.flags&=-4097)}function gh(t){if(t.subtreeFlags&1024)for(t=t.child;t!==null;){var e=t;gh(e),e.tag===5&&e.flags&1024&&(e=e.stateNode,Lo=!0,e.reset(),Lo=!1),t=t.sibling}}function Qa(t,e){if(e.subtreeFlags&9270)for(e=e.child;e!==null;)yh(e,t),e=e.sibling;else ch(e,!1)}function yh(t,e){var n=t.alternate;if(n===null)Rd(t,!1);else switch(t.tag){case 3:if(Cd=Ye=!1,Op(),Qa(e,t),!Ye&&!Ur){if(t=Fe,t!==null)for(var a=0;a<t.length;a+=3){n=t[a];var o=t[a+1];Zh(n,t[a+2]),n=n.ownerDocument.documentElement,n!==null&&n.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group("+o+")"})}t=e.containerInfo,t=t.nodeType===9?t.documentElement:t.ownerDocument.documentElement,t!==null&&t.style.viewTransitionName===""&&(t.style.viewTransitionName="none",t.animate({opacity:[0,0],pointerEvents:["none","none"]},{duration:0,fill:"forwards",pseudoElement:"::view-transition-group(root)"}),t.animate({width:[0,0],height:[0,0]},{duration:0,fill:"forwards",pseudoElement:"::view-transition"})),Cd=!0}Fe=null;break;case 5:Qa(e,t);break;case 4:a=Ye,Ye=!1,Qa(e,t),Ye&&(Ur=!0),Ye=a;break;case 22:t.memoizedState===null&&(n.memoizedState!==null?Rd(t,!1):Qa(e,t));break;case 30:a=Ye,o=Op(),Ye=!1,Qa(e,t),Ye&&(t.flags|=4);var l=t.memoizedProps,u=t.stateNode;e=pn(l,u),u=pn(n.memoizedProps,u);var r=xn(l.default,l.update);r==="none"?e=!1:(l=n.memoizedState,n.memoizedState=null,n=t.child,Qt=0,e=zs(t,n,e,u,r,l,!0),Qt!==(l===null?0:l.length)&&(t.flags|=32)),(t.flags&4)!==0&&e?(Mo(t,t.memoizedProps.onUpdate),Fe=o):o!==null&&(o.push.apply(o,Fe),Fe=o),Ye=(t.flags&32)!==0?!0:a;break;default:Qa(e,t)}}function ke(t,e){if(e.subtreeFlags&8772)for(e=e.child;e!==null;)dh(t,e.alternate,e),e=e.sibling}function Nn(t,e){for(t=t.child;t!==null;){var n=t,a=e;switch(n.tag){case 0:case 11:case 14:case 15:In(4,n,n.return),Nn(n,a);break;case 1:Ot(n,n.return);var o=n.stateNode;typeof o.componentWillUnmount=="function"&&ah(n,n.return,o),Nn(n,a);break;case 27:(a&2)!==0&&tg(n.stateNode,n.type,n.memoizedProps);case 5:Ot(n,n.return),n.tag!==5&&n.tag!==27||Ol(n),Nn(n,a);break;case 6:Ol(n);break;case 26:Ot(n,n.return),o=n.stateNode,n.memoizedState!==null||o===null||Z||o.parentNode.removeChild(o),Nn(n,a);break;case 22:n.memoizedState===null&&Nn(n,a);break;case 30:Ot(n,n.return),Nn(n,a);break;case 7:Ot(n,n.return);default:Nn(n,a)}t=t.sibling}}function Le(t,e,n){for(n=(e.subtreeFlags&8772)!==0?n:n&-2,e=e.child;e!==null;){var a=e.alternate,o=t,l=e,u=l.flags,r=(n&1)!==0;switch(l.tag){case 0:case 11:case 15:Le(o,l,n),uu(4,l);break;case 1:if(Le(o,l,n),a=l,o=a.stateNode,typeof o.componentDidMount=="function")try{o.componentDidMount()}catch(s){Q(a,a.return,s)}if(a=l,o=a.updateQueue,o!==null){var i=a.stateNode;try{var c=o.shared.hiddenCallbacks;if(c!==null)for(o.shared.hiddenCallbacks=null,o=0;o<c.length;o++)sb(c[o],i)}catch(s){Q(a,a.return,s)}}r&&u&64&&nh(l),Ze(l,l.return);break;case 27:(n&2)!==0&&lh(l);case 5:l.tag!==5&&l.tag!==27||Ap(l),Le(o,l,n),r&&a===null&&u&4&&vd(l),Ze(l,l.return);break;case 6:Ap(l);break;case 26:i=l.stateNode,l.memoizedState!==null||i===null||wt||kd($l(i.ownerDocument),l.type,i),Le(o,l,n),r&&a===null&&u&4&&vd(l),Ze(l,l.return);break;case 12:Le(o,l,n);break;case 31:Le(o,l,n),r&&u&4&&ph(o,l);break;case 13:Le(o,l,n),r&&u&4&&bh(o,l);break;case 22:l.memoizedState===null&&Le(o,l,n),Ze(l,l.return);break;case 30:Le(o,l,n),Ze(l,l.return);break;case 7:Ze(l,l.return);default:Le(o,l,n)}e=e.sibling}}function Os(t,e){var n=null;t!==null&&t.memoizedState!==null&&t.memoizedState.cachePool!==null&&(n=t.memoizedState.cachePool.pool),t=null,e.memoizedState!==null&&e.memoizedState.cachePool!==null&&(t=e.memoizedState.cachePool.pool),t!==n&&(t!=null&&t.refCount++,n!=null&&ou(n))}function _s(t,e){t=null,e.alternate!==null&&(t=e.alternate.memoizedState.cache),e=e.memoizedState.cache,e!==t&&(e.refCount++,t!=null&&ou(t))}function Re(t,e,n,a){var o=(n&335544064)===n;if(e.subtreeFlags&(o?10262:10256))for(e=e.child;e!==null;)vh(t,e,n,a),e=e.sibling;else o&&ih(e)}function vh(t,e,n,a){var o=(n&335544064)===n;o&&e.alternate===null&&e.return!==null&&e.return.alternate!==null&&ir(e);var l=e.flags;switch(e.tag){case 0:case 11:case 15:Re(t,e,n,a),l&2048&&uu(9,e);break;case 1:Re(t,e,n,a);break;case 3:Re(t,e,n,a),o&&Cd&&(t=t.containerInfo,t=t.nodeType===9?t.body:t.nodeName==="HTML"?t.ownerDocument.body:t,t.style.viewTransitionName==="root"&&(t.style.viewTransitionName=""),t=t.ownerDocument.documentElement,t!==null&&t.style.viewTransitionName==="none"&&(t.style.viewTransitionName="")),l&2048&&(l=null,e.alternate!==null&&(l=e.alternate.memoizedState.cache),e=e.memoizedState.cache,e!==l&&(e.refCount++,l!=null&&ou(l)));break;case 12:if(l&2048){Re(t,e,n,a),l=e.stateNode;try{var u=e.memoizedProps,r=u.id,i=u.onPostCommit;typeof i=="function"&&i(r,e.alternate===null?"mount":"update",l.passiveEffectDuration,-0)}catch(c){Q(e,e.return,c)}}else Re(t,e,n,a);break;case 31:Re(t,e,n,a);break;case 13:Re(t,e,n,a);break;case 23:break;case 22:u=e.stateNode,r=e.alternate,e.memoizedState!==null?(o&&r!==null&&r.memoizedState===null&&ir(r),u._visibility&2?Re(t,e,n,a):_l(t,e)):(o&&r!==null&&r.memoizedState!==null&&ir(e),u._visibility&2?Re(t,e,n,a):(u._visibility|=2,Ia(t,e,n,a,(e.subtreeFlags&10256)!==0||!1))),l&2048&&Os(r,e);break;case 24:Re(t,e,n,a),l&2048&&_s(e.alternate,e);break;case 30:o&&(l=e.alternate,l!==null&&(We(l.child,!0),We(e.child,!0))),Re(t,e,n,a);break;default:Re(t,e,n,a)}}function Ia(t,e,n,a,o){for(o=o&&((e.subtreeFlags&10256)!==0||!1),e=e.child;e!==null;){var l=t,u=e,r=n,i=a,c=u.flags;switch(u.tag){case 0:case 11:case 15:Ia(l,u,r,i,o),uu(8,u);break;case 23:break;case 22:var s=u.stateNode;u.memoizedState!==null?s._visibility&2?Ia(l,u,r,i,o):_l(l,u):(s._visibility|=2,Ia(l,u,r,i,o)),o&&c&2048&&Os(u.alternate,u);break;case 24:Ia(l,u,r,i,o),o&&c&2048&&_s(u.alternate,u);break;default:Ia(l,u,r,i,o)}e=e.sibling}}function _l(t,e){if(e.subtreeFlags&10256)for(e=e.child;e!==null;){var n=t,a=e,o=a.flags;switch(a.tag){case 22:_l(n,a),o&2048&&Os(a.alternate,a);break;case 24:_l(n,a),o&2048&&_s(a.alternate,a);break;default:_l(n,a)}e=e.sibling}}var sa=8192;function ia(t,e,n){if(t.subtreeFlags&sa)for(t=t.child;t!==null;)xh(t,e,n),t=t.sibling}function xh(t,e,n){switch(t.tag){case 26:ia(t,e,n),t.flags&sa&&(t.memoizedState!==null?h3(n,He,t.memoizedState,t.memoizedProps):(t=t.stateNode,(e&335544128)===e&&l0(n,t)));break;case 5:ia(t,e,n),t.flags&sa&&(t=t.stateNode,(e&335544128)===e&&l0(n,t));break;case 3:case 4:var a=He;He=$l(t.stateNode.containerInfo),ia(t,e,n),He=a;break;case 22:t.memoizedState===null&&(a=t.alternate,a!==null&&a.memoizedState!==null?(a=sa,sa=16777216,ia(t,e,n),sa=a):ia(t,e,n));break;case 30:if((t.flags&sa)!==0&&(a=t.memoizedProps.name,a!=null&&a!=="auto")){var o=t.stateNode;o.paired=null,re===null&&(re=new Map),re.set(a,o)}ia(t,e,n);break;default:ia(t,e,n)}}function Rh(t){var e=t.alternate;if(e!==null&&(t=e.child,t!==null)){e.child=null;do e=t.sibling,t.sibling=null,t=e;while(t!==null)}}function bl(t){var e=t.deletions;if((t.flags&16)!==0){if(e!==null)for(var n=0;n<e.length;n++){var a=e[n];Ct=a,Sh(a,t)}Rh(t)}if(t.subtreeFlags&10256)for(t=t.child;t!==null;)Eh(t),t=t.sibling}function Eh(t){switch(t.tag){case 0:case 11:case 15:bl(t),t.flags&2048&&In(9,t,t.return);break;case 3:bl(t);break;case 12:bl(t);break;case 22:var e=t.stateNode;t.memoizedState!==null&&e._visibility&2&&(t.return===null||t.return.tag!==13)?(e._visibility&=-3,cr(t)):bl(t);break;default:bl(t)}}function cr(t){var e=t.deletions;if((t.flags&16)!==0){if(e!==null)for(var n=0;n<e.length;n++){var a=e[n];Ct=a,Sh(a,t)}Rh(t)}for(t=t.child;t!==null;){switch(e=t,e.tag){case 0:case 11:case 15:In(8,e,e.return),cr(e);break;case 22:n=e.stateNode,n._visibility&2&&(n._visibility&=-3,cr(e));break;default:cr(e)}t=t.sibling}}function Sh(t,e){for(;Ct!==null;){var n=Ct;switch(n.tag){case 0:case 11:case 15:In(8,n,e);break;case 23:case 22:if(n.memoizedState!==null&&n.memoizedState.cachePool!==null){var a=n.memoizedState.cachePool.pool;a!=null&&a.refCount++}break;case 24:ou(n.memoizedState.cache)}if(a=n.child,a!==null)a.return=n,Ct=a;else t:for(n=t;Ct!==null;){a=Ct;var o=a.sibling,l=a.return;if(mh(a),a===n){Ct=null;break t}if(o!==null){o.return=l,Ct=o;break t}Ct=l}}}var fv={getCacheForType:function(t){var e=Lt(ht),n=e.data.get(t);return n===void 0&&(n=t(),e.data.set(t,n)),n},cacheSignal:function(){return Lt(ht).controller.signal}},pv=typeof WeakMap=="function"?WeakMap:Map,Y=0,W=null,H=null,U=0,$=0,oe=null,Un=!1,Go=!1,Ls=!1,yn=0,st=0,Wn=0,ya=0,Br=0,ie=0,To=0,Ll=null,Kt=null,Md=!1,li=0,wh=0,jr=1/0,qr=null,Zn=null,ct=0,Be=null,Da=null,Ie=0,Nd=0,Ad=null,Ch=null,xo=null,Ro=null,Eo=null,Hl=0,dr=null;function me(){return(Y&2)!==0&&U!==0?U&-U:N.T!==null?Us():N0()}function Dh(){if(ie===0)if((U&536870912)===0||_){var t=Ou;Ou<<=1,(Ou&3932160)===0&&(Ou=262144),ie=t}else ie=536870912;return t=jt.current,t!==null&&(t.flags|=32),ie}function Mo(t,e){if(e!=null){var n=t.stateNode,a=n.ref;a===null&&(a=n.ref=Ph(pn(t.memoizedProps,n))),Ro===null&&(Ro=[]),Ro.push(e.bind(null,a))}}function It(t,e,n){(t===W&&($===2||$===9)||t.cancelPendingCommit!==null)&&(No(t,0),Bn(t,U,ie,!1)),eu(t,n),((Y&2)===0||t!==W)&&(t===W&&((Y&2)===0&&(ya|=n),st===4&&Bn(t,U,ie,!1)),en(t))}function Th(t,e,n){if((Y&6)!==0)throw Error(R(327));var a=!n&&(e&127)===0&&(e&t.expiredLanes)===0||tu(t,e),o=a?gv(t,e):Mc(t,e,!0),l=a;do{if(o===0){Go&&!a&&Bn(t,e,0,!1);break}else{if(n=t.current.alternate,l&&!bv(n)){o=Mc(t,e,!1),l=!1;continue}if(o===2){if(l=e,t.errorRecoveryDisabledLanes&l)var u=0;else u=t.pendingLanes&-536870913,u=u!==0?u:u&536870912?536870912:0;if(u!==0){e=u;t:{var r=t;o=Ll;var i=r.current.memoizedState.isDehydrated;if(i&&(No(r,u).flags|=256),u=Mc(r,u,!1),u!==2&&u!==6){if(Ls&&!i){r.errorRecoveryDisabledLanes|=l,ya|=l,o=4;break t}l=Kt,Kt=o,l!==null&&(Kt===null?Kt=l:Kt.push.apply(Kt,l))}o=u}if(l=!1,o!==2)continue}}if(o===1){No(t,0),Bn(t,e,0,!0);break}t:{switch(a=t,l=o,l){case 0:case 1:throw Error(R(345));case 4:if((e&4194048)!==e&&(e&62914560)!==e)break;case 6:Bn(a,e,ie,!Un);break t;case 2:Kt=null;break;case 3:case 5:break;default:throw Error(R(329))}if((e&62914560)===e&&(o=li+300-ce(),10<o)){if(Bn(a,e,ie,!Un),Zr(a,0,!0)!==0)break t;Ie=e,a.timeoutHandle=js(Lp.bind(null,a,n,Kt,qr,Md,e,ie,ya,To,Un,l,"Throttled",-0,0),o);break t}Lp(a,n,Kt,qr,Md,e,ie,ya,To,Un,l,null,-0,0)}}break}while(!0);en(t)}function Lp(t,e,n,a,o,l,u,r,i,c,s,m,d,b){t.timeoutHandle=-1;var g=e.subtreeFlags,x=(l&335544064)===l;if(m=null,(x||g&8192||(g&16785408)===16785408)&&(m={stylesheets:null,count:0,imgCount:0,imgBytes:0,suspenseyImages:[],waitingForImages:!0,waitingForViewTransition:!1,unsuspend:$e},re=null,xh(e,l,m),x&&(g=m,x=t.containerInfo,x=(x.nodeType===9?x:x.ownerDocument).__reactViewTransition,x!=null&&(g.count++,g.waitingForViewTransition=!0,g=Kl.bind(g),x.finished.then(g,g))),g=(l&62914560)===l?li-ce():(l&4194048)===l?wh-ce():0,g=g3(m,g),g!==null)){Ie=l,t.cancelPendingCommit=g(Up.bind(null,t,e,l,n,a,o,u,r,i,c,s,m,null,d,b)),Bn(t,l,u,!c);return}Up(t,e,l,n,a,o,u,r,i,c,s,m)}function bv(t){for(var e=t;;){var n=e.tag;if((n===0||n===11||n===15)&&e.flags&16384&&(n=e.updateQueue,n!==null&&(n=n.stores,n!==null)))for(var a=0;a<n.length;a++){var o=n[a],l=o.getSnapshot;o=o.value;try{if(!fe(l(),o))return!1}catch{return!1}}if(n=e.child,e.subtreeFlags&16384&&n!==null)n.return=e,e=n;else{if(e===t)break;for(;e.sibling===null;){if(e.return===null||e.return===t)return!0;e=e.return}e.sibling.return=e.return,e=e.sibling}}return!0}function Bn(t,e,n,a){e=w0(t,e),e&=~Br,e&=~ya,t.suspendedLanes|=e,t.pingedLanes&=~e,a&&(t.warmLanes|=e),a=t.expirationTimes;for(var o=e;0<o;){var l=31-se(o),u=1<<l;a[l]=-1,o&=~u}n!==0&&D0(t,n,e)}function ui(){return(Y&6)===0?(ru(0,!1),!1):!0}function Hs(){if(H!==null){if($===0)var t=H.return;else t=H,dn=za=null,ys(t),go=null,Xl=0,t=H;for(;t!==null;)eh(t.alternate,t),t=t.return;H=null}}function No(t,e){var n=t.timeoutHandle;return n!==-1&&(t.timeoutHandle=-1,Bv(n)),n=t.cancelPendingCommit,n!==null&&(t.cancelPendingCommit=null,n()),Ie=0,Hs(),W=t,H=n=sn(t.current,null),U=e,$=0,oe=null,Un=!1,Go=tu(t,e),Ls=!1,To=ie=Br=ya=Wn=st=0,Kt=Ll=null,Md=!1,yn=w0(t,e),Qr(),n}function Mh(t,e){z=null,N.H=zr,e===jo||e===Wr?(e=rp(),$=3):e===ds?(e=rp(),$=4):$=e===Ds?8:e!==null&&typeof e=="object"&&typeof e.then=="function"?6:1,oe=e,H===null&&(st=1,Or(t,De(e,t.current)))}function Nh(){var t=jt.current;return t===null?!0:(U&4194048)===U?Xt===null:(U&62914560)===U||(U&536870912)!==0?t===Xt:!1}function Ah(){var t=N.H;return N.H=zr,t===null?zr:t}function zh(){var t=N.A;return N.A=fv,t}function Gr(){st=4,Un||(U&4194048)!==U&&jt.current!==null||(Go=!0),(Wn&134217727)===0&&(ya&134217727)===0||W===null||Bn(W,U,ie,!1)}function Mc(t,e,n){var a=Y;Y|=2;var o=Ah(),l=zh();(W!==t||U!==e)&&(qr=null,No(t,e)),e=!1;var u=st;t:do try{if($!==0&&H!==null){var r=H,i=oe;switch($){case 8:Hs(),u=6;break t;case 3:case 2:case 9:case 6:jt.current===null&&(e=!0);var c=$;if($=0,oe=null,mo(t,r,i,c),n&&Go){u=0;break t}break;default:c=$,$=0,oe=null,mo(t,r,i,c)}}hv(),u=st;break}catch(s){Mh(t,s)}while(!0);return e&&t.shellSuspendCounter++,dn=za=null,Y=a,N.H=o,N.A=l,H===null&&(W=null,U=0,Qr()),u}function hv(){for(;H!==null;)Oh(H)}function gv(t,e){var n=Y;Y|=2;var a=Ah(),o=zh();W!==t||U!==e?(qr=null,jr=ce()+500,No(t,e)):Go=tu(t,e);t:do try{if($!==0&&H!==null){e=H;var l=oe;e:switch($){case 1:$=0,oe=null,mo(t,e,l,1);break;case 2:case 9:if(up(l)){$=0,oe=null,Hp(e);break}e=function(){$!==2&&$!==9||W!==t||($=7),en(t)},l.then(e,e);break t;case 3:$=7;break t;case 4:$=5;break t;case 7:up(l)?($=0,oe=null,Hp(e)):($=0,oe=null,mo(t,e,l,7));break;case 5:var u=null;switch(H.tag){case 26:u=H.memoizedState;case 5:case 27:var r=H;if(u?ag(u):r.stateNode.complete){$=0,oe=null;var i=r.sibling;if(i!==null)H=i;else{var c=r.return;c!==null?(H=c,ri(c)):H=null}break e}}$=0,oe=null,mo(t,e,l,5);break;case 6:$=0,oe=null,mo(t,e,l,6);break;case 8:Hs(),st=6;break t;default:throw Error(R(462))}}yv();break}catch(s){Mh(t,s)}while(!0);return dn=za=null,N.H=a,N.A=o,Y=n,H!==null?0:(W=null,U=0,Qr(),st)}function yv(){for(;H!==null&&!H1();)Oh(H)}function Oh(t){var e=th(t.alternate,t,yn);t.memoizedProps=t.pendingProps,e===null?ri(t):H=e}function Hp(t){var e=t,n=e.alternate;switch(e.tag){case 15:case 0:e=Sp(n,e,e.pendingProps,e.type,void 0,U);break;case 11:e=Sp(n,e,e.pendingProps,e.type.render,e.ref,U);break;case 5:ys(e);var a=e;a===Tt&&(_?(wr(a),a.tag===5&&a.stateNode!=null&&(ot=a.stateNode)):(wr(a),_=!0));default:eh(n,e),e=H=nb(e,yn),e=th(n,e,yn)}t.memoizedProps=t.pendingProps,e===null?ri(t):H=e}function mo(t,e,n,a){dn=za=null,ys(e),go=null,Xl=0;var o=e.return;try{if(lv(t,o,e,n,U)){st=1,Or(t,De(n,t.current)),H=null;return}}catch(l){if(o!==null)throw H=o,l;st=1,Or(t,De(n,t.current)),H=null;return}e.flags&32768?(_||a===1?t=!0:Go||(U&536870912)!==0?t=!1:(Un=t=!0,(a===2||a===9||a===3||a===6)&&(a=jt.current,a!==null&&a.tag===13&&(a.flags|=16384))),_h(e,t)):ri(e)}function ri(t){var e=t;do{if((e.flags&32768)!==0){_h(e,Un);return}t=e.return;var n=cv(e.alternate,e,yn);if(n!==null){H=n;return}if(e=e.sibling,e!==null){H=e;return}H=e=t}while(e!==null);st===0&&(st=5)}function _h(t,e){do{var n=dv(t.alternate,t);if(n!==null){n.flags&=32767,H=n;return}if(n=t.return,n!==null&&(n.flags|=32768,n.subtreeFlags=0,n.deletions=null),!e&&(t=t.sibling,t!==null)){H=t;return}H=t=n}while(t!==null);st=6,H=null}function Up(t,e,n,a,o,l,u,r,i,c,s,m){t.cancelPendingCommit=null;do ii();while(ct!==0);if((Y&6)!==0)throw Error(R(327));if(e!==null){if(e===t.current)throw Error(R(177));t===W&&(H=W=null,U=0),Da=e,Be=t,Ie=n,Ad=o,Ch=a,vv(t,e,n,u,r,i,m)}}function vv(t,e,n,a,o,l,u){var r=e.lanes|e.childLanes;if(Nd=r,r|=os,Z1(t,n,r,a,o,l),Ro=null,(n&335544064)===n?(Eo=P4(t),a=10262):(Eo=null,a=10256),(e.subtreeFlags&a)!==0||(e.flags&a)!==0?(t.callbackNode=null,t.callbackPriority=0,Cv(vr,function(){return Ld(),null})):(t.callbackNode=null,t.callbackPriority=0),Hr=!1,a=(e.flags&13878)!==0,(e.subtreeFlags&13878)!==0||a){a=N.T,N.T=null,o=k.p,k.p=2,l=Y,Y|=4;try{sv(t,e,n)}finally{Y=l,k.p=o,N.T=a}}ct=1,Hr?xo=Yv(u,t.containerInfo,Eo,zd,Od,Rv,_d,Ld,xv,null,null):(zd(),Od(),_d())}function xv(t){if(ct!==0){var e=Be.onRecoverableError;e(t,{componentStack:null})}}function Rv(){ct===3&&(ct=0,yh(Da,Be),ct=4)}function zd(){if(ct===1){ct=0;var t=Be,e=Da,n=Ie,a=(e.flags&13878)!==0;if((e.subtreeFlags&13878)!==0||a){a=N.T,N.T=null;var o=k.p;k.p=2;var l=Y;Y|=4;try{El=Ur=!1,hh(e,t,n),n=jd;var u=$0(t.containerInfo),r=n.focusedElem,i=n.selectionRange;if(u!==r&&r&&r.ownerDocument&&P0(r.ownerDocument.documentElement,r)){if(i!==null&&as(r)){var c=i.start,s=i.end;if(s===void 0&&(s=c),"selectionStart"in r)r.selectionStart=c,r.selectionEnd=Math.min(s,r.value.length);else{var m=r.ownerDocument||document,d=m&&m.defaultView||window;if(d.getSelection){var b=d.getSelection(),g=r.textContent.length,x=Math.min(i.start,g),E=i.end===void 0?x:Math.min(i.end,g);!b.extend&&x>E&&(u=E,E=x,x=u);var f=If(r,x),p=If(r,E);if(f&&p&&(b.rangeCount!==1||b.anchorNode!==f.node||b.anchorOffset!==f.offset||b.focusNode!==p.node||b.focusOffset!==p.offset)){var h=m.createRange();h.setStart(f.node,f.offset),b.removeAllRanges(),x>E?(b.addRange(h),b.extend(p.node,p.offset)):(h.setEnd(p.node,p.offset),b.addRange(h))}}}}for(m=[],b=r;b=b.parentNode;)b.nodeType===1&&m.push({element:b,left:b.scrollLeft,top:b.scrollTop});for(typeof r.focus=="function"&&r.focus(),r=0;r<m.length;r++){var y=m[r];y.element.scrollLeft=y.left,y.element.scrollTop=y.top}}Lo=!!Bd,jd=Bd=null}finally{Y=l,k.p=o,N.T=a}}t.current=e,ct=2}}function Od(){if(ct===2){ct=0;var t=Be,e=Da,n=(e.flags&8772)!==0;if((e.subtreeFlags&8772)!==0||n){n=N.T,N.T=null;var a=k.p;k.p=2;var o=Y;Y|=4;try{dh(t,e.alternate,e)}finally{Y=o,k.p=a,N.T=n}}ct=3}}function _d(){if(ct===4||ct===3){ct=0;var t=xo;xo=null,U1();var e=Be,n=Da,a=Ie,o=Ch,l=(a&335544064)===a?10262:10256;if((n.subtreeFlags&l)!==0||(n.flags&l)!==0?ct=5:(ct=0,Da=Be=null,Lh(e,e.pendingLanes)),l=e.pendingLanes,l===0&&(Zn=null),Jd(a),n=n.stateNode,de&&typeof de.onCommitFiberRoot=="function")try{de.onCommitFiberRoot(Wl,n,void 0,(n.current.flags&128)===128)}catch{}if(o!==null){n=N.T,l=k.p,k.p=2,N.T=null;try{for(var u=e.onRecoverableError,r=0;r<o.length;r++){var i=o[r];u(i.value,{componentStack:i.stack})}}finally{N.T=n,k.p=l}}if(o=Ro,u=Eo,Eo=null,o!==null&&(Ro=null,u===null&&(u=[]),t!==null))for(i=0;i<o.length;i++)n=(0,o[i])(u),n!==void 0&&t.finished.finally(n);(Ie&3)!==0&&ii(),en(e),l=e.pendingLanes,(a&261930)!==0&&(l&42)!==0?e===dr?Hl++:(Hl=0,dr=e):(Hl=0,dr=null),ru(0,!1)}}function Lh(t,e){(t.pooledCacheLanes&=e)===0&&(e=t.pooledCache,e!=null&&(t.pooledCache=null,ou(e)))}function ii(){return xo!==null&&(xo.skipTransition(),xo=null),zd(),Od(),_d(),Ld()}function Ld(){if(ct!==5)return!1;var t=Be,e=Nd;Nd=0;var n=Jd(Ie),a=N.T,o=k.p;try{k.p=32>n?32:n,N.T=null,n=Ad,Ad=null;var l=Be,u=Ie;if(ct=0,Da=Be=null,Ie=0,(Y&6)!==0)throw Error(R(331));var r=Y;if(Y|=4,Eh(l.current),vh(l,l.current,u,n),Y=r,ru(0,!1),de&&typeof de.onPostCommitFiberRoot=="function")try{de.onPostCommitFiberRoot(Wl,l)}catch{}return!0}finally{k.p=o,N.T=a,Lh(t,e)}}function Bp(t,e,n){e=De(n,e),e=fd(t.stateNode,e,2),t=Xn(t,e,2),t!==null&&(eu(t,2),en(t))}function Q(t,e,n){if(t.tag===3)Bp(t,t,n);else for(;e!==null;){if(e.tag===3){Bp(e,t,n);break}else if(e.tag===1){var a=e.stateNode;if(typeof e.type.getDerivedStateFromError=="function"||typeof a.componentDidCatch=="function"&&(Zn===null||!Zn.has(a))){t=De(n,t),n=Kb(2),a=Xn(e,n,2),a!==null&&(Qb(n,a,e,t),eu(a,2),en(a));break}}e=e.return}}function Nc(t,e,n){var a=t.pingCache;if(a===null){a=t.pingCache=new pv;var o=new Set;a.set(e,o)}else o=a.get(e),o===void 0&&(o=new Set,a.set(e,o));o.has(n)||(Ls=!0,o.add(n),t=Ev.bind(null,t,e,n),e.then(t,t))}function Ev(t,e,n){var a=t.pingCache;a!==null&&a.delete(e),t.pingedLanes|=t.suspendedLanes&n,t.warmLanes&=~n,W===t&&(U&n)===n&&((st===4||st===3&&(U&62914560)===U&&300>ce()-li)&&(Y&2)===0?No(t,0):Br|=n,To===U&&(To=0)),en(t)}function Hh(t,e){e===0&&(e=C0()),t=Aa(t,e),t!==null&&(eu(t,e),en(t))}function Sv(t){var e=t.memoizedState,n=0;e!==null&&(n=e.retryLane),Hh(t,n)}function wv(t,e){var n=0;switch(t.tag){case 31:case 13:var a=t.stateNode,o=t.memoizedState;o!==null&&(n=o.retryLane);break;case 19:a=t.stateNode;break;case 22:a=t.stateNode._retryCache;break;default:throw Error(R(314))}a!==null&&a.delete(e),Hh(t,n)}function Cv(t,e){return Kd(t,e)}var Ao=null,Wa=null,Hd=!1,Vr=!1,Ac=!1,jn=0;function en(t){t!==Wa&&t.next===null&&(Wa===null?Ao=Wa=t:Wa=Wa.next=t),Vr=!0,Hd||(Hd=!0,Tv())}function ru(t,e){if(!Ac&&Vr){Ac=!0;do for(var n=!1,a=Ao;a!==null;){if(!e)if(t!==0){var o=a.pendingLanes;if(o===0)var l=0;else{var u=a.suspendedLanes,r=a.pingedLanes;l=(1<<31-se(42|t)+1)-1,l&=o&~(u&~r),l=l&201326741?l&201326741|1:l?l|2:0}l!==0&&(n=!0,jp(a,l))}else l=U,l=Zr(a,a===W?l:0,a.cancelPendingCommit!==null||a.timeoutHandle!==-1),(l&3)===0||tu(a,l)||(n=!0,jp(a,l));a=a.next}while(n);Ac=!1}}function Dv(){Uh()}function Uh(){Vr=Hd=!1;var t=0;jn!==0&&Uv()&&(t=jn);for(var e=ce(),n=null,a=Ao;a!==null;){var o=a.next,l=Bh(a,e);l===0?(a.next=null,n===null?Ao=o:n.next=o,o===null&&(Wa=n)):(n=a,(t!==0||(l&3)!==0)&&(Vr=!0)),a=o}ct!==0&&ct!==5||ru(t,!1),jn!==0&&(jn=0)}function Bh(t,e){for(var n=t.suspendedLanes,a=t.pingedLanes,o=t.expirationTimes,l=t.pendingLanes&-62914561;0<l;){var u=31-se(l),r=1<<u,i=o[u];i===-1?((r&n)===0||(r&a)!==0)&&(o[u]=k1(r,e)):i<=e&&(t.expiredLanes|=r),l&=~r}if(e=W,n=U,n=Zr(t,t===e?n:0,t.cancelPendingCommit!==null||t.timeoutHandle!==-1),a=t.callbackNode,n===0||t===e&&($===2||$===9)||t.cancelPendingCommit!==null)return a!==null&&a!==null&&ic(a),t.callbackNode=null,t.callbackPriority=0;if((n&3)===0||tu(t,n)){if(e=n&-n,e===t.callbackPriority)return e;switch(a!==null&&ic(a),Jd(n)){case 2:case 8:n=E0;break;case 32:n=vr;break;case 268435456:n=S0;break;default:n=vr}return a=jh.bind(null,t),n=Kd(n,a),t.callbackPriority=e,t.callbackNode=n,e}return a!==null&&a!==null&&ic(a),t.callbackPriority=2,t.callbackNode=null,2}function jh(t,e){if(ct!==0&&ct!==5)return t.callbackNode=null,t.callbackPriority=0,null;var n=t.callbackNode;if(ii()&&t.callbackNode!==n)return null;var a=U;return a=Zr(t,t===W?a:0,t.cancelPendingCommit!==null||t.timeoutHandle!==-1),a===0?null:(Th(t,a,e),Bh(t,ce()),t.callbackNode!=null&&t.callbackNode===n?jh.bind(null,t):null)}function jp(t,e){if(ii())return null;Th(t,e,!0)}function Tv(){jv(function(){(Y&6)!==0?Kd(R0,Dv):Uh()})}function Us(){if(jn===0){var t=Ea;t===0&&(t=zu,zu<<=1,(zu&261888)===0&&(zu=256)),jn=t}return jn}function qp(t){return t==null||typeof t=="symbol"||typeof t=="boolean"?null:typeof t=="function"?t:Iu(t)}function Mv(t,e,n,a,o){if(e==="submit"&&n&&n.stateNode===o){var l=qp((o[te]||null).action),u=a.submitter;u&&(e=(e=u[te]||null)?qp(e.formAction):u.getAttribute("formAction"),e!==null&&(l=e,u=null));var r=new Pr("action","action",null,a,o);t.push({event:r,listeners:[{instance:null,listener:function(){if(a.defaultPrevented){if(jn!==0){var i=new FormData(o,u);sd(n,{pending:!0,data:i,method:o.method,action:l},null,i)}}else typeof l=="function"&&(r.preventDefault(),i=new FormData(o,u),sd(n,{pending:!0,data:i,method:o.method,action:l},l,i))},currentTarget:o}]})}}for(Fu=0;Fu<td.length;Fu++)Pu=td[Fu],Gp=Pu.toLowerCase(),Vp=Pu[0].toUpperCase()+Pu.slice(1),je(Gp,"on"+Vp);var Pu,Gp,Vp,Fu;je(Q0,"onAnimationEnd");je(J0,"onAnimationIteration");je(I0,"onAnimationStart");je("dblclick","onDoubleClick");je("focusin","onFocus");je("focusout","onBlur");je(q4,"onTransitionRun");je(G4,"onTransitionStart");je(V4,"onTransitionCancel");je(W0,"onTransitionEnd");wo("onMouseEnter",["mouseout","mouseover"]);wo("onMouseLeave",["mouseout","mouseover"]);wo("onPointerEnter",["pointerout","pointerover"]);wo("onPointerLeave",["pointerout","pointerover"]);Ma("onChange","change click focusin focusout input keydown keyup selectionchange".split(" "));Ma("onSelect","focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));Ma("onBeforeInput",["compositionend","keypress","textInput","paste"]);Ma("onCompositionEnd","compositionend focusout keydown keypress keyup mousedown".split(" "));Ma("onCompositionStart","compositionstart focusout keydown keypress keyup mousedown".split(" "));Ma("onCompositionUpdate","compositionupdate focusout keydown keypress keyup mousedown".split(" "));var Zl="abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "),Nv=new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(Zl));function qh(t,e){e=(e&4)!==0;for(var n=0;n<t.length;n++){var a=t[n],o=a.event;a=a.listeners;t:{var l=void 0;if(e)for(var u=a.length-1;0<=u;u--){var r=a[u],i=r.instance,c=r.currentTarget;if(r=r.listener,i!==l&&o.isPropagationStopped())break t;l=r,o.currentTarget=c;try{l(o)}catch(s){Rr(s)}o.currentTarget=null,l=i}else for(u=0;u<a.length;u++){if(r=a[u],i=r.instance,c=r.currentTarget,r=r.listener,i!==l&&o.isPropagationStopped())break t;l=r,o.currentTarget=c;try{l(o)}catch(s){Rr(s)}o.currentTarget=null,l=i}}}}function L(t,e){var n=e[Hf];n===void 0&&(n=e[Hf]=new Set);var a=t+"__bubble";n.has(a)||(Gh(e,t,2,!1),n.add(a))}function zc(t,e,n){var a=0;e&&(a|=4),Gh(n,t,a,e)}var $u="_reactListening"+Math.random().toString(36).slice(2);function Bs(t){if(!t[$u]){t[$u]=!0,z0.forEach(function(n){n!=="selectionchange"&&(Nv.has(n)||zc(n,!1,t),zc(n,!0,t))});var e=t.nodeType===9?t:t.ownerDocument;e===null||e[$u]||(e[$u]=!0,zc("selectionchange",!1,e))}}function Gh(t,e,n,a){switch(dg(e)){case 2:var o=R3;break;case 8:o=E3;break;default:o=ks}n=o.bind(null,e,n,t),o=void 0,!Qc||e!=="touchstart"&&e!=="touchmove"&&e!=="wheel"||(o=!0),a?o!==void 0?t.addEventListener(e,n,{capture:!0,passive:o}):t.addEventListener(e,n,!0):o!==void 0?t.addEventListener(e,n,{passive:o}):t.addEventListener(e,n,!1)}function Oc(t,e,n,a,o){var l=a;if((e&1)===0&&(e&2)===0&&a!==null)t:for(;;){if(a===null)return;var u=a.tag;if(u===3||u===4){var r=a.stateNode.containerInfo;if(r===o)break;if(u===4)for(u=a.return;u!==null;){var i=u.tag;if((i===3||i===4)&&u.stateNode.containerInfo===o)return;u=u.return}for(;r!==null;){if(u=ma(r),u===null)return;if(i=u.tag,i===5||i===6||i===26||i===27){a=l=u;continue t}r=r.parentNode}}a=a.return}q0(function(){var c=l,s=Wd(n),m=[];t:{var d=tb.get(t);if(d!==void 0){var b=Pr,g=t;switch(t){case"keypress":if(tr(n)===0)break t;case"keydown":case"keyup":b=b4;break;case"focusin":g="focus",b=pc;break;case"focusout":g="blur",b=pc;break;case"beforeblur":case"afterblur":b=pc;break;case"click":if(n.button===2)break t;case"auxclick":case"dblclick":case"mousedown":case"mousemove":case"mouseup":case"mouseout":case"mouseover":case"contextmenu":b=Yf;break;case"drag":case"dragend":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"dragstart":case"drop":b=a4;break;case"touchcancel":case"touchend":case"touchmove":case"touchstart":b=x4;break;case Q0:case J0:case I0:b=u4;break;case W0:b=E4;break;case"scroll":case"scrollend":b=e4;break;case"wheel":b=w4;break;case"copy":case"cut":case"paste":b=i4;break;case"gotpointercapture":case"lostpointercapture":case"pointercancel":case"pointerdown":case"pointermove":case"pointerout":case"pointerover":case"pointerup":b=Zf;break;case"submit":b=y4;break;case"toggle":case"beforetoggle":b=D4}var x=(e&4)!==0,E=!x&&(t==="scroll"||t==="scrollend"),f=x?d!==null?d+"Capture":null:d;x=[];for(var p=c,h;p!==null;){var y=p;if(h=y.stateNode,y=y.tag,y!==5&&y!==26&&y!==27||h===null||f===null||(y=Bl(p,f),y!=null&&x.push(Fl(p,y,h))),E)break;p=p.return}0<x.length&&(d=new b(d,g,null,n,s),m.push({event:d,listeners:x}))}}if((e&7)===0){t:{if(b=t==="mouseover"||t==="pointerover",d=t==="mouseout"||t==="pointerout",b&&n!==Kc&&(g=n.relatedTarget||n.fromElement)&&(ma(g)||g[Uo]))break t;(d||b)&&(g=s.window===s?s:(b=s.ownerDocument)?b.defaultView||b.parentWindow:window,d?(b=n.relatedTarget||n.toElement,d=c,b=b?ma(b):null,b!==null&&(E=Il(b),x=b.tag,b!==E||x!==5&&x!==27&&x!==6)&&(b=null)):(d=null,b=c),d!==b&&(x=Yf,y="onMouseLeave",f="onMouseEnter",p="mouse",(t==="pointerout"||t==="pointerover")&&(x=Zf,y="onPointerLeave",f="onPointerEnter",p="pointer"),E=d==null?g:xl(d),h=b==null?g:xl(b),g=new x(y,p+"leave",d,n,s),g.target=E,g.relatedTarget=h,y=null,ma(s)===c&&(x=new x(f,p+"enter",b,n,s),x.target=h,x.relatedTarget=E,y=x),E=y,x=d&&b?Bc(d,b,Av):null,d!==null&&Xp(m,g,d,x,!1),b!==null&&E!==null&&Xp(m,E,b,x,!0)))}t:{if(d=c?xl(c):window,b=d.nodeName&&d.nodeName.toLowerCase(),b==="select"||b==="input"&&d.type==="file")var S=Kf;else if($f(d))if(Z0)S=U4;else{S=L4;var M=_4}else b=d.nodeName,!b||b.toLowerCase()!=="input"||d.type!=="checkbox"&&d.type!=="radio"?c&&Id(c.elementType)&&(S=Kf):S=H4;if(S&&(S=S(t,c))){k0(m,S,n,s);break t}M&&M(t,d,c)}switch(M=c?xl(c):window,t){case"focusin":($f(M)||M.contentEditable==="true")&&(lo=M,Ic=c,Cl=null);break;case"focusout":Cl=Ic=lo=null;break;case"mousedown":Wc=!0;break;case"contextmenu":case"mouseup":case"dragend":Wc=!1,Wf(m,n,s);break;case"selectionchange":if(j4)break;case"keydown":case"keyup":Wf(m,n,s)}var C;if(ns)t:{switch(t){case"compositionstart":var T="onCompositionStart";break t;case"compositionend":T="onCompositionEnd";break t;case"compositionupdate":T="onCompositionUpdate";break t}T=void 0}else oo?X0(t,n)&&(T="onCompositionEnd"):t==="keydown"&&n.keyCode===229&&(T="onCompositionStart");T&&(V0&&n.locale!=="ko"&&(oo||T!=="onCompositionStart"?T==="onCompositionEnd"&&oo&&(C=G0()):(Ln=s,ts="value"in Ln?Ln.value:Ln.textContent,oo=!0)),M=Xr(c,T),0<M.length&&(T=new kf(T,t,null,n,s),m.push({event:T,listeners:M}),C?T.data=C:(C=Y0(n),C!==null&&(T.data=C)))),(C=M4?N4(t,n):A4(t,n))&&(T=Xr(c,"onBeforeInput"),0<T.length&&(M=new kf("onBeforeInput","beforeinput",null,n,s),m.push({event:M,listeners:T}),M.data=C)),Mv(m,t,c,n,s)}qh(m,e)})}function Fl(t,e,n){return{instance:t,listener:e,currentTarget:n}}function Xr(t,e){for(var n=e+"Capture",a=[];t!==null;){var o=t,l=o.stateNode;if(o=o.tag,o!==5&&o!==26&&o!==27||l===null||(o=Bl(t,n),o!=null&&a.unshift(Fl(t,o,l)),o=Bl(t,e),o!=null&&a.push(Fl(t,o,l))),t.tag===3)return a;t=t.return}return[]}function Av(t){if(t===null)return null;do t=t.return;while(t&&t.tag!==5&&t.tag!==27);return t||null}function Xp(t,e,n,a,o){for(var l=e._reactName,u=[];n!==null&&n!==a;){var r=n,i=r.alternate,c=r.stateNode;if(r=r.tag,i!==null&&i===a)break;r!==5&&r!==26&&r!==27||c===null||(i=c,o?(c=Bl(n,l),c!=null&&u.unshift(Fl(n,c,i))):o||(c=Bl(n,l),c!=null&&u.push(Fl(n,c,i)))),n=n.return}u.length!==0&&t.push({event:e,listeners:u})}var zv=/\r\n?/g,Ov=/\u0000|\uFFFD/g;function Yp(t){return(typeof t=="string"?t:""+t).replace(zv,`
`).replace(Ov,"")}function Vh(t,e){return e=Yp(e),Yp(t)===e}function K(t,e,n,a,o,l){switch(n){case"children":if(typeof a=="string")e==="body"||e==="textarea"&&a===""||Co(t,a);else if(typeof a=="number"||typeof a=="bigint")e!=="body"&&Co(t,""+a);else return;break;case"className":Lu(t,"class",a);break;case"tabIndex":Lu(t,"tabindex",a);break;case"dir":case"role":case"viewBox":case"width":case"height":Lu(t,n,a);break;case"style":j0(t,a,l);return;case"data":if(e!=="object"){Lu(t,"data",a);break}case"src":case"href":if(a===""&&(e!=="a"||n!=="href")){t.removeAttribute(n);break}if(a==null||typeof a=="function"||typeof a=="symbol"||typeof a=="boolean"){t.removeAttribute(n);break}a=Iu(a),t.setAttribute(n,a);break;case"action":case"formAction":if(typeof a=="function"){t.setAttribute(n,"javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");break}else typeof l=="function"&&(n==="formAction"?(e!=="input"&&K(t,e,"name",o.name,o,null),K(t,e,"formEncType",o.formEncType,o,null),K(t,e,"formMethod",o.formMethod,o,null),K(t,e,"formTarget",o.formTarget,o,null)):(K(t,e,"encType",o.encType,o,null),K(t,e,"method",o.method,o,null),K(t,e,"target",o.target,o,null)));if(a==null||typeof a=="symbol"||typeof a=="boolean"){t.removeAttribute(n);break}a=Iu(a),t.setAttribute(n,a);break;case"onClick":a!=null&&(t.onclick=$e);return;case"onScroll":a!=null&&L("scroll",t);return;case"onScrollEnd":a!=null&&L("scrollend",t);return;case"dangerouslySetInnerHTML":if(a!=null){if(typeof a!="object"||!("__html"in a))throw Error(R(61));if(n=a.__html,n!=null){if(o.children!=null)throw Error(R(60));l?.__html!==n&&(t.innerHTML=n)}}break;case"multiple":t.multiple=a&&typeof a!="function"&&typeof a!="symbol";break;case"muted":t.muted=a&&typeof a!="function"&&typeof a!="symbol";break;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"defaultValue":case"defaultChecked":case"innerHTML":case"ref":break;case"autoFocus":break;case"xlinkHref":if(a==null||typeof a=="function"||typeof a=="boolean"||typeof a=="symbol"){t.removeAttribute("xlink:href");break}n=Iu(a),t.setAttributeNS("http://www.w3.org/1999/xlink","xlink:href",n);break;case"contentEditable":case"spellCheck":case"draggable":case"value":case"autoReverse":case"externalResourcesRequired":case"focusable":case"preserveAlpha":a!=null&&typeof a!="function"&&typeof a!="symbol"?t.setAttribute(n,a):t.removeAttribute(n);break;case"inert":case"allowFullScreen":case"async":case"autoPlay":case"controls":case"credentialless":case"default":case"defer":case"disabled":case"disablePictureInPicture":case"disableRemotePlayback":case"formNoValidate":case"hidden":case"loop":case"noModule":case"noValidate":case"open":case"playsInline":case"readOnly":case"required":case"reversed":case"scoped":case"seamless":case"itemScope":a&&typeof a!="function"&&typeof a!="symbol"?t.setAttribute(n,""):t.removeAttribute(n);break;case"capture":case"download":a===!0?t.setAttribute(n,""):a!==!1&&a!=null&&typeof a!="function"&&typeof a!="symbol"?t.setAttribute(n,a):t.removeAttribute(n);break;case"cols":case"rows":case"size":case"span":a!=null&&typeof a!="function"&&typeof a!="symbol"&&!isNaN(a)&&1<=a?t.setAttribute(n,a):t.removeAttribute(n);break;case"rowSpan":case"start":a==null||typeof a=="function"||typeof a=="symbol"||isNaN(a)?t.removeAttribute(n):t.setAttribute(n,a);break;case"popover":L("beforetoggle",t),L("toggle",t),Ju(t,"popover",a);break;case"xlinkActuate":un(t,"http://www.w3.org/1999/xlink","xlink:actuate",a);break;case"xlinkArcrole":un(t,"http://www.w3.org/1999/xlink","xlink:arcrole",a);break;case"xlinkRole":un(t,"http://www.w3.org/1999/xlink","xlink:role",a);break;case"xlinkShow":un(t,"http://www.w3.org/1999/xlink","xlink:show",a);break;case"xlinkTitle":un(t,"http://www.w3.org/1999/xlink","xlink:title",a);break;case"xlinkType":un(t,"http://www.w3.org/1999/xlink","xlink:type",a);break;case"xmlBase":un(t,"http://www.w3.org/XML/1998/namespace","xml:base",a);break;case"xmlLang":un(t,"http://www.w3.org/XML/1998/namespace","xml:lang",a);break;case"xmlSpace":un(t,"http://www.w3.org/XML/1998/namespace","xml:space",a);break;case"is":Ju(t,"is",a);break;case"innerText":case"textContent":return;default:if(!(2<n.length)||n[0]!=="o"&&n[0]!=="O"||n[1]!=="n"&&n[1]!=="N")n=W1.get(n)||n,Ju(t,n,a);else return}V=!0}function Ud(t,e,n,a,o,l){switch(n){case"style":j0(t,a,l);return;case"dangerouslySetInnerHTML":if(a!=null){if(typeof a!="object"||!("__html"in a))throw Error(R(61));if(n=a.__html,n!=null){if(o.children!=null)throw Error(R(60));l?.__html!==n&&(t.innerHTML=n)}}break;case"children":if(typeof a=="string")Co(t,a);else if(typeof a=="number"||typeof a=="bigint")Co(t,""+a);else return;break;case"onScroll":a!=null&&L("scroll",t);return;case"onScrollEnd":a!=null&&L("scrollend",t);return;case"onClick":a!=null&&(t.onclick=$e);return;case"suppressContentEditableWarning":case"suppressHydrationWarning":case"innerHTML":case"ref":return;case"innerText":case"textContent":return;default:if(!O0.hasOwnProperty(n))t:{if(n[0]==="o"&&n[1]==="n"&&(o=n.endsWith("Capture"),l=n.slice(2,o?n.length-7:void 0),e=t[te]||null,e=e!=null?e[n]:null,typeof e=="function"&&t.removeEventListener(l,e,o),typeof a=="function")){typeof e!="function"&&e!==null&&(n in t?t[n]=null:t.hasAttribute(n)&&t.removeAttribute(n)),t.addEventListener(l,a,o);break t}V=!0,n in t?t[n]=a:a===!0?t.setAttribute(n,""):Ju(t,n,a)}return}V=!0}function Bt(t,e,n){switch(e){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"img":L("error",t),L("load",t);var a=!1,o=!1,l;for(l in n)if(n.hasOwnProperty(l)){var u=n[l];if(u!=null)switch(l){case"src":a=!0;break;case"srcSet":o=!0;break;case"children":case"dangerouslySetInnerHTML":throw Error(R(137,e));default:K(t,e,l,u,n,null)}}o&&K(t,e,"srcSet",n.srcSet,n,null),a&&K(t,e,"src",n.src,n,null);return;case"input":L("invalid",t);var r=l=u=o=null,i=null,c=null;for(a in n)if(n.hasOwnProperty(a)){var s=n[a];if(s!=null)switch(a){case"name":o=s;break;case"type":u=s;break;case"checked":i=s;break;case"defaultChecked":c=s;break;case"value":l=s;break;case"defaultValue":r=s;break;case"children":case"dangerouslySetInnerHTML":if(s!=null)throw Error(R(137,e));break;default:K(t,e,a,s,n,null)}}H0(t,l,r,i,c,u,o,!1);return;case"select":L("invalid",t),a=u=l=null;for(o in n)if(n.hasOwnProperty(o)&&(r=n[o],r!=null))switch(o){case"value":l=r;break;case"defaultValue":u=r;break;case"multiple":a=r;default:K(t,e,o,r,n,null)}e=l,n=u,t.multiple=!!a,e!=null?po(t,!!a,e,!1):n!=null&&po(t,!!a,n,!0);return;case"textarea":L("invalid",t),l=o=a=null;for(u in n)if(n.hasOwnProperty(u)&&(r=n[u],r!=null))switch(u){case"value":a=r;break;case"defaultValue":o=r;break;case"children":l=r;break;case"dangerouslySetInnerHTML":if(r!=null)throw Error(R(91));break;default:K(t,e,u,r,n,null)}B0(t,a,o,l);return;case"option":for(i in n)n.hasOwnProperty(i)&&(a=n[i],a!=null)&&(i==="selected"?t.selected=a&&typeof a!="function"&&typeof a!="symbol":K(t,e,i,a,n,null));return;case"dialog":L("beforetoggle",t),L("toggle",t),L("cancel",t),L("close",t);break;case"iframe":case"object":L("load",t);break;case"video":case"audio":for(a=0;a<Zl.length;a++)L(Zl[a],t);break;case"image":L("error",t),L("load",t);break;case"details":L("toggle",t);break;case"embed":case"source":case"link":L("error",t),L("load",t);case"area":case"base":case"br":case"col":case"hr":case"keygen":case"meta":case"param":case"track":case"wbr":case"menuitem":for(c in n)if(n.hasOwnProperty(c)&&(a=n[c],a!=null))switch(c){case"children":case"dangerouslySetInnerHTML":throw Error(R(137,e));default:K(t,e,c,a,n,null)}return;default:if(Id(e)){for(s in n)n.hasOwnProperty(s)&&(a=n[s],a!==void 0&&Ud(t,e,s,a,n,void 0));return}}for(r in n)n.hasOwnProperty(r)&&(a=n[r],a!=null&&K(t,e,r,a,n,null))}var _v={};function Lv(t,e,n,a){switch(e){case"div":case"span":case"svg":case"path":case"a":case"g":case"p":case"li":break;case"input":var o=null,l=null,u=null,r=null,i=null,c=null,s=null;for(b in n){var m=n[b];if(n.hasOwnProperty(b)&&m!=null)switch(b){case"checked":break;case"value":break;case"defaultValue":i=m;default:a.hasOwnProperty(b)||K(t,e,b,null,a,m)}}for(var d in a){var b=a[d];if(m=n[d],a.hasOwnProperty(d)&&(b!=null||m!=null))switch(d){case"type":b!==m&&(V=!0),l=b;break;case"name":b!==m&&(V=!0),o=b;break;case"checked":b!==m&&(V=!0),c=b;break;case"defaultChecked":b!==m&&(V=!0),s=b;break;case"value":b!==m&&(V=!0),u=b;break;case"defaultValue":b!==m&&(V=!0),r=b;break;case"children":case"dangerouslySetInnerHTML":if(b!=null)throw Error(R(137,e));break;default:b!==m&&K(t,e,d,b,a,m)}}$c(t,u,r,i,c,s,l,o);return;case"select":b=u=r=d=null;for(l in n)if(i=n[l],n.hasOwnProperty(l)&&i!=null)switch(l){case"value":break;case"multiple":b=i;default:a.hasOwnProperty(l)||K(t,e,l,null,a,i)}for(o in a)if(l=a[o],i=n[o],a.hasOwnProperty(o)&&(l!=null||i!=null))switch(o){case"value":l!==i&&(V=!0),d=l;break;case"defaultValue":l!==i&&(V=!0),r=l;break;case"multiple":l!==i&&(V=!0),u=l;default:l!==i&&K(t,e,o,l,a,i)}e=r,n=u,a=b,d!=null?po(t,!!n,d,!1):!!a!=!!n&&(e!=null?po(t,!!n,e,!0):po(t,!!n,n?[]:"",!1));return;case"textarea":b=d=null;for(r in n)if(o=n[r],n.hasOwnProperty(r)&&o!=null&&!a.hasOwnProperty(r))switch(r){case"value":break;case"children":break;default:K(t,e,r,null,a,o)}for(u in a)if(o=a[u],l=n[u],a.hasOwnProperty(u)&&(o!=null||l!=null))switch(u){case"value":o!==l&&(V=!0),d=o;break;case"defaultValue":o!==l&&(V=!0),b=o;break;case"children":break;case"dangerouslySetInnerHTML":if(o!=null)throw Error(R(91));break;default:o!==l&&K(t,e,u,o,a,l)}U0(t,d,b);return;case"option":for(var g in n)d=n[g],n.hasOwnProperty(g)&&d!=null&&!a.hasOwnProperty(g)&&(g==="selected"?t.selected=!1:K(t,e,g,null,a,d));for(i in a)d=a[i],b=n[i],a.hasOwnProperty(i)&&d!==b&&(d!=null||b!=null)&&(i==="selected"?(d!==b&&(V=!0),t.selected=d&&typeof d!="function"&&typeof d!="symbol"):K(t,e,i,d,a,b));return;case"img":case"link":case"area":case"base":case"br":case"col":case"embed":case"hr":case"keygen":case"meta":case"param":case"source":case"track":case"wbr":case"menuitem":for(var x in n)d=n[x],n.hasOwnProperty(x)&&d!=null&&!a.hasOwnProperty(x)&&K(t,e,x,null,a,d);for(c in a)if(d=a[c],b=n[c],a.hasOwnProperty(c)&&d!==b&&(d!=null||b!=null))switch(c){case"children":case"dangerouslySetInnerHTML":if(d!=null)throw Error(R(137,e));break;default:K(t,e,c,d,a,b)}return;default:if(Id(e)){for(var E in n)d=n[E],n.hasOwnProperty(E)&&d!==void 0&&!a.hasOwnProperty(E)&&Ud(t,e,E,void 0,a,d);for(s in a)d=a[s],b=n[s],!a.hasOwnProperty(s)||d===b||d===void 0&&b===void 0||Ud(t,e,s,d,a,b);return}}for(var f in n)d=n[f],n.hasOwnProperty(f)&&d!=null&&!a.hasOwnProperty(f)&&K(t,e,f,null,a,d);for(m in a)d=a[m],b=n[m],!a.hasOwnProperty(m)||d===b||d==null&&b==null||K(t,e,m,d,a,b)}function kp(t){switch(t){case"css":case"script":case"font":case"img":case"image":case"input":case"link":return!0;default:return!1}}function Hv(){if(typeof performance.getEntriesByType=="function"){for(var t=0,e=0,n=performance.getEntriesByType("resource"),a=0;a<n.length;a++){var o=n[a],l=o.transferSize,u=o.initiatorType,r=o.duration;if(l&&r&&kp(u)){for(u=0,r=o.responseEnd,a+=1;a<n.length;a++){var i=n[a],c=i.startTime;if(c>r)break;var s=i.transferSize,m=i.initiatorType;s&&kp(m)&&(i=i.responseEnd,u+=s*(i<r?1:(r-c)/(i-c)))}if(--a,e+=8*(l+u)/(o.duration/1e3),t++,10<t)break}}if(0<t)return e/t/1e6}return navigator.connection&&(t=navigator.connection.downlink,typeof t=="number")?t:5}var Bd=null,jd=null;function Pl(t){return t.nodeType===9?t:t.ownerDocument}function Zp(t){switch(t){case"http://www.w3.org/2000/svg":return 1;case"http://www.w3.org/1998/Math/MathML":return 2;default:return 0}}function Xh(t,e){if(t===0)switch(e){case"svg":return 1;case"math":return 2;default:return 0}return t===1&&e==="foreignObject"?0:t}function Yh(t,e,n,a){return n=Pl(n).createElement(t),n[_t]=a,n[te]=e,Bt(n,t,e),Dt(n),n}function qd(t,e){return t==="textarea"||t==="noscript"||typeof e.children=="string"||typeof e.children=="number"||typeof e.children=="bigint"||typeof e.dangerouslySetInnerHTML=="object"&&e.dangerouslySetInnerHTML!==null&&e.dangerouslySetInnerHTML.__html!=null}var _c=null;function Uv(){var t=window.event;return t&&t.type==="popstate"?t===_c?!1:(_c=t,!0):(_c=null,!1)}var js=typeof setTimeout=="function"?setTimeout:void 0,Bv=typeof clearTimeout=="function"?clearTimeout:void 0,Fp=typeof Promise=="function"?Promise:void 0,Pp=typeof requestAnimationFrame=="function"?requestAnimationFrame:js,jv=typeof queueMicrotask=="function"?queueMicrotask:typeof Fp<"u"?function(t){return Fp.resolve(null).then(t).catch(qv)}:js;function qv(t){setTimeout(function(){throw t})}function ea(t){return t==="head"}function $p(t,e){var n=e,a=0;do{var o=n.nextSibling;if(t.removeChild(n),o&&o.nodeType===8)if(n=o.data,n==="/$"||n==="/&"){if(a===0){t.removeChild(o),Ho(e);return}a--}else if(n==="$"||n==="$?"||n==="$~"||n==="$!"||n==="&")a++;else if(n==="html")Hc(t.ownerDocument.documentElement);else if(n==="head"){n=t.ownerDocument.head,Hc(n);for(var l=n.firstChild;l;){var u=l.nextSibling,r=l.nodeName;l[nu]||r==="SCRIPT"||r==="STYLE"||r==="LINK"&&l.rel.toLowerCase()==="stylesheet"||n.removeChild(l),l=u}}else n==="body"&&Hc(t.ownerDocument.body);n=o}while(n);Ho(e)}function Kp(t,e){var n=t;t=0;do{var a=n.nextSibling;if(n.nodeType===1?e?(n._stashedDisplay=n.style.display,n.style.display="none"):(n.style.display=n._stashedDisplay||"",n.getAttribute("style")===""&&n.removeAttribute("style")):n.nodeType===3&&(e?(n._stashedText=n.nodeValue,n.nodeValue=""):n.nodeValue=n._stashedText||""),a&&a.nodeType===8)if(n=a.data,n==="/$"){if(t===0)break;t--}else n!=="$"&&n!=="$?"&&n!=="$~"&&n!=="$!"||t++;n=a}while(n)}function kh(t,e,n){if(e=CSS.escape(e)!==e?"r-"+btoa(e).replace(/=/g,""):e,t.style.viewTransitionName=e,n!=null&&(t.style.viewTransitionClass=n),n=getComputedStyle(t),n.display==="inline"){if(e=t.getClientRects(),e.length===1)var a=1;else for(var o=a=0;o<e.length;o++){var l=e[o];0<l.width&&0<l.height&&a++}a===1&&(t=t.style,t.display=e.length===1?"inline-block":"block",t.marginTop="-"+n.paddingTop,t.marginBottom="-"+n.paddingBottom)}}function Zh(t,e){t=t.style,e=e.style;var n=e!=null?e.hasOwnProperty("viewTransitionName")?e.viewTransitionName:e.hasOwnProperty("view-transition-name")?e["view-transition-name"]:null:null;t.viewTransitionName=n==null||typeof n=="boolean"?"":(""+n).trim(),n=e!=null?e.hasOwnProperty("viewTransitionClass")?e.viewTransitionClass:e.hasOwnProperty("view-transition-class")?e["view-transition-class"]:null:null,t.viewTransitionClass=n==null||typeof n=="boolean"?"":(""+n).trim(),t.display==="inline-block"&&(e==null?t.display=t.margin="":(n=e.display,t.display=n==null||typeof n=="boolean"?"":n,n=e.margin,n!=null?t.margin=n:(n=e.hasOwnProperty("marginTop")?e.marginTop:e["margin-top"],t.marginTop=n==null||typeof n=="boolean"?"":n,e=e.hasOwnProperty("marginBottom")?e.marginBottom:e["margin-bottom"],t.marginBottom=e==null||typeof e=="boolean"?"":e)))}function Fh(t,e,n){return n=n.ownerDocument.defaultView,{rect:t,abs:e.position==="absolute"||e.position==="fixed",clip:e.clipPath!=="none"||e.overflow!=="visible"||e.filter!=="none"||e.mask!=="none"||e.mask!=="none"||e.borderRadius!=="0px",view:0<=t.bottom&&0<=t.right&&t.top<=n.innerHeight&&t.left<=n.innerWidth}}function Gd(t){var e=t.getBoundingClientRect(),n=getComputedStyle(t);return Fh(e,n,t)}function Gv(t){var e=t.getBoundingClientRect();e=new DOMRect(e.x+2e4,e.y+2e4,e.width,e.height);var n=getComputedStyle(t);return Fh(e,n,t)}function Vv(t){return t.documentElement.clientHeight}function Xv(t){this.addEventListener("load",t),this.addEventListener("error",t)}function Yv(t,e,n,a,o,l,u,r,i){var c=e.nodeType===9?e:e.ownerDocument;try{var s=c.startViewTransition({update:function(){var d=c.defaultView,b=d.navigation&&d.navigation.transition,g=c.fonts.status;a();var x=[];if(g==="loaded"&&(Vv(c),c.fonts.status==="loading"&&x.push(c.fonts.ready)),g=x.length,t!==null)for(var E=t.suspenseyImages,f=0,p=0;p<E.length;p++){var h=E[p];if(!h.complete){var y=h.getBoundingClientRect();if(0<y.bottom&&0<y.right&&y.top<d.innerHeight&&y.left<d.innerWidth){if(f+=og(h),f>fr){x.length=g;break}h=new Promise(Xv.bind(h)),x.push(h)}}}if(0<x.length)return d=Promise.race([Promise.all(x),new Promise(function(S){return setTimeout(S,500)})]).then(o,o),(b?Promise.allSettled([b.finished,d]):d).then(l,l);if(o(),b)return b.finished.then(l,l);l()},types:n});c.__reactViewTransition=s;var m=[];return s.ready.then(function(){for(var d=c.documentElement.getAnimations({subtree:!0}),b=0;b<d.length;b++){var g=d[b],x=g.effect,E=x.pseudoElement;if(E!=null&&E.startsWith("::view-transition")){m.push(g),g=x.getKeyframes();for(var f=E=void 0,p=!0,h=0;h<g.length;h++){var y=g[h],S=y.width;if(E===void 0)E=S;else if(E!==S){p=!1;break}if(S=y.height,f===void 0)f=S;else if(f!==S){p=!1;break}delete y.width,delete y.height,y.transform==="none"&&delete y.transform}p&&E!==void 0&&f!==void 0&&(x.setKeyframes(g),p=getComputedStyle(x.target,x.pseudoElement),p.width!==E||p.height!==f)&&(p=g[0],p.width=E,p.height=f,p=g[g.length-1],p.width=E,p.height=f,x.setKeyframes(g))}}u()},function(d){c.__reactViewTransition===s&&(c.__reactViewTransition=null);try{typeof d=="object"&&d!==null&&d.name==="InvalidStateError"&&(d.message==="View transition was skipped because document visibility state is hidden."||d.message==="Skipping view transition because document visibility state has become hidden."||d.message==="Skipping view transition because viewport size changed."||d.message==="Transition was aborted because of invalid state")&&(d=null),d!==null&&i(d)}finally{a(),o(),u()}}),s.finished.finally(function(){for(var d=0;d<m.length;d++)m[d].cancel();c.__reactViewTransition===s&&(c.__reactViewTransition=null),r()}),s}catch{return a(),o(),u(),null}}function fa(t,e){this._scope=document.documentElement,this._selector="::view-transition-"+t+"("+e+")"}fa.prototype.animate=function(t,e){return e=typeof e=="number"?{duration:e}:tt({},e),e.pseudoElement=this._selector,this._scope.animate(t,e)};fa.prototype.getAnimations=function(){for(var t=this._scope,e=this._selector,n=t.getAnimations({subtree:!0}),a=[],o=0;o<n.length;o++){var l=n[o].effect;l!==null&&l.target===t&&l.pseudoElement===e&&a.push(n[o])}return a};fa.prototype.getComputedStyle=function(){return getComputedStyle(this._scope,this._selector)};function Ph(t){return{name:t,group:new fa("group",t),imagePair:new fa("image-pair",t),old:new fa("old",t),new:new fa("new",t)}}function pe(t){this._fragmentFiber=t,this._observers=this._eventListeners=null}pe.prototype.addEventListener=function(t,e,n){var a=null,o=null;if(!(n!=null&&typeof n!="boolean"&&(a=n.signal||null,a!==null&&a.aborted))){this._eventListeners===null&&(this._eventListeners=[]);var l=this._eventListeners;if($h(l,t,e,n)===-1){var u=this,r=e;n!=null&&typeof n!="boolean"&&n.once===!0&&(r=function(i){u.removeEventListener(t,e,n),typeof e=="function"?e.call(this,i):e.handleEvent(i)}),a!==null&&(o=u.removeEventListener.bind(u,t,e,n),a.addEventListener("abort",o,{once:!0}),o=a.removeEventListener.bind(a,"abort",o)),a=zo(n),l.push({type:t,listener:e,optionsOrUseCapture:n,attachedListener:r,cleanup:o}),Wt(this._fragmentFiber.child,!1,kv,t,r,a)}this._eventListeners=l}};function kv(t,e,n,a){return xt(t).addEventListener(e,n,a),!1}pe.prototype.removeEventListener=function(t,e,n){var a=this._eventListeners;if(a!==null&&(e=$h(a,t,e,n),e!==-1)){var o=a[e];n=o.attachedListener;var l=o.cleanup;o=zo(o.optionsOrUseCapture),Wt(this._fragmentFiber.child,!1,Zv,t,n,o),a.splice(e,1),l!==null&&l()}};function Zv(t,e,n,a){return xt(t).removeEventListener(e,n,a),!1}function zo(t){return t!=null&&typeof t!="boolean"&&(t.once===!0||t.signal instanceof AbortSignal)?{capture:t.capture,passive:t.passive}:t}function Qp(t){return t==null?"c=0":typeof t=="boolean"?"c="+(t?"1":"0"):"c="+(t.capture?"1":"0")}function $h(t,e,n,a){if(t.length===0)return-1;a=Qp(a);for(var o=0;o<t.length;o++){var l=t[o];if(l.type===e&&l.listener===n&&Qp(l.optionsOrUseCapture)===a)return o}return-1}pe.prototype.dispatchEvent=function(t){var e=Ta(this._fragmentFiber);if(e===null)return!0;e=xt(e);var n=this._eventListeners;if(n!==null&&0<n.length||!t.bubbles){var a=e.nodeType===9?e.createComment(""):document.createTextNode("");if(n)for(var o=0;o<n.length;o++){var l=n[o];a.addEventListener(l.type,l.attachedListener,zo(l.optionsOrUseCapture))}if(e.appendChild(a),t=a.dispatchEvent(t),n)for(o=0;o<n.length;o++)l=n[o],a.removeEventListener(l.type,l.attachedListener,zo(l.optionsOrUseCapture));return e.removeChild(a),t}return e.dispatchEvent(t)};pe.prototype.focus=function(t){Wt(this._fragmentFiber.child,!0,Kh,t,void 0,void 0)};function Kh(t,e){return t.tag===6?!1:(t=xt(t),a3(t,e))}pe.prototype.focusLast=function(t){var e=[];Wt(this._fragmentFiber.child,!0,qs,e,void 0,void 0);for(var n=e.length-1;0<=n&&!Kh(e[n],t);n--);};function qs(t,e){return e.push(t),!1}pe.prototype.blur=function(){var t=Ta(this._fragmentFiber);t!==null&&(t=xt(t),t=Pl(t).activeElement,t!==null&&Wt(this._fragmentFiber.child,!1,Fv,t,void 0,void 0))};function Fv(t,e){return t.tag===6?!1:(t=xt(t),t===e||t.contains(e)?(e.blur(),!0):!1)}pe.prototype.observeUsing=function(t){this._observers===null&&(this._observers=new Set),this._observers.add(t),Wt(this._fragmentFiber.child,!1,Pv,t,void 0,void 0)};function Pv(t,e){return t.tag===6||(t=xt(t),e.observe(t)),!1}pe.prototype.unobserveUsing=function(t){var e=this._observers;if(e!==null&&e.has(t)){e.delete(t),Wt(this._fragmentFiber.child,!1,$v,t,void 0,void 0);for(var n=e=0;n<Ue.length;n++){var a=Ue[n];a.fragmentInstance===this&&a.observer===t?t.unobserve(a.instance):Ue[e++]=a}Ue.length=e}};function $v(t,e){return t.tag===6||(t=xt(t),e.unobserve(t)),!1}var Ue=[],Lc=!1;function Kv(t,e,n){Ue.push({fragmentInstance:t,observer:e,instance:n}),Lc||(Lc=!0,o3(function(){Lc=!1;var a=Ue;Ue=[];for(var o=0;o<a.length;o++){var l=a[o];l.observer.unobserve(l.instance)}}))}pe.prototype.getClientRects=function(){var t=[];return Wt(this._fragmentFiber.child,!1,Qv,t,void 0,void 0),t};function Qv(t,e){if(t.tag===6){t=t.stateNode;var n=t.ownerDocument.createRange();n.selectNodeContents(t),e.push.apply(e,n.getClientRects())}else t=xt(t),e.push.apply(e,t.getClientRects());return!1}pe.prototype.getRootNode=function(t){var e=Ta(this._fragmentFiber);return e===null?this:xt(e).getRootNode(t)};pe.prototype.compareDocumentPosition=function(t){var e=Ta(this._fragmentFiber);if(e===null)return Node.DOCUMENT_POSITION_DISCONNECTED;var n=[];Wt(this._fragmentFiber.child,!1,qs,n,void 0,void 0);var a=xt(e);if(n.length===0){if(n=a,Nf(this._fragmentFiber)){t:{for(e=this._fragmentFiber.return;e!==null;){if(e.tag===4){e=e.stateNode.containerInfo;break t}if(e.tag===3||e.tag===5||e.tag===27)break;e=e.return}e=null}e!=null&&(n=e)}e=this._fragmentFiber;var o=a=n.compareDocumentPosition(t);return n===t?o=Node.DOCUMENT_POSITION_CONTAINS:a&Node.DOCUMENT_POSITION_CONTAINED_BY&&(n=g0(e)[1],n===null?o=Node.DOCUMENT_POSITION_PRECEDING:(t=xt(n).compareDocumentPosition(t),o=t===0||t&Node.DOCUMENT_POSITION_FOLLOWING?Node.DOCUMENT_POSITION_FOLLOWING:Node.DOCUMENT_POSITION_PRECEDING)),o|=Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC}e=xt(n[0]),o=xt(n[n.length-1]);var l=Nf(this._fragmentFiber)?e.parentElement:a;if(l==null)return Node.DOCUMENT_POSITION_DISCONNECTED;a=l.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_CONTAINED_BY,l=l.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_CONTAINED_BY;var u=e.compareDocumentPosition(t),r=o.compareDocumentPosition(t),i=u&Node.DOCUMENT_POSITION_CONTAINED_BY||r&Node.DOCUMENT_POSITION_CONTAINED_BY;return r=a&&l&&u&Node.DOCUMENT_POSITION_FOLLOWING&&r&Node.DOCUMENT_POSITION_PRECEDING,e=a&&e===t||l&&o===t||i||r?Node.DOCUMENT_POSITION_CONTAINED_BY:!a&&e===t||!l&&o===t?Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC:u,e&Node.DOCUMENT_POSITION_DISCONNECTED||e&Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC||Jv(e,this._fragmentFiber,n[0],n[n.length-1],t)?e:Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC};function Jv(t,e,n,a,o){var l=ma(o);if(t&Node.DOCUMENT_POSITION_CONTAINED_BY){if(n=!!l)t:{for(;l!==null;){if(l.tag===7&&(l===e||l.alternate===e)){n=!0;break t}l=l.return}n=!1}return n}if(t&Node.DOCUMENT_POSITION_CONTAINS){if(l===null)return l=o.ownerDocument,o===l||o===l.documentElement||o===l.body;t:{for(l=e,e=Ta(e);l!==null;){if(!(l.tag!==5&&l.tag!==3&&l.tag!==27||l!==e&&l.alternate!==e)){l=!0;break t}l=l.return}l=!1}return l}return t&Node.DOCUMENT_POSITION_PRECEDING?((e=!!l)&&!(e=l===n)&&(e=Bc(n,l,Af),e===null?e=!1:(Wt(e,!0,T1,l,n),l=to,to=null,e=l!==null)),e):t&Node.DOCUMENT_POSITION_FOLLOWING?((e=!!l)&&!(e=l===a)&&(e=Bc(a,l,Af),e===null?e=!1:(Wt(e,!0,M1,l,a),l=to,Uc=to=null,e=l!==null)),e):!1}function Jp(t,e){var n=t.ownerDocument.createRange();n.selectNodeContents(t),t=n.getBoundingClientRect(),window.scrollTo(window.scrollX+t.left,e?window.scrollY+t.top:window.scrollY+t.bottom-window.innerHeight)}pe.prototype.scrollIntoView=function(t){if(typeof t=="object")throw Error(R(566));var e=[];Wt(this._fragmentFiber.child,!1,qs,e,void 0,void 0);var n=t!==!1;if(e.length===0){var a=g0(this._fragmentFiber);if(a=n?a[1]||a[0]||Ta(this._fragmentFiber):a[0]||a[1],a===null)return;if(a.tag===6){t=xt(a),Jp(t,n);return}if(a=xt(a),a.nodeType!==9){if(a.nodeType===11){n="host"in a?a.host:null,n!==null&&n.scrollIntoView(t);return}a.scrollIntoView(t)}}for(a=n?e.length-1:0;a!==(n?-1:e.length);){var o=e[a];o.tag===6?(o=xt(o),Jp(o,n)):xt(o).scrollIntoView(t),a+=n?-1:1}};function Iv(t,e){return t=xt(t),Qh(t,e),!1}function Qh(t,e){t.reactFragments==null&&(t.reactFragments=new Set),t.reactFragments.add(e)}function Jh(t,e){var n=e._eventListeners;if(n!==null)for(var a=0;a<n.length;a++){var o=n[a];t.addEventListener(o.type,o.attachedListener,zo(o.optionsOrUseCapture))}t.nodeType!==3&&(n=e._observers,n!==null&&n.forEach(function(l){for(var u=0,r=0;r<Ue.length;r++){var i=Ue[r];(i.fragmentInstance!==e||i.observer!==l||i.instance!==t)&&(Ue[u++]=i)}Ue.length=u,l.observe(t)}),Qh(t,e))}function Wv(t,e){var n=e._eventListeners;if(n!==null)for(var a=0;a<n.length;a++){var o=n[a];t.removeEventListener(o.type,o.attachedListener,zo(o.optionsOrUseCapture))}t.nodeType!==3&&(n=e._observers,n!==null&&n.forEach(function(l){typeof l.rootMargin=="string"?Kv(e,l,t):l.unobserve(t)}),t.reactFragments!=null&&t.reactFragments.delete(e))}function Vd(t){var e=t.firstChild;for(e&&e.nodeType===10&&(e=e.nextSibling);e;){var n=e;switch(e=e.nextSibling,n.nodeName){case"HTML":case"HEAD":case"BODY":Vd(n),Fr(n);continue;case"SCRIPT":case"STYLE":continue;case"LINK":if(n.rel.toLowerCase()==="stylesheet")continue}t.removeChild(n)}}function t3(t,e,n,a){for(;t.nodeType===1;){var o=n;if(t.nodeName.toLowerCase()!==e.toLowerCase()){if(!a&&(t.nodeName!=="INPUT"||t.type!=="hidden"))break}else if(a){if(!t[nu])switch(e){case"meta":if(!t.hasAttribute("itemprop"))break;return t;case"link":if(l=t.getAttribute("rel"),l==="stylesheet"&&t.hasAttribute("data-precedence"))break;if(l!==o.rel||t.getAttribute("href")!==(o.href==null||o.href===""?null:o.href)||t.getAttribute("crossorigin")!==(o.crossOrigin==null?null:o.crossOrigin)||t.getAttribute("title")!==(o.title==null?null:o.title))break;return t;case"style":if(t.hasAttribute("data-precedence"))break;return t;case"script":if(l=t.getAttribute("src"),(l!==(o.src==null?null:o.src)||t.getAttribute("type")!==(o.type==null?null:o.type)||t.getAttribute("crossorigin")!==(o.crossOrigin==null?null:o.crossOrigin))&&l&&t.hasAttribute("async")&&!t.hasAttribute("itemprop"))break;return t;default:return t}}else if(e==="input"&&t.type==="hidden"){var l=o.name==null?null:""+o.name;if(o.type==="hidden"&&t.getAttribute("name")===l)return t}else return t;if(t=Me(t.nextSibling),t===null)break}return null}function e3(t,e,n){if(e==="")return null;for(;t.nodeType!==3;)if((t.nodeType!==1||t.nodeName!=="INPUT"||t.type!=="hidden")&&!n||(t=Me(t.nextSibling),t===null))return null;return t}function Ih(t,e){for(;t.nodeType!==8;)if((t.nodeType!==1||t.nodeName!=="INPUT"||t.type!=="hidden")&&!e||(t=Me(t.nextSibling),t===null))return null;return t}function Xd(t){return t.data==="$?"||t.data==="$~"}function Gs(t){return t.data==="$!"||t.data==="$?"&&t.ownerDocument.readyState!=="loading"}function n3(t,e){var n=t.ownerDocument;if(t.data==="$~")t._reactRetry=e;else if(t.data!=="$?"||n.readyState!=="loading")e();else{var a=function(){e(),n.removeEventListener("DOMContentLoaded",a)};n.addEventListener("DOMContentLoaded",a),t._reactRetry=a}}function Me(t){for(;t!=null;t=t.nextSibling){var e=t.nodeType;if(e===1||e===3)break;if(e===8){if(e=t.data,e==="$"||e==="$!"||e==="$?"||e==="$~"||e==="&"||e==="F!"||e==="F")break;if(e==="/$"||e==="/&")return null}}return t}var Yd=null;function Ip(t){t=t.nextSibling;for(var e=0;t;){if(t.nodeType===8){var n=t.data;if(n==="/$"||n==="/&"){if(e===0)return Me(t.nextSibling);e--}else n!=="$"&&n!=="$!"&&n!=="$?"&&n!=="$~"&&n!=="&"||e++}t=t.nextSibling}return null}function Wp(t){t=t.previousSibling;for(var e=0;t;){if(t.nodeType===8){var n=t.data;if(n==="$"||n==="$!"||n==="$?"||n==="$~"||n==="&"){if(e===0)return t;e--}else n!=="/$"&&n!=="/&"||e++}t=t.previousSibling}return null}function a3(t,e){function n(){a=!0}if(t.ownerDocument.activeElement===t)return!0;var a=!1;try{t.ownerDocument.addEventListener("focus",n,!0),(t.focus||HTMLElement.prototype.focus).call(t,e)}finally{t.ownerDocument.removeEventListener("focus",n,!0)}return a}function o3(t){Pp(function(){Pp(function(e){return t(e)})})}function Wh(t,e,n){switch(e=Pl(n),t){case"html":if(t=e.documentElement,!t)throw Error(R(452));return t;case"head":if(t=e.head,!t)throw Error(R(453));return t;case"body":if(t=e.body,!t)throw Error(R(454));return t;default:throw Error(R(451))}}function tg(t,e,n){for(var a in n){var o=n[a];n.hasOwnProperty(a)&&o!=null&&K(t,e,a,null,_v,o)}n.dangerouslySetInnerHTML!=null&&(t.textContent=""),t.onclick===$e&&(t.onclick=null),Fr(t)}function Hc(t){for(var e=t.attributes;e.length;)t.removeAttributeNode(e[0]);Fr(t)}var Ne=new Map,t0=new Set;function $l(t){if(typeof t.getRootNode=="function"){var e=t.getRootNode();if(e.nodeType===9||e.nodeType===11)return e}return t.nodeType===9?t:t.ownerDocument}var Rn=k.d;k.d={f:l3,r:u3,D:r3,C:i3,L:c3,m:d3,X:m3,S:s3,M:f3};function l3(){var t=Rn.f(),e=ui();return t||e}function u3(t){var e=Bo(t);e!==null&&e.tag===5&&e.type==="form"?jb(e):Rn.r(t)}var Vo=typeof document>"u"?null:document;function eg(t,e,n){var a=Vo;if(a&&typeof e=="string"&&e){var o=Ce(e);o='link[rel="'+t+'"][href="'+o+'"]',typeof n=="string"&&(o+='[crossorigin="'+n+'"]'),t0.has(o)||(t0.add(o),t={rel:t,crossOrigin:n,href:e},a.querySelector(o)===null&&(e=a.createElement("link"),Bt(e,"link",t),Dt(e),a.head.appendChild(e)))}}function r3(t){Rn.D(t),eg("dns-prefetch",t,null)}function i3(t,e){Rn.C(t,e),eg("preconnect",t,e)}function c3(t,e,n){Rn.L(t,e,n);var a=Vo;if(a&&t&&e){var o='link[rel="preload"][as="'+Ce(e)+'"]';e==="image"&&n&&n.imageSrcSet?(o+='[imagesrcset="'+Ce(n.imageSrcSet)+'"]',typeof n.imageSizes=="string"&&(o+='[imagesizes="'+Ce(n.imageSizes)+'"]')):o+='[href="'+Ce(t)+'"]';var l=o;switch(e){case"style":l=Oo(t);break;case"script":l=Xo(t)}if(!(Ne.has(l)||(t=tt({rel:"preload",href:e==="image"&&n&&n.imageSrcSet?void 0:t,as:e},n),Ne.set(l,t),a.querySelector(o)!==null||e==="style"&&a.querySelector(iu(l))||e==="script"&&a.querySelector(cu(l))))){var u=a.createElement("link");Bt(u,"link",t),e==="style"&&(u[xr]=!0,u.onload=u.onerror=function(){A0(u)}),Dt(u),a.head.appendChild(u)}}}function d3(t,e){Rn.m(t,e);var n=Vo;if(n&&t){var a=e&&typeof e.as=="string"?e.as:"script",o='link[rel="modulepreload"][as="'+Ce(a)+'"][href="'+Ce(t)+'"]',l=o;switch(a){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":l=Xo(t)}if(!Ne.has(l)&&(t=tt({rel:"modulepreload",href:t},e),Ne.set(l,t),n.querySelector(o)===null)){switch(a){case"audioworklet":case"paintworklet":case"serviceworker":case"sharedworker":case"worker":case"script":if(n.querySelector(cu(l)))return}a=n.createElement("link"),Bt(a,"link",t),Dt(a),n.head.appendChild(a)}}}function s3(t,e,n){Rn.S(t,e,n);var a=Vo;if(a&&t){var o=fo(a).hoistableStyles,l=Oo(t);e=e||"default";var u=o.get(l);if(!u){var r={loading:0,preload:null};if(u=a.querySelector(iu(l)))r.loading=5;else{t=tt({rel:"stylesheet",href:t,"data-precedence":e},n),(n=Ne.get(l))&&Vs(t,n);var i=u=a.createElement("link");Dt(i),Bt(i,"link",t),i._p=new Promise(function(c,s){i.onload=c,i.onerror=s}),i.addEventListener("load",function(){r.loading|=1}),i.addEventListener("error",function(){r.loading|=2}),r.loading|=4,sr(u,e,a)}u={type:"stylesheet",instance:u,count:1,state:r},o.set(l,u)}}}function m3(t,e){Rn.X(t,e);var n=Vo;if(n&&t){var a=fo(n).hoistableScripts,o=Xo(t),l=a.get(o);l||(l=n.querySelector(cu(o)),l||(t=tt({src:t,async:!0},e),(e=Ne.get(o))&&Xs(t,e),l=n.createElement("script"),Dt(l),Bt(l,"link",t),n.head.appendChild(l)),l={type:"script",instance:l,count:1,state:null},a.set(o,l))}}function f3(t,e){Rn.M(t,e);var n=Vo;if(n&&t){var a=fo(n).hoistableScripts,o=Xo(t),l=a.get(o);l||(l=n.querySelector(cu(o)),l||(t=tt({src:t,async:!0,type:"module"},e),(e=Ne.get(o))&&Xs(t,e),l=n.createElement("script"),Dt(l),Bt(l,"link",t),n.head.appendChild(l)),l={type:"script",instance:l,count:1,state:null},a.set(o,l))}}function e0(t,e,n,a){var o=(o=qn.current)?$l(o):null;if(!o)throw Error(R(446));switch(t){case"meta":case"title":return null;case"style":return typeof n.precedence=="string"&&typeof n.href=="string"?(n=Oo(n.href),e=fo(o).hoistableStyles,a=e.get(n),a||(a={type:"style",instance:null,count:0,state:null},e.set(n,a)),a):{type:"void",instance:null,count:0,state:null};case"link":if(n.rel==="stylesheet"&&typeof n.href=="string"&&typeof n.precedence=="string"){t=Oo(n.href);var l=fo(o).hoistableStyles,u=l.get(t);if(u||(o=o.ownerDocument||o,u={type:"stylesheet",instance:null,count:0,state:{loading:0,preload:null}},l.set(t,u),(l=o.querySelector(iu(t)))?l._p||(u.instance=l,u.state.loading=5):(l=Ne.get(t),l||(l={rel:"preload",as:"style",href:n.href,crossOrigin:n.crossOrigin,integrity:n.integrity,media:n.media,hrefLang:n.hrefLang,referrerPolicy:n.referrerPolicy},Ne.set(t,l)),p3(o,t,l,u.state))),e&&a===null)throw Error(R(528,""));return u}if(e&&a!==null)throw Error(R(529,""));return null;case"script":return e=n.async,n=n.src,typeof n=="string"&&e&&typeof e!="function"&&typeof e!="symbol"?(n=Xo(n),e=fo(o).hoistableScripts,a=e.get(n),a||(a={type:"script",instance:null,count:0,state:null},e.set(n,a)),a):{type:"void",instance:null,count:0,state:null};default:throw Error(R(444,t))}}function Oo(t){return'href="'+Ce(t)+'"'}function iu(t){return'link[rel="stylesheet"]['+t+"]"}function ng(t){return tt({},t,{"data-precedence":t.precedence,precedence:null})}function p3(t,e,n,a){if(e=t.querySelector('link[rel="preload"][as="style"]['+e+"]")){if(e[xr]!==!0){a.loading=1;return}}else e=t.createElement("link"),e[xr]=!0,e.onload=e.onerror=A0.bind(null,e),Bt(e,"link",n),Dt(e),t.head.appendChild(e);a.preload=e,e.addEventListener("load",function(){return a.loading|=1}),e.addEventListener("error",function(){return a.loading|=2})}function Xo(t){return'[src="'+Ce(t)+'"]'}function cu(t){return"script[async]"+t}function n0(t,e,n){if(e.count++,e.instance===null)switch(e.type){case"style":var a=t.querySelector('style[data-href~="'+Ce(n.href)+'"]');if(a)return e.instance=a,Dt(a),a;var o=tt({},n,{"data-href":n.href,"data-precedence":n.precedence,href:null,precedence:null});return a=(t.ownerDocument||t).createElement("style"),Dt(a),Bt(a,"style",o),sr(a,n.precedence,t),e.instance=a;case"stylesheet":o=Oo(n.href);var l=t.querySelector(iu(o));if(l)return e.state.loading|=4,e.instance=l,Dt(l),l;a=ng(n),(o=Ne.get(o))&&Vs(a,o),l=(t.ownerDocument||t).createElement("link"),Dt(l);var u=l;return u._p=new Promise(function(r,i){u.onload=r,u.onerror=i}),Bt(l,"link",a),e.state.loading|=4,sr(l,n.precedence,t),e.instance=l;case"script":return l=Xo(n.src),(o=t.querySelector(cu(l)))?(e.instance=o,Dt(o),o):(a=n,(o=Ne.get(l))&&(a=tt({},n),Xs(a,o)),t=t.ownerDocument||t,o=t.createElement("script"),Dt(o),Bt(o,"link",a),t.head.appendChild(o),e.instance=o);case"void":return null;default:throw Error(R(443,e.type))}else e.type==="stylesheet"&&(e.state.loading&4)===0&&(a=e.instance,e.state.loading|=4,sr(a,n.precedence,t));return e.instance}function sr(t,e,n){for(var a=n.querySelectorAll('link[rel="stylesheet"][data-precedence],style[data-precedence]'),o=a.length?a[a.length-1]:null,l=o,u=0;u<a.length;u++){var r=a[u];if(r.dataset.precedence===e)l=r;else if(l!==o)break}l?l.parentNode.insertBefore(t,l.nextSibling):(e=n.nodeType===9?n.head:n,e.insertBefore(t,e.firstChild))}function Vs(t,e){t.crossOrigin==null&&(t.crossOrigin=e.crossOrigin),t.referrerPolicy==null&&(t.referrerPolicy=e.referrerPolicy),t.title==null&&(t.title=e.title)}function Xs(t,e){t.crossOrigin==null&&(t.crossOrigin=e.crossOrigin),t.referrerPolicy==null&&(t.referrerPolicy=e.referrerPolicy),t.integrity==null&&(t.integrity=e.integrity)}var mr=null;function a0(t,e,n){if(mr===null){var a=new Map,o=mr=new Map;o.set(n,a)}else o=mr,a=o.get(n),a||(a=new Map,o.set(n,a));if(a.has(t))return a;for(a.set(t,null),n=n.getElementsByTagName(t),o=0;o<n.length;o++){var l=n[o];if(!(l[nu]||l[_t]||t==="link"&&l.getAttribute("rel")==="stylesheet")&&l.namespaceURI!=="http://www.w3.org/2000/svg"){var u=l.getAttribute(e)||"";u=t+u;var r=a.get(u);r?r.push(l):a.set(u,[l])}}return a}function kd(t,e,n){t=t.ownerDocument||t,t.head.insertBefore(n,e==="title"?t.querySelector("head > title"):null)}function b3(t,e,n){if(n===1||e.itemProp!=null)return!1;switch(t){case"meta":case"title":return!0;case"style":if(typeof e.precedence!="string"||typeof e.href!="string"||e.href==="")break;return!0;case"link":if(typeof e.rel!="string"||typeof e.href!="string"||e.href===""||e.onLoad||e.onError)break;return e.rel==="stylesheet"?(t=e.disabled,typeof e.precedence=="string"&&t==null):!0;case"script":if(e.async&&typeof e.async!="function"&&typeof e.async!="symbol"&&!e.onLoad&&!e.onError&&e.src&&typeof e.src=="string")return!0}return!1}function o0(t,e){return t==="img"&&e.src!=null&&e.src!==""&&e.onLoad==null&&e.loading!=="lazy"}function ag(t){return!(t.type==="stylesheet"&&(t.state.loading&3)===0)}function og(t){return(t.width||100)*(t.height||100)*(typeof devicePixelRatio=="number"?devicePixelRatio:1)*.25}function l0(t,e){typeof e.decode=="function"&&(t.imgCount++,e.complete||(t.imgBytes+=og(e),t.suspenseyImages.push(e)),t=y3.bind(t),e.decode().then(t,t))}function h3(t,e,n,a){if(n.type==="stylesheet"&&(typeof a.media!="string"||matchMedia(a.media).matches!==!1)&&(n.state.loading&4)===0){if(n.instance===null){var o=Oo(a.href),l=e.querySelector(iu(o));if(l){e=l._p,e!==null&&typeof e=="object"&&typeof e.then=="function"&&(t.count++,t=Kl.bind(t),e.then(t,t)),n.state.loading|=4,n.instance=l,Dt(l);return}l=e.ownerDocument||e,a=ng(a),(o=Ne.get(o))&&Vs(a,o),l=l.createElement("link"),Dt(l);var u=l;u._p=new Promise(function(r,i){u.onload=r,u.onerror=i}),Bt(l,"link",a),n.instance=l}t.stylesheets===null&&(t.stylesheets=new Map),t.stylesheets.set(n,e),(e=n.state.preload)&&(n.state.loading&3)===0&&(t.count++,n=Kl.bind(t),e.addEventListener("load",n),e.addEventListener("error",n))}}var fr=0;function g3(t,e){return t.stylesheets&&t.count===0&&pr(t,t.stylesheets),0<t.count||0<t.imgCount?function(n){var a=setTimeout(function(){if(t.stylesheets&&pr(t,t.stylesheets),t.unsuspend){var l=t.unsuspend;t.unsuspend=null,l()}},6e4+e);0<t.imgBytes&&fr===0&&(fr=62500*Hv());var o=setTimeout(function(){if(t.waitingForImages=!1,t.count===0&&(t.stylesheets&&pr(t,t.stylesheets),t.unsuspend)){var l=t.unsuspend;t.unsuspend=null,l()}},(t.imgBytes>fr?50:800)+e);return t.unsuspend=n,function(){t.unsuspend=null,clearTimeout(a),clearTimeout(o)}}:null}function lg(t){if(t.count===0&&(t.imgCount===0||!t.waitingForImages)){if(t.stylesheets)pr(t,t.stylesheets);else if(t.unsuspend){var e=t.unsuspend;t.unsuspend=null,e()}}}function Kl(){this.count--,lg(this)}function y3(){this.imgCount--,lg(this)}var Yr=null;function pr(t,e){t.stylesheets=null,t.unsuspend!==null&&(t.count++,Yr=new Map,e.forEach(v3,t),Yr=null,Kl.call(t))}function v3(t,e){if(!(e.state.loading&4)){var n=Yr.get(t);if(n)var a=n.get(null);else{n=new Map,Yr.set(t,n);for(var o=t.querySelectorAll("link[data-precedence],style[data-precedence]"),l=0;l<o.length;l++){var u=o[l];(u.nodeName==="LINK"||u.getAttribute("media")!=="not all")&&(n.set(u.dataset.precedence,u),a=u)}a&&n.set(null,a)}o=e.instance,u=o.getAttribute("data-precedence"),l=n.get(u)||a,l===a&&n.set(null,o),n.set(u,o),this.count++,a=Kl.bind(this),o.addEventListener("load",a),o.addEventListener("error",a),l?l.parentNode.insertBefore(o,l.nextSibling):(t=t.nodeType===9?t.head:t,t.insertBefore(o,t.firstChild)),e.state.loading|=4}}var _o={$$typeof:Pe,Provider:null,Consumer:null,_currentValue:pa,_currentValue2:pa,_threadCount:0};function x3(t,e,n,a,o,l,u,r,i){this.tag=1,this.containerInfo=t,this.pingCache=this.current=this.pendingChildren=null,this.timeoutHandle=-1,this.callbackNode=this.next=this.pendingContext=this.context=this.cancelPendingCommit=null,this.callbackPriority=0,this.expirationTimes=cc(-1),this.entangledLanes=this.shellSuspendCounter=this.errorRecoveryDisabledLanes=this.expiredLanes=this.warmLanes=this.pingedLanes=this.suspendedLanes=this.pendingLanes=0,this.entanglements=cc(0),this.hiddenUpdates=cc(null),this.identifierPrefix=a,this.onUncaughtError=o,this.onCaughtError=l,this.onRecoverableError=u,this.pooledCache=null,this.pooledCacheLanes=0,this.formState=i,this.transitionTypes=null,this.incompleteTransitions=new Map}function ug(t,e,n,a,o,l,u,r,i,c,s,m){return t=new x3(t,e,n,u,i,c,s,m,r),e=1,l===!0&&(e|=24),l=Jt(3,null,null,e),t.current=l,l.stateNode=t,e=is(),e.refCount++,t.pooledCache=e,e.refCount++,l.memoizedState={element:a,isDehydrated:n,cache:e},ss(l),t}function rg(t){return t?(t=io,t):io}function ig(t,e,n,a,o,l){o=rg(o),a.context===null?a.context=o:a.pendingContext=o,a=Vn(e),a.payload={element:n},l=l===void 0?null:l,l!==null&&(a.callback=l),n=Xn(t,a,e),n!==null&&(It(n,t,e),Tl(n,t,e))}function u0(t,e){if(t=t.memoizedState,t!==null&&t.dehydrated!==null){var n=t.retryLane;t.retryLane=n!==0&&n<e?n:e}}function Ys(t,e){u0(t,e),(t=t.alternate)&&u0(t,e)}function cg(t){if(t.tag===13||t.tag===31){var e=Aa(t,67108864);e!==null&&It(e,t,67108864),Ys(t,67108864)}}function r0(t){if(t.tag===13||t.tag===31){var e=me();e=Qd(e);var n=Aa(t,e);n!==null&&It(n,t,e),Ys(t,e)}}var Lo=!0;function R3(t,e,n,a){var o=N.T;N.T=null;var l=k.p;try{k.p=2,ks(t,e,n,a)}finally{k.p=l,N.T=o}}function E3(t,e,n,a){var o=N.T;N.T=null;var l=k.p;try{k.p=8,ks(t,e,n,a)}finally{k.p=l,N.T=o}}function ks(t,e,n,a){if(Lo){var o=Zd(a);if(o===null)Oc(t,e,a,kr,n),i0(t,a);else if(w3(o,t,e,n,a))a.stopPropagation();else if(i0(t,a),e&4&&-1<S3.indexOf(t)){for(;o!==null;){var l=Bo(o);if(l!==null)switch(l.tag){case 3:if(l=l.stateNode,l.current.memoizedState.isDehydrated){var u=ca(l.pendingLanes);if(u!==0){var r=l;for(r.pendingLanes|=2,r.entangledLanes|=2;u;){var i=1<<31-se(u);r.entanglements[1]|=i,u&=~i}en(l),(Y&6)===0&&(jr=ce()+500,ru(0,!1))}}break;case 31:case 13:r=Aa(l,2),r!==null&&It(r,l,2),ui(),Ys(l,2)}if(l=Zd(a),l===null&&Oc(t,e,a,kr,n),l===o)break;o=l}o!==null&&a.stopPropagation()}else Oc(t,e,a,null,n)}}function Zd(t){return t=Wd(t),Zs(t)}var kr=null;function Zs(t){if(kr=null,t=ma(t),t!==null){var e=Il(t);if(e===null)t=null;else{var n=e.tag;if(n===13){if(t=p0(e),t!==null)return t;t=null}else if(n===31){if(t=b0(e),t!==null)return t;t=null}else if(n===3){if(e.stateNode.current.memoizedState.isDehydrated)return e.tag===3?e.stateNode.containerInfo:null;t=null}else e!==t&&(t=null)}}return kr=t,null}function dg(t){switch(t){case"beforetoggle":case"cancel":case"click":case"close":case"contextmenu":case"copy":case"cut":case"auxclick":case"dblclick":case"dragend":case"dragstart":case"drop":case"focusin":case"focusout":case"input":case"invalid":case"keydown":case"keypress":case"keyup":case"mousedown":case"mouseup":case"paste":case"pause":case"play":case"pointercancel":case"pointerdown":case"pointerup":case"ratechange":case"reset":case"seeked":case"submit":case"toggle":case"touchcancel":case"touchend":case"touchstart":case"volumechange":case"change":case"selectionchange":case"textInput":case"compositionstart":case"compositionend":case"compositionupdate":case"beforeblur":case"afterblur":case"beforeinput":case"blur":case"fullscreenchange":case"fullscreenerror":case"focus":case"hashchange":case"popstate":case"select":case"selectstart":return 2;case"drag":case"dragenter":case"dragexit":case"dragleave":case"dragover":case"mousemove":case"mouseout":case"mouseover":case"pointermove":case"pointerout":case"pointerover":case"resize":case"scroll":case"touchmove":case"wheel":case"mouseenter":case"mouseleave":case"pointerenter":case"pointerleave":return 8;case"message":switch(B1()){case R0:return 2;case E0:return 8;case vr:case j1:return 32;case S0:return 268435456;default:return 32}default:return 32}}var Fd=!1,Fn=null,Pn=null,$n=null,Ql=new Map,Jl=new Map,On=[],S3="mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");function i0(t,e){switch(t){case"focusin":case"focusout":Fn=null;break;case"dragenter":case"dragleave":Pn=null;break;case"mouseover":case"mouseout":$n=null;break;case"pointerover":case"pointerout":Ql.delete(e.pointerId);break;case"gotpointercapture":case"lostpointercapture":Jl.delete(e.pointerId)}}function hl(t,e,n,a,o,l){return t===null||t.nativeEvent!==l?(t={blockedOn:e,domEventName:n,eventSystemFlags:a,nativeEvent:l,targetContainers:[o]},e!==null&&(e=Bo(e),e!==null&&cg(e)),t):(t.eventSystemFlags|=a,e=t.targetContainers,o!==null&&e.indexOf(o)===-1&&e.push(o),t)}function w3(t,e,n,a,o){switch(e){case"focusin":return Fn=hl(Fn,t,e,n,a,o),!0;case"dragenter":return Pn=hl(Pn,t,e,n,a,o),!0;case"mouseover":return $n=hl($n,t,e,n,a,o),!0;case"pointerover":var l=o.pointerId;return Ql.set(l,hl(Ql.get(l)||null,t,e,n,a,o)),!0;case"gotpointercapture":return l=o.pointerId,Jl.set(l,hl(Jl.get(l)||null,t,e,n,a,o)),!0}return!1}function sg(t){var e=ma(t.target);if(e!==null){var n=Il(e);if(n!==null){if(e=n.tag,e===13){if(e=p0(n),e!==null){t.blockedOn=e,Lf(t.priority,function(){r0(n)});return}}else if(e===31){if(e=b0(n),e!==null){t.blockedOn=e,Lf(t.priority,function(){r0(n)});return}}else if(e===3&&n.stateNode.current.memoizedState.isDehydrated){t.blockedOn=n.tag===3?n.stateNode.containerInfo:null;return}}}t.blockedOn=null}function br(t){if(t.blockedOn!==null)return!1;for(var e=t.targetContainers;0<e.length;){var n=Zd(t.nativeEvent);if(n===null){n=t.nativeEvent;var a=new n.constructor(n.type,n);Kc=a,n.target.dispatchEvent(a),Kc=null}else return e=Bo(n),e!==null&&cg(e),t.blockedOn=n,!1;e.shift()}return!0}function c0(t,e,n){br(t)&&n.delete(e)}function C3(){Fd=!1,Fn!==null&&br(Fn)&&(Fn=null),Pn!==null&&br(Pn)&&(Pn=null),$n!==null&&br($n)&&($n=null),Ql.forEach(c0),Jl.forEach(c0)}function Ku(t,e){t.blockedOn===e&&(t.blockedOn=null,Fd||(Fd=!0,Rt.unstable_scheduleCallback(Rt.unstable_NormalPriority,C3)))}var Qu=null;function d0(t){Qu!==t&&(Qu=t,Rt.unstable_scheduleCallback(Rt.unstable_NormalPriority,function(){Qu===t&&(Qu=null);for(var e=0;e<t.length;e+=3){var n=t[e],a=t[e+1],o=t[e+2];if(typeof a!="function"){if(Zs(a||n)===null)continue;break}var l=Bo(n);l!==null&&(t.splice(e,3),e-=3,sd(l,{pending:!0,data:o,method:n.method,action:a},a,o))}}))}function Ho(t){function e(i){return Ku(i,t)}Fn!==null&&Ku(Fn,t),Pn!==null&&Ku(Pn,t),$n!==null&&Ku($n,t),Ql.forEach(e),Jl.forEach(e);for(var n=0;n<On.length;n++){var a=On[n];a.blockedOn===t&&(a.blockedOn=null)}for(;0<On.length&&(n=On[0],n.blockedOn===null);)sg(n),n.blockedOn===null&&On.shift();if(n=(t.ownerDocument||t).$$reactFormReplay,n!=null)for(a=0;a<n.length;a+=3){var o=n[a],l=n[a+1],u=o[te]||null;if(typeof l=="function")u||d0(n);else if(u){var r=null;if(l&&l.hasAttribute("formAction")){if(o=l,u=l[te]||null)r=u.formAction;else if(Zs(o)!==null)continue}else r=u.action;typeof r=="function"?n[a+1]=r:(n.splice(a,3),a-=3),d0(n)}}}function mg(){function t(l){l.canIntercept&&l.info==="react-transition"&&l.intercept({handler:function(){return new Promise(function(u){return o=u})},focusReset:"manual",scroll:"manual"})}function e(){o!==null&&(o(),o=null),a||setTimeout(n,20)}function n(){if(!a&&!navigation.transition){var l=navigation.currentEntry;l&&l.url!=null&&navigation.navigate(l.url,{state:l.getState(),info:"react-transition",history:"replace"})}}if(typeof navigation=="object"){var a=!1,o=null;return navigation.addEventListener("navigate",t),navigation.addEventListener("navigatesuccess",e),navigation.addEventListener("navigateerror",e),setTimeout(n,100),function(){a=!0,navigation.removeEventListener("navigate",t),navigation.removeEventListener("navigatesuccess",e),navigation.removeEventListener("navigateerror",e),o!==null&&(o(),o=null)}}}function Fs(t){this._internalRoot=t}ci.prototype.render=Fs.prototype.render=function(t){var e=this._internalRoot;if(e===null)throw Error(R(409));var n=e.current,a=me();ig(n,a,t,e,null,null)};ci.prototype.unmount=Fs.prototype.unmount=function(){var t=this._internalRoot;if(t!==null){this._internalRoot=null;var e=t.containerInfo;ig(t.current,2,null,t,null,null),ui(),e[Uo]=null}};function ci(t){this._internalRoot=t}ci.prototype.unstable_scheduleHydration=function(t){if(t){var e=N0();t={blockedOn:null,target:t,priority:e};for(var n=0;n<On.length&&e!==0&&e<On[n].priority;n++);On.splice(n,0,t),n===0&&sg(t)}};var s0=m0.version;if(s0!=="19.3.1")throw Error(R(527,s0,"19.3.1"));k.findDOMNode=function(t){var e=t._reactInternals;if(e===void 0)throw typeof t.render=="function"?Error(R(188)):(t=Object.keys(t).join(","),Error(R(268,t)));return t=D1(e),t=t!==null?h0(t):null,t=t===null?null:t.stateNode,t};var D3={bundleType:0,version:"19.3.1",rendererPackageName:"react-dom",currentDispatcherRef:N,reconcilerVersion:"19.3.1"};if(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__<"u"&&(gl=__REACT_DEVTOOLS_GLOBAL_HOOK__,!gl.isDisabled&&gl.supportsFiber))try{Wl=gl.inject(D3),de=gl}catch{}var gl;di.createRoot=function(t,e){if(!f0(t))throw Error(R(299));var n=!1,a="",o=Fb,l=Pb,u=$b;return e!=null&&(e.unstable_strictMode===!0&&(n=!0),e.identifierPrefix!==void 0&&(a=e.identifierPrefix),e.onUncaughtError!==void 0&&(o=e.onUncaughtError),e.onCaughtError!==void 0&&(l=e.onCaughtError),e.onRecoverableError!==void 0&&(u=e.onRecoverableError)),e=ug(t,1,!1,null,null,n,a,null,o,l,u,mg),t[Uo]=e.current,Bs(t),new Fs(e)};di.hydrateRoot=function(t,e,n){if(!f0(t))throw Error(R(299));var a=!1,o="",l=Fb,u=Pb,r=$b,i=null;return n!=null&&(n.unstable_strictMode===!0&&(a=!0),n.identifierPrefix!==void 0&&(o=n.identifierPrefix),n.onUncaughtError!==void 0&&(l=n.onUncaughtError),n.onCaughtError!==void 0&&(u=n.onCaughtError),n.onRecoverableError!==void 0&&(r=n.onRecoverableError),n.formState!==void 0&&(i=n.formState)),e=ug(t,1,!0,e,n??null,a,o,i,l,u,r,mg),e.context=rg(null),n=e.current,a=me(),a=Qd(a),o=Vn(a),o.callback=null,Xn(n,o,a),n=a,e.current.lanes=n,eu(e,n),en(e),t[Uo]=e.current,Bs(t),new ci(e)};di.version="19.3.1"});var hg=Ge((Mx,bg)=>{"use strict";function pg(){if(!(typeof __REACT_DEVTOOLS_GLOBAL_HOOK__>"u"||typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE!="function"))try{__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(pg)}catch(t){console.error(t)}}pg(),bg.exports=fg()});var rf=X(At(),1);var rl={ru:"Русский",en:"English",es:"Español",fr:"Français",de:"Deutsch","zh-CN":"简体中文",ko:"한국어"},g1="en",ef={ru:"🇷🇺",en:"🇺🇸",es:"🇪🇸",fr:"🇫🇷",de:"🇩🇪","zh-CN":"🇨🇳",ko:"🇰🇷"};function nf(t){return t!==null&&Object.hasOwn(rl,t)}function ae(){let t=typeof document>"u"?null:document.documentElement.lang;return nf(t)?t:g1}function ua(t,e){return typeof document>"u"?t:document.voxelboxTranslate?.(t,e)??t}function af(t){nf(t)&&window.dispatchEvent(new CustomEvent("voxelbox-language",{detail:t}))}function Za(t){return window.addEventListener("voxelbox-localized",t),()=>window.removeEventListener("voxelbox-localized",t)}var wn=X(zt(),1);function cf({compact:t=!1}){let e=(0,rf.useSyncExternalStore)(Za,ae);return(0,wn.jsxs)("label",{className:t?"language-icon":"language-setting",title:"Язык",children:[!t&&"Язык",(0,wn.jsxs)("span",{className:"language-value",children:[(0,wn.jsx)("i",{className:"language-flag","aria-hidden":"true",lang:e}),!t&&(0,wn.jsx)("span",{translate:"no",lang:e,children:rl[e]}),(0,wn.jsx)("select",{"aria-label":"Язык",value:e,onChange:n=>af(n.target.value),children:Object.keys(rl).map(n=>(0,wn.jsxs)("option",{value:n,lang:n,translate:"no",children:[ef[n]," ",rl[n]]},n))})]})]})}var Fy=X(hg(),1),et=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var Oa=/^(?:[a-z][a-z0-9+.-]*:|[\\/]{2})/i,si=/^[\\/]{2}/;function gg(t,e){return e+t.replace(/\\/g,"/")}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var yg="popstate";function vg(t){return typeof t=="object"&&t!=null&&"pathname"in t&&"search"in t&&"hash"in t&&"state"in t&&"key"in t}function Rg(t={}){function e(a,o){let l=o.state?.masked,{pathname:u,search:r,hash:i}=l||a.location;return mi("",{pathname:u,search:r,hash:i},o.state?.usr??null,o.state&&o.state.key||"default",l?{pathname:a.location.pathname,search:a.location.search,hash:a.location.hash}:void 0)}function n(a,o){return typeof o=="string"?o:be(o)}return Sg(e,n,null,t)}function Eg(t={}){function e(o,l){let{pathname:u="/",search:r="",hash:i=""}=Ae(o.location.hash.substring(1));!u.startsWith("/")&&!u.startsWith(".")&&(u="/"+u);let c=l.state?.masked;return mi("",c||{pathname:u,search:r,hash:i},l.state?.usr??null,l.state&&l.state.key||"default",c?{pathname:u,search:r,hash:i}:void 0)}function n(o,l){let u=o.document.querySelector("base"),r="";if(u&&u.getAttribute("href")){let i=o.location.href,c=i.indexOf("#");r=c===-1?i:i.slice(0,c)}return r+"#"+(typeof l=="string"?l:be(l))}function a(o,l){Mt(o.pathname.charAt(0)==="/",`relative pathnames are not supported in hash history.push(${JSON.stringify(l)})`)}return Sg(e,n,a,t)}function F(t,e){if(t===!1||t===null||typeof t>"u")throw new Error(e)}function Mt(t,e){if(!t){typeof console<"u"&&console.warn(e);try{throw new Error(e)}catch{}}}function T3(){return Math.random().toString(36).substring(2,10)}function xg(t,e){return{usr:t.state,key:t.key,idx:e,masked:t.mask?{pathname:t.pathname,search:t.search,hash:t.hash}:void 0}}function mi(t,e,n=null,a,o){return{pathname:typeof t=="string"?t:t.pathname,search:"",hash:"",...typeof e=="string"?Ae(e):e,state:n,key:e&&e.key||a||T3(),mask:o}}function be({pathname:t="/",search:e="",hash:n=""}){return e&&e!=="?"&&(t+=e.charAt(0)==="?"?e:"?"+e),n&&n!=="#"&&(t+=n.charAt(0)==="#"?n:"#"+n),t}function Ae(t){let e={};if(t){let n=t.indexOf("#");n>=0&&(e.hash=t.substring(n),t=t.substring(0,n));let a=t.indexOf("?");a>=0&&(e.search=t.substring(a),t=t.substring(0,a)),t&&(e.pathname=t)}return e}function Sg(t,e,n,a={}){let{window:o=document.defaultView,v5Compat:l=!1}=a,u=o.history,r="POP",i=null,c=s();c==null&&(c=0,u.replaceState({...u.state,idx:c},""));function s(){return(u.state||{idx:null}).idx}function m(){r="POP";let E=s(),f=E==null?null:E-c;c=E,i&&i({action:r,location:x.location,delta:f})}function d(E,f){r="PUSH";let p=vg(E)?E:mi(x.location,E,f);n&&n(p,E),c=s()+1;let h=xg(p,c),y=x.createHref(p.mask||p);try{u.pushState(h,"",y)}catch(S){if(S instanceof DOMException&&S.name==="DataCloneError")throw S;o.location.assign(y)}l&&i&&i({action:r,location:x.location,delta:1})}function b(E,f){r="REPLACE";let p=vg(E)?E:mi(x.location,E,f);n&&n(p,E),c=s();let h=xg(p,c),y=x.createHref(p.mask||p);u.replaceState(h,"",y),l&&i&&i({action:r,location:x.location,delta:0})}function g(E){return M3(E,o)}let x={get action(){return r},get location(){return t(o,u)},listen(E){if(i)throw new Error("A history only accepts one active listener");return o.addEventListener(yg,m),i=E,()=>{o.removeEventListener(yg,m),i=null}},createHref(E){return e(o,E)},createURL:g,encodeLocation(E){let f=g(E);return{pathname:f.pathname,search:f.search,hash:f.hash}},push:d,replace:b,go(E){return u.go(E)}};return x}function M3(t,e,n=!1){let a="http://localhost";e&&(a=e.location.origin!=="null"?e.location.origin:e.location.href),F(a,"No window.location.(origin|href) available to create URL");let o=typeof t=="string"?t:be(t);return o=o.replace(/ $/,"%20"),!n&&si.test(o)&&(o=a+o),new URL(o,a)}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var $s=new URL("http://localhost");function du(t){if(t.createURL)return t.createURL("/");try{return new URL(t.createHref("/"),$s)}catch{return $s}}function Ps(t,e){return t.origin===e.origin&&(t.origin!=="null"||t.protocol===e.protocol&&t.host===e.host)}var N3=/^\/\/[^\\/]/;function wg(t){return N3.test(t.replace(/[\t\n\r]/g,""))}function Cg(t,e){if(t.startsWith("//"))return wg(t);let n=e.protocol.toLowerCase();if(!t.toLowerCase().startsWith(n))return!1;let a=t.slice(n.length);return e.host===""||a.startsWith("//")&&wg(a)}function Ks(t){let e=t.replace(/[\t\n\r]/g,""),n=0;for(;e.charCodeAt(n)<=32;)n++;if(e=e.slice(n),!Oa.test(e))return;let a;try{a=new URL(t,$s)}catch{return}if(!Cg(t,a))throw new Error("External navigation is not allowed")}function su(t,e,n,a){let o=null;try{o=t==null?null:new URL(t,n)}catch{}let l=new URL(e,n),u=o!=null&&!Ps(o,n),r=!Ps(l,n);if(a==="reject"){if(u||r)throw new Error("External navigation is not allowed")}else if(r&&(o==null||!Cg(t,o)||!Ps(o,l)))throw new Error("External navigation is not allowed")}var A3=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function Ng(t,e,n="/"){return z3(t,e,n,!1)}function z3(t,e,n,a,o){let l=ee((typeof e=="string"?Ae(e):e).pathname||"/",n);if(l==null)return null;let u=o??O3(t),r=null,i=Hg(l);for(let c=0;r==null&&c<u.length;++c)r=k3(u[c],i,a);return r}function Ag(t,e){let{route:n,pathname:a,params:o}=t;return{id:n.id,pathname:a,params:o,loaderData:e[n.id],handle:n.handle}}function O3(t){let e=zg(t);return _3(e),e}function zg(t,e=[],n=[],a="",o=!1){let l=(u,r,i=o,c)=>{let s={relativePath:c===void 0?u.path||"":c,caseSensitive:u.caseSensitive===!0,childrenIndex:r,route:u};if(s.relativePath.startsWith("/")){let b=Dg(s.relativePath,a);if(!b&&i)return;F(b,`Absolute route path "${s.relativePath}" nested under path "${a}" is not valid. An absolute child route path must start with the combined path of all its parent routes.`),s.relativePath=s.relativePath.slice(a.length)}let m=he([a,s.relativePath]),d=n.concat(s);u.children&&u.children.length>0&&(F(u.index!==!0,`Index routes must not have child routes. Please remove all child routes from route path "${m}".`),zg(u.children,e,d,m,i)),!(u.path==null&&!u.index)&&e.push({path:m,score:X3(m,u.index),routesMeta:d.map((b,g)=>{let[x,E]=Lg(b.relativePath,b.caseSensitive,g===d.length-1);return{...b,matcher:x,compiledParams:E}})})};return t.forEach((u,r)=>{if(Z3(u,n),u.path===""||!u.path?.includes("?"))l(u,r);else{let i=Og(u.path),c=o||!u.path.startsWith("/")||i.some(s=>Dg(s,a));for(let s of i)l(u,r,c,s)}}),e}function Dg(t,e){let n=t.slice(e.length);return t.startsWith(e)&&(e.endsWith("/")||n===""||n==="*"||n.startsWith("/"))}function Og(t){let e=t.split("/");if(e.length===0)return[];let[n,...a]=e,o=n.endsWith("?"),l=n.replace(/\?$/,"");if(a.length===0)return o?[l,""]:[l];let u=Og(a.join("/")),r=[];return r.push(...u.map(i=>i===""?l:[l,i].join("/"))),o&&r.push(...u),r.map(i=>t.startsWith("/")&&i===""?"/":i)}function _3(t){t.sort((e,n)=>e.score!==n.score?n.score-e.score:Y3(e.routesMeta.map(a=>a.childrenIndex),n.routesMeta.map(a=>a.childrenIndex)))}var L3=/^:[\w-]+$/,H3=/^:[\w-]+/,U3=3.5,B3=3,j3=2,q3=1,G3=10,V3=-2,Tg=t=>t==="*";function X3(t,e){let n=t.split("/"),a=n.length;return n.some(Tg)&&(a+=V3),e&&(a+=j3),n.filter(o=>!Tg(o)).reduce((o,l)=>o+(L3.test(l)?B3:H3.test(l)?U3:l===""?q3:G3),a)}function Y3(t,e){return t.length===e.length&&t.slice(0,-1).every((n,a)=>n===e[a])?t[t.length-1]-e[e.length-1]:0}function k3(t,e,n=!1){let{routesMeta:a}=t,o={},l="/",u=[];for(let r=0;r<a.length;++r){let i=a[r],c=r===a.length-1,s=l==="/"?e:e.slice(l.length)||"/",m={path:i.relativePath,caseSensitive:i.caseSensitive,end:c},d=i.matcher&&i.compiledParams?_g(m,s,i.matcher,i.compiledParams):Yo(m,s),b=i.route;if(!d&&c&&n&&!a[a.length-1].route.index&&(d=Yo({path:i.relativePath,caseSensitive:i.caseSensitive,end:!1},s)),!d)return null;Object.assign(o,d.params),u.push({params:o,pathname:he([l,d.pathname]),pathnameBase:Q3(he([l,d.pathnameBase])),route:b}),d.pathnameBase!=="/"&&(l=he([l,d.pathnameBase]))}return u}var fi=12;function Z3(t,e){let n=Js(t.path);for(let a of e)n+=Js(a.route.path);F(n<=fi,`Route path ${JSON.stringify(t.path)} exceeds the limit of ${fi} optional segments, counting its parent routes.`)}function Js(t){return t?t.split("?").length-1:0}function Yo(t,e){typeof t=="string"&&(t={path:t,caseSensitive:!1,end:!0});let{path:n}=t;if(Js(n)>fi)throw new Error(`Path pattern ${JSON.stringify(n)} exceeds the limit of ${fi} optional segments.`);let[a,o]=Lg(n,t.caseSensitive,t.end);return _g(t,e,a,o)}function _g(t,e,n,a){let o=e.match(n);if(!o)return null;let l=o[0],u=pi(l,1),r=o.slice(1);return{params:a.reduce((i,{paramName:c,isOptional:s},m)=>{if(c==="*"){let b=r[m]||"";u=pi(l.slice(0,l.length-b.length),1)}let d=r[m];return s&&!d?i[c]=void 0:i[c]=(d||"").replace(/%2F/g,"/"),i},{}),pathname:l,pathnameBase:u,pattern:t}}function Lg(t,e=!1,n=!0){Mt(t==="*"||!t.endsWith("*")||t.endsWith("/*"),`Route path "${t}" will be treated as if it were "${t.replace(/\*$/,"/*")}" because the \`*\` character must always follow a \`/\` in the pattern. To get rid of this warning, please change the route path to "${t.replace(/\*$/,"/*")}".`);let a=[],o="^"+t.replace(/\/*\*?$/,"").replace(/^\/*/,"/").replace(/[\\.*+^${}|()[\]]/g,"\\$&").replace(/\/:([\w-]+)(\?)?/g,(l,u,r,i,c)=>{if(a.push({paramName:u,isOptional:r!=null}),r){let s=c.charAt(i+l.length);return s&&s!=="/"?"/([^\\/]*)":"(?:/([^\\/]*))?"}return"/([^\\/]+)"}).replace(/\/((?:[^/?()[\]*^\\]|\\.)+)\?(?=\/|$|\()/g,"(?:/$1)?");return t.endsWith("*")?(a.push({paramName:"*"}),o+=t==="*"||t==="/*"?"(.*)$":"(?:\\/(.+)|\\/*)$"):n?o+="\\/*$":t!==""&&t!=="/"&&(o+="(?:(?=\\/|$))"),[new RegExp(o,e?void 0:"i"),a]}function Hg(t){try{return t.split("/").map(e=>decodeURIComponent(e).replace(/\//g,"%2F")).join("/")}catch(e){return Mt(!1,`The URL path "${t}" could not be decoded because it is a malformed URL segment. This is probably due to a bad percent encoding (${e}).`),t}}function ee(t,e){if(e==="/")return t;if(!t.toLowerCase().startsWith(e.toLowerCase()))return null;let n=e.endsWith("/")?e.length-1:e.length,a=t.charAt(n);return a&&a!=="/"?null:t.slice(n)||"/"}function F3({basename:t,pathname:e}){return e==="/"?t:he([t,e])}function Ug(t,e,n){let a=ko(P3(t,n)??t,[],e??"/",!0);return n!=="/"&&(a.pathname=F3({basename:n,pathname:a.pathname})),a}function P3(t,e){if(typeof t!="string"||!/^https?:\/\//i.test(t))return null;let n;try{n=new URL(t)}catch{return null}return{pathname:ee(n.pathname,e)??n.pathname,search:n.search,hash:n.hash}}function $3(t,e="/"){let{pathname:n,search:a="",hash:o=""}=typeof t=="string"?Ae(t):t,l;return n?(n=Bg(n),n.startsWith("/")||n.startsWith("\\")?l=Mg(n.substring(1),"/"):l=Mg(n,e)):l=e,{pathname:l,search:J3(a),hash:I3(o)}}function Mg(t,e){let n=pi(e).split("/");return t.split("/").forEach(a=>{a===".."?n.length>1&&n.pop():a!=="."&&n.push(a)}),n.length>1?n.join("/"):"/"}function Qs(t,e,n,a){return`Cannot include a '${t}' character in a manually specified \`to.${e}\` field [${JSON.stringify(a)}].  Please separate it out to the \`to.${n}\` field. Alternatively you may provide the full path as a string in <Link to="..."> and the router will parse it for you.`}function K3(t){return t.filter((e,n)=>n===0||e.route.path&&e.route.path.length>0)}function mu(t){let e=K3(t);return e.map((n,a)=>a===e.length-1?n.pathname:n.pathnameBase)}function ko(t,e,n,a=!1){let o;typeof t=="string"?o=Ae(t):(o={...t},F(!o.pathname||!o.pathname.includes("?"),Qs("?","pathname","search",o)),F(!o.pathname||!o.pathname.includes("#"),Qs("#","pathname","hash",o)),F(!o.search||!o.search.includes("#"),Qs("#","search","hash",o)));let l=t===""||o.pathname==="",u=l?"/":o.pathname,r;if(u==null)r=n;else{let m=e.length-1;if(!a&&u.startsWith("..")){let d=u.split("/");for(;d[0]==="..";)d.shift(),m-=1;o.pathname=d.join("/")}r=m>=0?e[m]:"/"}let i=$3(o,r),c=u&&u!=="/"&&u.endsWith("/"),s=(l||u===".")&&n.endsWith("/");return!i.pathname.endsWith("/")&&(c||s)&&(i.pathname+="/"),i}var Bg=t=>t.replace(/[\\/]{2,}/g,"/"),he=t=>Bg(t.join("/"));function pi(t,e=0){let n=t.length;for(;n>e&&t.charCodeAt(n-1)===47;)n--;return n===t.length?t:t.slice(0,n)}var Q3=t=>pi(t).replace(/^\/*/,"/"),J3=t=>!t||t==="?"?"":t.startsWith("?")?t:"?"+t,I3=t=>!t||t==="#"?"":t.startsWith("#")?t:"#"+t;var Is=class{status;statusText;data;error;internal;constructor(t,e,n,a=!1){this.status=t,this.statusText=e||"",this.internal=a,n instanceof Error?(this.data=n.toString(),this.error=n):this.data=n}};function jg(t){return t!=null&&typeof t.status=="number"&&typeof t.statusText=="string"&&typeof t.internal=="boolean"&&"data"in t}function Ws(t){return he(t.map(e=>e.route.path).filter(Boolean))||"/"}var tm=typeof window<"u"&&typeof window.document<"u"&&typeof window.document.createElement<"u";function bi(t,e){let n=t;if(typeof n!="string"||!Oa.test(n))return{absoluteURL:void 0,isExternal:!1,to:n};let a=n,o=!1;if(tm)try{let l=new URL(window.location.href),u=si.test(n)?new URL(gg(n,l.protocol)):new URL(n),r=ee(u.pathname,e);u.origin===l.origin&&r!=null?n=r+u.search+u.hash:o=!0}catch{Mt(!1,`<Link to="${n}"> contains an invalid URL which will probably break when clicked - please update to a valid URL path.`)}return{absoluteURL:a,isExternal:o,to:n}}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var qg=["POST","PUT","PATCH","DELETE"],jx=new Set(qg),W3=["GET",...qg],qx=new Set(W3);var t2=["about:","blob:","chrome:","chrome-untrusted:","content:","data:","devtools:","file:","filesystem:","javascript:"];function Gg(t){try{return t2.includes(new URL(t).protocol)}catch{return!1}}var Et=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var _a=Et.createContext(null);_a.displayName="DataRouter";var hi=Et.createContext(null);hi.displayName="DataRouterState";var gi=Et.createContext(null);gi.displayName="DataRouterData";var Zo=Et.createContext(null);Zo.displayName="DataRouterNavigation";var em=Et.createContext(!1),Vg=Et.createContext(!1);function nm(){return Et.useContext(em)}var yi=Et.createContext({isTransitioning:!1});yi.displayName="ViewTransition";var am=Et.createContext(null);am.displayName="Fetchers";var om=Et.createContext(null);om.displayName="Await";var qt=Et.createContext(null);qt.displayName="Navigation";var La=Et.createContext(null);La.displayName="Location";var ze=Et.createContext({outlet:null,matches:[],isDataRoute:!1});ze.displayName="Route";var fu=Et.createContext(!1);fu.displayName="IsDataRoute";var pu=Et.createContext(void 0);pu.displayName="RouteId";var vi=Et.createContext(null);vi.displayName="RouteError";/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var Xg="REACT_ROUTER_ERROR",e2="REDIRECT",n2="ROUTE_ERROR_RESPONSE";function Yg(t){if(t.startsWith(`${Xg}:${e2}:{`))try{let e=JSON.parse(t.slice(28));if(typeof e=="object"&&e&&typeof e.status=="number"&&typeof e.statusText=="string"&&typeof e.location=="string"&&typeof e.reloadDocument=="boolean"&&typeof e.replace=="boolean")return e}catch{}}function kg(t){if(t.startsWith(`${Xg}:${n2}:{`))try{let e=JSON.parse(t.slice(40));if(typeof e=="object"&&e&&typeof e.status=="number"&&typeof e.statusText=="string")return new Is(e.status,e.statusText,e.data)}catch{}}var D=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function um(t,{relative:e}={}){F(na(),"useHref() may be used only in the context of a <Router> component.");let{basename:n,navigator:a}=D.useContext(qt),{hash:o,pathname:l,search:u}=Ha(t,{relative:e}),r=l;return n!=="/"&&(r=l==="/"?n:he([n,l])),a.createHref({pathname:r,search:u,hash:o})}function na(){return D.useContext(La)!=null}function St(){return F(na(),"useLocation() may be used only in the context of a <Router> component."),D.useContext(La).location}var Fg="You should call navigate() in a React.useEffect(), not when your component is first rendered.";function aa(){return D.useContext(fu)?d2():a2()}function a2(){F(na(),"useNavigate() may be used only in the context of a <Router> component.");let t=D.useContext(_a),{basename:e,navigator:n}=D.useContext(qt),{matches:a}=D.useContext(ze),{pathname:o}=St(),l=JSON.stringify(mu(a)),u=D.useRef(!1);return D.useLayoutEffect(()=>{u.current=!0}),D.useCallback((r,i={})=>{if(Mt(u.current,Fg),!u.current)return;if(typeof r=="number"){n.go(r);return}let c=ko(r,JSON.parse(l),o,i.relative==="path");t==null&&e!=="/"&&(c.pathname=c.pathname==="/"?e:he([e,c.pathname])),su(typeof r=="string"?r:be(r),n.createHref(c),du(n),"reject"),(i.replace?n.replace:n.push)(c,i.state,i)},[e,n,l,o,t])}var Jx=D.createContext(null);function xi(){let{matches:t}=D.useContext(ze);return t[t.length-1]?.params??{}}function Ha(t,{relative:e}={}){let{matches:n}=D.useContext(ze),{pathname:a}=St(),o=JSON.stringify(mu(n));return D.useMemo(()=>ko(t,JSON.parse(o),a,e==="path"),[t,o,a,e])}function rm(t,e){return im(t,e)}function im(t,e,n){F(na(),"useRoutes() may be used only in the context of a <Router> component.");let{navigator:a}=D.useContext(qt),{matches:o}=D.useContext(ze),l=o[o.length-1],u=l?l.params:{};l&&l.pathname;let r=l?l.pathnameBase:"/";l&&l.route;let i=St(),c;if(e){let g=typeof e=="string"?Ae(e):e;F(r==="/"||g.pathname?.startsWith(r),`When overriding the location using \`<Routes location>\` or \`useRoutes(routes, location)\`, the location pathname must begin with the portion of the URL pathname that was matched by all parent routes. The current pathname base is "${r}" but pathname "${g.pathname}" was given in the \`location\` prop.`),c=g}else c=i;let s=c.pathname||"/",m=s;if(r!=="/"){let g=r.replace(/^\//,"").split("/");m="/"+s.replace(/^\//,"").split("/").slice(g.length).join("/")}let d;n?n.state.matches.length?d=n.state.matches.map(g=>Object.assign(g,{route:n.manifest[g.route.id]||g.route})):d=n.router.match(n.state.location):d=Ng(t,{pathname:m});let b=Pg(d&&d.map(g=>Object.assign({},g,{params:Object.assign({},u,g.params),pathname:he([r,a.encodeLocation?a.encodeLocation(g.pathname.replace(/%/g,"%25").replace(/\?/g,"%3F").replace(/#/g,"%23")).pathname:g.pathname]),pathnameBase:g.pathnameBase==="/"?r:he([r,a.encodeLocation?a.encodeLocation(g.pathnameBase.replace(/%/g,"%25").replace(/\?/g,"%3F").replace(/#/g,"%23")).pathname:g.pathnameBase])})),o,n);return e&&b?D.createElement(La.Provider,{value:{location:{pathname:"/",search:"",hash:"",state:null,key:"default",mask:void 0,...c},navigationType:"POP"}},b):b}function o2(){let t=dm();D.useContext(Vg);let e=jg(t)?`${t.status} ${t.statusText}`:t instanceof Error?t.message:JSON.stringify(t),n=t instanceof Error?t.stack:null;return D.createElement(D.Fragment,null,D.createElement("h2",null,"Unexpected Application Error!"),D.createElement("h3",{style:{fontStyle:"italic"}},e),n?D.createElement("pre",{style:{padding:"0.5rem",backgroundColor:"rgba(200,200,200, 0.5)"}},n):null,null)}var l2=D.createElement(o2,null),u2=class extends D.Component{constructor(t){super(t),this.state={location:t.location,revalidation:t.revalidation,error:t.error}}static contextType=em;static getDerivedStateFromError(t){return{error:t}}static getDerivedStateFromProps(t,e){return e.location!==t.location||e.revalidation!=="idle"&&t.revalidation==="idle"?{error:t.error,location:t.location,revalidation:t.revalidation}:{error:t.error!==void 0?t.error:e.error,location:e.location,revalidation:t.revalidation||e.revalidation}}componentDidCatch(t,e){this.props.onError?this.props.onError(t,e):console.error("React Router caught the following error during render",t)}render(){let t=this.state.error;if(this.context&&typeof t=="object"&&t&&"digest"in t&&typeof t.digest=="string"){let n=kg(t.digest);n&&(t=n)}let e=t!==void 0?D.createElement(ze.Provider,{value:this.props.routeContext},D.createElement(fu.Provider,{value:this.props.routeContext.isDataRoute},D.createElement(pu.Provider,{value:this.props.routeContext.matches[this.props.routeContext.matches.length-1]?.route.id},D.createElement(vi.Provider,{value:t,children:this.props.component})))):this.props.children;return this.context?D.createElement(r2,{error:t},e):e}},lm=new WeakMap;function r2({children:t,error:e}){let{basename:n,navigator:a}=D.useContext(qt);if(typeof e=="object"&&e&&"digest"in e&&typeof e.digest=="string"){let o=Yg(e.digest);if(o){let l=lm.get(e);if(l)throw l;let u=bi(o.location,n),r=u.absoluteURL||u.to;if(su(o.location,r,du(a),"allow-explicit"),Gg(r))throw new Error("Invalid redirect location");if(tm)if(u.isExternal||o.reloadDocument)window.location.href=r;else{let i=Promise.resolve().then(()=>window.__reactRouterDataRouter.navigate(u.to,{replace:o.replace})).finally(()=>{lm.set(e,new Promise(()=>{}))});throw lm.set(e,i),i}return D.createElement("meta",{httpEquiv:"refresh",content:`0;url=${r}`})}}return t}function i2({routeContext:t,match:e,children:n}){let a=D.useContext(_a);return a&&a.static&&a.staticContext&&(e.route.errorElement||e.route.ErrorBoundary)&&(a.staticContext._deepestRenderedBoundaryId=e.route.id),D.createElement(ze.Provider,{value:t},D.createElement(fu.Provider,{value:t.isDataRoute},D.createElement(pu.Provider,{value:e.route.id},n)))}function Pg(t,e=[],n){let a=n?.state;if(t==null){if(!a)return null;if(a.errors)t=a.matches;else if(e.length===0&&!a.initialized&&a.matches.length>0)t=a.matches;else return null}let o=t,l=a?.errors;if(l!=null){let s=o.findIndex(m=>m.route.id&&l?.[m.route.id]!==void 0);F(s>=0,`Could not find a matching route for errors on route IDs: ${Object.keys(l).join(",")}`),o=o.slice(0,Math.min(o.length,s+1))}let u=!1,r=-1;if(n&&a){u=a.renderFallback;for(let s=0;s<o.length;s++){let m=o[s];if((m.route.HydrateFallback||m.route.hydrateFallbackElement)&&(r=s),m.route.id){let{loaderData:d,errors:b}=a,g=m.route.loader&&!d.hasOwnProperty(m.route.id)&&(!b||b[m.route.id]===void 0);if(m.route.lazy||g){n.isStatic&&(u=!0),r>=0?o=o.slice(0,r+1):o=[o[0]];break}}}}let i=n?.onError,c=a&&i?(s,m)=>{i(s,{location:a.location,params:a.matches?.[0]?.params??{},pattern:Ws(a.matches),errorInfo:m})}:void 0;return o.reduceRight((s,m,d)=>{let b,g=!1,x=null,E=null;a&&(b=l&&m.route.id?l[m.route.id]:void 0,x=m.route.errorElement||l2,u&&(r<0&&d===0?(s2("route-fallback",!1,"No `HydrateFallback` element provided to render during initial hydration"),g=!0,E=null):r===d&&(g=!0,E=m.route.hydrateFallbackElement||null)));let f=e.concat(o.slice(0,d+1)),p=()=>{let h;return b?h=x:g?h=E:m.route.Component?h=D.createElement(m.route.Component,null):m.route.element?h=m.route.element:h=s,D.createElement(i2,{match:m,routeContext:{outlet:s,matches:f,isDataRoute:a!=null},children:h})};return a&&(m.route.ErrorBoundary||m.route.errorElement||d===0)?D.createElement(u2,{location:a.location,revalidation:a.revalidation,component:x,error:b,children:p(),routeContext:{outlet:null,matches:f,isDataRoute:!0},onError:c}):p()},null)}function Ri(t){return`${t} must be used within a data router.  See https://reactrouter.com/en/main/routers/picking-a-router.`}function Ua(t){let e=D.useContext(_a);return F(e,Ri(t)),e}function bu(t){let e=D.useContext(hi);return F(e,Ri(t)),e}function Ei(t){let e=D.useContext(gi);return F(e,Ri(t)),e}function c2(t){let e=D.useContext(Zo);return F(e,Ri(t)),e}function Si(t){let e=D.useContext(pu);return F(e,`${t} can only be used on routes that contain a unique "id"`),e}function cm(){let{navigation:t}=c2("useNavigation");return D.useMemo(()=>{let{matches:e,historyAction:n,...a}=t;return a},[t])}function hu(){let{matches:t}=bu("useMatches"),{loaderData:e}=Ei("useMatches");return D.useMemo(()=>t.map(n=>Ag(n,e)),[t,e])}function dm(){let t=D.useContext(vi),e=Ei("useRouteError"),n=Si("useRouteError");return t!==void 0?t:e.errors?.[n]}function d2(){let{router:t}=Ua("useNavigate"),e=Si("useNavigate"),n=D.useRef(!1);return D.useLayoutEffect(()=>{n.current=!0}),D.useCallback(async(a,o={})=>{Mt(n.current,Fg),n.current&&(typeof a=="number"?await t.navigate(a):await t.navigate(a,{fromRouteId:e,...o}))},[t,e])}var Zg={};function s2(t,e,n){!e&&!Zg[t]&&(Zg[t]=!0,Mt(!1,n))}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function $g(t,e){if(t===!1||t===null||typeof t>"u")throw new Error(e)}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var m2={"&":"\\u0026",">":"\\u003e","<":"\\u003c","\u2028":"\\u2028","\u2029":"\\u2029"},f2=/[&><\u2028\u2029]/g;function sm(t){return t.replace(f2,e=>m2[e])}var mm=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function fm(t,e,n){let a=typeof t=="string"?new URL(t,n??(typeof window>"u"?"server://singlefetch/":window.location.origin)):new URL(t);if(n&&a.origin!==n&&(a=new URL(a.pathname+a.search+a.hash,n)),a.searchParams.has("_routes")){let o=a.search.slice(1).split("&").filter(l=>!new URLSearchParams(`?${l}`).has("_routes"));a.search=o.length?`?${o.join("&")}`:""}return a.pathname.endsWith("/")?a.pathname=`${a.pathname}_.${e}`:a.pathname=`${a.pathname}.${e}`,a}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */async function Kg(t,e){if(t.id in e)return e[t.id];try{let n=await import(t.module);return e[t.id]=n,n}catch(n){if(console.error(`Error loading route module \`${t.module}\`, reloading page...`),console.error(n),window.__reactRouterContext&&window.__reactRouterContext.isSpaMode&&import.meta.hot)throw n;return window.location.reload(),new Promise(()=>{})}}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */function Qg(t){return t!=null&&typeof t.page=="string"}function p2(t){return t==null?!1:t.href==null?t.rel==="preload"&&typeof t.imageSrcSet=="string"&&typeof t.imageSizes=="string":typeof t.rel=="string"&&typeof t.href=="string"}async function Jg(t,e,n){return g2((await Promise.all(t.map(async a=>{let o=e.routes[a.route.id];if(o){let l=await Kg(o,n);return l.links?l.links():[]}return[]}))).flat(1).filter(p2).filter(a=>a.rel==="stylesheet"||a.rel==="preload").map(a=>a.rel==="stylesheet"?{...a,rel:"prefetch",as:"style"}:{...a,rel:"prefetch"}))}function pm(t,e,n,a,o,l){let u=(i,c)=>n[c]?i.route.id!==n[c].route.id:!0,r=(i,c)=>n[c].pathname!==i.pathname||n[c].route.path?.endsWith("*")&&n[c].params["*"]!==i.params["*"];return l==="assets"?e.filter((i,c)=>u(i,c)||r(i,c)):l==="data"?e.filter((i,c)=>{let s=a.routes[i.route.id];if(!s||!s.hasLoader)return!1;if(u(i,c)||r(i,c))return!0;if(i.route.shouldRevalidate){let m=i.route.shouldRevalidate({currentUrl:new URL(o.pathname+o.search+o.hash,window.origin),currentParams:n[0]?.params||{},nextUrl:new URL(t,window.origin),nextParams:i.params,defaultShouldRevalidate:!0});if(typeof m=="boolean")return m}return!0}):[]}function Ig(t,e,{includeHydrateFallback:n}={}){return b2(t.map(a=>{let o=e.routes[a.route.id];if(!o)return[];let l=[o.module];return o.clientActionModule&&(l=l.concat(o.clientActionModule)),o.clientLoaderModule&&(l=l.concat(o.clientLoaderModule)),n&&o.hydrateFallbackModule&&(l=l.concat(o.hydrateFallbackModule)),o.imports&&(l=l.concat(o.imports)),l}).flat(1))}function b2(t){return[...new Set(t)]}function h2(t){let e={},n=Object.keys(t).sort();for(let a of n)e[a]=t[a];return e}function g2(t,e){let n=new Set,a=new Set(e);return t.reduce((o,l)=>{if(e&&!Qg(l)&&l.as==="script"&&l.href&&a.has(l.href))return o;let u=JSON.stringify(h2(l));return n.has(u)||(n.add(u),o.push({key:u,link:l})),o},[])}var j=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var Fo=j.createContext(void 0);Fo.displayName="FrameworkContext";function wi(){let t=j.useContext(Fo);return $g(t,"You must render this element inside a <HydratedRouter> element"),t}function Wg(t,e){let n=j.useContext(Fo),[a,o]=j.useState(!1),[l,u]=j.useState(!1),{onFocus:r,onBlur:i,onMouseEnter:c,onMouseLeave:s,onTouchStart:m}=e,d=j.useRef(null);j.useEffect(()=>{if(t==="render"&&u(!0),t==="viewport"){let x=f=>{f.forEach(p=>{u(p.isIntersecting)})},E=new IntersectionObserver(x,{threshold:.5});return d.current&&E.observe(d.current),()=>{E.disconnect()}}},[t]),j.useEffect(()=>{if(a){let x=setTimeout(()=>{u(!0)},100);return()=>{clearTimeout(x)}}},[a]);let b=()=>{o(!0)},g=()=>{o(!1),u(!1)};return n?t!=="intent"?[l,d,{}]:[l,d,{onFocus:gu(r,b),onBlur:gu(i,g),onMouseEnter:gu(c,b),onMouseLeave:gu(s,g),onTouchStart:gu(m,b)}]:[!1,d,{}]}function gu(t,e){return n=>{t&&t(n),n.defaultPrevented||e(n)}}function ty({page:t,...e}){let n=nm(),{nonce:a}=wi(),{router:o}=Ua("PrefetchPageLinks"),l=j.useMemo(()=>o.match(t),[o,o.routes,t]);return l?(e.nonce==null&&a&&(e={...e,nonce:a}),n?j.createElement(v2,{page:t,matches:l,...e}):j.createElement(x2,{page:t,matches:l,...e})):null}function y2(t){let{manifest:e,routeModules:n}=wi(),[a,o]=j.useState([]);return j.useEffect(()=>{let l=!1;return Jg(t,e,n).then(u=>{l||o(u)}),()=>{l=!0}},[t,e,n]),a}function v2({page:t,matches:e,...n}){let a=St(),{unstable_apiServerOrigin:o}=wi(),l=j.useMemo(()=>{if(t===a.pathname+a.search+a.hash)return[];let u=fm(t,"rsc",o),r=!1,i=[];for(let c of e)typeof c.route.shouldRevalidate=="function"?r=!0:i.push(c.route.id);return r&&i.length>0&&u.searchParams.set("_routes",i.join(",")),[o?u.toString():u.pathname+u.search]},[t,a,e,o]);return j.createElement(j.Fragment,null,l.map(u=>j.createElement("link",{key:u,rel:"prefetch",as:"fetch",href:u,...n})))}function x2({page:t,matches:e,...n}){let a=St(),{manifest:o,routeModules:l,unstable_apiServerOrigin:u}=wi(),{matches:r}=bu("PrefetchPageLinks"),{loaderData:i}=Ei("PrefetchPageLinks"),c=j.useMemo(()=>pm(t,e,r,o,a,"data"),[t,e,r,o,a]),s=j.useMemo(()=>pm(t,e,r,o,a,"assets"),[t,e,r,o,a]),m=j.useMemo(()=>{if(t===a.pathname+a.search+a.hash)return[];let g=new Set,x=!1;if(e.forEach(f=>{let p=o.routes[f.route.id];!p||!p.hasLoader||(!c.some(h=>h.route.id===f.route.id)&&f.route.id in i&&l[f.route.id]?.shouldRevalidate||p.hasClientLoader?x=!0:g.add(f.route.id))}),g.size===0)return[];let E=fm(t,"data",u);return x&&g.size>0&&E.searchParams.set("_routes",e.filter(f=>g.has(f.route.id)).map(f=>f.route.id).join(",")),[u?E.toString():E.pathname+E.search]},[i,a,o,c,e,t,l,u]),d=j.useMemo(()=>Ig(s,o),[s,o]),b=y2(s);return j.createElement(j.Fragment,null,m.map(g=>j.createElement("link",{key:g,rel:"prefetch",as:"fetch",href:g,...n})),d.map(g=>j.createElement("link",{key:g,rel:"modulepreload",href:g,...n})),b.map(({key:g,link:x})=>j.createElement("link",{key:g,nonce:n.nonce,...x,crossOrigin:x.crossOrigin??n.crossOrigin??o.crossOrigin})))}function ey(...t){return e=>{t.forEach(n=>{typeof n=="function"?n(e):n!=null&&(n.current=e)})}}var I=X(At(),1),D2=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var vR=I.memo(T2);function T2({routes:t,manifest:e,state:n,isStatic:a,onError:o,discoveryRuntime:l}){let u=I.useContext(_a);return F(u,"You must render this element inside a <DataRouterContext.Provider> element"),I.useEffect(()=>{n.initialized&&l?.markReady()},[n.initialized,l]),im(t,void 0,{router:u.router,manifest:e,state:n,isStatic:a,onError:o})}function bm({to:t,replace:e,state:n,relative:a}){F(na(),"<Navigate> may be used only in the context of a <Router> component.");let{static:o,navigator:l}=I.useContext(qt);Mt(!o,"<Navigate> must not be used on the initial render in a <StaticRouter>. This is a no-op, but you should modify your code so the <Navigate> is only ever rendered in response to some user interaction or state change.");let{matches:u}=I.useContext(ze),{pathname:r}=St(),i=aa(),c=ko(t,mu(u),r,a==="path");su(typeof t=="string"?t:be(t),l.createHref(c),du(l),"reject");let s=JSON.stringify(c);return I.useEffect(()=>{i(JSON.parse(s),{replace:e,state:n,relative:a})},[i,s,a,e,n]),null}function En(t){F(!1,"A <Route> is only ever to be used as the child of <Routes> element, never rendered directly. Please wrap your <Route> in a <Routes>.")}function yu({basename:t="/",children:e=null,location:n,navigationType:a="POP",navigator:o,static:l=!1,useTransitions:u}){F(!na(),"You cannot render a <Router> inside another <Router>. You should never have more than one in your app.");let r=t.replace(/^\/*/,"/"),i=I.useMemo(()=>({basename:r,navigator:o,static:l,useTransitions:u,future:{}}),[r,o,l,u]);typeof n=="string"&&(n=Ae(n));let{pathname:c="/",search:s="",hash:m="",state:d=null,key:b="default",mask:g}=n,x=I.useMemo(()=>{let E=ee(c,r);if(E==null)return null;let f=g;if(g&&r!=="/"){let p=ee(g.pathname,r);p!=null&&(f={...g,pathname:p})}return{location:{pathname:E,search:s,hash:m,state:d,key:b,mask:f},navigationType:a}},[r,c,s,m,d,b,a,g]);return Mt(x!=null,`<Router basename="${r}"> is not able to match the URL "${c}${s}${m}" because it does not start with the basename, so the <Router> won't render anything.`),x==null?null:I.createElement(qt.Provider,{value:i},I.createElement(La.Provider,{children:e,value:x}))}function hm({children:t,location:e}){return rm(Ci(t),e)}function Ci(t,e=[]){let n=[];return I.Children.forEach(t,(a,o)=>{if(!I.isValidElement(a))return;let l=[...e,o];if(a.type===I.Fragment){n.push.apply(n,Ci(a.props.children,l));return}F(a.type===En,`[${typeof a.type=="string"?a.type:a.type.name}] is not a <Route> component. All component children of <Routes> must be a <Route> or <React.Fragment>`);let u=a.props;F(!u.index||!u.children,"An index route cannot have child routes.");let r={id:u.id||l.join("-"),caseSensitive:u.caseSensitive,element:u.element,Component:u.Component,index:u.index,path:u.path,middleware:u.middleware,loader:u.loader,action:u.action,hydrateFallbackElement:u.hydrateFallbackElement,HydrateFallback:u.HydrateFallback,errorElement:u.errorElement,ErrorBoundary:u.ErrorBoundary,shouldRevalidate:u.shouldRevalidate,handle:u.handle,lazy:u.lazy};u.children&&(r.children=Ci(u.children,l)),n.push(r)}),n}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var Ti="application/x-www-form-urlencoded";function Mi(t){return typeof HTMLElement<"u"&&t instanceof HTMLElement}function M2(t){return Mi(t)&&t.tagName.toLowerCase()==="button"}function N2(t){return Mi(t)&&t.tagName.toLowerCase()==="form"}function A2(t){return Mi(t)&&t.tagName.toLowerCase()==="input"}function z2(t){return!!(t.metaKey||t.altKey||t.ctrlKey||t.shiftKey)}function ay(t,e){let n=t.currentTarget;return t.button===0&&(!e||e==="_self")&&!z2(t)&&!((n?.localName==="a"||n?.localName==="area")&&n.hasAttribute("href")&&n.hasAttribute("download"))}function Ni(t=""){return new URLSearchParams(typeof t=="string"||Array.isArray(t)||t instanceof URLSearchParams?t:Object.keys(t).reduce((e,n)=>{let a=t[n];return e.concat(Array.isArray(a)?a.map(o=>[n,o]):[[n,a]])},[]))}function oy(t,e){let n=Ni(t);return e&&e.forEach((a,o)=>{n.has(o)||e.getAll(o).forEach(l=>{n.append(o,l)})}),n}var Di=null;function O2(){if(Di===null)try{new FormData(document.createElement("form"),0),Di=!1}catch{Di=!0}return Di}var _2=new Set(["application/x-www-form-urlencoded","multipart/form-data","text/plain"]);function gm(t){return t=t?.toLowerCase()??null,t!=null&&!_2.has(t)?(Mt(!1,`"${t}" is not a valid \`encType\` for \`<Form>\`/\`<fetcher.Form>\` and will default to "${Ti}"`),null):t}function ny(t,e){if(e==="/")return t;let n=Ae(t),a=ee(n.pathname||"",e);return a==null?null:be({...n,pathname:a})}function ly(t,e){let n,a,o,l,u;if(N2(t)){let r=t.getAttribute("action");a=r?ny(r,e):null,n=t.getAttribute("method")||"get",o=gm(t.getAttribute("enctype"))||Ti,l=new FormData(t)}else if(M2(t)||A2(t)&&(t.type==="submit"||t.type==="image")){let r=t.form;if(r==null)throw new Error('Cannot submit a <button> or <input type="submit"> without a <form>');let i=t.getAttribute("formaction")||r.getAttribute("action");if(a=i?ny(i,e):null,n=t.getAttribute("formmethod")||r.getAttribute("method")||"get",o=gm(t.getAttribute("formenctype"))||gm(r.getAttribute("enctype"))||Ti,l=new FormData(r,t),!O2()){let{name:c,type:s,value:m}=t;if(s==="image"){let d=c?`${c}.`:"";l.append(`${d}x`,"0"),l.append(`${d}y`,"0")}else c&&l.append(c,m)}}else{if(Mi(t))throw new Error('Cannot submit element that is not <form>, <button>, or <input type="submit|image">');n="get",a=null,o=Ti,u=t}return l&&o==="text/plain"&&(u=l,l=void 0),{action:a,method:n.toLowerCase(),encType:o,formData:l,body:u}}var w=X(At(),1);/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var U2=typeof window<"u"&&typeof window.document<"u"&&typeof window.document.createElement<"u";try{U2&&(window.__reactRouterVersion="8")}catch{}function xm({basename:t,children:e,useTransitions:n,window:a}){let o=w.useRef(null);o.current==null&&(o.current=Rg({window:a,v5Compat:!0}));let l=o.current,[u,r]=w.useState({action:l.action,location:l.location}),i=w.useCallback(c=>{n===!1?r(c):w.startTransition(()=>r(c))},[n]);return w.useLayoutEffect(()=>l.listen(i),[l,i]),w.createElement(yu,{basename:t,children:e,location:u.location,navigationType:u.action,navigator:l,useTransitions:n})}function Rm({basename:t,children:e,useTransitions:n,window:a}){let o=w.useRef(null);o.current==null&&(o.current=Eg({window:a,v5Compat:!0}));let l=o.current,[u,r]=w.useState({action:l.action,location:l.location}),i=w.useCallback(c=>{n===!1?r(c):w.startTransition(()=>r(c))},[n]);return w.useLayoutEffect(()=>l.listen(i),[l,i]),w.createElement(yu,{basename:t,children:e,location:u.location,navigationType:u.action,navigator:l,useTransitions:n})}function uy({basename:t,children:e,history:n,useTransitions:a}){let[o,l]=w.useState({action:n.action,location:n.location}),u=w.useCallback(r=>{a===!1?l(r):w.startTransition(()=>l(r))},[a]);return w.useLayoutEffect(()=>n.listen(u),[n,u]),w.createElement(yu,{basename:t,children:e,location:o.location,navigationType:o.action,navigator:n,useTransitions:a})}uy.displayName="unstable_HistoryRouter";var pt=w.forwardRef(function({onClick:e,discover:n="render",prefetch:a="none",relative:o,reloadDocument:l,replace:u,mask:r,state:i,target:c,to:s,preventScrollReset:m,viewTransition:d,defaultShouldRevalidate:b,...g},x){let{basename:E,navigator:f,useTransitions:p}=w.useContext(qt),h=typeof s=="string"&&Oa.test(s),y=bi(s,E);s=y.to;let S=um(s,{relative:o}),M=St(),C=r?f.createHref(Ug(r,M.mask?.pathname,E)):null,[T,P,O]=Wg(a,g),yt=cy(s,{replace:u,mask:r,state:i,target:c,preventScrollReset:m,relative:o,viewTransition:d,defaultShouldRevalidate:b,useTransitions:p});function on(Xa){e&&e(Xa),Xa.defaultPrevented||yt(Xa)}let Va=!(y.isExternal||l),Eu=(Va?C:void 0)||y.absoluteURL||S;Ks(Eu);let ll=w.createElement("a",{...g,...O,href:Eu,onClick:Va?on:e,ref:ey(x,P),target:c,"data-discover":!h&&n==="render"?"true":void 0});return T&&!h?w.createElement(w.Fragment,null,ll,w.createElement(ty,{page:S})):ll});pt.displayName="Link";var B2=()=>()=>{},j2=()=>!1,Ba=w.forwardRef(function({"aria-current":e="page",caseSensitive:n=!1,className:a="",end:o=!1,style:l,to:u,viewTransition:r,children:i,...c},s){let m=Ha(u,{relative:c.relative}),d=St(),b=w.useContext(Zo),{navigator:g,basename:x}=w.useContext(qt),E=w.useContext(Fo)?.isSpaMode===!0,f=w.useSyncExternalStore(B2,j2,()=>E),p=b!=null&&fy(m)&&r===!0&&!f,h=g.encodeLocation?g.encodeLocation(m).pathname:m.pathname,y=d.pathname,S=b?.navigation.location?b.navigation.location.pathname:null;n||(y=y.toLowerCase(),S=S?S.toLowerCase():null,h=h.toLowerCase()),S&&x&&(S=ee(S,x)||S);let M=h!=="/"&&h.endsWith("/")?h.length-1:h.length,C=!f&&(y===h||!o&&y.startsWith(h)&&y.charAt(M)==="/"),T=!f&&S!=null&&(S===h||!o&&S.startsWith(h)&&S.charAt(M)==="/"),P={isActive:C,isPending:T,isTransitioning:p},O=C?e:void 0,yt;typeof a=="function"?yt=a(P):yt=[a,C?"active":null,T?"pending":null,p?"transitioning":null].filter(Boolean).join(" ");let on=typeof l=="function"?l(P):l;return w.createElement(pt,{...c,"aria-current":O,className:yt,ref:s,style:on,to:u,viewTransition:r},typeof i=="function"?i(P):i)});Ba.displayName="NavLink";var ry=w.forwardRef(({discover:t="render",fetcherKey:e,navigate:n,reloadDocument:a,replace:o,state:l,method:u="get",action:r,onSubmit:i,relative:c,preventScrollReset:s,viewTransition:m,defaultShouldRevalidate:d,...b},g)=>{let{useTransitions:x}=w.useContext(qt),E=dy(),f=sy(r,{relative:c}),p=u.toLowerCase()==="get"?"get":"post",h=typeof r=="string"&&Oa.test(r);return w.createElement("form",{ref:g,method:p,action:f,onSubmit:a?i:S=>{if(i&&i(S),S.defaultPrevented)return;S.preventDefault();let M=S.nativeEvent.submitter,C=M?.getAttribute("formmethod")||u,T=()=>E(M||S.currentTarget,{fetcherKey:e,method:C,navigate:n,replace:o,state:l,relative:c,preventScrollReset:s,viewTransition:m,defaultShouldRevalidate:d});x&&n!==!1?w.startTransition(()=>T()):T()},...b,"data-discover":!h&&t==="render"?"true":void 0})});ry.displayName="Form";function iy({getKey:t,storageKey:e,...n}){let a=w.useContext(Fo),{basename:o}=w.useContext(qt),l=St(),u=hu();my({getKey:t,storageKey:e});let r=w.useMemo(()=>{if(!a||!t)return null;let c=vm(l,u,o,t);return c!==l.key?c:null},[]);if(!a||a.isSpaMode)return null;let i=((c,s)=>{if(!window.history.state||!window.history.state.key){let m=Math.random().toString(32).slice(2);window.history.replaceState({key:m},"")}try{let m=JSON.parse(sessionStorage.getItem(c)||"{}")[s||window.history.state.key];typeof m=="number"&&window.scrollTo(0,m)}catch(m){console.error(m);try{sessionStorage.removeItem(c)}catch{}}}).toString();return n.nonce==null&&a?.nonce&&(n.nonce=a.nonce),w.createElement("script",{...n,suppressHydrationWarning:!0,dangerouslySetInnerHTML:{__html:`(${i})(${sm(JSON.stringify(e||ym))}, ${sm(JSON.stringify(r))})`}})}iy.displayName="ScrollRestoration";function cy(t,{target:e,replace:n,mask:a,state:o,preventScrollReset:l,relative:u,viewTransition:r,defaultShouldRevalidate:i,useTransitions:c}={}){let s=aa(),m=St(),d=Ha(t,{relative:u});return w.useCallback(b=>{if(ay(b,e)){b.preventDefault();let g=n!==void 0?n:be(m)===be(d),x=()=>s(t,{replace:g,mask:a,state:o,preventScrollReset:l,relative:u,viewTransition:r,defaultShouldRevalidate:i});c?w.startTransition(()=>x()):x()}},[m,s,d,n,a,o,e,t,l,u,r,i,c])}function Em(t){Mt(typeof URLSearchParams<"u","You cannot use the `useSearchParams` hook in a browser that does not support the URLSearchParams API. If you need to support Internet Explorer 11, we recommend you load a polyfill such as https://github.com/ungap/url-search-params.");let e=w.useRef(Ni(t)),n=w.useRef(!1),a=St(),o=w.useMemo(()=>oy(a.search,n.current?null:e.current),[a.search]),l=aa();return[o,w.useCallback((u,r)=>{let i=Ni(typeof u=="function"?u(new URLSearchParams(o)):u);n.current=!0,l("?"+i,r)},[l,o])]}var q2=0,G2=()=>`__${String(++q2)}__`;function dy(){let{router:t}=Ua("useSubmit"),{basename:e}=w.useContext(qt),n=Si("useSubmit"),a=t.fetch,o=t.navigate;return w.useCallback(async(l,u={})=>{let{action:r,method:i,encType:c,formData:s,body:m}=ly(l,e);u.navigate===!1?await a(u.fetcherKey||G2(),n,u.action||r,{defaultShouldRevalidate:u.defaultShouldRevalidate,preventScrollReset:u.preventScrollReset,relative:u.relative,formData:s,body:m,formMethod:u.method||i,formEncType:u.encType||c,flushSync:u.flushSync}):await o(u.action||r,{defaultShouldRevalidate:u.defaultShouldRevalidate,preventScrollReset:u.preventScrollReset,relative:u.relative,formData:s,body:m,formMethod:u.method||i,formEncType:u.encType||c,replace:u.replace,state:u.state,fromRouteId:n,flushSync:u.flushSync,viewTransition:u.viewTransition})},[a,o,e,n])}function sy(t,{relative:e}={}){let{basename:n}=w.useContext(qt),a=w.useContext(ze);F(a,"useFormAction must be used inside a RouteContext");let[o]=a.matches.slice(-1),l={...Ha(t||".",{relative:e})},u=St();if(t==null){l.search=u.search;let i=new URLSearchParams(l.search),c=i.getAll("index");if(c.some(s=>s==="")){i.delete("index"),c.filter(m=>m).forEach(m=>i.append("index",m));let s=i.toString();l.search=s?`?${s}`:""}}(!t||t===".")&&o.route.index&&(l.search=l.search?l.search.replace(/^\?/,"?index&"):"?index"),n!=="/"&&(l.pathname=l.pathname==="/"?n:he([n,l.pathname]));let r=be(l);return Ks(r),r}var ym="react-router-scroll-positions",Ai={};function vm(t,e,n,a){let o=null;return a&&(n!=="/"?o=a({...t,pathname:ee(t.pathname,n)||t.pathname},e):o=a(t,e)),o==null&&(o=t.key),o}function my({getKey:t,storageKey:e}={}){let{router:n}=Ua("useScrollRestoration"),{restoreScrollPosition:a,preventScrollReset:o}=bu("useScrollRestoration"),{basename:l}=w.useContext(qt),u=St(),r=hu(),i=cm();w.useEffect(()=>(window.history.scrollRestoration="manual",()=>{window.history.scrollRestoration="auto"}),[]),X2(w.useCallback(c=>{c.persisted&&(window.history.scrollRestoration="manual")},[])),V2(w.useCallback(()=>{if(i.state==="idle"){let c=vm(u,r,l,t);Ai[c]=window.scrollY}try{sessionStorage.setItem(e||ym,JSON.stringify(Ai))}catch(c){Mt(!1,`Failed to save scroll positions in sessionStorage, <ScrollRestoration /> will not work properly (${c}).`)}window.history.scrollRestoration="auto"},[i.state,t,l,u,r,e])),typeof document<"u"&&(w.useLayoutEffect(()=>{try{let c=sessionStorage.getItem(e||ym);if(c){let s=JSON.parse(c);Ai=s&&typeof s=="object"&&!Array.isArray(s)?s:{}}}catch{}},[e]),w.useLayoutEffect(()=>{let c=n?.enableScrollRestoration(Ai,()=>window.scrollY,t?(s,m)=>vm(s,m,l,t):void 0);return()=>c&&c()},[n,l,t]),w.useLayoutEffect(()=>{if(a!==!1){if(typeof a=="number"){window.scrollTo(0,a);return}try{if(u.hash){let c=document.getElementById(decodeURIComponent(u.hash.slice(1)));if(c){c.scrollIntoView();return}}}catch{Mt(!1,`"${u.hash.slice(1)}" is not a decodable element ID. The view will not scroll to it.`)}o!==!0&&window.scrollTo(0,0)}},[u,a,o]))}function V2(t,e){let{capture:n}=e||{};w.useEffect(()=>{let a=n!=null?{capture:n}:void 0;return window.addEventListener("pagehide",t,a),()=>{window.removeEventListener("pagehide",t,a)}},[t,n])}function X2(t,e){let{capture:n}=e||{};w.useEffect(()=>{let a=n!=null?{capture:n}:void 0;return window.addEventListener("pageshow",t,a),()=>{window.removeEventListener("pageshow",t,a)}},[t,n])}function fy(t,{relative:e}={}){let n=w.useContext(yi);F(n!=null,"`useViewTransitionState` must be used within `react-router/dom`'s `RouterProvider`.  Did you accidentally import `RouterProvider` from `react-router`?");let{basename:a}=Ua("useViewTransitionState"),o=Ha(t,{relative:e});if(!n.isTransitioning)return!1;let l=ee(n.currentLocation.pathname,a)||n.currentLocation.pathname,u=ee(n.nextLocation.pathname,a)||n.nextLocation.pathname;return Yo(o.pathname,u)!=null||Yo(o.pathname,l)!=null}/**
 * react-router v8.5.5
 *
 * Copyright (c) Remix Software Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE.md file in the root directory of this source tree.
 *
 * @license MIT
 */var ne=[{slug:"start",section:"Первые шаги",title:"Знакомство с редактором",lead:`<p>Перекрасьте флажок на маяке, сохранив красными крышу и полосы башни. На этом примере вы увидите, как связаны воксели, слои и цвет.</p>
`,paragraphs:[{title:"Что открыто на экране",id:"part-1",html:`<p><strong>Воксель</strong> — одна ячейка объёмной сетки. Ячейка может быть пустой или содержать цветной кубик. Одна и та же модель может состоять из нескольких слоёв. У маяка их семь. Флаг, фонарь и верхняя площадка находятся на слое «Огонь и галерея».</p>
<p>В меню <button type="button" data-doc-command="demo">Файл → Примеры…</button> выберите <strong>Крупный план</strong>, затем нажмите на обложку <strong>Маяк</strong>. Если уже правили свой проект, сохраните его, когда редактор предложит выбор.</p>
<p>На компьютере слева расположены инструменты, справа — их настройки, цвета и слои. На узком экране панель переезжает под холст. Если незнаком значок, выберите <button type="button" data-doc-command="inspect-control">Вид → Что это?</button> и щёлкните по нему.</p>
<blockquote>
<p>Нажмите на подчёркнутую команду, чтобы увидеть её в редакторе, или на клавишу рядом, чтобы открыть справку о сочетаниях. Кнопка <strong>Пройти по шагам</strong> открывает пример с подсказками, а <strong>К уроку</strong> возвращает в статью.</p>
</blockquote>
`,text:"Воксель — одна ячейка объёмной сетки. Ячейка может быть пустой или содержать цветной кубик. Одна и та же модель может состоять из нескольких слоёв. У маяка их семь. Флаг, фонарь и верхняя площадка находятся на слое «Огонь и галерея». В меню Файл → Примеры… выберите Крупный план , затем нажмите на обложку Маяк . Если уже правили свой проект, сохраните его, когда редактор предложит выбор. На компьютере слева расположены инструменты, справа — их настройки, цвета и слои. На узком экране панель переезжает под холст. Если незнаком значок, выберите Вид → Что это? и щёлкните по нему. Нажмите на подчёркнутую команду, чтобы увидеть её в редакторе, или на клавишу рядом, чтобы открыть справку о сочетаниях. Кнопка Пройти по шагам открывает пример с подсказками, а К уроку возвращает в статью."},{title:"Перекрасьте флажок",id:"part-2",html:`<ol>
<li>Проверьте, что сверху выбрана <button type="button" data-doc-command="mode-model">Модель</button>, а в списке <button type="button" data-doc-command="layers-tab">Слои</button> подсвечен <strong>Огонь и галерея</strong>.</li>
<li>Нажмите <button type="button" data-doc-command="select">Выделить</button>, затем укажите способ <button type="button" data-doc-command="connected">Связные</button>. Включите <button type="button" data-doc-command="same-color">Учитывать цвет</button> и выключите <button type="button" data-doc-command="diagonal">По диагонали</button>.</li>
<li>Щёлкните по красному полотнищу. У флажка размер 4 × 1 × 2. Должно выделиться <strong>8 вокселей</strong>. Если получилось больше, нажмите крестик <button type="button" data-doc-command="select-clear">Снять выделение</button> под сценой и проверьте, что выбраны именно «Связные». В профиле MagicaVoxel клавиша для выбора области может включить режим «По цвету».</li>
<li>Выберите бирюзовый образец на вкладке <button type="button" data-doc-command="material-tab">Палитра</button>. Чтобы повторить цвет точно, укажите <code>121</code> в поле <button type="button" data-doc-command="index">Индекс</button> и перейдите из поля клавишей <code>Tab</code>.</li>
<li>На полосе действий у нижнего края холста нажмите <button type="button" data-doc-command="select-paint">Покрасить</button>. Снимите выделение крестиком и рассмотрите результат. Для поворота вида потяните мышь с зажатой правой кнопкой.</li>
</ol>
<p>Изменился только флаг. При этом счётчик по-прежнему показывает <strong>40 129</strong> видимых вокселей. Вы назначили существующим ячейкам другой цвет.</p>
<blockquote>
<p>При изменении самого красного образца перекрасились бы и другие части маяка с тем же индексом. Для изменения одной детали сначала выберите её, а затем назначьте другой образец.</p>
</blockquote>
`,text:"Проверьте, что сверху выбрана Модель , а в списке Слои подсвечен Огонь и галерея . Нажмите Выделить , затем укажите способ Связные . Включите Учитывать цвет и выключите По диагонали . Щёлкните по красному полотнищу. У флажка размер 4 × 1 × 2. Должно выделиться 8 вокселей . Если получилось больше, нажмите крестик Снять выделение под сценой и проверьте, что выбраны именно «Связные». В профиле MagicaVoxel клавиша для выбора области может включить режим «По цвету». Выберите бирюзовый образец на вкладке Палитра . Чтобы повторить цвет точно, укажите 121 в поле Индекс и перейдите из поля клавишей Tab . На полосе действий у нижнего края холста нажмите Покрасить . Снимите выделение крестиком и рассмотрите результат. Для поворота вида потяните мышь с зажатой правой кнопкой. Изменился только флаг. При этом счётчик по-прежнему показывает 40 129 видимых вокселей. Вы назначили существующим ячейкам другой цвет. При изменении самого красного образца перекрасились бы и другие части маяка с тем же индексом. Для изменения одной детали сначала выберите её, а затем назначьте другой образец."},{title:"Отмените, верните и сохраните",id:"part-3",html:`<p>Нажмите <button type="button" data-doc-command="undo">Отменить</button> вверху окна. Флажок снова красный. Нажмите <button type="button" data-doc-command="redo">Повторить</button>, чтобы вернуть бирюзовый. Точка рядом с именем проекта означает, что есть несохранённые изменения.</p>
<p>Нажмите <button type="button" data-doc-command="file-save">Файл → Сохранить</button>, чтобы получить файл <code>.vbox</code>. Чтобы оставить предыдущую версию на диске, выберите <button type="button" data-doc-command="save-as">Файл → Сохранить как…</button> и укажите новое имя. Если браузер сразу скачивает проект, проверьте папку загрузок. Подробнее — в разделе <a href="projects.md">Сохранение и восстановление</a>.</p>
`,text:"Нажмите Отменить вверху окна. Флажок снова красный. Нажмите Повторить , чтобы вернуть бирюзовый. Точка рядом с именем проекта означает, что есть несохранённые изменения. Нажмите Файл → Сохранить , чтобы получить файл .vbox . Чтобы оставить предыдущую версию на диске, выберите Файл → Сохранить как… и укажите новое имя. Если браузер сразу скачивает проект, проверьте папку загрузок. Подробнее — в разделе Сохранение и восстановление ."},{title:"Три режима",id:"part-4",html:`<table>
<thead>
<tr>
<th>Режим</th>
<th>Что в нём делать</th>
</tr>
</thead>
<tbody><tr>
<td>Модель</td>
<td>Рисовать воксели, выбирать части, изменять форму и цвет</td>
</tr>
<tr>
<td><button type="button" data-doc-command="mode-world">Мир</button></td>
<td>Расставлять объекты, создавать группы и анимировать их</td>
</tr>
<tr>
<td><button type="button" data-doc-command="mode-render">Рендер</button></td>
<td>Настраивать свет, материалы и камеру, получать готовое изображение</td>
</tr>
</tbody></table>
<p>Перейдите в режим «Рендер» и дождитесь статуса «Готово». Первые выборки могут быть зернистыми. Нажмите <button type="button" data-doc-command="rt-save">PNG</button>, чтобы сохранить картинку. Выберите «Модель», чтобы продолжить рисование.</p>
`,text:"Режим Что в нём делать Модель Рисовать воксели, выбирать части, изменять форму и цвет Мир Расставлять объекты, создавать группы и анимировать их Рендер Настраивать свет, материалы и камеру, получать готовое изображение Перейдите в режим «Рендер» и дождитесь статуса «Готово». Первые выборки могут быть зернистыми. Нажмите PNG , чтобы сохранить картинку. Выберите «Модель», чтобы продолжить рисование."},{title:"Что попробовать дальше",id:"part-5",html:`<ul>
<li><a href="first-model.md">Постройте столик с нуля</a> из двух блоков и двух зеркальных отражений.</li>
<li><a href="extrude.md">Удлините флаг</a> ровно на четыре ячейки.</li>
<li><a href="camera.md">Освойте камеру</a> и научитесь возвращать удачный ракурс.</li>
</ul>
<p>Если кисть не рисует или пропала панель, загляните в раздел <a href="troubleshooting.md">«Если что-то пошло не так»</a>.</p>
`,text:"Постройте столик с нуля из двух блоков и двух зеркальных отражений. Удлините флаг ровно на четыре ячейки. Освойте камеру и научитесь возвращать удачный ракурс. Если кисть не рисует или пропала панель, загляните в раздел «Если что-то пошло не так» ."}],minutes:4,recipe:!1},{slug:"first-model",section:"Первые шаги",title:"Первая модель с нуля",lead:`<p>Соберите двухцветный столик. Достаточно нарисовать одну ножку и столешницу. Ещё три ножки появятся благодаря симметрии. Готовая модель займёт ровно 384 вокселя.</p>
`,paragraphs:[{title:"Подготовьте сетку",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="new">Файл → Новый проект…</button>, нажмите <strong>16³</strong>, затем <strong>Создать</strong>. Если открытый проект содержит нужные правки, сохраните их.</li>
<li>В правом верхнем углу холста нажмите стрелку под кубом навигации. В списке <button type="button" data-doc-command="views">Ракурсы</button> выберите <strong>Сверху</strong>.</li>
<li>Нажмите <button type="button" data-doc-command="add">Добавить</button> и выберите кисть <button type="button" data-doc-command="box">Блок</button>. Отметьте <button type="button" data-doc-command="gizmo">Править рамку</button>, оставьте <button type="button" data-doc-command="hollow">Только оболочка</button> выключенной.</li>
</ol>
<p>Размеры записаны в порядке X, Y, Z. При виде сверху X идёт вправо, Y — вверх по экрану, а Z задаёт высоту над полом. Координаты на сетке 16³ начинаются с 0 и заканчиваются 15.</p>
`,text:"Выберите Файл → Новый проект… , нажмите 16³ , затем Создать . Если открытый проект содержит нужные правки, сохраните их. В правом верхнем углу холста нажмите стрелку под кубом навигации. В списке Ракурсы выберите Сверху . Нажмите Добавить и выберите кисть Блок . Отметьте Править рамку , оставьте Только оболочка выключенной. Размеры записаны в порядке X, Y, Z. При виде сверху X идёт вправо, Y — вверх по экрану, а Z задаёт высоту над полом. Координаты на сетке 16³ начинаются с 0 и заканчиваются 15."},{title:"Сделайте четыре ножки",id:"part-2",html:`<ol>
<li>В поле <button type="button" data-doc-command="index">Индекс</button> укажите <code>123</code> и выйдите из поля. Получится тёмно-бирюзовый цвет. Если открывали палитру, вернитесь на вкладку <strong>Кисть</strong>.</li>
<li>В строке <strong>Зеркало</strong> включите <button type="button" data-doc-command="mirrorX">X</button> и <button type="button" data-doc-command="mirrorY">Y</button>. Ось Z оставьте выключенной.</li>
<li>Зажмите левую кнопку и протяните маленький прямоугольник рядом с центром сетки. Отпустите кнопку. Останется рамка с ручками.</li>
<li>В панели на холсте проверьте направление <button type="button" data-doc-command="box-direction">Рост +Z</button>. Выключите <button type="button" data-doc-command="transform-both">В обе стороны</button>, если флажок стоит. Введите числа из таблицы. Для перехода к следующему полю используйте <code>Tab</code>.</li>
</ol>
<table>
<thead>
<tr>
<th>Строка</th>
<th align="right">X</th>
<th align="right">Y</th>
<th align="right">Z</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="transform-origin">Начало</button></td>
<td align="right">3</td>
<td align="right">3</td>
<td align="right">0</td>
</tr>
<tr>
<td><button type="button" data-doc-command="transform-values">Размер</button></td>
<td align="right">2</td>
<td align="right">2</td>
<td align="right">6</td>
</tr>
</tbody></table>
<p>Нажмите <button type="button" data-doc-command="transform-commit">Готово</button>. Внизу должно появиться число <strong>96</strong>. Одна ножка занимает 2 × 2 × 6 = 24 ячейки, а отражения дают четыре одинаковых ножки. Выберите <strong>Ракурсы → Изометрия</strong>, чтобы увидеть их высоту.</p>
<blockquote>
<p>Если получилась только одна ножка, отмените блок и проверьте строку «Зеркало». У кнопок X, Y, Z внутри «Параметров кисти» другая задача. Они протягивают след вдоль оси.</p>
</blockquote>
`,text:"В поле Индекс укажите 123 и выйдите из поля. Получится тёмно-бирюзовый цвет. Если открывали палитру, вернитесь на вкладку Кисть . В строке Зеркало включите X и Y . Ось Z оставьте выключенной. Зажмите левую кнопку и протяните маленький прямоугольник рядом с центром сетки. Отпустите кнопку. Останется рамка с ручками. В панели на холсте проверьте направление Рост +Z . Выключите В обе стороны , если флажок стоит. Введите числа из таблицы. Для перехода к следующему полю используйте Tab . Строка X Y Z Начало 3 3 0 Размер 2 2 6 Нажмите Готово . Внизу должно появиться число 96 . Одна ножка занимает 2 × 2 × 6 = 24 ячейки, а отражения дают четыре одинаковых ножки. Выберите Ракурсы → Изометрия , чтобы увидеть их высоту. Если получилась только одна ножка, отмените блок и проверьте строку «Зеркало». У кнопок X, Y, Z внутри «Параметров кисти» другая задача. Они протягивают след вдоль оси."},{title:"Добавьте столешницу",id:"part-3",html:`<ol>
<li>Выключите оба зеркала. Нажмите <button type="button" data-doc-command="add-layer">Добавить слой</button> под списком слоёв. Выберите цвет с индексом <code>37</code> — тёплый оранжевый.</li>
<li>Вернитесь к виду <strong>Сверху</strong>. Оставьте <strong>Добавить → Блок</strong> и <strong>Править рамку</strong>.</li>
<li>Протяните небольшой прямоугольник на свободном полу между ножками. Сначала задайте <strong>Начало</strong>, затем <strong>Размер</strong>.</li>
</ol>
<table>
<thead>
<tr>
<th>Строка</th>
<th align="right">X</th>
<th align="right">Y</th>
<th align="right">Z</th>
</tr>
</thead>
<tbody><tr>
<td>Начало</td>
<td align="right">2</td>
<td align="right">2</td>
<td align="right">6</td>
</tr>
<tr>
<td>Размер</td>
<td align="right">12</td>
<td align="right">12</td>
<td align="right">2</td>
</tr>
</tbody></table>
<p>Нажмите <strong>Готово</strong>. Ножки занимают уровни Z от 0 до 5. Столешница лежит на уровнях 6 и 7 и выступает за ножки на одну ячейку с каждой стороны. Счётчик покажет <strong>384</strong>.</p>
`,text:"Выключите оба зеркала. Нажмите Добавить слой под списком слоёв. Выберите цвет с индексом 37 — тёплый оранжевый. Вернитесь к виду Сверху . Оставьте Добавить → Блок и Править рамку . Протяните небольшой прямоугольник на свободном полу между ножками. Сначала задайте Начало , затем Размер . Строка X Y Z Начало 2 2 6 Размер 12 12 2 Нажмите Готово . Ножки занимают уровни Z от 0 до 5. Столешница лежит на уровнях 6 и 7 и выступает за ножки на одну ячейку с каждой стороны. Счётчик покажет 384 ."},{title:"Проверьте результат",id:"part-4",html:`<ul>
<li>Перейдите в <strong>Изометрию</strong>. Поверните камеру правой кнопкой и убедитесь, что между ножками и столешницей нет зазора.</li>
<li>Нажмите <button type="button" data-doc-command="undo">Отменить</button>. Исчезнет только столешница, останется 96 вокселей. Нажмите <button type="button" data-doc-command="redo">Повторить</button>, чтобы вернуть её.</li>
<li>Поэкспериментируйте с цветом. Выберите другой образец и нажмите <button type="button" data-doc-command="paint-layer">Весь слой</button> при выбранном верхнем слое. Ножки сохранят исходный цвет.</li>
<li>Выберите <button type="button" data-doc-command="file-save">Файл → Сохранить</button>. Для картинки перейдите в <button type="button" data-doc-command="mode-render">Рендер</button> и нажмите <button type="button" data-doc-command="rt-save">PNG</button>. Подробнее о <a href="render.md">съёмке кадра</a>.</li>
</ul>
<p>Если после протяжки блок сразу появился в модели, отмените его и включите <strong>Править рамку</strong>. Пока рамка открыта, <code>Esc</code> отменяет черновик, а <code>Enter</code> применяет весь блок.</p>
`,text:"Перейдите в Изометрию . Поверните камеру правой кнопкой и убедитесь, что между ножками и столешницей нет зазора. Нажмите Отменить . Исчезнет только столешница, останется 96 вокселей. Нажмите Повторить , чтобы вернуть её. Поэкспериментируйте с цветом. Выберите другой образец и нажмите Весь слой при выбранном верхнем слое. Ножки сохранят исходный цвет. Выберите Файл → Сохранить . Для картинки перейдите в Рендер и нажмите PNG . Подробнее о съёмке кадра . Если после протяжки блок сразу появился в модели, отмените его и включите Править рамку . Пока рамка открыта, Esc отменяет черновик, а Enter применяет весь блок."}],minutes:4,recipe:!1},{slug:"camera",section:"Первые шаги",title:"Камера и навигация",lead:`<p>Чтобы увидеть обратную сторону модели, поверните камеру. Чтобы посмотреть на два варианта освещения с одной точки, сохраните ракурс. В обоих случаях воксели останутся на своих местах.</p>
`,paragraphs:[{title:"Как двигать вид",id:"part-1",html:`<table>
<thead>
<tr>
<th>Задача</th>
<th>Мышь</th>
<th>Клавиатура и мышь</th>
</tr>
</thead>
<tbody><tr>
<td>Осмотреть модель со всех сторон</td>
<td>Тяните правой кнопкой</td>
<td>В профиле Voxelbox удерживайте <code>X</code> и тяните левой</td>
</tr>
<tr>
<td>Сдвинуть изображение в окне</td>
<td>Тяните средней кнопкой</td>
<td><code>Пробел</code> и левая кнопка или <code>Shift</code> и правая</td>
</tr>
<tr>
<td>Приблизить деталь</td>
<td>Наведите указатель на неё и крутите колесо</td>
<td>Удерживайте <code>Z</code> и тяните левой вверх для приближения, вниз для отдаления</td>
</tr>
<tr>
<td>Вернуться к общему виду</td>
<td>Нажмите <button type="button" data-doc-command="fit">Вписать модель</button> над холстом</td>
<td><code>5</code> в обоих стандартных профилях</td>
</tr>
</tbody></table>
<p>В профиле MagicaVoxel с левой кнопкой для вращения используется <code>K</code>. Удержание <code>X</code> в этом профиле меняет точку, вокруг которой вы осматриваете модель.</p>
<p>На сенсорном экране тяните одним пальцем для вращения, двумя для сдвига и масштабирования. Короткое касание применяет инструмент. Для непрерывного мазка включите <button type="button" data-doc-command="touch-draw">Рисовать пальцем</button>. Закончив рисовать, выключите эту кнопку, чтобы снова вращать вид одним пальцем.</p>
`,text:"Задача Мышь Клавиатура и мышь Осмотреть модель со всех сторон Тяните правой кнопкой В профиле Voxelbox удерживайте X и тяните левой Сдвинуть изображение в окне Тяните средней кнопкой Пробел и левая кнопка или Shift и правая Приблизить деталь Наведите указатель на неё и крутите колесо Удерживайте Z и тяните левой вверх для приближения, вниз для отдаления Вернуться к общему виду Нажмите Вписать модель над холстом 5 в обоих стандартных профилях В профиле MagicaVoxel с левой кнопкой для вращения используется K . Удержание X в этом профиле меняет точку, вокруг которой вы осматриваете модель. На сенсорном экране тяните одним пальцем для вращения, двумя для сдвига и масштабирования. Короткое касание применяет инструмент. Для непрерывного мазка включите Рисовать пальцем . Закончив рисовать, выключите эту кнопку, чтобы снова вращать вид одним пальцем."},{title:"Выбор проекции",id:"part-2",html:`<p>Перетащите куб для свободного вращения. Нажмите на грань для прямого вида, на ребро для диагонального или на угол для изометрического. Стрелки вокруг куба поворачивают камеру на четверть оборота.</p>
<p>Кнопка <button type="button" data-doc-command="projection">Сменить проекцию</button> под кубом в правом верхнем углу холста переключает <strong>Ортографию</strong> и <strong>Перспективу</strong>. В ортографии одинаковые детали выглядят одинакового размера на любой глубине. Она удобна, когда нужно совместить грани или отмерить проём. В перспективе ближние здания кажутся крупнее дальних.</p>
<p>Откройте меню <button type="button" data-doc-command="views">Ракурсы</button> стрелкой рядом с проекцией, чтобы выбрать <strong>Сверху</strong>, <strong>Спереди</strong>, один из боковых видов или <strong>Изометрию</strong>. Любой из этих ракурсов включает ортографию. Для ближайшего вида вдоль оси нажмите <code>Ctrl+5</code>.</p>
<p>В меню <strong>Ракурсы</strong> есть <button type="button" data-doc-command="free-camera">Свободная камера</button>. Ею удобно пролететь вдоль улиц. Ведите мышь с зажатой правой кнопкой, чтобы оглядеться. Двигайтесь клавишами <code>W</code>, <code>A</code>, <code>S</code>, <code>D</code>. Нажмите <code>Q</code> для спуска, <code>E</code> для подъёма. Удерживайте <code>Shift</code> для медленного движения. Чтобы эти буквы снова выбирали инструменты, вернитесь в ортографию.</p>
`,text:"Перетащите куб для свободного вращения. Нажмите на грань для прямого вида, на ребро для диагонального или на угол для изометрического. Стрелки вокруг куба поворачивают камеру на четверть оборота. Кнопка Сменить проекцию под кубом в правом верхнем углу холста переключает Ортографию и Перспективу . В ортографии одинаковые детали выглядят одинакового размера на любой глубине. Она удобна, когда нужно совместить грани или отмерить проём. В перспективе ближние здания кажутся крупнее дальних. Откройте меню Ракурсы стрелкой рядом с проекцией, чтобы выбрать Сверху , Спереди , один из боковых видов или Изометрию . Любой из этих ракурсов включает ортографию. Для ближайшего вида вдоль оси нажмите Ctrl+5 . В меню Ракурсы есть Свободная камера . Ею удобно пролететь вдоль улиц. Ведите мышь с зажатой правой кнопкой, чтобы оглядеться. Двигайтесь клавишами W , A , S , D . Нажмите Q для спуска, E для подъёма. Удерживайте Shift для медленного движения. Чтобы эти буквы снова выбирали инструменты, вернитесь в ортографию."},{title:"Упражнение с двумя ракурсами",id:"part-3",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Город за стеной</strong>.</li>
<li>Нажмите значок фотоаппарата под кубом в правом верхнем углу холста <button type="button" data-doc-command="view-settings">Настройки камеры</button>. На вкладке <button type="button" data-doc-command="view-camera-tab">Камера</button> найдите список <button type="button" data-doc-command="slot">Ракурсы</button>.</li>
<li>Выберите <strong>Вид 2</strong> и нажмите <button type="button" data-doc-command="load-view">Вернуть</button>. Вблизи видны крыши, рыночные навесы и мост.</li>
<li>Закройте настройки. Сдвиньте вид и приблизьте часы на башне. Снова откройте настройки и выберите свободную ячейку, например <strong>Вид 3</strong>. Нажмите <button type="button" data-doc-command="save-view">Сохранить</button> в строке ракурсов.</li>
<li>Верните <strong>Вид 1</strong>, затем <strong>Вид 3</strong>. Убедитесь, что часы вернулись в центр.</li>
</ol>
<p>В проекте десять ячеек камеры. Запись заменяет прежний вид этой ячейки. Чтобы вернуться к ракурсу после закрытия редактора, сохраните и сам проект в VBOX.</p>
`,text:"Откройте Файл → Примеры… → Общий план → Город за стеной . Нажмите значок фотоаппарата под кубом в правом верхнем углу холста Настройки камеры . На вкладке Камера найдите список Ракурсы . Выберите Вид 2 и нажмите Вернуть . Вблизи видны крыши, рыночные навесы и мост. Закройте настройки. Сдвиньте вид и приблизьте часы на башне. Снова откройте настройки и выберите свободную ячейку, например Вид 3 . Нажмите Сохранить в строке ракурсов. Верните Вид 1 , затем Вид 3 . Убедитесь, что часы вернулись в центр. В проекте десять ячеек камеры. Запись заменяет прежний вид этой ячейки. Чтобы вернуться к ракурсу после закрытия редактора, сохраните и сам проект в VBOX."},{title:"Точная настройка и сетка",id:"part-4",html:`<p>В группе <button type="button" data-doc-command="camera-target">Центр камеры</button> задайте точку, вокруг которой вращается вид. В группе <strong>Положение и движение</strong> доступны поля <button type="button" data-doc-command="azimuth">Азимут</button>, <button type="button" data-doc-command="pitch">Наклон</button>, <button type="button" data-doc-command="roll">Крен</button> и <button type="button" data-doc-command="zoom-value">Масштаб</button>. Изменение параметра <button type="button" data-doc-command="fov">Поле зрения</button> переключает камеру в перспективу.</p>
<p>На вкладке <button type="button" data-doc-command="view-canvas-tab">Холст</button> в разделе <strong>Плоскость кисти</strong> доступны поля <button type="button" data-doc-command="plane">Плоскость</button> и <button type="button" data-doc-command="level">Уровень</button>. Например, Z с уровнем 5 позволяет начать штрих на высоте пяти ячеек, если под курсором пусто. При попадании в существующий воксель кисть работает от его поверхности. Верните значение <strong>Авто</strong> для обычного рисования.</p>
<p><button type="button" data-doc-command="spacing">Шаг сетки</button> меняет расстояние между линиями подсказки. Размер сетки модели задаётся в разделе <button type="button" data-doc-command="panel-edit">Правка</button> → <button type="button" data-doc-command="dimension-toggle">Размер</button>. Для отдельных параметров объектива при съёмке см. <a href="render.md">Камера и рендер кадра</a>.</p>
`,text:"В группе Центр камеры задайте точку, вокруг которой вращается вид. В группе Положение и движение доступны поля Азимут , Наклон , Крен и Масштаб . Изменение параметра Поле зрения переключает камеру в перспективу. На вкладке Холст в разделе Плоскость кисти доступны поля Плоскость и Уровень . Например, Z с уровнем 5 позволяет начать штрих на высоте пяти ячеек, если под курсором пусто. При попадании в существующий воксель кисть работает от его поверхности. Верните значение Авто для обычного рисования. Шаг сетки меняет расстояние между линиями подсказки. Размер сетки модели задаётся в разделе Правка → Размер . Для отдельных параметров объектива при съёмке см. Камера и рендер кадра ."}],minutes:4,recipe:!1},{slug:"brushes",section:"Моделирование",title:"Кисти и штампы",lead:`<p>В «Модели» выберите, что сделать с вокселями, а затем укажите форму кисти. Одним и тем же блоком можно построить стену, прорезать проём или перекрасить фасад.</p>
`,paragraphs:[{title:"Действие и форма",id:"part-1",html:`<p>Кнопки <button type="button" data-doc-command="add">Добавить</button>, <button type="button" data-doc-command="erase">Стереть</button> и <button type="button" data-doc-command="paint">Покрасить</button> определяют действие. Добавление занимает свободные ячейки. Стирание убирает воксели. Покраска меняет цвет уже занятых ячеек. <button type="button" data-doc-command="pick">Пипетка</button> берёт индекс образца с поверхности. <button type="button" data-doc-command="select">Выделить</button> создаёт <a href="selection.md">область для дальнейшей работы</a>.</p>
<p>На вкладке <strong>Кисть</strong> выбирают форму. Для объёмной фигуры начните жест на той стороне, от которой она должна расти. Например, протяжка на полу задаёт ширину и длину, а <button type="button" data-doc-command="depth">Глубина</button> — высоту. На стене та же глубина будет перпендикулярна стене.</p>
<table>
<thead>
<tr>
<th>Форма</th>
<th>Как использовать</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="voxel">Воксель</button></td>
<td>Нарисуйте свободный штрих. При радиусе 0 след занимает одну ячейку</td>
</tr>
<tr>
<td><button type="button" data-doc-command="line">Линия</button></td>
<td>Протяните между двумя точками. Включите <button type="button" data-doc-command="projectLine">По поверхности</button>, чтобы следовать рельефу</td>
</tr>
<tr>
<td><button type="button" data-doc-command="box">Блок</button></td>
<td>Задайте два противоположных угла. На одной плоскости действует заданная глубина. Протяните со стенки на пол, чтобы задать все три размера. Для точной настройки включите <button type="button" data-doc-command="gizmo">Править рамку</button></td>
</tr>
<tr>
<td><button type="button" data-doc-command="sphere">Сфера</button></td>
<td>Нарисуйте основание. <button type="button" data-doc-command="autoDepth">Глубина по диаметру</button> подбирает третий размер, её можно выключить для вытянутой формы</td>
</tr>
<tr>
<td><button type="button" data-doc-command="ellipse">Эллипс</button></td>
<td>Сделайте плоский диск толщиной в одну ячейку</td>
</tr>
<tr>
<td><button type="button" data-doc-command="cylinder">Цилиндр</button></td>
<td>Протяните основание и задайте глубину. <button type="button" data-doc-command="taper">Сузить к вершине</button> превращает форму в конус</td>
</tr>
<tr>
<td><button type="button" data-doc-command="face">Грань</button></td>
<td>Потяните плоский участок вдоль стрелки. См. <a href="extrude.md">Выдавливание грани</a></td>
</tr>
<tr>
<td><button type="button" data-doc-command="fill">Заливка</button></td>
<td>Щёлкните по существующему вокселю, чтобы изменить связанную область, грань или весь выбранный цвет</td>
</tr>
<tr>
<td><button type="button" data-doc-command="stamp">Штамп</button></td>
<td>Поставьте копию фрагмента из буфера или библиотеки</td>
</tr>
</tbody></table>
`,text:"Кнопки Добавить , Стереть и Покрасить определяют действие. Добавление занимает свободные ячейки. Стирание убирает воксели. Покраска меняет цвет уже занятых ячеек. Пипетка берёт индекс образца с поверхности. Выделить создаёт область для дальнейшей работы . На вкладке Кисть выбирают форму. Для объёмной фигуры начните жест на той стороне, от которой она должна расти. Например, протяжка на полу задаёт ширину и длину, а Глубина — высоту. На стене та же глубина будет перпендикулярна стене. Форма Как использовать Воксель Нарисуйте свободный штрих. При радиусе 0 след занимает одну ячейку Линия Протяните между двумя точками. Включите По поверхности , чтобы следовать рельефу Блок Задайте два противоположных угла. На одной плоскости действует заданная глубина. Протяните со стенки на пол, чтобы задать все три размера. Для точной настройки включите Править рамку Сфера Нарисуйте основание. Глубина по диаметру подбирает третий размер, её можно выключить для вытянутой формы Эллипс Сделайте плоский диск толщиной в одну ячейку Цилиндр Протяните основание и задайте глубину. Сузить к вершине превращает форму в конус Грань Потяните плоский участок вдоль стрелки. См. Выдавливание грани Заливка Щёлкните по существующему вокселю, чтобы изменить связанную область, грань или весь выбранный цвет Штамп Поставьте копию фрагмента из буфера или библиотеки"},{title:"Толщина и симметрия",id:"part-2",html:`<p>У свободной кисти и линии есть <button type="button" data-doc-command="radius">Радиус</button> и форма следа — куб или шар. Радиус 2 даёт диаметр 5. С флажком <button type="button" data-doc-command="even">Чётный диаметр</button> он станет равен 6. Для рисования одним слоем включите <button type="button" data-doc-command="flatTip">Плоский след</button>.</p>
<ul>
<li><button type="button" data-doc-command="mirror">Зеркало X, Y, Z</button> повторяет мазок по другую сторону середины сетки. Попробуйте <a href="first-model.md">сделать четыре ножки стола</a> одним блоком.</li>
<li>В группе <button type="button" data-doc-command="brush-more">Параметры кисти</button> переключатели <button type="button" data-doc-command="brush-axes">Оси</button> продлевают след до границ сетки. Если вместо точки выходит длинная балка, нажмите <button type="button" data-doc-command="reset-axis">Без осей</button>.</li>
<li><button type="button" data-doc-command="hollow">Только оболочка</button> оставляет фигуру полой. Для стенок одинаковой длины пригодится <button type="button" data-doc-command="equalSides">Одинаковые стороны</button>.</li>
</ul>
`,text:"У свободной кисти и линии есть Радиус и форма следа — куб или шар. Радиус 2 даёт диаметр 5. С флажком Чётный диаметр он станет равен 6. Для рисования одним слоем включите Плоский след . Зеркало X, Y, Z повторяет мазок по другую сторону середины сетки. Попробуйте сделать четыре ножки стола одним блоком. В группе Параметры кисти переключатели Оси продлевают след до границ сетки. Если вместо точки выходит длинная балка, нажмите Без осей . Только оболочка оставляет фигуру полой. Для стенок одинаковой длины пригодится Одинаковые стороны ."},{title:"Сохраните флажок как штамп",id:"part-3",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Маяк</strong>. Выберите слой «Огонь и галерея». Нажмите <strong>Выделить</strong>, выберите <button type="button" data-doc-command="connected">Связные</button>, включите <button type="button" data-doc-command="same-color">Учитывать цвет</button> и щёлкните по красному флагу.</li>
<li>Откройте <button type="button" data-doc-command="patterns">Вид → Библиотека штампов…</button> и нажмите <button type="button" data-doc-command="lib-selection">Из выделения</button>. Дайте штампу <button type="button" data-doc-command="lib-name">имя</button>, например «Вымпел».</li>
<li>Нажмите <button type="button" data-doc-command="lib-use">Рисовать</button>. Выделение снимется, а активной станет кисть <strong>Штамп</strong>.</li>
<li>Наведите указатель на свободное место на крыше и осмотрите контур. Поставьте копию щелчком. Поворот доступен в панели кисти, <code>Home</code> сбрасывает смещение.</li>
</ol>
<p>По умолчанию штамп переносит исходные цвета. Параметр <button type="button" data-doc-command="stampColor">Цвет палитры</button> в настройках кисти окрашивает весь отпечаток в текущий цвет. Чтобы сохранить штамп вместе с работой, запишите <a href="projects.md">проект VBOX</a>.</p>
<p>Если нужна отдельная деталь, которую позже можно будет двигать целиком, используйте <button type="button" data-doc-command="lib-place">Добавить в мир</button> в библиотеке. Подробнее — в разделе <a href="world.md">Объекты и группы</a>.</p>
`,text:"Откройте Файл → Примеры… → Маяк . Выберите слой «Огонь и галерея». Нажмите Выделить , выберите Связные , включите Учитывать цвет и щёлкните по красному флагу. Откройте Вид → Библиотека штампов… и нажмите Из выделения . Дайте штампу имя , например «Вымпел». Нажмите Рисовать . Выделение снимется, а активной станет кисть Штамп . Наведите указатель на свободное место на крыше и осмотрите контур. Поставьте копию щелчком. Поворот доступен в панели кисти, Home сбрасывает смещение. По умолчанию штамп переносит исходные цвета. Параметр Цвет палитры в настройках кисти окрашивает весь отпечаток в текущий цвет. Чтобы сохранить штамп вместе с работой, запишите проект VBOX . Если нужна отдельная деталь, которую позже можно будет двигать целиком, используйте Добавить в мир в библиотеке. Подробнее — в разделе Объекты и группы ."}],minutes:4,recipe:!1},{slug:"extrude",section:"Моделирование",title:"Выдавливание грани",lead:`<p>Удлините флажок маяка на четыре вокселя и проверьте прибавку объёма. Движение задаётся перпендикуляром к выбранной поверхности. Его направление на экране показывает стрелка.</p>
`,paragraphs:[{title:"Вытяните флажок",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button>, выберите <strong>Крупный план</strong> и нажмите <strong>Маяк</strong>. Активным должен быть слой <strong>Огонь и галерея</strong>.</li>
<li>В режиме <button type="button" data-doc-command="mode-model">Модель</button> выберите <button type="button" data-doc-command="add">Добавить</button>, затем кисть <button type="button" data-doc-command="face">Грань</button>.</li>
<li>Включите <button type="button" data-doc-command="same-color">Учитывать цвет</button>. Раскройте <button type="button" data-doc-command="brush-more">Параметры кисти</button>, включите <button type="button" data-doc-command="useFaceColor">Сохранить цвет грани</button> и оставьте <button type="button" data-doc-command="faceFirst">Включать слой клика</button> выключенным.</li>
<li>Наведите указатель на узкий правый торец полотнища. На нём две красные ячейки одна над другой. Если подсвечена широкая сторона флага, немного поверните камеру и прицельтесь ещё раз.</li>
<li>Зажмите левую кнопку и тяните вдоль стрелки от флагштока. Остановитесь при показаниях <strong>X +4, Y 0, Z 0</strong> и <strong>+8 вокс.</strong> Отпустите кнопку.</li>
</ol>
<p>Флаг стал длиннее на четыре ячейки. Две ячейки исходного торца образовали по четыре новых вокселя. Общий счётчик изменился с 40 129 до <strong>40 137</strong>. Чтобы отменить всю протяжку, один раз нажмите <button type="button" data-doc-command="undo">Отменить</button>.</p>
`,text:"Откройте Файл → Примеры… , выберите Крупный план и нажмите Маяк . Активным должен быть слой Огонь и галерея . В режиме Модель выберите Добавить , затем кисть Грань . Включите Учитывать цвет . Раскройте Параметры кисти , включите Сохранить цвет грани и оставьте Включать слой клика выключенным. Наведите указатель на узкий правый торец полотнища. На нём две красные ячейки одна над другой. Если подсвечена широкая сторона флага, немного поверните камеру и прицельтесь ещё раз. Зажмите левую кнопку и тяните вдоль стрелки от флагштока. Остановитесь при показаниях X +4, Y 0, Z 0 и +8 вокс. Отпустите кнопку. Флаг стал длиннее на четыре ячейки. Две ячейки исходного торца образовали по четыре новых вокселя. Общий счётчик изменился с 40 129 до 40 137 . Чтобы отменить всю протяжку, один раз нажмите Отменить ."},{title:"Как читать подсказку",id:"part-2",html:`<p>X, Y и Z показывают сдвиг в координатах модели. Знак у оси зависит от стороны, за которую вы потянули. Например, можно вытянуть стену в сторону −X и при этом <strong>добавить</strong> воксели. Последнее число показывает, сколько ячеек изменится с учётом маски, зеркал и препятствий.</p>
<ul>
<li><strong>Добавить</strong> вытягивает поверхность наружу. Чтобы убрать лишнюю длину, верните указатель ближе к точке захвата.</li>
<li><button type="button" data-doc-command="erase">Стереть</button> углубляет поверхность. Тяните внутрь. У каждой полосы углубление заканчивается у первой пустой ячейки.</li>
<li><button type="button" data-doc-command="paint">Покрасить</button> меняет цвет от поверхности вглубь, сохраняя форму.</li>
</ul>
<p>Если смотрите точно вдоль направления выдавливания, стрелка на экране вырождается в точку. В этом положении тяните <strong>вверх</strong> для добавления и <strong>вниз</strong> для углубления. Чтобы видеть длину, перед началом жеста поверните вид немного вбок.</p>
`,text:"X, Y и Z показывают сдвиг в координатах модели. Знак у оси зависит от стороны, за которую вы потянули. Например, можно вытянуть стену в сторону −X и при этом добавить воксели. Последнее число показывает, сколько ячеек изменится с учётом маски, зеркал и препятствий. Добавить вытягивает поверхность наружу. Чтобы убрать лишнюю длину, верните указатель ближе к точке захвата. Стереть углубляет поверхность. Тяните внутрь. У каждой полосы углубление заканчивается у первой пустой ячейки. Покрасить меняет цвет от поверхности вглубь, сохраняя форму. Если смотрите точно вдоль направления выдавливания, стрелка на экране вырождается в точку. В этом положении тяните вверх для добавления и вниз для углубления. Чтобы видеть длину, перед началом жеста поверните вид немного вбок."},{title:"Щелчок и точная глубина",id:"part-3",html:`<p>Для одинаковых выступов введите <code>3</code> в поле <button type="button" data-doc-command="depth">Глубина клика</button> и по одному разу щёлкните по нужным участкам. Обычная протяжка начинает отсчёт с нуля. Опция <strong>Включать слой клика</strong> прибавляет глубину щелчка к ходу мыши. Для упражнения с флагом оставьте её выключенной.</p>
<p>Пока кнопка зажата, <code>Esc</code> отменяет жест. При стандартных настройках можно просто вернуться в исходную точку и дождаться нулей.</p>
`,text:"Для одинаковых выступов введите 3 в поле Глубина клика и по одному разу щёлкните по нужным участкам. Обычная протяжка начинает отсчёт с нуля. Опция Включать слой клика прибавляет глубину щелчка к ходу мыши. Для упражнения с флагом оставьте её выключенной. Пока кнопка зажата, Esc отменяет жест. При стандартных настройках можно просто вернуться в исходную точку и дождаться нулей."},{title:"Если захватывается слишком много или слишком мало",id:"part-4",html:`<p>Грань состоит из соседних открытых ячеек одной плоскости на активном слое. <strong>Учитывать цвет</strong> останавливает выбор при смене индекса палитры, а <button type="button" data-doc-command="diagonal">По диагонали</button> позволяет перейти через угол. Снимите лишнюю <a href="selection.md">маску</a>, проверьте <a href="layers.md">активный слой</a> и свободное место перед гранью. Если упёрлись в край модели, добавьте место через <a href="transform.md">Границы</a>.</p>
`,text:"Грань состоит из соседних открытых ячеек одной плоскости на активном слое. Учитывать цвет останавливает выбор при смене индекса палитры, а По диагонали позволяет перейти через угол. Снимите лишнюю маску , проверьте активный слой и свободное место перед гранью. Если упёрлись в край модели, добавьте место через Границы ."}],minutes:3,recipe:!1},{slug:"layers",section:"Моделирование",title:"Слои модели",lead:`<p>Слой позволяет менять одну часть модели, сохраняя остальные. В «Орбитальной верфи» челнок лежит на отдельном слое. Его можно убрать, перекрасить или поднять целиком.</p>
`,paragraphs:[{title:"Найдите нужный слой",id:"part-1",html:`<p>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Орбитальная верфь</strong>. Основной список слоёв находится справа. На маленьком экране нажмите <button type="button" data-doc-command="panel-layers">Слои</button>. Подсвечена строка <strong>Грузовой челнок</strong>.</p>
<p>Щёлкните значок глаза слева от строки. Над доком останется пустая площадка. Нажмите ещё раз, чтобы вернуть корабль. Если несколько слоёв содержат воксели в одной ячейке, виден верхний из показанных слоёв.</p>
<table>
<thead>
<tr>
<th>Действие</th>
<th>Результат</th>
</tr>
</thead>
<tbody><tr>
<td>Щелчок по имени</td>
<td>Сделать слой активным</td>
</tr>
<tr>
<td><code>Shift+Alt</code> и щелчок по модели при рисовании</td>
<td>Найти слой видимой детали и сделать его активным</td>
</tr>
<tr>
<td><code>Alt</code> и щелчок по глазу</td>
<td>Показать только этот слой. Повторный жест восстановит остальные</td>
</tr>
<tr>
<td>Щелчок по замку</td>
<td>Защитить содержимое от редактирования или снять защиту</td>
</tr>
<tr>
<td>Двойной щелчок по имени</td>
<td>Перейти к переименованию</td>
</tr>
<tr>
<td>Перетаскивание строки</td>
<td>Изменить порядок наложения</td>
</tr>
</tbody></table>
<p>Выберите слой и нажмите кнопку <strong>…</strong> с подсказкой <button type="button" data-doc-command="layer-more">Свойства слоя</button> под списком. Там можно изменить <button type="button" data-doc-command="layer-name">имя</button>, поменять порядок или <button type="button" data-doc-command="solo-layer">изолировать слой</button>. Если кисть сообщает, что деталь на другом слое, перейдите к указанному слою или скройте перекрывающую часть.</p>
`,text:"Откройте Файл → Примеры… → Орбитальная верфь . Основной список слоёв находится справа. На маленьком экране нажмите Слои . Подсвечена строка Грузовой челнок . Щёлкните значок глаза слева от строки. Над доком останется пустая площадка. Нажмите ещё раз, чтобы вернуть корабль. Если несколько слоёв содержат воксели в одной ячейке, виден верхний из показанных слоёв. Действие Результат Щелчок по имени Сделать слой активным Shift+Alt и щелчок по модели при рисовании Найти слой видимой детали и сделать его активным Alt и щелчок по глазу Показать только этот слой. Повторный жест восстановит остальные Щелчок по замку Защитить содержимое от редактирования или снять защиту Двойной щелчок по имени Перейти к переименованию Перетаскивание строки Изменить порядок наложения Выберите слой и нажмите кнопку … с подсказкой Свойства слоя под списком. Там можно изменить имя , поменять порядок или изолировать слой . Если кисть сообщает, что деталь на другом слое, перейдите к указанному слою или скройте перекрывающую часть."},{title:"Перекрасьте челнок",id:"part-2",html:`<ol>
<li>Щёлкните по имени <strong>Грузовой челнок</strong> без модификаторов. Так вы оставите в выборе один слой.</li>
<li>Выберите цвет в палитре.</li>
<li>Нажмите <button type="button" data-doc-command="paint-layer">Весь слой</button> под списком слоёв. Корпус, двигатели и полосы окрасятся в один цвет. Док сохранит свою палитру.</li>
<li>Нажмите <button type="button" data-doc-command="undo">Отменить</button>, чтобы вернуть исходную окраску, включая детали двигателей.</li>
</ol>
<blockquote>
<p>Кнопка «Весь слой» затрагивает все занятые ячейки, даже если на холсте есть выделение. Чтобы изменить только обведённую часть, нажмите <button type="button" data-doc-command="select-paint">Покрасить</button> на полосе под сценой. Чтобы оставить цвета двигателей и заменить лишь краску корпуса, используйте <a href="selection.md">выбор по цвету</a>.</p>
</blockquote>
`,text:"Щёлкните по имени Грузовой челнок без модификаторов. Так вы оставите в выборе один слой. Выберите цвет в палитре. Нажмите Весь слой под списком слоёв. Корпус, двигатели и полосы окрасятся в один цвет. Док сохранит свою палитру. Нажмите Отменить , чтобы вернуть исходную окраску, включая детали двигателей. Кнопка «Весь слой» затрагивает все занятые ячейки, даже если на холсте есть выделение. Чтобы изменить только обведённую часть, нажмите Покрасить на полосе под сценой. Чтобы оставить цвета двигателей и заменить лишь краску корпуса, используйте выбор по цвету ."},{title:"Работайте с группой слоёв",id:"part-3",html:`<p><code>Shift</code> и щелчок выбирают диапазон строк. <code>Ctrl</code> или <code>⌘</code> и щелчок добавляют отдельную строку или исключают её из группы. По числу в заголовке можно проверить размер выбора. Для двух слоёв кнопка перекраски будет называться «2 слоя».</p>
<p>Обычный мазок относится к активному слою. Общие операции, например перекраска целиком, учитывают группу. Для групповой правки проверьте видимость и замки всех участников.</p>
`,text:"Shift и щелчок выбирают диапазон строк. Ctrl или ⌘ и щелчок добавляют отдельную строку или исключают её из группы. По числу в заголовке можно проверить размер выбора. Для двух слоёв кнопка перекраски будет называться «2 слоя». Обычный мазок относится к активному слою. Общие операции, например перекраска целиком, учитывают группу. Для групповой правки проверьте видимость и замки всех участников."},{title:"Создайте, скопируйте или объедините",id:"part-4",html:`<ul>
<li><button type="button" data-doc-command="add-layer">Добавить слой</button> удобно перед рисованием вывески, надстроек или мелкого декора.</li>
<li><button type="button" data-doc-command="clone-layer">Дублировать слой</button> создаёт копию на том же месте. Скройте исходный слой для наглядного сравнения.</li>
<li><button type="button" data-doc-command="merge-layer">Объединить слои</button> соединяет выбранный слой с нижним соседом. Если выбраны несколько строк, объединяются участники выбора. Результат получает имя нижнего выбранного слоя.</li>
<li><button type="button" data-doc-command="remove-layer">Удалить слой</button> убирает выбранные слои. В модели должен остаться хотя бы один.</li>
</ul>
<p>При слиянии слоёв через промежуточные строки может оказаться, что сохранить видимый порядок перекрытий невозможно. Если редактор откажет, объедините только соседние слои или пересмотрите группу. Перед крупной перестройкой сохраните <a href="projects.md">копию VBOX</a>.</p>
<p>Слой модели содержит воксели. Слой в режиме <button type="button" data-doc-command="mode-world">Мир</button> объединяет целые <a href="world.md">объекты сцены</a>.</p>
`,text:"Добавить слой удобно перед рисованием вывески, надстроек или мелкого декора. Дублировать слой создаёт копию на том же месте. Скройте исходный слой для наглядного сравнения. Объединить слои соединяет выбранный слой с нижним соседом. Если выбраны несколько строк, объединяются участники выбора. Результат получает имя нижнего выбранного слоя. Удалить слой убирает выбранные слои. В модели должен остаться хотя бы один. При слиянии слоёв через промежуточные строки может оказаться, что сохранить видимый порядок перекрытий невозможно. Если редактор откажет, объедините только соседние слои или пересмотрите группу. Перед крупной перестройкой сохраните копию VBOX . Слой модели содержит воксели. Слой в режиме Мир объединяет целые объекты сцены ."}],minutes:4,recipe:!1},{slug:"palette",section:"Моделирование",title:"Цвет и палитра",lead:`<p>Один и тот же красный цвет может принадлежать краске, стеклу и лампе. В Voxelbox воксель хранит номер ячейки палитры — <strong>индекс</strong>. У каждого индекса свои цвет и материал.</p>
`,paragraphs:[{title:"Повторите цвет или измените его",id:"part-1",html:`<ul>
<li>Чтобы взять цвет детали, выберите инструмент <button type="button" data-doc-command="pick">Пипетка</button> или удерживайте <code>Alt</code> и щёлкните по детали при рисовании. В режиме выделения <code>Alt</code> вычитает область, поэтому сначала вернитесь к рисованию.</li>
<li>Для точного выбора введите номер в поле <button type="button" data-doc-command="index">Индекс</button>. Цвета занимают позиции от 1 до 255. Ноль обозначает пустоту.</li>
<li>Для изменения самого образца дважды щёлкните по ячейке или нажмите на <button type="button" data-doc-command="color-code">код цвета</button>. Можно ввести шесть знаков <button type="button" data-doc-command="hex-field">HEX</button>, настроить RGB либо HSV и нажать <strong>Применить</strong>.</li>
</ul>
<p>Палитра общая для всего проекта. Даже если два индекса выглядят одинаково, изменение одного оставит другой прежним. Изменение индекса, который используют несколько моделей или кадров, отразится на каждом из них.</p>
`,text:"Чтобы взять цвет детали, выберите инструмент Пипетка или удерживайте Alt и щёлкните по детали при рисовании. В режиме выделения Alt вычитает область, поэтому сначала вернитесь к рисованию. Для точного выбора введите номер в поле Индекс . Цвета занимают позиции от 1 до 255. Ноль обозначает пустоту. Для изменения самого образца дважды щёлкните по ячейке или нажмите на код цвета . Можно ввести шесть знаков HEX , настроить RGB либо HSV и нажать Применить . Палитра общая для всего проекта. Даже если два индекса выглядят одинаково, изменение одного оставит другой прежним. Изменение индекса, который используют несколько моделей или кадров, отразится на каждом из них."},{title:"Попробуйте два способа перекраски",id:"part-2",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Маяк</strong>. Активен красный цвет с индексом <code>25</code>.</li>
<li>На вкладке <button type="button" data-doc-command="material-tab">Палитра</button> потяните ползунок <strong>H</strong> под полной сеткой. Одновременно меняются полосы башни, крыша и флаг. H задаёт оттенок, S — насыщенность, V — яркость.</li>
<li>До отпускания нажмите <code>Esc</code>, чтобы вернуть исходный цвет. Если уже отпустили, воспользуйтесь <button type="button" data-doc-command="undo">Отменить</button>.</li>
<li>Теперь назначьте другой индекс только флажку, как в уроке <a href="start.md">Знакомство с редактором</a>. Остальные красные детали сохранят свой вид.</li>
</ol>
`,text:"Откройте Файл → Примеры… → Маяк . Активен красный цвет с индексом 25 . На вкладке Палитра потяните ползунок H под полной сеткой. Одновременно меняются полосы башни, крыша и флаг. H задаёт оттенок, S — насыщенность, V — яркость. До отпускания нажмите Esc , чтобы вернуть исходный цвет. Если уже отпустили, воспользуйтесь Отменить . Теперь назначьте другой индекс только флажку, как в уроке Знакомство с редактором . Остальные красные детали сохранят свой вид."},{title:"Выберите несколько оттенков",id:"part-3",html:`<table>
<thead>
<tr>
<th>Жест на полной сетке</th>
<th>Что произойдёт</th>
</tr>
</thead>
<tbody><tr>
<td><code>Shift</code> и щелчок</td>
<td>Выберется диапазон от исходного индекса</td>
</tr>
<tr>
<td><code>Ctrl</code> или <code>⌘</code> и щелчок</td>
<td>Один образец добавится к группе или выйдет из неё</td>
</tr>
<tr>
<td>Протяжка</td>
<td>Выберется прямоугольник ячеек</td>
</tr>
<tr>
<td><code>Ctrl</code> и перетаскивание</td>
<td>Группа переместится вместе с материалами. Внешний вид моделей сохранится</td>
</tr>
<tr>
<td><code>Ctrl+Shift</code> и перетаскивание</td>
<td>В новые позиции запишутся копии цветов и материалов</td>
</tr>
</tbody></table>
<p>Откройте <button type="button" data-doc-command="pal-tune">Настройка цветов</button> рядом с заголовком палитры. Коррекция HSV или RGB позволяет осветлить всю группу, сохранив различия между оттенками. Проверяйте результат на модели, затем нажмите <button type="button" data-doc-command="pal-apply">Применить</button>.</p>
<p>Чтобы получить плавный переход, выберите подряд хотя бы три индекса и нажмите <button type="button" data-doc-command="pal-gradient">Градиент по крайним цветам</button>. Концы диапазона сохранятся. Перед этим убедитесь, что промежуточные образцы можно заменить.</p>
<blockquote>
<p>Команда <button type="button" data-doc-command="pal-sort">Сортировать</button> при одном выбранном индексе меняет порядок всей палитры. Для перестановки части ряда сначала выделите несколько цветов.</p>
</blockquote>
`,text:"Жест на полной сетке Что произойдёт Shift и щелчок Выберется диапазон от исходного индекса Ctrl или ⌘ и щелчок Один образец добавится к группе или выйдет из неё Протяжка Выберется прямоугольник ячеек Ctrl и перетаскивание Группа переместится вместе с материалами. Внешний вид моделей сохранится Ctrl+Shift и перетаскивание В новые позиции запишутся копии цветов и материалов Откройте Настройка цветов рядом с заголовком палитры. Коррекция HSV или RGB позволяет осветлить всю группу, сохранив различия между оттенками. Проверяйте результат на модели, затем нажмите Применить . Чтобы получить плавный переход, выберите подряд хотя бы три индекса и нажмите Градиент по крайним цветам . Концы диапазона сохранятся. Перед этим убедитесь, что промежуточные образцы можно заменить. Команда Сортировать при одном выбранном индексе меняет порядок всей палитры. Для перестановки части ряда сначала выделите несколько цветов."},{title:"От палитры к выделению",id:"part-4",html:`<p>Откройте <button type="button" data-doc-command="pal-more">Меню палитры</button> кнопкой <strong>…</strong>. Команда <button type="button" data-doc-command="pal-select">Выделить воксели по цветам</button> создаёт маску на активном слое по выбранным индексам. Обратная команда <button type="button" data-doc-command="pal-flag">Выбрать цвета выделения</button> находит образцы, которыми окрашена уже выделенная деталь.</p>
<p>Чтобы назвать ряды, откройте <button type="button" data-doc-command="pal-notes-button">Заметки к рядам</button>. Для переноса палитры целиком откройте <button type="button" data-doc-command="pal-files-button">Импорт и экспорт</button>. Установите <button type="button" data-doc-command="pal-format">Формат палитры</button> → <strong>JSON</strong> и нажмите <button type="button" data-doc-command="pal-export">Сохранить палитру…</button>. Форматы TXT и PNG переносят цвета. Для свойств поверхности см. <a href="materials.md">Материалы</a>.</p>
`,text:"Откройте Меню палитры кнопкой … . Команда Выделить воксели по цветам создаёт маску на активном слое по выбранным индексам. Обратная команда Выбрать цвета выделения находит образцы, которыми окрашена уже выделенная деталь. Чтобы назвать ряды, откройте Заметки к рядам . Для переноса палитры целиком откройте Импорт и экспорт . Установите Формат палитры → JSON и нажмите Сохранить палитру… . Форматы TXT и PNG переносят цвета. Для свойств поверхности см. Материалы ."}],minutes:4,recipe:!1},{slug:"selection",section:"Моделирование",title:"Выделение и маски",lead:`<p>Сначала решите, по чему искать деталь. Для флага удобен связный цвет, для крыши — рамка с ограничением высоты, для всех фонарей одного цвета — выбор по индексу.</p>
`,paragraphs:[{title:"Выберите подходящий способ",id:"part-1",html:`<p>Перейдите в <button type="button" data-doc-command="mode-model">Модель</button>, выберите слой и нажмите <button type="button" data-doc-command="select">Выделить</button>. У выделения есть границы и число занятых ячеек. Размер прямоугольника и количество вокселей в нём могут различаться.</p>
<table>
<thead>
<tr>
<th>Способ</th>
<th>Как задать область</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="select-box">Объём</button></td>
<td>Щёлкните два противоположных угла. Можно протянуть прямоугольник и затем уточнить <button type="button" data-doc-command="z0">От Z</button> и <button type="button" data-doc-command="z1">до Z</button></td>
</tr>
<tr>
<td><button type="button" data-doc-command="select-marquee">Рамка</button></td>
<td>Обведите прямоугольник на экране. Захват пройдёт сквозь всю глубину</td>
</tr>
<tr>
<td><button type="button" data-doc-command="select-lasso">Лассо</button></td>
<td>Нарисуйте произвольный контур вокруг детали. В глубине тоже могут оказаться выбранные воксели</td>
</tr>
<tr>
<td><button type="button" data-doc-command="select-brush">Кисть</button></td>
<td>Проведите следом кисти. Форму и радиус можно менять</td>
</tr>
<tr>
<td><button type="button" data-doc-command="connected">Связные</button></td>
<td>Щёлкните по части, соединённой с соседними вокселями</td>
</tr>
<tr>
<td><button type="button" data-doc-command="select-color">По цвету</button></td>
<td>Щёлкните по цвету. На активном слое выберутся воксели с тем же индексом, в том числе на расстоянии</td>
</tr>
</tbody></table>
<p>Для режима «Связные» включите <button type="button" data-doc-command="same-color">Учитывать цвет</button>, если выбор должен остановиться на границе краски. Параметр <button type="button" data-doc-command="diagonal">По диагонали</button> позволяет перейти через касание углами. Чтобы проверить рамку или лассо, поверните камеру после выделения и посмотрите на дальнюю сторону.</p>
`,text:"Перейдите в Модель , выберите слой и нажмите Выделить . У выделения есть границы и число занятых ячеек. Размер прямоугольника и количество вокселей в нём могут различаться. Способ Как задать область Объём Щёлкните два противоположных угла. Можно протянуть прямоугольник и затем уточнить От Z и до Z Рамка Обведите прямоугольник на экране. Захват пройдёт сквозь всю глубину Лассо Нарисуйте произвольный контур вокруг детали. В глубине тоже могут оказаться выбранные воксели Кисть Проведите следом кисти. Форму и радиус можно менять Связные Щёлкните по части, соединённой с соседними вокселями По цвету Щёлкните по цвету. На активном слое выберутся воксели с тем же индексом, в том числе на расстоянии Для режима «Связные» включите Учитывать цвет , если выбор должен остановиться на границе краски. Параметр По диагонали позволяет перейти через касание углами. Чтобы проверить рамку или лассо, поверните камеру после выделения и посмотрите на дальнюю сторону."},{title:"Соберите сложную маску",id:"part-2",html:`<p>Маской называют набор ячеек, с которыми можно работать. Например, можно выбрать два окна без стены между ними.</p>
<ol>
<li>Выделите первое окно. Для второго удерживайте <code>Shift</code> и повторите выделение.</li>
<li>Чтобы убрать лишнюю часть, обведите её с <code>Alt</code> или <code>Shift+Alt</code>.</li>
<li>Если нужна лишь общая часть двух областей, выберите кнопку <strong>Пересечение</strong> и проведите новое выделение.</li>
<li>Кнопки <strong>Расширить</strong> и <strong>Сузить</strong> сдвигают границу на одну ячейку. <strong>Инверсия</strong> меняет выбор на противоположный среди занятых ячеек слоя.</li>
</ol>
<p>После сложения или вычитания форма может стать произвольной. Поля диапазона Z доступны у прямоугольного объёма. Если они пропали, задайте новый <strong>Объём</strong> и сначала уточните высоту.</p>
`,text:"Маской называют набор ячеек, с которыми можно работать. Например, можно выбрать два окна без стены между ними. Выделите первое окно. Для второго удерживайте Shift и повторите выделение. Чтобы убрать лишнюю часть, обведите её с Alt или Shift+Alt . Если нужна лишь общая часть двух областей, выберите кнопку Пересечение и проведите новое выделение. Кнопки Расширить и Сузить сдвигают границу на одну ячейку. Инверсия меняет выбор на противоположный среди занятых ячеек слоя. После сложения или вычитания форма может стать произвольной. Поля диапазона Z доступны у прямоугольного объёма. Если они пропали, задайте новый Объём и сначала уточните высоту."},{title:"Ограничьте мазок",id:"part-3",html:`<p>С готовым выделением вернитесь к <button type="button" data-doc-command="add">Добавить</button>, <button type="button" data-doc-command="erase">Стереть</button> или <button type="button" data-doc-command="paint">Покрасить</button>. В строке <button type="button" data-doc-command="mask">Маска</button> выберите режим.</p>
<ul>
<li><strong>В выделении</strong> ограничивает кисть выбранными ячейками.</li>
<li><strong>Снаружи</strong> защищает выделенное и разрешает правки вокруг.</li>
<li><strong>Не учитывать</strong> временно разрешает работу по всему слою.</li>
</ul>
<p>Чтобы добавить геометрию в воздухе, включите в объём пустое место. Если выбраны только занятые ячейки, при включённой маске кисти может не хватить места, чтобы поставить следующий воксель.</p>
`,text:"С готовым выделением вернитесь к Добавить , Стереть или Покрасить . В строке Маска выберите режим. В выделении ограничивает кисть выбранными ячейками. Снаружи защищает выделенное и разрешает правки вокруг. Не учитывать временно разрешает работу по всему слою. Чтобы добавить геометрию в воздухе, включите в объём пустое место. Если выбраны только занятые ячейки, при включённой маске кисти может не хватить места, чтобы поставить следующий воксель."},{title:"Перекрасьте часть или скопируйте её",id:"part-4",html:`<p><button type="button" data-doc-command="select-paint">Покрасить</button> на полосе под сценой меняет цвет уже существующих вокселей. <strong>Заполнить</strong> в панели выделения занимает также доступные пустые позиции области. <button type="button" data-doc-command="paint-layer">Весь слой</button> относится ко всему выбранному слою.</p>
<p>Для копирования нажмите <code>Ctrl+C</code>, выберите целевой слой и нажмите <code>Ctrl+V</code>. Передвигайте вставку на холсте или задайте координаты её угла. <code>Enter</code> применяет результат, <code>Esc</code> отменяет вставку.</p>
<p>Для снятия готовой маски нажмите крестик <button type="button" data-doc-command="select-clear">Снять выделение</button> на полосе под сценой. Далее можно попробовать <a href="transform.md">перемещение и поворот</a>.</p>
`,text:"Покрасить на полосе под сценой меняет цвет уже существующих вокселей. Заполнить в панели выделения занимает также доступные пустые позиции области. Весь слой относится ко всему выбранному слою. Для копирования нажмите Ctrl+C , выберите целевой слой и нажмите Ctrl+V . Передвигайте вставку на холсте или задайте координаты её угла. Enter применяет результат, Esc отменяет вставку. Для снятия готовой маски нажмите крестик Снять выделение на полосе под сценой. Далее можно попробовать перемещение и поворот ."}],minutes:4,recipe:!1},{slug:"transform",section:"Моделирование",title:"Перемещение и поворот",lead:`<p>Поднимите грузовой челнок над верфью и оставьте док на месте. Для точного перемещения достаточно указать, на сколько ячеек изменить высоту.</p>
`,paragraphs:[{title:"Поднимите челнок на 12 ячеек",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Орбитальная верфь</strong>. Убедитесь, что активен слой <strong>Грузовой челнок</strong>.</li>
<li>Под списком слоёв нажмите <button type="button" data-doc-command="select-layer">Выделить воксели активного слоя</button>. Для целого корабля панель покажет <strong>61 × 70 × 31</strong> и <strong>43 672 вокселя</strong>.</li>
<li>На полосе под сценой нажмите <button type="button" data-doc-command="select-move">Сдвинуть выделение</button>. В списке <button type="button" data-doc-command="transform-kind">Способ преобразования</button> выберите <strong>Сдвиг</strong>. Укажите X <code>0</code>, Y <code>0</code>, Z <code>12</code>.</li>
<li>Поверните вид правой кнопкой. Между кораблём и площадкой должен появиться зазор.</li>
<li>Нажмите <button type="button" data-doc-command="transform-commit">Готово</button>. После подтверждения кнопка <button type="button" data-doc-command="undo">Отменить</button> вернёт корабль на площадку.</li>
</ol>
<p>При сдвиге указывается разница относительно исходного места. Для абсолютной позиции выберите <button type="button" data-doc-command="select">Выделить</button> и нажмите <strong>Задать позицию</strong> под параметрами выделения. В этом режиме три числа задают нижний угол рамки фрагмента в координатах модели.</p>
`,text:"Откройте Файл → Примеры… → Общий план → Орбитальная верфь . Убедитесь, что активен слой Грузовой челнок . Под списком слоёв нажмите Выделить воксели активного слоя . Для целого корабля панель покажет 61 × 70 × 31 и 43 672 вокселя . На полосе под сценой нажмите Сдвинуть выделение . В списке Способ преобразования выберите Сдвиг . Укажите X 0 , Y 0 , Z 12 . Поверните вид правой кнопкой. Между кораблём и площадкой должен появиться зазор. Нажмите Готово . После подтверждения кнопка Отменить вернёт корабль на площадку. При сдвиге указывается разница относительно исходного места. Для абсолютной позиции выберите Выделить и нажмите Задать позицию под параметрами выделения. В этом режиме три числа задают нижний угол рамки фрагмента в координатах модели."},{title:"Перемещение мышью",id:"part-2",html:`<ul>
<li>Потяните за выбранные воксели с <code>Ctrl</code> или <code>⌘</code>. Сдвиг ограничится одной из осей плоскости, по которой начался жест.</li>
<li>Добавьте <code>Shift</code> для свободного движения по двум осям плоскости.</li>
<li>Удерживайте <code>Ctrl+Shift+Alt</code>, чтобы двигать фрагмент перпендикулярно нажатой грани.</li>
</ul>
<p>При таком перетаскивании отпускание кнопки применяет сдвиг. Если хотите сначала осмотреть результат и внести поправки, выберите <button type="button" data-doc-command="panel-edit">Правка</button> → <button type="button" data-doc-command="manipulate">Преобразовать на сцене</button>.</p>
`,text:"Потяните за выбранные воксели с Ctrl или ⌘ . Сдвиг ограничится одной из осей плоскости, по которой начался жест. Добавьте Shift для свободного движения по двум осям плоскости. Удерживайте Ctrl+Shift+Alt , чтобы двигать фрагмент перпендикулярно нажатой грани. При таком перетаскивании отпускание кнопки применяет сдвиг. Если хотите сначала осмотреть результат и внести поправки, выберите Правка → Преобразовать на сцене ."},{title:"Поворот",id:"part-3",html:`<p>В манипуляторе выберите <strong>Угол, °</strong>. Цветные дуги вращают фрагмент вокруг осей модели. Внешнее кольцо поворачивает его в плоскости экрана. Свободная часть внутри кольца работает как шар, который можно вращать в любом направлении.</p>
<p>Удерживайте <code>Shift</code> для шага 5° или <code>Shift+Alt</code> для шага 15°. Для точного четвертьоборота можно ввести <code>90</code> в поле нужной оси. При произвольном угле тонкие диагональные детали могут измениться из-за округления до целых ячеек. Проверьте их до подтверждения.</p>
`,text:"В манипуляторе выберите Угол, ° . Цветные дуги вращают фрагмент вокруг осей модели. Внешнее кольцо поворачивает его в плоскости экрана. Свободная часть внутри кольца работает как шар, который можно вращать в любом направлении. Удерживайте Shift для шага 5° или Shift+Alt для шага 15°. Для точного четвертьоборота можно ввести 90 в поле нужной оси. При произвольном угле тонкие диагональные детали могут измениться из-за округления до целых ячеек. Проверьте их до подтверждения."},{title:"Другие режимы панели",id:"part-4",html:`<table>
<thead>
<tr>
<th>Режим</th>
<th>Для чего он нужен</th>
</tr>
</thead>
<tbody><tr>
<td>Размер</td>
<td>Изменить габариты самой детали по X, Y и Z</td>
</tr>
<tr>
<td>Повтор</td>
<td>Разместить целое число копий по каждой оси, при желании с промежутками</td>
</tr>
<tr>
<td>Узор</td>
<td>Заполнить рамку повторяющимся фрагментом. Последняя копия может обрезаться по краю</td>
</tr>
<tr>
<td>Цикл</td>
<td>Сдвинуть содержимое так, чтобы ушедшая за край часть появилась на противоположной стороне</td>
</tr>
<tr>
<td>Скос, %</td>
<td>Наклонить форму послойным сдвигом</td>
</tr>
<tr>
<td>Границы</td>
<td>Изменить размер рабочей сетки для всех слоёв модели</td>
</tr>
</tbody></table>
<p>В <strong>Узоре</strong> и <strong>Границах</strong> наконечник стрелки перемещает рамку, стержень меняет её размер. Строка <button type="button" data-doc-command="transform-origin">Начало</button> задаёт положение рамки. В <strong>Узоре</strong> можно отдельно включить <button type="button" data-doc-command="transform-mirrors">зеркало</button> для чередования копий.</p>
<blockquote>
<p>Обрезка сетки в режиме «Границы» действует на все слои. Перед уменьшением проверьте скрытые детали и сохраните копию проекта.</p>
</blockquote>
`,text:"Режим Для чего он нужен Размер Изменить габариты самой детали по X, Y и Z Повтор Разместить целое число копий по каждой оси, при желании с промежутками Узор Заполнить рамку повторяющимся фрагментом. Последняя копия может обрезаться по краю Цикл Сдвинуть содержимое так, чтобы ушедшая за край часть появилась на противоположной стороне Скос, % Наклонить форму послойным сдвигом Границы Изменить размер рабочей сетки для всех слоёв модели В Узоре и Границах наконечник стрелки перемещает рамку, стержень меняет её размер. Строка Начало задаёт положение рамки. В Узоре можно отдельно включить зеркало для чередования копий. Обрезка сетки в режиме «Границы» действует на все слои. Перед уменьшением проверьте скрытые детали и сохраните копию проекта."},{title:"Если результат нельзя применить",id:"part-5",html:`<p>Проверьте, не вышел ли фрагмент за край модели. Уменьшите сдвиг или нажмите <code>Esc</code> и расширьте сетку через <strong>Правка</strong> → <button type="button" data-doc-command="dimension-toggle">Размер</button>. Пока открыт черновик, <code>Ctrl+Z</code> отменяет предыдущую правку черновика. <code>Esc</code> отбрасывает все его изменения.</p>
<p>Для перемещения целого здания среди других зданий удобнее режим <a href="world.md">Мир</a>.</p>
`,text:"Проверьте, не вышел ли фрагмент за край модели. Уменьшите сдвиг или нажмите Esc и расширьте сетку через Правка → Размер . Пока открыт черновик, Ctrl+Z отменяет предыдущую правку черновика. Esc отбрасывает все его изменения. Для перемещения целого здания среди других зданий удобнее режим Мир ."}],minutes:4,recipe:!1},{slug:"world",section:"Мир и анимация",title:"Объекты и группы",lead:`<p>В режиме «Мир» можно собрать улицу из повторяющихся домов, расставить фонари и двигать лодку, сохранив её форму. Здесь вы выбираете целые объекты. Отдельные воксели редактируются в режиме «Модель».</p>
`,paragraphs:[{title:"Как устроена сцена",id:"part-1",html:`<p><strong>Модель</strong> хранит геометрию и слои вокселей. <strong>Объект</strong> задаёт положение модели в сцене, поворот, имя и видимость. У одной модели может быть несколько связанных экземпляров. <strong>Группа</strong> объединяет объекты для совместного перемещения. <strong>Слой сцены</strong> позволяет одновременно показать или скрыть, например, все деревья.</p>
<p>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Бухта</strong>. В дереве объектов выделите «Парусник». Нажмите <button type="button" data-doc-command="enter-model">В модель</button>, чтобы увидеть его слои. Вернитесь в <button type="button" data-doc-command="mode-world">Мир</button> кнопкой вверху. Нажатие <code>Tab</code> при фокусе на холсте тоже переключает режимы. Для выбранной группы оно открывает её содержимое. <code>Shift+Tab</code> выводит на уровень выше.</p>
`,text:"Модель хранит геометрию и слои вокселей. Объект задаёт положение модели в сцене, поворот, имя и видимость. У одной модели может быть несколько связанных экземпляров. Группа объединяет объекты для совместного перемещения. Слой сцены позволяет одновременно показать или скрыть, например, все деревья. Откройте Файл → Примеры… → Бухта . В дереве объектов выделите «Парусник». Нажмите В модель , чтобы увидеть его слои. Вернитесь в Мир кнопкой вверху. Нажатие Tab при фокусе на холсте тоже переключает режимы. Для выбранной группы оно открывает её содержимое. Shift+Tab выводит на уровень выше."},{title:"Сделайте два маяка с общей геометрией",id:"part-2",html:`<ol>
<li>Откройте пример <strong>Маяк</strong> и переключитесь в <strong>Мир</strong>. Выберите маяк в дереве.</li>
<li>В разделе <strong>Свойства</strong> нажмите <button type="button" data-doc-command="link-object">Связанный экземпляр</button>. Разведите объекты, потянув за стрелку X у нового экземпляра. Если второй маяк вышел из кадра, нажмите <button type="button" data-doc-command="fit">Вписать модель</button>.</li>
<li>Откройте один маяк двойным щелчком или кнопкой <strong>В модель</strong>. На слое «Огонь и галерея» добавьте воксель к красному флагу.</li>
<li>Вернитесь в <strong>Мир</strong>. Флаги изменились у обоих экземпляров, хотя сами объекты занимают разные места.</li>
<li>Чтобы дальше изменять только второй маяк, выделите его и выберите <button type="button" data-doc-command="object-structure">Иерархия и буфер обмена</button> → <button type="button" data-doc-command="unlink">Отвязать</button>.</li>
</ol>
<p>Для двух разных зданий с одинаковой начальной формой сразу нажмите <button type="button" data-doc-command="clone-object">Независимая копия</button>. Палитра и материалы у всех объектов проекта общие, даже после отвязки. Если цвет должен поменяться только у одного здания, покрасьте его другим индексом.</p>
`,text:"Откройте пример Маяк и переключитесь в Мир . Выберите маяк в дереве. В разделе Свойства нажмите Связанный экземпляр . Разведите объекты, потянув за стрелку X у нового экземпляра. Если второй маяк вышел из кадра, нажмите Вписать модель . Откройте один маяк двойным щелчком или кнопкой В модель . На слое «Огонь и галерея» добавьте воксель к красному флагу. Вернитесь в Мир . Флаги изменились у обоих экземпляров, хотя сами объекты занимают разные места. Чтобы дальше изменять только второй маяк, выделите его и выберите Иерархия и буфер обмена → Отвязать . Для двух разных зданий с одинаковой начальной формой сразу нажмите Независимая копия . Палитра и материалы у всех объектов проекта общие, даже после отвязки. Если цвет должен поменяться только у одного здания, покрасьте его другим индексом."},{title:"Как расположить объекты",id:"part-3",html:`<table>
<thead>
<tr>
<th>Инструмент</th>
<th>Действие</th>
</tr>
</thead>
<tbody><tr>
<td>Сдвиг</td>
<td>Тяните ось. Точные координаты можно задать в полях <button type="button" data-doc-command="world-xyz">Положение</button>. Кнопка <button type="button" data-doc-command="object-ground">На пол</button> ставит основание на Z = 0</td>
</tr>
<tr>
<td>Рамка (<code>M</code>)</td>
<td>Обведите центры нужных объектов на текущем уровне. <code>Shift</code> добавляет, <code>Shift+Alt</code> исключает</td>
</tr>
<tr>
<td>Повтор (<code>N</code>)</td>
<td>Круг меняет <button type="button" data-doc-command="array-count">число дополнительных копий</button>, квадрат — <button type="button" data-doc-command="array-gap">интервал</button>. <code>Shift</code> включает повтор в обе стороны. Подтвердите клавишей <code>Enter</code></td>
</tr>
<tr>
<td>Штамп (<code>P</code>)</td>
<td>В списке <button type="button" data-doc-command="stamp-source">Образец для мира</button> выберите штамп и укажите поверхность или пол</td>
</tr>
</tbody></table>
<p>В стандартном профиле Voxelbox <code>Shift</code> при перетаскивании создаёт связанную копию. В профиле MagicaVoxel сдвигайте за ось, а <code>Ctrl</code> с перетаскиванием ставит объект на поверхность. Поведение можно настроить через <button type="button" data-doc-command="view-settings">Настройки камеры</button> → <button type="button" data-doc-command="view-controls-tab">Управление</button> → <strong>Управление объектами</strong>.</p>
`,text:"Инструмент Действие Сдвиг Тяните ось. Точные координаты можно задать в полях Положение . Кнопка На пол ставит основание на Z = 0 Рамка ( M ) Обведите центры нужных объектов на текущем уровне. Shift добавляет, Shift+Alt исключает Повтор ( N ) Круг меняет число дополнительных копий , квадрат — интервал . Shift включает повтор в обе стороны. Подтвердите клавишей Enter Штамп ( P ) В списке Образец для мира выберите штамп и укажите поверхность или пол В стандартном профиле Voxelbox Shift при перетаскивании создаёт связанную копию. В профиле MagicaVoxel сдвигайте за ось, а Ctrl с перетаскиванием ставит объект на поверхность. Поведение можно настроить через Настройки камеры → Управление → Управление объектами ."},{title:"Группы, слои и пересечения",id:"part-4",html:`<p>Выберите объекты и нажмите <button type="button" data-doc-command="group">Сгруппировать</button>. Для обратного действия нажмите <button type="button" data-doc-command="ungroup">Разгруппировать</button>. У связанных групп есть два уровня связи. <button type="button" data-doc-command="unlink-group">Отделить состав группы</button> позволяет менять состав этой группы отдельно. <strong>Отвязать</strong> отделяет также вложенные модели.</p>
<p>На вкладке <strong>Слои</strong> выберите строку и нажмите <button type="button" data-doc-command="move-to-layer">На этот слой</button>, чтобы перенести туда выбранные объекты. Цветная метка помогает найти слой в списке. Кнопка <button type="button" data-doc-command="paint-world-layer">Перекрасить слой</button> меняет сами воксели.</p>
<p>В разделе <button type="button" data-doc-command="world-boolean">Булевы операции</button> выберите действие. Кнопка <button type="button" data-doc-command="bool-union">Объединить</button> соединяет объекты, <button type="button" data-doc-command="bool-subtract">Вычесть</button> убирает один объём из другого, <button type="button" data-doc-command="bool-intersect">Пересечение</button> оставляет общую часть. Для вычитания проверьте, какой объект указан как <button type="button" data-doc-command="bool-base">Основа</button>. Включите <button type="button" data-doc-command="keep-operands">Оставить операнды</button>, если хотите сохранить форму, которой вырезаете отверстие.</p>
<p>Посмотрите, как повторяющиеся объекты устроены в <a href="worlds.md">больших мирах</a>. Дальше попробуйте <a href="animation.md">анимацию положения</a> или <a href="orbit.md">облёт всей сцены</a>.</p>
<p>Посмотрите, как работают связанные экземпляры на примере двух экспрессов в уроке <a href="worlds.md">Большие миры 1024³</a>.</p>
`,text:"Выберите объекты и нажмите Сгруппировать . Для обратного действия нажмите Разгруппировать . У связанных групп есть два уровня связи. Отделить состав группы позволяет менять состав этой группы отдельно. Отвязать отделяет также вложенные модели. На вкладке Слои выберите строку и нажмите На этот слой , чтобы перенести туда выбранные объекты. Цветная метка помогает найти слой в списке. Кнопка Перекрасить слой меняет сами воксели. В разделе Булевы операции выберите действие. Кнопка Объединить соединяет объекты, Вычесть убирает один объём из другого, Пересечение оставляет общую часть. Для вычитания проверьте, какой объект указан как Основа . Включите Оставить операнды , если хотите сохранить форму, которой вырезаете отверстие. Посмотрите, как повторяющиеся объекты устроены в больших мирах . Дальше попробуйте анимацию положения или облёт всей сцены . Посмотрите, как работают связанные экземпляры на примере двух экспрессов в уроке Большие миры 1024³ ."}],minutes:4,recipe:!1},{slug:"worlds",section:"Мир и анимация",title:"Большие миры 1024³",lead:`<p>Спуститесь от куполов дворца к мосту, затем снимите встречу двух экспрессов на эстакаде. В каждом проекте есть четыре точки съёмки. Можно менять объекты, редактировать воксели и возвращаться к исходному ракурсу.</p>
`,paragraphs:[{title:"Выберите точку съёмки",id:"part-1",html:`<p>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button>. В верхней строке находятся <strong>Цитадель облаков</strong> и <strong>Неоновый меридиан</strong>. Переключатель <strong>Общий план / Крупный план</strong> меняет обложки и начальную камеру.</p>
<p>В режиме <button type="button" data-doc-command="mode-world">Мир</button> откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button> над холстом. В разделе <strong>Камера → Ракурсы</strong> выберите <button type="button" data-doc-command="slot">ячейку</button> и нажмите <button type="button" data-doc-command="load-view">Вернуть</button>.</p>
<table>
<thead>
<tr>
<th>Ячейка</th>
<th>Цитадель облаков</th>
<th>Неоновый меридиан</th>
</tr>
</thead>
<tbody><tr>
<td>Вид 1</td>
<td>Острова и водопады</td>
<td>Город с высоты</td>
</tr>
<tr>
<td>Вид 2</td>
<td>Дворец и сады</td>
<td>Вокзал и экспрессы</td>
</tr>
<tr>
<td>Вид 3</td>
<td>Мост у воды</td>
<td>Вверх от канала</td>
</tr>
<tr>
<td>Вид 4</td>
<td>Воздушная почта</td>
<td>Дирижабль у башни</td>
</tr>
</tbody></table>
<p>Первые два вида используют ортографию, последние два — перспективу. Чтобы сохранить свой вариант, выберите <strong>Вид 5</strong> и нажмите <button type="button" data-doc-command="save-view">Сохранить</button>. Клавиша <code>8</code> возвращает записанный ракурс выбранной ячейки.</p>
`,text:"Откройте Файл → Примеры… . В верхней строке находятся Цитадель облаков и Неоновый меридиан . Переключатель Общий план / Крупный план меняет обложки и начальную камеру. В режиме Мир откройте Настройки камеры над холстом. В разделе Камера → Ракурсы выберите ячейку и нажмите Вернуть . Ячейка Цитадель облаков Неоновый меридиан Вид 1 Острова и водопады Город с высоты Вид 2 Дворец и сады Вокзал и экспрессы Вид 3 Мост у воды Вверх от канала Вид 4 Воздушная почта Дирижабль у башни Первые два вида используют ортографию, последние два — перспективу. Чтобы сохранить свой вариант, выберите Вид 5 и нажмите Сохранить . Клавиша 8 возвращает записанный ракурс выбранной ячейки."},{title:"Откройте вид на мост",id:"part-2",html:`<ol>
<li>В «Цитадели облаков» верните <strong>Вид 3</strong>. Закройте настройки камеры и приблизьте арку моста колесом мыши.</li>
<li>В <button type="button" data-doc-command="panel-layers">слоях сцены</button> выключите глаз у <strong>Облака</strong>. Теперь можно рассмотреть скалы за облаками. Верните видимость или отмените действие.</li>
<li>Выберите <strong>Вид 4</strong> и нажмите <strong>Вернуть</strong>. В дереве найдите группу <strong>Воздушная почта</strong> и её дирижабль. Выберите сам объект и нажмите <button type="button" data-doc-command="enter-model">В модель</button>.</li>
<li>Приблизьте гондолу, выберите другой цвет палитры и перекрасьте несколько вокселей. Вернитесь в <strong>Мир</strong> и восстановите ракурс. Сохраните результат через <button type="button" data-doc-command="save-as">Файл → Сохранить как…</button>.</li>
</ol>
`,text:"В «Цитадели облаков» верните Вид 3 . Закройте настройки камеры и приблизьте арку моста колесом мыши. В слоях сцены выключите глаз у Облака . Теперь можно рассмотреть скалы за облаками. Верните видимость или отмените действие. Выберите Вид 4 и нажмите Вернуть . В дереве найдите группу Воздушная почта и её дирижабль. Выберите сам объект и нажмите В модель . Приблизьте гондолу, выберите другой цвет палитры и перекрасьте несколько вокселей. Вернитесь в Мир и восстановите ракурс. Сохраните результат через Файл → Сохранить как… ."},{title:"Снимите два экспресса",id:"part-3",html:`<ol>
<li>Откройте <strong>Неоновый меридиан</strong> с крупного плана. Включите <button type="button" data-doc-command="file-timeline">Вид → Шкала времени</button>. В начале сцены поезда идут навстречу друг другу.</li>
<li>Нажмите <code>Shift+Пробел</code> для воспроизведения. Остановитесь теми же клавишами. Перейдите к <button type="button" data-doc-command="frame-current">кадру</button> <code>0</code>, затем к <code>12</code> и сравните положение двух составов. На четвёртом ракурсе видно, как вдоль башни движется дирижабль.</li>
<li>Верните <strong>Вид 2</strong>. В <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button> задайте <strong>Ключевые кадры</strong>, <strong>Модель или мир</strong>, <strong>Стандарт · 4:3</strong>, <strong>24 кадр/с</strong>, первый кадр <code>0</code>, последний <code>239</code>. Выберите MP4 или WebM и нажмите <strong>Экспортировать</strong>.</li>
<li>Проверьте десятисекундную петлю. В ней 240 кадров. Для пробы рендера со светом и отражениями сначала выберите короткий диапазон, например 0–11, и <strong>Трассировка путей</strong>. Пересчёт большой движущейся сцены требует больше времени.</li>
</ol>
<p>«Восточный экспресс» и «Западный экспресс» используют одну модель. Если покрасить крышу первого, изменится и второй. Для независимой покраски сначала выделите один состав и выберите <button type="button" data-doc-command="object-structure">Иерархия и буфер обмена</button> → <button type="button" data-doc-command="unlink">Отвязать</button>. Положение каждого поезда задают его собственные <a href="animation.md">ключевые кадры</a>.</p>
`,text:"Откройте Неоновый меридиан с крупного плана. Включите Вид → Шкала времени . В начале сцены поезда идут навстречу друг другу. Нажмите Shift+Пробел для воспроизведения. Остановитесь теми же клавишами. Перейдите к кадру 0 , затем к 12 и сравните положение двух составов. На четвёртом ракурсе видно, как вдоль башни движется дирижабль. Верните Вид 2 . В Экспорт → Видео и анимация… задайте Ключевые кадры , Модель или мир , Стандарт · 4:3 , 24 кадр/с , первый кадр 0 , последний 239 . Выберите MP4 или WebM и нажмите Экспортировать . Проверьте десятисекундную петлю. В ней 240 кадров. Для пробы рендера со светом и отражениями сначала выберите короткий диапазон, например 0–11, и Трассировка путей . Пересчёт большой движущейся сцены требует больше времени. «Восточный экспресс» и «Западный экспресс» используют одну модель. Если покрасить крышу первого, изменится и второй. Для независимой покраски сначала выделите один состав и выберите Иерархия и буфер обмена → Отвязать . Положение каждого поезда задают его собственные ключевые кадры ."},{title:"Что означает 1024³",id:"part-4",html:`<p>Размер по каждой оси равен 1024 вокселям. Внутри этого пространства больше миллиарда возможных позиций, в том числе воздух между островами и домами. Геометрия занимает только часть из них.</p>
<table>
<thead>
<tr>
<th>Сцена</th>
<th align="right">Занятые ячейки на кадре 0</th>
<th align="right">Объекты</th>
<th align="right">Исходные модели</th>
</tr>
</thead>
<tbody><tr>
<td>Цитадель облаков</td>
<td align="right">35 700 502</td>
<td align="right">348</td>
<td align="right">43</td>
</tr>
<tr>
<td>Неоновый меридиан</td>
<td align="right">44 866 117</td>
<td align="right">587</td>
<td align="right">40</td>
</tr>
</tbody></table>
<p>На обложке каждая занятая позиция учтена один раз. Счётчик внизу редактора складывает воксели всех видимых объектов. Если объекты пересекаются, второе число может быть больше. Работайте с отдельными <a href="world.md">моделями и группами</a>, чтобы сохранить возможность менять повторяющиеся детали сразу во всём мире.</p>
<blockquote>
<p>Для движения камеры и работы с объектами используйте <strong>Мир</strong>. Для чистового кадра перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. Если видеокарта не вмещает данные всей сцены, скройте дальние слои. Уменьшение размера изображения ускоряет расчёт кадра, но сохраняет объём геометрии.</p>
</blockquote>
<p>Продолжите работу с этой сценой в уроке <a href="trains.md">Встреча экспрессов</a>. Вторая задача для «Цитадели» — снять <a href="relief.md">архитектурный макет</a> в одном материале.</p>
`,text:"Размер по каждой оси равен 1024 вокселям. Внутри этого пространства больше миллиарда возможных позиций, в том числе воздух между островами и домами. Геометрия занимает только часть из них. Сцена Занятые ячейки на кадре 0 Объекты Исходные модели Цитадель облаков 35 700 502 348 43 Неоновый меридиан 44 866 117 587 40 На обложке каждая занятая позиция учтена один раз. Счётчик внизу редактора складывает воксели всех видимых объектов. Если объекты пересекаются, второе число может быть больше. Работайте с отдельными моделями и группами , чтобы сохранить возможность менять повторяющиеся детали сразу во всём мире. Для движения камеры и работы с объектами используйте Мир . Для чистового кадра перейдите в Рендер . Если видеокарта не вмещает данные всей сцены, скройте дальние слои. Уменьшение размера изображения ускоряет расчёт кадра, но сохраняет объём геометрии. Продолжите работу с этой сценой в уроке Встреча экспрессов . Вторая задача для «Цитадели» — снять архитектурный макет в одном материале."}],minutes:5,recipe:!1},{slug:"animation",section:"Мир и анимация",title:"Анимация по ключам",lead:`<p>Запишите три положения орбитальной верфи. В начале она будет висеть на исходной высоте, в середине поднимется на 24 ячейки, затем плавно опустится.</p>
`,paragraphs:[{title:"Два вида ключей",id:"part-1",html:`<p>Откройте <button type="button" data-doc-command="file-timeline">Вид → Шкала времени</button> или нажмите значок киноплёнки <button type="button" data-doc-command="timeline-toggle">Шкала времени</button>. Внизу появятся номер кадра, маркеры и кнопки воспроизведения.</p>
<ul>
<li><strong>Положение</strong> обозначается ромбом. Ключ хранит положение и поворот объекта. При включённой интерполяции редактор рассчитывает промежуточные координаты с округлением до целых ячеек. Поворот меняется на ключах.</li>
<li><strong>Модель</strong> обозначается квадратом. Ключ хранит форму вокселей. Она сохраняется до следующего ключа. Так можно анимировать взмах крыла или смену выражения лица.</li>
</ul>
<p>Кнопка <strong>Ключ</strong> записывает положение в «Мире» и форму в «Модели». Нажмите <strong>…</strong> и откройте <button type="button" data-doc-command="frame-edit">Редактор ключей</button>, чтобы выбрать канал.</p>
`,text:"Откройте Вид → Шкала времени или нажмите значок киноплёнки Шкала времени . Внизу появятся номер кадра, маркеры и кнопки воспроизведения. Положение обозначается ромбом. Ключ хранит положение и поворот объекта. При включённой интерполяции редактор рассчитывает промежуточные координаты с округлением до целых ячеек. Поворот меняется на ключах. Модель обозначается квадратом. Ключ хранит форму вокселей. Она сохраняется до следующего ключа. Так можно анимировать взмах крыла или смену выражения лица. Кнопка Ключ записывает положение в «Мире» и форму в «Модели». Нажмите … и откройте Редактор ключей , чтобы выбрать канал."},{title:"Анимируйте подъём верфи",id:"part-2",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Орбитальная верфь</strong> и перейдите в <button type="button" data-doc-command="mode-world">Мир</button>. Выберите в дереве весь объект верфи.</li>
<li>Откройте шкалу. В разделе <button type="button" data-doc-command="frame-config">Диапазон и скорость</button> задайте <button type="button" data-doc-command="frame-start">Начало</button> <code>0</code>, <button type="button" data-doc-command="frame-end">Конец</button> <code>24</code>, <button type="button" data-doc-command="frame-fps">Кадр/с</button> <code>12</code>. Включите флажок <button type="button" data-doc-command="frame-interpolate">Интерполяция позиции</button> и закройте окно настроек.</li>
<li>В поле <button type="button" data-doc-command="frame-current">Текущий кадр</button> укажите <code>0</code>. В группе <button type="button" data-doc-command="world-xyz">Положение</button> справа проверьте Z <code>112</code>. Нажмите <button type="button" data-doc-command="frame-key">Ключ</button>.</li>
<li>Введите номер кадра <code>12</code>. В поле Z задайте <code>136</code> и выйдите из поля. Поскольку первый ключ уже есть, перемещение создаст следующий.</li>
<li>На кадре <code>24</code> верните Z к <code>112</code>. Нажмите <button type="button" data-doc-command="frame-play">Воспроизвести</button>. Повторное нажатие остановит анимацию.</li>
</ol>
<p><strong>Проверка.</strong> На кадрах 6 и 18 высота должна составлять 124. Если объект перескакивает сразу на 136, включите интерполяцию. Если меняется геометрия, проверьте, что вы работаете в «Мире» и на шкале появились ромбы.</p>
<p>От 0 до 24 включительно получается 25 кадров. Для двухсекундной петли при 12 кадрах в секунду экспортируйте кадры от 0 до 23. Кадр 24 повторяет первый.</p>
`,text:"Откройте Файл → Примеры… → Орбитальная верфь и перейдите в Мир . Выберите в дереве весь объект верфи. Откройте шкалу. В разделе Диапазон и скорость задайте Начало 0 , Конец 24 , Кадр/с 12 . Включите флажок Интерполяция позиции и закройте окно настроек. В поле Текущий кадр укажите 0 . В группе Положение справа проверьте Z 112 . Нажмите Ключ . Введите номер кадра 12 . В поле Z задайте 136 и выйдите из поля. Поскольку первый ключ уже есть, перемещение создаст следующий. На кадре 24 верните Z к 112 . Нажмите Воспроизвести . Повторное нажатие остановит анимацию. Проверка. На кадрах 6 и 18 высота должна составлять 124. Если объект перескакивает сразу на 136, включите интерполяцию. Если меняется геометрия, проверьте, что вы работаете в «Мире» и на шкале появились ромбы. От 0 до 24 включительно получается 25 кадров. Для двухсекундной петли при 12 кадрах в секунду экспортируйте кадры от 0 до 23. Кадр 24 повторяет первый."},{title:"Измените форму во времени",id:"part-3",html:`<p>Откройте <strong>Бухту</strong>, выберите чайку и перейдите в её модель. Перемещайтесь по кадрам клавишами <code>,</code> и <code>.</code>. В разных позах меняется форма крыла.</p>
<p>Чтобы нарисовать новую позу, остановитесь на нужном кадре и в редакторе ключей нажмите <button type="button" data-doc-command="frame-add-shapes">Модель</button>. Теперь можно изменить воксели этой позы. Первый мазок между ключами анимированной формы тоже может создать отдельный ключ. Перед правкой проверьте номер кадра. Цвета палитры и материалы действуют на весь проект.</p>
`,text:"Откройте Бухту , выберите чайку и перейдите в её модель. Перемещайтесь по кадрам клавишами , и . . В разных позах меняется форма крыла. Чтобы нарисовать новую позу, остановитесь на нужном кадре и в редакторе ключей нажмите Модель . Теперь можно изменить воксели этой позы. Первый мазок между ключами анимированной формы тоже может создать отдельный ключ. Перед правкой проверьте номер кадра. Цвета палитры и материалы действуют на весь проект."},{title:"Поправьте ритм",id:"part-4",html:`<ul>
<li>Перетащите маркер, чтобы сместить ключ. С <code>Ctrl</code> или <code>⌘</code> получится копия.</li>
<li><code>Shift</code> выбирает диапазон, <code>Ctrl</code> или <code>⌘</code> меняет состав выбора. Если назначение уже занято ключом того же канала, операция отклоняется.</li>
<li>Чтобы перенести движение отдельно от формы, в редакторе ключей выберите <button type="button" data-doc-command="frame-channel">Канал</button> → <strong>Положение</strong>. При работе с несколькими объектами проверьте <button type="button" data-doc-command="frame-scope">область показа</button> <strong>Все</strong> или <strong>Выбор</strong>.</li>
<li><button type="button" data-doc-command="frame-loop-option">Повторять воспроизведение</button> возвращает всю шкалу к началу. Циклы выбранных объектов позволяют повторять движение или смену модели внутри более длинной сцены.</li>
</ul>
`,text:"Перетащите маркер, чтобы сместить ключ. С Ctrl или ⌘ получится копия. Shift выбирает диапазон, Ctrl или ⌘ меняет состав выбора. Если назначение уже занято ключом того же канала, операция отклоняется. Чтобы перенести движение отдельно от формы, в редакторе ключей выберите Канал → Положение . При работе с несколькими объектами проверьте область показа Все или Выбор . Повторять воспроизведение возвращает всю шкалу к началу. Циклы выбранных объектов позволяют повторять движение или смену модели внутри более длинной сцены."},{title:"Выведите результат",id:"part-5",html:`<p>Сохраните проект в VBOX. Для ролика выберите <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>, установите <button type="button" data-doc-command="seq-source">Источник</button> → <strong>Ключевые кадры</strong>, задайте диапазон и частоту. Если нужен <a href="orbit.md">облёт камеры</a> при одновременном движении объектов, выберите источник «Облёт камеры» и отметьте <button type="button" data-doc-command="seq-animate">Проигрывать анимацию при облёте</button>.</p>
<p>Проверить движение двух объектов и точку их встречи можно в уроке <a href="trains.md">Встреча экспрессов</a>.</p>
`,text:"Сохраните проект в VBOX. Для ролика выберите Экспорт → Видео и анимация… , установите Источник → Ключевые кадры , задайте диапазон и частоту. Если нужен облёт камеры при одновременном движении объектов, выберите источник «Облёт камеры» и отметьте Проигрывать анимацию при облёте . Проверить движение двух объектов и точку их встречи можно в уроке Встреча экспрессов ."}],minutes:4,recipe:!1},{slug:"materials",section:"Рендер",title:"Материалы",lead:`<p>Цвет задаёт окраску вокселя, материал — его поведение при освещении. Можно сделать один участок зеркальным, оставить другой матовым и превратить окна в источники света.</p>
`,paragraphs:[{title:"Выберите поверхность",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Крупный план → Маяк</strong> и перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>.</li>
<li>Удерживая <code>Alt</code>, щёлкните по светлой части фонаря. Так вы выберете индекс цвета под курсором. Обычный щелчок в этом режиме задаёт фокус.</li>
<li>Справа откройте <button type="button" data-doc-command="material-tab">Материал</button>. Для точного повторения укажите <button type="button" data-doc-command="index">Индекс</button> <code>51</code>. Проверьте, что кнопка <button type="button" data-doc-command="rt-all-materials">Все</button> выключена и выбран один образец.</li>
<li>В <strong>Готовых материалах</strong> нажмите <strong>Лампа</strong>. Посмотрите, как меняется подсветка решётки. Нажмите <button type="button" data-doc-command="undo">Отменить</button>, чтобы вернуть исходную яркость.</li>
</ol>
<p>У одного индекса может быть много вокселей в разных слоях и моделях. Они получат одинаковый материал. Для отдельного окна заранее выделите свободный индекс в <a href="palette.md">палитре</a> и покрасьте им только это окно.</p>
`,text:"Откройте Файл → Примеры… → Крупный план → Маяк и перейдите в Рендер . Удерживая Alt , щёлкните по светлой части фонаря. Так вы выберете индекс цвета под курсором. Обычный щелчок в этом режиме задаёт фокус. Справа откройте Материал . Для точного повторения укажите Индекс 51 . Проверьте, что кнопка Все выключена и выбран один образец. В Готовых материалах нажмите Лампа . Посмотрите, как меняется подсветка решётки. Нажмите Отменить , чтобы вернуть исходную яркость. У одного индекса может быть много вокселей в разных слоях и моделях. Они получат одинаковый материал. Для отдельного окна заранее выделите свободный индекс в палитре и покрасьте им только это окно."},{title:"Подберите тип",id:"part-2",html:`<table>
<thead>
<tr>
<th><button type="button" data-doc-command="rt-type">Тип материала</button></th>
<th>С чего начать</th>
</tr>
</thead>
<tbody><tr>
<td>Матовый</td>
<td>Камень, штукатурка и окрашенное дерево. Хорошо показывает форму при боковом свете</td>
</tr>
<tr>
<td>Металл</td>
<td>Уменьшите значение поля <button type="button" data-doc-command="rt-roughness">Шероховатость</button> для чётких отражений. При малом значении поля <button type="button" data-doc-command="rt-metalness">Металл</button> получится окрашенная поверхность с бликом</td>
</tr>
<tr>
<td>Стекло</td>
<td>Увеличьте <button type="button" data-doc-command="rt-transmission">Прозрачность</button>, задайте <button type="button" data-doc-command="rt-ior">Преломление</button> и проверьте толщину детали</td>
</tr>
<tr>
<td>Свечение</td>
<td><button type="button" data-doc-command="rt-emission">Излучение</button> задаёт яркость источника. <button type="button" data-doc-command="rt-flux">Мощность, 10ⁿ</button> умножает её на степень десяти</td>
</tr>
<tr>
<td>Смесь</td>
<td>Сочетает отражение, пропускание света и другие свойства в пределах одного индекса</td>
</tr>
<tr>
<td>Среда</td>
<td>Подходит для дыма и объёмов, внутри которых свет рассеивается или поглощается</td>
</tr>
</tbody></table>
<p>В разделе <strong>Готовые материалы</strong> есть вода, лёд, зеркало, пластик, лампа, дым, воск и стекло. Выберите ближайший вариант, затем меняйте по одному параметру. Например, начните с «Воды» и сравните преломление <code>1.333</code> и <code>1.52</code> на одном ракурсе.</p>
`,text:"Тип материала С чего начать Матовый Камень, штукатурка и окрашенное дерево. Хорошо показывает форму при боковом свете Металл Уменьшите значение поля Шероховатость для чётких отражений. При малом значении поля Металл получится окрашенная поверхность с бликом Стекло Увеличьте Прозрачность , задайте Преломление и проверьте толщину детали Свечение Излучение задаёт яркость источника. Мощность, 10ⁿ умножает её на степень десяти Смесь Сочетает отражение, пропускание света и другие свойства в пределах одного индекса Среда Подходит для дыма и объёмов, внутри которых свет рассеивается или поглощается В разделе Готовые материалы есть вода, лёд, зеркало, пластик, лампа, дым, воск и стекло. Выберите ближайший вариант, затем меняйте по одному параметру. Например, начните с «Воды» и сравните преломление 1.333 и 1.52 на одном ракурсе."},{title:"Настройте стекло и пар",id:"part-3",html:`<p>Для стекла раскройте <strong>Среда</strong>. Чем выше <button type="button" data-doc-command="rt-density">плотность</button> поглощения и толще стекло, тем меньше света пройдёт насквозь. Если внутри всё чернеет, уменьшите плотность и увеличьте значение <button type="button" data-doc-command="rt-bounces">Глубина луча</button> в разделе <strong>Кадр → Качество</strong>.</p>
<p>В примере «Геотермальная станция» сравните вид со слоем «Пар» и без него. В рабочем режиме вы видите форму клубов, а при трассировке — рассеянный внутри свет. Низкая глубина луча может оставить тёмные контуры на границах нескольких клубов пара.</p>
`,text:"Для стекла раскройте Среда . Чем выше плотность поглощения и толще стекло, тем меньше света пройдёт насквозь. Если внутри всё чернеет, уменьшите плотность и увеличьте значение Глубина луча в разделе Кадр → Качество . В примере «Геотермальная станция» сравните вид со слоем «Пар» и без него. В рабочем режиме вы видите форму клубов, а при трассировке — рассеянный внутри свет. Низкая глубина луча может оставить тёмные контуры на границах нескольких клубов пара."},{title:"Работа с группой цветов",id:"part-4",html:`<p>В палитре выберите несколько индексов. Готовый образец заменит материал у всей группы. Изменение отдельного свойства затронет только совместимые материалы.</p>
<blockquote>
<p>При активной кнопке <strong>Все</strong> правки могут охватить все 255 цветов проекта. Перед локальной правкой снимите этот режим и проверьте, что метка ×255 исчезла.</p>
</blockquote>
<p>В режиме рендера <code>Ctrl+C</code> копирует материал и <code>Ctrl+V</code> вставляет его в другой выбранный индекс. Для возврата к матовой поверхности нажмите кнопку сброса у типа материала. Если светильник остаётся плоским пятном, попробуйте <a href="night.md">настроить ночной свет</a>.</p>
`,text:"В палитре выберите несколько индексов. Готовый образец заменит материал у всей группы. Изменение отдельного свойства затронет только совместимые материалы. При активной кнопке Все правки могут охватить все 255 цветов проекта. Перед локальной правкой снимите этот режим и проверьте, что метка ×255 исчезла. В режиме рендера Ctrl+C копирует материал и Ctrl+V вставляет его в другой выбранный индекс. Для возврата к матовой поверхности нажмите кнопку сброса у типа материала. Если светильник остаётся плоским пятном, попробуйте настроить ночной свет ."}],minutes:4,recipe:!1},{slug:"lighting",section:"Рендер",title:"Освещение сцены",lead:`<p>Начните с направления теней, затем настройте яркость неба и только после этого меняйте экспозицию. По одному краю тени легче понять, что происходит со светом, чем по общей яркости кадра.</p>
`,paragraphs:[{title:"Поверните солнце",id:"part-1",html:`<p>Выберите <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Крылатый страж</strong>. Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button> и откройте вкладку <button type="button" data-doc-command="rt-tab-light">Свет</button>. Слева от двух полей угла видна сфера.</p>
<ul>
<li>Тяните сферу по горизонтали, чтобы менять <button type="button" data-doc-command="rt-sunYaw">Азимут</button>. Так вы перемещаете свет вокруг модели.</li>
<li>При движении вверх увеличивается <button type="button" data-doc-command="rt-sunPitch">Высота</button> солнца и укорачиваются тени. Движение вниз удлиняет их.</li>
<li>Для тонкой настройки зажмите <code>Shift</code> до начала перетаскивания. <code>Esc</code> во время движения отменит весь жест. Одна отмена после отпускания вернёт оба угла.</li>
<li>Если сфера в фокусе, стрелки меняют угол на 1°, а <code>Shift</code> со стрелкой — на 10°.</li>
</ul>
<p>В заголовке <button type="button" data-doc-command="rt-sun">Солнце</button> находятся образец <button type="button" data-doc-command="rt-sunColor">Цвет солнца</button> и выключатель. В разделе <strong>Диск и тени</strong> найдите поле <button type="button" data-doc-command="rt-sunSize">Радиус</button>. Сравните <code>2</code> и <code>12</code> градусов. У большего диска тень мягче, что хорошо видно под крыльями и у ступеней.</p>
`,text:"Выберите Файл → Примеры… → Крылатый страж . Перейдите в Рендер и откройте вкладку Свет . Слева от двух полей угла видна сфера. Тяните сферу по горизонтали, чтобы менять Азимут . Так вы перемещаете свет вокруг модели. При движении вверх увеличивается Высота солнца и укорачиваются тени. Движение вниз удлиняет их. Для тонкой настройки зажмите Shift до начала перетаскивания. Esc во время движения отменит весь жест. Одна отмена после отпускания вернёт оба угла. Если сфера в фокусе, стрелки меняют угол на 1°, а Shift со стрелкой — на 10°. В заголовке Солнце находятся образец Цвет солнца и выключатель. В разделе Диск и тени найдите поле Радиус . Сравните 2 и 12 градусов. У большего диска тень мягче, что хорошо видно под крыльями и у ступеней."},{title:"Сравните схемы",id:"part-2",html:`<p>Откройте <button type="button" data-doc-command="rt-schemes">Схемы</button> в заголовке солнца. Последовательно выберите <strong>Студия</strong>, <strong>Облачно</strong>, <strong>Закат</strong> и <strong>Ночь</strong>. После каждой смены схемы дождитесь хотя бы нескольких выборок.</p>
<p>Схема может менять солнце, небо и туман вместе. Например, «Облачно» отключает солнце и подсвечивает сцену небом. Если нужен прежний вариант, нажмите <button type="button" data-doc-command="undo">Отменить</button> сразу после выбора схемы.</p>
`,text:"Откройте Схемы в заголовке солнца. Последовательно выберите Студия , Облачно , Закат и Ночь . После каждой смены схемы дождитесь хотя бы нескольких выборок. Схема может менять солнце, небо и туман вместе. Например, «Облачно» отключает солнце и подсвечивает сцену небом. Если нужен прежний вариант, нажмите Отменить сразу после выбора схемы."},{title:"Окружение и панорама HDR",id:"part-3",html:`<p>В разделе <strong>Окружение</strong> откройте список <button type="button" data-doc-command="rt-environmentMode">Источник</button>.</p>
<table>
<thead>
<tr>
<th>Источник</th>
<th>Действие</th>
</tr>
</thead>
<tbody><tr>
<td>Авто</td>
<td>При наличии HDR использует панораму, в остальных случаях — небо</td>
</tr>
<tr>
<td>Небо</td>
<td>Использует настройки неба, даже если к проекту присоединён файл HDR</td>
</tr>
<tr>
<td>Панорама HDR</td>
<td>Освещает сцену выбранной панорамой. До загрузки файла этот источник света пуст</td>
</tr>
</tbody></table>
<p>В списке <button type="button" data-doc-command="rt-sky">Небо</button> можно выбрать однотонный цвет, градиент к горизонту или атмосферу. <button type="button" data-doc-command="rt-skyPower">Сила неба</button> помогает прочитать тёмную сторону модели без поворота солнца.</p>
<p>Чтобы загрузить файл Radiance HDR, нажмите <strong>HDR</strong> в заголовке окружения или <strong>Загрузить HDR</strong> в разделе. Настройте яркость и направление полями <button type="button" data-doc-command="rt-environmentPower">Сила HDR</button> и <button type="button" data-doc-command="rt-environmentRotation">Поворот</button>. Для замены нажмите имя файла. Панорама сохраняется в проекте VBOX и увеличивает его размер.</p>
`,text:"В разделе Окружение откройте список Источник . Источник Действие Авто При наличии HDR использует панораму, в остальных случаях — небо Небо Использует настройки неба, даже если к проекту присоединён файл HDR Панорама HDR Освещает сцену выбранной панорамой. До загрузки файла этот источник света пуст В списке Небо можно выбрать однотонный цвет, градиент к горизонту или атмосферу. Сила неба помогает прочитать тёмную сторону модели без поворота солнца. Чтобы загрузить файл Radiance HDR, нажмите HDR в заголовке окружения или Загрузить HDR в разделе. Настройте яркость и направление полями Сила HDR и Поворот . Для замены нажмите имя файла. Панорама сохраняется в проекте VBOX и увеличивает его размер."},{title:"Пол, туман и фон",id:"part-4",html:`<p><button type="button" data-doc-command="rt-ground">Пол</button> принимает тень. Укажите <button type="button" data-doc-command="rt-groundLevel">Уровень Z</button>, <button type="button" data-doc-command="rt-groundColor">Цвет пола</button> и <button type="button" data-doc-command="rt-groundGloss">Зеркальность</button>. При ненулевой зеркальности появится шероховатость. Для летящего объекта, например орбитальной верфи, пол можно выключить.</p>
<p><strong>Туман</strong> помогает отделить ближние планы от дальних. Нулевое значение поля <button type="button" data-doc-command="rt-fog">Плотность</button> отключает его. Для большой сцены увеличивайте плотность постепенно и следите, чтобы дальние силуэты сохраняли контраст.</p>
<p>На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-background">Фон</button> → <strong>Цвет</strong>. В поле <button type="button" data-doc-command="rt-backgroundColor">Цвет фона</button> задайте оттенок за моделью. Небо или HDR при этом по-прежнему освещают поверхность. Чтобы убрать фон из изображения, см. <a href="alpha.md">Прозрачный PNG</a>.</p>
<p>По готовым настройкам можно повторить <a href="studio.md">студийный свет</a> или <a href="shadows.md">длинные вечерние тени</a>.</p>
`,text:"Пол принимает тень. Укажите Уровень Z , Цвет пола и Зеркальность . При ненулевой зеркальности появится шероховатость. Для летящего объекта, например орбитальной верфи, пол можно выключить. Туман помогает отделить ближние планы от дальних. Нулевое значение поля Плотность отключает его. Для большой сцены увеличивайте плотность постепенно и следите, чтобы дальние силуэты сохраняли контраст. На вкладке Кадр выберите Фон → Цвет . В поле Цвет фона задайте оттенок за моделью. Небо или HDR при этом по-прежнему освещают поверхность. Чтобы убрать фон из изображения, см. Прозрачный PNG . По готовым настройкам можно повторить студийный свет или длинные вечерние тени ."}],minutes:4,recipe:!1},{slug:"render",section:"Рендер",title:"Камера и рендер кадра",lead:`<p>Выберите, какие объекты должны попасть в кадр, задайте размер изображения и дождитесь нужной чистоты света. Для обычного PNG достаточно одного расчёта. Для большой печати предусмотрена отдельная команда «Фото».</p>
`,paragraphs:[{title:"Что попадёт в кадр",id:"part-1",html:`<p>Чтобы снять текущую модель, выберите <button type="button" data-doc-command="mode-model">Модель</button>. Для съёмки всей сцены выберите <button type="button" data-doc-command="mode-world">Мир</button>. Нажмите <button type="button" data-doc-command="mode-render">Рендер</button>. Повторное нажатие клавиши вернёт вас к работе. Если в «Бухте» виден один парусник, вернитесь в «Мир» и запустите рендер оттуда.</p>
<p>В рабочем виде удобно строить и выбирать воксели. В рендере редактор многократно рассчитывает пути света для каждого пикселя. В начале расчёта видны отдельные яркие точки. Числа вверху панели показывают, сколько выборок уже готово и сколько запланировано.</p>
`,text:"Чтобы снять текущую модель, выберите Модель . Для съёмки всей сцены выберите Мир . Нажмите Рендер . Повторное нажатие клавиши вернёт вас к работе. Если в «Бухте» виден один парусник, вернитесь в «Мир» и запустите рендер оттуда. В рабочем виде удобно строить и выбирать воксели. В рендере редактор многократно рассчитывает пути света для каждого пикселя. В начале расчёта видны отдельные яркие точки. Числа вверху панели показывают, сколько выборок уже готово и сколько запланировано."},{title:"Сначала определите рамку",id:"part-2",html:`<p>В правой панели на вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> откройте <strong>Изображение</strong>. Оставьте в поле <button type="button" data-doc-command="rt-pass">Канал</button> значение <strong>Полный рендер</strong>. Выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> или нажмите на разрешение вверху панели. В низком окне меню <button type="button" data-doc-command="rt-formats">Форматы</button> доступно в заголовке «Изображение».</p>
<table>
<thead>
<tr>
<th>Что готовите</th>
<th>Размер</th>
</tr>
</thead>
<tbody><tr>
<td>Быстрая проверка</td>
<td>По окну</td>
</tr>
<tr>
<td>Горизонтальный ролик</td>
<td>Full HD · 16:9, 1920 × 1080</td>
</tr>
<tr>
<td>Квадратная иллюстрация</td>
<td>Квадрат · 1:1, 1080 × 1080</td>
</tr>
<tr>
<td>Вертикальная обложка</td>
<td>Портрет · 4:5, 1080 × 1350</td>
</tr>
<tr>
<td>Вертикальный ролик</td>
<td>Вертикальный · 9:16, 1080 × 1920</td>
</tr>
<tr>
<td>Сферический обзор</td>
<td>Панорама · 2:1, 2048 × 1024</td>
</tr>
</tbody></table>
<p>Для нестандартных пропорций выберите <strong>Свой размер</strong> и заполните поля <button type="button" data-doc-command="rt-width">Ширина</button> и <button type="button" data-doc-command="rt-height">Высота</button>. Кнопка между полями меняет стороны местами. После смены формата проверьте края кадра. Даже при неизменной камере у вертикального ролика и горизонтальной фотографии разный охват.</p>
`,text:"В правой панели на вкладке Кадр откройте Изображение . Оставьте в поле Канал значение Полный рендер . Выберите Размер или нажмите на разрешение вверху панели. В низком окне меню Форматы доступно в заголовке «Изображение». Что готовите Размер Быстрая проверка По окну Горизонтальный ролик Full HD · 16:9, 1920 × 1080 Квадратная иллюстрация Квадрат · 1:1, 1080 × 1080 Вертикальная обложка Портрет · 4:5, 1080 × 1350 Вертикальный ролик Вертикальный · 9:16, 1080 × 1920 Сферический обзор Панорама · 2:1, 2048 × 1024 Для нестандартных пропорций выберите Свой размер и заполните поля Ширина и Высота . Кнопка между полями меняет стороны местами. После смены формата проверьте края кадра. Даже при неизменной камере у вертикального ролика и горизонтальной фотографии разный охват."},{title:"Проекция и резкость",id:"part-3",html:`<p>На вкладке <button type="button" data-doc-command="rt-tab-optics">Оптика</button> выберите <button type="button" data-doc-command="rt-projection">Проекция</button> → <strong>Как в редакторе</strong>, если нужен текущий ракурс. В режиме <strong>Перспектива</strong> поле <button type="button" data-doc-command="rt-fov">Угол обзора</button> задаёт охват по вертикали. <strong>Рыбий глаз</strong> даёт круглое изображение. Для полной <a href="panorama.md">панорамы</a> нужны и проекция «Панорама», и угол 360°.</p>
<p><button type="button" data-doc-command="rt-aperture">Диафрагма</button> со значением <code>0</code> сохраняет резким весь кадр. Для размытия фона увеличьте значение и щёлкните по главной детали. Отметьте <button type="button" data-doc-command="rt-focusLocked">Фиксировать глубину</button>, чтобы случайный щелчок не сбил настройку. Для новой фокусировки нажмите <strong>Выбрать точку фокуса</strong>. См. <a href="macro.md">Макро с точным фокусом</a>.</p>
`,text:"На вкладке Оптика выберите Проекция → Как в редакторе , если нужен текущий ракурс. В режиме Перспектива поле Угол обзора задаёт охват по вертикали. Рыбий глаз даёт круглое изображение. Для полной панорамы нужны и проекция «Панорама», и угол 360°. Диафрагма со значением 0 сохраняет резким весь кадр. Для размытия фона увеличьте значение и щёлкните по главной детали. Отметьте Фиксировать глубину , чтобы случайный щелчок не сбил настройку. Для новой фокусировки нажмите Выбрать точку фокуса . См. Макро с точным фокусом ."},{title:"Качество, свет и цвет",id:"part-4",html:`<ul>
<li>Нажмите на счётчик вверху панели, чтобы перейти к полю <button type="button" data-doc-command="rt-samples">Выборок</button> в разделе <strong>Кадр → Качество</strong>. По умолчанию рендер останавливается на 64 выборках на пиксель. Если в отражениях заметно зерно, попробуйте 256 или 512. С клавиатуры можно ввести до 100 000.</li>
<li><button type="button" data-doc-command="rt-bounces">Глубина луча</button> задаёт максимум шагов на пути луча. Поле <button type="button" data-doc-command="rt-specularDepth">Отражений</button> отдельно ограничивает число зеркальных отражений и преломлений на этом пути. Если в зеркалах или за несколькими слоями стекла пропадает свет, попробуйте глубину 32 и 24 отражения. Оба значения можно увеличить до 256. Расчёт может занять больше времени.</li>
<li>Смена камеры, <a href="lighting.md">освещения</a>, <a href="materials.md">материала</a> или геометрии запускает расчёт заново. Экспозицию, контраст и насыщенность удобно менять на вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> уже после расчёта.</li>
<li>Для проверки формы включите канал <strong>Глина</strong>. Для оценки цвета без освещения выберите <strong>Цвет</strong>. Перед финальной съёмкой верните <strong>Полный рендер</strong>.</li>
</ul>
`,text:"Нажмите на счётчик вверху панели, чтобы перейти к полю Выборок в разделе Кадр → Качество . По умолчанию рендер останавливается на 64 выборках на пиксель. Если в отражениях заметно зерно, попробуйте 256 или 512. С клавиатуры можно ввести до 100 000. Глубина луча задаёт максимум шагов на пути луча. Поле Отражений отдельно ограничивает число зеркальных отражений и преломлений на этом пути. Если в зеркалах или за несколькими слоями стекла пропадает свет, попробуйте глубину 32 и 24 отражения. Оба значения можно увеличить до 256. Расчёт может занять больше времени. Смена камеры, освещения , материала или геометрии запускает расчёт заново. Экспозицию, контраст и насыщенность удобно менять на вкладке Эффекты уже после расчёта. Для проверки формы включите канал Глина . Для оценки цвета без освещения выберите Цвет . Перед финальной съёмкой верните Полный рендер ."},{title:"Сохраните изображение или ролик",id:"part-5",html:`<p>Кнопка <button type="button" data-doc-command="rt-save">PNG</button> сохраняет текущий результат в разрешении, указанном у счётчика. Для финального файла дождитесь «Готово». При необходимости используйте <a href="denoise.md">шумоподавление</a>.</p>
<p><button type="button" data-doc-command="rt-photo">Фото</button> доступно при заданных размерах. Эта команда заново рассчитывает изображение по частям, до 12 000 пикселей по каждой стороне. У предпросмотра и обычного PNG пределы ниже — 4096 пикселей по стороне и около 8 мегапикселей.</p>
<p>Для движения используйте <button type="button" data-doc-command="rt-video">Видео</button> или <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>. Можно записать <a href="animation.md">ролик по ключам</a>, <a href="orbit.md">облёт</a> или <a href="waterfall.md">вертикальное видео</a>. Изображение и ролик не содержат редактируемых слоёв. Сохраните также <a href="projects.md">проект VBOX</a>.</p>
<p>Подробности о разрешении, длительности, кодировщиках и PNG для монтажа собраны в главе <a href="video.md">Видео и форматы</a>.</p>
`,text:"Кнопка PNG сохраняет текущий результат в разрешении, указанном у счётчика. Для финального файла дождитесь «Готово». При необходимости используйте шумоподавление . Фото доступно при заданных размерах. Эта команда заново рассчитывает изображение по частям, до 12 000 пикселей по каждой стороне. У предпросмотра и обычного PNG пределы ниже — 4096 пикселей по стороне и около 8 мегапикселей. Для движения используйте Видео или Экспорт → Видео и анимация… . Можно записать ролик по ключам , облёт или вертикальное видео . Изображение и ролик не содержат редактируемых слоёв. Сохраните также проект VBOX . Подробности о разрешении, длительности, кодировщиках и PNG для монтажа собраны в главе Видео и форматы ."}],minutes:5,recipe:!1},{slug:"video",section:"Рендер",title:"Видео и форматы",lead:`<p>Сравните, как меняется композиция «Башни водопада» при смене пропорций. Выберите размер, формат файла и длительность. Нажмите <strong>Открыть с настройками</strong>, затем <button type="button" data-doc-command="rt-video">Видео</button>. Редактор подставит эти параметры в окно записи.</p>
`,paragraphs:[{title:"Найдите нужную рамку",id:"part-1",html:`<p>Включите <button type="button" data-doc-command="mode-render">Рендер</button>. Нажмите на <button type="button" data-doc-command="rt-formats">текущее разрешение</button> вверху панели, рядом со счётчиком выборок. В компактной панели откройте <strong>Кадр → Изображение → Форматы</strong>. Меню показывает пропорции и размеры. Проверьте, что главное в сюжете помещается в рамку. Оставьте запас в направлении движения.</p>
<table>
<thead>
<tr>
<th>Куда пойдёт видео</th>
<th>Рамка</th>
<th>Пиксели</th>
</tr>
</thead>
<tbody><tr>
<td>Вертикальный ролик на телефоне</td>
<td>Вертикальный · 9:16</td>
<td>1080 × 1920</td>
</tr>
<tr>
<td>Пробный вертикальный ролик</td>
<td>Вертикальный HD</td>
<td>720 × 1280</td>
</tr>
<tr>
<td>Движение на фоне зданий</td>
<td>Стандарт · 4:3</td>
<td>1440 × 1080</td>
</tr>
<tr>
<td>Съёмка объекта со всех сторон</td>
<td>Квадрат · 1:1</td>
<td>1080 × 1080</td>
</tr>
<tr>
<td>Башня или высокая фигура</td>
<td>Портрет · 4:5</td>
<td>1080 × 1350</td>
</tr>
<tr>
<td>Горизонтальный ролик</td>
<td>Full HD · 16:9</td>
<td>1920 × 1080</td>
</tr>
<tr>
<td>Быстрый просмотр движения</td>
<td>HD · 16:9</td>
<td>1280 × 720</td>
</tr>
<tr>
<td>Широкий план двух берегов</td>
<td>Панорама · 2:1</td>
<td>2048 × 1024</td>
</tr>
<tr>
<td>Большой экран</td>
<td>4K UHD</td>
<td>3840 × 2160</td>
</tr>
</tbody></table>
<p>Для своего соотношения сторон выберите <button type="button" data-doc-command="rt-tab-frame">Кадр</button> → <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Свой размер</strong>. Введите ширину и высоту. Для видео удобнее задавать чётные значения. Для нечётных размеров при записи отбрасывается один пиксель соответствующей стороны. Окончательные числа видны в окне экспорта.</p>
`,text:"Включите Рендер . Нажмите на текущее разрешение вверху панели, рядом со счётчиком выборок. В компактной панели откройте Кадр → Изображение → Форматы . Меню показывает пропорции и размеры. Проверьте, что главное в сюжете помещается в рамку. Оставьте запас в направлении движения. Куда пойдёт видео Рамка Пиксели Вертикальный ролик на телефоне Вертикальный · 9:16 1080 × 1920 Пробный вертикальный ролик Вертикальный HD 720 × 1280 Движение на фоне зданий Стандарт · 4:3 1440 × 1080 Съёмка объекта со всех сторон Квадрат · 1:1 1080 × 1080 Башня или высокая фигура Портрет · 4:5 1080 × 1350 Горизонтальный ролик Full HD · 16:9 1920 × 1080 Быстрый просмотр движения HD · 16:9 1280 × 720 Широкий план двух берегов Панорама · 2:1 2048 × 1024 Большой экран 4K UHD 3840 × 2160 Для своего соотношения сторон выберите Кадр → Размер → Свой размер . Введите ширину и высоту. Для видео удобнее задавать чётные значения. Для нечётных размеров при записи отбрасывается один пиксель соответствующей стороны. Окончательные числа видны в окне экспорта."},{title:"Выберите файл",id:"part-2",html:`<p>Нажмите <button type="button" data-doc-command="rt-video">Видео</button> рядом с PNG или <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>. Поле <button type="button" data-doc-command="seq-type">Формат</button> задаёт способ записи, поле <button type="button" data-doc-command="seq-size">Размер</button> — разрешение самого ролика.</p>
<table>
<thead>
<tr>
<th>Формат</th>
<th>Когда выбрать</th>
</tr>
</thead>
<tbody><tr>
<td>MP4 · H.264</td>
<td>Готовое видео для просмотра и публикации</td>
</tr>
<tr>
<td>WebM · VP9</td>
<td>Видео для браузера или другой кодировщик, если запись MP4 недоступна</td>
</tr>
<tr>
<td>Кадры PNG в ZIP</td>
<td>Монтаж, прозрачный фон или сохранение отдельных кадров без видеосжатия</td>
</tr>
<tr>
<td>Лист спрайтов PNG</td>
<td>Одна картинка с сеткой кадров для игры или покадровой анимации</td>
</tr>
</tbody></table>
<p><strong>Из рендера</strong> использует размер предпросмотра. Если в окне экспорта выбрать другой размер, параметры проекта сохранятся. При смене пропорций изменится охват сцены. Для точной композиции задайте пропорции ещё на этапе рендера.</p>
<p>PNG в ZIP и лист спрайтов берут размер из выбранного вида. Для точного размера и прозрачности используйте <strong>Трассировка путей</strong> и <a href="alpha.md">прозрачный фон</a>. В обычном растровом виде размер PNG зависит от рабочей области и плотности пикселей экрана. Если доступна <strong>Потоковая запись на диск</strong>, она позволяет сохранять ZIP по мере съёмки.</p>
`,text:"Нажмите Видео рядом с PNG или Экспорт → Видео и анимация… . Поле Формат задаёт способ записи, поле Размер — разрешение самого ролика. Формат Когда выбрать MP4 · H.264 Готовое видео для просмотра и публикации WebM · VP9 Видео для браузера или другой кодировщик, если запись MP4 недоступна Кадры PNG в ZIP Монтаж, прозрачный фон или сохранение отдельных кадров без видеосжатия Лист спрайтов PNG Одна картинка с сеткой кадров для игры или покадровой анимации Из рендера использует размер предпросмотра. Если в окне экспорта выбрать другой размер, параметры проекта сохранятся. При смене пропорций изменится охват сцены. Для точной композиции задайте пропорции ещё на этапе рендера. PNG в ZIP и лист спрайтов берут размер из выбранного вида. Для точного размера и прозрачности используйте Трассировка путей и прозрачный фон . В обычном растровом виде размер PNG зависит от рабочей области и плотности пикселей экрана. Если доступна Потоковая запись на диск , она позволяет сохранять ZIP по мере съёмки."},{title:"Что должно двигаться",id:"part-3",html:`<p>В поле <button type="button" data-doc-command="seq-source">Источник</button> выберите способ движения.</p>
<ul>
<li><strong>Ключевые кадры</strong> воспроизводят движение и изменения форм на <a href="animation.md">шкале времени</a>. Выберите <button type="button" data-doc-command="seq-start">первый</button> и <button type="button" data-doc-command="seq-end">последний</button> кадры. Обе границы включены.</li>
<li><strong>Облёт камеры</strong> даёт движение даже неподвижной модели. Задайте <button type="button" data-doc-command="seq-count">количество кадров</button> и <button type="button" data-doc-command="seq-angle">поворот</button>. Для небольшой дуги начните с 30°. Для петли выберите 360°.</li>
<li>Для одновременного движения камеры и объектов включите <button type="button" data-doc-command="seq-animate">Проигрывать анимацию при облёте</button>. Если длина диапазона совпадает с числом кадров облёта, каждый кадр анимации будет показан один раз.</li>
</ul>
<p><button type="button" data-doc-command="seq-engine">Вид</button> <strong>Модель или мир</strong> подходит для проверки движения без ожидания накопления света. <strong>Трассировка путей</strong> использует рендер с освещением и материалами. Для облёта <button type="button" data-doc-command="seq-shutter">угол затвора</button> <code>0</code> даёт резкие кадры, <code>90</code> охватывает четверть шага камеры.</p>
`,text:"В поле Источник выберите способ движения. Ключевые кадры воспроизводят движение и изменения форм на шкале времени . Выберите первый и последний кадры. Обе границы включены. Облёт камеры даёт движение даже неподвижной модели. Задайте количество кадров и поворот . Для небольшой дуги начните с 30°. Для петли выберите 360°. Для одновременного движения камеры и объектов включите Проигрывать анимацию при облёте . Если длина диапазона совпадает с числом кадров облёта, каждый кадр анимации будет показан один раз. Вид Модель или мир подходит для проверки движения без ожидания накопления света. Трассировка путей использует рендер с освещением и материалами. Для облёта угол затвора 0 даёт резкие кадры, 90 охватывает четверть шага камеры."},{title:"Рассчитайте длительность",id:"part-4",html:`<p>Для пяти секунд при <button type="button" data-doc-command="seq-fps">частоте</button> 24 кадра/с нужно 120 кадров. Для ключевой анимации задайте границы <code>0</code> и <code>119</code>. Для облёта введите <code>120</code> в <strong>Кадров облёта</strong>. При 30 кадрах/с те же 120 кадров займут четыре секунды. Чтобы сохранить пять секунд, потребуется 150 кадров.</p>
<p>Посмотрите на итоговую строку и нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. Если передумали, нажмите <strong>Остановить</strong>. В конце редактор вернёт исходный ракурс и позицию на шкале. Видео записывается без звука. Музыку, голос и титры можно добавить при монтаже.</p>
`,text:"Для пяти секунд при частоте 24 кадра/с нужно 120 кадров. Для ключевой анимации задайте границы 0 и 119 . Для облёта введите 120 в Кадров облёта . При 30 кадрах/с те же 120 кадров займут четыре секунды. Чтобы сохранить пять секунд, потребуется 150 кадров. Посмотрите на итоговую строку и нажмите Экспортировать . Если передумали, нажмите Остановить . В конце редактор вернёт исходный ракурс и позицию на шкале. Видео записывается без звука. Музыку, голос и титры можно добавить при монтаже."},{title:"Если запись недоступна",id:"part-5",html:`<p>Поддержка H.264 и VP9 зависит от браузера и устройства. Если кнопка экспорта неактивна, прочитайте пояснение под настройками. Попробуйте HD, затем другой кодировщик. Всегда можно выбрать ZIP, распаковать его и импортировать PNG как последовательность в монтажную программу, указав нужную частоту.</p>
<p>Сравните <a href="orbit.md">облёт бухты 16:9</a>, <a href="monochrome.md">квадратный кадр с верфью</a>, <a href="waterfall.md">вертикальный водопад 9:16</a>, <a href="airship.md">дирижабль в кадре 4:5</a> и <a href="viaduct.md">мост в рамке 2:1</a>. Для записи с неподвижной камеры откройте <a href="trains.md">урок с экспрессами 4:3</a>.</p>
`,text:"Поддержка H.264 и VP9 зависит от браузера и устройства. Если кнопка экспорта неактивна, прочитайте пояснение под настройками. Попробуйте HD, затем другой кодировщик. Всегда можно выбрать ZIP, распаковать его и импортировать PNG как последовательность в монтажную программу, указав нужную частоту. Сравните облёт бухты 16:9 , квадратный кадр с верфью , вертикальный водопад 9:16 , дирижабль в кадре 4:5 и мост в рамке 2:1 . Для записи с неподвижной камеры откройте урок с экспрессами 4:3 ."}],minutes:5,recipe:!1},{slug:"orbit",section:"Уроки рендера",title:"Плавный облёт сцены",lead:`<p>За восемь секунд камера сделает полный круг вокруг маяка. Парусник качнётся у причала, а над бухтой пролетят две чайки. Конец ролика можно соединить с началом без лишнего стоп-кадра.</p>
`,paragraphs:[{title:"Подготовьте общий план",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Бухта</strong>. Останьтесь в режиме <button type="button" data-doc-command="mode-world">Мир</button>, чтобы снять все объекты.</li>
<li>Откройте <button type="button" data-doc-command="file-timeline">Вид → Шкала времени</button> и выберите <button type="button" data-doc-command="frame-current">кадр</button> <code>0</code>. Нажмите <button type="button" data-doc-command="frame-play">Воспроизвести</button> и посмотрите один цикл. Остановите воспроизведение той же кнопкой и вернитесь на кадр <code>0</code>.</li>
<li>Откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button>. В группе <strong>Камера → Положение и движение</strong> установите <button type="button" data-doc-command="zoom-value">Масштаб</button> <code>0.88</code>. Запас по краям нужен для чаек и дальних углов острова.</li>
<li>Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Full HD · 16:9</strong>. Для контрольного снимка укажите в разделе <strong>Качество</strong> значение <code>48</code> для поля <button type="button" data-doc-command="rt-samples">Выборок</button> и проверьте, что над флагом есть свободное место. У видео своё поле для числа выборок.</li>
</ol>
`,text:"Откройте Файл → Примеры… → Общий план → Бухта . Останьтесь в режиме Мир , чтобы снять все объекты. Откройте Вид → Шкала времени и выберите кадр 0 . Нажмите Воспроизвести и посмотрите один цикл. Остановите воспроизведение той же кнопкой и вернитесь на кадр 0 . Откройте Настройки камеры . В группе Камера → Положение и движение установите Масштаб 0.88 . Запас по краям нужен для чаек и дальних углов острова. Перейдите в Рендер . На вкладке Кадр выберите Размер → Full HD · 16:9 . Для контрольного снимка укажите в разделе Качество значение 48 для поля Выборок и проверьте, что над флагом есть свободное место. У видео своё поле для числа выборок."},{title:"Совместите два движения",id:"part-2",html:`<p>Нажмите <button type="button" data-doc-command="rt-video">Видео</button> или выберите <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>. Укажите <button type="button" data-doc-command="seq-type">Формат</button> → <strong>MP4 · H.264</strong>. Для пробного ролика выберите <button type="button" data-doc-command="seq-engine">Вид</button> → <strong>Модель или мир</strong> и <button type="button" data-doc-command="seq-size">Размер</button> → <strong>HD · 16:9</strong>.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="seq-source">Источник</button></td>
<td>Облёт камеры</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-count">Кадров облёта</button></td>
<td>192</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-fps">Кадр/с</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-angle">Поворот, °</button></td>
<td>360</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-reverse">В обратную сторону</button></td>
<td>Выключено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-animate">Проигрывать анимацию при облёте</button></td>
<td>Включено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-start">Первый кадр</button></td>
<td>0</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-end">Последний кадр</button></td>
<td>191</td>
</tr>
</tbody></table>
<p>Нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. Проверьте, что в пробном файле двигаются и камера, и птицы. Если птицы замерли, проверьте флажок воспроизведения при облёте. Если камера стоит, проверьте поле <strong>Источник</strong>.</p>
<p>Каждому кадру облёта здесь соответствует свой кадр анимации. При полном круге камера проходит по 1,875° за кадр. Последний кадр заканчивается за один шаг до начального. Копия первого кадра в конце не нужна.</p>
`,text:"Нажмите Видео или выберите Экспорт → Видео и анимация… . Укажите Формат → MP4 · H.264 . Для пробного ролика выберите Вид → Модель или мир и Размер → HD · 16:9 . Поле Значение Источник Облёт камеры Кадров облёта 192 Кадр/с 24 Поворот, ° 360 В обратную сторону Выключено Проигрывать анимацию при облёте Включено Первый кадр 0 Последний кадр 191 Нажмите Экспортировать . Проверьте, что в пробном файле двигаются и камера, и птицы. Если птицы замерли, проверьте флажок воспроизведения при облёте. Если камера стоит, проверьте поле Источник . Каждому кадру облёта здесь соответствует свой кадр анимации. При полном круге камера проходит по 1,875° за кадр. Последний кадр заканчивается за один шаг до начального. Копия первого кадра в конце не нужна."},{title:"Запишите чистовой ролик",id:"part-3",html:`<p>Снова откройте <strong>Видео</strong> и проверьте параметры таблицы. Выберите <strong>Трассировка путей</strong>, размер <strong>Из рендера</strong> и укажите <code>24</code> в поле <button type="button" data-doc-command="seq-samples">Выборок на пиксель</button>. Поставьте <button type="button" data-doc-command="seq-shutter">Угол затвора, °</button> <code>90</code>. Кадр слегка размоется вдоль движения камеры. Для резких отдельных кадров поставьте <code>0</code>.</p>
<p>Проверьте сводку 1920 × 1080, 8 секунд, 192 кадра и нажмите <strong>Экспортировать</strong>. Ролик сохранится без звука. Если кодировщик MP4 недоступен, выберите WebM или <strong>Кадры PNG в ZIP</strong>. При монтаже укажите для последовательности 24 кадра в секунду.</p>
<p>Чтобы повторить этот приём на своей сцене, сначала запишите <a href="animation.md">движение объектов по ключам</a>. Для короткой дуги вместо полного оборота попробуйте <a href="monochrome.md">пролёт вдоль верфи</a>.</p>
`,text:"Снова откройте Видео и проверьте параметры таблицы. Выберите Трассировка путей , размер Из рендера и укажите 24 в поле Выборок на пиксель . Поставьте Угол затвора, ° 90 . Кадр слегка размоется вдоль движения камеры. Для резких отдельных кадров поставьте 0 . Проверьте сводку 1920 × 1080, 8 секунд, 192 кадра и нажмите Экспортировать . Ролик сохранится без звука. Если кодировщик MP4 недоступен, выберите WebM или Кадры PNG в ZIP . При монтаже укажите для последовательности 24 кадра в секунду. Чтобы повторить этот приём на своей сцене, сначала запишите движение объектов по ключам . Для короткой дуги вместо полного оборота попробуйте пролёт вдоль верфи ."}],minutes:3,recipe:!0},{slug:"monochrome",section:"Уроки рендера",title:"Верфь в монохроме",lead:`<p>Снимите орбитальную верфь в квадратном кадре. За пять секунд камера пройдёт по дуге в 48°. Белые сопла челнока пройдут над тёмным проёмом дока. В середине ролика ряды огней в ангаре ненадолго выстроятся симметрично.</p>
`,paragraphs:[{title:"Выберите кадр",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> и выберите <strong>Общий план → Орбитальная верфь</strong>. Сохраните исходную ортографическую проекцию.</li>
<li>Откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button> над холстом. На вкладке <strong>Камера</strong> найдите <button type="button" data-doc-command="camera-target">Центр камеры</button> и укажите X <code>111</code>, Y <code>86</code>, Z <code>106</code>.</li>
<li>В разделе <strong>Положение и движение</strong> задайте <button type="button" data-doc-command="azimuth">Азимут</button> <code>-112</code> и <button type="button" data-doc-command="zoom-value">Масштаб</button> <code>1.12</code>. Оставьте наклон и крен исходными. Закройте настройки.</li>
<li>Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Квадрат · 1:1</strong>. Получится 1080 × 1080 пикселей. Проверьте, что в поле <button type="button" data-doc-command="rt-pass">Канал</button> выбран <strong>Полный рендер</strong> и выключен <button type="button" data-doc-command="rt-transparent">Прозрачный фон</button>.</li>
</ol>
<p>В начале видна левая стена. На середине дуги ворота окажутся почти параллельны плоскости кадра. Над краном и под нижним настилом должен оставаться запас. Если они касаются края, немного уменьшите масштаб.</p>
`,text:"Откройте Файл → Примеры… и выберите Общий план → Орбитальная верфь . Сохраните исходную ортографическую проекцию. Откройте Настройки камеры над холстом. На вкладке Камера найдите Центр камеры и укажите X 111 , Y 86 , Z 106 . В разделе Положение и движение задайте Азимут -112 и Масштаб 1.12 . Оставьте наклон и крен исходными. Закройте настройки. Перейдите в Рендер . На вкладке Кадр выберите Размер → Квадрат · 1:1 . Получится 1080 × 1080 пикселей. Проверьте, что в поле Канал выбран Полный рендер и выключен Прозрачный фон . В начале видна левая стена. На середине дуги ворота окажутся почти параллельны плоскости кадра. Над краном и под нижним настилом должен оставаться запас. Если они касаются края, немного уменьшите масштаб."},{title:"Оставьте в кадре свет и форму",id:"part-2",html:`<ol>
<li>На вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> выберите <button type="button" data-doc-command="rt-presets">Пресеты</button> → <strong>Монохром</strong>. В поле <button type="button" data-doc-command="rt-saturation">Насыщенность</button> должно появиться значение <code>0</code>. Проверьте остальные параметры пресета. Тон — ACES, <button type="button" data-doc-command="rt-exposure">Экспозиция</button> — <code>-0.45</code>, <button type="button" data-doc-command="rt-contrast">Контраст</button> — <code>1.15</code>.</li>
<li>Включите <button type="button" data-doc-command="rt-bloomEnabled">Свечение</button>, раскройте раздел и в поле <button type="button" data-doc-command="rt-bloom">Сила ореола</button> введите <code>0.1</code>. Оставьте исходные порог и радиус.</li>
<li>Дождитесь нескольких выборок. Хороший ориентир — видны швы на светлой крыше и отдельные огни в глубине ангара.</li>
</ol>
<p>Если огни слились в белую полосу, сначала уменьшите силу ореола. Если вместе с огнями пропала и фактура крыши, понизьте экспозицию до <code>-0.7</code>. Пресет меняет обработку всего кадра. Цвета в палитре остаются прежними.</p>
`,text:"На вкладке Эффекты выберите Пресеты → Монохром . В поле Насыщенность должно появиться значение 0 . Проверьте остальные параметры пресета. Тон — ACES, Экспозиция — -0.45 , Контраст — 1.15 . Включите Свечение , раскройте раздел и в поле Сила ореола введите 0.1 . Оставьте исходные порог и радиус. Дождитесь нескольких выборок. Хороший ориентир — видны швы на светлой крыше и отдельные огни в глубине ангара. Если огни слились в белую полосу, сначала уменьшите силу ореола. Если вместе с огнями пропала и фактура крыши, понизьте экспозицию до -0.7 . Пресет меняет обработку всего кадра. Цвета в палитре остаются прежними."},{title:"Запишите пять секунд",id:"part-3",html:`<p>Нажмите <button type="button" data-doc-command="rt-video">Видео</button> рядом с PNG или выберите <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>. Укажите следующие параметры.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="seq-source">Источник</button></td>
<td>Облёт камеры</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-engine">Вид</button></td>
<td>Трассировка путей</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-type">Формат</button></td>
<td>MP4 · H.264</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-size">Размер</button></td>
<td>Из рендера</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-fps">Кадр/с</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-count">Кадров облёта</button></td>
<td>120</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-angle">Поворот, °</button></td>
<td>48</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-reverse">В обратную сторону</button></td>
<td>Выключено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-animate">Проигрывать анимацию при облёте</button></td>
<td>Выключено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-samples">Выборок на пиксель</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-shutter">Угол затвора, °</button></td>
<td>90</td>
</tr>
</tbody></table>
<p>Нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. Поворот на 48° от начальных −112° приведёт к −64°. На последнем кадре зритель увидит правый борт дока. Для короткой сцены такой дуги хватает, чтобы показать глубину ангара и удержать челнок в кадре.</p>
<blockquote>
<p>Сначала проверьте траекторию с 8 выборками в том же квадратном кадре. Для чистового ролика верните «Из рендера» и 24 выборки. При мерцании теней попробуйте 32.</p>
</blockquote>
<p>Ролик будет без звука. Если MP4 недоступен в браузере, проверьте <strong>WebM · VP9</strong> или сохраните <strong>Кадры PNG в ZIP</strong>. При сборке последовательности во внешнем видеоредакторе укажите 24 кадра в секунду.</p>
<p>Чтобы сравнить квадрат с вертикальной композицией, откройте <a href="waterfall.md">съёмку водопада</a>.</p>
<p>Если хочется увидеть чистую форму без металлических бликов и светящихся окон, сравните результат с <a href="relief.md">каналом «Глина»</a>.</p>
`,text:"Нажмите Видео рядом с PNG или выберите Экспорт → Видео и анимация… . Укажите следующие параметры. Поле Значение Источник Облёт камеры Вид Трассировка путей Формат MP4 · H.264 Размер Из рендера Кадр/с 24 Кадров облёта 120 Поворот, ° 48 В обратную сторону Выключено Проигрывать анимацию при облёте Выключено Выборок на пиксель 24 Угол затвора, ° 90 Нажмите Экспортировать . Поворот на 48° от начальных −112° приведёт к −64°. На последнем кадре зритель увидит правый борт дока. Для короткой сцены такой дуги хватает, чтобы показать глубину ангара и удержать челнок в кадре. Сначала проверьте траекторию с 8 выборками в том же квадратном кадре. Для чистового ролика верните «Из рендера» и 24 выборки. При мерцании теней попробуйте 32. Ролик будет без звука. Если MP4 недоступен в браузере, проверьте WebM · VP9 или сохраните Кадры PNG в ZIP . При сборке последовательности во внешнем видеоредакторе укажите 24 кадра в секунду. Чтобы сравнить квадрат с вертикальной композицией, откройте съёмку водопада . Если хочется увидеть чистую форму без металлических бликов и светящихся окон, сравните результат с каналом «Глина» ."}],minutes:4,recipe:!0},{slug:"waterfall",section:"Уроки рендера",title:"Башня у водопада",lead:`<p>Снимите вертикальное видео 9:16 за пять секунд движения камеры. Начните с фиолетовой кровли слева и голубого каскада справа. По мере движения камеры башня приблизится к центру, а поток частично скроется за балконом.</p>
`,paragraphs:[{title:"Найдите точку вращения",id:"part-1",html:`<ol>
<li>В меню <button type="button" data-doc-command="demo">Файл → Примеры…</button> выберите <strong>Общий план</strong>, затем <strong>Башня водопада</strong>.</li>
<li>Откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button>. На вкладке <strong>Камера</strong> задайте <button type="button" data-doc-command="camera-target">Центр камеры</button> X <code>122</code>, Y <code>107</code>, Z <code>84</code>.</li>
<li>Раскройте <strong>Положение и движение</strong>. Укажите <button type="button" data-doc-command="azimuth">Азимут</button> <code>-82</code> и <button type="button" data-doc-command="zoom-value">Масштаб</button> <code>1.95</code>. Оставьте исходные наклон и крен. Используйте ортографию.</li>
<li>Закройте панель и перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Вертикальный · 9:16</strong>. Проверьте размер 1080 × 1920 и значение <strong>Полный рендер</strong> в поле <button type="button" data-doc-command="rt-pass">Канал</button>.</li>
</ol>
<p>Центр находится между стволом и водой. Именно вокруг этой точки пройдёт камера. Если поставить центр прямо на башню, водопад быстрее выйдет за границу кадра.</p>
`,text:"В меню Файл → Примеры… выберите Общий план , затем Башня водопада . Откройте Настройки камеры . На вкладке Камера задайте Центр камеры X 122 , Y 107 , Z 84 . Раскройте Положение и движение . Укажите Азимут -82 и Масштаб 1.95 . Оставьте исходные наклон и крен. Используйте ортографию. Закройте панель и перейдите в Рендер . На вкладке Кадр выберите Размер → Вертикальный · 9:16 . Проверьте размер 1080 × 1920 и значение Полный рендер в поле Канал . Центр находится между стволом и водой. Именно вокруг этой точки пройдёт камера. Если поставить центр прямо на башню, водопад быстрее выйдет за границу кадра."},{title:"Удержите цвет в светах",id:"part-2",html:`<p>Оставьте освещение и материалы из примера. На вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> задайте значения вручную.</p>
<table>
<thead>
<tr>
<th>Параметр</th>
<th>Значение</th>
<th>На что смотреть</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="rt-tone">Тон</button></td>
<td>ACES</td>
<td>На светлой пене остаются градации</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-exposure">Экспозиция</button></td>
<td><code>-0.95</code></td>
<td>Виден рисунок охристых скал</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-contrast">Контраст</button></td>
<td><code>1.03</code></td>
<td>Ступени лестницы отделяются от ствола</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-saturation">Насыщенность</button></td>
<td><code>1.04</code></td>
<td>Лиловая крыша выделяется на фоне тёплых стен</td>
</tr>
</tbody></table>
<p>При белых пятнах на водопаде понизьте экспозицию ещё на <code>0.15</code>. Если трава перетягивает на себя внимание, верните насыщенность к <code>0.95</code>. Для оценки цвета дождитесь окончания расчёта одного кадра.</p>
`,text:"Оставьте освещение и материалы из примера. На вкладке Эффекты задайте значения вручную. Параметр Значение На что смотреть Тон ACES На светлой пене остаются градации Экспозиция -0.95 Виден рисунок охристых скал Контраст 1.03 Ступени лестницы отделяются от ствола Насыщенность 1.04 Лиловая крыша выделяется на фоне тёплых стен При белых пятнах на водопаде понизьте экспозицию ещё на 0.15 . Если трава перетягивает на себя внимание, верните насыщенность к 0.95 . Для оценки цвета дождитесь окончания расчёта одного кадра."},{title:"Снимите дугу вдоль ущелья",id:"part-3",html:`<p>Нажмите <button type="button" data-doc-command="rt-video">Видео</button> рядом с PNG. То же окно открывается через <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="seq-source">Источник</button></td>
<td>Облёт камеры</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-engine">Вид</button></td>
<td>Трассировка путей</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-type">Формат</button></td>
<td>MP4 · H.264</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-size">Размер</button></td>
<td>Из рендера</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-fps">Кадр/с</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-count">Кадров облёта</button></td>
<td>120</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-angle">Поворот, °</button></td>
<td>28</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-reverse">В обратную сторону</button></td>
<td>Включено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-animate">Проигрывать анимацию при облёте</button></td>
<td>Выключено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-samples">Выборок на пиксель</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-shutter">Угол затвора, °</button></td>
<td>90</td>
</tr>
</tbody></table>
<p>Для пробного прохода выберите <strong>Вертикальный HD</strong> и 8 выборок. Нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. Начальный угол −82° с обратным ходом даёт в конце −110°. Каскад остаётся в кадре, а ближняя лестница смещается быстрее дальних скал.</p>
<p>Если водопад вдруг уходит за правый край, проверьте флажок <strong>В обратную сторону</strong>. Для финальной записи верните размер <strong>Из рендера</strong> и 24 выборки. При мерцании на воде увеличьте число выборок до 32.</p>
<p>В результате получится 120 кадров при 24 кадрах в секунду, то есть ровно пять секунд без звука. Если браузер не предлагает MP4, выберите доступный WebM или сохраните кадры PNG в ZIP. Звук и титры можно добавить в видеоредакторе.</p>
<p>Для сравнения попробуйте <a href="monochrome.md">чёрно-белую съёмку</a> или <a href="orbit.md">полный облёт сцены</a>.</p>
`,text:"Нажмите Видео рядом с PNG. То же окно открывается через Экспорт → Видео и анимация… . Поле Значение Источник Облёт камеры Вид Трассировка путей Формат MP4 · H.264 Размер Из рендера Кадр/с 24 Кадров облёта 120 Поворот, ° 28 В обратную сторону Включено Проигрывать анимацию при облёте Выключено Выборок на пиксель 24 Угол затвора, ° 90 Для пробного прохода выберите Вертикальный HD и 8 выборок. Нажмите Экспортировать . Начальный угол −82° с обратным ходом даёт в конце −110°. Каскад остаётся в кадре, а ближняя лестница смещается быстрее дальних скал. Если водопад вдруг уходит за правый край, проверьте флажок В обратную сторону . Для финальной записи верните размер Из рендера и 24 выборки. При мерцании на воде увеличьте число выборок до 32. В результате получится 120 кадров при 24 кадрах в секунду, то есть ровно пять секунд без звука. Если браузер не предлагает MP4, выберите доступный WebM или сохраните кадры PNG в ZIP. Звук и титры можно добавить в видеоредакторе. Для сравнения попробуйте чёрно-белую съёмку или полный облёт сцены ."}],minutes:4,recipe:!0},{slug:"viaduct",section:"Уроки рендера",title:"Под аркой моста",lead:`<p>Снимите королевский мост в «Цитадели облаков». В широкой рамке 2:1 поместятся сразу два берега. За шесть секунд дальние здания сместятся относительно парусников на переднем плане, а водопад останется у центра кадра.</p>
`,paragraphs:[{title:"Поставьте камеру у воды",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="demo">Файл → Примеры…</button> и откройте <strong>Цитадель облаков</strong> в режиме <button type="button" data-doc-command="mode-world">Мир</button>.</li>
<li>В <button type="button" data-doc-command="view-settings">Настройках камеры</button> выберите <button type="button" data-doc-command="slot">Вид 3</button> и нажмите <button type="button" data-doc-command="load-view">Вернуть</button>. У камеры будет перспектива с <button type="button" data-doc-command="fov">полем зрения</button> 38°.</li>
<li>Задайте <button type="button" data-doc-command="camera-target">центр камеры</button> X <code>-8</code>, Y <code>-268</code>, Z <code>150</code>. В группе <strong>Положение и движение</strong> введите <button type="button" data-doc-command="azimuth">азимут</button> <code>-106</code>, <button type="button" data-doc-command="pitch">наклон</button> <code>15</code> и <button type="button" data-doc-command="zoom-value">масштаб</button> <code>3.09</code>.</li>
<li>Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. В разделе <strong>Кадр</strong> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Панорама · 2:1</strong>. В <strong>Оптике</strong> оставьте <button type="button" data-doc-command="rt-projection">проекцию</button> <strong>Как в редакторе</strong>.</li>
</ol>
<p>Форма кадра и проекция настраиваются отдельно. Здесь нужно широкое изображение обычной перспективной камеры. Для обзора во все стороны есть отдельный урок <a href="panorama.md">Панорама 360°</a>.</p>
`,text:"Выберите Файл → Примеры… и откройте Цитадель облаков в режиме Мир . В Настройках камеры выберите Вид 3 и нажмите Вернуть . У камеры будет перспектива с полем зрения 38°. Задайте центр камеры X -8 , Y -268 , Z 150 . В группе Положение и движение введите азимут -106 , наклон 15 и масштаб 3.09 . Перейдите в Рендер . В разделе Кадр выберите Размер → Панорама · 2:1 . В Оптике оставьте проекцию Как в редакторе . Форма кадра и проекция настраиваются отдельно. Здесь нужно широкое изображение обычной перспективной камеры. Для обзора во все стороны есть отдельный урок Панорама 360° ."},{title:"Проверьте оба края",id:"part-2",html:`<p>В начале видно левый склон. Установите азимут <code>-88</code>, чтобы посмотреть на мост почти прямо, затем <code>-70</code>, чтобы проверить правый берег. Следите за верхом арки и за пеной у подножия водопада. Если в кадр попало слишком много неба, чуть увеличьте наклон.</p>
<p>Перед записью верните азимут <code>-106</code>. Камера начнёт движение с текущего положения.</p>
`,text:"В начале видно левый склон. Установите азимут -88 , чтобы посмотреть на мост почти прямо, затем -70 , чтобы проверить правый берег. Следите за верхом арки и за пеной у подножия водопада. Если в кадр попало слишком много неба, чуть увеличьте наклон. Перед записью верните азимут -106 . Камера начнёт движение с текущего положения."},{title:"Запишите широкое видео",id:"part-3",html:`<p>Нажмите <button type="button" data-doc-command="rt-video">Видео</button>. Для этого примера выбран WebM с кодеком VP9. При отсутствии поддержки выберите MP4 или выгрузите последовательность PNG.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="seq-type">Формат</button></td>
<td>WebM · VP9</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-size">Размер</button></td>
<td>Из рендера, 2048 × 1024</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-source">Источник</button></td>
<td>Облёт камеры</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-engine">Вид</button></td>
<td>Трассировка путей</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-fps">Кадр/с</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-count">Кадров облёта</button></td>
<td>144</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-angle">Поворот, °</button></td>
<td>36</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-reverse">В обратную сторону</button></td>
<td>Выключено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-samples">Выборок на пиксель</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-shutter">Угол затвора, °</button></td>
<td>90</td>
</tr>
</tbody></table>
<p>Проверьте в сводке 6 секунд и нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. Для сравнения посмотрите, как расположить высокую башню в <a href="airship.md">портретном кадре</a>.</p>
`,text:"Нажмите Видео . Для этого примера выбран WebM с кодеком VP9. При отсутствии поддержки выберите MP4 или выгрузите последовательность PNG. Поле Значение Формат WebM · VP9 Размер Из рендера, 2048 × 1024 Источник Облёт камеры Вид Трассировка путей Кадр/с 24 Кадров облёта 144 Поворот, ° 36 В обратную сторону Выключено Выборок на пиксель 24 Угол затвора, ° 90 Проверьте в сводке 6 секунд и нажмите Экспортировать . Для сравнения посмотрите, как расположить высокую башню в портретном кадре ."}],minutes:3,recipe:!0},{slug:"airship",section:"Уроки рендера",title:"Дирижабль над городом",lead:`<p>Снимите «Неоновый меридиан» в портретном формате 4:5. Шпиль останется в кадре, а дирижабль пересечёт фасад. Камера за это время повернётся на 20°, открывая за башней дальние кварталы.</p>
`,paragraphs:[{title:"Оставьте место для движения",id:"part-1",html:`<ol>
<li>В <button type="button" data-doc-command="demo">Файл → Примеры…</button> выберите <strong>Неоновый меридиан</strong>. Останьтесь в <button type="button" data-doc-command="mode-world">Мире</button>.</li>
<li>Откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button>, выберите <button type="button" data-doc-command="slot">Вид 4</button> и нажмите <button type="button" data-doc-command="load-view">Вернуть</button>. Оставьте перспективу и поле зрения 46°.</li>
<li>Введите <button type="button" data-doc-command="camera-target">центр камеры</button> X <code>-160</code>, Y <code>88</code>, Z <code>644</code>. В <strong>Положении и движении</strong> укажите <button type="button" data-doc-command="azimuth">азимут</button> <code>-119</code>, <button type="button" data-doc-command="pitch">наклон</button> <code>31</code> и <button type="button" data-doc-command="zoom-value">масштаб</button> <code>1.45</code>.</li>
<li>Включите <button type="button" data-doc-command="file-timeline">шкалу времени</button>. Сравните <button type="button" data-doc-command="frame-current">кадры</button> 0, 60 и 180. На последнем из них дирижабль находится левее башни. Перед съёмкой вернитесь к кадру 0.</li>
</ol>
`,text:"В Файл → Примеры… выберите Неоновый меридиан . Останьтесь в Мире . Откройте Настройки камеры , выберите Вид 4 и нажмите Вернуть . Оставьте перспективу и поле зрения 46°. Введите центр камеры X -160 , Y 88 , Z 644 . В Положении и движении укажите азимут -119 , наклон 31 и масштаб 1.45 . Включите шкалу времени . Сравните кадры 0, 60 и 180. На последнем из них дирижабль находится левее башни. Перед съёмкой вернитесь к кадру 0."},{title:"Выделите силуэт",id:"part-2",html:`<p>Включите <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <strong>Кадр</strong> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Портрет · 4:5</strong> и <button type="button" data-doc-command="rt-background">Фон</button> → <strong>Однотонный</strong>. Нажмите на <button type="button" data-doc-command="rt-backgroundColor">образец фона</button> и задайте <code>#182041</code> — RGB 24, 32, 65.</p>
<p>На вкладке <strong>Свет</strong> выключите <button type="button" data-doc-command="rt-ground">Пол</button> и установите <button type="button" data-doc-command="rt-fog">плотность тумана</button> <code>0</code>. В <strong>Эффектах</strong> укажите <button type="button" data-doc-command="rt-exposure">экспозицию</button> <code>-0.82</code> и <button type="button" data-doc-command="rt-denoise">силу шумоподавления</button> <code>0.75</code>. На тёмном фоне должны хорошо читаться хвостовое оперение и светлые окна.</p>
`,text:"Включите Рендер . На вкладке Кадр выберите Размер → Портрет · 4:5 и Фон → Однотонный . Нажмите на образец фона и задайте #182041 — RGB 24, 32, 65. На вкладке Свет выключите Пол и установите плотность тумана 0 . В Эффектах укажите экспозицию -0.82 и силу шумоподавления 0.75 . На тёмном фоне должны хорошо читаться хвостовое оперение и светлые окна."},{title:"Соедините две траектории",id:"part-3",html:`<p>Нажмите <button type="button" data-doc-command="rt-video">Видео</button>. Поворот задаёт движение камеры, а положение дирижабля редактор берёт из ключей сцены. Отметьте одновременное воспроизведение, чтобы появилось поле диапазона.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="seq-type">Формат</button></td>
<td>MP4 · H.264</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-size">Размер</button></td>
<td>Из рендера, 1080 × 1350</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-source">Источник</button></td>
<td>Облёт камеры</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-engine">Вид</button></td>
<td>Трассировка путей</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-fps">Кадр/с</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-count">Кадров облёта</button></td>
<td>240</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-angle">Поворот, °</button></td>
<td>20</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-animate">Проигрывать анимацию при облёте</button></td>
<td>Включено</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-start">Первый кадр</button></td>
<td>0</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-end">Последний кадр</button></td>
<td>239</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-samples">Выборок на пиксель</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-shutter">Угол затвора, °</button></td>
<td>90</td>
</tr>
</tbody></table>
<p>Получится 10 секунд. Для быстрой проверки траектории выберите <strong>Модель или мир</strong>. Для финальной записи верните <strong>Трассировку путей</strong> и нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. В большом мире расчёт каждого изменившегося кадра требует времени.</p>
<p>В <a href="trains.md">уроке с экспрессами</a> движется только транспорт. Для более широкого обзора попробуйте <a href="viaduct.md">съёмку моста в рамке 2:1</a>.</p>
`,text:"Нажмите Видео . Поворот задаёт движение камеры, а положение дирижабля редактор берёт из ключей сцены. Отметьте одновременное воспроизведение, чтобы появилось поле диапазона. Поле Значение Формат MP4 · H.264 Размер Из рендера, 1080 × 1350 Источник Облёт камеры Вид Трассировка путей Кадр/с 24 Кадров облёта 240 Поворот, ° 20 Проигрывать анимацию при облёте Включено Первый кадр 0 Последний кадр 239 Выборок на пиксель 24 Угол затвора, ° 90 Получится 10 секунд. Для быстрой проверки траектории выберите Модель или мир . Для финальной записи верните Трассировку путей и нажмите Экспортировать . В большом мире расчёт каждого изменившегося кадра требует времени. В уроке с экспрессами движется только транспорт. Для более широкого обзора попробуйте съёмку моста в рамке 2:1 ."}],minutes:3,recipe:!0},{slug:"trains",section:"Уроки рендера",title:"Встреча экспрессов",lead:`<p>Снимите десятисекундную петлю в «Неоновом меридиане». Камера останется на месте. Примерно через три четверти секунды два поезда окажутся рядом перед вокзалом, затем разойдутся к разным концам эстакады.</p>
`,paragraphs:[{title:"Найдите точку встречи",id:"part-1",html:`<ol>
<li>В <button type="button" data-doc-command="demo">Файл → Примеры…</button> выберите <strong>Крупный план → Неоновый меридиан</strong>. Останьтесь в режиме <button type="button" data-doc-command="mode-world">Мир</button>. Если открыли готовый урок, нужная камера уже установлена.</li>
<li>Откройте <button type="button" data-doc-command="file-timeline">Шкалу времени</button> и нажмите <button type="button" data-doc-command="frame-play">Воспроизвести</button>. Остановите движение этой же кнопкой.</li>
<li>Введите номер <button type="button" data-doc-command="frame-current">текущего кадра</button> <code>18</code>, затем <code>19</code>. Сравните середины составов. Они проходят друг мимо друга между этими кадрами.</li>
<li>В группе <strong>Экспрессы</strong> поочерёдно выберите восточный и западный составы. Смотрите на координату X в разделе <button type="button" data-doc-command="world-xyz">Положение</button>. Два поезда используют одну модель, но у каждого собственные ключи.</li>
</ol>
<table>
<thead>
<tr>
<th>Кадр</th>
<th align="right">Восточный, X</th>
<th align="right">Западный, X</th>
</tr>
</thead>
<tbody><tr>
<td>0</td>
<td align="right">−74</td>
<td align="right">269</td>
</tr>
<tr>
<td>12</td>
<td align="right">45</td>
<td align="right">173</td>
</tr>
<tr>
<td>18</td>
<td align="right">102</td>
<td align="right">116</td>
</tr>
<tr>
<td>19</td>
<td align="right">111</td>
<td align="right">106</td>
</tr>
<tr>
<td>24</td>
<td align="right">159</td>
<td align="right">59</td>
</tr>
</tbody></table>
<p>Если видите только один состав, вернитесь из его модели в <strong>Мир</strong>. Для восстановления съёмочной точки откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button>, выберите <button type="button" data-doc-command="slot">Вид 2</button> и нажмите <button type="button" data-doc-command="load-view">Вернуть</button>.</p>
`,text:"В Файл → Примеры… выберите Крупный план → Неоновый меридиан . Останьтесь в режиме Мир . Если открыли готовый урок, нужная камера уже установлена. Откройте Шкалу времени и нажмите Воспроизвести . Остановите движение этой же кнопкой. Введите номер текущего кадра 18 , затем 19 . Сравните середины составов. Они проходят друг мимо друга между этими кадрами. В группе Экспрессы поочерёдно выберите восточный и западный составы. Смотрите на координату X в разделе Положение . Два поезда используют одну модель, но у каждого собственные ключи. Кадр Восточный, X Западный, X 0 −74 269 12 45 173 18 102 116 19 111 106 24 159 59 Если видите только один состав, вернитесь из его модели в Мир . Для восстановления съёмочной точки откройте Настройки камеры , выберите Вид 2 и нажмите Вернуть ."},{title:"Подготовьте петлю",id:"part-2",html:`<p>В окне <button type="button" data-doc-command="frame-config">Диапазон и скорость</button> проверьте <button type="button" data-doc-command="frame-start">начало</button> <code>0</code>, <button type="button" data-doc-command="frame-end">конец</button> <code>239</code>, <button type="button" data-doc-command="frame-fps">частоту</button> <code>24</code> и <button type="button" data-doc-command="frame-interpolate">интерполяцию позиции</button>. В контрольной точке 240 составы уже вернулись к исходным координатам. Оставьте её за границей ролика, чтобы при повторе не появлялась заминка.</p>
<p>Для другого ракурса попробуйте <strong>Вид 4</strong>. Над высотными домами движется дирижабль. Его положение также возвращается в исходную точку за 240 кадров.</p>
`,text:"В окне Диапазон и скорость проверьте начало 0 , конец 239 , частоту 24 и интерполяцию позиции . В контрольной точке 240 составы уже вернулись к исходным координатам. Оставьте её за границей ролика, чтобы при повторе не появлялась заминка. Для другого ракурса попробуйте Вид 4 . Над высотными домами движется дирижабль. Его положение также возвращается в исходную точку за 240 кадров."},{title:"Запишите ролик без движения камеры",id:"part-3",html:`<p>Выберите <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>. Настройте экспорт по таблице. Для примера использован быстрый рабочий вид с растровым освещением.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="seq-type">Формат</button></td>
<td>MP4 · H.264 или WebM · VP9</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-engine">Вид</button></td>
<td>Модель или мир</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-size">Размер</button></td>
<td>Стандарт · 4:3, 1440 × 1080</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-fps">Кадр/с</button></td>
<td>24</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-source">Источник</button></td>
<td>Ключевые кадры</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-start">Первый кадр</button></td>
<td>0</td>
</tr>
<tr>
<td><button type="button" data-doc-command="seq-end">Последний кадр</button></td>
<td>239</td>
</tr>
</tbody></table>
<p>В сводке должно получиться 240 кадров и 10 секунд. Нажмите <button type="button" data-doc-command="seq-submit">Экспортировать</button>. Если нужен свет с отражениями, сначала проверьте небольшой фрагмент 12–24 в режиме <strong>Трассировка путей</strong>. Для движения камеры вместе с объектами посмотрите <a href="orbit.md">урок облёта</a>.</p>
<p>Как собран город из повторяющихся элементов, объясняет глава <a href="worlds.md">Большие миры 1024³</a>.</p>
`,text:"Выберите Экспорт → Видео и анимация… . Настройте экспорт по таблице. Для примера использован быстрый рабочий вид с растровым освещением. Поле Значение Формат MP4 · H.264 или WebM · VP9 Вид Модель или мир Размер Стандарт · 4:3, 1440 × 1080 Кадр/с 24 Источник Ключевые кадры Первый кадр 0 Последний кадр 239 В сводке должно получиться 240 кадров и 10 секунд. Нажмите Экспортировать . Если нужен свет с отражениями, сначала проверьте небольшой фрагмент 12–24 в режиме Трассировка путей . Для движения камеры вместе с объектами посмотрите урок облёта . Как собран город из повторяющихся элементов, объясняет глава Большие миры 1024³ ."}],minutes:3,recipe:!0},{slug:"studio",section:"Уроки рендера",title:"Предметное фото в студии",lead:`<p>Поставьте маяк на светлый фон с мягкой тенью и едва заметным отражением. Такой снимок удобно использовать в каталоге моделей. Силуэт острова и мелкие детали причала должны читаться и в уменьшении.</p>
`,paragraphs:[{title:"Подготовьте квадрат",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Маяк</strong>.</li>
<li>Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-pass">Канал</button> → <strong>Полный рендер</strong> и <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Квадрат · 1:1</strong>. Убедитесь, что <button type="button" data-doc-command="rt-transparent">Прозрачный фон</button> выключен.</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-optics">Оптика</button> оставьте <button type="button" data-doc-command="rt-projection">Проекция</button> → <strong>Как в редакторе</strong> и <button type="button" data-doc-command="rt-aperture">Диафрагма</button> → <code>0</code>. Сравните свободное место над флагом и под лодкой. При необходимости сдвиньте вид средней кнопкой мыши.</li>
</ol>
`,text:"Откройте Файл → Примеры… → Общий план → Маяк . Перейдите в Рендер . На вкладке Кадр выберите Канал → Полный рендер и Размер → Квадрат · 1:1 . Убедитесь, что Прозрачный фон выключен. На вкладке Оптика оставьте Проекция → Как в редакторе и Диафрагма → 0 . Сравните свободное место над флагом и под лодкой. При необходимости сдвиньте вид средней кнопкой мыши."},{title:"Смягчите тень",id:"part-2",html:`<p>На вкладке <button type="button" data-doc-command="rt-tab-light">Свет</button> выберите <button type="button" data-doc-command="rt-schemes">Схемы</button> → <strong>Студия</strong>. Разверните <strong>Диск и тени</strong>. У этой схемы <button type="button" data-doc-command="rt-sunSize">Радиус</button> равен <code>12</code> градусам. Такой размер источника помогает смягчить края теней под деревьями.</p>
<p>Включите <button type="button" data-doc-command="rt-ground">Пол</button>, нажмите на <button type="button" data-doc-command="rt-groundColor">образец цвета</button> в его заголовке и задайте светлый серо-голубой оттенок <code>#DDE4EA</code>. Если системный выбор цвета показывает только RGB, введите <code>221</code>, <code>228</code> и <code>234</code>.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="rt-groundLevel">Пол → Уровень Z</button></td>
<td><code>0</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-groundGloss">Пол → Зеркальность</button></td>
<td><code>0.12</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-groundRoughness">Пол → Шероховатость</button></td>
<td><code>0.45</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-exposure">Эффекты → Экспозиция</button></td>
<td><code>-0.65</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-contrast">Эффекты → Контраст</button></td>
<td><code>1.02</code></td>
</tr>
</tbody></table>
<p>Параметр шероховатости появляется при ненулевой зеркальности. Проверьте нижнюю кромку воды. Под ней должно быть мягкое пятно без чёткого второго острова.</p>
`,text:"На вкладке Свет выберите Схемы → Студия . Разверните Диск и тени . У этой схемы Радиус равен 12 градусам. Такой размер источника помогает смягчить края теней под деревьями. Включите Пол , нажмите на образец цвета в его заголовке и задайте светлый серо-голубой оттенок #DDE4EA . Если системный выбор цвета показывает только RGB, введите 221 , 228 и 234 . Поле Значение Пол → Уровень Z 0 Пол → Зеркальность 0.12 Пол → Шероховатость 0.45 Эффекты → Экспозиция -0.65 Эффекты → Контраст 1.02 Параметр шероховатости появляется при ненулевой зеркальности. Проверьте нижнюю кромку воды. Под ней должно быть мягкое пятно без чёткого второго острова."},{title:"Проверьте белые участки",id:"part-3",html:`<p>В разделе <strong>Кадр → Качество</strong> введите <code>96</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>. Когда расчёт завершится, сравните белую кладку башни с фоном. Если граница теряется, немного затемните цвет пола. Если пропали грани самой кладки, уменьшите экспозицию на <code>0.2</code>.</p>
<p>Сохраните результат кнопкой <button type="button" data-doc-command="rt-save">PNG</button>. Для печатного каталога задайте <strong>Свой размер</strong> 3000 × 3000 и нажмите <button type="button" data-doc-command="rt-photo">Фото</button>. Для отдельного объекта без пола и тени пригодится <a href="alpha.md">прозрачный PNG</a>.</p>
`,text:"В разделе Кадр → Качество введите 96 в поле Выборок . Когда расчёт завершится, сравните белую кладку башни с фоном. Если граница теряется, немного затемните цвет пола. Если пропали грани самой кладки, уменьшите экспозицию на 0.2 . Сохраните результат кнопкой PNG . Для печатного каталога задайте Свой размер 3000 × 3000 и нажмите Фото . Для отдельного объекта без пола и тени пригодится прозрачный PNG ."}],minutes:3,recipe:!0},{slug:"night",section:"Уроки рендера",title:"Ночной свет и неон",lead:`<p>Снимите геотермальную станцию после заката. Холодный свет обозначит силуэт скал, а оранжевые трубы и голубые окна станут главными деталями.</p>
`,paragraphs:[{title:"Подготовьте сцену",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Геотермальная станция</strong>.</li>
<li>Проверьте, что виден слой <strong>Пар</strong>. Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Full HD · 16:9</strong>.</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-light">Свет</button> выберите <button type="button" data-doc-command="rt-schemes">Схемы</button> → <strong>Ночь</strong>. Сравните освещённую крышу и основание здания. Теперь поднимите яркость неба, чтобы из темноты вышли горные гряды.</li>
</ol>
<table>
<thead>
<tr>
<th>Раздел</th>
<th>Параметр</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td>Солнце</td>
<td><button type="button" data-doc-command="rt-sunYaw">Азимут</button></td>
<td><code>115</code>°</td>
</tr>
<tr>
<td>Солнце</td>
<td><button type="button" data-doc-command="rt-sunPitch">Высота</button></td>
<td><code>26</code>°</td>
</tr>
<tr>
<td>Солнце</td>
<td><button type="button" data-doc-command="rt-sunPower">Сила света</button></td>
<td><code>0.5</code></td>
</tr>
<tr>
<td>Окружение</td>
<td><button type="button" data-doc-command="rt-skyPower">Сила неба</button></td>
<td><code>0.98</code></td>
</tr>
<tr>
<td>Эффекты</td>
<td><button type="button" data-doc-command="rt-exposure">Экспозиция</button></td>
<td><code>-0.04</code></td>
</tr>
</tbody></table>
<p>Синий свет здесь работает как контровой. Он подчёркивает верх башни и пар над трубами. Внутреннюю подсветку уже дают материалы модели.</p>
`,text:"Выберите Файл → Примеры… → Общий план → Геотермальная станция . Проверьте, что виден слой Пар . Перейдите в Рендер . На вкладке Кадр выберите Размер → Full HD · 16:9 . На вкладке Свет выберите Схемы → Ночь . Сравните освещённую крышу и основание здания. Теперь поднимите яркость неба, чтобы из темноты вышли горные гряды. Раздел Параметр Значение Солнце Азимут 115 ° Солнце Высота 26 ° Солнце Сила света 0.5 Окружение Сила неба 0.98 Эффекты Экспозиция -0.04 Синий свет здесь работает как контровой. Он подчёркивает верх башни и пар над трубами. Внутреннюю подсветку уже дают материалы модели."},{title:"Добавьте ореол",id:"part-2",html:`<p>На вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> включите и раскройте <button type="button" data-doc-command="rt-bloomEnabled">Свечение</button>. Задайте значения для полей <button type="button" data-doc-command="rt-bloom">Сила ореола</button> <code>0.27</code>, <button type="button" data-doc-command="rt-threshold">Порог</button> <code>1.05</code> и <button type="button" data-doc-command="rt-radius">Радиус, px</button> <code>9</code>. Выключите и снова включите свечение, сохранив параметры.</p>
<p>Ореол размывает яркие участки на изображении. Чтобы на самом деле осветить соседние поверхности, нужен <a href="materials.md">материал «Свечение»</a>. Его удобно искать через <code>Alt</code> и щелчок по нужной детали.</p>
`,text:"На вкладке Эффекты включите и раскройте Свечение . Задайте значения для полей Сила ореола 0.27 , Порог 1.05 и Радиус, px 9 . Выключите и снова включите свечение, сохранив параметры. Ореол размывает яркие участки на изображении. Чтобы на самом деле осветить соседние поверхности, нужен материал «Свечение» . Его удобно искать через Alt и щелчок по нужной детали."},{title:"Очистите тёмные участки",id:"part-3",html:`<p>В разделе <strong>Кадр → Качество</strong> оставьте исходное значение поля <button type="button" data-doc-command="rt-bounces">Глубина луча</button> — <code>22</code>. Несколько клубов пара могут многократно пересекать один луч. При низкой глубине у облаков появляются тёмные ободки.</p>
<p>Сначала укажите <code>128</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>. Проверьте границу пара и ночного неба. Если точки всё ещё заметны, попробуйте 256 выборок и <a href="denoise.md">фильтр шума</a>. Если оранжевые магистрали слились, поднимите порог до <code>1.4</code>. После статуса «Готово» нажмите <button type="button" data-doc-command="rt-save">PNG</button>.</p>
`,text:"В разделе Кадр → Качество оставьте исходное значение поля Глубина луча — 22 . Несколько клубов пара могут многократно пересекать один луч. При низкой глубине у облаков появляются тёмные ободки. Сначала укажите 128 в поле Выборок . Проверьте границу пара и ночного неба. Если точки всё ещё заметны, попробуйте 256 выборок и фильтр шума . Если оранжевые магистрали слились, поднимите порог до 1.4 . После статуса «Готово» нажмите PNG ."}],minutes:2,recipe:!0},{slug:"shadows",section:"Уроки рендера",title:"Длинные тени на закате",lead:`<p>Поставьте низкое солнце слева от «Крылатого стража». Рельеф маски станет заметнее, а от основания святилища вправо протянется длинная холодная тень.</p>
`,paragraphs:[{title:"Оставьте место для тени",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> и выберите <strong>Общий план → Крылатый страж</strong>. Сохраните исходную ортографию.</li>
<li>Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Full HD · 16:9</strong>. Горизонтальная рамка оставляет место справа от храма.</li>
<li>Выключите <button type="button" data-doc-command="rt-transparent">Прозрачный фон</button>, чтобы видеть пол и тень. На вкладке <button type="button" data-doc-command="rt-tab-light">Свет</button> включите <button type="button" data-doc-command="rt-ground">Пол</button>. Проверьте, что <button type="button" data-doc-command="rt-groundLevel">Уровень Z</button> равен <code>0</code>.</li>
<li>Нажмите на <button type="button" data-doc-command="rt-groundColor">образец цвета пола</button> и выберите цвет <code>#9D8F89</code>. В RGB это <code>157</code>, <code>143</code> и <code>137</code>.</li>
</ol>
`,text:"Откройте Файл → Примеры… и выберите Общий план → Крылатый страж . Сохраните исходную ортографию. Перейдите в Рендер . На вкладке Кадр выберите Размер → Full HD · 16:9 . Горизонтальная рамка оставляет место справа от храма. Выключите Прозрачный фон , чтобы видеть пол и тень. На вкладке Свет включите Пол . Проверьте, что Уровень Z равен 0 . Нажмите на образец цвета пола и выберите цвет #9D8F89 . В RGB это 157 , 143 и 137 ."},{title:"Настройте низкий свет",id:"part-2",html:`<p>На вкладке <strong>Свет</strong> выберите <button type="button" data-doc-command="rt-schemes">Схемы</button> → <strong>Закат</strong>, затем внесите изменения. Если после ручной настройки снова выбрать схему, она вернёт свои углы и плотность тумана.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="rt-sunYaw">Солнце → Азимут</button></td>
<td><code>-168</code>°</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-sunPitch">Солнце → Высота</button></td>
<td><code>16</code>°</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-sunSize">Солнце → Диск и тени → Радиус</button></td>
<td><code>4</code>°</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-fog">Туман → Плотность</button></td>
<td><code>0</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-exposure">Эффекты → Экспозиция</button></td>
<td><code>-0.8</code></td>
</tr>
</tbody></table>
<p>Проверьте, что <button type="button" data-doc-command="rt-shadows">Тени</button> включены. Уберите туман, чтобы сравнить освещённые и затенённые ступени без дымки.</p>
`,text:"На вкладке Свет выберите Схемы → Закат , затем внесите изменения. Если после ручной настройки снова выбрать схему, она вернёт свои углы и плотность тумана. Поле Значение Солнце → Азимут -168 ° Солнце → Высота 16 ° Солнце → Диск и тени → Радиус 4 ° Туман → Плотность 0 Эффекты → Экспозиция -0.8 Проверьте, что Тени включены. Уберите туман, чтобы сравнить освещённые и затенённые ступени без дымки."},{title:"Два приёма для работы с формой",id:"part-3",html:`<p>Поднимите высоту солнца с <code>16</code> до <code>45</code> градусов. Тень укоротится. Верните <code>16</code> и измените радиус с <code>4</code> до <code>12</code> градусов. Длина сохранится примерно той же, но край станет мягче.</p>
<p>Для кадра с чётким силуэтом крыла верните радиус <code>4</code>. Если орнамент затенён слишком сильно, увеличьте значение поля <button type="button" data-doc-command="rt-skyPower">Сила неба</button> с <code>0.78</code> до <code>1</code>.</p>
<p>В разделе <strong>Кадр → Качество</strong> введите <code>96</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>. Дождитесь завершения расчёта и нажмите <button type="button" data-doc-command="rt-save">PNG</button>. На <a href="studio.md">студийной фотографии</a> можно сравнить ту же технику с более высоким и мягким светом.</p>
`,text:"Поднимите высоту солнца с 16 до 45 градусов. Тень укоротится. Верните 16 и измените радиус с 4 до 12 градусов. Длина сохранится примерно той же, но край станет мягче. Для кадра с чётким силуэтом крыла верните радиус 4 . Если орнамент затенён слишком сильно, увеличьте значение поля Сила неба с 0.78 до 1 . В разделе Кадр → Качество введите 96 в поле Выборок . Дождитесь завершения расчёта и нажмите PNG . На студийной фотографии можно сравнить ту же технику с более высоким и мягким светом."}],minutes:3,recipe:!0},{slug:"macro",section:"Уроки рендера",title:"Макро с точным фокусом",lead:`<p>Снимите повозку у городских ворот. Резким останется белый навес над грузом, а ветви, вода и башни постепенно уйдут в размытие. Город станет похож на миниатюрный макет.</p>
`,paragraphs:[{title:"Поставьте камеру над мостом",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Город за стеной</strong>.</li>
<li>Откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button> над холстом. На вкладке <strong>Камера</strong> задайте <button type="button" data-doc-command="camera-target">Центр камеры</button> X <code>106</code>, Y <code>24</code>, Z <code>25</code>.</li>
<li>В группе <strong>Положение и движение</strong> укажите <button type="button" data-doc-command="azimuth">Азимут</button> <code>-55</code>, <button type="button" data-doc-command="pitch">Наклон</button> <code>32</code> и <button type="button" data-doc-command="zoom-value">Масштаб</button> <code>4.8</code>. Оставьте ортографию.</li>
<li>Закройте настройки и перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Свой размер</strong> и задайте 1500 × 1000. На вкладке <button type="button" data-doc-command="rt-tab-optics">Оптика</button> в поле <button type="button" data-doc-command="rt-projection">Проекция</button> выберите <strong>Как в редакторе</strong>.</li>
</ol>
<p>При диафрагме <code>0</code> весь кадр должен быть резким. Убедитесь, что мост идёт по диагонали из нижней части изображения к воротам.</p>
`,text:"Выберите Файл → Примеры… → Общий план → Город за стеной . Откройте Настройки камеры над холстом. На вкладке Камера задайте Центр камеры X 106 , Y 24 , Z 25 . В группе Положение и движение укажите Азимут -55 , Наклон 32 и Масштаб 4.8 . Оставьте ортографию. Закройте настройки и перейдите в Рендер . На вкладке Кадр выберите Размер → Свой размер и задайте 1500 × 1000. На вкладке Оптика в поле Проекция выберите Как в редакторе . При диафрагме 0 весь кадр должен быть резким. Убедитесь, что мост идёт по диагонали из нижней части изображения к воротам."},{title:"Разделите планы",id:"part-2",html:`<p>На вкладке <strong>Оптика</strong> раскройте <strong>Глубина резкости</strong>. Снимите флажок <button type="button" data-doc-command="rt-focusLocked">Фиксировать глубину</button>. Установите <button type="button" data-doc-command="rt-aperture">Диафрагма</button> → <code>1.4</code> и <button type="button" data-doc-command="rt-focus">Сдвиг фокуса</button> → <code>-3</code>.</p>
<p>Взгляните на край белого навеса и на фонари по бокам повозки. Задние башни и лодка слева должны стать мягче. Если хочется разглядеть гербы над воротами, прикройте диафрагму до <code>0.7</code>.</p>
`,text:"На вкладке Оптика раскройте Глубина резкости . Снимите флажок Фиксировать глубину . Установите Диафрагма → 1.4 и Сдвиг фокуса → -3 . Взгляните на край белого навеса и на фонари по бокам повозки. Задние башни и лодка слева должны стать мягче. Если хочется разглядеть гербы над воротами, прикройте диафрагму до 0.7 ."},{title:"Переведите фокус",id:"part-3",html:`<ol>
<li>Щёлкните по красному знамени справа от арки. Дождитесь, когда станет виден узор на полотне.</li>
<li>Щёлкните по белому навесу повозки. Для точного повторения исходного снимка снова введите сдвиг <code>-3</code>.</li>
<li>В разделе <strong>Кадр → Качество</strong> укажите <code>128</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button> и дождитесь завершения расчёта. Проверьте, не осталось ли яркого зерна на размытых фонарях. При необходимости повысьте число выборок до 256 и сравните результат <a href="denoise.md">до и после фильтра</a>.</li>
<li>Сохраните снимок кнопкой <button type="button" data-doc-command="rt-save">PNG</button>.</li>
</ol>
<blockquote>
<p>Для серии снимков можно включить <strong>Фиксировать глубину</strong>. Тогда случайный щелчок не изменит расстояние фокусировки. Если подъехали к мосту ближе, нажмите <strong>Выбрать точку фокуса</strong> и заново укажите деталь.</p>
</blockquote>
`,text:"Щёлкните по красному знамени справа от арки. Дождитесь, когда станет виден узор на полотне. Щёлкните по белому навесу повозки. Для точного повторения исходного снимка снова введите сдвиг -3 . В разделе Кадр → Качество укажите 128 в поле Выборок и дождитесь завершения расчёта. Проверьте, не осталось ли яркого зерна на размытых фонарях. При необходимости повысьте число выборок до 256 и сравните результат до и после фильтра . Сохраните снимок кнопкой PNG . Для серии снимков можно включить Фиксировать глубину . Тогда случайный щелчок не изменит расстояние фокусировки. Если подъехали к мосту ближе, нажмите Выбрать точку фокуса и заново укажите деталь."}],minutes:3,recipe:!0},{slug:"alpha",section:"Уроки рендера",title:"Прозрачный PNG",lead:`<p>Подготовьте орбитальную верфь для монтажа на другой фон. На готовом изображении фон будет виден и вокруг станции, и сквозь проём в центре дока.</p>
`,paragraphs:[{title:"Снимите силуэт",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Орбитальная верфь</strong> и перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>.</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> в разделе <strong>Изображение</strong> выберите <button type="button" data-doc-command="rt-pass">Канал</button> → <strong>Полный рендер</strong> и <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Квадрат · 1:1</strong>. Убедитесь, что кран и антенны помещаются целиком.</li>
<li>Включите <button type="button" data-doc-command="rt-transparent">Прозрачный фон</button>. Цвет окружения за верфью исчезнет. Свет и отражения на самой модели сохранятся. В этом примере пол уже выключен.</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> выключите <button type="button" data-doc-command="rt-bloomEnabled">Свечение</button>. Так проще проверить силуэт отдельных балок и огней. Светящиеся материалы сохранят свой цвет.</li>
</ol>
`,text:"Откройте Файл → Примеры… → Общий план → Орбитальная верфь и перейдите в Рендер . На вкладке Кадр в разделе Изображение выберите Канал → Полный рендер и Размер → Квадрат · 1:1 . Убедитесь, что кран и антенны помещаются целиком. Включите Прозрачный фон . Цвет окружения за верфью исчезнет. Свет и отражения на самой модели сохранятся. В этом примере пол уже выключен. На вкладке Эффекты выключите Свечение . Так проще проверить силуэт отдельных балок и огней. Светящиеся материалы сохранят свой цвет."},{title:"Проверьте края",id:"part-2",html:`<p>В разделе <strong>Кадр → Качество</strong> введите <code>96</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>. Дождитесь «Готово» и сохраните кадр кнопкой <button type="button" data-doc-command="rt-save">PNG</button>. У файла размер 1080 × 1080 пикселей. Прозрачность каждого пикселя хранится в альфа-канале.</p>
<p>Откройте PNG в графическом редакторе. Подложите сначала белый слой, затем тёмно-синий. Посмотрите на антенны, стрелу крана и просвет между опорами верфи. В отверстиях должен быть виден цвет подложки. В обычном просмотрщике прозрачные участки могут выглядеть чёрными или белыми.</p>
`,text:"В разделе Кадр → Качество введите 96 в поле Выборок . Дождитесь «Готово» и сохраните кадр кнопкой PNG . У файла размер 1080 × 1080 пикселей. Прозрачность каждого пикселя хранится в альфа-канале. Откройте PNG в графическом редакторе. Подложите сначала белый слой, затем тёмно-синий. Посмотрите на антенны, стрелу крана и просвет между опорами верфи. В отверстиях должен быть виден цвет подложки. В обычном просмотрщике прозрачные участки могут выглядеть чёрными или белыми."},{title:"Если нужен другой формат",id:"part-3",html:`<ul>
<li>Для крупного плаката выберите <strong>Свой размер</strong> и задайте, например, 4000 × 4000. Сохраните через <button type="button" data-doc-command="rt-photo">Фото</button>. Рядом с обычной кнопкой PNG проверьте фактический размер предпросмотра.</li>
<li>Для монтажа движения с прозрачностью откройте <button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button>. Выберите <button type="button" data-doc-command="seq-type">Формат</button> → <strong>Кадры PNG в ZIP</strong> и <button type="button" data-doc-command="seq-engine">Вид</button> → <strong>Трассировка путей</strong>. Проверьте первый кадр архива на цветной подложке.</li>
<li>В JPEG, MP4 и WebM из редактора фон непрозрачен. Если тень под объектом нужна прямо в изображении, попробуйте <a href="studio.md">студийную съёмку на светлом полу</a>.</li>
</ul>
`,text:"Для крупного плаката выберите Свой размер и задайте, например, 4000 × 4000. Сохраните через Фото . Рядом с обычной кнопкой PNG проверьте фактический размер предпросмотра. Для монтажа движения с прозрачностью откройте Экспорт → Видео и анимация… . Выберите Формат → Кадры PNG в ZIP и Вид → Трассировка путей . Проверьте первый кадр архива на цветной подложке. В JPEG, MP4 и WebM из редактора фон непрозрачен. Если тень под объектом нужна прямо в изображении, попробуйте студийную съёмку на светлом полу ."}],minutes:2,recipe:!0},{slug:"panorama",section:"Уроки рендера",title:"Панорама 360°",lead:`<p>Поставьте зрителя на набережную «Города за стеной». Впереди будет лестница к башням и часам, по сторонам — рыночные навесы, за спиной — вода.</p>
`,paragraphs:[{title:"Войдите в город",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Город за стеной</strong>. Оставьте ортографию.</li>
<li>Откройте <button type="button" data-doc-command="view-settings">Настройки камеры</button>. На вкладке <strong>Камера</strong> найдите <button type="button" data-doc-command="camera-target">Центр камеры</button> и укажите X <code>106</code>, Y <code>133</code>, Z <code>32</code>.</li>
<li>Раскройте <strong>Положение и движение</strong>. Задайте <button type="button" data-doc-command="azimuth">Азимут</button> <code>-90</code>, <button type="button" data-doc-command="pitch">Наклон</button> <code>0</code>, <button type="button" data-doc-command="roll">Крен</button> <code>0</code>, <button type="button" data-doc-command="zoom-value">Масштаб</button> <code>7.95</code>.</li>
<li>Закройте настройки и перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>. На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> в поле <button type="button" data-doc-command="rt-sizeMode">Размер</button> выберите <strong>Панорама · 2:1</strong>. Ширина составит 2048 пикселей, высота — 1024.</li>
</ol>
<p>Центр камеры задаёт точку, на которую направлен взгляд. Масштаб определяет, насколько близко к ней находится наблюдатель. После этих настроек не нажимайте <code>5</code> — команда вернёт общий план города.</p>
`,text:"Откройте Файл → Примеры… → Общий план → Город за стеной . Оставьте ортографию. Откройте Настройки камеры . На вкладке Камера найдите Центр камеры и укажите X 106 , Y 133 , Z 32 . Раскройте Положение и движение . Задайте Азимут -90 , Наклон 0 , Крен 0 , Масштаб 7.95 . Закройте настройки и перейдите в Рендер . На вкладке Кадр в поле Размер выберите Панорама · 2:1 . Ширина составит 2048 пикселей, высота — 1024. Центр камеры задаёт точку, на которую направлен взгляд. Масштаб определяет, насколько близко к ней находится наблюдатель. После этих настроек не нажимайте 5 — команда вернёт общий план города."},{title:"Разверните сферу",id:"part-2",html:`<p>На вкладке <button type="button" data-doc-command="rt-tab-optics">Оптика</button> в группе <strong>Камера</strong> выберите <button type="button" data-doc-command="rt-projection">Проекция</button> → <strong>Панорама</strong>, затем задайте <button type="button" data-doc-command="rt-fov">Угол обзора</button> <code>360</code>°. В разделе <strong>Глубина резкости</strong> оставьте поле <button type="button" data-doc-command="rt-aperture">Диафрагма</button> на <code>0</code>. Размер 2:1 задаёт форму изображения, а проекция и угол обеспечивают полный обзор.</p>
<p>На вкладке <button type="button" data-doc-command="rt-tab-light">Свет</button> в группе <strong>Солнце → Диск и тени</strong> выключите <button type="button" data-doc-command="rt-sunDisk">Диск солнца</button>. Солнце продолжит освещать крыши, яркий круг на небе исчезнет. В разделе <strong>Кадр → Качество</strong> введите <code>96</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>.</p>
`,text:"На вкладке Оптика в группе Камера выберите Проекция → Панорама , затем задайте Угол обзора 360 °. В разделе Глубина резкости оставьте поле Диафрагма на 0 . Размер 2:1 задаёт форму изображения, а проекция и угол обеспечивают полный обзор. На вкладке Свет в группе Солнце → Диск и тени выключите Диск солнца . Солнце продолжит освещать крыши, яркий круг на небе исчезнет. В разделе Кадр → Качество введите 96 в поле Выборок ."},{title:"Проверьте изображение",id:"part-3",html:`<p>В плоской развёртке небо и земля растянуты у верхнего и нижнего краёв. Это нормально для сферического изображения. Если вместо набережной видна сплошная стена, проверьте масштаб <code>7.95</code>, центр камеры и знак азимута. Если горизонт уходит в сторону, обнулите крен и наклон.</p>
<p>Дождитесь окончания расчёта и нажмите <button type="button" data-doc-command="rt-save">PNG</button>. Откройте файл в просмотрщике панорам. При ручном выборе формата укажите полную сферу 360° × 180° в равнопромежуточной проекции. Сделайте круг и проверьте стык левого и правого краёв.</p>
<p>В этом снимке зритель оглядывается из одной точки. Чтобы показать город снаружи со всех сторон, запишите <a href="orbit.md">облёт камеры</a>.</p>
`,text:"В плоской развёртке небо и земля растянуты у верхнего и нижнего краёв. Это нормально для сферического изображения. Если вместо набережной видна сплошная стена, проверьте масштаб 7.95 , центр камеры и знак азимута. Если горизонт уходит в сторону, обнулите крен и наклон. Дождитесь окончания расчёта и нажмите PNG . Откройте файл в просмотрщике панорам. При ручном выборе формата укажите полную сферу 360° × 180° в равнопромежуточной проекции. Сделайте круг и проверьте стык левого и правого краёв. В этом снимке зритель оглядывается из одной точки. Чтобы показать город снаружи со всех сторон, запишите облёт камеры ."}],minutes:3,recipe:!0},{slug:"relief",section:"Уроки рендера",title:"Архитектурный макет",lead:`<p>Превратите «Цитадель облаков» в однотонную модель для оценки формы. Посмотрите, как без окраски читаются пролёты моста, террасы и рельеф купола. В конце верните исходные материалы одним переключателем.</p>
`,paragraphs:[{title:"Отделите форму от цвета",id:"part-1",html:`<ol>
<li>Откройте <button type="button" data-doc-command="demo">Файл → Примеры…</button> и выберите <strong>Общий план → Цитадель облаков</strong>. Нажмите <button type="button" data-doc-command="mode-render">Рендер</button> в режиме <strong>Мир</strong>, чтобы в кадр попала вся сцена.</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Портрет · 4:5</strong>. Разрешение составит 1080 × 1350. Над шпилем и под портом останется воздух.</li>
<li>Выберите <button type="button" data-doc-command="rt-pass">Канал</button> → <strong>Глина</strong>. В группе <strong>Геометрия и линии</strong> сохраните форму <strong>Куб</strong>. В этом уроке меняется способ расчёта материала. Все воксели, ступени и стыки остаются на месте.</li>
</ol>
<p>На этом канале светящиеся окна теряют своё свечение, металл перестаёт блестеть. Если достаточно убрать насыщенность, сохранив фактуру металла и блики, лучше применить <a href="monochrome.md">монохромную обработку</a>.</p>
`,text:"Откройте Файл → Примеры… и выберите Общий план → Цитадель облаков . Нажмите Рендер в режиме Мир , чтобы в кадр попала вся сцена. На вкладке Кадр выберите Размер → Портрет · 4:5 . Разрешение составит 1080 × 1350. Над шпилем и под портом останется воздух. Выберите Канал → Глина . В группе Геометрия и линии сохраните форму Куб . В этом уроке меняется способ расчёта материала. Все воксели, ступени и стыки остаются на месте. На этом канале светящиеся окна теряют своё свечение, металл перестаёт блестеть. Если достаточно убрать насыщенность, сохранив фактуру металла и блики, лучше применить монохромную обработку ."},{title:"Проявите ступени боковым светом",id:"part-2",html:`<p>На вкладке <button type="button" data-doc-command="rt-tab-light">Свет</button> откройте <button type="button" data-doc-command="rt-schemes">Схемы</button> и выберите <strong>Студия</strong>. Затем измените параметры.</p>
<table>
<thead>
<tr>
<th>Поле</th>
<th>Значение</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="rt-sunYaw">Азимут солнца</button></td>
<td>−140°</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-sunPitch">Высота солнца</button></td>
<td>31°</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-groundColor">Цвет пола</button></td>
<td><code>#64738A</code>, RGB 100, 115, 138</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-groundGloss">Зеркальность</button></td>
<td>0</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-exposure">Экспозиция</button></td>
<td>−0,82</td>
</tr>
<tr>
<td><button type="button" data-doc-command="rt-contrast">Контраст</button></td>
<td>1,07</td>
</tr>
</tbody></table>
<p>На вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> отключите <button type="button" data-doc-command="rt-bloomEnabled">Свечение</button>. Проверьте кромки белых террас. Между соседними уступами должна оставаться тонкая полоса тени. Если верх сливается с фасадом, попробуйте чуть опустить солнце.</p>
`,text:"На вкладке Свет откройте Схемы и выберите Студия . Затем измените параметры. Поле Значение Азимут солнца −140° Высота солнца 31° Цвет пола #64738A , RGB 100, 115, 138 Зеркальность 0 Экспозиция −0,82 Контраст 1,07 На вкладке Эффекты отключите Свечение . Проверьте кромки белых террас. Между соседними уступами должна оставаться тонкая полоса тени. Если верх сливается с фасадом, попробуйте чуть опустить солнце."},{title:"Сравните с цветной версией",id:"part-3",html:`<p>Поставьте <button type="button" data-doc-command="rt-samples">96 выборок</button>, дождитесь готовности и сохраните <button type="button" data-doc-command="rt-save">PNG</button>. Затем верните <strong>Канал → Полный рендер</strong>. Материалы вернутся при том же освещении. Для второй фотографии оставьте прежнюю точку съёмки.</p>
<p>На иллюстрации к уроку слева показан исходный цветной пример, справа — готовый макет со студийным светом. Двигайте разделитель вдоль арок моста. Если на устройстве не помещается вся геометрия, попробуйте тот же приём с небольшой моделью <strong>Город за стеной</strong>.</p>
`,text:"Поставьте 96 выборок , дождитесь готовности и сохраните PNG . Затем верните Канал → Полный рендер . Материалы вернутся при том же освещении. Для второй фотографии оставьте прежнюю точку съёмки. На иллюстрации к уроку слева показан исходный цветной пример, справа — готовый макет со студийным светом. Двигайте разделитель вдоль арок моста. Если на устройстве не помещается вся геометрия, попробуйте тот же приём с небольшой моделью Город за стеной ."}],minutes:3,recipe:!0},{slug:"denoise",section:"Уроки рендера",title:"Шум и чистота кадра",lead:`<p>На примере «Сердца топи» отделите случайное зерно от деталей модели. В траве много мелких пятен света, а на обелиске есть тонкие светящиеся линии. Хороший фильтр оставит эти линии целыми.</p>
`,paragraphs:[{title:"Возьмите заведомо шумный кадр",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="demo">Файл → Примеры…</button> → <strong>Общий план → Сердце топи</strong>. Перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>.</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> в разделе <strong>Изображение</strong> выберите <button type="button" data-doc-command="rt-pass">Канал</button> → <strong>Полный рендер</strong> и <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>Квадрат · 1:1</strong>.</li>
<li>В разделе <strong>Качество</strong> введите <code>8</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>. Дождитесь «Готово».</li>
<li>На вкладке <button type="button" data-doc-command="rt-tab-effects">Эффекты</button> раскройте <strong>Шумоподавление</strong>. Включите <button type="button" data-doc-command="rt-filter-auto">Автофильтр</button>, выключите <button type="button" data-doc-command="rt-oidn">OIDN</button>. Укажите <code>0.72</code> в поле <button type="button" data-doc-command="rt-denoise">Сила</button> и включите <button type="button" data-doc-command="rt-guided">Сохранять грани</button>.</li>
</ol>
`,text:"Выберите Файл → Примеры… → Общий план → Сердце топи . Перейдите в Рендер . На вкладке Кадр в разделе Изображение выберите Канал → Полный рендер и Размер → Квадрат · 1:1 . В разделе Качество введите 8 в поле Выборок . Дождитесь «Готово». На вкладке Эффекты раскройте Шумоподавление . Включите Автофильтр , выключите OIDN . Укажите 0.72 в поле Сила и включите Сохранять грани ."},{title:"Сравните один и тот же участок",id:"part-2",html:`<p>Нажмите <strong>Сравнить</strong>. Слева виден исходный расчёт, справа — обработанный. Подвигайте разделитель через светящийся ромб и тёмную хвою. Кнопки <strong>До</strong> и <strong>После</strong> показывают каждую версию на весь кадр.</p>
<p>Оцените три участка изображения.</p>
<table>
<thead>
<tr>
<th>Где смотреть</th>
<th>Что проверить</th>
</tr>
</thead>
<tbody><tr>
<td>Фон над обелиском</td>
<td>Отдельные цветные точки стали менее заметны</td>
</tr>
<tr>
<td>Узор на камне</td>
<td>Между светлыми линиями сохранились тёмные промежутки</td>
</tr>
<tr>
<td>Вершины елей</td>
<td>Ветки различимы и не слились в общий силуэт</td>
</tr>
</tbody></table>
<p>Чтобы сохранить оба варианта, нажмите <strong>До</strong>, затем <button type="button" data-doc-command="rt-save">PNG</button>. Повторите для варианта <strong>После</strong>. В режиме сравнения PNG содержит весь обработанный кадр без разделительной линии.</p>
`,text:"Нажмите Сравнить . Слева виден исходный расчёт, справа — обработанный. Подвигайте разделитель через светящийся ромб и тёмную хвою. Кнопки До и После показывают каждую версию на весь кадр. Оцените три участка изображения. Где смотреть Что проверить Фон над обелиском Отдельные цветные точки стали менее заметны Узор на камне Между светлыми линиями сохранились тёмные промежутки Вершины елей Ветки различимы и не слились в общий силуэт Чтобы сохранить оба варианта, нажмите До , затем PNG . Повторите для варианта После . В режиме сравнения PNG содержит весь обработанный кадр без разделительной линии."},{title:"Найдите баланс",id:"part-3",html:`<p>Увеличьте количество выборок до <code>64</code> и уменьшите силу фильтра до <code>0.3</code>. Снова сравните фон и хвою. Если на тёмных участках всё ещё слишком много точек, попробуйте <code>128</code> выборок.</p>
<p>При переходе от 8 к 64 выборкам для каждого пикселя рассчитывается в восемь раз больше путей света. Это требует времени, зато позволяет ослабить фильтр и сохранить мелкие детали.</p>
`,text:"Увеличьте количество выборок до 64 и уменьшите силу фильтра до 0.3 . Снова сравните фон и хвою. Если на тёмных участках всё ещё слишком много точек, попробуйте 128 выборок. При переходе от 8 к 64 выборкам для каждого пикселя рассчитывается в восемь раз больше путей света. Это требует времени, зато позволяет ослабить фильтр и сохранить мелкие детали."},{title:"Когда включать OIDN",id:"part-4",html:`<p>Для локального фильтра <strong>OIDN</strong> нужны WebGPU и поддержка HDR в WebGL 2. Он доступен в каналах <strong>Полный рендер</strong> и <strong>Глина</strong>. У него нет ползунка силы. После обработки сравните те же три участка. Если WebGPU недоступен, снимите флажок OIDN и пользуйтесь обычным фильтром.</p>
<p><strong>Автофильтр</strong> применяет выбранный способ по завершении расчёта или на паузе, а также при съёмке фото и анимации. Когда он выключен, кнопка <strong>После</strong> обрабатывает текущий кадр вручную. Фото и анимация при этом сохраняются без фильтра.</p>
<p>Для следующей проверки попробуйте <a href="night.md">ночную сцену с паром и огнями</a>.</p>
`,text:"Для локального фильтра OIDN нужны WebGPU и поддержка HDR в WebGL 2. Он доступен в каналах Полный рендер и Глина . У него нет ползунка силы. После обработки сравните те же три участка. Если WebGPU недоступен, снимите флажок OIDN и пользуйтесь обычным фильтром. Автофильтр применяет выбранный способ по завершении расчёта или на паузе, а также при съёмке фото и анимации. Когда он выключен, кнопка После обрабатывает текущий кадр вручную. Фото и анимация при этом сохраняются без фильтра. Для следующей проверки попробуйте ночную сцену с паром и огнями ."}],minutes:3,recipe:!0},{slug:"projects",section:"Проекты и обмен",title:"Сохранение и восстановление",lead:`<p>Сохраните рабочий проект в VBOX. В этом файле останутся отдельные слои, скрытые детали, связанные объекты, палитра, ключи анимации, ракурсы и настройки рендера. В библиотеке браузера удобно держать варианты одной работы.</p>
`,paragraphs:[{title:"Запишите проект на диск",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="save-as">Файл → Сохранить как…</button>.</li>
<li>Если откроется системное окно, выберите папку и задайте имя, например <code>Маяк — день.vbox</code>. Если началось скачивание, найдите полученный файл в загрузках браузера.</li>
<li>Для следующих правок используйте <button type="button" data-doc-command="file-save">Файл → Сохранить</button>. Когда редактор получил доступ к выбранному файлу, он обновит его. При обычном скачивании браузер может создать ещё один файл с номером в имени.</li>
</ol>
<p>Перед выходом проверьте сообщение внизу редактора и убедитесь, что загрузка завершилась. Точка рядом с именем означает, что остались несохранённые правки. Она может появиться, если вы продолжили рисовать во время записи.</p>
<p>Чтобы продолжить работу, нажмите <button type="button" data-doc-command="open">Файл → Открыть…</button> и выберите VBOX. Если в текущем проекте есть правки, редактор предложит <strong>Сохранить</strong>, <strong>Не сохранять</strong> или <strong>Отмена</strong>. Последняя кнопка оставит вас в текущем проекте.</p>
`,text:"Выберите Файл → Сохранить как… . Если откроется системное окно, выберите папку и задайте имя, например Маяк — день.vbox . Если началось скачивание, найдите полученный файл в загрузках браузера. Для следующих правок используйте Файл → Сохранить . Когда редактор получил доступ к выбранному файлу, он обновит его. При обычном скачивании браузер может создать ещё один файл с номером в имени. Перед выходом проверьте сообщение внизу редактора и убедитесь, что загрузка завершилась. Точка рядом с именем означает, что остались несохранённые правки. Она может появиться, если вы продолжили рисовать во время записи. Чтобы продолжить работу, нажмите Файл → Открыть… и выберите VBOX. Если в текущем проекте есть правки, редактор предложит Сохранить , Не сохранять или Отмена . Последняя кнопка оставит вас в текущем проекте."},{title:"Сравните две версии",id:"part-2",html:`<ol>
<li>Откройте <button type="button" data-doc-command="projects">Файл → Библиотека проектов…</button>. Нажмите <button type="button" data-doc-command="pr-save">Сохранить текущий</button>. Назовите запись «Маяк — день».</li>
<li>Закройте библиотеку, перейдите в <button type="button" data-doc-command="mode-render">Рендер</button> и выберите <button type="button" data-doc-command="rt-tab-light">Свет</button> → <button type="button" data-doc-command="rt-schemes">Схемы</button> → <strong>Ночь</strong>. Снова откройте библиотеку и сохраните текущую версию под именем «Маяк — ночь».</li>
<li>Дважды щёлкните по записи, чтобы её открыть. Если нужно, запустите рендер. На миниатюрах библиотека показывает геометрию с простым освещением.</li>
</ol>
<p><code>Ctrl+Shift+P</code> быстро создаёт независимую копию в библиотеке. Запись на диске при этом не обновляется, а отметка несохранённых правок остаётся. Чтобы перенести сохранённый вариант на другой компьютер, выберите его в библиотеке и нажмите <button type="button" data-doc-command="pr-vbox">VBOX</button>.</p>
`,text:"Откройте Файл → Библиотека проектов… . Нажмите Сохранить текущий . Назовите запись «Маяк — день». Закройте библиотеку, перейдите в Рендер и выберите Свет → Схемы → Ночь . Снова откройте библиотеку и сохраните текущую версию под именем «Маяк — ночь». Дважды щёлкните по записи, чтобы её открыть. Если нужно, запустите рендер. На миниатюрах библиотека показывает геометрию с простым освещением. Ctrl+Shift+P быстро создаёт независимую копию в библиотеке. Запись на диске при этом не обновляется, а отметка несохранённых правок остаётся. Чтобы перенести сохранённый вариант на другой компьютер, выберите его в библиотеке и нажмите VBOX ."},{title:"Верните потерянную работу",id:"part-3",html:`<table>
<thead>
<tr>
<th>Что произошло</th>
<th>Как действовать</th>
</tr>
</thead>
<tbody><tr>
<td>Заменили запись кнопкой <button type="button" data-doc-command="pr-update">Заменить…</button></td>
<td>Выберите её и нажмите <button type="button" data-doc-command="pr-previous">Прошлая версия</button>. Предыдущий вариант появится отдельной записью</td>
</tr>
<tr>
<td>Удалили запись</td>
<td>В <strong>Корзине</strong> выберите запись и нажмите <button type="button" data-doc-command="pr-restore">Восстановить</button>. Отмена мазка на библиотеку не действует</td>
</tr>
<tr>
<td>Закрылась вкладка</td>
<td>Откройте <button type="button" data-doc-command="recover">Файл → Резервные копии…</button>. Найдите проект по имени и дате, нажмите <strong>Восстановить</strong>, затем <strong>Сохранить как…</strong></td>
</tr>
<tr>
<td>Хотите забрать автокопию, сохранив текущую сцену открытой</td>
<td>В разделе <strong>Автокопии</strong> выберите запись и нажмите <button type="button" data-doc-command="pr-keep">В библиотеку</button></td>
</tr>
</tbody></table>
<p>Браузер пытается записать копию после небольшой паузы в редактировании. Хранится по одной копии за каждый из последних шести сеансов с изменениями. Самые свежие мазки могут не успеть попасть в копию.</p>
<blockquote>
<p>Библиотека, корзина и автокопии зависят от адреса редактора и профиля браузера. В другом браузере или автономном HTML список может отличаться. Очистка данных сайта может удалить локальные записи. Храните важные версии также на диске.</p>
</blockquote>
`,text:"Что произошло Как действовать Заменили запись кнопкой Заменить… Выберите её и нажмите Прошлая версия . Предыдущий вариант появится отдельной записью Удалили запись В Корзине выберите запись и нажмите Восстановить . Отмена мазка на библиотеку не действует Закрылась вкладка Откройте Файл → Резервные копии… . Найдите проект по имени и дате, нажмите Восстановить , затем Сохранить как… Хотите забрать автокопию, сохранив текущую сцену открытой В разделе Автокопии выберите запись и нажмите В библиотеку Браузер пытается записать копию после небольшой паузы в редактировании. Хранится по одной копии за каждый из последних шести сеансов с изменениями. Самые свежие мазки могут не успеть попасть в копию. Библиотека, корзина и автокопии зависят от адреса редактора и профиля браузера. В другом браузере или автономном HTML список может отличаться. Очистка данных сайта может удалить локальные записи. Храните важные версии также на диске."},{title:"Если файл повреждён",id:"part-4",html:`<p>Выберите <button type="button" data-doc-command="recover-models">Файл → Восстановить из файла…</button> и укажите повреждённый VOX или VBOX. Прочитайте предупреждения и проверьте число найденных моделей. Нажмите <strong>Открыть копию</strong> и сохраните результат под новым именем.</p>
<p>Если удалось прочитать только палитру, кнопка <strong>Заменить палитру</strong> изменит цвета текущего проекта. Это действие можно отменить. Для обычного переноса цветов и объектов см. <a href="exchange.md">Импорт и экспорт</a>.</p>
`,text:"Выберите Файл → Восстановить из файла… и укажите повреждённый VOX или VBOX. Прочитайте предупреждения и проверьте число найденных моделей. Нажмите Открыть копию и сохраните результат под новым именем. Если удалось прочитать только палитру, кнопка Заменить палитру изменит цвета текущего проекта. Это действие можно отменить. Для обычного переноса цветов и объектов см. Импорт и экспорт ."}],minutes:4,recipe:!1},{slug:"exchange",section:"Проекты и обмен",title:"Импорт и экспорт",lead:`<p>Начните с того, что нужно передать. Коллеге для доработки сцены пригодится VBOX, другому воксельному редактору — VOX, а для монтажа на видео понадобятся изображение или последовательность кадров.</p>
`,paragraphs:[{title:"Какой файл выбрать",id:"part-1",html:`<table>
<thead>
<tr>
<th>Цель</th>
<th>Команда</th>
<th>Что получится</th>
</tr>
</thead>
<tbody><tr>
<td>Продолжить работу в Voxelbox</td>
<td><button type="button" data-doc-command="save-as">Файл → Сохранить как…</button></td>
<td><a href="projects.md">Проект VBOX</a> с локальными слоями, включая скрытые</td>
</tr>
<tr>
<td>Передать одну модель</td>
<td><button type="button" data-doc-command="export">Экспорт → Модель VOX</button></td>
<td>VOX 150 с палитрой и видимой частью текущей модели</td>
</tr>
<tr>
<td>Передать мир</td>
<td><button type="button" data-doc-command="export-scene">Экспорт → Сцена VOX</button></td>
<td>VOX 200 с объектами, группами, мировыми слоями и ключами</td>
</tr>
<tr>
<td>Сохранить ракурс</td>
<td><button type="button" data-doc-command="export-png">Экспорт → Изображение PNG</button></td>
<td>Вид без панелей и направляющих. В рендере сохранится текущий результат</td>
</tr>
<tr>
<td>Подготовить сжатый снимок</td>
<td><button type="button" data-doc-command="export-jpeg-file">Экспорт → Изображение JPEG…</button></td>
<td>Можно изменить качество и задать подложку вместо прозрачности</td>
</tr>
<tr>
<td>Показать расположение инструментов</td>
<td><button type="button" data-doc-command="capture-window">Экспорт → Снимок окна PNG</button></td>
<td>Снимок редактора с интерфейсом</td>
</tr>
<tr>
<td>Получить видео, кадры или лист спрайтов</td>
<td><button type="button" data-doc-command="export-video">Экспорт → Видео и анимация…</button></td>
<td><a href="animation.md">Анимация по ключам</a> или <a href="orbit.md">облёт</a></td>
</tr>
</tbody></table>
<p>В обоих вариантах VOX видимые слои каждой модели сливаются. Скрытые и перекрытые локальные детали могут пропасть. В <button type="button" data-doc-command="vox-profile">Экспорт → Настроить VOX…</button> проверьте, какие компоненты попадут в сцену. В другой программе освещение и движение могут отличаться. Откройте результат и сверьте контрольный кадр.</p>
`,text:"Цель Команда Что получится Продолжить работу в Voxelbox Файл → Сохранить как… Проект VBOX с локальными слоями, включая скрытые Передать одну модель Экспорт → Модель VOX VOX 150 с палитрой и видимой частью текущей модели Передать мир Экспорт → Сцена VOX VOX 200 с объектами, группами, мировыми слоями и ключами Сохранить ракурс Экспорт → Изображение PNG Вид без панелей и направляющих. В рендере сохранится текущий результат Подготовить сжатый снимок Экспорт → Изображение JPEG… Можно изменить качество и задать подложку вместо прозрачности Показать расположение инструментов Экспорт → Снимок окна PNG Снимок редактора с интерфейсом Получить видео, кадры или лист спрайтов Экспорт → Видео и анимация… Анимация по ключам или облёт В обоих вариантах VOX видимые слои каждой модели сливаются. Скрытые и перекрытые локальные детали могут пропасть. В Экспорт → Настроить VOX… проверьте, какие компоненты попадут в сцену. В другой программе освещение и движение могут отличаться. Откройте результат и сверьте контрольный кадр."},{title:"Перенесите парусник из «Бухты»",id:"part-2",html:`<ol>
<li>Откройте пример <strong>Бухта</strong> и сохраните его как VBOX. Откройте свой проект, перейдите в <button type="button" data-doc-command="mode-world">Мир</button> и выберите доступный слой.</li>
<li>Выберите <button type="button" data-doc-command="import-scene">Импорт → Добавить сцену…</button>, укажите сохранённую «Бухту». В поле <strong>Состав</strong> выберите <strong>Объект с анимацией</strong>, в поле <strong>Объект</strong> — <strong>Парусник</strong>. Для неподвижной лодки подойдёт <strong>Модель текущего кадра</strong>.</li>
<li>Укажите имя группы. Раскройте <strong>Сопоставление индексов</strong>. Проверьте, не меняются ли цвета и материалы. При наличии свободных цветов начните с <strong>Занять свободные ячейки</strong>.</li>
<li>При пересечении с постройками задайте сдвиг по осям. При необходимости расширьте диапазон анимации. Нажмите <strong>Добавить группу</strong>. Кнопка <button type="button" data-doc-command="undo">Отменить</button> уберёт всю вставку одним действием.</li>
</ol>
<p>Чтобы перенести только свет и обработку, в исходном проекте выберите <button type="button" data-doc-command="component-save">Экспорт → Компоненты проекта…</button> → <strong>Экспорт JSON</strong>. Оставьте <strong>Рендер</strong> и нажмите <strong>Скачать JSON</strong>. В целевом проекте откройте <button type="button" data-doc-command="component-open">Импорт → Компоненты проекта…</button>, выберите JSON и нажмите <strong>Применить</strong>. Внешнюю HDR-панораму загрузите отдельно.</p>
`,text:"Откройте пример Бухта и сохраните его как VBOX. Откройте свой проект, перейдите в Мир и выберите доступный слой. Выберите Импорт → Добавить сцену… , укажите сохранённую «Бухту». В поле Состав выберите Объект с анимацией , в поле Объект — Парусник . Для неподвижной лодки подойдёт Модель текущего кадра . Укажите имя группы. Раскройте Сопоставление индексов . Проверьте, не меняются ли цвета и материалы. При наличии свободных цветов начните с Занять свободные ячейки . При пересечении с постройками задайте сдвиг по осям. При необходимости расширьте диапазон анимации. Нажмите Добавить группу . Кнопка Отменить уберёт всю вставку одним действием. Чтобы перенести только свет и обработку, в исходном проекте выберите Экспорт → Компоненты проекта… → Экспорт JSON . Оставьте Рендер и нажмите Скачать JSON . В целевом проекте откройте Импорт → Компоненты проекта… , выберите JSON и нажмите Применить . Внешнюю HDR-панораму загрузите отдельно."},{title:"Изображение, рельеф или кадры",id:"part-3",html:`<p>Через <button type="button" data-doc-command="import-image">Импорт → Изображение…</button> выберите обычную картинку и режим.</p>
<ul>
<li><strong>Спрайт на XY</strong> укладывает изображение на пол. <strong>Спрайт на XZ</strong> ставит его вертикально. Порог альфа-канала определяет, какие пиксели останутся пустыми.</li>
<li><strong>Карта высот</strong> превращает яркость в высоту. Для пробы задайте <strong>Высота по Z</strong> <code>32</code>. Белый даст столбец в 32 ячейки, средний серый — примерно 16, чёрный оставит пустоту.</li>
<li><strong>Стопка срезов</strong> собирает объём из изображений одинакового размера. Первый файл по имени соответствует Z = 0. Если модель перевёрнута, включите <strong>Обратный порядок Z</strong>.</li>
<li><strong>Лист срезов</strong> читает сетку с одного изображения. Для повторного импорта файла из <button type="button" data-doc-command="export-slices">Экспорт → Лист срезов PNG</button> оставьте в его имени суффикс с числом срезов и размером сетки.</li>
</ul>
<p>Если картинки показывают последовательные моменты движения, выберите <button type="button" data-doc-command="frame-import">Импорт → Кадры анимации…</button>. Для листа спрайтов задайте сетку. Для отдельных файлов пронумеруйте кадры по порядку. Команда создаст новый проект с ключами формы. При избытке цветов редактор подберёт палитру до 255 оттенков.</p>
`,text:"Через Импорт → Изображение… выберите обычную картинку и режим. Спрайт на XY укладывает изображение на пол. Спрайт на XZ ставит его вертикально. Порог альфа-канала определяет, какие пиксели останутся пустыми. Карта высот превращает яркость в высоту. Для пробы задайте Высота по Z 32 . Белый даст столбец в 32 ячейки, средний серый — примерно 16, чёрный оставит пустоту. Стопка срезов собирает объём из изображений одинакового размера. Первый файл по имени соответствует Z = 0. Если модель перевёрнута, включите Обратный порядок Z . Лист срезов читает сетку с одного изображения. Для повторного импорта файла из Экспорт → Лист срезов PNG оставьте в его имени суффикс с числом срезов и размером сетки. Если картинки показывают последовательные моменты движения, выберите Импорт → Кадры анимации… . Для листа спрайтов задайте сетку. Для отдельных файлов пронумеруйте кадры по порядку. Команда создаст новый проект с ключами формы. При избытке цветов редактор подберёт палитру до 255 оттенков."},{title:"Перенесите сетку",id:"part-4",html:`<p>Через <button type="button" data-doc-command="import-obj">Импорт → Модель или объём…</button> выберите OBJ вместе с MTL и текстурами PNG либо файл PLY. Проверьте вертикальную ось. Для первого прохода задайте длинную сторону 64 ячейки. Если исчезли тонкие детали, повторите с 128. Параметр <strong>Заполнить внутри</strong> пригодится для замкнутой поверхности.</p>
<p>Для быстрой выгрузки видимой поверхности выберите <button type="button" data-doc-command="export-obj">Экспорт → Сетка OBJ</button> или <button type="button" data-doc-command="export-ply">Экспорт → Сетка PLY</button>.</p>
<p>Для вывода отдельной детали выделите её и откройте <button type="button" data-doc-command="export-more">Экспорт → Другие форматы…</button>. Выберите <strong>Поверхность · OBJ</strong>, профиль <strong>MagicaVoxel</strong> и область <strong>Выделенные воксели</strong>. Скачайте ZIP. При распаковке оставьте <code>model.obj</code>, <code>model.mtl</code> и <code>model.png</code> вместе, чтобы программа прочитала текстуру палитры.</p>
<p>Там же доступны PLY, изометрические спрайты, QB, XRAW и SLAB6. У SLAB6 тоже расширение <code>.vox</code>. Для MagicaVoxel выбирайте команды <strong>Модель VOX</strong> или <strong>Сцена VOX</strong>.</p>
`,text:"Через Импорт → Модель или объём… выберите OBJ вместе с MTL и текстурами PNG либо файл PLY. Проверьте вертикальную ось. Для первого прохода задайте длинную сторону 64 ячейки. Если исчезли тонкие детали, повторите с 128. Параметр Заполнить внутри пригодится для замкнутой поверхности. Для быстрой выгрузки видимой поверхности выберите Экспорт → Сетка OBJ или Экспорт → Сетка PLY . Для вывода отдельной детали выделите её и откройте Экспорт → Другие форматы… . Выберите Поверхность · OBJ , профиль MagicaVoxel и область Выделенные воксели . Скачайте ZIP. При распаковке оставьте model.obj , model.mtl и model.png вместе, чтобы программа прочитала текстуру палитры. Там же доступны PLY, изометрические спрайты, QB, XRAW и SLAB6. У SLAB6 тоже расширение .vox . Для MagicaVoxel выбирайте команды Модель VOX или Сцена VOX ."}],minutes:5,recipe:!1},{slug:"effects",section:"Инструменты",title:"Фильтры и шейдеры",lead:`<p>Постройте семиярусную пирамиду одной процедурой, затем оставьте у неё оболочку толщиной в один воксель. Фильтры, генераторы и воксельные шейдеры изменяют содержимое слоя. Для обработки готового изображения есть отдельная вкладка <a href="render.md">«Эффекты» в рендере</a>.</p>
`,paragraphs:[{title:"Начните со встроенного генератора",id:"part-1",html:`<ol>
<li>Выберите <button type="button" data-doc-command="new">Файл → Новый проект…</button> и создайте сетку <strong>16³</strong>. В режиме <button type="button" data-doc-command="mode-model">Модель</button> выберите цвет земли.</li>
<li>Перейдите на вкладку <button type="button" data-doc-command="panel-edit">Правка</button>. В разделе <strong>Операции со слоем</strong> раскройте <button type="button" data-doc-command="fx-generators">Генераторы</button>. В списке <button type="button" data-doc-command="fx-generator">Генератор</button> выберите <strong>Рельеф</strong>, в списке <button type="button" data-doc-command="fx-operation">Действие</button> — <strong>Добавить</strong>.</li>
<li>Задайте <button type="button" data-doc-command="fx-scale">Масштаб</button> <code>6</code>, <button type="button" data-doc-command="fx-amount">Высота, %</button> <code>60</code>, <button type="button" data-doc-command="fx-seed">Зерно</button> <code>12</code>. Нажмите <strong>Создать</strong>. Получится небольшой горный участок.</li>
<li>Нажмите <button type="button" data-doc-command="undo">Отменить</button>. Измените только <strong>Зерно</strong> и снова нажмите <strong>Создать</strong>. Расположение холмов изменится. Возврат прежнего значения позволит повторить рисунок.</li>
</ol>
<p>Вариант <strong>Покрасить</strong> меняет цвет в месте пересечения узора с моделью, <strong>Стереть</strong> вырезает его, <strong>Заменить</strong> строит заново всю область действия. Если есть выделение, проверьте строку <button type="button" data-doc-command="fx-mask">Маска</button>. Варианты <strong>Внутри</strong>, <strong>Снаружи</strong> и <strong>Весь слой</strong> позволяют ограничить действие.</p>
`,text:"Выберите Файл → Новый проект… и создайте сетку 16³ . В режиме Модель выберите цвет земли. Перейдите на вкладку Правка . В разделе Операции со слоем раскройте Генераторы . В списке Генератор выберите Рельеф , в списке Действие — Добавить . Задайте Масштаб 6 , Высота, % 60 , Зерно 12 . Нажмите Создать . Получится небольшой горный участок. Нажмите Отменить . Измените только Зерно и снова нажмите Создать . Расположение холмов изменится. Возврат прежнего значения позволит повторить рисунок. Вариант Покрасить меняет цвет в месте пересечения узора с моделью, Стереть вырезает его, Заменить строит заново всю область действия. Если есть выделение, проверьте строку Маска . Варианты Внутри , Снаружи и Весь слой позволяют ограничить действие."},{title:"Постройте пирамиду",id:"part-2",html:`<p>Вернитесь к пустой сетке 16 × 16 × 16 через отмену или новый проект. Выберите светлый цвет и убедитесь, что нет выделения. На вкладке <strong>Правка</strong> раскройте раздел <strong>Воксельный шейдер</strong> и нажмите <button type="button" data-doc-command="shader">Открыть редактор GLSL</button>.</p>
<p>В <button type="button" data-doc-command="fx-example">библиотеке шейдеров</button> есть готовые программы <strong>Волна</strong>, <strong>Тор</strong>, <strong>Сдвиг по Z</strong> и <strong>Верхние грани</strong>. Если у вас уже есть свой черновик, сначала нажмите <button type="button" data-doc-command="fx-save">Скачать код</button>. Вставьте следующий пример вместо текста в поле <button type="button" data-doc-command="fx-code">Исходный код GLSL</button>.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-glsl">float map(vec3 v) {
  vec2 p = abs(v.xy - vec2(8.0));
  float level = floor(v.z / 2.0);
  if (max(p.x, p.y) + level &lt; 7.0) {
    return iColorIndex;
  }
  return voxel(v);
}
</code></pre>
</div><p>Оставьте <button type="button" data-doc-command="fx-passes">Повторы</button> <code>1</code> и нажмите <strong>Применить</strong> или <code>Ctrl+Enter</code>. Получится 1120 вокселей. Нижняя ступень имеет размер 14 × 14, верхняя — 2 × 2, каждая высотой в две ячейки.</p>
<p>Функция <code>map</code> получает координаты центра ячейки. Переменная <code>level</code> увеличивается на единицу каждые два слоя по Z. Чем она больше, тем ближе к центру должны быть X и Y. Для ячеек пирамиды функция возвращает выбранный цвет <code>iColorIndex</code>, для остальных — прежнее значение <code>voxel(v)</code>. Ноль на месте результата очистил бы ячейку.</p>
`,text:"Вернитесь к пустой сетке 16 × 16 × 16 через отмену или новый проект. Выберите светлый цвет и убедитесь, что нет выделения. На вкладке Правка раскройте раздел Воксельный шейдер и нажмите Открыть редактор GLSL . В библиотеке шейдеров есть готовые программы Волна , Тор , Сдвиг по Z и Верхние грани . Если у вас уже есть свой черновик, сначала нажмите Скачать код . Вставьте следующий пример вместо текста в поле Исходный код GLSL . Копировать float map(vec3 v) { vec2 p = abs(v.xy - vec2(8.0)); float level = floor(v.z / 2.0); if (max(p.x, p.y) + level &lt; 7.0) { return iColorIndex; } return voxel(v); } Оставьте Повторы 1 и нажмите Применить или Ctrl+Enter . Получится 1120 вокселей. Нижняя ступень имеет размер 14 × 14, верхняя — 2 × 2, каждая высотой в две ячейки. Функция map получает координаты центра ячейки. Переменная level увеличивается на единицу каждые два слоя по Z. Чем она больше, тем ближе к центру должны быть X и Y. Для ячеек пирамиды функция возвращает выбранный цвет iColorIndex , для остальных — прежнее значение voxel(v) . Ноль на месте результата очистил бы ячейку."},{title:"Сделайте модель полой",id:"part-3",html:`<ol>
<li>В профиле Voxelbox откройте <strong>Правка</strong> → <button type="button" data-doc-command="fx-filters">Фильтры</button>, выберите <button type="button" data-doc-command="fx-filter">Оболочка</button> и укажите <code>1</code> в поле <button type="button" data-doc-command="fx-steps">Толщина</button>.</li>
<li>Нажмите <strong>Применить фильтр</strong>. Внешняя форма сохранится, а счётчик покажет 536 вокселей.</li>
<li>Отмените операцию и сравните число ячеек. Другой способ закрыть внутренние пустоты в оболочке без отверстий — фильтр <strong>Заполнить полости</strong>.</li>
</ol>
<p><strong>Нарастить</strong> помогает утолщать детали, <strong>Эрозия</strong> снимает наружные слои. На тонких конструкциях проверяйте результат после каждого прохода. Если нужна опора для экспериментов, сначала сделайте <a href="layers.md">копию слоя</a>.</p>
`,text:"В профиле Voxelbox откройте Правка → Фильтры , выберите Оболочка и укажите 1 в поле Толщина . Нажмите Применить фильтр . Внешняя форма сохранится, а счётчик покажет 536 вокселей. Отмените операцию и сравните число ячеек. Другой способ закрыть внутренние пустоты в оболочке без отверстий — фильтр Заполнить полости . Нарастить помогает утолщать детали, Эрозия снимает наружные слои. На тонких конструкциях проверяйте результат после каждого прохода. Если нужна опора для экспериментов, сначала сделайте копию слоя ."},{title:"Сохраните приём",id:"part-4",html:`<p><button type="button" data-doc-command="fx-store">В библиотеку…</button> сохраняет программу в этом браузере. <strong>Скачать код</strong> создаёт файл GLSL, который можно перенести. В проекте VBOX останется полученная форма. Для повторной работы с программой на другом компьютере перенесите и её файл.</p>
<p>Для местного изменения модели нажмите <button type="button" data-doc-command="fx-live">На сцене</button>, настройте область и посмотрите результат. Завершите операцию кнопкой <button type="button" data-doc-command="shader-apply">Готово</button> или нажмите <code>Esc</code> для отмены. Для запуска сохранённых программ по имени используйте <a href="console.md">консоль</a>.</p>
`,text:"В библиотеку… сохраняет программу в этом браузере. Скачать код создаёт файл GLSL, который можно перенести. В проекте VBOX останется полученная форма. Для повторной работы с программой на другом компьютере перенесите и её файл. Для местного изменения модели нажмите На сцене , настройте область и посмотрите результат. Завершите операцию кнопкой Готово или нажмите Esc для отмены. Для запуска сохранённых программ по имени используйте консоль ."}],minutes:4,recipe:!1},{slug:"console",section:"Инструменты",title:"Консоль и команды",lead:`<p>Постройте сигнальный огонь из 380 вокселей, проверьте его состав и сохраните ракурс. Команды удобны, когда нужны точные размеры или один и тот же набор настроек в нескольких проектах.</p>
`,paragraphs:[{title:"Как вводить команды",id:"part-1",html:`<p>Выберите <button type="button" data-doc-command="console-toggle">Вид → Консоль</button>. Введите <code>help fill</code> и нажмите <code>Enter</code>. В ответ появится подсказка о параметре цвета. Команда <code>help</code> выводит весь справочник.</p>
<ul>
<li><code>Tab</code> дополняет имя по подсказке. Стрелки вверх и вниз листают историю.</li>
<li><code>Enter</code> или кнопка <strong>Выполнить</strong> запускает строку. <code>Esc</code> закрывает панель.</li>
<li><strong>Очистить</strong> удаляет вывод и историю консоли. Модель остаётся на месте.</li>
<li>Несколько действий на одной строке разделяются знаком <code>|</code>. Имена с пробелами заключайте в двойные кавычки.</li>
</ul>
`,text:"Выберите Вид → Консоль . Введите help fill и нажмите Enter . В ответ появится подсказка о параметре цвета. Команда help выводит весь справочник. Tab дополняет имя по подсказке. Стрелки вверх и вниз листают историю. Enter или кнопка Выполнить запускает строку. Esc закрывает панель. Очистить удаляет вывод и историю консоли. Модель остаётся на месте. Несколько действий на одной строке разделяются знаком | . Имена с пробелами заключайте в двойные кавычки."},{title:"Соберите сигнальный огонь",id:"part-2",html:`<p>В профиле <strong>Voxelbox</strong> выберите <button type="button" data-doc-command="new">Файл → Новый проект…</button> и создайте пустую сетку 16³. Откройте консоль. Выполняйте каждый блок отдельно.</p>
<p>Сначала создайте слой и задайте тёмно-синий и янтарный оттенки. Цвета в палитре общие для всего проекта, поэтому используйте пустую сцену.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-text">layer new &quot;Сигнальный огонь&quot; | color 13 #324B6A | color 21 #FFB237
</code></pre>
</div><p>Одной строкой соберите основание, стойку и фонарь.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-text">box 3 3 0 12 12 1 | fill 13 | box 7 7 2 8 8 10 | fill 13 | box 5 5 11 10 10 14 | fill 21 | sel none
</code></pre>
</div><p>Команда <code>box</code> выбирает прямоугольную область от первой тройки координат до второй <strong>включительно</strong>. Например, X от 3 до 12 даёт ширину 10. Команда <code>fill 13</code> заполняет пустые ячейки выбранной области цветом 13. Команда <code>sel none</code> снимает выделение.</p>
<p>Введите <code>info</code>. Должно получиться 380 вокселей, два слоя, одна модель. В строке <code>info colors</code> проверьте распределение.</p>
<table>
<thead>
<tr>
<th>Индекс</th>
<th>Детали</th>
<th>Количество</th>
</tr>
</thead>
<tbody><tr>
<td>13</td>
<td>Основание 10 × 10 × 2 и стойка 2 × 2 × 9</td>
<td>236</td>
</tr>
<tr>
<td>21</td>
<td>Фонарь 6 × 6 × 4</td>
<td>144</td>
</tr>
</tbody></table>
<p>Во время построения сообщения «Область · 0 вокс.» вполне ожидаемы. На момент выбора каждая область была пустой. Чтобы янтарная деталь излучала свет в рендере, выполните <code>index 21</code> и назначьте ей <a href="materials.md">материал «Свечение»</a>.</p>
`,text:"В профиле Voxelbox выберите Файл → Новый проект… и создайте пустую сетку 16³. Откройте консоль. Выполняйте каждый блок отдельно. Сначала создайте слой и задайте тёмно-синий и янтарный оттенки. Цвета в палитре общие для всего проекта, поэтому используйте пустую сцену. Копировать layer new &quot;Сигнальный огонь&quot; | color 13 #324B6A | color 21 #FFB237 Одной строкой соберите основание, стойку и фонарь. Копировать box 3 3 0 12 12 1 | fill 13 | box 7 7 2 8 8 10 | fill 13 | box 5 5 11 10 10 14 | fill 21 | sel none Команда box выбирает прямоугольную область от первой тройки координат до второй включительно . Например, X от 3 до 12 даёт ширину 10. Команда fill 13 заполняет пустые ячейки выбранной области цветом 13. Команда sel none снимает выделение. Введите info . Должно получиться 380 вокселей, два слоя, одна модель. В строке info colors проверьте распределение. Индекс Детали Количество 13 Основание 10 × 10 × 2 и стойка 2 × 2 × 9 236 21 Фонарь 6 × 6 × 4 144 Во время построения сообщения «Область · 0 вокс.» вполне ожидаемы. На момент выбора каждая область была пустой. Чтобы янтарная деталь излучала свет в рендере, выполните index 21 и назначьте ей материал «Свечение» ."},{title:"Отмените одну строку",id:"part-3",html:`<p>Следующая команда перекрасит только фонарь.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-text">box 5 5 11 10 10 14 | paint 13 | sel none
</code></pre>
</div><p>Теперь <code>info colors</code> покажет 380 ячеек цвета 13. Отдельной строкой выполните <code>undo</code>. Прежние два цвета вернутся. Команда <code>redo</code> повторит правку.</p>
<p>Изменения проекта в одной строке составляют один шаг истории. Если в строке ошибка, редактор отменит её изменения. Отмену, повтор, фильтры и запуск шейдера выполняйте отдельно. Перемещения камеры не добавляют шагов в историю модели.</p>
`,text:"Следующая команда перекрасит только фонарь. Копировать box 5 5 11 10 10 14 | paint 13 | sel none Теперь info colors покажет 380 ячеек цвета 13. Отдельной строкой выполните undo . Прежние два цвета вернутся. Команда redo повторит правку. Изменения проекта в одной строке составляют один шаг истории. Если в строке ошибка, редактор отменит её изменения. Отмену, повтор, фильтры и запуск шейдера выполняйте отдельно. Перемещения камеры не добавляют шагов в историю модели."},{title:"Три полезные настройки",id:"part-4",html:`<p><strong>Плоская круглая кисть диаметром 8.</strong> Включается добавление вокселей. После закрытия консоли можно сразу рисовать.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-text">set b_type attach | set b_mode vox | set b_vox_size 8 | set b_vox_cube 0 | set b_vox_vol 0
</code></pre>
</div><p><strong>Изометрия в третьей ячейке.</strong> Следующая строка перезапишет имеющийся там вид. Чтобы вернуться к нему, выполните <code>cam load 3</code>.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-text">cam iso | cam zoom 1.2 | cam save 3
</code></pre>
</div><p><strong>Вертикальный кадр.</strong> Установите размер и число выборок. Закройте консоль и перейдите в <button type="button" data-doc-command="mode-render">Рендер</button>, чтобы проверить <a href="render.md">настройки рендера</a>.</p>
<div class="manual-command"><button type="button" data-copy-code>Копировать</button><pre><code class="language-text">set pt_image 1080 1920 | set pt_spp 64
</code></pre>
</div>`,text:"Плоская круглая кисть диаметром 8. Включается добавление вокселей. После закрытия консоли можно сразу рисовать. Копировать set b_type attach | set b_mode vox | set b_vox_size 8 | set b_vox_cube 0 | set b_vox_vol 0 Изометрия в третьей ячейке. Следующая строка перезапишет имеющийся там вид. Чтобы вернуться к нему, выполните cam load 3 . Копировать cam iso | cam zoom 1.2 | cam save 3 Вертикальный кадр. Установите размер и число выборок. Закройте консоль и перейдите в Рендер , чтобы проверить настройки рендера . Копировать set pt_image 1080 1920 | set pt_spp 64"},{title:"Команды для проверки",id:"part-5",html:`<ul>
<li><code>info</code> и <code>info colors</code> показывают сведения о текущей модели.</li>
<li><code>log scene</code> сообщает число моделей, мировых слоёв и видимых экземпляров. Связанные копии в итоговом числе вокселей учтены по отдельности.</li>
<li><code>help set b_geo</code> показывает допустимые формы геометрической кисти.</li>
<li>Откройте <button type="button" data-doc-command="shader">Воксельный шейдер</button>. Под списком есть готовая команда для его запуска. Попробуйте её с <a href="effects.md">примером пирамиды</a>.</li>
</ul>
`,text:"info и info colors показывают сведения о текущей модели. log scene сообщает число моделей, мировых слоёв и видимых экземпляров. Связанные копии в итоговом числе вокселей учтены по отдельности. help set b_geo показывает допустимые формы геометрической кисти. Откройте Воксельный шейдер . Под списком есть готовая команда для его запуска. Попробуйте её с примером пирамиды ."}],minutes:5,recipe:!1},{slug:"shortcuts",section:"Справка",title:"Сочетания клавиш",lead:`<p>Откройте <button type="button" data-doc-command="file-keys">Вид → Сочетания клавиш…</button>. В разделе <strong>Справка</strong> можно искать по названию команды или по клавише. Рядом со ссылками в руководстве указаны ваши сочетания. В таблицах ниже приведены исходные назначения.</p>
`,paragraphs:[{title:"Как читать таблицы",id:"part-1",html:`<p>Буквы обозначают физические клавиши в латинской раскладке. Для инструментов можно оставить русскую раскладку. Цифры в таблицах относятся к верхнему ряду клавиатуры.</p>
<p>На Mac в командах сохранения, отмены и копирования вместо <code>Ctrl</code> используйте <code>⌘</code>. В жестах мышью обращайте внимание на указанную клавишу. На ноутбуке для ряда <code>F1</code>–<code>F12</code> может потребоваться <code>Fn</code>.</p>
`,text:"Буквы обозначают физические клавиши в латинской раскладке. Для инструментов можно оставить русскую раскладку. Цифры в таблицах относятся к верхнему ряду клавиатуры. На Mac в командах сохранения, отмены и копирования вместо Ctrl используйте ⌘ . В жестах мышью обращайте внимание на указанную клавишу. На ноутбуке для ряда F1 – F12 может потребоваться Fn ."},{title:"Инструменты модели",id:"part-2",html:`<table>
<thead>
<tr>
<th>Действие</th>
<th>Voxelbox</th>
<th>MagicaVoxel</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="add">Добавить</button></td>
<td><code>A</code> или <code>T</code></td>
<td><code>T</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="erase">Стереть</button></td>
<td><code>E</code> или <code>R</code></td>
<td><code>R</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="paint">Покрасить</button></td>
<td><code>P</code></td>
<td><code>G</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="pick">Взять цвет при рисовании</button></td>
<td><code>I</code> или <code>Alt</code> и щелчок</td>
<td><code>Alt</code> и щелчок</td>
</tr>
<tr>
<td><button type="button" data-doc-command="select">Выделить</button></td>
<td><code>M</code></td>
<td><code>M</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="connected">Быстрый выбор области</button></td>
<td><code>N</code> для связных</td>
<td><code>N</code> сначала по цвету, затем с выбранными настройками области</td>
</tr>
<tr>
<td><button type="button" data-doc-command="voxel">Свободная кисть</button></td>
<td><code>V</code></td>
<td><code>V</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="line">Линия</button></td>
<td><code>L</code></td>
<td><code>L</code> для геометрической кисти</td>
</tr>
<tr>
<td><button type="button" data-doc-command="box">Блок</button></td>
<td><code>B</code></td>
<td><code>B</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="face">Грань</button></td>
<td><code>G</code></td>
<td><code>F</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="stamp">Штамп</button></td>
<td><code>3</code> или <code>4</code></td>
<td><code>P</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="decrease">Уменьшить</button> и <button type="button" data-doc-command="increase">увеличить</button> кисть</td>
<td><code>[</code> и <code>]</code></td>
<td><code>-</code> и <code>=</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="previous">Предыдущий</button> и <button type="button" data-doc-command="next">следующий</button> цвет</td>
<td><code>1</code> и <code>2</code></td>
<td>Палитра</td>
</tr>
<tr>
<td>Зеркало <button type="button" data-doc-command="mirrorX">X</button>, <button type="button" data-doc-command="mirrorY">Y</button>, <button type="button" data-doc-command="mirrorZ">Z</button></td>
<td>Панель кисти</td>
<td><code>1</code>, <code>2</code>, <code>3</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="shader">Воксельный шейдер</button></td>
<td><code>C</code></td>
<td><code>C</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="full">Заполнить объём</button></td>
<td><code>U</code></td>
<td><code>U</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="repaint">Перекрасить область</button></td>
<td>Кнопка «Перекрасить»</td>
<td><code>I</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="select-clear">Снять готовое выделение</button></td>
<td><code>Esc</code></td>
<td><code>Ctrl+D</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="fit">Вписать модель</button></td>
<td><code>F</code> или <code>5</code></td>
<td><code>5</code></td>
</tr>
</tbody></table>
<blockquote>
<p>В профиле MagicaVoxel клавиша <code>I</code> перекрашивает область. <code>Esc</code> отменяет текущий жест, сохраняя готовую маску. Если маски нет, <code>Delete</code> или <code>Backspace</code> может очистить весь активный слой. Для отмены нажмите <code>Ctrl+Z</code>.</p>
</blockquote>
<p>Команды <strong>Заполнить</strong> и <strong>Перекрасить</strong> находятся в <strong>Правка → Трансформация → Объём и симметрия</strong>. Клавиша <code>U</code> в профиле Voxelbox заполняет пустоты, в MagicaVoxel заменяет содержимое области. Перед применением проверьте границы выделения.</p>
`,text:"Действие Voxelbox MagicaVoxel Добавить A или T T Стереть E или R R Покрасить P G Взять цвет при рисовании I или Alt и щелчок Alt и щелчок Выделить M M Быстрый выбор области N для связных N сначала по цвету, затем с выбранными настройками области Свободная кисть V V Линия L L для геометрической кисти Блок B B Грань G F Штамп 3 или 4 P Уменьшить и увеличить кисть [ и ] - и = Предыдущий и следующий цвет 1 и 2 Палитра Зеркало X , Y , Z Панель кисти 1 , 2 , 3 Воксельный шейдер C C Заполнить объём U U Перекрасить область Кнопка «Перекрасить» I Снять готовое выделение Esc Ctrl+D Вписать модель F или 5 5 В профиле MagicaVoxel клавиша I перекрашивает область. Esc отменяет текущий жест, сохраняя готовую маску. Если маски нет, Delete или Backspace может очистить весь активный слой. Для отмены нажмите Ctrl+Z . Команды Заполнить и Перекрасить находятся в Правка → Трансформация → Объём и симметрия . Клавиша U в профиле Voxelbox заполняет пустоты, в MagicaVoxel заменяет содержимое области. Перед применением проверьте границы выделения."},{title:"Выбор и правка",id:"part-3",html:`<table>
<thead>
<tr>
<th>Действие</th>
<th>Клавиши</th>
</tr>
</thead>
<tbody><tr>
<td><button type="button" data-doc-command="select-layer">Выделить воксели слоя</button>, инвертировать</td>
<td><code>Ctrl+A</code>, <code>Ctrl+I</code></td>
</tr>
<tr>
<td>Добавить область, вычесть область</td>
<td><code>Shift</code> или <code>Alt</code> при выделении</td>
</tr>
<tr>
<td>Найти слой детали</td>
<td><code>Shift+Alt</code> и щелчок во время рисования</td>
</tr>
<tr>
<td>Копировать, вырезать, вставить</td>
<td><code>Ctrl+C</code>, <code>Ctrl+X</code>, <code>Ctrl+V</code></td>
</tr>
<tr>
<td>Дублировать в профиле Voxelbox</td>
<td><code>Ctrl+D</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="manipulate">Открыть манипулятор</button></td>
<td><code>J</code></td>
</tr>
<tr>
<td>Сдвинуть выделение по X и Y</td>
<td>Стрелки</td>
</tr>
<tr>
<td>Сдвинуть по Z</td>
<td><code>Page Up</code> и <code>Page Down</code></td>
</tr>
<tr>
<td>Сдвинуть сразу на 8 ячеек</td>
<td>Удерживайте <code>Shift</code> при сдвиге клавишами</td>
</tr>
<tr>
<td>Подтвердить или отменить вставку</td>
<td><code>Enter</code>, <code>Esc</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="undo">Отменить</button>, <button type="button" data-doc-command="redo">повторить</button></td>
<td><code>Ctrl+Z</code>, <code>Ctrl+Shift+Z</code></td>
</tr>
</tbody></table>
`,text:"Действие Клавиши Выделить воксели слоя , инвертировать Ctrl+A , Ctrl+I Добавить область, вычесть область Shift или Alt при выделении Найти слой детали Shift+Alt и щелчок во время рисования Копировать, вырезать, вставить Ctrl+C , Ctrl+X , Ctrl+V Дублировать в профиле Voxelbox Ctrl+D Открыть манипулятор J Сдвинуть выделение по X и Y Стрелки Сдвинуть по Z Page Up и Page Down Сдвинуть сразу на 8 ячеек Удерживайте Shift при сдвиге клавишами Подтвердить или отменить вставку Enter , Esc Отменить , повторить Ctrl+Z , Ctrl+Shift+Z"},{title:"Камера, режимы и вывод",id:"part-4",html:`<table>
<thead>
<tr>
<th>Действие</th>
<th>Клавиши</th>
</tr>
</thead>
<tbody><tr>
<td>Перейти между режимами <button type="button" data-doc-command="mode-model">Модель</button> и <button type="button" data-doc-command="mode-world">Мир</button></td>
<td><code>Tab</code> на холсте</td>
</tr>
<tr>
<td><button type="button" data-doc-command="projection">Сменить проекцию</button></td>
<td><code>O</code></td>
</tr>
<tr>
<td>Сдвинуть вид</td>
<td><code>Пробел</code> и протяжка левой кнопкой</td>
</tr>
<tr>
<td><button type="button" data-doc-command="save-view">Записать</button>, <button type="button" data-doc-command="load-view">восстановить</button> ракурс</td>
<td><code>7</code>, <code>8</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="mode-render">Включить или закрыть рендер</button></td>
<td><code>F2</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="export-png">Сохранить PNG</button>, <button type="button" data-doc-command="export-jpeg-file">открыть экспорт JPEG</button></td>
<td><code>6</code>, <code>Shift+6</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="capture-window">Снять окно с интерфейсом</button></td>
<td><code>Ctrl+6</code></td>
</tr>
<tr>
<td><button type="button" data-doc-command="grid">Сетка</button>, <button type="button" data-doc-command="edges">Рёбра</button>, <button type="button" data-doc-command="frame">Границы</button></td>
<td><code>Ctrl+G</code>, <code>Ctrl+E</code>, <code>Ctrl+F</code></td>
</tr>
</tbody></table>
<p>См. <a href="camera.md">Камера и навигация</a> для работы мышью и свободного полёта.</p>
`,text:"Действие Клавиши Перейти между режимами Модель и Мир Tab на холсте Сменить проекцию O Сдвинуть вид Пробел и протяжка левой кнопкой Записать , восстановить ракурс 7 , 8 Включить или закрыть рендер F2 Сохранить PNG , открыть экспорт JPEG 6 , Shift+6 Снять окно с интерфейсом Ctrl+6 Сетка , Рёбра , Границы Ctrl+G , Ctrl+E , Ctrl+F См. Камера и навигация для работы мышью и свободного полёта."},{title:"Мир и шкала времени",id:"part-5",html:`<p>В <strong>Мире</strong> клавиши <code>M</code>, <code>N</code> и <code>P</code> означают рамку, повтор и штамп. Чтобы опустить объект, нажмите <button type="button" data-doc-command="object-ground">На пол</button>. Для совместного перемещения выберите <button type="button" data-doc-command="group">Сгруппировать</button>, для возврата к отдельным объектам — <button type="button" data-doc-command="ungroup">Разгруппировать</button>. В профиле Voxelbox <code>Ctrl+D</code> создаёт <button type="button" data-doc-command="clone-object">независимую копию</button>, <code>Ctrl+Shift+D</code> — <button type="button" data-doc-command="link-object">связанный экземпляр</button>.</p>
<p>Для <a href="animation.md">анимации</a> нажмите <code>Shift+Пробел</code>, чтобы запустить или остановить движение. Клавиши <code>,</code> и <code>.</code> листают кадры, с <code>Ctrl</code> переходят между ключами. <code>F5</code> записывает ключ, <code>F6</code> удаляет. В профиле Voxelbox записать ключ можно также клавишей <code>K</code>. В профиле MagicaVoxel <code>K</code> с левой кнопкой мыши вращает камеру.</p>
`,text:"В Мире клавиши M , N и P означают рамку, повтор и штамп. Чтобы опустить объект, нажмите На пол . Для совместного перемещения выберите Сгруппировать , для возврата к отдельным объектам — Разгруппировать . В профиле Voxelbox Ctrl+D создаёт независимую копию , Ctrl+Shift+D — связанный экземпляр . Для анимации нажмите Shift+Пробел , чтобы запустить или остановить движение. Клавиши , и . листают кадры, с Ctrl переходят между ключами. F5 записывает ключ, F6 удаляет. В профиле Voxelbox записать ключ можно также клавишей K . В профиле MagicaVoxel K с левой кнопкой мыши вращает камеру."},{title:"Проект и справка",id:"part-6",html:`<ul>
<li>Для начала работы откройте меню <strong>Файл</strong> и выберите <button type="button" data-doc-command="new">Новый проект…</button> или <button type="button" data-doc-command="open">Открыть…</button>.</li>
<li>Для записи на диск используйте <button type="button" data-doc-command="file-save">Сохранить</button> или <button type="button" data-doc-command="save-as">Сохранить как…</button>. <code>Ctrl+Shift+P</code> добавляет копию в <a href="projects.md">библиотеку</a>.</li>
<li><code>F10</code> переводит фокус к главному меню. В меню <strong>Вид</strong> можно открыть <button type="button" data-doc-command="console-toggle">Консоль</button> и <button type="button" data-doc-command="file-manual">Руководство…</button>. См. <a href="console.md">примеры команд</a>.</li>
</ul>
<p>Для справки о поле, кнопке или пункте меню наведите на него указатель и нажмите <code>Shift+F1</code>. Можно также выбрать <button type="button" data-doc-command="inspect-control">Вид → Что это?</button> и щёлкнуть по элементу. Откроется соответствующее место в руководстве.</p>
`,text:"Для начала работы откройте меню Файл и выберите Новый проект… или Открыть… . Для записи на диск используйте Сохранить или Сохранить как… . Ctrl+Shift+P добавляет копию в библиотеку . F10 переводит фокус к главному меню. В меню Вид можно открыть Консоль и Руководство… . См. примеры команд . Для справки о поле, кнопке или пункте меню наведите на него указатель и нажмите Shift+F1 . Можно также выбрать Вид → Что это? и щёлкнуть по элементу. Откроется соответствующее место в руководстве."},{title:"Переназначьте клавишу",id:"part-7",html:`<p>В окне сочетаний клавиш выберите <button type="button" data-doc-command="key-profile">Профиль</button> и откройте вкладку <button type="button" data-doc-command="keys-edit">Назначения</button>. Нажмите кнопку напротив нужной команды и затем одну клавишу без модификаторов. <code>Backspace</code> снимает назначение, <code>Esc</code> отменяет ввод. Кнопка <button type="button" data-doc-command="keys-reset">Сбросить профиль</button> восстанавливает исходные назначения выбранного профиля.</p>
<p>Если клавишу перехватывает браузер или система, используйте соответствующую кнопку редактора. Особенно полезно помнить об этом при работе с файлами и шкалой времени.</p>
<p>Для поиска по статьям руководства нажмите <code>Ctrl+K</code> или <code>⌘K</code>, для возврата к проекту — <code>Esc</code>.</p>
<p>В пошаговом режиме <code>Ctrl+Enter</code> переводит к следующей подсказке, <code>Ctrl+Shift+Enter</code> возвращает на шаг назад. На Mac используйте <code>⌘</code> вместо <code>Ctrl</code>. Кнопка <strong>К уроку</strong> возвращает к соответствующей команде в тексте. <code>Esc</code> закрывает подсказку.</p>
`,text:"В окне сочетаний клавиш выберите Профиль и откройте вкладку Назначения . Нажмите кнопку напротив нужной команды и затем одну клавишу без модификаторов. Backspace снимает назначение, Esc отменяет ввод. Кнопка Сбросить профиль восстанавливает исходные назначения выбранного профиля. Если клавишу перехватывает браузер или система, используйте соответствующую кнопку редактора. Особенно полезно помнить об этом при работе с файлами и шкалой времени. Для поиска по статьям руководства нажмите Ctrl+K или ⌘K , для возврата к проекту — Esc . В пошаговом режиме Ctrl+Enter переводит к следующей подсказке, Ctrl+Shift+Enter возвращает на шаг назад. На Mac используйте ⌘ вместо Ctrl . Кнопка К уроку возвращает к соответствующей команде в тексте. Esc закрывает подсказку."}],minutes:7,recipe:!1},{slug:"troubleshooting",section:"Справка",title:"Если что-то пошло не так",lead:`<p>Сначала посмотрите на режим вверху, активный слой, номер кадра и сообщение внизу редактора. Эти четыре подсказки помогают разобраться, что именно сейчас меняет инструмент.</p>
`,paragraphs:[{title:"Не получается поставить или убрать воксель",id:"part-1",html:`<table>
<thead>
<tr>
<th>Что видно</th>
<th>Что проверить</th>
</tr>
</thead>
<tbody><tr>
<td>Щелчок выбирает целое здание</td>
<td>Вы в «Мире». Дважды щёлкните по зданию или выберите его и нажмите <button type="button" data-doc-command="enter-model">В модель</button></td>
</tr>
<tr>
<td>Кисть не действует на видимую деталь</td>
<td>Включите рисование и нажмите <code>Shift+Alt</code> с щелчком по детали. Проверьте, что <a href="layers.md">нужный слой</a> видим и не заперт</td>
</tr>
<tr>
<td>Мазок обрывается на невидимой границе</td>
<td>Проверьте <a href="selection.md">маску</a>. В поле <button type="button" data-doc-command="mask">Маска</button> выберите <strong>Не учитывать</strong> или <button type="button" data-doc-command="select-clear">снимите выделение</button></td>
</tr>
<tr>
<td>Вместо точки получается столб или несколько копий</td>
<td>Раскройте <button type="button" data-doc-command="brush-more">Параметры кисти</button>. Нажмите <button type="button" data-doc-command="reset-axis">Без осей</button> и <button type="button" data-doc-command="reset-mirror">Без зеркал</button>. Задайте <button type="button" data-doc-command="radius">Радиус</button> 0 и выключите <button type="button" data-doc-command="even">Чётный диаметр</button></td>
</tr>
<tr>
<td>Штамп не появляется</td>
<td>Скопируйте выделение или выберите образец в <a href="brushes.md">библиотеке штампов</a>. Нажмите <code>Home</code> для сброса смещения</td>
</tr>
<tr>
<td>Сдвиг или вставка не подтверждается</td>
<td>Проверьте рамку фрагмента, в том числе за моделью. Уменьшите сдвиг или расширьте сетку в разделе <button type="button" data-doc-command="panel-edit">Правка</button> → <button type="button" data-doc-command="dimension-toggle">Размер</button></td>
</tr>
</tbody></table>
<p>Если <a href="extrude.md">выдавливание</a> кажется перевёрнутым, поверните камеру, чтобы хорошо видеть и поверхность, и её торец. Тяните по стрелке и смотрите на изменение X, Y и Z. Если длина больше ожидаемой на один слой, проверьте <button type="button" data-doc-command="faceFirst">Включать слой клика</button>.</p>
`,text:"Что видно Что проверить Щелчок выбирает целое здание Вы в «Мире». Дважды щёлкните по зданию или выберите его и нажмите В модель Кисть не действует на видимую деталь Включите рисование и нажмите Shift+Alt с щелчком по детали. Проверьте, что нужный слой видим и не заперт Мазок обрывается на невидимой границе Проверьте маску . В поле Маска выберите Не учитывать или снимите выделение Вместо точки получается столб или несколько копий Раскройте Параметры кисти . Нажмите Без осей и Без зеркал . Задайте Радиус 0 и выключите Чётный диаметр Штамп не появляется Скопируйте выделение или выберите образец в библиотеке штампов . Нажмите Home для сброса смещения Сдвиг или вставка не подтверждается Проверьте рамку фрагмента, в том числе за моделью. Уменьшите сдвиг или расширьте сетку в разделе Правка → Размер Если выдавливание кажется перевёрнутым, поверните камеру, чтобы хорошо видеть и поверхность, и её торец. Тяните по стрелке и смотрите на изменение X, Y и Z. Если длина больше ожидаемой на один слой, проверьте Включать слой клика ."},{title:"Изменилось больше деталей, чем хотелось",id:"part-2",html:`<p>Нажмите <button type="button" data-doc-command="undo">Отменить</button>, чтобы вернуться на один шаг назад. Если открыт черновик перемещения, <code>Esc</code> отменит весь черновик.</p>
<ul>
<li>Изменение образца <a href="palette.md">палитры</a> или <a href="materials.md">материала</a> действует на все детали с этим индексом. Для одной детали выберите другой индекс и перекрасьте её.</li>
<li><button type="button" data-doc-command="paint-layer">Весь слой</button> перекрашивает все занятые ячейки выбранных слоёв. Для части слоя выделите нужную область и используйте <button type="button" data-doc-command="select-paint">Покрасить</button> на полосе под холстом.</li>
<li>Если одновременно изменились несколько зданий, проверьте <a href="world.md">связанные экземпляры</a>. Перед следующей правкой выберите нужный объект в «Мире» и нажмите <button type="button" data-doc-command="unlink">Отвязать</button>.</li>
<li>Если изменения видны лишь на нескольких кадрах, проверьте <a href="animation.md">ключи модели</a> на шкале времени.</li>
</ul>
`,text:"Нажмите Отменить , чтобы вернуться на один шаг назад. Если открыт черновик перемещения, Esc отменит весь черновик. Изменение образца палитры или материала действует на все детали с этим индексом. Для одной детали выберите другой индекс и перекрасьте её. Весь слой перекрашивает все занятые ячейки выбранных слоёв. Для части слоя выделите нужную область и используйте Покрасить на полосе под холстом. Если одновременно изменились несколько зданий, проверьте связанные экземпляры . Перед следующей правкой выберите нужный объект в «Мире» и нажмите Отвязать . Если изменения видны лишь на нескольких кадрах, проверьте ключи модели на шкале времени."},{title:"Пропала модель или панель",id:"part-3",html:`<p>Нажмите <button type="button" data-doc-command="fit">Вписать модель</button> над холстом. Проверьте значки глаза у самого объекта, родительской группы, слоя мира и слоёв модели. Выйдите из изоляции повторным нажатием <code>Alt</code> с щелчком по глазу слоя.</p>
<p>Если пропала панель, выберите <button type="button" data-doc-command="file-reset">Вид → Сбросить вид и панели</button>. Чтобы изменить тему и цвет выделения кнопок, откройте <button type="button" data-doc-command="file-appearance">Вид → Оформление…</button>. На узком экране выберите вкладку <strong>Кисть</strong>, <strong>Палитра</strong>, <strong>Слои</strong> или <strong>Правка</strong>. Если буквы вводятся в поле, выйдите из него клавишей <code>Tab</code>. Уточните активный профиль в <a href="shortcuts.md">сочетаниях клавиш</a>.</p>
`,text:"Нажмите Вписать модель над холстом. Проверьте значки глаза у самого объекта, родительской группы, слоя мира и слоёв модели. Выйдите из изоляции повторным нажатием Alt с щелчком по глазу слоя. Если пропала панель, выберите Вид → Сбросить вид и панели . Чтобы изменить тему и цвет выделения кнопок, откройте Вид → Оформление… . На узком экране выберите вкладку Кисть , Палитра , Слои или Правка . Если буквы вводятся в поле, выйдите из него клавишей Tab . Уточните активный профиль в сочетаниях клавиш ."},{title:"Рендер зернистый, медленный или пустой",id:"part-4",html:`<ul>
<li><strong>В кадре один объект.</strong> Выйдите из режима рендера, выберите <button type="button" data-doc-command="mode-world">Мир</button> и снова нажмите <button type="button" data-doc-command="mode-render">Рендер</button>.</li>
<li><strong>Счётчик всё время начинается заново.</strong> Закончите движение камеры и настройку освещения. Подождите, пока накопятся выборки. Для пробы на вкладке <button type="button" data-doc-command="rt-tab-frame">Кадр</button> выберите <button type="button" data-doc-command="rt-sizeMode">Размер</button> → <strong>По окну</strong> и введите <code>16</code> в поле <button type="button" data-doc-command="rt-samples">Выборок</button>. Сравните результат <a href="denoise.md">с фильтром и без него</a>.</li>
<li><strong>Нет цвета или света.</strong> В поле <button type="button" data-doc-command="rt-pass">Канал</button> выберите <strong>Полный рендер</strong>. Проверьте <button type="button" data-doc-command="rt-exposure">экспозицию</button> и <button type="button" data-doc-command="rt-saturation">насыщенность</button>. На вкладке <button type="button" data-doc-command="rt-tab-light">Свет</button> проверьте солнце и окружение.</li>
<li><strong>Сцена слишком велика.</strong> Скройте дальние группы для пробного кадра. Если сообщение касается длины пути луча, уменьшите расстояние между частями сцены или снимите её по частям.</li>
<li><strong>Сообщение о WebGL 2.</strong> Сохраните VBOX и проверьте поддержку WebGL 2 и аппаратное ускорение в браузере. Для OIDN дополнительно нужны WebGPU и поддержка HDR в WebGL 2. Обычный фильтр можно использовать и без OIDN.</li>
</ul>
`,text:"В кадре один объект. Выйдите из режима рендера, выберите Мир и снова нажмите Рендер . Счётчик всё время начинается заново. Закончите движение камеры и настройку освещения. Подождите, пока накопятся выборки. Для пробы на вкладке Кадр выберите Размер → По окну и введите 16 в поле Выборок . Сравните результат с фильтром и без него . Нет цвета или света. В поле Канал выберите Полный рендер . Проверьте экспозицию и насыщенность . На вкладке Свет проверьте солнце и окружение. Сцена слишком велика. Скройте дальние группы для пробного кадра. Если сообщение касается длины пути луча, уменьшите расстояние между частями сцены или снимите её по частям. Сообщение о WebGL 2. Сохраните VBOX и проверьте поддержку WebGL 2 и аппаратное ускорение в браузере. Для OIDN дополнительно нужны WebGPU и поддержка HDR в WebGL 2. Обычный фильтр можно использовать и без OIDN."},{title:"Сохранённый файл отличается от ожидаемого",id:"part-5",html:`<p>Если вместо большого изображения получили уменьшенную копию, задайте точный размер в <strong>Кадр</strong> и нажмите <button type="button" data-doc-command="rt-photo">Фото</button>. Кнопка <button type="button" data-doc-command="rt-save">PNG</button> сохраняет разрешение предпросмотра. Для <a href="alpha.md">прозрачной подложки</a> используйте PNG.</p>
<p>Если браузер не может записать MP4, выберите в поле <button type="button" data-doc-command="seq-type">Формат</button> <strong>WebM · VP9</strong> или <strong>Кадры PNG в ZIP</strong>. Для неподвижной камеры с движущимися объектами выберите <button type="button" data-doc-command="seq-source">Источник</button> → <strong>Ключевые кадры</strong>. Для одновременного вращения и движения используйте <a href="orbit.md">облёт с анимацией</a>.</p>
<p>Если в VOX нет локальных слоёв, вернитесь к <a href="projects.md">исходному VBOX</a>. При экспорте VOX видимые слои внутри модели объединяются. Если вкладку закрыли без сохранения, проверьте <button type="button" data-doc-command="recover">Файл → Резервные копии…</button> в том же браузере.</p>
`,text:"Если вместо большого изображения получили уменьшенную копию, задайте точный размер в Кадр и нажмите Фото . Кнопка PNG сохраняет разрешение предпросмотра. Для прозрачной подложки используйте PNG. Если браузер не может записать MP4, выберите в поле Формат WebM · VP9 или Кадры PNG в ZIP . Для неподвижной камеры с движущимися объектами выберите Источник → Ключевые кадры . Для одновременного вращения и движения используйте облёт с анимацией . Если в VOX нет локальных слоёв, вернитесь к исходному VBOX . При экспорте VOX видимые слои внутри модели объединяются. Если вкладку закрыли без сохранения, проверьте Файл → Резервные копии… в том же браузере."}],minutes:5,recipe:!1}],ja={"airship.mp4":"./docs/media/airship.mp4","airship.webp":"./docs/media/airship.webp","alpha.webp":"./docs/media/alpha.webp","beacon.webp":"./docs/media/beacon.webp","camera-de.webp":"./docs/media/camera-de.webp","camera-en.webp":"./docs/media/camera-en.webp","camera-es.webp":"./docs/media/camera-es.webp","camera-fr.webp":"./docs/media/camera-fr.webp","camera-ko.webp":"./docs/media/camera-ko.webp","camera-zh-cn.webp":"./docs/media/camera-zh-cn.webp","camera.webp":"./docs/media/camera.webp","citadel.webp":"./docs/media/citadel.webp","denoise-before.webp":"./docs/media/denoise-before.webp","denoise.webp":"./docs/media/denoise.webp","desk-done.webp":"./docs/media/desk-done.webp","desk-legs.webp":"./docs/media/desk-legs.webp","example-gallery-de.webp":"./docs/media/example-gallery-de.webp","example-gallery-en.webp":"./docs/media/example-gallery-en.webp","example-gallery-es.webp":"./docs/media/example-gallery-es.webp","example-gallery-fr.webp":"./docs/media/example-gallery-fr.webp","example-gallery-ko.webp":"./docs/media/example-gallery-ko.webp","example-gallery-zh-cn.webp":"./docs/media/example-gallery-zh-cn.webp","example-gallery.webp":"./docs/media/example-gallery.webp","extrude-en.mp4":"./docs/media/extrude-en.mp4","extrude-en.webp":"./docs/media/extrude-en.webp","extrude.mp4":"./docs/media/extrude.mp4","extrude.webp":"./docs/media/extrude.webp","flag.webp":"./docs/media/flag.webp","framing-classic.webp":"./docs/media/framing-classic.webp","framing-pano.webp":"./docs/media/framing-pano.webp","framing-portrait.webp":"./docs/media/framing-portrait.webp","framing-square.webp":"./docs/media/framing-square.webp","framing-wide.webp":"./docs/media/framing-wide.webp","harbor.webp":"./docs/media/harbor.webp","highlands-2.webp":"./docs/media/highlands-2.webp","highlands-3.webp":"./docs/media/highlands-3.webp","highlands-4.webp":"./docs/media/highlands-4.webp","highlands.webp":"./docs/media/highlands.webp","island.webp":"./docs/media/island.webp","keys-dark-en.mp4":"./docs/media/keys-dark-en.mp4","keys-dark-en.webp":"./docs/media/keys-dark-en.webp","keys-dark.mp4":"./docs/media/keys-dark.mp4","keys-dark.webp":"./docs/media/keys-dark.webp","keys-light-en.mp4":"./docs/media/keys-light-en.mp4","keys-light-en.webp":"./docs/media/keys-light-en.webp","keys-light.mp4":"./docs/media/keys-light.mp4","keys-light.webp":"./docs/media/keys-light.webp","macro-before.webp":"./docs/media/macro-before.webp","macro.webp":"./docs/media/macro.webp","materials-de.webp":"./docs/media/materials-de.webp","materials-en.webp":"./docs/media/materials-en.webp","materials-es.webp":"./docs/media/materials-es.webp","materials-fr.webp":"./docs/media/materials-fr.webp","materials-ko.webp":"./docs/media/materials-ko.webp","materials-zh-cn.webp":"./docs/media/materials-zh-cn.webp","materials.webp":"./docs/media/materials.webp","metropolis-2.webp":"./docs/media/metropolis-2.webp","metropolis-3.webp":"./docs/media/metropolis-3.webp","metropolis-4.webp":"./docs/media/metropolis-4.webp","metropolis.webp":"./docs/media/metropolis.webp","monochrome-before.webp":"./docs/media/monochrome-before.webp","monochrome.mp4":"./docs/media/monochrome.mp4","monochrome.webp":"./docs/media/monochrome.webp","night-before.webp":"./docs/media/night-before.webp","night.webp":"./docs/media/night.webp","orbit.mp4":"./docs/media/orbit.mp4","orbit.webp":"./docs/media/orbit.webp","palette-de.webp":"./docs/media/palette-de.webp","palette-en.webp":"./docs/media/palette-en.webp","palette-es.webp":"./docs/media/palette-es.webp","palette-fr.webp":"./docs/media/palette-fr.webp","palette-ko.webp":"./docs/media/palette-ko.webp","palette-zh-cn.webp":"./docs/media/palette-zh-cn.webp","palette.webp":"./docs/media/palette.webp","panorama.webp":"./docs/media/panorama.webp","relief-before.webp":"./docs/media/relief-before.webp","relief.webp":"./docs/media/relief.webp","render-de.webp":"./docs/media/render-de.webp","render-en.webp":"./docs/media/render-en.webp","render-es.webp":"./docs/media/render-es.webp","render-fr.webp":"./docs/media/render-fr.webp","render-ko.webp":"./docs/media/render-ko.webp","render-zh-cn.webp":"./docs/media/render-zh-cn.webp","render.webp":"./docs/media/render.webp","selection-de.webp":"./docs/media/selection-de.webp","selection-en.webp":"./docs/media/selection-en.webp","selection-es.webp":"./docs/media/selection-es.webp","selection-fr.webp":"./docs/media/selection-fr.webp","selection-ko.webp":"./docs/media/selection-ko.webp","selection-zh-cn.webp":"./docs/media/selection-zh-cn.webp","selection.webp":"./docs/media/selection.webp","shadows-before.webp":"./docs/media/shadows-before.webp","shadows.webp":"./docs/media/shadows.webp","shipyard.webp":"./docs/media/shipyard.webp","start-de.webp":"./docs/media/start-de.webp","start-en.webp":"./docs/media/start-en.webp","start-es.webp":"./docs/media/start-es.webp","start-fr.webp":"./docs/media/start-fr.webp","start-ko.webp":"./docs/media/start-ko.webp","start-zh-cn.webp":"./docs/media/start-zh-cn.webp","start.webp":"./docs/media/start.webp","studio-before.webp":"./docs/media/studio-before.webp","studio.webp":"./docs/media/studio.webp","trains.mp4":"./docs/media/trains.mp4","trains.webp":"./docs/media/trains.webp","viaduct.mp4":"./docs/media/viaduct.mp4","viaduct.webp":"./docs/media/viaduct.webp","waterfall.mp4":"./docs/media/waterfall.mp4","waterfall.webp":"./docs/media/waterfall.webp"},py={orbit:"./out/tutorials/orbit",monochrome:"./out/tutorials/monochrome",waterfall:"./out/tutorials/waterfall",viaduct:"./out/tutorials/viaduct",airship:"./out/tutorials/airship",trains:"./out/tutorials/trains"},by=`/* A reading surface isolated from the inspector and the WebGL stage. */
#manual {
  color: var(--foreground);
  background: var(--background);
  border: 0;
  border-radius: 0;
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  overflow: hidden;
  font:
    400 16px/1.64 "Golos Text",
    system-ui,
    sans-serif;
  -webkit-user-select: text;
  user-select: text;
  --rule: 1px solid var(--border);
  --rail: clamp(244px, 20vw, 284px);
  --inset: clamp(28px, 4.8vw, 85px);
}
#manual::backdrop {
  background: var(--background);
  backdrop-filter: none;
}
#manual :is(h1, h2, h3, p, figure, ol, ul) {
  margin: 0;
}
#manual :is(h1, h2, h3) {
  color: var(--foreground);
  width: auto;
  display: block;
  letter-spacing: -0.035em;
  text-wrap: balance;
  line-height: 1.2;
}
#manual h1 {
  padding: 0;
  font-size: clamp(30px, 3vw, 43px);
  font-weight: 610;
  letter-spacing: -0.035em;
}
#manual h2 {
  font-size: 24px;
  font-weight: 610;
}
#manual h3 {
  font-size: 19px;
  font-weight: 560;
}
#manual a {
  text-decoration: none;
  color: inherit;
}
#manual button {
  cursor: pointer;
  background: transparent;
  color: var(--foreground);
  font-size: 14px;
  border-color: transparent;
  min-height: 38px;
  padding: 8px 11px;
  gap: 8px;
  font-weight: 490;
}
#manual button:hover {
  background: var(--accent);
}
#manual :is(button, a, input):focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
#manual :is(kbd, code) {
  font-variant-numeric: tabular-nums;
  background: var(--secondary);
  border: 1px solid var(--border);
  color: var(--foreground);
  padding: 0.09em 0.32em;
  border-radius: 5px;
  font-size: 0.88em;
  line-height: inherit;
}
#manual kbd {
  font-family: inherit;
  line-height: 1.4;
  font-weight: 500;
}
#manual .icon {
  width: 18px;
  height: 18px;
}
.manual-shell {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100%;
  width: 100%;
}
.manual-top {
  display: grid;
  grid-template-columns: 1fr minmax(290px, 430px) 1fr;
  align-items: center;
  gap: 18px;
  min-height: 68px;
  background: var(--bar);
  border-bottom: var(--rule);
  padding: 0 25px;
}
.manual-brand {
  font-weight: 640;
  font-size: 19px;
  display: inline-flex;
  justify-self: start;
  align-items: center;
  gap: 10px;
  letter-spacing: -0.04em;
}
.manual-brand span {
  font-size: 14px;
  font-weight: 470;
  letter-spacing: -0.01em;
  color: var(--muted-foreground);
  padding-left: 15px;
  border-left: 1px solid var(--input);
  margin-left: 6px;
}
:root:not(.dark) .manual-brand svg {
  filter: brightness(0.74) saturate(1.35);
}
#manual .manual-toggle {
  display: none;
}
#manual .manual-search {
  border: 1px solid var(--border);
  background: var(--field);
  border-radius: 8px;
  color: var(--muted-foreground);
  font-weight: 400;
  padding: 7px 10px;
  justify-content: flex-start;
  gap: 10px;
}
#manual .manual-search:hover {
  border-color: var(--indicator);
}
#manual .manual-search kbd {
  margin-left: auto;
  font-size: 12px;
  padding: 1px 6px;
  color: var(--muted-foreground);
  border-color: var(--input);
  background: var(--background);
}
#manual .manual-exit {
  justify-self: end;
  background: var(--secondary);
  border-radius: 7px;
  padding-inline: 16px;
}
#manual .manual-exit:hover {
  background: var(--accent);
}
.manual-work {
  display: grid;
  grid-template-columns: var(--rail) minmax(0, 1fr);
  overflow: hidden;
  min-height: 0;
  position: relative;
}
.manual-chapters {
  display: block;
  overflow: auto;
  border-right: var(--rule);
  background: var(--bar);
  padding: 22px 14px 64px;
  overscroll-behavior: contain;
  scroll-padding: 48px 0;
}
#manual .manual-chapters h2 {
  font-size: 13px;
  letter-spacing: 0;
  font-weight: 600;
  margin: 25px 12px 7px;
}
#manual .manual-chapters a {
  display: flex;
  align-items: center;
  gap: 9px;
  line-height: 1.38;
  font-size: 14px;
  min-height: 35px;
  padding: 7px 12px;
  color: var(--muted-foreground);
  border-radius: 6px;
}
#manual .manual-chapters h2 a {
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
  justify-content: space-between;
  margin: -6px -12px;
  gap: 3px;
}
#manual .manual-chapters h2 a .icon {
  width: 15px;
}
#manual .manual-chapters a:hover {
  background: var(--secondary);
  color: var(--foreground);
}
#manual .manual-chapters a[aria-current] {
  color: var(--selected-foreground);
  background: var(--selected);
  font-weight: 510;
}
.manual-scroll {
  min-height: 0;
  min-width: 0;
  overflow: auto;
  overscroll-behavior: contain;
  outline: none;
  scroll-padding-top: 32px;
}
.manual-home {
  max-width: 1200px;
  margin-inline: auto;
  padding: clamp(28px, 3.2vw, 52px) var(--inset) 90px;
}
#manual .manual-home > h1 {
  margin-block: 12px;
}
#manual .manual-home > p {
  color: var(--muted-foreground);
  font-size: 17px;
  max-width: 70ch;
  margin-bottom: 27px;
}
.manual-intro {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  background: #354151;
  border-radius: 14px;
  padding: clamp(27px, 3.5vw, 52px);
  color: #fff;
}
.manual-intro > div {
  max-width: 60%;
  position: relative;
  z-index: 1;
}
#manual .manual-intro h1 {
  color: #fff;
}
#manual .manual-intro p {
  margin: 14px 0 23px;
  color: #e1e8f1;
  font-size: 17px;
  line-height: 1.55;
  max-width: 38ch;
}
.manual-intro img {
  position: absolute;
  right: 0;
  top: 0;
  height: 100%;
  width: 48%;
  object-fit: contain;
  object-position: center center;
  mask-image: linear-gradient(to right, transparent, #000 24%, #000 80%, transparent);
}
#manual :is(a, button).manual-primary {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 14px;
  font-weight: 570;
  line-height: 1.3;
  padding: 11px 16px;
  min-height: 42px;
  border: 0;
  border-radius: 7px;
  color: var(--primary-foreground);
  background: var(--primary);
}
#manual :is(a, button).manual-primary:hover {
  background: var(--primary-hover);
}
#manual a.manual-primary .icon {
  width: 16px;
}
#manual .manual-home > h2,
.manual-group-title {
  margin: 36px 0 17px;
}
.manual-group-title {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: space-between;
}
#manual .manual-group-title a {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--primary);
  font-size: 14px;
  font-weight: 510;
}
.manual-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 23px 20px;
}
.manual-card {
  min-width: 0;
  display: block;
  border-radius: 9px;
}
.manual-cover {
  position: relative;
  aspect-ratio: 16/9;
  overflow: hidden;
  background: var(--field);
  border-radius: 9px;
}
.manual-cover img {
  height: 100%;
  width: 100%;
  object-fit: cover;
  display: block;
}
.manual-cover b {
  display: flex;
  align-items: center;
  gap: 5px;
  position: absolute;
  bottom: 10px;
  right: 10px;
  background: #101216da;
  border-radius: 5px;
  font-size: 12px;
  line-height: 20px;
  color: #fff;
  font-weight: 500;
  padding: 1px 7px;
}
#manual .manual-cover b .icon {
  width: 12px;
  height: 12px;
  fill: currentColor;
}
.manual-cover.cover-monochrome img {
  object-position: 50% 36%;
}
.manual-cover.cover-waterfall img {
  object-position: 50% 35%;
}
.manual-card-info {
  display: flex;
  gap: 6px;
  align-items: flex-start;
  justify-content: space-between;
  line-height: 1.35;
  margin-top: 11px;
}
.manual-card-info strong {
  font-weight: 540;
  letter-spacing: -0.015em;
}
.manual-card-info .icon {
  color: var(--muted-foreground);
  margin-top: 2px;
}
#manual .manual-card:hover,
#manual .manual-card:hover .icon {
  color: var(--primary);
}
.manual-tail,
.manual-pages {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 24px;
  border-top: var(--rule);
  padding-top: 20px;
  margin-top: 38px;
}
.manual-tail a {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  line-height: 1.3;
  padding: 9px 0;
  font-size: 15px;
}
#manual .manual-tail a:hover,
#manual .manual-pages a:hover {
  color: var(--primary);
}

/* Chapters use a narrow text measure and a persistent table of contents. */
.manual-reader {
  display: grid;
  grid-template-columns: minmax(0, 730px) minmax(190px, 232px);
  justify-content: center;
  align-items: start;
  gap: clamp(36px, 5.2vw, 86px);
  padding: 48px var(--inset) 96px;
}
.manual-reader.with-clip {
  grid-template-columns: minmax(0, 700px) minmax(225px, 270px);
}
.manual-article {
  min-width: 0;
  overflow-wrap: anywhere;
}
#manual .manual-crumb {
  display: inline-flex;
  align-items: center;
  color: var(--primary);
  font-weight: 510;
  font-size: 14px;
}
#manual .manual-article h1 {
  margin-top: 10px;
}
.manual-lead {
  font-size: 18px;
  line-height: 1.65;
  color: var(--muted-foreground);
  text-wrap: pretty;
}
.manual-tools {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin: 23px 0 30px;
}
#manual .manual-copy {
  font-size: 13px;
  font-weight: 430;
  color: var(--muted-foreground);
  padding-inline: 4px;
}
#manual .manual-copy .icon {
  width: 16px;
}
.manual-article section {
  scroll-margin-top: 12px;
  outline: none;
  min-width: 0;
}
#manual .manual-article h2 {
  margin: 36px 0 17px;
  font-size: clamp(22px, 2.1vw, 27px);
}
#manual .manual-article h3 {
  margin: 25px 0 12px;
}
#manual .manual-markdown :is(p, ol, ul, pre, table, blockquote) {
  margin: 15px 0;
}
#manual .manual-markdown :is(ol, ul) {
  padding-left: 1.5em;
}
#manual .manual-markdown li {
  padding-left: 5px;
  margin: 10px 0;
}
.manual-markdown li::marker {
  font-weight: 590;
  color: var(--primary);
}
#manual .manual-markdown strong {
  font-weight: 590;
}
#manual .manual-markdown a {
  color: var(--primary);
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
  text-underline-offset: 3px;
}
#manual .manual-markdown a:hover {
  text-decoration-color: currentColor;
}
#manual .manual-markdown code {
  white-space: pre-wrap;
}
#manual .manual-markdown pre {
  padding: 14px 17px;
  background: var(--field);
  border: var(--rule);
  border-radius: var(--radius);
  white-space: pre-wrap;
  overflow: auto;
}
#manual .manual-markdown pre code {
  display: block;
  background: transparent;
  border: 0;
  padding: 0;
  overflow-wrap: anywhere;
}
#manual .manual-markdown blockquote {
  border-left: 3px solid var(--primary);
  background: color-mix(in srgb, var(--primary) 6%, transparent);
  border-radius: 0 7px 7px 0;
  padding: 1px 17px;
  font-size: 15px;
}
.manual-markdown table {
  border-collapse: collapse;
  width: 100%;
  font-size: 14px;
  line-height: 1.55;
}
.manual-markdown :is(th, td) {
  padding: 10px 12px;
  border-bottom: var(--rule);
  vertical-align: top;
  text-align: left;
}
.manual-markdown th {
  background: var(--secondary);
  font-weight: 560;
}
.manual-markdown td:first-child {
  font-weight: 480;
}
.manual-markdown table code {
  font-size: 13px;
}
.manual-pages a {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.35;
  font-size: 15px;
  font-weight: 530;
}
.manual-pages a:nth-child(2) {
  text-align: right;
  align-items: end;
}
.manual-pages a small {
  color: var(--muted-foreground);
  font-size: 13px;
  font-weight: 400;
}
.manual-outline {
  display: grid;
  gap: 2px;
  position: sticky;
  top: 30px;
  max-height: calc(100dvh - 128px);
  overflow: auto;
  overscroll-behavior: contain;
  padding: 4px;
}
#manual .manual-outline h2 {
  font-size: 14px;
  font-weight: 560;
  letter-spacing: 0;
  margin: 0 0 12px;
}
#manual .manual-outline a {
  padding: 6px 10px 6px 14px;
  color: var(--muted-foreground);
  border-left: 2px solid var(--border);
  font-size: 13px;
  line-height: 1.45;
}
#manual .manual-outline a:hover {
  color: var(--foreground);
}
#manual .manual-outline a[aria-current] {
  border-color: var(--primary);
  color: var(--primary);
}
#manual .manual-outline figure {
  margin-bottom: 19px;
}
.manual-figure {
  display: grid;
  place-items: center;
  width: 100%;
  overflow: hidden;
  border-radius: 10px;
  background: var(--field);
}
.manual-figure :is(img, video) {
  display: block;
  width: 100%;
  height: auto;
  max-height: 440px;
  object-fit: contain;
}
.manual-figure.figure-waterfall video {
  aspect-ratio: 9/16;
  max-height: min(50dvh, 480px);
  background: #08090a;
}
.manual-figure.figure-alpha {
  background: conic-gradient(var(--border) 25%, var(--muted) 0 50%, var(--border) 0 75%, var(--muted) 0)
    0 0/24px 24px;
}
.manual-inline-clip {
  display: none;
}
.manual-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 15px;
}
.manual-pair img {
  width: 100%;
  border-radius: 9px;
}
.manual-pair figcaption {
  font-size: 13px;
  color: var(--muted-foreground);
}
.manual-veil,
.manual-dim {
  position: absolute;
  inset: 0;
  background: #06091494;
  z-index: 5;
}
.manual-veil {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: min(11vh, 98px) 16px 10px;
  backdrop-filter: blur(3px);
}
.manual-finder {
  width: min(650px, 100%);
  max-height: 100%;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--input);
  background: var(--popover);
  box-shadow: var(--floating-shadow);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}
.manual-query {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 10px 13px 10px 20px;
  border-bottom: var(--rule);
}
#manual .manual-query input {
  padding: 4px 0;
  min-height: 40px;
  border: 0;
  outline: none;
  color: var(--foreground);
  background: none;
  flex: 1;
  font-size: 17px;
}
.manual-results {
  padding: 8px;
  overflow: auto;
  max-height: 60dvh;
  scroll-padding: 10px;
}
#manual .manual-results a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  gap: 10px;
  font-size: 15px;
  line-height: 1.4;
  border-radius: 6px;
}
.manual-results small {
  display: block;
  color: var(--muted-foreground);
  font-size: 12px;
  margin-bottom: 3px;
}
#manual .manual-results a:hover {
  background: var(--accent);
}
#manual .manual-results a[aria-selected="true"] {
  background: var(--selected);
  color: var(--selected-foreground);
}
#manual .manual-results p {
  font-size: 15px;
  padding: 23px;
  color: var(--muted-foreground);
}
@media (max-width: 1200px) {
  #manual {
    --inset: 34px;
  }
  .manual-reader {
    grid-template-columns: minmax(0, 765px);
  }
  .manual-reader:not(.with-clip) .manual-outline {
    display: none;
  }
  .manual-reader.with-clip {
    grid-template-columns: minmax(0, 1fr) 210px;
    gap: 26px;
  }
  .manual-brand span {
    display: none;
  }
  .manual-brand {
    font-size: 18px;
  }
  .manual-intro img {
    object-fit: contain;
    mask-image: linear-gradient(to right, transparent, #000 22%, #000 90%, transparent);
  }
}
@media (max-width: 1010px) {
  .manual-reader.with-clip {
    grid-template-columns: minmax(0, 710px);
  }
  .manual-inline-clip {
    display: block;
    max-width: 290px;
    margin: auto;
  }
  .with-clip .manual-outline {
    display: none;
  }
  .manual-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .manual-top {
    grid-template-columns: 1fr minmax(200px, 1.45fr) 1fr;
    padding-inline: 18px;
  }
}
@media (max-width: 825px) {
  #manual {
    --inset: 23px;
  }
  #manual .manual-toggle {
    display: inline-flex;
    padding: 6px;
  }
  .manual-top {
    display: flex;
    gap: 10px;
    min-height: 60px;
    padding-inline: 12px 16px;
  }
  .manual-brand {
    margin-right: auto;
  }
  .manual-work {
    grid-template-columns: minmax(0, 1fr);
  }
  .manual-chapters {
    display: none;
  }
  .manual-chapters.is-open {
    display: block;
    position: absolute;
    inset: 0 auto 0 0;
    z-index: 6;
    width: min(320px, 86vw);
    box-shadow: var(--floating-shadow);
  }
  #manual .manual-chapters a {
    min-height: 42px;
  }
  .manual-reader {
    padding-top: 28px;
  }
}
@media (max-width: 660px) {
  #manual {
    --inset: 18px;
  }
  #manual .manual-search :is(span, kbd) {
    display: none;
  }
  #manual .manual-search {
    padding: 7px;
    border: 0;
    background: none;
  }
  #manual .manual-exit {
    padding: 7px 11px;
  }
  .manual-brand {
    font-size: 16px;
    gap: 5px;
  }
  .manual-brand svg {
    width: 24px;
  }
  .manual-intro {
    padding: 24px;
  }
  .manual-intro > div {
    max-width: none;
  }
  .manual-intro img {
    position: relative;
    display: block;
    width: 90%;
    margin: 10px auto -24px;
    max-height: 228px;
    object-fit: contain;
    mask-image: radial-gradient(ellipse closest-side, #000 70%, transparent 133%);
  }
  #manual .manual-intro p,
  .manual-lead {
    font-size: 16px;
  }
  .manual-top {
    gap: 4px;
    padding-inline: 8px 12px;
  }
  .manual-cards {
    gap: 22px 12px;
  }
  .manual-card-info {
    font-size: 14px;
  }
  .manual-card-info .icon {
    display: none;
  }
  .manual-markdown :is(td, th) {
    padding: 9px 6px;
  }
  #manual .manual-markdown table {
    overflow: auto;
    display: block;
    max-width: 100%;
    overscroll-behavior-inline: contain;
  }
  .manual-markdown :is(td, th) {
    min-width: 68px;
    overflow-wrap: normal;
  }
  #manual .manual-group-title h2 {
    font-size: 21px;
  }
  .manual-tools {
    gap: 5px 14px;
  }
  .manual-tail {
    grid-template-columns: 1fr;
    gap: 4px;
  }
}
@media (max-width: 385px) {
  #manual .manual-exit .icon {
    display: none;
  }
  #manual .manual-group-title a {
    font-size: 13px;
    white-space: nowrap;
  }
  .manual-cards {
    grid-template-columns: 1fr;
  }
}

/* Blocks and viewpoints are part of the lessons, not editor chrome. */
#manual .manual-command {
  margin: 18px 0;
  padding: 10px 14px 15px;
  display: grid;
  border: var(--rule);
  border-radius: 9px;
  background: var(--field);
}
#manual .manual-command pre {
  border: none;
  margin: 5px 0 0;
  padding: 0;
  overflow-wrap: anywhere;
  user-select: all;
}
#manual .manual-command button {
  font-size: 13px;
  justify-self: end;
  min-height: 30px;
  padding: 4px 9px;
  color: var(--primary);
  background: var(--secondary);
}
#manual .manual-command button:hover {
  background: var(--accent);
}
.manual-world {
  display: grid;
  gap: 12px;
}
.manual-places {
  display: flex;
  gap: 4px;
  border-bottom: var(--rule);
}
#manual .manual-places button {
  border-bottom: 2px solid transparent;
  border-radius: 0;
  color: var(--muted-foreground);
}
#manual .manual-places button[aria-pressed="true"] {
  color: var(--primary);
  border-color: var(--primary);
}
.manual-shot {
  width: 100%;
  aspect-ratio: 4/3;
  display: block;
  border-radius: 10px;
}
.manual-angles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
#manual .manual-angles button {
  padding: 0;
  border: none;
  border-radius: 6px;
  overflow: hidden;
}
#manual .manual-angles button:hover,
#manual .manual-angles button[aria-pressed="true"] {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
.manual-angles img {
  width: 100%;
  display: block;
  aspect-ratio: 4/3;
}
.manual-world figcaption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 14px;
}
#manual .manual-world figcaption .manual-primary {
  font-size: 14px;
  padding: 9px 13px;
  min-height: 36px;
}
@media (max-width: 500px) {
  #manual .manual-places button {
    font-size: 13px;
    padding-inline: 6px;
  }
  .manual-world figcaption {
    flex-direction: column;
  }
}
.manual-crumb-row {
  display: flex;
  align-items: center;
  gap: 9px;
}
.manual-crumb-row .manual-crumb {
  margin-right: auto;
}
#manual .manual-crumb-row > a:last-child {
  display: inline-flex;
  align-items: center;
  padding: 6px;
  border-radius: 6px;
  color: var(--muted-foreground);
}
#manual .manual-crumb-row > a:last-child:hover {
  background: var(--accent);
  color: var(--foreground);
}
#manual .manual-crumb-row .icon {
  height: 16px;
  width: 16px;
}
#manual .manual-crumb-row .manual-copy {
  min-height: 32px;
}
#manual .manual-places button[aria-pressed="true"] {
  border-color: transparent transparent var(--primary);
  box-shadow: none;
}
.manual-figure.figure-trains video {
  aspect-ratio: 4/3;
}
.manual-figure.figure-orbit video {
  aspect-ratio: 16/9;
}
#manual .manual-query input {
  min-width: 0;
}
.manual-intro {
  background: radial-gradient(ellipse at 78% 82%, #506078 0%, #364354 49%, #303b4a 100%);
}
.manual-intro img {
  mask-image: none;
}
@media (min-width: 661px) {
  .manual-intro img {
    transform: scale(1.1);
  }
}
@media (max-width: 580px) {
  #manual .manual-crumb-row {
    gap: 5px;
  }
  #manual .manual-crumb-row .manual-copy {
    font-size: 0;
    gap: 0;
    min-width: 32px;
  }
  #manual .manual-crumb-row .icon {
    width: 18px;
    height: 18px;
  }
  #manual .manual-copy:focus-visible {
    outline-offset: 0;
  }
  #manual .manual-places button {
    line-height: 1.3;
  }
  #manual .manual-intro img {
    max-height: 160px;
  }
}

#manual .manual-compare {
  overflow: hidden;
}
.manual-reveal {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--field);
  border-radius: 9px;
}
.manual-reveal img {
  grid-area: 1/1;
  width: 100%;
  display: block;
  pointer-events: none;
  user-select: none;
}
#manual .manual-compare:is(.compare-studio, .compare-denoise) {
  max-width: 490px;
  margin-inline: auto;
}
#manual .manual-compare.compare-monochrome {
  max-width: 490px;
  margin-inline: auto;
}
#manual .manual-reveal input[type="range"] {
  position: absolute;
  margin: 0;
  inset: 0;
  height: 100%;
  width: 100%;
  opacity: 0;
  cursor: ew-resize;
  touch-action: pan-y;
}
#manual .manual-reveal:has(input:focus-visible) {
  outline: 3px solid var(--ring);
  outline-offset: -3px;
}
.manual-divider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #fff;
  pointer-events: none;
  box-shadow: 0 0 4px #0006;
}
.manual-divider span {
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  color: #20262d;
  position: absolute;
  top: 50%;
  left: 1px;
  transform: translate(-50%, -50%);
  box-shadow: 0 2px 8px #0005;
  border-radius: 50%;
  width: 34px;
  height: 34px;
}
#manual .manual-divider .icon {
  width: 15px;
  height: 15px;
}
.manual-divider .icon:first-child {
  transform: rotate(180deg);
}
.manual-compare figcaption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 5px;
  padding: 6px 0;
}
#manual .manual-compare button {
  color: var(--muted-foreground);
  font-size: 13px;
  padding: 5px 6px;
  line-height: 1.4;
  min-height: 31px;
  white-space: normal;
}
#manual .manual-compare button:nth-child(2) {
  color: var(--primary);
}
#manual .manual-film {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(239px, 1fr);
  gap: 20px;
  padding: 16px 20px 16px 16px;
  border: var(--rule);
  border-radius: 12px;
  align-items: center;
  background: var(--bar);
  margin-top: 24px;
}
.manual-framing {
  display: grid;
  place-items: center;
  height: 244px;
  background: var(--field);
  border-radius: 7px;
}
.manual-framing img {
  width: 100%;
  height: 244px;
  object-fit: contain;
  border-radius: 7px;
}
.manual-controls {
  display: grid;
  gap: 14px;
}
.manual-controls > div {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
#manual .manual-controls label {
  display: grid;
  gap: 4px;
  font-size: 14px;
  color: var(--muted-foreground);
}
#manual .manual-controls :is(input[type="number"], select) {
  height: 36px;
  min-width: 0;
  width: 100%;
  font-size: 14px;
  text-align: left;
  line-height: 1.3;
}
#manual .manual-controls output {
  font-size: 15px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
#manual .manual-controls button:disabled {
  opacity: 0.6;
}
@media (max-width: 620px) {
  #manual .manual-film {
    padding: 12px;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
  }
  .manual-framing,
  .manual-framing img {
    height: 192px;
  }
  #manual .manual-compare button {
    font-size: 12px;
    padding-inline: 2px;
  }
  #manual .manual-controls button {
    font-size: 13px;
  }
}
.manual-panorama :is(canvas, img) {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 9px;
}
.manual-panorama canvas {
  touch-action: none;
  cursor: grab;
}
.manual-panorama canvas:active {
  cursor: grabbing;
}
.manual-panorama canvas:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 3px;
}
.manual-panorama figcaption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: var(--muted-foreground);
  padding-top: 7px;
}
.manual-panorama figcaption div {
  display: flex;
  gap: 4px;
}
#manual .manual-panorama button {
  color: var(--primary);
  font-size: 13px;
  min-height: 32px;
  padding: 5px 9px;
}

/* Paths name live controls. Inline text stays on the paragraph baseline. */
#manual .manual-markdown button[data-doc-command] {
  display: inline;
  font: inherit;
  line-height: inherit;
  padding: 0;
  margin: 0;
  min-height: 0;
  color: var(--foreground);
  background: none;
  border: none;
  border-radius: 2px;
  white-space: normal;
  text-align: inherit;
  font-weight: 540;
  text-decoration-line: underline;
  text-decoration-color: color-mix(in srgb, var(--primary) 58%, transparent);
  text-decoration-style: dotted;
  text-underline-offset: 4px;
  vertical-align: baseline;
  overflow-wrap: anywhere;
}
#manual .manual-markdown button[data-doc-command]:hover {
  background: none;
  color: var(--primary);
  text-decoration-style: solid;
}
#manual .manual-markdown .manual-key {
  display: inline-flex;
  font-size: inherit;
  font-family: inherit;
  background: none;
  vertical-align: baseline;
  min-height: 0;
  padding: 0;
  margin: 0;
  border: none;
  line-height: 1.4;
  box-shadow: none;
  white-space: nowrap;
}
#manual .manual-markdown [data-doc-command] + .manual-key {
  margin-inline-start: 5px;
}
#manual .manual-markdown kbd {
  font-weight: 460;
  font-size: 0.83em;
  letter-spacing: 0;
  line-height: 1.4;
  white-space: nowrap;
  padding: 0 0.36em;
  border-radius: 5px;
  background: var(--secondary);
  border: 1px solid var(--input);
  color: var(--foreground);
  box-shadow: 0 1px 0 var(--input);
}
#manual .manual-markdown .manual-key:hover kbd {
  background: var(--selected);
  color: var(--selected-foreground);
  border-color: var(--primary);
}
#manual .manual-markdown [data-doc-command].manual-current {
  background: var(--selected);
  color: var(--selected-foreground);
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
#manual .manual-walk {
  min-height: 42px;
  border-color: var(--input);
  padding: 10px 16px;
  border-radius: 7px;
}
#manual .manual-walk .icon {
  width: 16px;
}
#manual .manual-key-hint {
  color: var(--muted-foreground);
  font-size: 15px;
}
#manual .manual-compare.compare-relief {
  max-width: 535px;
  margin-inline: auto;
}
.manual-figure.figure-trains img {
  aspect-ratio: 16/9;
}
.manual-figure.figure-extrude video {
  aspect-ratio: 850/532;
}
.manual-figure img {
  aspect-ratio: auto 1240 / 820;
}
.manual-figure:is(.figure-world, .figure-alpha) img {
  aspect-ratio: auto 1 / 1;
}
.manual-figure:is(.figure-animation, .figure-transform, .figure-layers) img {
  aspect-ratio: auto 4 / 3;
}
.manual-pair img {
  aspect-ratio: auto 740 / 516;
}
.manual-reveal img {
  aspect-ratio: auto 16 / 9;
}
:is(.compare-studio, .compare-denoise) .manual-reveal img {
  aspect-ratio: auto 1/1;
}
.compare-monochrome .manual-reveal img {
  aspect-ratio: auto 1 / 1;
}
.compare-macro .manual-reveal img {
  aspect-ratio: auto 3 / 2;
}
.compare-relief .manual-reveal img {
  aspect-ratio: auto 4/5;
}
.manual-scroll {
  overflow-anchor: none;
}
#manual .figure-keys {
  margin-block: 20px;
  background: transparent;
}
.figure-keys video {
  aspect-ratio: 8/5;
  border-radius: 9px;
}
.figure-keys figcaption {
  font-size: 14px;
  line-height: 1.5;
  color: var(--muted-foreground);
  margin-top: 8px;
}

/* Keep the frame visible in the viewer. The list is made of stills and a
   single decoder follows the selected clip. */
.manual-figure.figure-monochrome video {
  aspect-ratio: 1;
}
.manual-figure.figure-airship video {
  aspect-ratio: 4/5;
}
.manual-figure.figure-viaduct video {
  aspect-ratio: 2/1;
}
.manual-cover.cover-airship img {
  object-position: center 57%;
}
#manual .film-library {
  max-width: 1380px;
}
#manual .film-library > h1 {
  margin: 10px 0 26px;
}
.film-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(244px, 23vw, 320px);
  gap: clamp(18px, 2.5vw, 38px);
  align-items: start;
}
.film-main {
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 12px;
}
.film-screen {
  display: grid;
  width: 100%;
  min-height: 0;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  place-items: center;
  overflow: hidden;
  background: #0c0e12;
  border-radius: 10px;
  max-height: clamp(306px, 51dvh, 610px);
}
.film-screen :is(video, img) {
  grid-area: 1/1;
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  object-fit: contain;
  max-height: clamp(306px, 51dvh, 610px);
}
#manual .film-play {
  grid-area: 1/1;
  place-self: stretch;
  position: relative;
  display: grid;
  place-content: end start;
  padding: clamp(10px, 1.2vw, 18px);
  outline-offset: -3px;
  border: 0;
  border-radius: inherit;
  background: transparent;
}
#manual .film-play .icon {
  width: clamp(40px, 3.4vw, 54px);
  height: auto;
  padding: 12px;
  border-radius: 50%;
  background: #11171fd9;
  box-shadow: 0 0 0 1px #ffffff4d;
  color: white;
  fill: currentColor;
}
#manual .film-play:is(:hover, :focus-visible) .icon {
  background: var(--primary);
  color: var(--primary-foreground);
}
.film-caption {
  display: grid;
  gap: 6px;
  margin-block: 20px 18px;
  line-height: 1.4;
}
.film-caption span,
.film-list small {
  font-size: 14px;
  color: var(--muted-foreground);
  font-variant-numeric: tabular-nums;
}
.film-tools {
  display: flex;
  align-items: center;
  gap: 10px 18px;
  flex-wrap: wrap;
}
#manual .film-tools a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--primary);
  font-weight: 500;
}
.film-list {
  display: grid;
  gap: 4px;
  align-content: start;
}
#manual .film-list button {
  display: grid;
  align-items: center;
  grid-template-columns: 28% minmax(0, 1fr) auto;
  padding: 9px;
  text-align: left;
  min-width: 0;
  white-space: normal;
  gap: 11px;
  border-radius: 8px;
}
#manual .film-list button[aria-pressed="true"] {
  background: var(--selected);
  box-shadow: none;
  border-color: transparent;
}
.film-list img {
  width: 100%;
  aspect-ratio: 4/3;
  display: block;
  object-fit: cover;
  border-radius: 5px;
}
.film-list span {
  display: grid;
  gap: 6px;
  line-height: 1.33;
  min-width: 0;
}
.film-list strong {
  font-weight: 535;
  overflow-wrap: anywhere;
}
.film-list small {
  font-size: 13px;
}
#manual .film-list .icon {
  width: 15px;
  height: 15px;
  color: var(--primary);
  fill: currentColor;
}
@media (max-width: 1130px) {
  .film-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .film-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .film-screen,
  .film-screen :is(video, img) {
    max-height: 45dvh;
  }
}
@media (max-width: 580px) {
  #manual .film-library > h1 {
    margin: 8px 0 16px;
  }
  .film-list {
    grid-template-columns: 1fr;
  }
  #manual .film-list button {
    grid-template-columns: 76px minmax(0, 1fr) auto;
    padding: 6px 9px;
  }
  .film-caption {
    margin-block: 15px;
  }
  #manual .film-caption h2 {
    font-size: 21px;
  }
  .film-caption span {
    font-size: 13px;
  }
  #manual .film-tools a {
    min-height: 34px;
  }
}
.film-screen,
.film-tools {
  grid-column: 1/-1;
  min-width: 0;
}
.film-downloads {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}
#manual .film-downloads .icon {
  color: var(--muted-foreground);
  width: 16px;
  height: 16px;
  margin-right: 4px;
}
#manual .film-downloads a {
  padding: 6px 9px;
  font-weight: 500;
  border: var(--rule);
  border-radius: 6px;
}
#manual .film-downloads a:hover {
  background: var(--accent);
  color: var(--foreground);
}
@media (min-width: 1131px) and (max-width: 1320px), (max-width: 620px) {
  .film-main {
    grid-template-columns: 1fr;
  }
  .film-downloads {
    margin: 0 0 15px;
  }
}
.film-picker {
  display: none;
}
@media (max-width: 620px) {
  #manual .film-picker {
    display: block;
    width: 100%;
    min-width: 0;
    min-height: 40px;
    margin: 0 0 14px;
    font-size: 14px;
  }
  .film-list {
    display: none;
  }
  .film-screen,
  .film-screen :is(video, img) {
    max-height: min(46dvh, 480px);
  }
  .film-main {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
}
`;var oa=[{id:"full-hd",label:"Full HD · 16:9",width:1920,height:1080},{id:"hd",label:"HD · 16:9",width:1280,height:720},{id:"uhd",label:"4K UHD",width:3840,height:2160},{id:"panorama",label:"Панорама · 2:1",width:2048,height:1024},{id:"classic",label:"Стандарт · 4:3",width:1440,height:1080},{id:"square",label:"Квадрат · 1:1",width:1080,height:1080},{id:"portrait",label:"Портрет · 4:5",width:1080,height:1350},{id:"vertical",label:"Вертикальный · 9:16",width:1080,height:1920},{id:"portrait-hd",label:"Вертикальный HD",width:720,height:1280}];function zi({width:t,height:e}){return{sizeMode:"custom",width:t,height:e}}var hy=JSON.parse;function Oi(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}function Nt(t,e){return Object.hasOwn(t,e)}var Sm={Нейтральная:{tone:"linear",exposure:-.5,contrast:1,saturation:1,vignette:0,bloom:0,gamma:2.2},Плёнка:{tone:"aces",exposure:-.65,contrast:1.08,saturation:.87,vignette:.38,bloom:.1,gamma:2.2},Монохром:{tone:"aces",exposure:-.45,contrast:1.15,saturation:0,vignette:.2,bloom:0,gamma:2.2},"Мягкий свет":{tone:"reinhard",exposure:.1,contrast:.95,saturation:1.06,vignette:.1,bloom:.55,threshold:.8,radius:16}};var Po=t=>t*Math.PI/180,$o={plan:"overview",format:"mp4",fps:24,frames:120,arc:0,shutter:90,animate:!1,source:"orbit"},Ko={orbit:{...$o,example:"Harbor",size:"full-hd",frames:192,arc:360,animate:!0,camera:{zoom:.88},render:{samples:48}},monochrome:{...$o,example:"Shipyard",size:"square",arc:48,camera:{target:[111,86,106],zoom:1.12,yaw:Po(-112)},render:{...Sm.Монохром,bloom:.1,samples:24}},waterfall:{...$o,example:"Falls",size:"vertical",arc:-28,camera:{target:[122,107,84],zoom:1.95,yaw:Po(-82)},render:{exposure:-.95,contrast:1.03,saturation:1.04,tone:"aces",samples:24}},viaduct:{...$o,example:"Highlands",size:"panorama",format:"webm",frames:144,arc:36,camera:{target:[-8,-268,150],pitch:Po(15),yaw:Po(-106),zoom:3.09,projection:"perspective",fov:38},render:{samples:24}},airship:{...$o,example:"Metropolis",size:"portrait",frames:240,arc:20,animate:!0,camera:{target:[-160,88,644],pitch:Po(31),yaw:Po(-119),zoom:1.45,projection:"perspective",fitByHeight:!0,fov:46},render:{fog:0,ground:!1,background:"color",backgroundColor:1581121,exposure:-.82,denoise:.75,samples:24}},trains:{...$o,example:"Metropolis",plan:"detail",size:"classic",frames:240,source:"frames",shutter:0,camera:{},render:{}}};function la(t){return Nt(Ko,t)?Ko[t]:void 0}function wm(t){let e=oa.find(n=>n.id===t.size);if(!e)throw Error("Неизвестный размер кадра.");return e}function Qo(t){let{width:e,height:n}=wm(t),a=e,o=n;for(;o;)[a,o]=[o,a%o];return e/a+":"+n/a}function vu(t){let e=t.frames/t.fps;return Math.floor(e/60)+":"+String(e%60).padStart(2,"0")}var xu={Студия:{sun:!0,sunPower:1.6,sunPitch:48,sunYaw:-115,sunSize:12,sunColor:16774372,sky:"gradient",skyPower:.9,skyColor:12703487,horizon:15331327,fog:0,shadows:!0},Облачно:{sun:!1,sky:"uniform",skyPower:1.35,skyColor:14478079,fog:.001},Закат:{sun:!0,sunPower:3.1,sunPitch:19,sunYaw:-155,sunSize:4,sunColor:16753234,sky:"gradient",skyPower:.78,skyColor:9017855,horizon:16766403,fog:.001,fogPhase:.12,shadows:!0},Ночь:{sun:!0,sunPower:.24,sunPitch:33,sunYaw:97,sunSize:6,sunColor:11389695,sky:"gradient",skyPower:.19,skyColor:3624094,horizon:6909338,fog:0,shadows:!0}},RE={"По окну":{sizeMode:"view",scale:1},...Object.fromEntries(oa.map(t=>[t.label,zi(t)])),"Поменять оси":t=>({sizeMode:"custom",width:t.height,height:t.width})};var Cm=t=>t*Math.PI/180,gy={studio:{example:"Beacon",dimensions:[1080,1080],settings:{...xu.Студия,groundColor:14542058,groundGloss:.12,groundRoughness:.45,exposure:-.65,contrast:1.02,samples:96}},night:{example:"Caldera",dimensions:[1920,1080],settings:{...xu.Ночь,skyPower:.98,sunPower:.5,sunYaw:115,sunPitch:26,exposure:-.04,bloom:.27,threshold:1.05,radius:9,samples:128}},shadows:{example:"Guardian",dimensions:[1920,1080],settings:{...xu.Закат,exposure:-.8,groundColor:10325897,fog:0,sunYaw:-168,sunPitch:16,samples:96}},macro:{example:"Citadel",dimensions:[1500,1e3],camera:{target:[106,24,25],zoom:4.8,yaw:Cm(-55),pitch:Cm(32)},settings:{aperture:1.4,focus:-3,samples:128}},alpha:{example:"Shipyard",dimensions:[1080,1080],settings:{transparent:!0,bloomEnabled:!1,samples:96}},panorama:{example:"Citadel",dimensions:[2048,1024],camera:{target:[106,133,32],zoom:7.95,yaw:Cm(-90),pitch:0},settings:{projection:"panorama",fov:360,aperture:0,sunDisk:!1,samples:96}},denoise:{example:"Obelisk",dimensions:[1080,1080],settings:{guided:!0,denoise:.72,samples:8}},relief:{example:"Highlands",dimensions:[1080,1350],settings:{...xu.Студия,pass:"clay",shape:"cube",groundColor:6583178,groundGloss:0,sunPitch:31,sunYaw:-140,exposure:-.82,contrast:1.07,bloomEnabled:!1,samples:96}}};function yy(t){if(Nt(Ko,t))return{id:Ko[t].example,recipe:t,plan:Ko[t].plan};if(Nt(gy,t))return{id:gy[t].example,recipe:t,plan:"overview"}}var qa=St;function Jo(){let[t,e]=Em();function n(a,o){let l=new URLSearchParams(t);l.set(a,o),e(l,{replace:!0})}return{params:t,choose:n}}var Sn=new Map(ne.map(t=>[t.slug,t])),Ry=[...new Set(ne.map(t=>t.section))].map(t=>({name:t,pages:ne.filter(e=>e.section===t)})),Oe=t=>"/docs/"+(t.recipe?"recipes/":"")+t.slug,mt=t=>ja[t+".webp"];function Li(t,e="ru"){let n=mt(t)?t:{"first-model":"desk-done",brushes:"beacon",exchange:"example-gallery",layers:"shipyard",transform:"shipyard",world:"harbor",worlds:"highlands",animation:"shipyard",lighting:"shadows"}[t]??t;return e!=="ru"&&mt(n+"-"+e.toLowerCase())||mt(n)}function Hi(t){let e=yy(t);if(e)return{label:"Открыть с настройками",action:e};if(t==="first-model")return{label:"Создать проект",action:"new"};if(t==="shortcuts")return{label:"Открыть сочетания",action:"keys"};if(t==="exchange")return{label:"Открыть галерею",action:"examples"};if(t==="effects"||t==="console")return{label:"Создать проект",action:"new"};let n={start:"Beacon",extrude:"Beacon",camera:"Citadel",brushes:"Beacon",selection:"Beacon",lighting:"Guardian",render:"Beacon",layers:"Shipyard",palette:"Beacon",world:"Harbor",materials:"Beacon",animation:"Shipyard",transform:"Shipyard"};if(n[t])return{label:"Открыть пример",action:{id:n[t],plan:["start","extrude","materials","brushes","selection"].includes(t)?"detail":"overview"}}}var Y2=t=>t.split(/(<[^>]+>)/g).map((e,n,a)=>{if(n%2)return"";let o=a[n-1]?.match(/data-doc-command="([\w-]+)"/)?.[1];return ua(e,o)}).join(" ").replace(/\s+/g," ").trim(),_i=t=>t.toLocaleLowerCase(ae()).replaceAll("ё","е");function k2(){return ne.flatMap(t=>{let e=_i(ua(t.title)),n=ua(t.section);return[{section:"",heading:t.title,html:t.lead},...t.paragraphs.map(({id:a,title:o,html:l})=>({section:a,heading:o,html:l}))].map(({section:a,heading:o,html:l})=>{let u=_i(ua(o));return{page:t,section:a,heading:o,title:e,label:u,haystack:_i([e,t.slug,n,u,Y2(l),...Array.from(l.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g),r=>r[1].replace(/<[^>]+>/g," "))].join(" "))}})})}var vy="",xy=[];function Ey(t){vy!==ae()&&(xy=k2(),vy=ae());let e=_i(t).trim().split(/\s+/),n=new Set;return xy.filter(a=>e.every(o=>a.haystack.includes(o))).map(a=>({...a,score:e.reduce((o,l)=>o+(a.label.includes(l)?5:0)+(a.title.includes(l)?3:0)+(a.page.slug.includes(l)?1:0),0)})).sort((a,o)=>o.score-a.score).filter(({page:a})=>n.has(a.slug)?!1:(n.add(a.slug),!0))}var nn=X(zt(),1),Z2={download:"M12 3v12M7 10l5 5 5-5M3 16v5h18v-5",external:"M10 5H4v15h15v-6M14 4h6v6M20 4 9 15",book:"M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15",search:"M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15.5 15.5 21 21",back:"M20 12H4l7-7m-7 7 7 7",arrow:"M4 12h16l-7-7m7 7-7 7",chevron:"m9 6 6 6-6 6",menu:"M3 6h18M3 12h18M3 18h18",close:"m6 6 12 12M6 18 18 6",play:"M7 4v16l13-8Z",copy:"M8 8h12v13H8ZM4 16V4h12",check:"m4 12 5 5 11-11",down:"m6 9 6 6 6-6",up:"m6 15 6-6 6 6",cube:"M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10",link:"m9 15 6-6m-9 2-1 1a5 5 0 0 0 7 7l1-1m5-5 1-1a5 5 0 0 0-7-7l-1 1"};function G({name:t}){return(0,nn.jsx)("svg",{viewBox:"0 0 24 24",className:"icon","aria-hidden":"true",children:(0,nn.jsx)("path",{d:Z2[t]})})}function Sy(){return(0,nn.jsxs)("svg",{viewBox:"0 0 32 32",height:29,width:29,"aria-hidden":"true",children:[(0,nn.jsx)("path",{fill:"#a2f8e4",d:"m16 1 6.4 3.4-6.4 3.5-6.4-3.5ZM8 5.3l6.4 3.5L8 12.3 1.6 8.8Zm16 0 6.4 3.5-6.4 3.5-6.4-3.5Z"}),(0,nn.jsx)("path",{fill:"#62e2c1",d:"M1.6 10.6 8 14v6.4l6.9 3.7V31L1.6 23.7Z"}),(0,nn.jsx)("path",{fill:"#2dbf9d",d:"M30.4 10.6 24 14v6.4l-6.9 3.7V31l13.3-7.3Z"}),(0,nn.jsx)("path",{fill:"#eafff9",d:"M16 9.8 22.4 13.3 16 16.8 9.6 13.3Z"}),(0,nn.jsx)("path",{fill:"#75eacf",d:"M9.6 15 16 18v4.4l-6.4-3Z"})]})}var qe=X(At(),1);var Ui=typeof navigator<"u"&&/Mac|iPad|iPhone|iPod/i.test(navigator.platform),F2=new Map([["Control","⌃"],["Meta","⌘"],["Shift","⇧"],["Alt","⌥"],["Backspace","⌫"],["Delete","⌦"],["Escape","⎋"],["Enter","↵"],["Space","␣"]]);function P2(t,e){return t.trim().split(/\s+/).map(n=>n==="Ctrl"||n==="Mod"?e?"Meta":"Control":n)}function Io(t,e=Ui){let n=P2(t,e);if(!e)return n.map(l=>l==="Control"?"Ctrl":l).join("+");let a=["Control","Alt","Shift","Meta"],o=l=>a.includes(l)?a.indexOf(l):a.length;return n.sort((l,u)=>o(l)-o(u)).map(l=>F2.get(l)??l).join("")}var ge={add:"Добавить",erase:"Стереть",paint:"Покрасить",pick:"Пипетка",select:"Выделить",connected:"Связная область",voxel:"Свободная кисть",line:"Линия",box:"Блок",face:"Грань",sphere:"Сфера",ellipse:"Эллипс",cylinder:"Цилиндр",stamp:"Штамп",fill:"Заливка области",shader:"Воксельный шейдер",full:"Заполнить объём",repaint:"Перекрасить область",mirrorX:"Зеркало X",mirrorY:"Зеркало Y",mirrorZ:"Зеркало Z",previous:"Предыдущий цвет",next:"Следующий цвет",fit:"Вписать в окно",projection:"Сменить проекцию",decrease:"Уменьшить кисть",increase:"Увеличить кисть"},Dm={voxelbox:{add:"KeyA",erase:"KeyE",paint:"KeyP",pick:"KeyI",select:"KeyM",connected:"KeyN",voxel:"KeyV",line:"KeyL",box:"KeyB",face:"KeyG",stamp:"Digit3",shader:"KeyC",previous:"Digit1",next:"Digit2",fit:"KeyF",projection:"KeyO",decrease:"BracketLeft",increase:"BracketRight",full:"KeyU"},magic:{add:"KeyT",erase:"KeyR",paint:"KeyG",select:"KeyM",connected:"KeyN",voxel:"KeyV",line:"KeyL",box:"KeyB",face:"KeyF",stamp:"KeyP",shader:"KeyC",mirrorX:"Digit1",mirrorY:"Digit2",mirrorZ:"Digit3",full:"KeyU",repaint:"KeyI",projection:"KeyO",decrease:"Minus",increase:"Equal"}},Cy="voxelbox.keymap.v1",wy=t=>/^(Key[A-Z]|Digit[1-4]|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Slash|Backquote)$/.test(t)&&!["KeyK","KeyX","KeyZ","Slash"].includes(t);function $2(t={}){let e=Oi(t)?t:{},n=e?.profile==="magic"?"magic":"voxelbox",a={voxelbox:{},magic:{}},o=r=>a[n][r]??Dm[n][r]??"",l=Object.keys(ge).filter(r=>Nt(ge,r));for(let r of["voxelbox","magic"]){let i=Oi(e.custom)?e.custom[r]:void 0;if(!Oi(i))continue;let c=new Set,s=!0;for(let m of l){let d=i[m]??Dm[r][m]??"";if(typeof d!="string"||d!==""&&!wy(d)||d&&c.has(d)){s=!1;break}d&&c.add(d),Object.hasOwn(i,m)&&(a[r][m]=d)}s||(a[r]={})}function u(){if(!(typeof window>"u")){try{localStorage.setItem(Cy,JSON.stringify({profile:n,custom:a}))}catch{}typeof window<"u"&&window.dispatchEvent(new Event("voxelbox-bindings"))}}return{get profile(){return n},get:o,match:r=>r&&l.find(i=>o(i)===r),set(r,i){return!Nt(ge,r)||i!==""&&!wy(i)||i&&l.some(c=>c!==r&&o(c)===i)?!1:(a[n][r]=i,u(),!0)},reset(){a[n]={},u()},setProfile(r){return Nt(Dm,r)?(n=r,u(),!0):!1}}}function K2(){if(typeof window>"u")return null;try{return hy(localStorage.getItem(Cy)??"null")}catch{return null}}var Wo=$2(K2());var Q2={Minus:"−",Equal:"=",BracketLeft:"[",BracketRight:"]",Backslash:"\\",Semicolon:";",Quote:"'",Backquote:"`"},Dy=t=>Q2[t]??t.replace(/^(Key|Digit)/,""),Tm={add:"KeyT",erase:"KeyR",stamp:"Digit4"};function Ty(t){let e=Wo.get(t),n=e?[Dy(e)]:[];return Wo.profile==="voxelbox"&&Tm[t]&&!Wo.match(Tm[t])&&n.push(Dy(Tm[t])),t==="fit"&&n.push("5"),n.join(" / ")}var Mm={file:"Файл",import:"Импорт",export:"Экспорт",view:"Вид"},My={file:[[["new","Новый проект…","Mod P"],["open","Открыть…","Mod O"],["projects","Библиотека проектов…"]],[["file-save","Сохранить","Mod S"],["save-as","Сохранить как…","Mod Shift S"]],[["recover","Резервные копии…"],["recover-models","Восстановить из файла…"]],[["demo","Примеры…"]]],import:[[["import-scene","Добавить сцену…","","Вставить объекты из другого проекта VOX или VBOX"],["import-obj","Модель или объём…","","OBJ с MTL и PNG, PLY, QB, XRAW, SLAB6 или XYZ"],["import-image","Изображение…","","Спрайт, карта высот, стопка срезов или ZIP с PNG"],["frame-import","Кадры анимации…"]],[["component-open","Компоненты проекта…","","Палитра, материалы, камера и настройки рендера"]]],export:[[["export","Модель VOX","","Видимые слои текущей модели в одном объёме VOX 150"],["export-scene","Сцена VOX","","Объекты, слои и анимация в VOX 200"],["vox-profile","Настроить VOX…"]],[["export-obj","Сетка OBJ"],["export-ply","Сетка PLY"]],[["export-png","Изображение PNG","6"],["export-jpeg-file","Изображение JPEG…","Shift 6"],["export-video","Видео и анимация…"],["capture-window","Снимок окна PNG","Mod 6"],["export-slices","Лист срезов PNG"]],[["component-save","Компоненты проекта…","","Палитра, материалы, камера и настройки рендера"],["export-more","Другие форматы…","","QB, XRAW, спрайты, сетки и область экспорта"]]],view:[[["file-timeline","Шкала времени"],["patterns","Библиотека штампов…"],["console-toggle","Консоль","F1"]],[["file-appearance","Оформление…"],["file-reset","Сбросить вид и панели","F12"]],[["file-manual","Руководство…"],["inspect-control","Что это?","Shift F1","Выберите элемент интерфейса или нажмите Shift F1 над ним"],["file-keys","Сочетания клавиш…","?"]]]};function Ny(){let t={};for(let e of Object.keys(ge))Nt(ge,e)&&(t[e]=Ty(e));return{profile:Wo.profile,labels:t}}var tl=new Map;for(let[t,e]of Object.entries(My))if(Nt(Mm,t))for(let n of e)for(let a of n){let[o,l,u=""]=a;tl.set(o,{menu:t,name:l,combo:u,path:Mm[t]+" → "+l})}var J2={"mode-render":"F2","mode-world":"Tab","mode-model":"Tab","rt-save":"6","save-view":"7","load-view":"8",save:"Mod S",undo:"Mod Z",redo:"Mod Shift Z","select-move":"J","select-layer":"Mod A","frame-play":"Shift Space","frame-key":"F5",manipulate:"J",group:"Mod R",ungroup:"Mod Shift R","object-ground":"G",unlink:"Mod T",grid:"Mod G",edges:"Mod E",shadow:"Mod W",ground:"Mod U",frame:"Mod F"};function Nm(t,e){if(Nt(ge,t))return e.labels[t]??"";if(t==="frame-key"&&e.profile==="voxelbox")return"K / F5";if(t==="clone-object"||t==="link-object")return e.profile==="voxelbox"?Io(t==="clone-object"?"Mod D":"Mod Shift D"):"";if(t==="select-clear")return e.profile==="magic"?Io("Mod D"):"Esc";let n=tl.get(t)?.combo||J2[t];return n?Io(n):""}function Bi(t,e){return tl.get(t)?.path??(Nt(ge,t)?ge[t]:e)}var el=["camera-target","azimuth","zoom-value"],nl=["rt-sizeMode","rt-pass"],Ay=["rt-video","seq-source","seq-fps","seq-angle","seq-shutter","seq-submit"],Ga=["rt-samples","rt-save"],ji={start:["layers-tab","select","connected","same-color","diagonal","material-tab","index","select-paint","select-clear","undo","redo","file-save"],camera:["views","view-settings","slot","load-view","camera-target","azimuth","pitch","zoom-value","save-view"],brushes:["add","voxel","radius","box","depth","hollow","mirror","face","fill"],extrude:["add","face","same-color","brush-more","useFaceColor","faceFirst","depth","undo"],layers:["panel-layers","layer-more","layer-name","solo-layer","paint-layer","undo","add-layer"],palette:["pick","index","color-code","hex-field","pal-tune","pal-gradient","pal-more","pal-files-button","pal-format","pal-export"],selection:["select","select-box","select-marquee","select-lasso","connected","same-color","diagonal","select-color","select-clear"],transform:["select-layer","select-move","transform-kind","transform-commit","undo"],world:["mode-world","enter-model","link-object","world-xyz","object-structure","unlink"],animation:["mode-world","timeline-toggle","frame-config","frame-start","frame-end","frame-fps","frame-interpolate","frame-current","world-xyz","frame-key","frame-play"],materials:["mode-render","material-tab","index","rt-all-materials","rt-type","rt-emission","rt-flux"],lighting:["mode-render","rt-sunYaw","rt-sunPitch","rt-sunSize","rt-schemes","rt-skyPower","rt-groundColor","rt-fog"],render:["mode-render","rt-tab-frame","rt-pass","rt-sizeMode","rt-samples","rt-save","rt-video"],monochrome:[...el,...nl,"rt-presets","rt-saturation","rt-exposure","rt-bloom",...Ay],waterfall:[...el,...nl,"rt-tone","rt-exposure","rt-contrast","rt-saturation",...Ay],airship:["slot","load-view",...el,"rt-sizeMode","rt-background","rt-backgroundColor","rt-ground","rt-fog","rt-exposure","rt-video","seq-animate","seq-start","seq-end","seq-angle","seq-submit"],viaduct:["slot","load-view",...el,"rt-sizeMode","rt-projection","rt-video","seq-type","seq-count","seq-angle","seq-shutter","seq-submit"],orbit:["zoom-value","rt-sizeMode","rt-video","seq-source","seq-count","seq-angle","seq-animate","seq-start","seq-end","seq-samples","seq-shutter","seq-submit"],studio:[...nl,"rt-schemes","rt-sunSize","rt-groundColor","rt-groundGloss","rt-groundRoughness","rt-exposure",...Ga],night:["rt-sizeMode","rt-schemes","rt-sunYaw","rt-sunPitch","rt-skyPower","rt-exposure","rt-bloom","rt-threshold","rt-radius",...Ga],shadows:["rt-sizeMode","rt-groundColor","rt-sunYaw","rt-sunPitch","rt-sunSize","rt-fog","rt-exposure",...Ga],macro:[...el,"rt-sizeMode","rt-aperture","rt-focus","rt-focusLocked",...Ga],alpha:[...nl,"rt-transparent","rt-bloomEnabled",...Ga],panorama:[...el,"rt-sizeMode","rt-projection","rt-fov","rt-sunDisk",...Ga],denoise:[...nl,"rt-samples","rt-filter-auto","rt-oidn","rt-denoise","rt-guided","rt-save"],relief:[...nl,"rt-schemes","rt-sunYaw","rt-sunPitch","rt-exposure","rt-contrast",...Ga],trains:["mode-world","frame-current","world-xyz","frame-play","export-video","seq-source","seq-fps","seq-start","seq-end","seq-submit"]};var qi=new Map;for(let t of ne)for(let{id:e,html:n}of[{id:"",html:t.lead},...t.paragraphs])for(let a of n.matchAll(/data-doc-command="([A-Za-z0-9-]+)"[^>]*>(.*?)<\/button>/g)){let o=a[1],l=a[2].replace(/<[^>]+>/g,""),u=qi.get(o)??[];u.push({id:o,label:Bi(o,l),page:t,section:e}),qi.set(o,u)}var I2={face:"extrude",fit:"camera",projection:"camera",demo:"worlds","export-video":"video","rt-video":"video","rt-tab-effects":"monochrome","mode-render":"render","mode-model":"start","mode-world":"world","file-keys":"shortcuts","key-profile":"shortcuts","timeline-toggle":"animation"};function Oy(t){let e=qi.get(t);if(!e)return;let n=I2[t]??(t.startsWith("seq-")?"video":t.startsWith("rt-")?"render":t.startsWith("select-")?"selection":Nt(ge,t)?"brushes":"");return e.find(a=>a.page.slug===n)??e.find(a=>a.page.slug!=="shortcuts")??e[0]}var zy={tools:"brushes",brushes:"brushes",inspector:"brushes",palette:"palette",layers:"layers","view-options":"camera","command-console":"console","render-panel":"render","sequence-dialog":"video","world-panel":"world","layer-list":"layers",hotkeys:"shortcuts","example-gallery":"worlds","projects-dialog":"projects","material-tab":"materials","edit-actions":"effects","selection-actions":"selection","frame-strip":"animation",timeline:"animation","file-button":"projects","import-button":"exchange","export-button":"exchange","view-button":"shortcuts","file-manual":"start",help:"shortcuts",save:"projects"};function zm(t,e=""){let n=Oy(t);if(n)return Oe(n.page)+"?"+new URLSearchParams({...n.section&&{section:n.section},control:t});let a=zy[t]||zy[e]||(t.startsWith("rt-")?"render":t.startsWith("frame-")?"animation":"");return a?"/docs/"+a:""}var Am=t=>t.toLowerCase().replaceAll("ё","е").replaceAll(/cmd|meta|ctrl|⌘/g,"mod").replaceAll("⇧","shift").replaceAll("⌥","alt").replaceAll(/[+\s…→]/g,"");function _y(t,e){let n=Am(t);if(!n)return[];let a=[];for(let o of qi.keys()){let l=Oy(o);if(!l)continue;let u=Nm(o,e),r=ua(l.label,o),i=Am(r),c=u.split(" / ").some(s=>Am(s)===n);!c&&!(n.length>=2&&i.includes(n))||a.push({...l,label:r,combo:c,keys:u,rank:c?0:i===n?1:i.startsWith(n)?2:3})}return a.sort((o,l)=>o.rank-l.rank).slice(0,5)}var W2=/^(?:(?:Ctrl|Shift|Alt|Mod)\+)*(?:F[1-9]\d?|[A-Z]|Tab|Enter|Esc|Backspace|Delete|Пробел|Page Up|Page Down|Home|End|\?|\[|\]|[,.]|[0-9])$/;function Ly(t,e,n){let a=document.createElement("template");a.innerHTML=t;function o(l,u,r){let i=document.createElement("button");i.type="button",i.className="manual-key",i.dataset.shortcut=u,u&&(i.dataset.i18n=u),i.dataset.label=r,i.title=(u&&Nt(ge,u)?"Проверить назначение":"Найти в сочетаниях клавиш")+" · "+r,i.setAttribute("aria-label",i.title);let c=document.createElement("kbd");return c.textContent=l,i.append(c),i}for(let l of a.content.querySelectorAll("code")){let u=l.textContent;if(l.closest("pre,button")||!W2.test(u))continue;let r=l.closest("p,li,tr")?.textContent??"";if(/^\d$/.test(u)&&(!/клавиш|нажмите|нажать/i.test(r)||!["5","6","7","8"].includes(u))||["X","Y","Z"].includes(u)&&!r.includes("клавиш")&&!r.includes("удерживайте"))continue;let i=u.replaceAll("+"," "),c=i.includes("Ctrl ")?Io(i):u,s=document.createElement("kbd");s.textContent=c,n&&(l.closest("table")||u==="Ctrl+D"||u==="Ctrl+Shift+D")?l.replaceWith(s):/^(Ctrl\+|F\d|Shift\+Пробел|Tab|Enter|Esc|\?)/.test(u)?l.replaceWith(o(c,"",u)):l.replaceWith(s)}for(let l of a.content.querySelectorAll("button[data-doc-command]")){let u=l.dataset.docCommand??"",r=Bi(u,l.textContent);l.title="Показать в редакторе · "+r;let i=tl.get(u)?.path;i&&l.textContent.includes("→")&&(l.textContent=i);let c=Nm(u,e);c?l.after(o(c,u,r)):Nt(ge,u)&&n&&l.after(o("—",u,r))}return a.innerHTML}function tx(t){let e=t.dataset.docCommand??"",n=Bi(e,t.textContent),a=t.nextElementSibling,o=a?.matches(".manual-key")?a.textContent:"",l=t.closest("tr"),u="";if(l){let r=[...l.cells].filter(i=>!i.contains(t)).map(i=>i.textContent.trim()).join(" · ");r&&(u=e.startsWith("seq-")?"В этом уроке выберите «"+r+"».":r)}else{let r=t.closest("p,li");if(r){let i=r.cloneNode(!0);if(i instanceof Element){for(let s of i.querySelectorAll(".manual-key"))s.remove();u=i.textContent.split(/(?<=[.?!])\s+(?=[А-ЯЁA-Z])/u).find(s=>s.includes(t.textContent))??""}}}return u.length>185&&(u=u.slice(0,180).replace(/\s+\S*$/,"")+"…"),{id:e,title:n,shortcut:o,description:u}}function Om(t,e,n){let a=[...t.querySelectorAll("button[data-doc-command]")],o=new Set,l=0,u=[];for(let r of a){let i=r.dataset.docCommand??"";if(!(!n&&tl.has(i)&&!ji[e]?.includes(i))){if(o.has(i)){r===n&&(l=u.findIndex(c=>c.id===i));continue}o.add(i),r===n&&(l=u.length),u.push(tx(r))}}return!n&&ji[e]?{steps:ji[e].flatMap(c=>u.filter(s=>s.id===c)),index:0,chapter:e,practice:!0}:{steps:u,index:l,chapter:e}}var ut=X(zt(),1);function Hy({open:t,close:e}){let n=(0,qe.useRef)(null),{pathname:a}=qa();return(0,qe.useEffect)(()=>{let o=n.current?.querySelector("a[aria-current=page]");o&&o.scrollIntoView({block:"nearest"})},[a,t]),(0,ut.jsxs)("nav",{id:"manual-chapters",ref:n,className:"manual-chapters"+(t?" is-open":""),"aria-label":"Разделы руководства",onClick:o=>{o.target instanceof Element&&o.target.closest("a")&&e()},children:[(0,ut.jsxs)(Ba,{to:"/docs",end:!0,children:[(0,ut.jsx)(G,{name:"book"}),"Обзор"]}),(0,ut.jsxs)(Ba,{to:"/docs/videos",end:!0,children:[(0,ut.jsx)(G,{name:"play"}),"Видеопримеры"]}),Ry.map(({name:o,pages:l})=>(0,ut.jsxs)("div",{children:[(0,ut.jsx)("h2",{children:l[0].recipe?(0,ut.jsxs)(Ba,{to:"/docs/recipes",end:!0,children:[o,(0,ut.jsx)(G,{name:"chevron"})]}):o}),l.map(u=>(0,ut.jsx)(Ba,{to:Oe(u),children:u.title},u.slug))]},o))]})}function Uy({onClose:t,hints:e}){let[n,a]=(0,qe.useState)(""),[o,l]=(0,qe.useState)(0),u=[..._y(n,e).map(c=>({id:"command-"+c.id,to:zm(c.id),label:"Команда · "+c.page.title,heading:c.label,keys:c.keys})),...Ey(n).map(({page:c,heading:s,section:m})=>({id:c.slug,to:Oe(c)+(m?"?section="+m:""),label:c.section+(m?" / "+c.title:""),heading:s,keys:""}))],r=(0,qe.useRef)(null),i=(0,qe.useRef)(null);return(0,qe.useEffect)(()=>{r.current?.focus()},[]),(0,qe.useEffect)(()=>{i.current?.querySelector("[aria-selected=true]")?.scrollIntoView({block:"nearest"})},[o,n]),(0,ut.jsx)("div",{className:"manual-veil",onClick:c=>{c.currentTarget===c.target&&t()},children:(0,ut.jsxs)("section",{className:"manual-finder",role:"dialog","aria-modal":"true","aria-label":"Поиск по руководству",onKeyDown:c=>{c.key==="Escape"&&(c.preventDefault(),t()),c.key==="Tab"&&(c.preventDefault(),r.current?.focus()),u.length&&((c.key==="ArrowDown"||c.key==="ArrowUp")&&(c.preventDefault(),l((o+u.length+(c.key==="ArrowDown"?1:-1))%u.length)),c.key==="Enter"&&(c.preventDefault(),i.current?.querySelector("[aria-selected=true]")?.click()))},children:[(0,ut.jsxs)("div",{className:"manual-query",children:[(0,ut.jsx)(G,{name:"search"}),(0,ut.jsx)("input",{ref:r,type:"search",role:"combobox","aria-autocomplete":"list","aria-expanded":"true","aria-controls":"manual-results","aria-activedescendant":u.length?"doc-hit-"+o:void 0,"aria-label":"Поиск по руководству",placeholder:"Команда, клавиша, тема",value:n,onChange:c=>{a(c.currentTarget.value),l(0)}}),(0,ut.jsx)("button",{onClick:t,"aria-label":"Закрыть поиск",children:(0,ut.jsx)(G,{name:"close"})})]}),(0,ut.jsxs)("div",{className:"manual-results",role:"listbox",id:"manual-results",ref:i,children:[u.map(({id:c,to:s,label:m,heading:d,keys:b},g)=>(0,ut.jsxs)(pt,{role:"option",tabIndex:-1,id:"doc-hit-"+g,"aria-selected":g===o,onClick:t,to:s,children:[(0,ut.jsxs)("span",{children:[(0,ut.jsx)("small",{children:m}),d]}),b?(0,ut.jsx)("kbd",{children:b}):(0,ut.jsx)(G,{name:"arrow"})]},c)),!u.length&&(0,ut.jsx)("p",{role:"status",children:"Совпадений нет. Попробуйте название инструмента или сочетание клавиш."})]})]})})}var ye=X(zt(),1),_m=[{id:"Highlands",name:"Цитадель облаков",views:["Острова и водопады","Дворец и сады","Королевский мост","Воздушная почта"]},{id:"Metropolis",name:"Неоновый меридиан",views:["Город с высоты","Вокзал и экспрессы","С уровня канала","Дирижабль у башни"]}];function By({launch:t}){let{params:e,choose:n}=Jo(),a=_m.find(r=>r.id===e.get("scene"))??_m[0],o=Number(e.get("view")),l=Number.isInteger(o)&&o>=1&&o<=a.views.length?o-1:0,u=r=>mt(a.id.toLowerCase()+(r?"-"+(r+1):""));return(0,ye.jsxs)("figure",{className:"manual-world",children:[(0,ye.jsx)("div",{className:"manual-places",role:"group","aria-label":"Сцена",children:_m.map(r=>(0,ye.jsx)("button",{"aria-pressed":a===r,onClick:()=>n("scene",r.id),children:r.name},r.id))}),(0,ye.jsx)("img",{className:"manual-shot",alt:a.name+" · "+a.views[l],src:u(l)}),(0,ye.jsx)("div",{className:"manual-angles",role:"group","aria-label":"Ракурс",children:a.views.map((r,i)=>(0,ye.jsx)("button",{title:r,"aria-label":"Вид "+(i+1)+" · "+r,"aria-pressed":l===i,onClick:()=>n("view",String(i+1)),children:(0,ye.jsx)("img",{src:u(i),alt:""})},r))}),(0,ye.jsxs)("figcaption",{children:[(0,ye.jsxs)("span",{"aria-live":"polite",children:["Вид ",l+1," · ",a.views[l]]}),(0,ye.jsxs)("button",{className:"manual-primary",onClick:()=>t({id:a.id,plan:l===1?"detail":"overview",worldCamera:l}),children:[(0,ye.jsx)(G,{name:"cube"}),"Открыть этот вид"]})]})]})}var qy=X(At(),1);function jy(t){let e=new Intl.PluralRules(ae()).select(t);return t.toLocaleString(ae())+(e==="one"?" кадр":e==="few"?" кадра":" кадров")}var q=X(zt(),1),ex={monochrome:["Исходные цвета","Монохром"],studio:["Обычный свет","Студия"],night:["Дневной свет","Ночь и неон"],shadows:["Солнце 60°","Солнце 16°"],macro:["Диафрагма 0","Диафрагма 1,4"],denoise:["Без фильтра","Фильтр 0,72"],relief:["Материалы сцены","Глина"]};function Lm({slug:t}){let[e,n]=(0,qy.useState)(44),a=ex[t],o=mt(t+"-before"),l=mt(t);return!o||!l||!a?null:(0,q.jsxs)("figure",{className:"manual-compare compare-"+t,children:[(0,q.jsxs)("div",{className:"manual-reveal",children:[(0,q.jsx)("img",{alt:a[1],src:l}),(0,q.jsx)("img",{alt:a[0],src:o,style:{clipPath:"inset(0 "+(100-e)+"% 0 0)"}}),(0,q.jsx)("div",{className:"manual-divider",style:{left:e+"%"},"aria-hidden":"true",children:(0,q.jsxs)("span",{children:[(0,q.jsx)(G,{name:"chevron"}),(0,q.jsx)(G,{name:"chevron"})]})}),(0,q.jsx)("input",{type:"range",min:"0",max:"100",value:e,onChange:u=>n(u.currentTarget.valueAsNumber),"aria-label":"Сравнить. Слева — "+a[0]+", справа — "+a[1],"aria-valuetext":e+"% исходного кадра"})]}),(0,q.jsxs)("figcaption",{children:[(0,q.jsx)("button",{onClick:()=>n(100),children:a[0]}),(0,q.jsx)("button",{onClick:()=>n(50),title:"Вернуть разделитель в центр",children:"Сравнить"}),(0,q.jsx)("button",{onClick:()=>n(0),children:a[1]})]})]})}var nx={vertical:"waterfall","portrait-hd":"waterfall",classic:"framing-classic",square:"framing-square",portrait:"framing-portrait",hd:"framing-wide","full-hd":"framing-wide",uhd:"framing-wide",panorama:"framing-pano"};function Gy({launch:t}){let{params:e,choose:n}=Jo(),a=[12,24,25,30,50,60],o=a.find(d=>d===Number(e.get("fps")))??24,l=e.get("seconds")??"5",u=e.get("format"),r=oa.find(d=>d.id===(u==="shorts"?"vertical":u))??oa[0],i=e.get("container")==="webm"?"webm":"mp4",c=Number(l),s=Number.isInteger(c)&&c>=1&&c<=60,m=c*o;return(0,q.jsxs)("form",{className:"manual-film","aria-label":"Параметры ролика",onSubmit:d=>{d.preventDefault(),s&&t({id:"Falls",plan:"overview",recipe:"waterfall",movie:{size:r,fps:o,frames:m,format:i}})},children:[(0,q.jsx)("div",{className:"manual-framing",children:(0,q.jsx)("img",{src:mt(nx[r.id]),alt:"Башня водопада, "+r.label})}),(0,q.jsxs)("div",{className:"manual-controls",children:[(0,q.jsxs)("label",{children:["Размер кадра",(0,q.jsx)("select",{value:r.id,onChange:d=>n("format",d.currentTarget.value),children:oa.map(d=>(0,q.jsx)("option",{value:d.id,children:d.label},d.id))})]}),(0,q.jsxs)("label",{children:["Формат файла",(0,q.jsxs)("select",{value:i,onChange:d=>n("container",d.currentTarget.value),children:[(0,q.jsx)("option",{value:"mp4",children:"MP4 · H.264"}),(0,q.jsx)("option",{value:"webm",children:"WebM · VP9"})]})]}),(0,q.jsxs)("div",{children:[(0,q.jsxs)("label",{children:["Секунды",(0,q.jsx)("input",{type:"number",min:"1",max:"60",step:"1",required:!0,value:l,onChange:d=>n("seconds",d.currentTarget.value)})]}),(0,q.jsxs)("label",{children:["Кадр/с",(0,q.jsx)("select",{value:o,onChange:d=>n("fps",d.currentTarget.value),children:a.map(d=>(0,q.jsx)("option",{value:d,children:d},d))})]})]}),(0,q.jsx)("output",{children:s?r.width+" × "+r.height+" · "+jy(m):"Выберите от 1 до 60 секунд"}),(0,q.jsxs)("button",{className:"manual-primary",disabled:!s,children:[(0,q.jsx)(G,{name:"cube"}),"Открыть с настройками"]})]})]})}var al=X(At(),1);var B=X(zt(),1),Gi=ne.flatMap(t=>{let e=la(t.slug);return e?[{page:t,film:e}]:[]});function Vi({poster:t,src:e,alt:n,metadata:a=!1,playButton:o=!1}){let l=(0,al.useRef)(null),[u,r]=(0,al.useState)(!o);return(0,al.useEffect)(()=>{let i=l.current;if(!i)return;let c=new IntersectionObserver(s=>{s[0].isIntersecting||i.pause()});return c.observe(i),()=>{c.disconnect(),i.pause()}},[e]),(0,B.jsxs)(B.Fragment,{children:[(0,B.jsx)("video",{ref:l,controls:u,preload:a?"metadata":"none",playsInline:!0,poster:t,src:e,"aria-label":n,onPlay:()=>r(!0)}),!u&&(0,B.jsx)("button",{type:"button",className:"film-play","aria-label":"Воспроизвести · "+n,onClick:()=>{let i=l.current;i&&(r(!0),i.play().then(()=>i.focus({preventScroll:!0}),()=>{}))},children:(0,B.jsx)(G,{name:"play"})})]})}function Vy({launch:t}){let{params:e,choose:n}=Jo(),{page:a,film:o}=Gi.find(m=>m.page.slug===e.get("clip"))??Gi[0],{width:l,height:u}=wm(o),r=py[a.slug],i=r?r+".mp4":ja[a.slug+".mp4"],c=Hi(a.slug),s=mt(a.slug);return(0,B.jsxs)("div",{className:"manual-home film-library",children:[(0,B.jsx)(pt,{className:"manual-crumb",to:"/docs/recipes",children:"Рендер и видео"}),(0,B.jsx)("h1",{children:"Видеопримеры"}),(0,B.jsx)("select",{className:"film-picker","aria-label":"Видеопримеры",value:a.slug,onChange:m=>n("clip",m.currentTarget.value),children:Gi.map(({page:m,film:d})=>(0,B.jsxs)("option",{value:m.slug,children:[m.title," · ",Qo(d)]},m.slug))}),(0,B.jsxs)("div",{className:"film-layout",children:[(0,B.jsxs)("div",{className:"film-main",children:[(0,B.jsx)("div",{className:"film-screen","data-frame":o.size,style:{aspectRatio:l+"/"+u},children:i?(0,B.jsx)(Vi,{poster:s,src:i,alt:a.title,metadata:!0,playButton:!0},a.slug):(0,B.jsx)("img",{src:s,alt:a.title})}),(0,B.jsxs)("div",{className:"film-caption","aria-live":"polite",children:[(0,B.jsx)("h2",{children:a.title}),(0,B.jsxs)("span",{children:[Qo(o)," · ",l," × ",u," · ",o.fps," fps · ",vu(o)]})]}),r&&(0,B.jsxs)("div",{className:"film-downloads",children:[(0,B.jsx)(G,{name:"download"}),["MP4","WebM","VBOX"].map(m=>(0,B.jsx)("a",{href:r+"."+m.toLowerCase(),download:!0,children:m},m))]}),(0,B.jsxs)("div",{className:"film-tools",children:[c&&(0,B.jsxs)("button",{className:"manual-primary",onClick:()=>t(c.action),children:[(0,B.jsx)(G,{name:"cube"}),c.label]}),(0,B.jsxs)(pt,{to:Oe(a),children:["Перейти к уроку ",(0,B.jsx)(G,{name:"arrow"})]})]})]}),(0,B.jsx)("div",{className:"film-list",role:"group","aria-label":"Видеопримеры",children:Gi.map(({page:m,film:d})=>(0,B.jsxs)("button",{type:"button","aria-pressed":a===m,"data-film":m.slug,onClick:()=>{a!==m&&n("clip",m.slug)},children:[(0,B.jsx)("img",{src:mt(m.slug),alt:""}),(0,B.jsxs)("span",{children:[(0,B.jsx)("strong",{children:m.title}),(0,B.jsxs)("small",{children:[Qo(d)," · ",vu(d)]})]}),m===a&&(0,B.jsx)(G,{name:"play"})]},m.slug))})]})]})}var ve=X(At(),1);var an=X(zt(),1);async function ax(t){if(location.protocol==="file:"){let e=document.createElement("script");e.src="./media/panorama.js";try{if(await new Promise((n,a)=>{e.onload=()=>n(),e.onerror=()=>a(Error("Cannot load panorama texture")),document.head.append(e)}),!e.dataset.src)throw Error("Missing panorama texture");t=new Image,t.src=e.dataset.src}finally{e.remove()}}return await t.decode(),t}function ox(t,e){let n=document.createElement("canvas"),a=n.width=e.naturalWidth,o=n.height=e.naturalHeight,l=n.getContext("2d"),u=t.getContext("2d");if(!u||!l)throw Error("Нет контекста 2D");l.drawImage(e,0,0);let r=l.getImageData(0,0,a,o).data,i=t.width,c=t.height,s=u.createImageData(i,c),m=s.data,d=i/2;return(b,g)=>{let x=Math.sin(g),E=Math.cos(g);for(let f=0;f<c;f++){let p=(c/2-f-.5)/d,h=x+p*E,y=E-p*x;for(let S=0;S<i;S++){let M=(S+.5-i/2)/d,C=.5+(b+Math.atan2(M,y))/(2*Math.PI),T=.5-Math.atan2(h,Math.sqrt(M*M+y*y))/Math.PI,P=(C-Math.floor(C))*a,O=Math.min(o-1,T*o),yt=Math.floor(P),on=Math.floor(O),Va=4*(yt+a*on),Eu=yt===a-1?Va-4*yt:Va+4,ll=on===o-1?0:4*a,Xa=4*(S+i*f),Su=P-yt,Bm=O-on;for(let ul=0;ul<3;ul++){let jm=Va+ul,qm=Eu+ul;m[Xa+ul]=(r[jm]*(1-Su)+r[qm]*Su)*(1-Bm)+(r[jm+ll]*(1-Su)+r[qm+ll]*Su)*Bm}m[Xa+3]=255}}u.putImageData(s,0,0)}}function Xy(){let t=(0,ve.useRef)(null),e=(0,ve.useRef)(null),[n,a]=(0,ve.useState)(!1),[o,l]=(0,ve.useState)(!1),[u,r]=(0,ve.useState)(0),[i,c]=(0,ve.useState)(0),s=(0,ve.useRef)(void 0),m=(0,ve.useRef)({x:0,y:0}),d=(g,x)=>{r(E=>E+g),c(E=>Math.min(1.48,Math.max(-1.48,E+x)))};function b(){r(0),c(0)}return(0,ve.useEffect)(()=>{let g=e.current,x=!0;return g&&ax(g).then(E=>{!t.current||!x||(s.current=ox(t.current,E),a(!0))}).catch(()=>{x&&l(!0)}),()=>{x=!1}},[]),(0,ve.useEffect)(()=>{if(!n||o)return;let g=requestAnimationFrame(()=>s.current?.(u,i));return()=>cancelAnimationFrame(g)},[u,i,o,n]),(0,an.jsxs)("figure",{className:"manual-panorama",children:[(0,an.jsx)("img",{hidden:n&&!o,src:mt("panorama"),ref:e,alt:"Плоская развёртка набережной за стеной"}),(0,an.jsx)("canvas",{width:864,height:486,hidden:!n||o,ref:t,tabIndex:0,"aria-label":"Панорама города. Перетаскивайте изображение или используйте стрелки. Home возвращает исходный вид.",onKeyDown:g=>{switch(g.key){case"ArrowLeft":d(-.25,0);break;case"ArrowRight":d(.25,0);break;case"ArrowUp":d(0,.18);break;case"ArrowDown":d(0,-.18);break;case"Home":b();break;default:return}g.preventDefault()},onPointerDown:g=>{!g.isPrimary||g.button!==0||(m.current={x:g.clientX,y:g.clientY},g.currentTarget.setPointerCapture(g.pointerId),g.currentTarget.focus({preventScroll:!0}))},onPointerMove:g=>{if(!g.currentTarget.hasPointerCapture(g.pointerId))return;let x=2.4/g.currentTarget.clientWidth;d((m.current.x-g.clientX)*x,(g.clientY-m.current.y)*x),m.current={x:g.clientX,y:g.clientY}}}),n&&(0,an.jsxs)("figcaption",{children:[(0,an.jsx)("span",{children:o?"360° × 180°":"Тяните мышью или пальцем"}),(0,an.jsxs)("div",{children:[!o&&(0,an.jsx)("button",{onClick:b,children:"В начало"}),(0,an.jsx)("button",{onClick:()=>l(!o),children:o?"Смотреть 360°":"Развёртка"})]})]})]})}var v=X(zt(),1),Um=(0,et.createContext)(Ny()),Yy=ne.filter(t=>t.recipe),ol="/docs",Yi=ol+"/recipes",Hm=matchMedia("(min-width:1011px)");function lx(t){return Hm.addEventListener("change",t),()=>Hm.removeEventListener("change",t)}function ux({slug:t}){let e=la(t);return!e&&t!=="extrude"?null:(0,v.jsxs)("b",{children:[(0,v.jsx)(G,{name:"play"}),e?Qo(e)+" · "+vu(e):"0:12"]})}function Ru({list:t}){let e=(0,et.useSyncExternalStore)(Za,ae);return(0,v.jsx)("div",{className:"manual-cards",children:t.map(n=>n&&(0,v.jsxs)(pt,{className:"manual-card",to:Oe(n),children:[Li(n.slug)&&(0,v.jsxs)("div",{className:"manual-cover cover-"+n.slug,children:[(0,v.jsx)("img",{alt:"",src:n.slug==="camera"?mt("citadel"):n.slug==="extrude"?mt("flag"):Li(n.slug,e),loading:"lazy"}),(0,v.jsx)(ux,{slug:n.slug})]}),(0,v.jsxs)("div",{className:"manual-card-info",children:[(0,v.jsx)("strong",{children:n.title}),(0,v.jsx)(G,{name:"arrow"})]})]},n.slug))})}function rx(){return(0,v.jsxs)("div",{className:"manual-home",children:[(0,v.jsxs)("header",{className:"manual-intro",children:[(0,v.jsxs)("div",{children:[(0,v.jsx)("h1",{children:"Руководство Voxelbox"}),(0,v.jsx)("p",{children:"Попробуйте инструменты на готовых сценах или соберите свою первую модель."}),(0,v.jsxs)(pt,{className:"manual-primary",to:"/docs/start",children:["Начать с маяка ",(0,v.jsx)(G,{name:"arrow"})]})]}),(0,v.jsx)("img",{alt:"Маяк с красным флагом и парусник в бухте",src:mt("island")})]}),(0,v.jsx)("h2",{children:"Первые шаги"}),(0,v.jsx)(Ru,{list:["first-model","camera","extrude"].map(t=>Sn.get(t))}),(0,v.jsxs)("div",{className:"manual-group-title",children:[(0,v.jsx)("h2",{children:"Рендер и видео"}),(0,v.jsxs)(pt,{to:Yi,children:["Все уроки ",(0,v.jsx)(G,{name:"arrow"})]})]}),(0,v.jsx)(Ru,{list:["monochrome","waterfall","orbit"].map(t=>Sn.get(t))}),(0,v.jsx)("h2",{children:"Работа со сценой"}),(0,v.jsx)(Ru,{list:["world","worlds","animation"].map(t=>Sn.get(t))}),(0,v.jsx)("div",{className:"manual-tail",children:["projects","exchange","shortcuts","troubleshooting"].map(t=>{let e=Sn.get(t);return e&&(0,v.jsxs)(pt,{to:Oe(e),children:[e.title,(0,v.jsx)(G,{name:"chevron"})]},t)})})]})}function ix(){return(0,v.jsxs)("div",{className:"manual-home",children:[(0,v.jsx)(pt,{className:"manual-crumb",to:ol,children:"Руководство"}),(0,v.jsx)("h1",{children:"Рендер и видео"}),(0,v.jsxs)("p",{children:["Откройте копию сцены с готовыми настройками или пройдите урок с подсказками на панелях редактора. Для своего ролика сначала"," ",(0,v.jsx)(pt,{className:"manual-crumb",to:"/docs/video",children:"подберите формат и длительность"}),"."]}),(0,v.jsxs)("div",{className:"manual-group-title",children:[(0,v.jsx)("h2",{children:"Видеопримеры"}),(0,v.jsxs)(pt,{to:"/docs/videos",children:["Смотреть подборку ",(0,v.jsx)(G,{name:"play"})]})]}),(0,v.jsx)(Ru,{list:Yy.filter(t=>la(t.slug))}),(0,v.jsx)("h2",{children:"Изображения"}),(0,v.jsx)(Ru,{list:Yy.filter(t=>!la(t.slug))})]})}function Py(){return(0,v.jsxs)("div",{className:"manual-home",children:[(0,v.jsx)("h1",{children:"Такой главы нет"}),(0,v.jsx)("p",{children:"Проверьте адрес или найдите тему по названию."}),(0,v.jsxs)(pt,{to:ol,className:"manual-primary",children:["К оглавлению ",(0,v.jsx)(G,{name:"arrow"})]})]})}function cx(){let[t,e]=(0,et.useState)("Скопировать ссылку");async function n(){try{await navigator.clipboard.writeText(location.href),e("Ссылка скопирована")}catch{e("Скопируйте адрес из строки браузера")}setTimeout(()=>e("Скопировать ссылку"),2e3)}return(0,v.jsxs)("button",{className:"manual-copy",onClick:n,children:[(0,v.jsx)(G,{name:t==="Ссылка скопирована"?"check":"link"}),t]})}function ky({html:t,portable:e}){let n=(0,et.useContext)(Um),{pathname:a}=qa(),o=aa();function l(i){if(i.ctrlKey||i.metaKey||i.altKey||i.shiftKey||i.button!==0||!(i.target instanceof Element))return;let c=i.target.closest("button[data-copy-code]");if(c instanceof HTMLButtonElement){let m=c.parentElement?.querySelector("code")?.textContent;m&&dx(c,m.trimEnd());return}let s=i.target.closest("a");s?.dataset.route&&(i.preventDefault(),o(s.dataset.route))}let u=t.replace(/href="([a-z0-9-]+)\.md"/g,(i,c)=>{let s=Sn.get(c),m=s?Oe(s):ol+"/"+c;return'data-route="'+m+'" href="'+(e?"#":"")+m+'"'}),r=(0,et.useMemo)(()=>Ly(u,n,a.endsWith("/shortcuts")),[u,n,a]);return(0,v.jsx)("div",{className:"manual-markdown",onClick:l,dangerouslySetInnerHTML:{__html:r}})}async function dx(t,e){try{await navigator.clipboard.writeText(e),t.textContent="Скопировано"}catch{let n=t.parentElement?.querySelector("code");n&&window.getSelection()?.selectAllChildren(n),t.textContent=Ui?"Нажмите ⌘ C":"Нажмите Ctrl C"}setTimeout(()=>t.textContent="Копировать",2e3)}function Xi({slug:t}){let e=(0,et.useSyncExternalStore)(Za,ae);if(t==="panorama")return(0,v.jsx)(Xy,{});if(t==="shortcuts")return(0,v.jsx)(mx,{});let n=t==="extrude"&&e!=="ru"?"extrude-en":t,a=Li(n,e),o=ja[n+".mp4"];if(t==="first-model")return(0,v.jsxs)("figure",{className:"manual-pair",children:[(0,v.jsxs)("div",{children:[(0,v.jsx)("img",{src:mt("desk-legs"),alt:"Четыре бирюзовые ножки"}),(0,v.jsx)("figcaption",{children:"Четыре ножки · 96 вокселей"})]}),(0,v.jsxs)("div",{children:[(0,v.jsx)("img",{src:mt("desk-done"),alt:"Собранный столик с жёлтой столешницей"}),(0,v.jsx)("figcaption",{children:"Готовая модель · 384 вокселя"})]})]});if(!a&&!o)return null;if(!o&&mt(t+"-before"))return(0,v.jsx)(Lm,{slug:t});let l=Sn.get(t)?.title??(t==="trains"?"Встреча двух экспрессов на эстакаде":"Пример");return(0,v.jsx)("figure",{className:"manual-figure figure-"+t,children:o?(0,v.jsx)(Vi,{poster:a,src:o,alt:l,metadata:!!la(t)}):(0,v.jsx)("img",{src:a,alt:l})})}function sx(t){let e=new MutationObserver(t);return e.observe(document.documentElement,{attributes:!0,attributeFilter:["class"]}),()=>e.disconnect()}function mx(){let t=(0,et.useSyncExternalStore)(Za,ae),n=((0,et.useSyncExternalStore)(sx,()=>document.documentElement.classList.contains("dark"))?"keys-dark":"keys-light")+(t==="ru"?"":"-en"),a=ja[n+".mp4"];return a?(0,v.jsxs)("figure",{className:"manual-figure figure-keys",children:[(0,v.jsx)(Vi,{src:a,poster:mt(n),alt:"Как найти кисть «Грань» и изменить её клавишу"},n),(0,v.jsx)("figcaption",{children:"Через «Вид → Что это?» открываем статью о грани. Меняем G на Y и возвращаемся к инструменту с подсказкой."})]}):null}function fx({page:t,portable:e,launch:n}){let{pathname:a,search:o}=qa(),l=new URLSearchParams(o).get("section"),u=ne.indexOf(t),r=Hi(t.slug),i=(0,et.useRef)(null),c=(0,et.useContext)(Um);function s(f){if(!(f.target instanceof Element))return;let p=f.target.closest("button[data-shortcut]");if(p)return n({shortcut:p.dataset.shortcut??"",label:p.dataset.label??""});let h=f.target.closest("button[data-doc-command]");if(!h)return;let y=h.closest("section")??f.currentTarget,S=Om(y,t.slug,h);n({spotlight:S})}function m(){!r||typeof r.action=="string"||!i.current||n({...r.action,tour:Om(i.current,t.slug)})}let d=la(t.slug),b=d&&["portrait","vertical","square"].includes(d.size),g=(0,et.useSyncExternalStore)(lx,()=>Hm.matches),[x,E]=(0,et.useState)(l??"");return(0,et.useEffect)(()=>{let f=document.getElementById("manual-scroll");if(!f)return;let p=[...f.querySelectorAll(".manual-article section[id]")],h=()=>{let y=f.getBoundingClientRect().top+Math.min(195,f.clientHeight*.28),S=p.findLast(M=>M.getBoundingClientRect().top<=y);E(S?.id??"")};return f.addEventListener("scroll",h,{passive:!0}),()=>f.removeEventListener("scroll",h)},[t]),(0,v.jsxs)("div",{className:"manual-reader"+(b?" with-clip":""),children:[(0,v.jsxs)("article",{className:"manual-article",onClick:s,ref:i,children:[(0,v.jsxs)("div",{className:"manual-crumb-row",children:[(0,v.jsx)(pt,{className:"manual-crumb",to:t.recipe?Yi:ol,children:t.section}),(0,v.jsx)(cx,{}),(0,v.jsx)("a",{href:location.href,target:"_blank",rel:"noopener",title:"Открыть в новой вкладке","aria-label":"Открыть в новой вкладке",children:(0,v.jsx)(G,{name:"external"})})]}),(0,v.jsx)("h1",{children:t.title}),(0,v.jsx)("div",{className:"manual-lead",children:(0,v.jsx)(ky,{html:t.lead,portable:e})}),r&&(0,v.jsxs)("div",{className:"manual-tools",children:[(0,v.jsxs)("button",{className:"manual-primary",onClick:()=>n(r.action),children:[(0,v.jsx)(G,{name:"cube"}),r.label]}),typeof r.action=="object"&&t.paragraphs.some(f=>f.html.includes("data-doc-command"))&&(0,v.jsxs)("button",{type:"button",className:"manual-walk",onClick:m,children:[(0,v.jsx)(G,{name:"play"}),"Пройти по шагам"]})]}),t.slug==="shortcuts"&&(0,v.jsxs)("p",{className:"manual-key-hint",children:["Активный профиль · ",(0,v.jsx)("strong",{children:c.profile==="magic"?"MagicaVoxel":"Voxelbox"}),". Нажмите на название команды, чтобы найти её в редакторе, или на клавишу рядом, чтобы увидеть назначение."]}),t.slug==="video"?(0,v.jsx)(Gy,{launch:n}):t.slug==="worlds"?(0,v.jsx)(By,{launch:n}):b?!g&&(0,v.jsx)("div",{className:"manual-inline-clip",children:(0,v.jsx)(Xi,{slug:t.slug})}):(0,v.jsx)(Xi,{slug:t.slug}),t.paragraphs.map(f=>(0,v.jsxs)("section",{id:f.id,tabIndex:-1,children:[(0,v.jsx)("h2",{children:f.title}),(0,v.jsx)(ky,{html:f.html,portable:e}),t.slug==="worlds"&&f.id==="part-3"&&(0,v.jsx)(Xi,{slug:"trains"}),t.slug==="monochrome"&&f.id==="part-2"&&(0,v.jsx)(Lm,{slug:t.slug})]},f.id)),(0,v.jsx)("nav",{className:"manual-pages","aria-label":"По порядку",children:[ne[u-1],ne[u+1]].map((f,p)=>f&&(0,v.jsxs)(pt,{to:Oe(f),children:[(0,v.jsx)("small",{children:p?"Дальше":"Назад"}),f.title]},f.slug))})]}),(0,v.jsxs)("aside",{className:"manual-outline",children:[b&&g&&(0,v.jsx)(Xi,{slug:t.slug}),(0,v.jsx)("h2",{children:"На этой странице"}),t.paragraphs.map(f=>(0,v.jsx)(pt,{to:a+"?"+new URLSearchParams({...Object.fromEntries(new URLSearchParams(o)),section:f.id}).toString(),"aria-current":f.id===x?"location":void 0,children:f.title},f.id))]})]})}function Zy(t){let{slug:e}=xi(),{search:n}=qa();if(e==="shorts-mono"||e==="shorts-color")return(0,v.jsx)(bm,{replace:!0,to:Yi+"/"+(e==="shorts-mono"?"monochrome":"waterfall")+n});let a=Sn.get(e??"");return a?(0,v.jsx)(fx,{page:a,...t},a.slug):(0,v.jsx)(Py,{})}function px(t){let{pathname:e,search:n}=qa(),[a,o]=(0,et.useState)(!1),[l,u]=(0,et.useState)(!1),r=(0,et.useRef)(null),i=(0,et.useRef)(null),c=(0,et.useRef)(""),s=new URLSearchParams(n).get("section"),m=new URLSearchParams(n).get("control"),d=()=>{u(!1),r.current?.focus()};return(0,et.useEffect)(()=>{let b=g=>{(g.metaKey||g.ctrlKey)&&g.code==="KeyK"||g.key==="/"&&!l?(g.preventDefault(),g.stopPropagation(),u(!0),o(!1)):g.key==="Escape"&&(l||a)&&(g.preventDefault(),g.stopPropagation(),l?d():o(!1))};return window.addEventListener("keydown",b,!0),()=>window.removeEventListener("keydown",b,!0)},[l,a]),(0,et.useEffect)(()=>{document.title=(Sn.get(e.split("/").at(-1)??"")?.title??(e===Yi?"Рендер и видео":e==="/docs/videos"?"Видеопримеры":"Руководство"))+" · Voxelbox";let b=s&&/^part-\d+$/.test(s)?document.getElementById(s):void 0,g=m?[...(b??i.current??document).querySelectorAll("button[data-doc-command]")].find(y=>y.dataset.docCommand===m):void 0;g&&g.classList.add("manual-current");let x=g??b,E=c.current?0:t.restore,f=()=>{x&&!E?x.scrollIntoView({block:g?"center":"start"}):i.current?.scrollTo({top:E})};f();let p=i.current?.scrollTop,h=!0;if(x||E){let y=i.current?.querySelectorAll("img:not([loading=lazy])")??[],S=Array.from(y).filter(M=>M instanceof HTMLImageElement&&!M.complete);S.length&&Promise.allSettled(S.map(M=>M instanceof HTMLImageElement&&M.decode())).then(()=>{h&&i.current?.scrollTop===p&&f()})}return c.current!==e&&i.current?.focus({preventScroll:!0}),c.current=e,o(!1),()=>{h=!1,g?.classList.remove("manual-current")}},[e,s,m]),(0,v.jsxs)(v.Fragment,{children:[(0,v.jsx)("style",{children:by}),(0,v.jsxs)("div",{className:"manual-shell",children:[(0,v.jsxs)("header",{className:"manual-top",children:[(0,v.jsx)("button",{className:"manual-toggle","aria-label":"Содержание","aria-expanded":a,"aria-controls":"manual-chapters",onClick:()=>o(!a),children:(0,v.jsx)(G,{name:a?"close":"menu"})}),(0,v.jsxs)(pt,{to:ol,className:"manual-brand",children:[(0,v.jsx)(Sy,{}),"Voxelbox",(0,v.jsx)("span",{children:"Руководство"})]}),(0,v.jsxs)("button",{className:"manual-search",onClick:()=>{o(!1),u(!0)},ref:r,"aria-label":"Найти в руководстве",children:[(0,v.jsx)(G,{name:"search"}),(0,v.jsx)("span",{children:"Найти команду или урок"}),(0,v.jsx)("kbd",{children:Ui?"⌘ K":"Ctrl K"})]}),(0,v.jsxs)("div",{className:"manual-settings",children:[(0,v.jsx)(cf,{compact:!0}),(0,v.jsxs)("button",{className:"manual-exit",onClick:()=>t.launch(),title:"Вернуться в редактор (Esc)",children:[(0,v.jsx)(G,{name:"back"}),"В редактор"]})]})]}),(0,v.jsxs)("div",{className:"manual-work",children:[a&&(0,v.jsx)("div",{className:"manual-dim",onClick:()=>o(!1)}),(0,v.jsx)(Hy,{open:a,close:()=>o(!1)}),(0,v.jsx)("div",{className:"manual-scroll",id:"manual-scroll",role:"main",ref:i,tabIndex:-1,children:(0,v.jsxs)(hm,{children:[(0,v.jsx)(En,{path:"/docs",element:(0,v.jsx)(rx,{})}),(0,v.jsx)(En,{path:"/docs/recipes",element:(0,v.jsx)(ix,{})}),(0,v.jsx)(En,{path:"/docs/videos",element:(0,v.jsx)(Vy,{launch:t.launch})}),(0,v.jsx)(En,{path:"/docs/recipes/:slug",element:(0,v.jsx)(Zy,{...t})}),(0,v.jsx)(En,{path:"/docs/:slug",element:(0,v.jsx)(Zy,{...t})}),(0,v.jsx)(En,{path:"*",element:(0,v.jsx)(Py,{})})]})})]}),l&&(0,v.jsx)(Uy,{onClose:d,hints:t.hints})]})]})}function VS(t,e){let n=(0,Fy.createRoot)(t),a=e.portable?Rm:xm;return n.render((0,v.jsx)(a,{children:(0,v.jsx)(Um.Provider,{value:e.hints,children:(0,v.jsx)(px,{...e})})})),()=>n.unmount()}export{zm as helpRoute,VS as mountManual};
