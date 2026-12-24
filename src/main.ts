import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { params } from './core/params';
import { buildBlockout, train } from './world/blockout';
import { BRIDGE, SITE_ROT, VIEWS, WATER_Y, trainParamToZ, type View } from './world/layout';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const site = buildBlockout();
site.rotation.y = SITE_ROT;
scene.add(site);

const t1 = train();
t1.position.set(BRIDGE.x + BRIDGE.trackX, 0, trainParamToZ(params.train ?? 0.5));
site.add(t1);

// 임시 하늘과 빛 (4단계에서 교체)
const sky = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); float h=max(n.y,0.);
    vec3 a=vec3(.965,.804,.749), b=vec3(.929,.788,.827), c=vec3(.855,.804,.961), e=vec3(.573,.639,.949);
    vec3 k=mix(a,b,smoothstep(0.,.08,h)); k=mix(k,c,smoothstep(.06,.24,h)); k=mix(k,e,smoothstep(.2,.7,h)); gl_FragColor=vec4(k,1.); }`,
}));
scene.add(sky, new THREE.HemisphereLight(0xb9b8ee, 0x3a3440, 1.5));
const back = new THREE.DirectionalLight(0xffcdbb, 0.8);
back.position.set(-0.9, 0.35, 0.42); scene.add(back);

// 물웅덩이와 강물의 반사 위치를 구도 단계에서 미리 확인하기 위한 단순 거울
const puddles = new THREE.Shape();
puddles.absellipse(0, 0, 4.2, 2.1, 0, Math.PI * 2, false, 0);
const addMirror = (geo: THREE.BufferGeometry, x: number, y: number, z: number, color: number, rot = 0) => {
  const m = new Reflector(geo, { textureWidth: innerWidth, textureHeight: innerHeight, color, clipBias: 0 });
  m.rotation.set(-Math.PI / 2, 0, rot); m.position.set(x, y, z); site.add(m); return m;
};
addMirror(new THREE.ShapeGeometry(puddles, 40), -8.6, 0.02, 6.6, 0x7f7f7f, 0.75);
addMirror(new THREE.ShapeGeometry(puddles, 40).scale(0.55, 0.6, 1), -21, 0.02, 4.6, 0x7f7f7f, 0.2);
addMirror(new THREE.PlaneGeometry(6000, 1500), -900, WATER_Y, 770, 0x5a5c6c);

const c = params.cam;
const v: View = c?.length === 7 ? { name: '개발용', pos: [c[0], c[1], c[2]], look: [c[3], c[4], c[5]], fov: c[6] } : (VIEWS[params.view ?? 1] ?? VIEWS[1]);
const camera = new THREE.PerspectiveCamera(v.fov, innerWidth / innerHeight, 0.1, 9000);
site.updateMatrixWorld(true);
camera.position.copy(site.localToWorld(new THREE.Vector3(...v.pos)));
camera.lookAt(site.localToWorld(new THREE.Vector3(...v.look)));

function draw() { renderer.render(scene, camera); (window as unknown as { __ready: boolean }).__ready = true; }
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); draw(); });
draw();
