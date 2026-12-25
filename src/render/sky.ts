import * as THREE from 'three';
import { COMMON, SITE_VERT } from './glsl';
import { U } from './uniforms';

/** 비구름이 갈라지고 남은 구름 몇 덩이. 아랫면 가장자리가 노을을 받는다. */
export const CLOUDS = /* glsl */ `
float cloudDensity(vec2 p, out float body){
  vec2 q=p+(texture2D(uCloudTex,p*.31+.7).gb-.5)*.34;
  float big=texture2D(uCloudTex,q*vec2(.105,.19)+vec2(.13,.41)).r, mid=texture2D(uCloudTex,q*vec2(.27,.46)+.2).g, fine=texture2D(uCloudTex,q*vec2(.95,1.5)).r;
  body=big*.62+mid*.30+fine*.14; return smoothstep(.555,.70,body);
}
vec4 clouds(vec3 d){
  if(d.y<.012) return vec4(0.);
  vec2 p=d.xz/(d.y+.10)*.78+vec2(uTime*.00045,0.); float b, b2, c=cloudDensity(p,b);
  if(c<=.001) return vec4(0.);
  float c2=cloudDensity(p+SUN*.10,b2), lit=clamp((b-b2)*9.+.35,0.,1.)*(1.-c*.45);
  float s=smoothstep(-.4,.95,dot(normalize(d.xz),SUN)), low=1.-smoothstep(.08,.6,d.y);
  vec3 col=mix(uCloudDark,uCloudLit,lit*(.35+.65*s)*(.45+.55*low));
  float a=c*.88*smoothstep(.012,.075,d.y);
  return vec4(mix(skyClear(d),col,.9),a);
}`;
export function createSky(): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      uniforms: { ...U },
      name: 'sky',
      vertexShader: `${SITE_VERT} varying vec3 vD; void main(){ vec3 d=position; vD=mat3(uSiteInv)*d; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,1.); gl_Position=p.xyww; }`,
      fragmentShader: `${COMMON}${CLOUDS} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyClear(vec3(d.x,abs(d.y),d.z)); vec4 k=clouds(d); gl_FragColor=vec4(mix(c,k.rgb,k.a),6000.); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}
