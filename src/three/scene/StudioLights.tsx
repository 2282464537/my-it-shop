/** 三点光 + 吊灯 + 正面柔光：保证深色机箱/显卡也能被看清 */
export function StudioLights() {
  return (
    <group>
      <ambientLight intensity={0.3} color="#c7d3e0" />
      <hemisphereLight args={['#c3d0de', '#2a231c', 0.35]} />
      <directionalLight
        position={[2.1, 2.7, 1.5]}
        intensity={1.9}
        color="#ffd9b3"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-1.5}
        shadow-camera-right={1.5}
        shadow-camera-top={1.5}
        shadow-camera-bottom={-1.5}
        shadow-camera-near={0.1}
        shadow-camera-far={6}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        target-position={[0.05, 0.85, -0.6]}
      />
      <directionalLight position={[-2.4, 1.6, 0.8]} intensity={0.7} color="#cfe0ff" />
      <directionalLight position={[0.6, 1.2, 1.8]} intensity={0.9} color="#e8f0ff" />
      <directionalLight position={[0.1, 1.0, 2.6]} intensity={0.55} color="#ffffff" />
      <spotLight
        position={[0.3, 1.86, -0.42]}
        target-position={[0.1, 0.8, -0.6]}
        angle={0.9}
        penumbra={0.75}
        intensity={9}
        distance={4}
        decay={2}
        color="#ffd7a6"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0008}
      />
      <pointLight position={[0.3, 1.78, -0.42]} intensity={2.2} color="#ffdcb8" distance={1.6} decay={2} />
      {/* 右墙工具墙补光：让洞洞板/工具色块在默认视角可读 */}
      <pointLight position={[1.15, 1.65, -0.25]} intensity={1.4} color="#ffe3c2" distance={2.2} decay={2} />
    </group>
  )
}
