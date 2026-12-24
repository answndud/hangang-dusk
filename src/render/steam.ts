/** 라면에서 오르는 김. 늘 카메라를 보는 얇은 판 하나에 잡음을 흘린다. */
import * as THREE from 'three';
import { STEAM } from '../world/yard';
import { COMMON, SITE_VERT } from './glsl';
import { U } from './uniforms';
export function createSteam(): THREE.Group {
  const g = new THREE.Group();
  for (const [x, y, z, k] of STEAM) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.75).translate(0, 0.37, 0),
      new THREE.ShaderMaterial({
        name: 'steam',
        transparent: true,
        depthWrite: false,
        uniforms: { ...U, uK: { value: k } },
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        vertexShader: `${SITE_VERT} varying vec2 vQ; varying vec3 vP; void main(){ vQ=uv; vec4 o=modelMatrix*vec4(0.,0.,0.,1.); vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]); vec4 w=vec4(o.xyz+normalize(r)*position.x+vec3(0.,position.y,0.),1.); vP=(uSiteInv*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `${COMMON} varying vec2 vQ; varying vec3 vP; uniform float uK; void main(){ vec2 q=vQ; float t=uTime*.09; q.x+=(texture2D(uCloudTex,vec2(q.x*.12,q.y*.22-t*1.2)).r-.5)*.55*q.y; float n=texture2D(uCloudTex,vec2(q.x*.16+.3,q.y*.2-t*1.6)).a, n2=texture2D(uCloudTex,vec2(q.x*.31,q.y*.34-t*2.3)).a;
        float w=mix(.16,.46,q.y), a=smoothstep(w,0.,abs(q.x-.5))*smoothstep(0.,.08,q.y)*smoothstep(1.,.25,q.y)*smoothstep(.32,.72,n*.6+n2*.5); a*=.34*uK; gl_FragColor=vec4((uBase[3]*.16+uBase[1]*.35+uBase[2]*.2)*a,a); }`,
      }),
    );
    m.position.set(x, y, z);
    m.renderOrder = 6;
    g.add(m);
  }
  return g;
}
