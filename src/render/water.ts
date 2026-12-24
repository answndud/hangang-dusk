import * as THREE from 'three';
import { SHORE, SITE_ROT, WATER_Y } from '../world/layout';
import { COMMON, SITE_VERT } from './glsl';
import { MIRROR_GLSL, type Mirror } from './mirror';
import { U } from './uniforms';

export function createWater(mirror: Mirror, waves: THREE.Texture, taps: number): THREE.Mesh {
  // 가까운 곳은 촘촘할 필요가 없다. 평면 하나에 물결은 셰이더로 준다.
  const g = new THREE.PlaneGeometry(7000, 1400).rotateX(-Math.PI / 2).translate(-800, WATER_Y, SHORE.edgeZ + 700);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    name: 'water', defines: { TAPS: taps },
    uniforms: { ...U, ...mirror.uniforms, uSite: { value: new THREE.Matrix4().makeRotationY(SITE_ROT) }, tWave: { value: waves } },
    vertexShader: `${SITE_VERT} varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=(uSiteInv*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON}${MIRROR_GLSL}
    varying vec3 vP; uniform sampler2D tWave;
    // 한 겹: 평균 기울기와, 멀어서 보이지 않게 된 잔물결의 세기(분산)
    void layer(vec2 uv, float a, inout vec2 s, inout float var){ vec3 t=texture2D(tWave,uv).xyz; s+=t.xy*a; var+=max(t.z-dot(t.xy,t.xy),0.)*a*a; }
    void main(){
      vec3 V=uCam-vP; float ds=length(V); V/=ds; vec2 p=vP.xz; vec2 s=vec2(0.); float var=.00003;
      float gust=smoothstep(.36,.66,texture2D(uCloudTex,p*vec2(.0021,.0047)+uTime*.0006).b); // 바람 받은 자리와 잔잔한 자리
      float A=mix(.75,1.6,gust);
      // 자리를 천천히 비틀어 같은 무늬가 격자로 반복되지 않게 한다
      vec2 wq=(texture2D(uCloudTex,p*.0113).rg-.5)*9.+(texture2D(uCloudTex,p*.047+.4).ga-.5)*2.2;
      layer((p+wq)*.0431+vec2(.011,.017)*uTime*.55, .024*A, s, var);
      layer(mat2(.86,.51,-.51,.86)*(p-wq*.8)*.117+vec2(-.021,.03)*uTime*.8, .026*A, s, var);
      layer(mat2(.6,-.8,.8,.6)*(p+wq*.5)*.373+vec2(.06,.045)*uTime, .034*A, s, var);
      layer(mat2(.28,.96,-.96,.28)*(p+wq.yx*.3)*1.27+vec2(-.12,.1)*uTime, .034*A, s, var);
      layer(mat2(.95,-.31,.31,.95)*p*3.9+vec2(.2,.23)*uTime, .020*A, s, var);
      float sig=sqrt(var*.5); vec3 N=normalize(vec3(-s.x,1.,-s.y));
      vec3 refl=mirrorBlur(vP,V,s*.95,sig,ds,ign(gl_FragCoord.xy));
      float nv=max(dot(N,V),0.); nv=sqrt(nv*nv+var*1.6); float F=.02+.98*fres(nv);
      vec3 E=uBase[0]*.35+uBase[1]*.4+uBase[2]*.35;
      vec3 body=E*vec3(.020,.028,.034);
      vec3 c=body*(1.-F)+refl*F*vec3(.66,.79,.98);
      gl_FragColor=vec4(haze(c,ds),ds);
    }`,
  }));
  m.name = 'water';
  return m;
}
