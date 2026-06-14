// Asset module declarations so TypeScript accepts require() of 3D models.
declare module '*.glb' {
  const asset: number;
  export default asset;
}

declare module '*.gltf' {
  const asset: number;
  export default asset;
}
