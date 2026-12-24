import { BAKE_RANGE, SUN_DIR } from '../time/evening';
import { BRIDGE } from '../world/layout';
const f = (n: number) => (Number.isInteger(n) ? n + '.' : String(n));

export const COMMON = /* glsl */ `
precision highp float; precision highp int;
uniform float uTime, uExposure, uWindow, uLite; uniform sampler2D uSky, uCloudTex; uniform vec3 uCloudDark, uCloudLit, uHaze, uBase[8], uCam; uniform float uGlow[8]; uniform vec4 uTrain[4];
const vec2 SUN = vec2(${f(SUN_DIR[0])}, ${f(SUN_DIR[1])});
float hash12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
/** 구름 없는 하늘. d는 현장 좌표 방향 */
vec3 skyClear(vec3 d){
  float el = asin(clamp(d.y,0.,1.))*0.63661977, c = dot(d.xz,SUN)/max(length(d.xz),1e-4);
  return texture2D(uSky, vec2((c*.5+.5)*(31./32.)+.5/32., sqrt(el)*(95./96.)+.5/96.)).rgb;
}
/** 거친 면에 비친 하늘: 넓게 평균낸 값에 가깝게 */
vec3 skyRough(vec3 d, float r){
  vec3 a = skyClear(normalize(vec3(d.x,max(d.y,0.)+r*.15,d.z)));
  if(r<.05||uLite>.5) return a;
  vec3 b = skyClear(normalize(vec3(d.x,max(d.y,0.)+r*.75,d.z))), c = skyClear(normalize(vec3(d.x-d.z*r*.8,max(d.y,0.)+r*.35,d.z+d.x*r*.8))), e = skyClear(normalize(vec3(d.x+d.z*r*.8,max(d.y,0.)+r*.35,d.z-d.x*r*.8)));
  return a*.4+b*.25+c*.175+e*.175;
}
vec3 decode(vec3 v){ return v*v; }
vec3 irradiance(vec4 a, vec4 b){
  a*=a; b*=b;
  return uBase[0]*(a.x*${f(BAKE_RANGE[0])})+uBase[1]*(a.y*${f(BAKE_RANGE[1])})+uBase[2]*(a.z*${f(BAKE_RANGE[2])})+uBase[3]*(a.w*${f(BAKE_RANGE[3])})
    +uBase[4]*(b.x*${f(BAKE_RANGE[4])})+uBase[5]*(b.y*${f(BAKE_RANGE[5])})+uBase[6]*(b.z*${f(BAKE_RANGE[6])})+uBase[7]*(b.w*${f(BAKE_RANGE[7])});
}
float skyVis(vec4 a){ return clamp(dot(a.xyz,a.xyz),0.,1.); }
/** 전동차 창에서 나오는 빛. 창 띠를 길이가 있는 선광원으로 본다. */
vec3 trainLight(vec3 p, vec3 n){
  vec3 s=vec3(0.);
  for(int i=0;i<4;i++){
    vec4 t=uTrain[i]; if(t.w<=0.) continue;
    float side = sign(p.x-t.z);
    vec3 q = vec3(t.z+side*1.56, ${f(BRIDGE.railY + 2.4)}, clamp(p.z,t.x,t.y)) - p;
    float r2 = dot(q,q); if(r2>2500.) continue;
    float r = sqrt(r2), rp = length(q.xy)+.25, za=t.x-p.z, zb=t.y-p.z;
    float ext = zb/sqrt(rp*rp+zb*zb) - za/sqrt(rp*rp+za*za);
    float pat = mix(1., .72+.28*cos((p.z-t.x)*1.2823), exp(-r*.35));
    s += vec3(1.,.93,.80)*(t.w*pat*ext*.17/rp*max(dot(n,q)/r,0.)*(.25+.75*abs(q.x)/r));
  }
  return s;
}
vec3 haze(vec3 c, float dist){ return mix(uHaze, c, exp(-dist*.00008)); }
float fres(float c){ return pow(clamp(1.-c,0.,1.),5.); }
`;
export const SITE_VERT = /* glsl */ `
uniform mat4 uSiteInv; uniform vec3 uCam;
`;
