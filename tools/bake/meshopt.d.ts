/** three에 들어 있는 meshoptimizer의 단순화 도구. 형 정보가 없어 쓰는 만큼만 적는다. */
declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    simplifyWithAttributes(
      indices: Uint32Array,
      positions: Float32Array,
      positionStride: number,
      attributes: Float32Array,
      attributeStride: number,
      weights: number[],
      lock: Uint8Array | null,
      targetIndexCount: number,
      targetError: number,
      flags: string[],
    ): [Uint32Array, number];
  };
}
