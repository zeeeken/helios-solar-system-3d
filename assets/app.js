var es=Object.defineProperty;var ts=(u,e,t)=>e in u?es(u,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):u[e]=t;var B=(u,e,t)=>ts(u,typeof e!="symbol"?e+"":e,t);import{C as ss,V as y,M as Te,T as De,Q as vt,S as Bt,a as G,R as os,P as as,b as q,c as Z,O as is,B as J,F as lt,d as z,U as Ke,W as Xe,H as He,N as ns,e as rs,f as H,A as ee,g as Ne,h as ls,i as cs,j as hs,L as us,k as ds,l as ps,m as Lt,n as ms,o as As,p as dt,D as Ee,q as gs,r as C,s as pt,t as ke,u as Ze,v as Xt,w as fs,x as vs,y as Bs,z as ws,E as We,G as ys,I as Fs,J as bs,K as Es,X as Ms,Y as he,Z as Fe,_ as be,$ as wt,a0 as Re,a1 as Ss,a2 as tt,a3 as yt,a4 as Ft,a5 as Ds,a6 as Ps,a7 as bt,a8 as Et,a9 as xs,aa as Ts,ab as Mt,ac as St,ad as Dt,ae as Qs}from"./three.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))a(o);new MutationObserver(o=>{for(const s of o)if(s.type==="childList")for(const i of s.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&a(i)}).observe(document,{childList:!0,subtree:!0});function t(o){const s={};return o.integrity&&(s.integrity=o.integrity),o.referrerPolicy&&(s.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?s.credentials="include":o.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function a(o){if(o.ep)return;o.ep=!0;const s=t(o);fetch(o.href,s)}})();const Pt=.01720209895,de=Pt*Pt,ze=1495978707e-1,ct=149597870700,Qe=86400,Cs=365.25,j=198847e25,Is=299792.458,xt=Is*Qe/ze,Ws=xt*xt,Tt=ze/Qe,Qt=ct/(Qe*Qe),Ge=j*(ct/Qe)*(ct/Qe),Je=2451545,Rs=2474034220125e-6,Us=35,ne=Math.PI/180,W=Math.PI*2;function je(u){return u.getTime()/864e5+24405875e-1}function Vs(u){return new Date((u-24405875e-1)*864e5)}function Ys(u){const e=Vs(u),t=e.getUTCFullYear(),a=String(e.getUTCMonth()+1).padStart(2,"0"),o=String(e.getUTCDate()).padStart(2,"0"),s=String(e.getUTCHours()).padStart(2,"0"),i=String(e.getUTCMinutes()).padStart(2,"0"),l=(2e3+(u-Je)/Cs).toFixed(2);return{isoDate:`${t}-${a}-${o} ${s}:${i} UTC`,yearFrac:l,jdText:`JD ${u.toFixed(2)}`}}class Os{constructor(e=1.5){B(this,"lastTimestampMs",null);B(this,"smoothFrameDtSec",1/60);B(this,"hasFpsSample",!1);B(this,"hidden",!1);B(this,"pendingRecovery",!1);B(this,"backgroundGapThresholdSec");this.backgroundGapThresholdSec=e}setDocumentHidden(e){e?(this.hidden=!0,this.pendingRecovery=!0):(this.hidden=!1,this.pendingRecovery=!0)}reset(e){this.lastTimestampMs=e??null,this.pendingRecovery=!1}tick(e,t,a,o){if(this.hidden)return this.lastTimestampMs=e,this.pendingRecovery=!0,{foregroundDtSec:0,visualDtSec:0,simDeltaDays:0,fps:1/this.smoothFrameDtSec,recoveredFromBackground:!0};if(this.lastTimestampMs===null)return this.lastTimestampMs=e,{foregroundDtSec:0,visualDtSec:.016,simDeltaDays:0,fps:1/this.smoothFrameDtSec,recoveredFromBackground:!1};const s=Math.max(0,(e-this.lastTimestampMs)/1e3);if(this.lastTimestampMs=e,this.pendingRecovery||s>this.backgroundGapThresholdSec)return this.pendingRecovery=!1,{foregroundDtSec:0,visualDtSec:.016,simDeltaDays:0,fps:1/this.smoothFrameDtSec,recoveredFromBackground:!0};s>1e-4&&(this.hasFpsSample?this.smoothFrameDtSec=this.smoothFrameDtSec*.82+s*.18:(this.smoothFrameDtSec=s,this.hasFpsSample=!0));const i=t?s*a*o:0,l=Math.min(s,.1);return{foregroundDtSec:s,visualDtSec:l,simDeltaDays:i,fps:1/Math.max(this.smoothFrameDtSec,1e-4),recoveredFromBackground:!1}}}const Ct=[{id:"sun",name:"Sun",nameZh:"太阳",symbol:"☉",category:"star",parentId:null,massKg:198847e25,massSolar:1,radiusKm:696340,obliquityDeg:7.25,rotationPeriodHours:609.12,albedo:0,meanTempK:5778,surfaceGravityMs2:274,escapeVelocityKms:617.7,orbitalPeriodDays:0,colorHex:"#ffcf70",orbitColorHex:"#f5b963",compositionZh:"73.5% 氢 · 24.8% 氦 · 1.7% 重元素",summaryZh:"G2V 型主序黄矮星，占据太阳系 99.86% 的总质量，核心氢聚变释放巨大辐射压与引力场，主导整个行星系统的动力学演化。"},{id:"mercury",name:"Mercury",nameZh:"水星",symbol:"☿",category:"planet",parentId:"sun",massKg:33011e19,massSolar:33011e19/j,radiusKm:2439.7,obliquityDeg:.034,rotationPeriodHours:1407.6,albedo:.088,meanTempK:440,surfaceGravityMs2:3.7,escapeVelocityKms:4.25,orbitalPeriodDays:87.969,colorHex:"#b4aca3",orbitColorHex:"#9da5b4",elements:{a:.38709927,e:.20563593,i:7.00497902,omega:29.12703035,Omega:48.33076593,M0:174.79252722},compositionZh:"巨大铁镍核心 (85% 半径) · 硅酸盐幔壳",summaryZh:"太阳系最内侧行星，具有 3:2 自转-公转共振与显著轨道偏心率 (e=0.206)，其近日点每世纪 43 角秒的反常进动是广义相对论的经典验证。"},{id:"venus",name:"Venus",nameZh:"金星",symbol:"♀",category:"planet",parentId:"sun",massKg:48675e20,massSolar:48675e20/j,radiusKm:6051.8,obliquityDeg:177.36,rotationPeriodHours:-5832.5,albedo:.76,meanTempK:737,surfaceGravityMs2:8.87,escapeVelocityKms:10.36,orbitalPeriodDays:224.701,colorHex:"#e6c896",orbitColorHex:"#d8b67b",atmosphereColorHex:"#f6cf8a",atmosphereIntensity:.85,elements:{a:.72333566,e:.00677672,i:3.39467605,omega:54.92262463,Omega:76.67984255,M0:50.37663232},compositionZh:"96.5% CO₂ 浓密大气 · 硫酸云层 · 92 bar 气压",summaryZh:"拥有近乎正圆的轨道与罕见的逆向自转（自转周期长于公转周期），极端失控温室效应使其成为太阳系表面最炽热的行星。"},{id:"earth",name:"Earth",nameZh:"地球",symbol:"⊕",category:"planet",parentId:"sun",massKg:597219e19,massSolar:597219e19/j,radiusKm:6371,obliquityDeg:23.439,rotationPeriodHours:23.9345,albedo:.306,meanTempK:288,surfaceGravityMs2:9.807,escapeVelocityKms:11.186,orbitalPeriodDays:365.256,colorHex:"#5fa3f5",orbitColorHex:"#4f9cf9",atmosphereColorHex:"#5cb3ff",atmosphereIntensity:.95,elements:{a:1.00000261,e:.01671123,i:5e-5,omega:102.93768193,Omega:0,M0:357.52910918},compositionZh:"78% N₂ · 21% O₂ 大气 · 液态水海洋 · 活跃磁场",summaryZh:"位于太阳宜居带核心，23.44° 黄赤交角造就四季更替，强偶极磁场与大气瑞利散射共同守护着已知宇宙中唯一的液态水生物圈。"},{id:"mars",name:"Mars",nameZh:"火星",symbol:"♂",category:"planet",parentId:"sun",massKg:64171e19,massSolar:64171e19/j,radiusKm:3389.5,obliquityDeg:25.19,rotationPeriodHours:24.6229,albedo:.17,meanTempK:210,surfaceGravityMs2:3.721,escapeVelocityKms:5.027,orbitalPeriodDays:686.98,colorHex:"#d9764c",orbitColorHex:"#d46c4e",atmosphereColorHex:"#e8956b",atmosphereIntensity:.45,elements:{a:1.52371034,e:.0933941,i:1.84969142,omega:286.50222962,Omega:49.55953891,M0:19.387},compositionZh:"氧化铁玄武岩地表 · 稀薄 CO₂ 大气 · 干冰极冠",summaryZh:"自转周期与倾角酷似地球，表面分布太阳系最高的奥林帕斯火山与水手号峡谷，轨道偏心率 e=0.093 使其南北半球季节长度显著不对称。"},{id:"jupiter",name:"Jupiter",nameZh:"木星",symbol:"♃",category:"planet",parentId:"sun",massKg:189813e22,massSolar:189813e22/j,radiusKm:69911,obliquityDeg:3.13,rotationPeriodHours:9.925,albedo:.503,meanTempK:165,surfaceGravityMs2:24.79,escapeVelocityKms:59.5,orbitalPeriodDays:4332.59,colorHex:"#d8b48a",orbitColorHex:"#c9a075",atmosphereColorHex:"#d8b088",atmosphereIntensity:.35,elements:{a:5.202887,e:.04838624,i:1.30439695,omega:273.867,Omega:100.47390909,M0:20.0202},compositionZh:"89% H₂ · 10% He · 液态金属氢深层内核",summaryZh:"太阳系最大的气态巨行星，质量超过其余所有行星之和的 2.5 倍，足以将日-木系统质心拉出太阳光球之外；9.9 小时极速自转驱动剧烈纬向急流与大红斑风暴。"},{id:"saturn",name:"Saturn",nameZh:"土星",symbol:"♄",category:"planet",parentId:"sun",massKg:56834e22,massSolar:56834e22/j,radiusKm:58232,obliquityDeg:26.73,rotationPeriodHours:10.656,albedo:.342,meanTempK:134,surfaceGravityMs2:10.44,escapeVelocityKms:35.5,orbitalPeriodDays:10759.22,colorHex:"#e6d2a4",orbitColorHex:"#d9c38d",atmosphereColorHex:"#e8d4a0",atmosphereIntensity:.3,hasRings:!0,ringInnerRatio:1.24,ringOuterRatio:2.38,elements:{a:9.53667594,e:.05386179,i:2.48599187,omega:339.392,Omega:113.66242448,M0:317.0207},compositionZh:"96% H₂ · 3% He · 99.9% 水冰微粒行星环",summaryZh:"平均密度低于液态水的气态巨行星，拥有横跨 28 万公里但平均厚度仅数十米的壮丽冰晶光环，受卫星轨道共振雕琢出卡西尼环缝与恩克环缝。"},{id:"uranus",name:"Uranus",nameZh:"天王星",symbol:"⛢",category:"planet",parentId:"sun",massKg:8681e22,massSolar:8681e22/j,radiusKm:25362,obliquityDeg:97.77,rotationPeriodHours:-17.24,albedo:.3,meanTempK:76,surfaceGravityMs2:8.69,escapeVelocityKms:21.3,orbitalPeriodDays:30688.5,colorHex:"#8ad9e6",orbitColorHex:"#73c6d9",atmosphereColorHex:"#8ee6f2",atmosphereIntensity:.55,hasRings:!0,ringInnerRatio:1.55,ringOuterRatio:1.95,elements:{a:19.18916464,e:.04725744,i:.77263783,omega:96.998857,Omega:74.01692503,M0:142.2386},compositionZh:"水-氨-甲烷超临界冰幔 · 2.3% 甲烷蓝绿大气",summaryZh:"冰巨星，97.77° 的极端自转倾角令其近乎“躺”在黄道面上侧滚公转，两极各自经历长达 42 年的连续极昼与极夜。"},{id:"neptune",name:"Neptune",nameZh:"海王星",symbol:"♆",category:"planet",parentId:"sun",massKg:102413e21,massSolar:102413e21/j,radiusKm:24622,obliquityDeg:28.32,rotationPeriodHours:16.11,albedo:.29,meanTempK:72,surfaceGravityMs2:11.15,escapeVelocityKms:23.5,orbitalPeriodDays:60182,colorHex:"#4f7df7",orbitColorHex:"#4c73e6",atmosphereColorHex:"#5a8dff",atmosphereIntensity:.65,elements:{a:30.06992276,e:.00859048,i:1.77004347,omega:273.187,Omega:131.78422574,M0:256.228},compositionZh:"高压水氨甲烷幔 · 2100 km/h 超音速风带",summaryZh:"人类首颗通过牛顿引力摄动数学预言而非偶然观测发现的行星，内部热流驱动着太阳系最猛烈的超音速大气急流。"},{id:"pluto",name:"Pluto",nameZh:"冥王星",symbol:"♇",category:"dwarf",parentId:"sun",massKg:1303e19,massSolar:1303e19/j,radiusKm:1188.3,obliquityDeg:122.53,rotationPeriodHours:-153.29,albedo:.58,meanTempK:44,surfaceGravityMs2:.62,escapeVelocityKms:1.21,orbitalPeriodDays:90560,colorHex:"#cdb9a5",orbitColorHex:"#a38f82",atmosphereColorHex:"#7eb8ff",atmosphereIntensity:.44,elements:{a:39.48211675,e:.2488273,i:17.14001206,omega:113.76329,Omega:110.30393684,M0:14.53},compositionZh:"氮冰 · 甲烷冰 · 汤博区心形固态氮平原",summaryZh:"柯伊伯带代表性矮行星，拥有高达 17.14° 的轨道倾角与 0.249 偏心率，与海王星维持着稳定的 2:3 平均运动共振，因此永不相撞。"},{id:"halley",name:"1P/Halley",nameZh:"哈雷彗星",symbol:"☄",category:"comet",parentId:"sun",massKg:22e13,massSolar:22e13/j,radiusKm:5.5,obliquityDeg:0,rotationPeriodHours:52.8,albedo:.04,meanTempK:170,surfaceGravityMs2:5e-4,escapeVelocityKms:.002,orbitalPeriodDays:27510,colorHex:"#7ef2ff",orbitColorHex:"#5bd8e8",elements:{a:17.9215495,e:.9672702,i:162.19604,omega:112.44962,Omega:59.50787,M0:65.8489,epochJD:Je},epochElements:[{minJD:24698075e-1,maxJD:24807655e-1,sourceNote:"NASA/JPL Horizons (JPL#75, DE441) 2061-Jul-28 perihelion osculating elements",elements:{a:17.7355786371,e:.9665767671,i:161.9651213,omega:112.0521038,Omega:59.3923157,M0:0,epochJD:2474034220125e-6}}],compositionZh:"水冰与尘埃彗核 · 太阳风离子尾 · 辐射压尘埃尾",summaryZh:"著名的逆行短周期彗星（倾角 162.3°，偏心率 0.967），近日点速度高达 54.6 km/s，太阳辐射令冰核升华形成永远背向太阳的蔚蓝离子尾与弯曲尘埃尾。"},{id:"moon",name:"Moon",nameZh:"月球",symbol:"☽",category:"moon",parentId:"earth",massKg:7342e19,massSolar:7342e19/j,radiusKm:1737.4,obliquityDeg:6.68,rotationPeriodHours:655.728,albedo:.136,meanTempK:220,surfaceGravityMs2:1.62,escapeVelocityKms:2.38,orbitalPeriodDays:27.32166,colorHex:"#c8ccd4",orbitColorHex:"#8d99ae",elements:{a:.002569555,e:.0549,i:5.145,omega:318.15,Omega:125.08,M0:135.27},compositionZh:"斜长岩高地 · 玄武岩月海 · 潮汐锁定",summaryZh:"地球唯一的天然卫星，以 1:1 潮汐锁定始终以同一面朝向地球，其引力潮汐稳定了地球自转轴倾角并驱动全球海洋潮汐。"},{id:"io",name:"Io",nameZh:"木卫一 · 伊奥",symbol:"I",category:"moon",parentId:"jupiter",massKg:89319e18,massSolar:89319e18/j,radiusKm:1821.6,obliquityDeg:.05,rotationPeriodHours:42.459,albedo:.63,meanTempK:110,surfaceGravityMs2:1.796,escapeVelocityKms:2.558,orbitalPeriodDays:1.769138,colorHex:"#e8d46b",orbitColorHex:"#d4be59",elements:{a:.002819,e:.0041,i:.05,omega:84.13,Omega:43.977,M0:342.02},compositionZh:"硫磺与硅酸盐火山地表 · 剧烈潮汐加热",summaryZh:"与木卫二、木卫三构成精妙的 1:2:4 拉普拉斯轨道共振，木星强引力引起的潮汐揉捏使其成为太阳系火山活动最剧烈的天体。"},{id:"europa",name:"Europa",nameZh:"木卫二 · 欧罗巴",symbol:"II",category:"moon",parentId:"jupiter",massKg:47998e18,massSolar:47998e18/j,radiusKm:1560.8,obliquityDeg:.1,rotationPeriodHours:85.228,albedo:.67,meanTempK:102,surfaceGravityMs2:1.314,escapeVelocityKms:2.025,orbitalPeriodDays:3.551181,colorHex:"#d5cbbd",orbitColorHex:"#b8b0a4",elements:{a:.004486,e:.009,i:.47,omega:88.97,Omega:219.106,M0:171.02},compositionZh:"冰壳之下 100 km 深全球液态咸水海洋",summaryZh:"表面布满红褐色裂纹的平滑水冰外壳，潮汐加热维持着冰层下方的全球地下海洋，是寻找地外生命最具潜力的天体之一。"},{id:"ganymede",name:"Ganymede",nameZh:"木卫三 · 盖尼米得",symbol:"III",category:"moon",parentId:"jupiter",massKg:14819e19,massSolar:14819e19/j,radiusKm:2634.1,obliquityDeg:.2,rotationPeriodHours:171.709,albedo:.43,meanTempK:110,surfaceGravityMs2:1.428,escapeVelocityKms:2.741,orbitalPeriodDays:7.154553,colorHex:"#a99e90",orbitColorHex:"#968b7e",elements:{a:.007155,e:.0013,i:.2,omega:192.42,Omega:63.552,M0:317.54},compositionZh:"硅酸盐岩核 · 水冰壳 · 内禀偶极磁场",summaryZh:"太阳系体积最大的卫星（大于水星），也是唯一已知拥有自身内禀磁层的卫星，与木卫一、木卫二锁定在 1:2:4 拉普拉斯共振中。"},{id:"callisto",name:"Callisto",nameZh:"木卫四 · 卡利斯托",symbol:"IV",category:"moon",parentId:"jupiter",massKg:10759e19,massSolar:10759e19/j,radiusKm:2410.3,obliquityDeg:.19,rotationPeriodHours:400.536,albedo:.22,meanTempK:134,surfaceGravityMs2:1.235,escapeVelocityKms:2.44,orbitalPeriodDays:16.68902,colorHex:"#7d756d",orbitColorHex:"#756f68",elements:{a:.012585,e:.0074,i:.192,omega:52.64,Omega:298.848,M0:181.41},compositionZh:"古老撞击坑冰岩混合地表",summaryZh:"伽利略卫星最外侧成员，处于木星强辐射带之外，保留了超过 40 亿年太阳系早期最密集的撞击坑地貌。"},{id:"titan",name:"Titan",nameZh:"土卫六 · 泰坦",symbol:"VI",category:"moon",parentId:"saturn",massKg:13452e19,massSolar:13452e19/j,radiusKm:2574.7,obliquityDeg:.3,rotationPeriodHours:382.68,albedo:.22,meanTempK:94,surfaceGravityMs2:1.352,escapeVelocityKms:2.639,orbitalPeriodDays:15.945,colorHex:"#e3a857",orbitColorHex:"#d49a4c",atmosphereColorHex:"#f0b254",atmosphereIntensity:.7,elements:{a:.008168,e:.0288,i:.3485,omega:180.53,Omega:28.06,M0:163.31},compositionZh:"1.45 bar 浓密氮气霾层 · 液态甲烷湖泊",summaryZh:"太阳系唯一拥有浓密大气层和稳定地表液体循环的卫星，表面存在由液态甲烷和乙烷构成的河流、降雨与海洋。"}];function zs(u,e){let t=(u%W+W)%W;t>Math.PI&&(t-=W);let a=e<.8?t+e*Math.sin(t):Math.sign(t||1)*Math.PI*.85;Math.abs(t)<.2&&e>.8&&(a=Math.cbrt(6*t));for(let o=0;o<30;o++){const s=Math.sin(a),i=Math.cos(a),l=a-e*s-t;if(Math.abs(l)<1e-13)break;const n=1-e*i,r=e*s,c=l/(n-.5*l*r/n);if(a-=c,Math.abs(c)<1e-13)break}return a}function st(u,e,t){const a=u.epochJD??Je,o=e-a,s=Math.sqrt(t/(u.a*u.a*u.a)),i=u.M0*ne+s*o,l=zs(i,u.e),n=Math.cos(l),r=Math.sin(l),c=Math.sqrt(Math.max(1e-12,1-u.e*u.e)),h=u.a*(n-u.e),m=u.a*c*r,d=u.a*(1-u.e*n),p=Math.sqrt(t*u.a)/d,A=-p*r,f=p*c*n,v=u.omega*ne,g=u.Omega*ne,b=u.i*ne,F=Math.cos(v),E=Math.sin(v),S=Math.cos(g),D=Math.sin(g),Y=Math.cos(b),x=Math.sin(b),N=S*F-D*E*Y,R=D*F+S*E*Y,L=E*x,k=-S*E-D*F*Y,X=-D*E+S*F*Y,T=F*x,U=N*h+k*m,me=R*h+X*m,le=L*h+T*m,Be=N*A+k*f,we=R*A+X*f,Ae=L*A+T*f;return{pos:{x:U,y:le,z:-me},vel:{x:Be,y:Ae,z:-we}}}function ks(u,e=256){const t=[],a=u.omega*ne,o=u.Omega*ne,s=u.i*ne,i=Math.cos(a),l=Math.sin(a),n=Math.cos(o),r=Math.sin(o),c=Math.cos(s),h=Math.sin(s),m=n*i-r*l*c,d=r*i+n*l*c,p=l*h,A=-n*l-r*i*c,f=-r*l+n*i*c,v=i*h,g=Math.sqrt(Math.max(1e-12,1-u.e*u.e));for(let b=0;b<=e;b++){const F=b/e*W,E=u.a*(Math.cos(F)-u.e),S=u.a*g*Math.sin(F),D=m*E+A*S,Y=d*E+f*S,x=p*E+v*S;t.push({x:D,y:x,z:-Y})}return t}function Ht(u,e){if(u.epochElements){for(const t of u.epochElements)if(e>=t.minJD&&e<=t.maxJD)return t.elements}return u.elements}const ht=Math.cbrt(2),Pe=1/(2-ht),ut=-ht/(2-ht),ie=[Pe/2,(ut+Pe)/2,(ut+Pe)/2,Pe/2],pe=[Pe,ut,Pe],ot=64;class Gs{constructor(e){B(this,"bodies",[]);B(this,"bodyMap",new Map);B(this,"julianDate");B(this,"solarMassMultiplier",1);B(this,"enableMutualGravity",!0);B(this,"enableGeneralRelativity",!0);B(this,"customBodyCounter",0);B(this,"initialEnergyAstro",0);B(this,"energyInitialized",!1);B(this,"lastSubsteps",1);B(this,"sweepBodyId",null);B(this,"sweepWedges",[]);B(this,"activeSweepWedge",null);B(this,"lastSweepRelPos",null);B(this,"sweepVisualAccumDays",0);B(this,"sweepIntervalDays",14);this.julianDate=e??je(new Date),this.reset(this.julianDate)}reset(e){this.julianDate=e??je(new Date),this.solarMassMultiplier=1,this.bodies=[],this.bodyMap.clear(),this.customBodyCounter=0,this.sweepWedges=[],this.activeSweepWedge=null,this.lastSweepRelPos=null,this.sweepVisualAccumDays=0;for(const a of Ct){if(a.category==="moon")continue;let o={x:0,y:0,z:0},s={x:0,y:0,z:0};const i=Ht(a,this.julianDate);if(i){const n=de*(1+a.massSolar),r=st(i,this.julianDate,n);o=r.pos,s=r.vel}const l={spec:a,massSolar:a.massSolar,pos:o,vel:s,acc:{x:0,y:0,z:0},relPos:{x:0,y:0,z:0},relVel:{x:0,y:0,z:0},rotationAngle:0,trail:[{...o}],trailAccumulator:0,telemetry:this.emptyTelemetry()};this.bodies.push(l),this.bodyMap.set(a.id,l)}this.recenterBarycenter();for(const a of Ct){if(a.category!=="moon"||!a.parentId||!a.elements)continue;const o=this.bodyMap.get(a.parentId);if(!o)continue;const s=de*(o.massSolar+a.massSolar),i=st(a.elements,this.julianDate,s),l={spec:a,massSolar:a.massSolar,pos:{x:o.pos.x+i.pos.x,y:o.pos.y+i.pos.y,z:o.pos.z+i.pos.z},vel:{x:o.vel.x+i.vel.x,y:o.vel.y+i.vel.y,z:o.vel.z+i.vel.z},acc:{x:0,y:0,z:0},relPos:i.pos,relVel:i.vel,rotationAngle:0,trail:[{...i.pos}],trailAccumulator:0,telemetry:this.emptyTelemetry()};this.bodies.push(l),this.bodyMap.set(a.id,l)}const t=this.getHeliocentricBodies();if(this.computeAccelerations(t),this.energyInitialized=!1,this.computeDiagnostics(),this.updateAllTelemetry(),this.sweepBodyId){const a=this.sweepBodyId;this.sweepBodyId=null,this.setSweepBody(a)}}emptyTelemetry(){return{distanceAU:0,distanceMkm:0,speedKms:0,accelMs2:0,semiMajorAxisAU:0,eccentricity:0,orbitalPeriodDays:0,specificEnergy:0,isEscaping:!1}}setSolarMassMultiplier(e){this.solarMassMultiplier=Math.max(.15,Math.min(3,e));const t=this.bodyMap.get("sun");t&&(t.massSolar=this.solarMassMultiplier),this.energyInitialized=!1}getHeliocentricBodies(){return this.bodies.filter(e=>e.spec.category!=="moon")}getMoonBodies(){return this.bodies.filter(e=>e.spec.category==="moon")}recenterBarycenter(){const e=this.getHeliocentricBodies();let t=0,a=0,o=0,s=0,i=0,l=0,n=0;for(const r of e)t+=r.massSolar,a+=r.massSolar*r.pos.x,o+=r.massSolar*r.pos.y,s+=r.massSolar*r.pos.z,i+=r.massSolar*r.vel.x,l+=r.massSolar*r.vel.y,n+=r.massSolar*r.vel.z;if(!(t<=0)){a/=t,o/=t,s/=t,i/=t,l/=t,n/=t;for(const r of e)r.pos.x-=a,r.pos.y-=o,r.pos.z-=s,r.vel.x-=i,r.vel.y-=l,r.vel.z-=n,r.trail=[{...r.pos}]}}launchCustomBody(e){this.customBodyCounter+=1;const t=this.bodyMap.get("sun"),a=e.angleDeg*ne,o=e.inclinationDeg*ne,s=Math.max(.3,e.distanceAU),i=Math.cos(a),l=Math.sin(a),n={x:t.pos.x+s*i,y:t.pos.y,z:t.pos.z-s*l},r=de*t.massSolar,c=Math.sqrt(r/s)*e.speedFactor,h=-l*Math.cos(o),m=Math.sin(o),d=-i*Math.cos(o),p={x:t.vel.x+h*c,y:t.vel.y+m*c,z:t.vel.z+d*c},A={asteroid:{labelZh:`自定义小行星 #${this.customBodyCounter}`,labelEn:`Asteroid-${this.customBodyCounter}`,radiusKm:450,color:"#b8a898",orbitColor:"#d4b483",desc:"通过物理实验台注入 N 体引力场的小行星，受太阳与所有大行星实时引力摄动。"},comet:{labelZh:`自定义彗星 #${this.customBodyCounter}`,labelEn:`Comet-C/${this.customBodyCounter}`,radiusKm:18,color:"#80f5ff",orbitColor:"#66e6ff",desc:"高能注入的实验彗星，其轨道与彗尾实时响应太阳引力与辐射压。"},rogue_planet:{labelZh:`流浪巨行星 #${this.customBodyCounter}`,labelEn:`Rogue-${this.customBodyCounter}`,radiusKm:52e3,color:"#e07a5f",orbitColor:"#f28482",desc:"闯入太阳系的大质量流浪气态巨行星，会对内太阳系轨道产生显著的 N 体引力摄动！"}}[e.preset],f=e.massEarth*597219e19,v=f/j,g={id:`custom_${this.customBodyCounter}`,name:A.labelEn,nameZh:A.labelZh,symbol:e.preset==="comet"?"☄":e.preset==="rogue_planet"?"◉":"✦",category:e.preset==="comet"?"comet":"custom",parentId:"sun",massKg:f,massSolar:v,radiusKm:A.radiusKm,obliquityDeg:15,rotationPeriodHours:14,albedo:.25,meanTempK:180,surfaceGravityMs2:e.preset==="rogue_planet"?18.5:.3,escapeVelocityKms:e.preset==="rogue_planet"?42:.6,orbitalPeriodDays:0,colorHex:A.color,orbitColorHex:A.orbitColor,compositionZh:e.preset==="rogue_planet"?"氢氦巨行星 (实验天体)":"硅酸盐与水冰 (实验天体)",summaryZh:A.desc},b={spec:g,massSolar:v,pos:n,vel:p,acc:{x:0,y:0,z:0},relPos:{x:0,y:0,z:0},relVel:{x:0,y:0,z:0},rotationAngle:0,trail:[{...n}],trailAccumulator:0,telemetry:this.emptyTelemetry()};return this.bodies.push(b),this.bodyMap.set(g.id,b),this.energyInitialized=!1,this.updateAllTelemetry(),b}clearCustomBodies(){this.bodies=this.bodies.filter(e=>!e.spec.id.startsWith("custom_"));for(const e of Array.from(this.bodyMap.keys()))e.startsWith("custom_")&&this.bodyMap.delete(e);this.energyInitialized=!1}computeAccelerations(e){const t=e.length;for(let s=0;s<t;s++)e[s].acc.x=0,e[s].acc.y=0,e[s].acc.z=0;const a=e[0],o=1e-10;if(this.enableMutualGravity)for(let s=0;s<t;s++){const i=e[s],l=i.pos.x,n=i.pos.y,r=i.pos.z;for(let c=s+1;c<t;c++){const h=e[c],m=h.pos.x-l,d=h.pos.y-n,p=h.pos.z-r,A=m*m+d*d+p*p+o,f=1/Math.sqrt(A),v=f*f*f,g=de*v,b=g*h.massSolar,F=g*i.massSolar;i.acc.x+=m*b,i.acc.y+=d*b,i.acc.z+=p*b,h.acc.x-=m*F,h.acc.y-=d*F,h.acc.z-=p*F}}else{const s=de*a.massSolar;for(let i=1;i<t;i++){const l=e[i],n=a.pos.x-l.pos.x,r=a.pos.y-l.pos.y,c=a.pos.z-l.pos.z,h=n*n+r*r+c*c+o,m=1/(h*Math.sqrt(h)),d=s*m;l.acc.x=n*d,l.acc.y=r*d,l.acc.z=c*d}}if(this.enableGeneralRelativity&&a){const s=de*a.massSolar,i=s/Ws;for(let l=1;l<t;l++){const n=e[l],r=n.pos.x-a.pos.x,c=n.pos.y-a.pos.y,h=n.pos.z-a.pos.z,m=r*r+c*c+h*h+o,d=Math.sqrt(m),p=m*d,A=n.vel.x-a.vel.x,f=n.vel.y-a.vel.y,v=n.vel.z-a.vel.z,g=A*A+f*f+v*v,b=r*A+c*f+h*v,F=i/p,E=4*s/d-g,S=4*b;n.acc.x+=F*(E*r+S*A),n.acc.y+=F*(E*c+S*f),n.acc.z+=F*(E*h+S*v)}}}step(e){if(Math.abs(e)<1e-12)return;const t=this.getHeliocentricBodies(),o=Math.max(1,Math.min(1500,Math.ceil(Math.abs(e)/.25))),s=e/o;this.lastSubsteps=o;for(let n=0;n<o;n++){for(let r=0;r<t.length;r++){const c=t[r];c.pos.x+=ie[0]*s*c.vel.x,c.pos.y+=ie[0]*s*c.vel.y,c.pos.z+=ie[0]*s*c.vel.z}this.computeAccelerations(t);for(let r=0;r<t.length;r++){const c=t[r];c.vel.x+=pe[0]*s*c.acc.x,c.vel.y+=pe[0]*s*c.acc.y,c.vel.z+=pe[0]*s*c.acc.z}for(let r=0;r<t.length;r++){const c=t[r];c.pos.x+=ie[1]*s*c.vel.x,c.pos.y+=ie[1]*s*c.vel.y,c.pos.z+=ie[1]*s*c.vel.z}this.computeAccelerations(t);for(let r=0;r<t.length;r++){const c=t[r];c.vel.x+=pe[1]*s*c.acc.x,c.vel.y+=pe[1]*s*c.acc.y,c.vel.z+=pe[1]*s*c.acc.z}for(let r=0;r<t.length;r++){const c=t[r];c.pos.x+=ie[2]*s*c.vel.x,c.pos.y+=ie[2]*s*c.vel.y,c.pos.z+=ie[2]*s*c.vel.z}this.computeAccelerations(t);for(let r=0;r<t.length;r++){const c=t[r];c.vel.x+=pe[2]*s*c.acc.x,c.vel.y+=pe[2]*s*c.acc.y,c.vel.z+=pe[2]*s*c.acc.z}for(let r=0;r<t.length;r++){const c=t[r];c.pos.x+=ie[3]*s*c.vel.x,c.pos.y+=ie[3]*s*c.vel.y,c.pos.z+=ie[3]*s*c.vel.z}this.sweepBodyId&&this.updateKeplerSweep(s)}this.computeAccelerations(t),this.julianDate+=e;const i=this.getMoonBodies();for(const n of i){const r=n.spec.parentId?this.bodyMap.get(n.spec.parentId):null;if(!r||!n.spec.elements)continue;const c=de*(r.massSolar+n.massSolar),h=st(n.spec.elements,this.julianDate,c);n.relPos=h.pos,n.relVel=h.vel,n.pos.x=r.pos.x+h.pos.x,n.pos.y=r.pos.y+h.pos.y,n.pos.z=r.pos.z+h.pos.z,n.vel.x=r.vel.x+h.vel.x,n.vel.y=r.vel.y+h.vel.y,n.vel.z=r.vel.z+h.vel.z;const m=h.pos.x*h.pos.x+h.pos.y*h.pos.y+h.pos.z*h.pos.z,d=1/(m*Math.sqrt(m)+1e-18);n.acc.x=-c*h.pos.x*d,n.acc.y=-c*h.pos.y*d,n.acc.z=-c*h.pos.z*d}const l=e*24;for(const n of this.bodies){n.spec.rotationPeriodHours!==0&&(n.rotationAngle=(n.rotationAngle+l/n.spec.rotationPeriodHours*W)%W),n.trailAccumulator+=Math.abs(e);const r=n.spec.category==="moon"?Math.max(.05,n.spec.orbitalPeriodDays/90):n.spec.id==="sun"?15:Math.max(.4,Math.min(25,(n.spec.orbitalPeriodDays||365)/220));if(n.trailAccumulator>=r){n.trailAccumulator=0;const c=n.spec.category==="moon"?{...n.relPos}:{...n.pos};n.trail.push(c);const h=n.spec.category==="comet"||n.spec.category==="custom"?600:320;n.trail.length>h&&n.trail.shift()}}this.updateAllTelemetry()}setSweepBody(e){if(this.sweepBodyId!==e&&(this.sweepBodyId=e,this.sweepWedges=[],this.activeSweepWedge=null,this.lastSweepRelPos=null,this.sweepVisualAccumDays=0,e)){const t=this.bodyMap.get(e),a=this.bodyMap.get("sun");if(t&&a&&t.spec.id!=="sun"&&t.spec.category!=="moon"){const o=t.spec.orbitalPeriodDays||365;this.sweepIntervalDays=Math.max(4,Math.min(180,o/12));const s={x:t.pos.x-a.pos.x,y:t.pos.y-a.pos.y,z:t.pos.z-a.pos.z};this.lastSweepRelPos={...s},this.activeSweepWedge={points:[{...s}],areaAU2:0,ageDays:0}}}}updateKeplerSweep(e){if(!this.sweepBodyId||!this.activeSweepWedge)return;const t=this.bodyMap.get(this.sweepBodyId),a=this.bodyMap.get("sun");if(!t||!a||t.spec.id==="sun"||t.spec.category==="moon")return;const o=Math.abs(e);if(o<=0)return;const s={x:t.pos.x-a.pos.x,y:t.pos.y-a.pos.y,z:t.pos.z-a.pos.z},i=this.lastSweepRelPos;let l=0;if(i){const c=i.y*s.z-i.z*s.y,h=i.z*s.x-i.x*s.z,m=i.x*s.y-i.y*s.x;l=.5*Math.sqrt(c*c+h*h+m*m)}const n=this.activeSweepWedge,r=this.sweepIntervalDays-n.ageDays;if(i&&o>=r&&r>0){const c=Math.max(0,Math.min(1,r/o)),h={x:i.x+(s.x-i.x)*c,y:i.y+(s.y-i.y)*c,z:i.z+(s.z-i.z)*c},m=l*c,d=l-m,p=o-r;n.areaAU2+=m,n.ageDays+=r,this.appendSweepVisualPoint(n,h,!0),this.sweepWedges.push({points:n.points.map(f=>({...f})),areaAU2:n.areaAU2,ageDays:n.ageDays}),this.sweepWedges.length>6&&this.sweepWedges.shift();const A={points:[{...h}],areaAU2:d,ageDays:p};this.activeSweepWedge=A,this.sweepVisualAccumDays=p,p>0&&this.appendSweepVisualPoint(A,s,!1),this.lastSweepRelPos={...s};return}n.areaAU2+=l,n.ageDays+=o,this.sweepVisualAccumDays+=o,this.appendSweepVisualPoint(n,s,!1),this.lastSweepRelPos={...s}}appendSweepVisualPoint(e,t,a){const o=e.points,s=this.sweepIntervalDays/(ot-2);if(o.length===1){o.push({...t});return}if(a){o.length<ot?o.push({...t}):o[o.length-1]={...t};return}this.sweepVisualAccumDays>=s&&o.length<ot-1?(this.sweepVisualAccumDays=0,o.push({...t})):o[o.length-1]={...t}}updateAllTelemetry(){const e=this.bodyMap.get("sun");if(e)for(const t of this.bodies){if(t.spec.id==="sun"){const k=Math.hypot(t.pos.x,t.pos.y,t.pos.z),X=Math.hypot(t.vel.x,t.vel.y,t.vel.z),T=Math.hypot(t.acc.x,t.acc.y,t.acc.z);t.telemetry={distanceAU:k,distanceMkm:k*ze/1e6,speedKms:X*Tt,accelMs2:T*Qt,semiMajorAxisAU:0,eccentricity:0,orbitalPeriodDays:0,specificEnergy:0,isEscaping:!1};continue}const a=t.spec.category==="moon"&&t.spec.parentId?this.bodyMap.get(t.spec.parentId)??e:e,o=t.pos.x-a.pos.x,s=t.pos.y-a.pos.y,i=t.pos.z-a.pos.z,l=t.vel.x-a.vel.x,n=t.vel.y-a.vel.y,r=t.vel.z-a.vel.z,c=Math.hypot(o,s,i),h=l*l+n*n+r*r,m=Math.sqrt(h),d=Math.hypot(t.acc.x,t.acc.y,t.acc.z),p=de*(a.massSolar+t.massSolar),A=.5*h-p/Math.max(c,1e-12),f=A>=0,v=f?1/0:-p/(2*A),g=s*r-i*n,b=i*l-o*r,F=o*n-s*l,E=n*F-r*b,S=r*g-l*F,D=l*b-n*g,Y=E/p-o/Math.max(c,1e-12),x=S/p-s/Math.max(c,1e-12),N=D/p-i/Math.max(c,1e-12),R=Math.hypot(Y,x,N),L=!f&&Number.isFinite(v)&&v>0?W*Math.sqrt(v*v*v/p):1/0;t.telemetry={distanceAU:c,distanceMkm:c*ze/1e6,speedKms:m*Tt,accelMs2:d*Qt,semiMajorAxisAU:v,eccentricity:R,orbitalPeriodDays:L,specificEnergy:A,isEscaping:f}}}getBarycenterAU(){const e=this.getHeliocentricBodies();let t=0,a=0,o=0,s=0;for(let i=0;i<e.length;i++){const l=e[i];t+=l.massSolar,a+=l.massSolar*l.pos.x,o+=l.massSolar*l.pos.y,s+=l.massSolar*l.pos.z}return t>0?{x:a/t,y:o/t,z:s/t}:{x:0,y:0,z:0}}computeDiagnostics(){const e=this.getHeliocentricBodies();let t=0,a=0,o=0,s=0,i=0,l=0,n=0,r=0,c=0;for(let v=0;v<e.length;v++){const g=e[v],b=g.vel.x*g.vel.x+g.vel.y*g.vel.y+g.vel.z*g.vel.z;t+=.5*g.massSolar*b,o+=g.massSolar*(g.pos.y*g.vel.z-g.pos.z*g.vel.y),s+=g.massSolar*(g.pos.z*g.vel.x-g.pos.x*g.vel.z),i+=g.massSolar*(g.pos.x*g.vel.y-g.pos.y*g.vel.x),l+=g.massSolar,n+=g.massSolar*g.pos.x,r+=g.massSolar*g.pos.y,c+=g.massSolar*g.pos.z;for(let F=v+1;F<e.length;F++){const E=e[F],S=E.pos.x-g.pos.x,D=E.pos.y-g.pos.y,Y=E.pos.z-g.pos.z,x=Math.hypot(S,D,Y)+1e-12;a-=de*g.massSolar*E.massSolar/x}}const h=t+a;this.energyInitialized||(this.initialEnergyAstro=h,this.energyInitialized=!0);const m=Math.abs(this.initialEnergyAstro)>1e-20?Math.abs((h-this.initialEnergyAstro)/this.initialEnergyAstro):0,d=l>0?{x:n/l,y:r/l,z:c/l}:{x:0,y:0,z:0},p=this.bodyMap.get("sun"),A=p?Math.hypot(d.x-p.pos.x,d.y-p.pos.y,d.z-p.pos.z):0,f=696340/ze;return{julianDate:this.julianDate,kineticEnergyJ:t*Ge,potentialEnergyJ:a*Ge,totalEnergyJ:h*Ge,initialEnergyJ:this.initialEnergyAstro*Ge,relativeEnergyDrift:m,angularMomentumNorm:Math.hypot(o,s,i),barycenterAU:d,barycenterOffsetSolarRadii:A/f,lastSubsteps:this.lastSubsteps}}}const It={type:"change"},mt={type:"start"},Nt={type:"end"},Le=new os,Wt=new as,Ls=Math.cos(70*q.DEG2RAD),K=new y,te=2*Math.PI,V={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},at=1e-6;class Xs extends ss{constructor(e,t=null){super(e,t),this.state=V.NONE,this.enabled=!0,this.target=new y,this.cursor=new y,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:"ArrowLeft",UP:"ArrowUp",RIGHT:"ArrowRight",BOTTOM:"ArrowDown"},this.mouseButtons={LEFT:Te.ROTATE,MIDDLE:Te.DOLLY,RIGHT:Te.PAN},this.touches={ONE:De.ROTATE,TWO:De.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._domElementKeyEvents=null,this._lastPosition=new y,this._lastQuaternion=new vt,this._lastTargetPosition=new y,this._quat=new vt().setFromUnitVectors(e.up,new y(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new Bt,this._sphericalDelta=new Bt,this._scale=1,this._panOffset=new y,this._rotateStart=new G,this._rotateEnd=new G,this._rotateDelta=new G,this._panStart=new G,this._panEnd=new G,this._panDelta=new G,this._dollyStart=new G,this._dollyEnd=new G,this._dollyDelta=new G,this._dollyDirection=new y,this._mouse=new G,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Ns.bind(this),this._onPointerDown=Hs.bind(this),this._onPointerUp=Ks.bind(this),this._onContextMenu=eo.bind(this),this._onMouseWheel=qs.bind(this),this._onKeyDown=Js.bind(this),this._onTouchStart=_s.bind(this),this._onTouchMove=$s.bind(this),this._onMouseDown=Zs.bind(this),this._onMouseMove=js.bind(this),this._interceptControlDown=to.bind(this),this._interceptControlUp=so.bind(this),this.domElement!==null&&this.connect(),this.update()}connect(){this.domElement.addEventListener("pointerdown",this._onPointerDown),this.domElement.addEventListener("pointercancel",this._onPointerUp),this.domElement.addEventListener("contextmenu",this._onContextMenu),this.domElement.addEventListener("wheel",this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener("keydown",this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction="none"}disconnect(){this.domElement.removeEventListener("pointerdown",this._onPointerDown),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.domElement.removeEventListener("pointercancel",this._onPointerUp),this.domElement.removeEventListener("wheel",this._onMouseWheel),this.domElement.removeEventListener("contextmenu",this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener("keydown",this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction="auto"}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener("keydown",this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(It),this.update(),this.state=V.NONE}update(e=null){const t=this.object.position;K.copy(t).sub(this.target),K.applyQuaternion(this._quat),this._spherical.setFromVector3(K),this.autoRotate&&this.state===V.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let a=this.minAzimuthAngle,o=this.maxAzimuthAngle;isFinite(a)&&isFinite(o)&&(a<-Math.PI?a+=te:a>Math.PI&&(a-=te),o<-Math.PI?o+=te:o>Math.PI&&(o-=te),a<=o?this._spherical.theta=Math.max(a,Math.min(o,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(a+o)/2?Math.max(a,this._spherical.theta):Math.min(o,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let s=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{const i=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),s=i!=this._spherical.radius}if(K.setFromSpherical(this._spherical),K.applyQuaternion(this._quatInverse),t.copy(this.target).add(K),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let i=null;if(this.object.isPerspectiveCamera){const l=K.length();i=this._clampDistance(l*this._scale);const n=l-i;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),s=!!n}else if(this.object.isOrthographicCamera){const l=new y(this._mouse.x,this._mouse.y,0);l.unproject(this.object);const n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),s=n!==this.object.zoom;const r=new y(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(l),this.object.updateMatrixWorld(),i=K.length()}else console.warn("WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled."),this.zoomToCursor=!1;i!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(i).add(this.object.position):(Le.origin.copy(this.object.position),Le.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Le.direction))<Ls?this.object.lookAt(this.target):(Wt.setFromNormalAndCoplanarPoint(this.object.up,this.target),Le.intersectPlane(Wt,this.target))))}else if(this.object.isOrthographicCamera){const i=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),i!==this.object.zoom&&(this.object.updateProjectionMatrix(),s=!0)}return this._scale=1,this._performCursorZoom=!1,s||this._lastPosition.distanceToSquared(this.object.position)>at||8*(1-this._lastQuaternion.dot(this.object.quaternion))>at||this._lastTargetPosition.distanceToSquared(this.target)>at?(this.dispatchEvent(It),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e!==null?te/60*this.autoRotateSpeed*e:te/60/60*this.autoRotateSpeed}_getZoomScale(e){const t=Math.abs(e*.01);return Math.pow(.95,this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){K.setFromMatrixColumn(t,0),K.multiplyScalar(-e),this._panOffset.add(K)}_panUp(e,t){this.screenSpacePanning===!0?K.setFromMatrixColumn(t,1):(K.setFromMatrixColumn(t,0),K.crossVectors(this.object.up,K)),K.multiplyScalar(e),this._panOffset.add(K)}_pan(e,t){const a=this.domElement;if(this.object.isPerspectiveCamera){const o=this.object.position;K.copy(o).sub(this.target);let s=K.length();s*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*s/a.clientHeight,this.object.matrix),this._panUp(2*t*s/a.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/a.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/a.clientHeight,this.object.matrix)):(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - pan disabled."),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn("WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled."),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;const a=this.domElement.getBoundingClientRect(),o=e-a.left,s=t-a.top,i=a.width,l=a.height;this._mouse.x=o/i*2-1,this._mouse.y=-(s/l)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(te*this._rotateDelta.x/t.clientHeight),this._rotateUp(te*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(te*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-te*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(te*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-te*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0;break}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),a=.5*(e.pageX+t.x),o=.5*(e.pageY+t.y);this._rotateStart.set(a,o)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),a=.5*(e.pageX+t.x),o=.5*(e.pageY+t.y);this._panStart.set(a,o)}}_handleTouchStartDolly(e){const t=this._getSecondPointerPosition(e),a=e.pageX-t.x,o=e.pageY-t.y,s=Math.sqrt(a*a+o*o);this._dollyStart.set(0,s)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{const a=this._getSecondPointerPosition(e),o=.5*(e.pageX+a.x),s=.5*(e.pageY+a.y);this._rotateEnd.set(o,s)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);const t=this.domElement;this._rotateLeft(te*this._rotateDelta.x/t.clientHeight),this._rotateUp(te*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{const t=this._getSecondPointerPosition(e),a=.5*(e.pageX+t.x),o=.5*(e.pageY+t.y);this._panEnd.set(a,o)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){const t=this._getSecondPointerPosition(e),a=e.pageX-t.x,o=e.pageY-t.y,s=Math.sqrt(a*a+o*o);this._dollyEnd.set(0,s),this._dollyDelta.set(0,Math.pow(this._dollyEnd.y/this._dollyStart.y,this.zoomSpeed)),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);const i=(e.pageX+t.x)*.5,l=(e.pageY+t.y)*.5;this._updateZoomParameters(i,l)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new G,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){const t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){const t=e.deltaMode,a={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:a.deltaY*=16;break;case 2:a.deltaY*=100;break}return e.ctrlKey&&!this._controlActive&&(a.deltaY*=10),a}}function Hs(u){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(u.pointerId),this.domElement.addEventListener("pointermove",this._onPointerMove),this.domElement.addEventListener("pointerup",this._onPointerUp)),!this._isTrackingPointer(u)&&(this._addPointer(u),u.pointerType==="touch"?this._onTouchStart(u):this._onMouseDown(u)))}function Ns(u){this.enabled!==!1&&(u.pointerType==="touch"?this._onTouchMove(u):this._onMouseMove(u))}function Ks(u){switch(this._removePointer(u),this._pointers.length){case 0:this.domElement.releasePointerCapture(u.pointerId),this.domElement.removeEventListener("pointermove",this._onPointerMove),this.domElement.removeEventListener("pointerup",this._onPointerUp),this.dispatchEvent(Nt),this.state=V.NONE;break;case 1:const e=this._pointers[0],t=this._pointerPositions[e];this._onTouchStart({pointerId:e,pageX:t.x,pageY:t.y});break}}function Zs(u){let e;switch(u.button){case 0:e=this.mouseButtons.LEFT;break;case 1:e=this.mouseButtons.MIDDLE;break;case 2:e=this.mouseButtons.RIGHT;break;default:e=-1}switch(e){case Te.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(u),this.state=V.DOLLY;break;case Te.ROTATE:if(u.ctrlKey||u.metaKey||u.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(u),this.state=V.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(u),this.state=V.ROTATE}break;case Te.PAN:if(u.ctrlKey||u.metaKey||u.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(u),this.state=V.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(u),this.state=V.PAN}break;default:this.state=V.NONE}this.state!==V.NONE&&this.dispatchEvent(mt)}function js(u){switch(this.state){case V.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(u);break;case V.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(u);break;case V.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(u);break}}function qs(u){this.enabled===!1||this.enableZoom===!1||this.state!==V.NONE||(u.preventDefault(),this.dispatchEvent(mt),this._handleMouseWheel(this._customWheelEvent(u)),this.dispatchEvent(Nt))}function Js(u){this.enabled!==!1&&this._handleKeyDown(u)}function _s(u){switch(this._trackPointer(u),this._pointers.length){case 1:switch(this.touches.ONE){case De.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(u),this.state=V.TOUCH_ROTATE;break;case De.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(u),this.state=V.TOUCH_PAN;break;default:this.state=V.NONE}break;case 2:switch(this.touches.TWO){case De.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(u),this.state=V.TOUCH_DOLLY_PAN;break;case De.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(u),this.state=V.TOUCH_DOLLY_ROTATE;break;default:this.state=V.NONE}break;default:this.state=V.NONE}this.state!==V.NONE&&this.dispatchEvent(mt)}function $s(u){switch(this._trackPointer(u),this.state){case V.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(u),this.update();break;case V.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(u),this.update();break;case V.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(u),this.update();break;case V.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(u),this.update();break;default:this.state=V.NONE}}function eo(u){this.enabled!==!1&&u.preventDefault()}function to(u){u.key==="Control"&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}function so(u){u.key==="Control"&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener("keyup",this._interceptControlUp,{passive:!0,capture:!0}))}const Kt={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class Ie{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const oo=new is(-1,1,1,-1,0,1);class ao extends J{constructor(){super(),this.setAttribute("position",new lt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new lt([0,2,0,0,2,0],2))}}const io=new ao;class At{constructor(e){this._mesh=new Z(io,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,oo)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class no extends Ie{constructor(e,t){super(),this.textureID=t!==void 0?t:"tDiffuse",e instanceof z?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=Ke.clone(e.uniforms),this.material=new z({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this.fsQuad=new At(this.material)}render(e,t,a){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=a.texture),this.fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}class Rt extends Ie{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,a){const o=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let i,l;this.inverse?(i=0,l=1):(i=1,l=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(o.REPLACE,o.REPLACE,o.REPLACE),s.buffers.stencil.setFunc(o.ALWAYS,i,4294967295),s.buffers.stencil.setClear(l),s.buffers.stencil.setLocked(!0),e.setRenderTarget(a),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.color.setMask(!0),s.buffers.depth.setMask(!0),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(o.EQUAL,1,4294967295),s.buffers.stencil.setOp(o.KEEP,o.KEEP,o.KEEP),s.buffers.stencil.setLocked(!0)}}class ro extends Ie{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class lo{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const a=e.getSize(new G);this._width=a.width,this._height=a.height,t=new Xe(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:He}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new no(Kt),this.copyPass.material.blending=ns,this.clock=new rs}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const t=this.renderer.getRenderTarget();let a=!1;for(let o=0,s=this.passes.length;o<s;o++){const i=this.passes[o];if(i.enabled!==!1){if(i.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(o),i.render(this.renderer,this.writeBuffer,this.readBuffer,e,a),i.needsSwap){if(a){const l=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(l.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(l.EQUAL,1,4294967295)}this.swapBuffers()}Rt!==void 0&&(i instanceof Rt?a=!0:i instanceof ro&&(a=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new G);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const a=this._width*this._pixelRatio,o=this._height*this._pixelRatio;this.renderTarget1.setSize(a,o),this.renderTarget2.setSize(a,o);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(a,o)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class co extends Ie{constructor(e,t,a=null,o=null,s=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=a,this.clearColor=o,this.clearAlpha=s,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new H}render(e,t,a){const o=e.autoClear;e.autoClear=!1;let s,i;this.overrideMaterial!==null&&(i=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(s=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:a),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(s),this.overrideMaterial!==null&&(this.scene.overrideMaterial=i),e.autoClear=o}}const ho={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new H(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class Ce extends Ie{constructor(e,t,a,o){super(),this.strength=t!==void 0?t:1,this.radius=a,this.threshold=o,this.resolution=e!==void 0?new G(e.x,e.y):new G(256,256),this.clearColor=new H(0,0,0),this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let s=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);this.renderTargetBright=new Xe(s,i,{type:He}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){const m=new Xe(s,i,{type:He});m.texture.name="UnrealBloomPass.h"+h,m.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(m);const d=new Xe(s,i,{type:He});d.texture.name="UnrealBloomPass.v"+h,d.texture.generateMipmaps=!1,this.renderTargetsVertical.push(d),s=Math.round(s/2),i=Math.round(i/2)}const l=ho;this.highPassUniforms=Ke.clone(l.uniforms),this.highPassUniforms.luminosityThreshold.value=o,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new z({uniforms:this.highPassUniforms,vertexShader:l.vertexShader,fragmentShader:l.fragmentShader}),this.separableBlurMaterials=[];const n=[3,5,7,9,11];s=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this.getSeparableBlurMaterial(n[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new G(1/s,1/i),s=Math.round(s/2),i=Math.round(i/2);this.compositeMaterial=this.getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const r=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=r,this.bloomTintColors=[new y(1,1,1),new y(1,1,1),new y(1,1,1),new y(1,1,1),new y(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors;const c=Kt;this.copyUniforms=Ke.clone(c.uniforms),this.blendMaterial=new z({uniforms:this.copyUniforms,vertexShader:c.vertexShader,fragmentShader:c.fragmentShader,blending:ee,depthTest:!1,depthWrite:!1,transparent:!0}),this.enabled=!0,this.needsSwap=!1,this._oldClearColor=new H,this.oldClearAlpha=1,this.basic=new Ne,this.fsQuad=new At(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this.basic.dispose(),this.fsQuad.dispose()}setSize(e,t){let a=Math.round(e/2),o=Math.round(t/2);this.renderTargetBright.setSize(a,o);for(let s=0;s<this.nMips;s++)this.renderTargetsHorizontal[s].setSize(a,o),this.renderTargetsVertical[s].setSize(a,o),this.separableBlurMaterials[s].uniforms.invSize.value=new G(1/a,1/o),a=Math.round(a/2),o=Math.round(o/2)}render(e,t,a,o,s){e.getClearColor(this._oldClearColor),this.oldClearAlpha=e.getClearAlpha();const i=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),s&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this.fsQuad.material=this.basic,this.basic.map=a.texture,e.setRenderTarget(null),e.clear(),this.fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=a.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this.fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this.fsQuad.render(e);let l=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this.fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=l.texture,this.separableBlurMaterials[n].uniforms.direction.value=Ce.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[n]),e.clear(),this.fsQuad.render(e),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=Ce.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[n]),e.clear(),this.fsQuad.render(e),l=this.renderTargetsVertical[n];this.fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this.fsQuad.render(e),this.fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,s&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(a),this.fsQuad.render(e)),e.setClearColor(this._oldClearColor,this.oldClearAlpha),e.autoClear=i}getSeparableBlurMaterial(e){const t=[];for(let a=0;a<e;a++)t.push(.39894*Math.exp(-.5*a*a/(e*e))/e);return new z({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new G(.5,.5)},direction:{value:new G(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}getCompositeMaterial(e){return new z({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}}Ce.BlurDirectionX=new G(1,0);Ce.BlurDirectionY=new G(0,1);const uo={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`
	
		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class po extends Ie{constructor(){super();const e=uo;this.uniforms=Ke.clone(e.uniforms),this.material=new ls({name:e.name,uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader}),this.fsQuad=new At(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,a){this.uniforms.tDiffuse.value=a.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},cs.getTransfer(this._outputColorSpace)===hs&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===us?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ds?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===ps?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Lt?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===ms?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===As&&(this.material.defines.NEUTRAL_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this.fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this.fsQuad.render(e))}dispose(){this.material.dispose(),this.fsQuad.dispose()}}const mo=5041,Ao=32767,go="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";function fo(){const u=atob(go),e=new Uint8Array(u.length);for(let t=0;t<u.length;t++)e[t]=u.charCodeAt(t);return{count:mo,data:new Int16Array(e.buffer)}}const gt=`
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x);
  vec3 p1 = vec3(a0.zw,h.y);
  vec3 p2 = vec3(a1.xy,h.z);
  vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float fbm(vec3 p) {
  float val = 0.0;
  float amp = 0.52;
  for (int i = 0; i < 5; i++) {
    val += amp * snoise(p);
    p *= 2.08;
    amp *= 0.5;
  }
  return val;
}
`;function vo(){return new z({uniforms:{uTime:{value:0},uMassScale:{value:1}},vertexShader:`
      varying vec3 vNormal;
      varying vec3 vObjPos;
      varying vec3 vViewDir;

      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uMassScale;
      varying vec3 vNormal;
      varying vec3 vObjPos;
      varying vec3 vViewDir;

      ${gt}

      void main() {
        vec3 p = vObjPos * 4.0;
        float t = uTime * 0.14;

        // Multi-scale domain-warped convective boiling plasma
        vec3 q = vec3(
          fbm(p + vec3(0.0, t, 0.0)),
          fbm(p + vec3(5.2, -t * 0.8, 1.3)),
          fbm(p + vec3(-2.7, 1.9, t * 0.9))
        );
        float gran = fbm(p * 2.0 + q * 1.75 + vec3(t * 0.35));
        float fineCells = snoise(vObjPos * 28.0 + q * 2.6 - vec3(0.0, t * 1.6, 0.0));
        float filaments = 1.0 - abs(snoise(vObjPos * 10.5 + q * 2.0 + vec3(t * 0.25)));

        // Active mid-latitude sunspot groups with bright surrounding magnetic faculae
        float spotField = snoise(vObjPos * 5.4 + vec3(t * 0.06, 0.0, -t * 0.06));
        float latitudeOffset = (abs(vObjPos.y) - 0.24) * 4.3;
        float latBand = exp(-latitudeOffset * latitudeOffset);
        float spotVal = spotField * latBand;
        float sunspot = smoothstep(0.56, 0.78, spotVal);
        float plage = smoothstep(0.36, 0.56, spotVal) * (1.0 - sunspot);

        float heat = clamp(
          0.52 + gran * 0.42 + fineCells * 0.14 + filaments * filaments * filaments * 0.18 + plage * 0.28 - sunspot * 0.72,
          0.0,
          1.0
        );

        // Temperature shift with solar mass multiplier (cooler M/K red-orange -> G gold -> F/A blue-white)
        vec3 colDeep = mix(vec3(0.55, 0.08, 0.015), vec3(0.86, 0.25, 0.04), clamp(uMassScale * 0.85, 0.0, 1.0));
        vec3 colMid  = mix(vec3(1.00, 0.46, 0.08), vec3(1.06, 0.68, 0.20), clamp(uMassScale * 0.85, 0.0, 1.0));
        vec3 colHot  = mix(vec3(1.38, 1.04, 0.54), vec3(1.52, 1.48, 1.42), smoothstep(0.85, 2.2, uMassScale));

        vec3 color = mix(colDeep, colMid, smoothstep(0.10, 0.56, heat));
        color = mix(color, colHot, smoothstep(0.50, 0.94, heat));

        // Eddington solar limb darkening + fiery chromospheric spicule edge
        float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float limbDark = 0.40 + 0.60 * pow(ndv, 0.50);
        float spicule = 0.75 + 0.45 * snoise(vObjPos * 32.0 + vec3(0.0, t * 2.2, 0.0));
        float chromoRim = pow(1.0 - ndv, 3.2) * 1.05 * spicule;

        color = color * limbDark + vec3(1.22, 0.44, 0.10) * chromoRim;
        gl_FragColor = vec4(color, 1.0);
      }
    `})}function Bo(){return new z({uniforms:{uTime:{value:0},uMassScale:{value:1}},transparent:!0,depthWrite:!1,blending:ee,side:dt,vertexShader:`
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vObjPos;
      void main() {
        vObjPos = normalize(position);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uMassScale;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vObjPos;

      ${gt}

      void main() {
        float rim = clamp(dot(-normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
        float streamer1 = snoise(vObjPos * 4.8 + vec3(uTime * 0.14, -uTime * 0.09, 0.0)) * 0.5 + 0.5;
        float streamer2 = snoise(vObjPos * 11.0 - vec3(uTime * 0.22, uTime * 0.15, 0.0)) * 0.5 + 0.5;
        float glow = pow(rim, 3.5) * (0.62 + 0.42 * streamer1 + 0.22 * streamer2);

        vec3 baseCol = mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.80, 0.54), smoothstep(0.6, 2.0, uMassScale));
        vec3 color = baseCol * glow * 1.5;
        gl_FragColor = vec4(color, glow);
      }
    `})}function wo(){return new z({uniforms:{uTime:{value:0},uPhase:{value:0}},transparent:!0,depthWrite:!1,blending:ee,side:Ee,vertexShader:`
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uPhase;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        // Taper smoothly into photosphere footpoints at both ends of tube (vUv.x = 0 and 1)
        float along = max(0.0, sin(vUv.x * 3.14159265));
        float pulse = 0.55 + 0.45 * sin(vUv.x * 14.0 - uTime * 2.2 + uPhase);
        float ribbon = 0.65 + 0.35 * sin(vUv.y * 12.566 + uTime * 1.4 + vUv.x * 8.0);
        float core = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.6);

        float intensity = pow(along, 1.25) * pulse * ribbon * (0.45 + 0.55 * core);
        vec3 col = mix(vec3(1.18, 0.22, 0.03), vec3(1.55, 0.84, 0.24), intensity);
        gl_FragColor = vec4(col * intensity * 1.48, clamp(intensity * 0.92, 0.0, 1.0));
      }
    `})}function yo(){return new z({uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uBaseRadius:{value:4.6}},transparent:!0,depthWrite:!1,blending:ee,vertexShader:`
      attribute vec3 aDir;
      attribute float aSeed;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uBaseRadius;

      varying float vLife;
      varying float vSeed;

      void main() {
        float life = fract(aSeed + uTime * aSpeed * 0.085);
        vLife = life;
        vSeed = aSeed;

        // Radial expansion from chromosphere out into inner corona / heliosphere
        float dist = uBaseRadius * (1.06 + pow(life, 1.25) * 4.8);
        // Subtle Parker spiral twist around solar rotation axis (Y)
        float twist = life * 0.55;
        float ct = cos(twist);
        float st = sin(twist);
        vec3 dir = vec3(
          aDir.x * ct - aDir.z * st,
          aDir.y * (1.0 - life * 0.22),
          aDir.x * st + aDir.z * ct
        );

        vec3 pos = normalize(dir) * dist;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        float sizeFade = sin(life * 3.14159265);
        gl_PointSize = aSize * uPixelRatio * (0.5 + 0.7 * sizeFade) * (120.0 / max(18.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.0, 9.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,fragmentShader:`
      varying float vLife;
      varying float vSeed;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float glow = exp(-d * d * 4.2);
        float fade = smoothstep(0.0, 0.14, vLife) * (1.0 - smoothstep(0.52, 1.0, vLife));
        vec3 col = mix(vec3(1.0, 0.88, 0.58), vec3(1.0, 0.46, 0.16), vLife);
        float alpha = glow * fade * 0.55;
        gl_FragColor = vec4(col * alpha * 1.4, alpha);
      }
    `})}function Fo(u,e,t,a){return new z({uniforms:{uDayMap:{value:u},uNightMap:{value:e},uRoughnessMap:{value:t},uBumpMap:{value:a},uSunPosition:{value:new y(0,0,0)}},vertexShader:`
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uRoughnessMap;
      uniform sampler2D uBumpMap;
      uniform vec3 uSunPosition;

      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunPosition - vWorldPos);
        vec3 V = normalize(cameraPosition - vWorldPos);

        vec3 dayCol = texture2D(uDayMap, vUv).rgb;
        vec3 nightCol = texture2D(uNightMap, vUv).rgb;
        float rough = texture2D(uRoughnessMap, vUv).r;
        float oceanMask = 1.0 - smoothstep(0.25, 0.65, rough);

        // Screen-space derivative terrain bump relief (land only)
        float h = texture2D(uBumpMap, vUv).r;
        vec3 dPosX = dFdx(vWorldPos);
        vec3 dPosY = dFdy(vWorldPos);
        float dHx = dFdx(h);
        float dHy = dFdy(h);
        vec3 surfGrad = normalize(dPosX * dHx + dPosY * dHy + vec3(1e-6));
        float bumpStrength = (1.0 - oceanMask) * clamp(length(vec2(dHx, dHy)) * 18.0, 0.0, 0.24);
        vec3 bumpedN = normalize(N - surfGrad * bumpStrength);

        float ndlSmooth = dot(N, L);
        float ndlRelief = dot(bumpedN, L);
        float dayMask = smoothstep(-0.14, 0.16, ndlSmooth);
        float diffuse = max(ndlRelief, 0.0);

        // Specular sunlight glint on oceans
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 48.0) * oceanMask * 0.72 * smoothstep(0.0, 0.16, ndlSmooth);

        // Warm atmospheric Rayleigh sunset tint along the terminator
        float terminatorOffset = (ndlSmooth + 0.015) * 7.8;
        float terminator = exp(-terminatorOffset * terminatorOffset);
        vec3 twilight = vec3(0.92, 0.36, 0.15) * terminator * 0.32;

        vec3 litDay = dayCol * (diffuse * 1.2 + 0.032) + vec3(1.0, 0.96, 0.88) * spec + twilight;

        // Night hemisphere golden city lights
        float nightMask = 1.0 - smoothstep(-0.22, 0.06, ndlSmooth);
        vec3 litNight = dayCol * 0.025 + nightCol * nightMask * 1.65;

        // Subtle blue Rayleigh limb lift on sunlit edge
        float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);
        vec3 limb = vec3(0.32, 0.65, 1.0) * fresnel * smoothstep(-0.18, 0.35, ndlSmooth) * 0.48;

        vec3 finalCol = mix(litNight, litDay, dayMask) + limb;
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `})}function Ut(u){const e=!!u.cloudMap;return new z({uniforms:{uTime:{value:0},uSunPosition:{value:new y(0,0,0)},uCloudMap:{value:u.cloudMap??null},uHasMap:{value:e?1:0},uColor:{value:new H(u.colorHex)},uSunsetColor:{value:new H(u.sunsetColorHex??u.colorHex)},uOpacity:{value:u.opacity??.6},uBandStretch:{value:u.bandStretch??2.2},uFlowSpeed:{value:u.flowSpeed??.08},uCoverage:{value:u.coverage??.48}},transparent:!0,depthWrite:!1,vertexShader:`
      varying vec2 vUv;
      varying vec3 vObjPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vObjPos = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uSunPosition;
      uniform sampler2D uCloudMap;
      uniform float uHasMap;
      uniform vec3 uColor;
      uniform vec3 uSunsetColor;
      uniform float uOpacity;
      uniform float uBandStretch;
      uniform float uFlowSpeed;
      uniform float uCoverage;

      varying vec2 vUv;
      varying vec3 vObjPos;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      ${gt}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunPosition - vWorldPos);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float density = 0.0;
        if (uHasMap > 0.5) {
          density = texture2D(uCloudMap, vUv).a;
        } else {
          float t = uTime * uFlowSpeed;
          // Zonal jet shear along latitude + animated 3D wispy mist
          float shear = sin(vObjPos.y * 9.0) * 0.35;
          vec3 p = vec3(
            vObjPos.x * 3.0 + t + shear,
            vObjPos.y * 3.0 * uBandStretch,
            vObjPos.z * 3.0 - t * 0.65
          );
          float warp = fbm(p * 0.85 + vec3(0.0, t * 0.25, 0.0));
          float n = fbm(p * 1.45 + vec3(warp * 1.35, warp * 0.4, -warp * 1.1));
          density = smoothstep(1.0 - uCoverage * 1.35, 0.55, n * 0.5 + 0.5);
        }

        if (density < 0.015) discard;

        float ndl = dot(N, L);
        float dayLit = smoothstep(-0.20, 0.28, ndl);
        float sunsetOffset = (ndl + 0.02) * 6.5;
        float sunsetBand = exp(-sunsetOffset * sunsetOffset);
        float limbMist = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);

        vec3 dayCol = mix(uColor, uSunsetColor, sunsetBand * 0.62);
        vec3 nightCol = uColor * 0.055;
        vec3 finalCol = mix(nightCol, dayCol * (0.45 + 0.72 * max(ndl, 0.0)), dayLit);

        // Soft grazing forward-scatter rim glow in atmospheric mist
        finalCol += uColor * limbMist * smoothstep(-0.15, 0.45, ndl) * 0.26;

        float alpha = density * uOpacity * (0.35 + 0.65 * dayLit + limbMist * 0.25);
        gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.92));
      }
    `})}function bo(u,e,t=.85){return new z({uniforms:{uTime:{value:0},uColorLow:{value:new H(u)},uColorHigh:{value:new H(e)},uIntensity:{value:t}},transparent:!0,depthWrite:!1,blending:ee,side:Ee,vertexShader:`
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        // Gentle magnetic curtain ripple
        float wave = sin(uv.x * 18.84955 + uTime * 1.45) * 0.032 + cos(uv.x * 31.4159 - uTime * 0.95) * 0.018;
        pos.x += normalize(pos.xz).x * wave * uv.y;
        pos.z += normalize(pos.xz).y * wave * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform vec3 uColorLow;
      uniform vec3 uColorHigh;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        // Vertical glowing curtain streaks
        float angle = vUv.x * 6.2831853;
        float rays =
          0.5 + 0.5 * sin(angle * 16.0 + uTime * 1.6) *
          (0.6 + 0.4 * sin(angle * 29.0 - uTime * 2.1 + vUv.y * 2.5));
        float fine = 0.5 + 0.5 * cos(angle * 48.0 + uTime * 3.1);

        // Bright lower edge, ethereal fading upper curtain
        float vertProfile = smoothstep(0.0, 0.22, vUv.y) * pow(1.0 - vUv.y, 1.75);
        float alpha = vertProfile * (0.35 + 0.65 * rays) * (0.65 + 0.35 * fine) * uIntensity;

        vec3 col = mix(uColorLow, uColorHigh, smoothstep(0.15, 0.85, vUv.y));
        gl_FragColor = vec4(col * alpha * 1.5, alpha);
      }
    `})}function Eo(u,e=.8,t){return new z({uniforms:{uColor:{value:new H(u)},uSunsetColor:{value:new H(t??u)},uIntensity:{value:e},uSunPosition:{value:new y(0,0,0)}},transparent:!0,depthWrite:!1,blending:ee,side:dt,vertexShader:`
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform vec3 uColor;
      uniform vec3 uSunsetColor;
      uniform float uIntensity;
      uniform vec3 uSunPosition;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunPosition - vWorldPos);

        float ndl = dot(N, L);
        float rim = pow(clamp(0.74 - dot(N, V), 0.0, 1.0), 3.1);
        float sunLight = smoothstep(-0.34, 0.45, ndl);
        float twilightOffset = (ndl + 0.04) * 5.2;
        float twilight = exp(-twilightOffset * twilightOffset);

        vec3 tint = mix(uColor, uSunsetColor, twilight * 0.52);
        float alpha = rim * (0.14 + 0.86 * sunLight) * uIntensity;

        gl_FragColor = vec4(tint * (1.2 * alpha), alpha);
      }
    `})}function Mo(u,e,t){return new z({uniforms:{uRingMap:{value:u},uSunPosition:{value:new y(0,0,0)},uPlanetPosition:{value:new y(0,0,0)},uPlanetRadius:{value:1},uInnerRadius:{value:e},uOuterRadius:{value:t}},transparent:!0,depthWrite:!1,side:Ee,vertexShader:`
      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,fragmentShader:`
      uniform sampler2D uRingMap;
      uniform vec3 uSunPosition;
      uniform vec3 uPlanetPosition;
      uniform float uPlanetRadius;
      uniform float uInnerRadius;
      uniform float uOuterRadius;

      varying vec3 vLocalPos;
      varying vec3 vWorldPos;

      void main() {
        float r = length(vLocalPos.xy);
        float u = (r - uInnerRadius) / max(0.0001, (uOuterRadius - uInnerRadius));
        if (u < 0.0 || u > 1.0) discard;

        vec4 tex = texture2D(uRingMap, vec2(u, 0.5));
        if (tex.a < 0.01) discard;

        // Analytic ray-sphere intersection from ring fragment toward the Sun
        vec3 toSun = normalize(uSunPosition - vWorldPos);
        vec3 rel = vWorldPos - uPlanetPosition;
        float proj = dot(rel, toSun);
        float shadow = 1.0;

        if (proj < 0.0) {
          float perpDistSq = dot(rel, rel) - proj * proj;
          float perpDist = sqrt(max(0.0, perpDistSq));
          shadow = smoothstep(uPlanetRadius * 0.95, uPlanetRadius * 1.05, perpDist);
        }

        // Ice-crystal Mie forward/back scattering phase boost
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float scatter = 0.88 + 0.26 * pow(max(dot(-toSun, viewDir), 0.0), 2.2);

        vec3 color = tex.rgb * scatter * (0.075 + 0.925 * shadow);
        gl_FragColor = vec4(color, tex.a);
      }
    `})}function So(u,e=.78){return new z({uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uColor:{value:new H(u)},uOpacity:{value:e},uSunPosition:{value:new y(0,0,0)},uPlanetPosition:{value:new y(0,0,0)},uPlanetRadius:{value:1}},transparent:!0,depthWrite:!1,blending:ee,vertexShader:`
      attribute float aRadius;
      attribute float aAngle;
      attribute float aHeight;
      attribute float aSize;
      attribute float aPhase;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uSunPosition;
      uniform vec3 uPlanetPosition;
      uniform float uPlanetRadius;

      varying float vSparkle;
      varying float vShadow;

      void main() {
        // Real Kepler's 3rd Law differential ring rotation (inner particles orbit faster!)
        float omega = 0.42 / pow(max(1.0, aRadius), 1.5);
        float ang = aAngle + uTime * omega;
        vec3 localPos = vec3(cos(ang) * aRadius, aHeight, sin(ang) * aRadius);

        vec4 worldPos = modelMatrix * vec4(localPos, 1.0);
        vec4 mvPosition = viewMatrix * worldPos;

        // Analytic planet shadow test on every sparkling ring ice particle
        vec3 toSun = normalize(uSunPosition - worldPos.xyz);
        vec3 rel = worldPos.xyz - uPlanetPosition;
        float proj = dot(rel, toSun);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perpDist = sqrt(max(0.0, dot(rel, rel) - proj * proj));
          shadow = smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.06, perpDist);
        }

        vShadow = 0.10 + 0.90 * shadow;
        vSparkle = 0.58 + 0.42 * sin(uTime * 3.4 + aPhase);

        gl_PointSize = aSize * uPixelRatio * (46.0 / max(4.5, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 0.9, 6.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,fragmentShader:`
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vSparkle;
      varying float vShadow;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 6.5);
        float alpha = core * uOpacity * vSparkle * vShadow;
        gl_FragColor = vec4(uColor * (1.25 * alpha), alpha);
      }
    `})}function Do(u,e,t=.72){return new z({uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uDirection:{value:new y(0,0,1)},uLength:{value:6},uSpread:{value:.25},uOriginRadius:{value:.25},uColorStart:{value:new H(u)},uColorEnd:{value:new H(e)},uOpacity:{value:t},uActivity:{value:1}},transparent:!0,depthWrite:!1,blending:ee,vertexShader:`
      attribute float aSeed;
      attribute vec2 aOffset;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform vec3 uDirection;
      uniform float uLength;
      uniform float uSpread;
      uniform float uOriginRadius;
      uniform float uActivity;

      varying float vLife;

      void main() {
        float life = fract(aSeed + uTime * aSpeed * 0.42);
        vLife = life;

        vec3 fwd = normalize(uDirection);
        vec3 upRef = abs(fwd.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 right = normalize(cross(upRef, fwd));
        vec3 up = cross(fwd, right);

        // Conical streaming expansion + subtle solar-wind wave curl
        float dist = uOriginRadius * 0.8 + pow(life, 1.12) * uLength;
        float coneR = uOriginRadius * 0.55 + life * uLength * uSpread;
        float flutter = sin(life * 8.0 - uTime * 2.4 + aSeed * 19.0) * 0.08 * uLength * life;

        vec3 pos = fwd * dist + (right * aOffset.x + up * aOffset.y) * coneR + right * flutter;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (0.65 + 0.65 * life) * (88.0 / max(8.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.0, 9.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,fragmentShader:`
      uniform vec3 uColorStart;
      uniform vec3 uColorEnd;
      uniform float uOpacity;
      uniform float uActivity;
      varying float vLife;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float soft = exp(-d * d * 4.4);
        float fade = smoothstep(0.0, 0.10, vLife) * pow(1.0 - vLife, 1.45);
        vec3 col = mix(uColorStart, uColorEnd, vLife);
        float alpha = soft * fade * uOpacity * clamp(uActivity, 0.25, 1.8);
        gl_FragColor = vec4(col * alpha * 1.4, alpha);
      }
    `})}function Po(u,e,t=.42,a=.72){return new z({uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uMaxAlt:{value:t},uColorStart:{value:new H(u)},uColorEnd:{value:new H(e)},uOpacity:{value:a}},transparent:!0,depthWrite:!1,blending:ee,vertexShader:`
      attribute vec3 aOrigin;
      attribute vec3 aTangent;
      attribute float aSeed;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uMaxAlt;

      varying float vLife;

      void main() {
        float life = fract(aSeed + uTime * aSpeed * 0.35);
        vLife = life;

        // Parabolic ballistic umbrella arc: rises radially then fans out & settles
        float arc = 4.0 * life * (1.0 - life);
        float alt = 1.0 + arc * uMaxAlt;
        vec3 pos = normalize(aOrigin + aTangent * (life * 0.28)) * alt;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (48.0 / max(3.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 0.9, 6.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,fragmentShader:`
      uniform vec3 uColorStart;
      uniform vec3 uColorEnd;
      uniform float uOpacity;
      varying float vLife;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float glow = exp(-d * d * 4.5);
        float fade = smoothstep(0.0, 0.16, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));
        vec3 col = mix(uColorStart, uColorEnd, vLife);
        float alpha = glow * fade * uOpacity;
        gl_FragColor = vec4(col * alpha * 1.35, alpha);
      }
    `})}function xo(u=240,e=176,t=224){const a=(e+1)*(t+1),o=new Float32Array(a*3),s=new Float32Array(a*2);let i=0,l=0;for(let h=0;h<=e;h++){const m=h/e,d=u*Math.pow(m,1.78);for(let p=0;p<=t;p++){const A=p/t,f=A*Math.PI*2;o[i++]=Math.cos(f)*d,o[i++]=0,o[i++]=Math.sin(f)*d,s[l++]=m,s[l++]=A}}const n=[],r=t+1;for(let h=0;h<e;h++)for(let m=0;m<t;m++){const d=h*r+m,p=(h+1)*r+m,A=(h+1)*r+(m+1),f=h*r+(m+1);n.push(d,p,f),n.push(p,A,f)}const c=new J;return c.setAttribute("position",new C(o,3)),c.setAttribute("uv",new C(s,2)),c.setIndex(n),c}const Se=12;function To(){const u=Array.from({length:Se},()=>new y),e=new Array(Se).fill(0);return new z({uniforms:{uSourcesPos:{value:u},uSourcesWeight:{value:e},uSourceCount:{value:0},uMaxRadius:{value:240},uHorizon:{value:3},uDepth:{value:36},uBaseY:{value:-3},uTime:{value:0}},transparent:!0,depthWrite:!1,blending:gs,side:Ee,vertexShader:`
      uniform vec3 uSourcesPos[${Se}];
      uniform float uSourcesWeight[${Se}];
      uniform int uSourceCount;
      uniform float uMaxRadius;
      uniform float uHorizon;
      uniform float uDepth;
      uniform float uBaseY;

      varying vec3 vWorldPos;
      varying float vR;
      varying float vU;
      varying float vRedshift;
      varying float vPlanetDepth;
      varying float vRadialNorm;
      varying float vAngle;

      void main() {
        // Mesh is a parametric annulus: uv.x = radial parameter, uv.y = azimuth fraction.
        float u = uv.x;
        float ang = uv.y * 6.2831853;
        // Gently taper inner throat inward as u -> 0 so it flows gracefully rather than ending as a cut pipe
        float throatTaper = mix(0.68, 1.0, smoothstep(0.0, 0.22, u));
        float r = uHorizon * throatTaper + (uMaxRadius - uHorizon) * pow(u, 2.05);
        vec3 c = uSourcesPos[0];
        vec3 wp = vec3(c.x + cos(ang) * r, 0.0, c.z + sin(ang) * r);

        // Smooth regularized Schwarzschild redshift & Flamm-style relativistic funnel curvature
        float rEff = max(r, uHorizon * 1.005);
        float z = sqrt(max(0.0, 1.0 - uHorizon / (rEff + 0.14 * uHorizon)));
        float dSun = uDepth * pow(max(0.0, 1.0 - z), 1.22) * (1.0 + 0.32 * (1.0 - smoothstep(0.0, 0.18, u)));

        // Shallow Newtonian dimples beneath every massive planet
        float phiP = 0.0;
        for (int i = 1; i < ${Se}; i++) {
          if (i >= uSourceCount) break;
          vec2 d = wp.xz - uSourcesPos[i].xz;
          phiP += uSourcesWeight[i] / sqrt(dot(d, d) + 4.8);
        }
        float dP = 6.0 * tanh(phiP * 7.0 / 6.0);

        wp.y = c.y + uBaseY - dSun - dP;

        vWorldPos = wp;
        vR = r;
        vU = u;
        vRedshift = z;
        vPlanetDepth = dP;
        vRadialNorm = r / max(1.0, uMaxRadius);
        vAngle = ang;

        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,fragmentShader:`
      uniform float uTime;
      uniform float uHorizon;

      varying vec3 vWorldPos;
      varying float vR;
      varying float vU;
      varying float vRedshift;
      varying float vPlanetDepth;
      varying float vRadialNorm;
      varying float vAngle;

      // Anti-aliased line that fades out cleanly before becoming sub-pixel (eliminates moire & ring clustering)
      float aaLine(float coord, float width) {
        float w = max(fwidth(coord), 1e-4);
        float d = abs(fract(coord - 0.5) - 0.5) / w;
        float line = 1.0 - smoothstep(width * 0.5, width * 0.5 + 1.0, d);
        return line * (1.0 - smoothstep(0.14, 0.36, w));
      }

      void main() {
        float r = vR;
        float z = vRedshift;
        float edgeFade = 1.0 - smoothstep(0.55, 1.0, vRadialNorm);
        // Hard-zero alpha buffer before u=0.04 so the inner mesh termination edge can never show a cutoff rim
        float bottomFade = smoothstep(0.045, 0.16, vU);
        float innerGlowFade = smoothstep(0.08, 0.20, vU);

        vec3 N = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = abs(dot(N, V));

        // --- Spacetime grid: log-spaced rings + radial geodesics ---
        float lr = log(max(r / uHorizon, 0.25));
        float ringClearance = smoothstep(uHorizon * 1.18, uHorizon * 1.65, r);
        float rings = aaLine(lr * 3.8, 1.0) * ringClearance;
        float spokes = aaLine(vAngle / 6.2831853 * 48.0, 0.9) * smoothstep(0.06, 0.24, vU);
        float grid = max(rings, spokes * 0.72);

        // Gravitational redshift: lines cool silver far away -> dim ember red near the horizon
        vec3 coolLine = vec3(0.44, 0.53, 0.66);
        vec3 emberLine = vec3(0.46, 0.13, 0.06);
        vec3 lineCol = mix(emberLine, coolLine, smoothstep(0.28, 0.92, z));
        float lineA = grid * (0.03 + 0.17 * pow(max(0.0, z), 0.85)) * edgeFade;

        // Faint equipotential contours around planetary dimples
        float pc = aaLine(vPlanetDepth * 1.5, 1.0) * smoothstep(0.2, 1.4, vPlanetDepth);
        lineCol = mix(lineCol, vec3(0.40, 0.58, 0.72), pc * 0.55);
        lineA = max(lineA, pc * 0.16 * edgeFade);

        // --- Event-horizon void: deep dark throat swallowing starlight, dissolving smoothly at bottom ---
        float voidA = (1.0 - smoothstep(0.08, 0.64, z)) * smoothstep(0.02, 0.20, vU);
        float fillA = 0.05 * edgeFade + voidA * 0.93;
        vec3 fillCol = vec3(0.004, 0.005, 0.009);

        float a = fillA + lineA * (1.0 - fillA);
        vec3 col = (fillCol * fillA + lineCol * lineA * (1.0 - fillA)) / max(a, 1e-4);

        // Subtle grazing sheen on the funnel wall to read its 3D curvature (very low intensity)
        float sheen = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.0) * 0.065 * edgeFade * smoothstep(0.18, 0.78, z);
        col += vec3(0.26, 0.34, 0.50) * sheen;
        a = max(a, sheen * 0.55);

        // --- Photon sphere ring at r = 1.65 r_s (sits cleanly on the mid-shoulder, well above the bottom fade) ---
        float prOffset = (r - uHorizon * 1.65) / (uHorizon * 0.11);
        float pr = exp(-prOffset * prOffset) * innerGlowFade;
        float shimmer = 0.80 + 0.20 * sin(vAngle * 5.0 - uTime * 1.6);
        col += vec3(0.95, 0.56, 0.26) * pr * 0.38 * shimmer;
        a = max(a, pr * 0.48);

        // --- Frame-dragging inflow spirals sinking toward the horizon ---
        float spiralCoord = vAngle / 6.2831853 * 3.0 + lr * 1.15 + uTime * 0.12;
        float streak = aaLine(spiralCoord, 1.5) * (1.0 - smoothstep(0.58, 0.96, z)) * smoothstep(0.12, 0.28, vU);
        col += vec3(0.62, 0.34, 0.16) * streak * 0.18;
        a = max(a, streak * 0.13);

        // Dissolve color & alpha cleanly into space well before mesh boundary
        col *= bottomFade;
        a = clamp(a * bottomFade * bottomFade, 0.0, 0.96);
        if (a < 0.005) discard;
        gl_FragColor = vec4(col, a);
      }
    `})}function Qo(){return new z({uniforms:{uTime:{value:0},uPixelRatio:{value:Math.min(window.devicePixelRatio||1,2)},uViewportHeight:{value:window.innerHeight||900}},transparent:!0,depthTest:!1,depthWrite:!1,blending:ee,vertexShader:`
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      attribute float aSpike;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uViewportHeight;

      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSpike;

      void main() {
        vColor = aColor;
        // Subtle atmospheric-free scintillation only on bright stars
        vTwinkle = 0.94 + 0.06 * sin(uTime * 1.15 + aPhase);
        vSpike = aSpike;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        // Perspective-invariant angular point size on infinite sky sphere
        float hScale = clamp(uViewportHeight / 900.0, 0.75, 1.5);
        gl_PointSize = clamp(aSize * uPixelRatio * hScale, 1.25, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,fragmentShader:`
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSpike;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 10.5);
        float halo = exp(-d * d * 2.8) * 0.28;

        // Subtle 4-point diffraction glint strictly on brightest hero stars (Vmag < 1.2)
        float sx = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 3.6);
        float sy = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 3.6);
        float spikes = (sx + sy) * 0.48 * vSpike;

        float intensity = (core + halo + spikes) * vTwinkle;
        gl_FragColor = vec4(vColor * intensity, clamp(intensity, 0.0, 1.0));
      }
    `})}function Co(u){return new z({uniforms:{uMilkyMap:{value:null},uHasMap:{value:0},uExposure:{value:.62},uContrast:{value:1.14}},side:dt,depthTest:!1,depthWrite:!1,transparent:!1,vertexShader:`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform sampler2D uMilkyMap;
      uniform float uHasMap;
      uniform float uExposure;
      uniform float uContrast;
      varying vec3 vDir;

      void main() {
        vec3 bg = vec3(0.005, 0.007, 0.014);
        if (uHasMap < 0.5) {
          gl_FragColor = vec4(bg, 1.0);
          return;
        }

        vec3 d = normalize(vDir);
        // Scene (X, Y, Z) -> J2000 Ecliptic (xEcl, yEcl, zEcl) = (X, -Z, Y)
        vec3 ecl = vec3(d.x, -d.z, d.y);

        // J2000 Ecliptic -> ICRS/J2000 Equatorial (obliquity 23.4392911 deg)
        const float COS_EPS = 0.917482062;
        const float SIN_EPS = 0.397777156;
        vec3 eq = vec3(
          ecl.x,
          ecl.y * COS_EPS - ecl.z * SIN_EPS,
          ecl.y * SIN_EPS + ecl.z * COS_EPS
        );

        // NASA SVS 4851 celestial equirectangular convention: center u=0.5 is RA 0h, RA increases left
        float ra = atan(eq.y, eq.x);
        float dec = asin(clamp(eq.z, -1.0, 1.0));
        float u = fract(0.5 - ra / 6.28318530718);
        float v = clamp(0.5 + dec / 3.14159265359, 0.0005, 0.9995);

        vec3 texCol = texture2D(uMilkyMap, vec2(u, v)).rgb;
        // Restrained exposure & gentle contrast curve keeps Sagittarius galactic core legible behind planets/labels
        vec3 graded = pow(max(texCol, vec3(0.0)), vec3(uContrast)) * uExposure;
        vec3 col = max(bg, graded);
        gl_FragColor = vec4(col, 1.0);
      }
    `})}function Zt(u){let e=u>>>0;return()=>{e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}const $=new Uint8Array(512);(()=>{const u=Zt(421987),e=new Uint8Array(256);for(let t=0;t<256;t++)e[t]=t;for(let t=255;t>0;t--){const a=Math.floor(u()*(t+1)),o=e[t];e[t]=e[a],e[a]=o}for(let t=0;t<512;t++)$[t]=e[t&255]})();function it(u){return u*u*u*(u*(u*6-15)+10)}function w(u,e,t){return u+(e-u)*t}function Q(u,e,t){return u<e?e:u>t?t:u}function P(u,e,t){const a=Q((t-u)/(e-u),0,1);return a*a*(3-2*a)}function fe(u,e,t,a){const o=u&15,s=o<8?e:t,i=o<4?t:o===12||o===14?e:a;return((o&1)===0?s:-s)+((o&2)===0?i:-i)}function xe(u,e,t){const a=Math.floor(u)&255,o=Math.floor(e)&255,s=Math.floor(t)&255,i=u-Math.floor(u),l=e-Math.floor(e),n=t-Math.floor(t),r=it(i),c=it(l),h=it(n),m=$[a]+o,d=$[m]+s,p=$[m+1]+s,A=$[a+1]+o,f=$[A]+s,v=$[A+1]+s;return w(w(w(fe($[d],i,l,n),fe($[f],i-1,l,n),r),w(fe($[p],i,l-1,n),fe($[v],i-1,l-1,n),r),c),w(w(fe($[d+1],i,l,n-1),fe($[f+1],i-1,l,n-1),r),w(fe($[p+1],i,l-1,n-1),fe($[v+1],i-1,l-1,n-1),r),c),h)}function I(u,e,t,a=5,o=2.05,s=.5){let i=0,l=.5,n=1,r=0;for(let c=0;c<a;c++)i+=l*xe(u*n,e*n,t*n),r+=l,n*=o,l*=s;return i/r}function Vt(u,e,t,a=4){let o=0,s=.5,i=1,l=0;for(let n=0;n<a;n++){const r=1-Math.abs(xe(u*i,e*i,t*i));o+=s*r*r,l+=s,i*=2.1,s*=.5}return o/l}function Ue(u,e,t,a){const o=Zt(u),s=[];for(let i=0;i<e;i++){const l=o()*2-1,n=o()*Math.PI*2,r=Math.sqrt(1-l*l),c=t+Math.pow(o(),2.2)*(a-t);s.push({x:r*Math.cos(n),y:l,z:r*Math.sin(n),r:c,depth:.35+o()*.65,brightRays:o()>.72})}return s}function Ve(u,e,t,a){let o=0,s=0;for(let i=0;i<a.length;i++){const l=a[i],n=u-l.x,r=e-l.y,c=t-l.z,h=Math.sqrt(n*n+r*r+c*c);if(h<l.r*2.1){const m=h/l.r;if(m<1){const d=(m*m-1)*l.depth,p=l.r>.14&&m<.25?(.25-m)*1.4*l.depth:0;o+=d*.55+p*.2}else if(m<1.35){const d=(m-1)/.35;o+=Math.sin(d*Math.PI)*.22*l.depth}if(l.brightRays&&m>.9&&m<2.1){const d=(1-(m-.9)/1.2)*.25;s+=d}}}return{height:o,ejecta:s}}function Ye(u,e=!0){const t=new pt(u);return t.wrapS=Xt,t.wrapT=Ze,t.anisotropy=8,t.colorSpace=e?ke:fs,t.needsUpdate=!0,t}function se(u,e,t,a={}){const o=document.createElement("canvas");o.width=u,o.height=e;const s=o.getContext("2d"),i=s.createImageData(u,e),l=i.data;let n,r,c;a.bump&&(n=document.createElement("canvas"),n.width=u,n.height=e,r=n.getContext("2d").createImageData(u,e),c=r.data);let h,m,d;a.roughness&&(h=document.createElement("canvas"),h.width=u,h.height=e,m=h.getContext("2d").createImageData(u,e),d=m.data);let p,A,f;a.night&&(p=document.createElement("canvas"),p.width=u,p.height=e,A=p.getContext("2d").createImageData(u,e),f=A.data);const v=[0,0,0],g=[.5,.85,0];for(let F=0;F<e;F++){const S=(.5-(F+.5)/e)*Math.PI,D=Math.cos(S),Y=Math.sin(S);for(let x=0;x<u;x++){const R=((x+.5)/u-.5)*Math.PI*2,L=D*Math.cos(R),k=Y,X=D*Math.sin(R);g[0]=.5,g[1]=.85,g[2]=0,t(L,k,X,S,R,v,g);const T=(F*u+x)*4;if(l[T]=Q(Math.round(v[0]),0,255),l[T+1]=Q(Math.round(v[1]),0,255),l[T+2]=Q(Math.round(v[2]),0,255),l[T+3]=255,c){const U=Q(Math.round(g[0]*255),0,255);c[T]=U,c[T+1]=U,c[T+2]=U,c[T+3]=255}if(d){const U=Q(Math.round(g[1]*255),0,255);d[T]=U,d[T+1]=U,d[T+2]=U,d[T+3]=255}if(f){const U=Q(g[2],0,1);f[T]=Q(Math.round(U*255),0,255),f[T+1]=Q(Math.round(U*200),0,255),f[T+2]=Q(Math.round(U*115),0,255),f[T+3]=255}}}s.putImageData(i,0,0);const b={map:Ye(o,!0)};return n&&r&&(n.getContext("2d").putImageData(r,0,0),b.bumpMap=Ye(n,!1)),h&&m&&(h.getContext("2d").putImageData(m,0,0),b.roughnessMap=Ye(h,!1)),p&&A&&(p.getContext("2d").putImageData(A,0,0),b.nightMap=Ye(p,!0)),b}const Yt=new Map;function Ot(u){const e=Yt.get(u);if(e)return e;let t;switch(u){case"mercury":{const a=Ue(101,68,.035,.24);t=se(512,256,(o,s,i,l,n,r,c)=>{const h=I(o*3.2,s*3.2,i*3.2,5),m=I(o*2.2+4.1,s*2.2,i*2.2-3.3,4),d=I(o*16,s*16,i*16,3),p=Ve(o,s,i,a),A=Q(.5+h*.32+d*.14+p.height*.48,0,1),f=.44+A*.44+p.ejecta*.42,v=P(-.2,.35,m);r[0]=f*w(192,162,v),r[1]=f*w(178,166,v),r[2]=f*w(164,178,v),c[0]=A},{bump:!0});break}case"venus":{t=se(512,256,(a,o,s,i,l,n,r)=>{const c=I(a*2.4+3.1,o*2.4,s*2.4,4),h=Math.sin(l*2+Math.abs(i)*4.5+c*3.2)*.5+.5,m=Math.sin(i*12+c*4.2)*.5+.5,d=I(a*4.6+c*1.5,o*8.5,s*4.6-c*1.5,5),p=Q(.34+m*.24+h*.2+d*.34,0,1);n[0]=w(176,248,p),n[1]=w(132,218,p),n[2]=w(74,158,p),r[0]=p},{bump:!0});break}case"earth":{t=se(1024,512,(r,c,h,m,d,p,A)=>{const f=Math.abs(m)/(Math.PI*.5),v=I(r*1.6+1.2,c*1.6-.7,h*1.6+2.1,3),g=I(r*1.6-2.3,c*1.6+1.9,h*1.6-1.1,3),b=I(r*2.1+v*.65,c*2.1+g*.65,h*2.1+v*.5,6),F=I(r*9.5-g*1.1,c*9.5+v*1.1,h*9.5,4)*.14,E=xe(r*26,c*26,h*26)*.035,S=b+F+E,D=Vt(r*8,c*8,h*8,5),Y=I(r*4.2+5.2,c*4.2,h*4.2-3.4,4),x=.04,N=P(.76,.89,f+S*.14);if(N>.55)p[0]=w(225,246,N),p[1]=w(234,250,N),p[2]=w(244,255,N),A[0]=.58,A[1]=.72,A[2]=0;else if(S<x){const R=Q((x-S)/.52,0,1),L=Math.pow(1-R,3.2);p[0]=w(11,32,L),p[1]=w(34,108,L),p[2]=w(82,162,L),A[0]=.45,A[1]=.18,A[2]=0}else{const R=Q((S-x)/.55,0,1),L=R*D,k=P(-.15,.35,Y)*(1-P(.15,.55,Math.abs(f-.32)));let X=w(42,152,k),T=w(96,138,k),U=w(48,86,k);const me=P(.42,.8,k);X=w(X,198,me),T=w(T,168,me),U=w(U,118,me);const le=P(.32,.68,L+R*.4);X=w(X,118,le),T=w(T,112,le),U=w(U,106,le);const Be=P(.66,.85,L+R*.45+f*.28);X=w(X,238,Be),T=w(T,242,Be),U=w(U,248,Be),p[0]=X,p[1]=T,p[2]=U,A[0]=Q(.5+R*.3+L*.25,0,1),A[1]=.88;const we=P(.28,0,R),Ae=1-P(.18,.65,Math.abs(f-.35)),Me=I(r*24+9.1,c*24,h*24-4.2,3),ge=xe(r*68,c*68,h*68),O=P(.22,.55,Me)*P(.15,.68,ge)*(.45+we*.75)*Ae;A[2]=Q(O*1.4,0,1)}},{bump:!0,roughness:!0,night:!0});const a=1024,o=512,s=document.createElement("canvas");s.width=a,s.height=o;const i=s.getContext("2d"),l=i.createImageData(a,o),n=l.data;for(let r=0;r<o;r++){const c=(.5-(r+.5)/o)*Math.PI,h=Math.cos(c),m=Math.sin(c);for(let d=0;d<a;d++){const p=((d+.5)/a-.5)*Math.PI*2,A=h*Math.cos(p),f=m,v=h*Math.sin(p),g=I(A*2.8+4.4,f*2.8,v*2.8-2.1,3),b=I(A*4.5+g*1.25,f*6,v*4.5-g*1.25,5),F=P(.06,.44,b),E=(r*a+d)*4;n[E]=248,n[E+1]=250,n[E+2]=255,n[E+3]=Math.round(F*220)}}i.putImageData(l,0,0),t.cloudsMap=Ye(s,!0);break}case"mars":{const a=Ue(404,46,.038,.18);t=se(512,256,(o,s,i,l,n,r,c)=>{const h=Math.abs(l)/(Math.PI*.5),m=I(o*3.2+2.1,s*3.2,i*3.2,5),d=P(.08,.52,I(o*2.4+4.3,s*2.4,i*2.4,4)),p=P(-.08,.32,I(o*2.1-1.5,s*2.1,i*2.1+2.4,4)),A=Ve(o,s,i,a),f=Math.abs(l+.14)*9.5+Math.max(0,Math.abs(n-.4)-.55)*3.8,v=P(.4,0,f),g=Math.hypot((l-.32)/.16,(n+2.15)/.18),b=P(1,.08,g),F=P(.83,.92,h+m*.085);let E=w(214,118,p)+d*22+m*24-v*58+b*26,S=w(110,62,p)+d*16+m*18-v*38+b*14,D=w(68,44,p)+d*10+m*12-v*24+b*8;E=w(E,244,F),S=w(S,240,F),D=w(D,238,F),r[0]=E,r[1]=S,r[2]=D,c[0]=Q(.48+m*.24+A.height*.42-v*.4+b*.32,0,1)},{bump:!0});break}case"jupiter":{t=se(1024,512,(a,o,s,i,l,n)=>{const r=I(a*4.6,o*11.5,s*4.6,5),c=I(a*13+r*1.35,o*24,s*13-r*1.35,4),h=i+r*.12+c*.032,m=Math.sin(h*16),d=Math.cos(h*28+.7)*.52,p=Math.sin(h*8-.4)*.42,A=Q(.5+(m*.46+d*.3+p*.24),0,1);let f=w(152,242,A),v=w(98,222,A),g=w(66,188,A);const b=Math.exp(-Math.pow((i-.1)*9.5,2)),F=P(.18,.52,c)*b;f=w(f,134,F*.55),v=w(v,148,F*.42),g=w(g,166,F*.65);const E=P(.66,.96,Math.abs(i)/(Math.PI*.5));f=w(f,108,E*.72),v=w(v,118,E*.68),g=w(g,136,E*.6);const S=(i+.38)/.125;let D=l-.6;D>Math.PI&&(D-=Math.PI*2),D<-Math.PI&&(D+=Math.PI*2);const Y=D/.24,x=Math.sqrt(S*S+Y*Y);if(x<1.3){const k=(1.3-x)*4.4,X=xe(Math.cos(k)*2.8+a*9,o*9,Math.sin(k)*2.8+s*9),T=Math.sin(x*10.5)*.12,U=P(1.18,.2,x);f=w(f,214+X*20+T*35,U*.92),v=w(v,84+X*16+T*22,U*.92),g=w(g,50+X*10,U*.92)}const N=(i+.56)/.055;let R=l+1.1;R>Math.PI&&(R-=Math.PI*2);const L=Math.hypot(N,R/.1);if(L<1.1){const k=P(1,.25,L);f=w(f,245,k*.75),v=w(v,232,k*.75),g=w(g,216,k*.75)}n[0]=f+c*15,n[1]=v+c*12,n[2]=g+c*9});break}case"saturn":{t=se(512,256,(a,o,s,i,l,n)=>{const r=I(a*3.2,o*9,s*3.2,4),c=i+r*.042,h=.5+Math.sin(c*18)*.24+Math.cos(c*32)*.13+Math.sin(c*7.5)*.18,m=Q(h,0,1);let d=w(194,245,m),p=w(168,226,m),A=w(118,174,m);const f=Math.abs(i)/(Math.PI*.5),v=i>0?Math.cos(l*6)*.032:0,g=P(.74,.93,f+v),b=P(.78,.84,f+v)*(1-P(.84,.9,f+v));d=w(d,126,g*.65)-b*22,p=w(p,148,g*.55)-b*10,A=w(A,152,g*.42)+b*12,n[0]=d,n[1]=p,n[2]=A});break}case"uranus":{t=se(512,256,(a,o,s,i,l,n)=>{const r=I(a*2.5,o*6,s*2.5,3),c=Math.sin(i*10)*.06+r*.06,h=P(.45,.95,Math.abs(i)/(Math.PI*.5))*.14,m=Q(.5+c+h,0,1);n[0]=w(118,178,m),n[1]=w(206,236,m),n[2]=w(220,242,m)});break}case"neptune":{t=se(512,256,(a,o,s,i,l,n)=>{const r=I(a*4.2,o*9.5,s*4.2,4),c=Math.sin((i+r*.08)*14)*.28+.5,h=P(.28,.54,I(a*7.8+3.2,o*20,s*7.8,4));let m=w(28,68,c),d=w(66,134,c),p=w(182,248,c);m=w(m,206,h*.62),d=w(d,228,h*.62),p=w(p,255,h*.62);const A=(i+.34)/.13,f=(l+.8)/.22,v=P(1,.18,Math.sqrt(A*A+f*f)),g=P(.95,.2,Math.hypot((i+.44)/.06,(l+.68)/.12));m=w(m,18,v*.78),d=w(d,38,v*.78),p=w(p,126,v*.78),m=w(m,232,g*.75),d=w(d,242,g*.75),p=w(p,255,g*.75),n[0]=m,n[1]=d,n[2]=p});break}case"pluto":{const a=Ue(909,25,.05,.16);t=se(512,256,(o,s,i,l,n,r,c)=>{const h=I(o*3.5,s*3.5,i*3.5,5),m=Ve(o,s,i,a),d=P(.1,.55,-Math.abs(l+.1)+.45+h*.35),p=(n-.25)/.42,A=(l-.12)/.36,f=Math.hypot(p,A-Math.sqrt(Math.abs(p))*.35),v=P(.85,.45,f);let g=w(206,118,d*.65)+h*18,b=w(182,74,d*.65)+h*14,F=w(156,62,d*.65)+h*12;g=w(g,240,v),b=w(b,232,v),F=w(F,220,v),r[0]=g,r[1]=b,r[2]=F,c[0]=Q(.5+h*.2+m.height*.35-v*.15,0,1)},{bump:!0});break}case"moon":{const a=Ue(1969,65,.035,.22);t=se(512,256,(o,s,i,l,n,r,c)=>{const h=I(o*2.4,s*2.4,i*2.4,5),m=P(.05,.35,-h),d=I(o*14,s*14,i*14,3),p=Ve(o,s,i,a),A=Q(w(.76,.34,m)+d*.08+p.ejecta*.32+p.height*.14,.18,.98);r[0]=A*212,r[1]=A*210,r[2]=A*206,c[0]=Q(.5+h*.2+p.height*.48+d*.1,0,1)},{bump:!0});break}case"io":{t=se(256,128,(a,o,s,i,l,n)=>{const r=I(a*4.5,o*4.5,s*4.5,4),c=P(.28,.55,I(a*6.5-2.1,o*6.5,s*6.5+1.4,3)),h=P(.4,.56,Math.abs(xe(a*9,o*9,s*9))),m=Q(.5+r*.72,0,1);let d=w(218,248,m),p=w(124,228,m),A=w(34,88,m);d=w(d,242,c*.45),p=w(p,238,c*.45),A=w(A,212,c*.45),d=w(d,48,h*.85),p=w(p,32,h*.85),A=w(A,24,h*.85),n[0]=d,n[1]=p,n[2]=A});break}case"europa":{t=se(256,128,(a,o,s,i,l,n,r)=>{const c=I(a*3,o*3,s*3,4),h=P(.78,.96,Vt(a*7.2,o*7.2,s*7.2,4));n[0]=w(228+c*16,142,h*.82),n[1]=w(222+c*15,92,h*.82),n[2]=w(210+c*14,68,h*.82),r[0]=Q(.62-h*.36,0,1)},{bump:!0});break}case"titan":{t=se(256,128,(a,o,s,i,l,n)=>{const r=I(a*2.5,o*5,s*2.5,3),c=P(.6,.95,Math.abs(i)/(Math.PI*.5));n[0]=w(234+r*14,186,c*.45),n[1]=w(168+r*12,126,c*.45),n[2]=w(74+r*8,58,c*.45)});break}default:{const a=u.split("").reduce((i,l)=>i*31+l.charCodeAt(0),17),o=Ue(a,32,.05,.2),s=u.startsWith("custom_")&&a%2===0;t=se(256,128,(i,l,n,r,c,h,m)=>{const d=I(i*3.5+a%7,l*3.5,n*3.5,4),p=Ve(i,l,n,o);if(s){const A=Math.sin((r+d*.2)*14)*.5+.5;h[0]=w(168,224,A),h[1]=w(92,138,A),h[2]=w(78,104,A)}else{const A=Q(.45+d*.35+p.height*.35,.12,.92);h[0]=A*176,h[1]=A*168,h[2]=A*158}m[0]=Q(.5+p.height*.45+d*.2,0,1)},{bump:!0});break}}return Yt.set(u,t),t}function Io(u){const a=document.createElement("canvas");a.width=1024,a.height=8;const o=a.getContext("2d"),s=o.createImageData(1024,8),i=s.data;for(let n=0;n<1024;n++){const r=n/1023;let c=225,h=205,m=170,d=0;if(u==="saturn"){const p=Math.sin(r*210)*.08+Math.sin(r*530+1.3)*.05+Math.cos(r*95)*.07;if(r<.08)d=P(0,.08,r)*.14,c=165,h=148,m=128;else if(r<.25)d=.22+p*.5,c=178,h=160,m=136;else if(r<.61){const A=P(.24,.29,r)*P(.625,.59,r);d=Q((.86+p)*A,.1,.96),c=236+p*45,h=216+p*40,m=180+p*35}else if(r<.68)d=.035,c=95,h=88,m=80;else if(r<.92){const A=Math.abs(r-.855)<.011?.08:1,f=P(.675,.7,r)*P(.93,.9,r);d=Q((.64+p*.8)*f*A,.02,.82),c=214+p*35,h=198+p*30,m=172+p*28}else r>.955&&r<.975&&(d=.34,c=228,h=215,m=195)}else{const p=[.18,.34,.48,.63,.88];for(const A of p){const f=A===.88?.032:.015,v=Math.abs(r-A);v<f&&(d=Math.max(d,(1-v/f)*(A===.88?.42:.22)))}c=165,h=218,m=232}for(let p=0;p<8;p++){const A=(p*1024+n)*4;i[A]=Q(Math.round(c),0,255),i[A+1]=Q(Math.round(h),0,255),i[A+2]=Q(Math.round(m),0,255),i[A+3]=Q(Math.round(Q(d,0,1)*255),0,255)}}o.putImageData(s,0,0);const l=new pt(a);return l.wrapS=Ze,l.wrapT=Ze,l.colorSpace=ke,l.needsUpdate=!0,l}function zt(u="rgba(255, 246, 214, 1)",e="rgba(255, 178, 72, 0.42)",t="rgba(255, 110, 20, 0)",a){const s=document.createElement("canvas");s.width=256,s.height=256;const i=s.getContext("2d"),l=256/2,n=i.createRadialGradient(l,l,0,l,l,l);n.addColorStop(0,u),n.addColorStop(.18,u),n.addColorStop(.42,e),a&&n.addColorStop(.74,a),n.addColorStop(1,t),i.fillStyle=n,i.fillRect(0,0,256,256);const r=new pt(s);return r.colorSpace=ke,r.needsUpdate=!0,r}const kt={observatory:{labelZh:"观星美学",labelEn:"Observatory",descZh:"底层 100% 真实 AU 物理积分，视觉半径采用平滑幂律压缩，兼顾全景美感与精细天体观测。"},true_orbit:{labelZh:"真实轨道",labelEn:"True Orbit",descZh:"1:1 严格线性天文单位 (AU) 轨道距离，直观感受内太阳系拥挤与外太阳系的广袤虚空。"},true_size:{labelZh:"真实尺寸",labelEn:"True Size",descZh:"所有天体严格按真实物理半径比例呈现（太阳直径 = 109 倍地球直径），直观对比行星体量。"}};function Oe(u,e){return u<=1e-9?0:e==="true_orbit"?u*34:e==="true_size"?14.5*(u/(u+.04))+16.5*Math.pow(u,.54)+4.8*Math.log(1+2*u):16*Math.pow(u,.52)+4.5*Math.log(1+2.2*u)}function ve(u,e,t=new y){const a=Math.hypot(u.x,u.y,u.z);if(a<1e-10)return t.set(0,0,0);const s=Oe(a,e)/a;return t.set(u.x*s,u.y*s,u.z*s)}function qe(u,e){if(e==="true_size")return u.category==="comet"?.06:Math.max(.035,u.radiusKm/6371*.1);const t=e==="true_orbit"?.62:1;if(u.id==="sun")return 4.6*t;if(u.category==="comet")return .24*t;if(u.category==="moon")return q.clamp(.18+Math.pow(u.radiusKm/2634,.55)*.18,.16,.36)*t;if(u.category==="custom")return q.clamp(.32+Math.pow(u.radiusKm/6371,.42)*.55,.3,1.95)*t;const a=u.radiusKm/6371;return q.clamp(.9*Math.pow(a,.42),.42,2.52)*t}function nt(u,e,t,a=new y){const o=u.relPos,s=Math.hypot(o.x,o.y,o.z);if(s<1e-12)return a.set(0,0,0);const i=qe(e,t),l=e.hasRings&&e.ringOuterRatio?i*e.ringOuterRatio:i;let n;t==="true_size"?n=l+.35+Math.pow(s/.00257,.72)*.85:n=l+.95+Math.pow(s/.00257,.65)*1.45;const r=n/s;return a.set(o.x*r,o.y*r,o.z*r)}function Wo(u,e){const t=qe(u,e);return u.id==="sun"?Math.max(20,t*4.6):u.hasRings?Math.max(4.5,t*6.2):u.category==="comet"?Math.max(4.5,t*14):u.category==="moon"?Math.max(1.2,t*5.2):Math.max(1.4,t*4.4)}class Ro{constructor(e,t,a,o){B(this,"container");B(this,"labelLayer");B(this,"physics");B(this,"renderer");B(this,"scene");B(this,"camera");B(this,"controls");B(this,"composer");B(this,"bloomPass");B(this,"options",{scaleMode:"observatory",showOrbits:!0,showTrails:!0,showLabels:!0,showGravityWell:!1,showEclipticGrid:!1,showBelts:!0,showEffects:!0,showVectors:!1,showKeplerArea:!1,showBarycenter:!1,cameraMode:"free"});B(this,"visuals",new Map);B(this,"sunLight");B(this,"skyGroup");B(this,"starMaterial");B(this,"milkyWayMat");B(this,"skyTexLoader",new vs);B(this,"gravityWellMesh");B(this,"gravityWellMat");B(this,"eclipticGridGroup");B(this,"barycenterGroup");B(this,"barycenterLinkLine");B(this,"barycenterLabelEl");B(this,"keplerSweepGroup");B(this,"asteroidBeltMesh");B(this,"kuiperBeltMesh");B(this,"asteroidSeeds",[]);B(this,"kuiperSeeds",[]);B(this,"dummyMatrix",new Bs);B(this,"focusedBodyId","sun");B(this,"prevFocusPos",new y);B(this,"hasPrevFocus",!1);B(this,"camTransition",{active:!1,elapsed:0,duration:1.15,startPos:new y,endPos:new y,startTarget:new y,endTarget:new y});B(this,"raycaster",new ws);B(this,"pointerDownPos",new G);B(this,"onBodySelectCallback");B(this,"unitSphereGeo",new We(1,64,48));B(this,"lowSphereGeo",new We(1,32,24));B(this,"hitSphereGeo",new We(1,16,12));B(this,"tmpV1",new y);B(this,"tmpV2",new y);B(this,"tmpV3",new y);B(this,"sunScenePos",new y);B(this,"elapsedRealTime",0);B(this,"handlePointerDown",e=>{this.pointerDownPos.set(e.clientX,e.clientY),this.camTransition.active&&(this.camTransition.active=!1)});B(this,"handlePointerUp",e=>{if(Math.hypot(e.clientX-this.pointerDownPos.x,e.clientY-this.pointerDownPos.y)>5)return;const a=this.renderer.domElement.getBoundingClientRect(),o=new G((e.clientX-a.left)/a.width*2-1,-((e.clientY-a.top)/a.height)*2+1);this.raycaster.setFromCamera(o,this.camera);const s=[];for(const l of this.visuals.values())s.push(l.hitMesh);const i=this.raycaster.intersectObjects(s,!1);if(i.length>0){const l=i[0].object.userData.bodyId;l&&(this.focusBody(l),this.onBodySelectCallback(l))}});B(this,"handleResize",()=>{const e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight;this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.renderer.setSize(e,t),this.composer.setSize(e,t),this.bloomPass.setSize(e,t),this.starMaterial.uniforms.uPixelRatio.value=Math.min(window.devicePixelRatio||1,2),this.starMaterial.uniforms.uViewportHeight.value=t});this.container=e,this.labelLayer=t,this.physics=a,this.onBodySelectCallback=o;const s=e.clientWidth||window.innerWidth,i=e.clientHeight||window.innerHeight;this.renderer=new ys({antialias:!0,powerPreference:"high-performance",alpha:!1}),this.renderer.setSize(s,i),this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2)),this.renderer.toneMapping=Lt,this.renderer.toneMappingExposure=1.08,this.renderer.outputColorSpace=ke,e.appendChild(this.renderer.domElement),this.scene=new Fs,this.scene.background=new H(132106),this.camera=new bs(46,s/i,.04,18e3),this.camera.position.set(0,56,108),this.controls=new Xs(this.camera,this.renderer.domElement),this.controls.enableDamping=!0,this.controls.dampingFactor=.065,this.controls.rotateSpeed=.72,this.controls.zoomSpeed=1.05,this.controls.panSpeed=.75,this.controls.minDistance=.45,this.controls.maxDistance=4200,this.composer=new lo(this.renderer),this.composer.addPass(new co(this.scene,this.camera)),this.bloomPass=new Ce(new G(s,i),.58,.52,.76),this.composer.addPass(this.bloomPass),this.composer.addPass(new po),this.sunLight=new Es(16774628,2.78,0,0),this.scene.add(this.sunLight);const l=new Ms(2504024,.35);this.scene.add(l),this.skyGroup=new he,this.scene.add(this.skyGroup),this.milkyWayMat=Co();const n=new Z(new We(5e3,64,40),this.milkyWayMat);n.frustumCulled=!1,n.renderOrder=-100,this.skyGroup.add(n),this.loadSkyTexture("./assets/milkyway_2020_4k.jpg"),this.starMaterial=Qo(),this.buildStarfield(),this.gravityWellMat=To();const r=xo(240,176,224);this.gravityWellMesh=new Z(r,this.gravityWellMat),this.gravityWellMesh.frustumCulled=!1,this.gravityWellMesh.renderOrder=-1,this.gravityWellMesh.visible=this.options.showGravityWell,this.scene.add(this.gravityWellMesh),this.eclipticGridGroup=new he,this.eclipticGridGroup.visible=this.options.showEclipticGrid,this.scene.add(this.eclipticGridGroup),this.rebuildEclipticGrid(),this.barycenterGroup=this.buildBarycenterMarker(),this.barycenterGroup.visible=this.options.showBarycenter,this.scene.add(this.barycenterGroup);const c=new J().setFromPoints([new y,new y]),h=new Fe({color:5825023,transparent:!0,opacity:.78,depthTest:!1,depthWrite:!1});this.barycenterLinkLine=new be(c,h),this.barycenterLinkLine.renderOrder=29,this.barycenterLinkLine.frustumCulled=!1,this.barycenterLinkLine.visible=this.options.showBarycenter,this.scene.add(this.barycenterLinkLine),this.barycenterLabelEl=document.createElement("div"),this.barycenterLabelEl.className="body-label body-label--ssb",this.barycenterLabelEl.innerHTML='<span class="body-label__dot" style="background:#58e1ff"></span><span class="body-label__name">SSB 太阳系质心</span>',this.barycenterLabelEl.style.opacity="0",this.labelLayer.appendChild(this.barycenterLabelEl),this.keplerSweepGroup=new he,this.scene.add(this.keplerSweepGroup),this.buildBelts(),this.syncBodiesWithPhysics(),window.addEventListener("resize",this.handleResize),this.renderer.domElement.addEventListener("pointerdown",this.handlePointerDown),this.renderer.domElement.addEventListener("pointerup",this.handlePointerUp)}loadSkyTexture(e){const t=new URL(e,window.location.href).toString();this.skyTexLoader.load(t,a=>{a.colorSpace=ke,a.wrapS=Xt,a.wrapT=Ze,a.generateMipmaps=!1,a.minFilter=wt,a.magFilter=wt,a.needsUpdate=!0;const o=this.milkyWayMat.uniforms.uMilkyMap.value;this.milkyWayMat.uniforms.uMilkyMap.value=a,this.milkyWayMat.uniforms.uHasMap.value=1,o&&o!==a&&o.dispose()},void 0,a=>{console.warn("Failed to load Milky Way backdrop texture:",t,a)})}bvToRgb(e){if(e===null||!Number.isFinite(e))return[.98,.98,.96];const t=q.clamp(e,-.4,2),o=4600*(1/(.92*t+1.7)+1/(.92*t+.62))/100;let s,i,l;o<=66?(s=255,i=99.4708025861*Math.log(Math.max(1,o))-161.1195681661,l=o<=19?0:138.5177312231*Math.log(Math.max(1,o-10))-305.0447927307):(s=329.698727446*Math.pow(o-60,-.1332047592),i=288.1221695283*Math.pow(o-60,-.0755148492),l=255);const n=q.clamp(s/255,0,1),r=q.clamp(i/255,0,1),c=q.clamp(l/255,0,1);return[q.lerp(1,n,.72),q.lerp(1,r,.72),q.lerp(1,c,.72)]}buildStarfield(){const{count:e,data:t}=fo(),a=new Float32Array(e*3),o=new Float32Array(e*3),s=new Float32Array(e),i=new Float32Array(e),l=new Float32Array(e),n=4e3;for(let h=0;h<e;h++){const m=h*5;let d=t[m]/32767,p=t[m+1]/32767,A=t[m+2]/32767;const f=Math.hypot(d,p,A)||1;d/=f,p/=f,A/=f;const v=t[m+3]/1e3,g=t[m+4],b=g===Ao?null:g/1e3;a[h*3]=d*n,a[h*3+1]=p*n,a[h*3+2]=A*n;const F=q.clamp((6.15-v)/7.6,0,1),E=.24+Math.pow(F,2.05)*1.45+(v<.6?(.6-v)*.35:0),S=1.45+Math.pow(F,2.25)*7.6,[D,Y,x]=this.bvToRgb(b);o[h*3]=D*E,o[h*3+1]=Y*E,o[h*3+2]=x*E,s[h]=S,i[h]=h*1.6180339%W,l[h]=v<1.25?q.clamp((1.25-v)/2.2,.15,1):0}const r=new J;r.setAttribute("position",new C(a,3)),r.setAttribute("aColor",new C(o,3)),r.setAttribute("aSize",new C(s,1)),r.setAttribute("aPhase",new C(i,1)),r.setAttribute("aSpike",new C(l,1));const c=new Re(r,this.starMaterial);c.frustumCulled=!1,c.renderOrder=-99,this.skyGroup.add(c)}buildBelts(){let e=20261208;const t=()=>(e=e*1664525+1013904223>>>0,e/4294967296),a=2400,o=new Ss(.105,0),s=new tt({color:14274498,emissive:3879723,emissiveIntensity:.55,roughness:.86,metalness:.08});this.asteroidBeltMesh=new yt(o,s,a),this.asteroidBeltMesh.instanceMatrix.setUsage(Ft),this.asteroidBeltMesh.frustumCulled=!1;const i=new H;for(let c=0;c<a;c++){const h=2.15+t()*1.13,m=t()*.14,d=(t()-.5)*14*ne,p=t()*W,A=t()*W,f=W/(365.25*Math.pow(h,1.5)),v=.4+Math.pow(t(),2.6)*2.1;this.asteroidSeeds.push({a:h,e:m,inc:d,Omega:p,angle0:A,omegaSpeed:f,scale:v,rotX:t()*W,rotY:t()*W,rotZ:t()*W});const g=.55+t()*.45;i.setRGB(g*.78,g*.72,g*.65),this.asteroidBeltMesh.setColorAt(c,i)}this.asteroidBeltMesh.instanceColor&&(this.asteroidBeltMesh.instanceColor.needsUpdate=!0),this.scene.add(this.asteroidBeltMesh);const l=1500,n=new Ds(.17,0),r=new tt({color:12112108,emissive:2241096,emissiveIntensity:.62,roughness:.8,metalness:.06});this.kuiperBeltMesh=new yt(n,r,l),this.kuiperBeltMesh.instanceMatrix.setUsage(Ft),this.kuiperBeltMesh.frustumCulled=!1;for(let c=0;c<l;c++){const h=31.5+t()*16.5,m=t()*.18,d=(t()-.5)*22*ne,p=t()*W,A=t()*W,f=W/(365.25*Math.pow(h,1.5)),v=.55+Math.pow(t(),2.2)*2.4;this.kuiperSeeds.push({a:h,e:m,inc:d,Omega:p,angle0:A,omegaSpeed:f,scale:v,rotX:t()*W,rotY:t()*W,rotZ:t()*W});const g=.55+t()*.45;i.setRGB(g*.68,g*.78,g*.92),this.kuiperBeltMesh.setColorAt(c,i)}this.kuiperBeltMesh.instanceColor&&(this.kuiperBeltMesh.instanceColor.needsUpdate=!0),this.scene.add(this.kuiperBeltMesh)}updateBelts(e){const t=this.options.showBelts;if(this.asteroidBeltMesh.visible=t,this.kuiperBeltMesh.visible=t,!t)return;const a=e-2451545,o=this.options.scaleMode,s=o==="true_size"?.35:o==="true_orbit"?1.5:1,i=(l,n)=>{for(let r=0;r<n.length;r++){const c=n[r],h=c.angle0+c.omegaSpeed*a,m=c.a*(1-c.e*c.e)/(1+c.e*Math.cos(h)),d=m*Math.cos(h),p=-m*Math.sin(h),A=p*Math.sin(c.inc),f=p*Math.cos(c.inc),v=Math.cos(c.Omega),g=Math.sin(c.Omega),b=d*v-f*g,F=d*g+f*v;ve({x:b,y:A,z:F},o,this.tmpV1),this.dummyMatrix.position.copy(this.tmpV1),this.dummyMatrix.rotation.set(c.rotX+a*.02,c.rotY+a*.03,c.rotZ);const E=c.scale*s;this.dummyMatrix.scale.set(E,E*.78,E*.9),this.dummyMatrix.updateMatrix(),l.setMatrixAt(r,this.dummyMatrix.matrix)}l.instanceMatrix.needsUpdate=!0};i(this.asteroidBeltMesh,this.asteroidSeeds),i(this.kuiperBeltMesh,this.kuiperSeeds)}rebuildEclipticGrid(){for(;this.eclipticGridGroup.children.length>0;){const i=this.eclipticGridGroup.children[0];this.eclipticGridGroup.remove(i),i.geometry&&i.geometry.dispose()}const e=this.options.scaleMode,t=[.5,1,2,5,10,20,30,40],a=new Fe({color:3822714,transparent:!0,opacity:.24,depthWrite:!1}),o=new Fe({color:16103779,transparent:!0,opacity:.35,depthWrite:!1}),s=Oe(42,e);for(const i of t){const l=Oe(i,e),n=[],r=128;for(let h=0;h<=r;h++){const m=h/r*W;n.push(new y(Math.cos(m)*l,0,Math.sin(m)*l))}const c=new J().setFromPoints(n);this.eclipticGridGroup.add(new be(c,i===1?o:a))}for(let i=0;i<12;i++){const l=i/12*W,n=[new y(Math.cos(l)*Oe(.35,e),0,Math.sin(l)*Oe(.35,e)),new y(Math.cos(l)*s,0,Math.sin(l)*s)],r=new J().setFromPoints(n);this.eclipticGridGroup.add(new be(r,i===0?o:a))}}buildBarycenterMarker(){const e=new he,t=new Fe({color:5825023,transparent:!0,opacity:.95,depthTest:!1,depthWrite:!1}),a=new Fe({color:5825023,transparent:!0,opacity:.52,depthTest:!1,depthWrite:!1}),o=5.6,s=[new y(-o,0,0),new y(o,0,0),new y(0,-o,0),new y(0,o,0),new y(0,0,-o),new y(0,0,o)],i=new Ps(new J().setFromPoints(s),t);i.renderOrder=30,e.add(i);const l=[],n=[];for(let m=0;m<=64;m++){const d=m/64*W;l.push(new y(Math.cos(d)*1.8,0,Math.sin(d)*1.8)),n.push(new y(Math.cos(d)*3.6,0,Math.sin(d)*3.6))}const r=new be(new J().setFromPoints(l),t);r.renderOrder=30;const c=new be(new J().setFromPoints(n),a);c.renderOrder=30,e.add(r,c);const h=new Z(new We(.36,14,14),new Ne({color:10286335,depthTest:!1,depthWrite:!1}));return h.renderOrder=31,e.add(h),e}syncBodiesWithPhysics(){const e=new Set(this.physics.bodies.map(t=>t.spec.id));for(const[t,a]of Array.from(this.visuals.entries()))e.has(t)||(this.disposeBodyVisual(a),this.visuals.delete(t));for(const t of this.physics.bodies)if(!this.visuals.has(t.spec.id)){const a=this.createBodyVisual(t);this.visuals.set(t.spec.id,a)}}disposeBodyVisual(e){this.scene.remove(e.root),e.orbitLine&&this.scene.remove(e.orbitLine),this.scene.remove(e.trailLine),e.velArrow&&this.scene.remove(e.velArrow),e.accArrow&&this.scene.remove(e.accArrow),e.labelEl.remove()}createBodyVisual(e){const t=e.spec,a=this.options.scaleMode,o=qe(t,a),s=new he,i=new he;i.rotation.z=t.obliquityDeg*ne,s.add(i);let l,n,r,c,h,m,d,p,A,f,v,g,b,F,E;const S=new he,D=[],Y=[];let x,N,R,L;if(t.id==="sun"){n=vo(),l=new Z(this.unitSphereGeo,n),i.add(l),c=Bo(),r=new Z(this.unitSphereGeo,c),r.scale.setScalar(1.25),s.add(r);const O=zt("rgba(255, 248, 224, 0.90)","rgba(255, 172, 68, 0.34)","rgba(255, 90, 16, 0.0)","rgba(255, 130, 40, 0.08)"),ae=new bt({map:O,transparent:!0,blending:ee,depthWrite:!1});h=new Et(ae),h.scale.setScalar(o*5.6),s.add(h);const re=[{lon:.4,lat:.28,span:.42,arch:1.24,tilt:.3},{lon:2.1,lat:-.22,span:.36,arch:1.2,tilt:-.4},{lon:3.9,lat:.18,span:.48,arch:1.28,tilt:.2},{lon:5.2,lat:-.32,span:.38,arch:1.22,tilt:-.25}],ue=new he;re.forEach((M,ce)=>{const oe=($e,ft,et)=>new y(et*Math.cos($e)*Math.cos(ft),et*Math.sin($e),et*Math.cos($e)*Math.sin(ft)),ye=oe(M.lat-M.span*.25,M.lon-M.span*.5,.98),jt=oe(M.lat+M.tilt*.22,M.lon-M.span*.2,M.arch),qt=oe(M.lat+M.tilt*.25,M.lon+M.span*.2,M.arch*1.02),Jt=oe(M.lat+M.span*.25,M.lon+M.span*.5,.98),_t=new xs(ye,jt,qt,Jt),$t=new Ts(_t,36,.032,10,!1),_e=wo();_e.uniforms.uPhase.value=ce*1.7,D.push(_e),ue.add(new Z($t,_e))}),i.add(ue),ue.userData.isFx=!0;const _=this.createSolarWindPoints(650);x=_.material,x.uniforms.uBaseRadius.value=o,D.push(x),S.add(_)}else if(t.id==="earth"){const O=Ot("earth");f=Fo(O.map,O.nightMap,O.roughnessMap,O.bumpMap),l=new Z(this.unitSphereGeo,f),i.add(l),d=Ut({cloudMap:O.cloudsMap,colorHex:"#f6f9ff",sunsetColorHex:"#ff9662",opacity:.86}),m=new Z(this.unitSphereGeo,d),m.scale.setScalar(1.018),m.userData.isFx=!0,i.add(m);const ae=this.createPolarAuroras("#3ef5a8","#8a6cff",.78);ae.userData.isFx=!0,ae.traverse(re=>{re.material instanceof z&&D.push(re.material)}),i.add(ae)}else{const O=Ot(t.id),ae=t.category==="moon"||t.category==="comet",re=new tt({map:O.map,bumpMap:O.bumpMap,bumpScale:t.id==="mercury"||t.id==="moon"||t.id==="mars"?.048:.022,roughness:t.category==="planet"&&(t.id==="jupiter"||t.id==="saturn"||t.id==="uranus"||t.id==="neptune")?.72:.88,metalness:.04});l=new Z(ae?this.lowSphereGeo:this.unitSphereGeo,re),t.category==="comet"&&l.scale.set(1.35,.82,.92),i.add(l);const _={venus:{scale:1.028,color:"#fae0a8",sunset:"#e68c42",opacity:.48,band:2.6,speed:.22,cov:.62},mars:{scale:1.024,color:"#ebad88",sunset:"#cc6034",opacity:.26,band:1.8,speed:.12,cov:.38},jupiter:{scale:1.016,color:"#f4dcc0",sunset:"#d47c4a",opacity:.3,band:4.8,speed:.18,cov:.44},saturn:{scale:1.018,color:"#f4e2b8",sunset:"#d9a45b",opacity:.26,band:4.2,speed:.14,cov:.4},uranus:{scale:1.022,color:"#b4f4fa",sunset:"#5eb8d8",opacity:.34,band:3,speed:.12,cov:.48},neptune:{scale:1.022,color:"#d4ecff",sunset:"#5a8dff",opacity:.42,band:5.4,speed:.3,cov:.34},titan:{scale:1.046,color:"#f5be6b",sunset:"#d46b28",opacity:.54,band:2.1,speed:.1,cov:.68}}[t.id];if(_&&(d=Ut({colorHex:_.color,sunsetColorHex:_.sunset,opacity:_.opacity,bandStretch:_.band,flowSpeed:_.speed,coverage:_.cov}),m=new Z(this.lowSphereGeo,d),m.scale.setScalar(_.scale),m.userData.isFx=!0,i.add(m)),t.id==="mercury"){const M=this.createStreamPoints(220,"#ffd47a","#ff8e3c",.38);L=M.material,L.uniforms.uSpread.value=.18,D.push(L),S.add(M)}else if(t.id==="mars"){const M=this.createSurfacePlumePoints(160,"#f0aa78","#b85a32",.11,.36,!1);M.userData.isFx=!0,D.push(M.material),i.add(M)}else if(t.id==="jupiter"){const M=this.createPolarAuroras("#54e8ff","#9c6bff",.72);M.userData.isFx=!0,M.traverse(oe=>{oe.material instanceof z&&D.push(oe.material)}),i.add(M);const ce=this.createRingParticlePoints(420,1.28,1.82,"#d8b68c",.28,!1);ce.userData.isFx=!0,Y.push(ce.material),D.push(ce.material),i.add(ce)}else if(t.id==="neptune"){const M=this.createRingParticlePoints(240,1.55,1.92,"#7cb4ff",.34,!1);M.userData.isFx=!0,Y.push(M.material),D.push(M.material),i.add(M)}else if(t.id==="pluto"){const M=this.createSurfacePlumePoints(110,"#c2e4ff","#78a8e8",.18,.38,!1);M.userData.isFx=!0,D.push(M.material),i.add(M)}else if(t.id==="io"){const M=this.createSurfacePlumePoints(240,"#fff27a","#ff6426",.38,.88,!0);M.userData.isFx=!0,D.push(M.material),i.add(M)}}if(t.atmosphereColorHex){const O={earth:"#ff8e52",venus:"#f29a4b",mars:"#c95c32",titan:"#d46224",pluto:"#a6d6ff"};A=Eo(t.atmosphereColorHex,t.atmosphereIntensity??.7,O[t.id]),p=new Z(this.lowSphereGeo,A),p.scale.setScalar(t.id==="titan"?1.095:1.072),i.add(p)}if(t.hasRings&&t.ringInnerRatio&&t.ringOuterRatio){const O=t.id==="uranus"?"uranus":"saturn",ae=Io(O),re=new Mt(t.ringInnerRatio,t.ringOuterRatio,128,1);g=Mo(ae,t.ringInnerRatio,t.ringOuterRatio),v=new Z(re,g),v.rotation.x=Math.PI/2,i.add(v);const ue=O==="saturn"?1400:380,_=O==="saturn"?"#fff3d6":"#b8eeff",M=this.createRingParticlePoints(ue,t.ringInnerRatio*1.04,t.ringOuterRatio*.97,_,O==="saturn"?.78:.56,O==="saturn");if(M.userData.isFx=!0,Y.push(M.material),D.push(M.material),i.add(M),O==="saturn"){const ce=new Mt(t.ringOuterRatio*1.02,t.ringOuterRatio*1.38,96,1),oe=new z({transparent:!0,depthWrite:!1,blending:ee,side:Ee,vertexShader:`
            varying vec3 vPos;
            void main() {
              vPos = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,fragmentShader:`
            varying vec3 vPos;
            void main() {
              float r = length(vPos.xy);
              float t = clamp((r - 2.43) / 0.85, 0.0, 1.0);
              // sin(pi) can round below zero at the outer edge and poison the bloom buffer.
              float band = max(0.0, sin(t * 3.14159265));
              float alpha = pow(band, 1.8) * 0.14;
              gl_FragColor = vec4(vec3(0.68, 0.86, 1.0) * alpha * 1.2, alpha);
            }
          `}),ye=new Z(ce,oe);ye.rotation.x=Math.PI/2,ye.userData.isFx=!0,i.add(ye)}}if(t.category==="comet"){const O=zt("rgba(220, 253, 255, 0.95)","rgba(105, 224, 255, 0.38)","rgba(55, 160, 255, 0.0)","rgba(65, 190, 255, 0.08)");h=new Et(new bt({map:O,transparent:!0,blending:ee,depthWrite:!1})),h.scale.setScalar(o*7.8),s.add(h),b=new he;const ae=(_,M,ce)=>{const oe=new Qs(ce,1,28,1,!0);oe.translate(0,-.5,0),oe.rotateX(-Math.PI/2);const ye=new z({uniforms:{uColor:{value:new H(_)},uOpacity:{value:M}},transparent:!0,depthWrite:!1,blending:ee,side:Ee,vertexShader:`
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vUv = uv;
              vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
              vNormal = normalize(normalMatrix * normal);
              vViewDir = normalize(-mvPos.xyz);
              gl_Position = projectionMatrix * mvPos;
            }
          `,fragmentShader:`
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              // Soft volumetric Fresnel feathering removes sharp geometric cone silhouettes
              float edgeSoft = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.25);
              float along = pow(clamp(vUv.y, 0.0, 1.0), 1.95) * (1.0 - smoothstep(0.90, 1.0, vUv.y));
              float alpha = along * edgeSoft * uOpacity;
              gl_FragColor = vec4(uColor * (1.25 * alpha), alpha);
            }
          `});return new Z(oe,ye)};F=ae("#6be8ff",.42,.085),E=ae("#ffe2b0",.3,.2),b.add(F),b.add(E),s.add(b);const re=this.createStreamPoints(360,"#d8feff","#38c8ff",.85);N=re.material,N.uniforms.uSpread.value=.075,D.push(N),S.add(re);const ue=this.createStreamPoints(300,"#fff3d6","#f2a44c",.65);R=ue.material,R.uniforms.uSpread.value=.22,D.push(R),S.add(ue)}s.add(S);const k=new Z(this.hitSphereGeo,new Ne({visible:!1}));k.userData.bodyId=t.id,k.scale.setScalar(Math.max(1.35,2.2/Math.max(o,.25))),s.add(k),i.scale.setScalar(o),r&&r.scale.setScalar(o*1.24),this.scene.add(s);let X;t.elements&&(X=this.createOrbitLine(t),this.scene.add(X));const T=600,U=new Float32Array(T*3),me=new Float32Array(T*3),le=new J;le.setAttribute("position",new C(U,3)),le.setAttribute("color",new C(me,3)),le.setDrawRange(0,0);const Be=new Fe({vertexColors:!0,transparent:!0,opacity:.85,blending:ee,depthWrite:!1}),we=new be(le,Be);we.frustumCulled=!1,this.scene.add(we);let Ae,Me;t.category!=="moon"&&t.id!=="sun"&&(Ae=new St(new y(1,0,0),new y,4,5562879,.9,.5),Me=new St(new y(1,0,0),new y,4,16229440,.9,.5),Ae.visible=!1,Me.visible=!1,this.scene.add(Ae),this.scene.add(Me));const ge=document.createElement("button");return ge.className=`body-label body-label--${t.category}`,ge.type="button",ge.innerHTML=`<span class="body-label__dot" style="background:${t.colorHex}"></span><span class="body-label__name">${t.nameZh}</span>`,ge.addEventListener("click",O=>{O.stopPropagation(),this.focusBody(t.id),this.onBodySelectCallback(t.id)}),this.labelLayer.appendChild(ge),{id:t.id,root:s,tiltGroup:i,mesh:l,hitMesh:k,cloudsMesh:m,cloudMat:d,atmosphereMesh:p,atmosphereMat:A,earthMat:f,ringMesh:v,ringMat:g,sunMat:n,coronaMesh:r,coronaMat:c,glowSprite:h,cometTailGroup:b,ionTailMesh:F,dustTailMesh:E,fxGroup:S,fxShaderMats:D,ringParticleMats:Y,solarWindMat:x,ionStreamMat:N,dustStreamMat:R,sodiumTailMat:L,orbitLine:X,trailLine:we,trailPositions:U,trailColors:me,velArrow:Ae,accArrow:Me,labelEl:ge,baseRadius:o}}createSolarWindPoints(e){const t=new Float32Array(e*3),a=new Float32Array(e*3),o=new Float32Array(e),s=new Float32Array(e),i=new Float32Array(e);let l=314159;const n=()=>(l=l*1664525+1013904223>>>0,l/4294967296);for(let h=0;h<e;h++){const m=(n()*2-1)*.85,d=n()*W,p=Math.sqrt(Math.max(0,1-m*m));a[h*3]=p*Math.cos(d),a[h*3+1]=m,a[h*3+2]=p*Math.sin(d),o[h]=n(),s[h]=.65+n()*.9,i[h]=1.6+Math.pow(n(),1.8)*3.4}const r=new J;r.setAttribute("position",new C(t,3)),r.setAttribute("aDir",new C(a,3)),r.setAttribute("aSeed",new C(o,1)),r.setAttribute("aSpeed",new C(s,1)),r.setAttribute("aSize",new C(i,1));const c=new Re(r,yo());return c.frustumCulled=!1,c}createPolarAuroras(e,t,a){const o=new he,s=new Dt(.42,.35,.14,72,1,!0),i=new Dt(.35,.42,.14,72,1,!0),l=bo(e,t,a),n=new Z(s,l);n.position.y=.935;const r=new Z(i,l);return r.position.y=-.935,o.add(n,r),o}createRingParticlePoints(e,t,a,o,s,i){const l=new Float32Array(e*3),n=new Float32Array(e),r=new Float32Array(e),c=new Float32Array(e),h=new Float32Array(e),m=new Float32Array(e);let d=884213+e;const p=()=>(d=d*1664525+1013904223>>>0,d/4294967296);for(let v=0;v<e;v++){let g=p();i&&g>.6&&g<.68&&(g=g<.64?.28+p()*.3:.69+p()*.24),n[v]=t+g*(a-t),r[v]=p()*W,c[v]=(p()-.5)*.022,h[v]=1.2+Math.pow(p(),2.2)*3,m[v]=p()*W}const A=new J;A.setAttribute("position",new C(l,3)),A.setAttribute("aRadius",new C(n,1)),A.setAttribute("aAngle",new C(r,1)),A.setAttribute("aHeight",new C(c,1)),A.setAttribute("aSize",new C(h,1)),A.setAttribute("aPhase",new C(m,1));const f=new Re(A,So(o,s));return f.frustumCulled=!1,f}createStreamPoints(e,t,a,o){const s=new Float32Array(e*3),i=new Float32Array(e),l=new Float32Array(e*2),n=new Float32Array(e),r=new Float32Array(e);let c=551293+e;const h=()=>(c=c*1664525+1013904223>>>0,c/4294967296);for(let p=0;p<e;p++){const A=h()*W,f=Math.sqrt(h());i[p]=h(),l[p*2]=Math.cos(A)*f,l[p*2+1]=Math.sin(A)*f,n[p]=.65+h()*.95,r[p]=1.4+Math.pow(h(),1.9)*3.2}const m=new J;m.setAttribute("position",new C(s,3)),m.setAttribute("aSeed",new C(i,1)),m.setAttribute("aOffset",new C(l,2)),m.setAttribute("aSpeed",new C(n,1)),m.setAttribute("aSize",new C(r,1));const d=new Re(m,Do(t,a,o));return d.frustumCulled=!1,d}createSurfacePlumePoints(e,t,a,o,s,i){const l=new Float32Array(e*3),n=new Float32Array(e*3),r=new Float32Array(e*3),c=new Float32Array(e),h=new Float32Array(e),m=new Float32Array(e);let d=77319+e;const p=()=>(d=d*1664525+1013904223>>>0,d/4294967296),A=[new y(.82,-.32,.48).normalize(),new y(-.74,.22,.64).normalize(),new y(.18,.88,-.44).normalize(),new y(-.35,-.58,-.73).normalize(),new y(.55,.12,-.82).normalize()],f=new y,v=new y;for(let F=0;F<e;F++){if(i){const x=A[F%A.length];f.copy(x).add(new y((p()-.5)*.08,(p()-.5)*.08,(p()-.5)*.08)).normalize()}else{const x=p()*2-1,N=p()*W,R=Math.sqrt(Math.max(0,1-x*x));f.set(R*Math.cos(N),x,R*Math.sin(N))}const E=Math.abs(f.y)<.9?new y(0,1,0):new y(1,0,0),S=new y().crossVectors(E,f).normalize(),D=new y().crossVectors(f,S).normalize(),Y=p()*W;v.copy(S).multiplyScalar(Math.cos(Y)).addScaledVector(D,Math.sin(Y)),n[F*3]=f.x,n[F*3+1]=f.y,n[F*3+2]=f.z,r[F*3]=v.x,r[F*3+1]=v.y,r[F*3+2]=v.z,c[F]=p(),h[F]=.55+p()*.85,m[F]=1.4+p()*2.6}const g=new J;g.setAttribute("position",new C(l,3)),g.setAttribute("aOrigin",new C(n,3)),g.setAttribute("aTangent",new C(r,3)),g.setAttribute("aSeed",new C(c,1)),g.setAttribute("aSpeed",new C(h,1)),g.setAttribute("aSize",new C(m,1));const b=new Re(g,Po(t,a,o,s));return b.frustumCulled=!1,b}createOrbitLine(e){const t=new J,a=e.category==="comet",o=e.category==="moon",s=new Fe({color:new H(e.orbitColorHex),transparent:!0,opacity:o?.24:a?.36:.26,depthWrite:!1}),i=new be(t,s);return i.frustumCulled=!1,this.updateOrbitGeometry(i,e),i}updateOrbitGeometry(e,t){const a=Ht(t,this.physics.julianDate);if(!a)return;const o=t.category==="comet"?320:t.category==="moon"?96:220,s=ks(a,o),i=this.options.scaleMode;let l;if(t.category==="moon"&&t.parentId){const n=this.physics.bodyMap.get(t.parentId);if(n){const r={relPos:{x:0,y:0,z:0}};l=s.map(c=>(r.relPos=c,nt(r,n.spec,i,new y)))}else l=s.map(r=>new y(r.x,r.y,r.z))}else l=s.map(n=>ve(n,i,new y));e.geometry.dispose(),e.geometry=new J().setFromPoints(l)}refreshEpochOrbits(){for(const e of this.physics.bodies){const t=this.visuals.get(e.spec.id);t!=null&&t.orbitLine&&this.updateOrbitGeometry(t.orbitLine,e.spec)}}setScaleMode(e){if(this.options.scaleMode!==e){this.options.scaleMode=e;for(const t of this.physics.bodies){const a=this.visuals.get(t.spec.id);if(!a)continue;const o=qe(t.spec,e);a.baseRadius=o,a.tiltGroup.scale.setScalar(o),a.hitMesh.scale.setScalar(Math.max(1.35,2.2/Math.max(o,.25))),a.coronaMesh&&a.coronaMesh.scale.setScalar(o*1.25),a.solarWindMat&&(a.solarWindMat.uniforms.uBaseRadius.value=o),a.glowSprite&&a.glowSprite.scale.setScalar(t.spec.id==="sun"?o*5.6:o*7.8),a.orbitLine&&this.updateOrbitGeometry(a.orbitLine,t.spec)}this.rebuildEclipticGrid(),this.focusBody(this.focusedBodyId)}}focusBody(e,t=!1){const a=this.physics.bodyMap.get(e),o=this.visuals.get(e);if(!a||!o)return;this.focusedBodyId=e,this.updateBodyTransforms(0);const s=o.root.position.clone(),i=Wo(a.spec,this.options.scaleMode);let l;if(e==="sun"&&this.options.scaleMode==="observatory")l=s.clone().add(new y(0,56,108));else if(e==="sun"&&this.options.scaleMode==="true_orbit")l=s.clone().add(new y(0,145,265));else if(this.options.cameraMode==="top_down")l=s.clone().add(new y(0,i*2.2,.01));else{const n=this.sunScenePos.clone().sub(s);n.lengthSq()<.01&&n.set(.4,.2,1),n.normalize();const r=new y().crossVectors(new y(0,1,0),n).normalize(),c=n.multiplyScalar(.58).add(r.multiplyScalar(.76)).add(new y(0,.38,0)).normalize();l=s.clone().add(c.multiplyScalar(i))}if(t){this.camera.position.copy(l),this.controls.target.copy(s),this.camTransition.active=!1,this.prevFocusPos.copy(s),this.hasPrevFocus=!0;return}this.camTransition.active=!0,this.camTransition.elapsed=0,this.camTransition.duration=1.1,this.camTransition.startPos.copy(this.camera.position),this.camTransition.endPos.copy(l),this.camTransition.startTarget.copy(this.controls.target),this.camTransition.endTarget.copy(s),this.prevFocusPos.copy(s),this.hasPrevFocus=!0}resetOverview(){this.focusedBodyId="sun",this.focusBody("sun",!1)}setCameraMode(e){if(this.options.cameraMode=e,e==="top_down"){const t=this.visuals.get(this.focusedBodyId),a=t?t.root.position.clone():new y,o=Math.max(25,this.camera.position.distanceTo(a));this.camTransition.active=!0,this.camTransition.elapsed=0,this.camTransition.duration=.9,this.camTransition.startPos.copy(this.camera.position),this.camTransition.endPos.copy(a).add(new y(0,o,.01)),this.camTransition.startTarget.copy(this.controls.target),this.camTransition.endTarget.copy(a)}}render(e){this.elapsedRealTime+=e,this.syncBodiesWithPhysics(),this.starMaterial.uniforms.uTime.value=this.elapsedRealTime,this.gravityWellMat.uniforms.uTime.value=this.elapsedRealTime,this.updateBodyTransforms(e),this.updateBelts(this.physics.julianDate),this.updateGravityWell(),this.updateKeplerSweepVisuals();const t=this.physics.getBarycenterAU();if(ve(t,this.options.scaleMode,this.barycenterGroup.position),this.eclipticGridGroup.visible=this.options.showEclipticGrid,this.barycenterGroup.visible=this.options.showBarycenter,this.barycenterLinkLine.visible=this.options.showBarycenter,this.options.showBarycenter){const a=this.visuals.get("sun"),o=a?a.baseRadius:4.6,s=Math.max(.85,o/4.6);this.barycenterGroup.scale.setScalar(s),this.barycenterGroup.rotation.y=this.elapsedRealTime*.4;const i=this.barycenterLinkLine.geometry.attributes.position;i.setXYZ(0,this.sunScenePos.x,this.sunScenePos.y,this.sunScenePos.z),i.setXYZ(1,this.barycenterGroup.position.x,this.barycenterGroup.position.y,this.barycenterGroup.position.z),i.needsUpdate=!0}this.updateCamera(e),this.controls.update(),this.skyGroup.position.copy(this.camera.position),this.composer.render(),this.updateLabels()}updateBodyTransforms(e){const t=this.options.scaleMode,a=this.physics.bodyMap.get("sun");a&&(ve(a.pos,t,this.sunScenePos),this.sunLight.position.copy(this.sunScenePos));for(const o of this.physics.bodies){if(o.spec.category==="moon")continue;const s=this.visuals.get(o.spec.id);if(!s)continue;ve(o.pos,t,s.root.position),s.mesh.rotation.y=o.rotationAngle,s.cloudsMesh&&(s.cloudsMesh.rotation.y=o.rotationAngle*1.14+this.elapsedRealTime*.015);const i=this.options.showEffects;s.fxGroup.visible=i;for(const l of s.tiltGroup.children)l.userData.isFx&&(l.visible=i);s.cloudMat&&(s.cloudMat.uniforms.uTime.value=this.elapsedRealTime,s.cloudMat.uniforms.uSunPosition.value.copy(this.sunScenePos));for(const l of s.fxShaderMats)l.uniforms.uTime&&(l.uniforms.uTime.value=this.elapsedRealTime);for(const l of s.ringParticleMats)l.uniforms.uSunPosition.value.copy(this.sunScenePos),l.uniforms.uPlanetPosition.value.copy(s.root.position),l.uniforms.uPlanetRadius.value=s.baseRadius;if(s.sunMat){s.sunMat.uniforms.uTime.value=this.elapsedRealTime,s.sunMat.uniforms.uMassScale.value=this.physics.solarMassMultiplier;const l=Math.pow(this.physics.solarMassMultiplier,.22);s.tiltGroup.scale.setScalar(s.baseRadius*l),s.coronaMesh&&s.coronaMesh.scale.setScalar(s.baseRadius*1.25*l),s.solarWindMat&&(s.solarWindMat.uniforms.uBaseRadius.value=s.baseRadius*l),s.coronaMat&&(s.coronaMat.uniforms.uTime.value=this.elapsedRealTime,s.coronaMat.uniforms.uMassScale.value=this.physics.solarMassMultiplier)}if(s.sodiumTailMat&&(this.tmpV1.copy(s.root.position).sub(this.sunScenePos).normalize(),s.sodiumTailMat.uniforms.uDirection.value.copy(this.tmpV1),s.sodiumTailMat.uniforms.uOriginRadius.value=s.baseRadius,s.sodiumTailMat.uniforms.uLength.value=s.baseRadius*4.8),s.earthMat&&s.earthMat.uniforms.uSunPosition.value.copy(this.sunScenePos),s.atmosphereMat&&s.atmosphereMat.uniforms.uSunPosition.value.copy(this.sunScenePos),s.ringMat&&(s.ringMat.uniforms.uSunPosition.value.copy(this.sunScenePos),s.ringMat.uniforms.uPlanetPosition.value.copy(s.root.position),s.ringMat.uniforms.uPlanetRadius.value=s.baseRadius),s.cometTailGroup&&s.ionTailMesh&&s.dustTailMesh){const l=Math.max(.35,o.telemetry.distanceAU),n=q.clamp(2.8/Math.pow(l,1.15),.14,3.6),r=(2.8+n*6.8)*(t==="true_orbit"?1.8:1);this.tmpV1.copy(s.root.position).sub(this.sunScenePos).normalize(),this.tmpV2.set(-o.vel.x,-o.vel.y,-o.vel.z),this.tmpV2.lengthSq()>1e-12?this.tmpV2.normalize():this.tmpV2.copy(this.tmpV1),this.tmpV3.copy(this.tmpV1).multiplyScalar(.76).addScaledVector(this.tmpV2,.24).normalize(),s.ionTailMesh.lookAt(s.root.position.clone().add(this.tmpV1)),s.ionTailMesh.scale.set(1+n*.45,1+n*.45,r),s.dustTailMesh.lookAt(s.root.position.clone().add(this.tmpV3)),s.dustTailMesh.scale.set(1.2+n*.65,1.2+n*.65,r*.74),s.ionStreamMat&&(s.ionStreamMat.uniforms.uDirection.value.copy(this.tmpV1),s.ionStreamMat.uniforms.uLength.value=r*1.12,s.ionStreamMat.uniforms.uOriginRadius.value=s.baseRadius,s.ionStreamMat.uniforms.uActivity.value=n),s.dustStreamMat&&(s.dustStreamMat.uniforms.uDirection.value.copy(this.tmpV3),s.dustStreamMat.uniforms.uLength.value=r*.85,s.dustStreamMat.uniforms.uOriginRadius.value=s.baseRadius,s.dustStreamMat.uniforms.uActivity.value=n),s.glowSprite&&s.glowSprite.scale.setScalar(s.baseRadius*(4.6+n*4.4))}if(s.orbitLine){const l=Math.abs(this.physics.solarMassMultiplier-1)>.02;s.orbitLine.visible=this.options.showOrbits&&!l;const n=s.orbitLine.material,r=this.focusedBodyId===o.spec.id;n.opacity=r?.68:o.spec.category==="comet"?.34:.22}if(this.updateTrail(o,s,t),s.velArrow&&s.accArrow){const l=this.options.showVectors;if(s.velArrow.visible=l,s.accArrow.visible=l,l){const n=Math.hypot(o.vel.x,o.vel.y,o.vel.z);if(n>1e-10){this.tmpV1.set(o.vel.x/n,o.vel.y/n,o.vel.z/n);const c=q.clamp(Math.sqrt(o.telemetry.speedKms)*1.35,2.2,11.5);s.velArrow.position.copy(s.root.position),s.velArrow.setDirection(this.tmpV1),s.velArrow.setLength(c,Math.min(1.2,c*.22),.45)}const r=Math.hypot(o.acc.x,o.acc.y,o.acc.z);if(r>1e-12){this.tmpV2.set(o.acc.x/r,o.acc.y/r,o.acc.z/r);const c=q.clamp(Math.pow(o.telemetry.accelMs2*1e3,.35)*2.2,1.8,10.5);s.accArrow.position.copy(s.root.position),s.accArrow.setDirection(this.tmpV2),s.accArrow.setLength(c,Math.min(1.2,c*.22),.45)}}}}for(const o of this.physics.bodies){if(o.spec.category!=="moon"||!o.spec.parentId)continue;const s=this.visuals.get(o.spec.id),i=this.physics.bodyMap.get(o.spec.parentId),l=this.visuals.get(o.spec.parentId);if(!s||!i||!l)continue;nt(o,i.spec,t,this.tmpV1),s.root.position.copy(l.root.position).add(this.tmpV1),o.spec.id==="moon"||o.spec.parentId==="jupiter"?s.mesh.rotation.y=Math.atan2(-this.tmpV1.z,this.tmpV1.x)+Math.PI:s.mesh.rotation.y=o.rotationAngle,s.atmosphereMat&&s.atmosphereMat.uniforms.uSunPosition.value.copy(this.sunScenePos);const n=this.options.showEffects;s.fxGroup.visible=n;for(const c of s.tiltGroup.children)c.userData.isFx&&(c.visible=n);s.cloudMat&&(s.cloudMat.uniforms.uTime.value=this.elapsedRealTime,s.cloudMat.uniforms.uSunPosition.value.copy(this.sunScenePos));for(const c of s.fxShaderMats)c.uniforms.uTime&&(c.uniforms.uTime.value=this.elapsedRealTime);if(s.orbitLine){s.orbitLine.position.copy(l.root.position);const c=this.camera.position.distanceTo(l.root.position);s.orbitLine.visible=this.options.showOrbits&&c<45}const r=this.camera.position.distanceTo(l.root.position);s.trailLine.visible=this.options.showTrails&&r<42,s.trailLine.visible&&this.updateMoonTrail(o,i.spec,l.root.position,s,t)}}updateTrail(e,t,a){const o=this.options.showTrails&&e.trail.length>1;if(t.trailLine.visible=o,!o)return;const s=e.trail,i=Math.min(s.length,600),l=new H(e.spec.orbitColorHex);for(let r=0;r<i;r++){const c=s[s.length-i+r];ve(c,a,this.tmpV1),t.trailPositions[r*3]=this.tmpV1.x,t.trailPositions[r*3+1]=this.tmpV1.y,t.trailPositions[r*3+2]=this.tmpV1.z;const h=Math.pow(r/Math.max(1,i-1),1.85);t.trailColors[r*3]=l.r*h,t.trailColors[r*3+1]=l.g*h,t.trailColors[r*3+2]=l.b*h}const n=t.trailLine.geometry;n.setDrawRange(0,i),n.attributes.position.needsUpdate=!0,n.attributes.color.needsUpdate=!0}updateMoonTrail(e,t,a,o,s){const i=e.trail,l=Math.min(i.length,600);if(l<2){o.trailLine.geometry.setDrawRange(0,0);return}const n=new H(e.spec.orbitColorHex),r={relPos:{x:0,y:0,z:0}};for(let h=0;h<l;h++){r.relPos=i[i.length-l+h],nt(r,t,s,this.tmpV1),this.tmpV1.add(a),o.trailPositions[h*3]=this.tmpV1.x,o.trailPositions[h*3+1]=this.tmpV1.y,o.trailPositions[h*3+2]=this.tmpV1.z;const m=Math.pow(h/Math.max(1,l-1),1.8);o.trailColors[h*3]=n.r*m,o.trailColors[h*3+1]=n.g*m,o.trailColors[h*3+2]=n.b*m}const c=o.trailLine.geometry;c.setDrawRange(0,l),c.attributes.position.needsUpdate=!0,c.attributes.color.needsUpdate=!0}updateGravityWell(){if(this.gravityWellMesh.visible=this.options.showGravityWell,!this.options.showGravityWell)return;const e=this.physics.getHeliocentricBodies(),t=this.gravityWellMat.uniforms.uSourcesPos.value,a=this.gravityWellMat.uniforms.uSourcesWeight.value;let o=0;for(let n=0;n<e.length&&o<Se;n++){const r=e[n],c=this.visuals.get(r.spec.id);if(c){if(t[o].copy(c.root.position),r.spec.id==="sun")a[o]=15*this.physics.solarMassMultiplier;else{const h=Math.max(1e-10,r.massSolar);a[o]=Math.max(.35,(Math.log10(h)+10.5)*.42)}o++}}this.gravityWellMat.uniforms.uSourceCount.value=o;const s=this.options.scaleMode==="true_orbit"?3.2:1,i=this.physics.solarMassMultiplier,l=this.gravityWellMat.uniforms;l.uMaxRadius.value=240*s,l.uHorizon.value=q.clamp(3*i,1.2,7.5),l.uDepth.value=q.clamp(34+8*(i-1),22,48)}updateKeplerSweepVisuals(){for(;this.keplerSweepGroup.children.length>0;){const s=this.keplerSweepGroup.children[0];this.keplerSweepGroup.remove(s),s.geometry.dispose(),s.material.dispose()}if(!this.options.showKeplerArea){this.physics.setSweepBody(null);return}const e=this.physics.bodyMap.get(this.focusedBodyId),t=e&&e.spec.id!=="sun"&&e.spec.category!=="moon"?e.spec.id:"mercury";this.physics.setSweepBody(t);const a=this.options.scaleMode,o=[...this.physics.sweepWedges,...this.physics.activeSweepWedge&&this.physics.activeSweepWedge.points.length>=2?[this.physics.activeSweepWedge]:[]];o.forEach((s,i)=>{if(s.points.length<2)return;const l=[],n=this.sunScenePos;for(let d=0;d<s.points.length-1;d++)ve(s.points[d],a,this.tmpV1),ve(s.points[d+1],a,this.tmpV2),l.push(n.x,n.y,n.z,this.tmpV1.x,this.tmpV1.y,this.tmpV1.z,this.tmpV2.x,this.tmpV2.y,this.tmpV2.z);const r=new J;r.setAttribute("position",new lt(l,3));const c=i%2===0,h=i===o.length-1&&s===this.physics.activeSweepWedge,m=new Ne({color:c?16103779:5822719,transparent:!0,opacity:h?.34:.2+i/Math.max(1,o.length)*.14,side:Ee,depthWrite:!1});this.keplerSweepGroup.add(new Z(r,m))})}updateCamera(e){const t=this.visuals.get(this.focusedBodyId);if(!t)return;const a=t.root.position;if(this.camTransition.active){this.camTransition.elapsed+=e;const o=Math.min(1,this.camTransition.elapsed/this.camTransition.duration),s=o<.5?16*o*o*o*o*o:1-Math.pow(-2*o+2,5)/2,i=this.hasPrevFocus?this.tmpV1.copy(a).sub(this.prevFocusPos):this.tmpV1.set(0,0,0);this.camTransition.endTarget.add(i),this.camTransition.endPos.add(i),this.camera.position.lerpVectors(this.camTransition.startPos,this.camTransition.endPos,s),this.controls.target.lerpVectors(this.camTransition.startTarget,this.camTransition.endTarget,s),o>=1&&(this.camTransition.active=!1)}else if(this.hasPrevFocus){const o=this.tmpV1.copy(a).sub(this.prevFocusPos);if(this.camera.position.add(o),this.controls.target.add(o),this.options.cameraMode==="sun_locked"&&this.focusedBodyId!=="sun"){const s=this.camera.position.distanceTo(a),i=this.tmpV2.copy(this.sunScenePos).sub(a).normalize(),l=this.tmpV3.crossVectors(new y(0,1,0),i).normalize(),n=i.multiplyScalar(.62).addScaledVector(l,.72).add(new y(0,.3,0)).normalize(),r=a.clone().addScaledVector(n,s);this.camera.position.lerp(r,Math.min(1,e*3.5))}}this.prevFocusPos.copy(a),this.hasPrevFocus=!0}updateLabels(){const e=this.container.clientWidth||window.innerWidth,t=this.container.clientHeight||window.innerHeight;for(const a of this.physics.bodies){const o=this.visuals.get(a.spec.id);if(!o)continue;if(!this.options.showLabels){o.labelEl.style.opacity="0",o.labelEl.style.pointerEvents="none";continue}if(a.spec.category==="moon"&&a.spec.parentId){const h=this.visuals.get(a.spec.parentId);if((h?this.camera.position.distanceTo(h.root.position):999)>34&&this.focusedBodyId!==a.spec.id){o.labelEl.style.opacity="0",o.labelEl.style.pointerEvents="none";continue}}if(this.tmpV1.copy(o.root.position),this.tmpV1.y+=o.baseRadius*1.25+.35,this.tmpV1.project(this.camera),this.tmpV1.z>1||this.tmpV1.z<-1||Math.abs(this.tmpV1.x)>1.05||Math.abs(this.tmpV1.y)>1.05){o.labelEl.style.opacity="0",o.labelEl.style.pointerEvents="none";continue}const s=(this.tmpV1.x*.5+.5)*e,i=(-this.tmpV1.y*.5+.5)*t,l=a.spec.id===this.focusedBodyId,n=this.camera.position.distanceTo(o.root.position),r=l&&a.spec.id!=="sun"&&n<o.baseRadius*12,c=i<68||i>t-84||s<24||s>e-24;if(r||c){o.labelEl.style.opacity="0",o.labelEl.style.pointerEvents="none";continue}o.labelEl.style.transform=`translate3d(${s.toFixed(1)}px, ${i.toFixed(1)}px, 0) translate(-50%, -100%)`,o.labelEl.style.opacity=l?"1":"0.86",o.labelEl.style.pointerEvents="auto",o.labelEl.classList.toggle("is-active",l)}if(this.options.showBarycenter)if(this.tmpV1.copy(this.barycenterGroup.position),this.tmpV1.project(this.camera),this.tmpV1.z<=1&&this.tmpV1.z>=-1&&Math.abs(this.tmpV1.x)<=1.02&&Math.abs(this.tmpV1.y)<=1.02){const o=(this.tmpV1.x*.5+.5)*e,s=(-this.tmpV1.y*.5+.5)*t;s<64||s>t-88||o<24||o>e-24?this.barycenterLabelEl.style.opacity="0":(this.barycenterLabelEl.style.transform=`translate3d(${o.toFixed(1)}px, ${(s+18).toFixed(1)}px, 0) translate(-50%, 0)`,this.barycenterLabelEl.style.opacity="0.94")}else this.barycenterLabelEl.style.opacity="0";else this.barycenterLabelEl.style.opacity="0"}dispose(){window.removeEventListener("resize",this.handleResize),this.renderer.domElement.removeEventListener("pointerdown",this.handlePointerDown),this.renderer.domElement.removeEventListener("pointerup",this.handlePointerUp),this.controls.dispose(),this.renderer.dispose()}}const rt=[{label:"实时",daysPerSec:1/86400},{label:"1h/s",daysPerSec:1/24},{label:"1d/s",daysPerSec:1},{label:"12d/s",daysPerSec:12},{label:"60d/s",daysPerSec:60},{label:"1yr/s",daysPerSec:365.25}],Gt=["sun","mercury","venus","earth","mars","jupiter","saturn","uranus","neptune","pluto","halley"],Uo={star:"G2V 恒星",planet:"大行星",dwarf:"矮行星",moon:"天然卫星",comet:"周期彗星",custom:"实验天体"};class Vo{constructor(e,t,a){B(this,"root");B(this,"physics");B(this,"scene");B(this,"isPlaying",!0);B(this,"timeDirection",1);B(this,"daysPerSec",12);B(this,"labOpen",!0);B(this,"infoOpen",!0);B(this,"cinematicMode",!1);B(this,"launchPreset","comet");B(this,"launchDist",2.4);B(this,"launchSpeed",.85);B(this,"launchMassEarth",1e-9);B(this,"shellEl");B(this,"leftDrawerEl");B(this,"rightDrawerEl");B(this,"labToggleBtn");B(this,"infoToggleBtn");B(this,"utcEl");B(this,"jdEl");B(this,"playBtn");B(this,"dirBtn");B(this,"speedValEl");B(this,"speedChips",[]);B(this,"navPills",new Map);B(this,"diagDriftEl");B(this,"diagEnergyEl");B(this,"diagBaryEl");B(this,"diagFpsEl");B(this,"inspectorBodyEl");B(this,"lastInspectorBodyId","");B(this,"teleSpeedEl",null);B(this,"teleDistEl",null);B(this,"teleDistSubEl",null);B(this,"teleAccEl",null);B(this,"teleEccEl",null);B(this,"teleEccSubEl",null);B(this,"teleEccCardEl",null);this.root=e,this.physics=t,this.scene=a,window.innerWidth<1120&&(this.labOpen=!1,this.infoOpen=!1),this.buildDOM(),this.bindKeyboardShortcuts(),this.selectBody("sun",!1),window.addEventListener("resize",()=>{window.innerWidth<1020&&this.labOpen&&this.infoOpen&&(this.labOpen=!1,this.leftDrawerEl.classList.toggle("is-collapsed",!0),this.labToggleBtn.classList.toggle("is-active",!1))})}buildDOM(){const e=Gt.map(a=>{const o=this.physics.bodyMap.get(a);return o?`<button class="planet-pill" data-nav-id="${a}" type="button">
        <span class="planet-pill__dot" style="background:${o.spec.colorHex}"></span>
        <span>${o.spec.nameZh}</span>
      </button>`:""}).join(""),t=rt.map((a,o)=>`<button class="speed-chip ${a.daysPerSec===this.daysPerSec?"is-active":""}" data-speed-idx="${o}" type="button">${a.label}</button>`).join("");this.root.innerHTML=`
      <div class="hud-shell" id="hud-shell">
        <button class="cinematic-exit" id="btn-exit-cinematic" type="button">退出纯净观星 (H)</button>

        <!-- TOP BAR -->
        <header class="hud-top">
          <div class="brand-card glass-panel">
            <div class="brand-orb"></div>
            <div class="brand-title">
              <h1>HELIOS</h1>
              <span>太阳系真实物理模拟</span>
              <span class="brand-badge">Yoshida-4 · 1PN GR</span>
            </div>
          </div>

          <nav class="planet-nav glass-panel" aria-label="天体快捷导航">
            ${e}
          </nav>

          <div class="top-actions glass-panel">
            <button class="icon-btn ${this.labOpen?"is-active":""}" id="btn-toggle-lab" type="button" title="物理实验台">物理实验室</button>
            <button class="icon-btn ${this.infoOpen?"is-active":""}" id="btn-toggle-info" type="button" title="天体实时遥测">天体遥测</button>
            <button class="icon-btn" id="btn-reset-view" type="button" title="重置全景视角 (R)">全景</button>
            <button class="icon-btn" id="btn-cinematic" type="button" title="隐藏界面纯净观星 (H)">纯净</button>
          </div>
        </header>

        <!-- LEFT DRAWER: PHYSICS LAB -->
        <aside class="hud-left glass-panel ${this.labOpen?"":"is-collapsed"}" id="drawer-left">
          <div class="drawer-header">
            <span class="drawer-title">物理实验室</span>
            <span class="drawer-sub">N-BODY LAB</span>
          </div>
          <div class="drawer-body">
            <!-- Scale Mode -->
            <div class="section-block">
              <div class="section-label"><span>空间比例尺</span><span>SCALE</span></div>
              <div class="segmented" id="scale-segmented">
                <button type="button" data-scale="observatory" class="is-active">观星美学</button>
                <button type="button" data-scale="true_orbit">真实轨道</button>
                <button type="button" data-scale="true_size">真实尺寸</button>
              </div>
              <p class="section-hint" id="scale-desc">${kt.observatory.descZh}</p>
            </div>

            <!-- Physics & Visual Toggles -->
            <div class="section-block">
              <div class="section-label"><span>物理定律与观测图层</span><span>LAYERS</span></div>
              <div class="toggle-grid">
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">N 体相互引力摄动</span>
                    <span class="toggle-row__sub">行星间真实牛顿万有引力耦合</span>
                  </span>
                  <input type="checkbox" id="chk-mutual" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">广义相对论 1PN 修正</span>
                    <span class="toggle-row__sub">水星近日点 43″/世纪进动</span>
                  </span>
                  <input type="checkbox" id="chk-gr" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">星体云雾与粒子特效</span>
                    <span class="toggle-row__sub">日珥太阳风 · 极光 · 冰环粒子 · 火山羽流</span>
                  </span>
                  <input type="checkbox" id="chk-fx" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">3D 时空引力势阱</span>
                    <span class="toggle-row__sub">史瓦西漏斗 · 光子球 · 引力红移</span>
                  </span>
                  <input type="checkbox" id="chk-well" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">开普勒第二定律扫掠面积</span>
                    <span class="toggle-row__sub">等时间扫过相等轨道面积</span>
                  </span>
                  <input type="checkbox" id="chk-kepler" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">实时速度 / 引力矢量</span>
                    <span class="toggle-row__sub">青色速度 v · 琥珀引力加速度 a</span>
                  </span>
                  <input type="checkbox" id="chk-vectors" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">太阳系质心 (SSB) 标尺</span>
                    <span class="toggle-row__sub">观察木星将质心拉出太阳表面</span>
                  </span>
                  <input type="checkbox" id="chk-bary" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">小行星带 & 柯伊伯带</span>
                    <span class="toggle-row__sub">3900 颗开普勒角速度岩石冰体</span>
                  </span>
                  <input type="checkbox" id="chk-belts" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">黄道极坐标网格</span>
                    <span class="toggle-row__sub">AU 同心圆与春分点 0° 基准</span>
                  </span>
                  <input type="checkbox" id="chk-grid" />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">参考轨道与 N 体轨迹尾迹</span>
                    <span class="toggle-row__sub">显示开普勒参考线及实迹</span>
                  </span>
                  <input type="checkbox" id="chk-orbits" checked />
                  <span class="switch"></span>
                </label>
                <label class="toggle-row">
                  <span class="toggle-row__text">
                    <span class="toggle-row__title">星际天体标注</span>
                    <span class="toggle-row__sub">可点击标签平滑追踪天体</span>
                  </span>
                  <input type="checkbox" id="chk-labels" checked />
                  <span class="switch"></span>
                </label>
              </div>
            </div>

            <!-- Solar Mass Perturbation Slider -->
            <div class="section-block">
              <div class="section-label"><span>恒星质量扰动实验</span><span>M☉</span></div>
              <div class="range-field">
                <div class="range-header">
                  <span>太阳质量倍率</span>
                  <span class="range-value" id="val-solar-mass">1.00 M☉</span>
                </div>
                <input type="range" id="rng-solar-mass" min="0.20" max="2.50" step="0.02" value="1.00" />
              </div>
              <p class="section-hint">拖动改变太阳质量，所有行星轨道将依据牛顿引力实时变形或进入双曲线逃逸。</p>
            </div>

            <!-- Launch Custom Body -->
            <div class="section-block">
              <div class="section-label"><span>发射自定义天体</span><span>INJECT</span></div>
              <div class="segmented" id="launch-preset-seg">
                <button type="button" data-preset="asteroid">小行星</button>
                <button type="button" data-preset="comet" class="is-active">彗星</button>
                <button type="button" data-preset="rogue_planet">流浪行星</button>
              </div>
              <div class="range-field">
                <div class="range-header">
                  <span>初始日心距离</span>
                  <span class="range-value" id="val-launch-dist">2.40 AU</span>
                </div>
                <input type="range" id="rng-launch-dist" min="0.6" max="15.0" step="0.2" value="2.4" />
              </div>
              <div class="range-field">
                <div class="range-header">
                  <span>初速度系数 (相对圆轨 v₀)</span>
                  <span class="range-value" id="val-launch-speed">0.85× · 椭圆</span>
                </div>
                <input type="range" id="rng-launch-speed" min="0.45" max="1.55" step="0.02" value="0.85" />
              </div>
              <div class="btn-row">
                <button type="button" class="btn btn--gold" id="btn-launch-body">✦ 发射入轨</button>
                <button type="button" class="btn" id="btn-clear-custom">清除实验体</button>
              </div>
            </div>

            <!-- Symplectic Conservation Monitor -->
            <div class="section-block">
              <div class="section-label"><span>辛积分守恒监视</span><span>TELEMETRY</span></div>
              <div class="diag-box">
                <div class="diag-row"><span>能量相对漂移 ΔE/|E₀|</span><span id="diag-drift">0.00e+0</span></div>
                <div class="diag-row"><span>系统总机械能 E</span><span id="diag-energy">—</span></div>
                <div class="diag-row"><span>质心偏离太阳中心</span><span id="diag-bary">—</span></div>
                <div class="diag-row"><span>渲染帧率 / 子步数</span><span id="diag-fps">60 FPS</span></div>
              </div>
              <p class="section-hint" style="font-size:10px; opacity:0.78;">
                星空底图：NASA/Goddard SVS 4851 (Gaia DR2/Tycho-2) · 亮星表：ESA Hipparcos (VizieR I/239, V≤6) · 哈雷 2061 星历：NASA/JPL Horizons (JPL#75/DE441)
              </p>
            </div>
          </div>
        </aside>

        <!-- RIGHT DRAWER: CELESTIAL INSPECTOR -->
        <aside class="hud-right glass-panel ${this.infoOpen?"":"is-collapsed"}" id="drawer-right">
          <div class="drawer-header">
            <span class="drawer-title">天体实时遥测</span>
            <span class="drawer-sub">EPHEMERIS</span>
          </div>
          <div class="drawer-body" id="inspector-body"></div>
        </aside>

        <!-- BOTTOM FLOATING TIME CONSOLE -->
        <footer class="hud-bottom glass-panel">
          <div class="time-readout">
            <span class="time-readout__utc" id="time-utc">2026-12-08 20:39 UTC</span>
            <span class="time-readout__jd" id="time-jd">JD 2461383.00 · +12 d/s</span>
          </div>

          <div class="time-controls">
            <button class="transport-btn" id="btn-reverse" type="button" title="时间倒流（辛积分可逆）">↺</button>
            <button class="transport-btn transport-btn--play" id="btn-play" type="button" title="暂停 / 播放 (Space)">❚❚</button>
          </div>

          <div class="speed-cluster">
            <div class="speed-presets" id="speed-presets">
              ${t}
            </div>
          </div>

          <div class="epoch-cluster">
            <button class="epoch-btn" id="btn-epoch-now" type="button" title="跳转到当前现实时间星历">此刻星历</button>
            <button class="epoch-btn" id="btn-epoch-j2000" type="button" title="跳转到 J2000.0 标准历元">J2000</button>
            <button class="epoch-btn" id="btn-epoch-halley" type="button" title="跳转到 2061 年哈雷彗星近日点回归">哈雷 2061</button>
          </div>
        </footer>
      </div>
    `,this.shellEl=this.root.querySelector("#hud-shell"),this.leftDrawerEl=this.root.querySelector("#drawer-left"),this.rightDrawerEl=this.root.querySelector("#drawer-right"),this.labToggleBtn=this.root.querySelector("#btn-toggle-lab"),this.infoToggleBtn=this.root.querySelector("#btn-toggle-info"),this.utcEl=this.root.querySelector("#time-utc"),this.jdEl=this.root.querySelector("#time-jd"),this.playBtn=this.root.querySelector("#btn-play"),this.dirBtn=this.root.querySelector("#btn-reverse"),this.speedValEl=this.root.querySelector("#time-jd"),this.diagDriftEl=this.root.querySelector("#diag-drift"),this.diagEnergyEl=this.root.querySelector("#diag-energy"),this.diagBaryEl=this.root.querySelector("#diag-bary"),this.diagFpsEl=this.root.querySelector("#diag-fps"),this.inspectorBodyEl=this.root.querySelector("#inspector-body"),this.root.querySelectorAll("[data-nav-id]").forEach(a=>{const o=a.dataset.navId;this.navPills.set(o,a),a.addEventListener("click",()=>{this.scene.focusBody(o),this.selectBody(o,!1)})}),this.speedChips=Array.from(this.root.querySelectorAll("[data-speed-idx]")),this.speedChips.forEach(a=>{a.addEventListener("click",()=>{const o=Number(a.dataset.speedIdx),s=rt[o];s&&(this.daysPerSec=s.daysPerSec,this.isPlaying=!0,this.syncTransportUI())})}),this.bindControls()}bindControls(){this.labToggleBtn.addEventListener("click",()=>{this.labOpen=!this.labOpen,this.leftDrawerEl.classList.toggle("is-collapsed",!this.labOpen),this.labToggleBtn.classList.toggle("is-active",this.labOpen)}),this.infoToggleBtn.addEventListener("click",()=>{this.infoOpen=!this.infoOpen,this.rightDrawerEl.classList.toggle("is-collapsed",!this.infoOpen),this.infoToggleBtn.classList.toggle("is-active",this.infoOpen)}),this.root.querySelector("#btn-reset-view").addEventListener("click",()=>{this.scene.resetOverview(),this.selectBody("sun",!1)});const e=()=>{this.cinematicMode=!this.cinematicMode,this.shellEl.classList.toggle("is-cinematic",this.cinematicMode),this.scene.options.showLabels=!this.cinematicMode&&this.root.querySelector("#chk-labels").checked};this.root.querySelector("#btn-cinematic").addEventListener("click",e),this.root.querySelector("#btn-exit-cinematic").addEventListener("click",e);const t=this.root.querySelector("#scale-desc"),a=this.root.querySelectorAll("#scale-segmented button");a.forEach(d=>{d.addEventListener("click",()=>{const p=d.dataset.scale;a.forEach(A=>A.classList.toggle("is-active",A===d)),t.textContent=kt[p].descZh,this.scene.setScaleMode(p)})});const o=(d,p)=>{const A=this.root.querySelector(`#${d}`);A.addEventListener("change",()=>p(A.checked))};o("chk-mutual",d=>this.physics.enableMutualGravity=d),o("chk-gr",d=>this.physics.enableGeneralRelativity=d),o("chk-fx",d=>this.scene.options.showEffects=d),o("chk-well",d=>this.scene.options.showGravityWell=d),o("chk-kepler",d=>{this.scene.options.showKeplerArea=d,d&&this.scene.focusedBodyId==="sun"&&(this.scene.focusBody("mercury"),this.selectBody("mercury",!1))}),o("chk-vectors",d=>this.scene.options.showVectors=d),o("chk-bary",d=>this.scene.options.showBarycenter=d),o("chk-belts",d=>this.scene.options.showBelts=d),o("chk-grid",d=>this.scene.options.showEclipticGrid=d),o("chk-orbits",d=>{this.scene.options.showOrbits=d,this.scene.options.showTrails=d}),o("chk-labels",d=>this.scene.options.showLabels=d);const s=this.root.querySelector("#rng-solar-mass"),i=this.root.querySelector("#val-solar-mass");s.addEventListener("input",()=>{const d=parseFloat(s.value);i.textContent=`${d.toFixed(2)} M☉`,this.physics.setSolarMassMultiplier(d)});const l=this.root.querySelectorAll("#launch-preset-seg button");l.forEach(d=>{d.addEventListener("click",()=>{this.launchPreset=d.dataset.preset,l.forEach(p=>p.classList.toggle("is-active",p===d)),this.launchMassEarth=this.launchPreset==="rogue_planet"?320:this.launchPreset==="comet"?1e-9:1e-6})});const n=this.root.querySelector("#rng-launch-dist"),r=this.root.querySelector("#val-launch-dist");n.addEventListener("input",()=>{this.launchDist=parseFloat(n.value),r.textContent=`${this.launchDist.toFixed(2)} AU`});const c=this.root.querySelector("#rng-launch-speed"),h=this.root.querySelector("#val-launch-speed");c.addEventListener("input",()=>{this.launchSpeed=parseFloat(c.value);const d=this.launchSpeed>=1.414?"逃逸双曲线":Math.abs(this.launchSpeed-1)<.06?"近圆轨道":"椭圆轨道";h.textContent=`${this.launchSpeed.toFixed(2)}× · ${d}`}),this.root.querySelector("#btn-launch-body").addEventListener("click",()=>{const d=this.physics.launchCustomBody({preset:this.launchPreset,distanceAU:this.launchDist,angleDeg:Math.random()*360,inclinationDeg:this.launchPreset==="comet"?22:(Math.random()-.5)*10,speedFactor:this.launchSpeed,massEarth:this.launchMassEarth});this.scene.syncBodiesWithPhysics(),this.scene.focusBody(d.spec.id),this.selectBody(d.spec.id,!0)}),this.root.querySelector("#btn-clear-custom").addEventListener("click",()=>{const d=this.scene.focusedBodyId.startsWith("custom_");this.physics.clearCustomBodies(),this.scene.syncBodiesWithPhysics(),d&&(this.scene.focusBody("sun"),this.selectBody("sun",!1))}),this.playBtn.addEventListener("click",()=>{this.isPlaying=!this.isPlaying,this.syncTransportUI()}),this.dirBtn.addEventListener("click",()=>{this.timeDirection=this.timeDirection===1?-1:1,this.syncTransportUI()});const m=(d,p)=>{this.physics.reset(d),s.value="1.00",i.textContent="1.00 M☉",this.scene.syncBodiesWithPhysics(),this.scene.refreshEpochOrbits(),p?(this.scene.focusBody(p),this.selectBody(p,!1)):this.selectBody(this.scene.focusedBodyId,!1)};this.root.querySelector("#btn-epoch-now").addEventListener("click",()=>{m(je(new Date))}),this.root.querySelector("#btn-epoch-j2000").addEventListener("click",()=>{m(Je)}),this.root.querySelector("#btn-epoch-halley").addEventListener("click",()=>{m(Rs-Us,"halley"),this.timeDirection=1,this.daysPerSec=12,this.isPlaying=!0,this.syncTransportUI()}),this.syncTransportUI()}bindKeyboardShortcuts(){window.addEventListener("keydown",e=>{if(!(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement))if(e.code==="Space")e.preventDefault(),this.isPlaying=!this.isPlaying,this.syncTransportUI();else if(e.key==="h"||e.key==="H")this.cinematicMode=!this.cinematicMode,this.shellEl.classList.toggle("is-cinematic",this.cinematicMode);else if(e.key==="r"||e.key==="R")this.scene.resetOverview(),this.selectBody("sun",!1);else if(e.key>="0"&&e.key<="9"){const t=Number(e.key),a=Gt[t];a&&(this.scene.focusBody(a),this.selectBody(a,!1))}else(e.key==="c"||e.key==="C")&&(this.scene.focusBody("halley"),this.selectBody("halley",!1))})}syncTransportUI(){this.playBtn.textContent=this.isPlaying?"❚❚":"▶",this.dirBtn.textContent=this.timeDirection===1?"↺":"↻",this.dirBtn.style.borderColor=this.timeDirection===-1?"rgba(103, 214, 255, 0.55)":"rgba(255, 255, 255, 0.12)",this.speedChips.forEach((e,t)=>{e.classList.toggle("is-active",Math.abs(rt[t].daysPerSec-this.daysPerSec)<1e-6)})}selectBody(e,t=!0){const a=this.physics.bodyMap.get(e);a&&(this.navPills.forEach((o,s)=>{o.classList.toggle("is-active",s===e)}),t&&!this.infoOpen&&window.innerWidth>=860&&(this.infoOpen=!0,this.rightDrawerEl.classList.remove("is-collapsed"),this.infoToggleBtn.classList.add("is-active")),this.renderInspectorStatic(a),this.updateLiveTelemetry(a))}renderInspectorStatic(e){this.lastInspectorBodyId=e.spec.id;const t=e.spec,a=this.physics.bodies.filter(d=>d.spec.parentId===t.id&&d.spec.category==="moon"),o=t.parentId&&t.category==="moon"?this.physics.bodyMap.get(t.parentId):null;let s="";a.length>0?s=`
        <div class="section-block">
          <div class="section-label"><span>天然卫星系统</span><span>MOONS (${a.length})</span></div>
          <div class="moon-chips">
            ${a.map(d=>`<button class="moon-chip" type="button" data-jump-body="${d.spec.id}">${d.spec.nameZh}</button>`).join("")}
          </div>
        </div>
      `:o&&(s=`
        <div class="section-block">
          <div class="section-label"><span>所属行星系统</span><span>HOST</span></div>
          <div class="moon-chips">
            <button class="moon-chip" type="button" data-jump-body="${o.spec.id}">← 返回 ${o.spec.nameZh}</button>
          </div>
        </div>
      `);const i=t.rotationPeriodHours,l=i===0?"—":Math.abs(i)>=48?`${(Math.abs(i)/24).toFixed(2)} 天${i<0?" (逆转)":""}`:`${Math.abs(i).toFixed(2)} 小时${i<0?" (逆转)":""}`,n=t.orbitalPeriodDays>0?t.orbitalPeriodDays:e.telemetry.orbitalPeriodDays,r=t.id==="sun"?"中心恒星":!Number.isFinite(n)||n<=0?"双曲线逃逸":n>700?`${(n/365.25).toFixed(2)} 地球年`:`${n.toFixed(2)} 天`,c=t.massKg>=1e29?`${(t.massKg/1e30).toFixed(3)} × 10³⁰ kg`:t.massKg>=1e24?`${(t.massKg/597219e19).toFixed(2)} M⊕`:`${t.massKg.toExponential(2)} kg`,h=this.scene.options.cameraMode;this.inspectorBodyEl.innerHTML=`
      <div class="body-hero">
        <div class="body-symbol" style="color:${t.colorHex}; border-color:${t.colorHex}44">${t.symbol}</div>
        <div class="body-hero__titles">
          <h2>${t.nameZh}</h2>
          <div class="body-hero__meta">
            <span>${t.name}</span>
            <span class="cat-tag">${Uo[t.category]??t.category}</span>
          </div>
        </div>
      </div>

      <div class="section-block">
        <div class="section-label"><span>观测机位</span><span>CAMERA</span></div>
        <div class="segmented" id="cam-mode-seg">
          <button type="button" data-cam="free" class="${h==="free"?"is-active":""}">自由环绕</button>
          <button type="button" data-cam="sun_locked" class="${h==="sun_locked"?"is-active":""}">向阳锁定</button>
          <button type="button" data-cam="top_down" class="${h==="top_down"?"is-active":""}">黄极俯视</button>
        </div>
      </div>

      <div class="telemetry-grid">
        <div class="tele-card">
          <span class="tele-card__label">实时轨道速率 v</span>
          <span class="tele-card__val" id="tele-speed">—</span>
          <span class="tele-card__sub">Vis-Viva 瞬时解</span>
        </div>
        <div class="tele-card">
          <span class="tele-card__label">${t.category==="moon"?"距母星中心":t.id==="sun"?"距太阳系质心":"瞬时日心距 r"}</span>
          <span class="tele-card__val" id="tele-dist">—</span>
          <span class="tele-card__sub" id="tele-dist-sub">—</span>
        </div>
        <div class="tele-card">
          <span class="tele-card__label">实时引力加速度</span>
          <span class="tele-card__val" id="tele-acc">—</span>
          <span class="tele-card__sub">N 体净加速度</span>
        </div>
        <div class="tele-card" id="tele-ecc-card">
          <span class="tele-card__label">瞬时偏心率 e</span>
          <span class="tele-card__val" id="tele-ecc">—</span>
          <span class="tele-card__sub" id="tele-ecc-sub">—</span>
        </div>
      </div>

      ${s}

      <div class="spec-list">
        <div class="spec-row"><span>物理质量</span><span>${c}</span></div>
        <div class="spec-row"><span>平均半径</span><span>${t.radiusKm.toLocaleString("en-US")} km</span></div>
        <div class="spec-row"><span>自转轴倾角</span><span>${t.obliquityDeg.toFixed(2)}°</span></div>
        <div class="spec-row"><span>恒星自转周期</span><span>${l}</span></div>
        <div class="spec-row"><span>公转周期</span><span>${r}</span></div>
        <div class="spec-row"><span>表面重力 / 逃逸速度</span><span>${t.surfaceGravityMs2.toFixed(2)} m/s² · ${t.escapeVelocityKms.toFixed(2)} km/s</span></div>
        <div class="spec-row"><span>平均有效温度</span><span>${t.meanTempK} K (${t.meanTempK-273} °C)</span></div>
      </div>

      <div class="summary-card">
        <strong>物理与成分特征</strong>
        <div style="color:#d6deec; margin-bottom:6px; font-size:11px;">${t.compositionZh}</div>
        ${t.summaryZh}
      </div>
    `,this.teleSpeedEl=this.inspectorBodyEl.querySelector("#tele-speed"),this.teleDistEl=this.inspectorBodyEl.querySelector("#tele-dist"),this.teleDistSubEl=this.inspectorBodyEl.querySelector("#tele-dist-sub"),this.teleAccEl=this.inspectorBodyEl.querySelector("#tele-acc"),this.teleEccEl=this.inspectorBodyEl.querySelector("#tele-ecc"),this.teleEccSubEl=this.inspectorBodyEl.querySelector("#tele-ecc-sub"),this.teleEccCardEl=this.inspectorBodyEl.querySelector("#tele-ecc-card");const m=this.inspectorBodyEl.querySelectorAll("#cam-mode-seg button");m.forEach(d=>{d.addEventListener("click",()=>{const p=d.dataset.cam;m.forEach(A=>A.classList.toggle("is-active",A===d)),this.scene.setCameraMode(p)})}),this.inspectorBodyEl.querySelectorAll("[data-jump-body]").forEach(d=>{d.addEventListener("click",()=>{const p=d.dataset.jumpBody;this.scene.focusBody(p),this.selectBody(p,!1)})})}updateLiveTelemetry(e){const t=e.telemetry;if(this.teleSpeedEl&&(this.teleSpeedEl.textContent=`${t.speedKms.toFixed(2)} km/s`),this.teleDistEl&&this.teleDistSubEl)if(e.spec.category==="moon"||e.spec.id==="sun"){const a=t.distanceMkm*1e6;this.teleDistEl.textContent=a>=1e6?`${(a/1e6).toFixed(2)} M km`:`${Math.round(a).toLocaleString("en-US")} km`,this.teleDistSubEl.textContent=`${t.distanceAU.toFixed(5)} AU`}else this.teleDistEl.textContent=`${t.distanceAU.toFixed(4)} AU`,this.teleDistSubEl.textContent=`${t.distanceMkm.toFixed(1)} 百万 km`;this.teleAccEl&&(this.teleAccEl.textContent=t.accelMs2>=.1?`${t.accelMs2.toFixed(3)} m/s²`:`${(t.accelMs2*1e3).toFixed(3)} mm/s²`),this.teleEccEl&&this.teleEccSubEl&&this.teleEccCardEl&&(e.spec.id==="sun"?(this.teleEccEl.textContent="质心摆动",this.teleEccSubEl.textContent="受木/土星牵引",this.teleEccCardEl.classList.remove("is-warning")):(this.teleEccEl.textContent=t.eccentricity.toFixed(4),t.isEscaping?(this.teleEccSubEl.textContent="双曲线逃逸!",this.teleEccCardEl.classList.add("is-warning")):(this.teleEccSubEl.textContent=`a = ${t.semiMajorAxisAU.toFixed(3)} AU`,this.teleEccCardEl.classList.remove("is-warning"))))}update(e,t){const a=Ys(e.julianDate);this.utcEl.textContent=a.isoDate;const o=this.timeDirection>0?"+":"-",s=this.isPlaying?this.daysPerSec<.001?`${o}1× 实时`:this.daysPerSec<1?`${o}${(this.daysPerSec*24).toFixed(0)} 小时/秒`:this.daysPerSec>=365?`${o}${(this.daysPerSec/365.25).toFixed(1)} 年/秒`:`${o}${this.daysPerSec.toFixed(0)} 天/秒`:"已暂停";this.jdEl.textContent=`${a.jdText} · ${s}`,this.diagDriftEl.textContent=e.relativeEnergyDrift.toExponential(2),this.diagEnergyEl.textContent=`${e.totalEnergyJ.toExponential(2)} J`,this.diagBaryEl.textContent=`${e.barycenterOffsetSolarRadii.toFixed(2)} R☉`,this.diagFpsEl.textContent=`${Math.round(t)} FPS · ${e.lastSubsteps} sub`;const i=this.physics.bodyMap.get(this.scene.focusedBodyId);i&&(i.spec.id!==this.lastInspectorBodyId&&this.renderInspectorStatic(i),this.updateLiveTelemetry(i))}}function Yo(){const u=document.getElementById("canvas-root"),e=document.getElementById("label-layer"),t=document.getElementById("hud-root"),a=document.getElementById("loader");if(!u||!e||!t)throw new Error("Missing required mount containers.");const o=new Gs(je(new Date));let s=null;const i=new Ro(u,e,o,c=>{s==null||s.selectBody(c,!0)});s=new Vo(t,o,i);const l=new Os(1.5);document.addEventListener("visibilitychange",()=>{l.setDocumentHidden(document.hidden)}),i.focusBody("sun",!0),window.__HELIOS__={physics:o,scene:i,hud:s,clock:l},requestAnimationFrame(()=>{i.render(.016),a&&setTimeout(()=>a.classList.add("is-hidden"),180)});let n=0;function r(c){requestAnimationFrame(r);const h=l.tick(c,!!(s&&s.isPlaying),s?s.daysPerSec:0,s?s.timeDirection:1);if(h.simDeltaDays!==0&&o.step(h.simDeltaDays),i.render(h.visualDtSec),n+=h.foregroundDtSec>0?h.foregroundDtSec:h.visualDtSec,s&&n>=.06){n=0;const m=o.computeDiagnostics();s.update(m,h.fps)}}requestAnimationFrame(r)}try{Yo()}catch(u){console.error("HELIOS initialization failed:",u);const e=document.getElementById("loader-status");if(e){const t=u instanceof Error?u.message:String(u);e.innerHTML=`WebGL 初始化失败：${t} · <a href="?v=${Date.now()}" style="color:#f5b963;text-decoration:underline;">点击重试</a>`}}
