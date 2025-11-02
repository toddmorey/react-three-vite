import * as THREE from "three"
import React from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Outlines, Environment, useTexture, RoundedBox } from "@react-three/drei"
import { Physics, useBox } from "@react-three/cannon"
import { EffectComposer, N8AO, SMAA, Bloom } from "@react-three/postprocessing"
import { useControls } from "leva"

const rfs = THREE.MathUtils.randFloatSpread

export const App = () => (
  <Canvas shadows gl={{ antialias: false }} dpr={[1, 1.5]} camera={{ position: [0, 0, 20], fov: 35, near: 1, far: 40 }}>
    <ambientLight intensity={0.5} />
    <color attach="background" args={["#dfdfdf"]} />
    <spotLight intensity={1} angle={0.2} penumbra={1} position={[30, 30, 30]} castShadow shadow-mapSize={[512, 512]} />
    <Physics gravity={[0, 0, 0]} iterations={10}>
      <Clump />
    </Physics>
    <Environment files="/adamsbridge.hdr" />
    <EffectComposer disableNormalPass multisampling={0}>
      <N8AO halfRes color="black" aoRadius={2} intensity={1} aoSamples={6} denoiseSamples={4} />
      <Bloom mipmapBlur levels={7} intensity={1} />
      <SMAA />
    </EffectComposer>
  </Canvas>
)

function Tile({ position, outlines, texture, args }) {
  const [ref, api] = useBox(() => ({
    args: args || [1.6, 0.9, 0.1],
    mass: 1,
    angularDamping: 1.0,    // Maximum damping to prevent rotation
    linearDamping: 0.8,     // Higher damping for gentler movement
    position,
    rotation: [0, 0, 0]     // Keep tiles facing camera directly
  }))

  const startTimeRef = React.useRef(null)
  const [animationStarted, setAnimationStarted] = React.useState(false)
  const homePosition = React.useRef([...position])  // Store original position as "home"
  const phaseOffset = React.useRef(Math.random() * Math.PI * 2)  // Random phase for variety

  useFrame((state) => {
    // Initialize start time on first frame
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime
    }

    // Check if 9 seconds have passed to start gentle floating
    const elapsed = state.clock.elapsedTime - startTimeRef.current
    if (elapsed >= 0.9 && !animationStarted) {
      setAnimationStarted(true)
    }

    // Once animation starts, apply gentle balloon-like forces
    if (animationStarted && ref.current) {
      const time = state.clock.elapsedTime
      const currentPos = ref.current.position
      const home = homePosition.current
      const phase = phaseOffset.current

      // Create gentle circular/figure-8 motion around home position
      const radius = 0.8  // Small radius for gentle movement
      const speed = 0.3   // Slow speed for peaceful floating

      // Calculate target position using sine waves for smooth circular motion
      const targetX = home[0] + Math.sin(time * speed + phase) * radius
      const targetY = home[1] + Math.cos(time * speed * 0.7 + phase) * radius * 0.6  // Slightly flattened ellipse
      const targetZ = home[2] + Math.sin(time * speed * 0.5 + phase) * radius * 0.3  // Gentle depth variation

      // Apply gentle restoring forces toward target position
      const forceStrength = 0.5
      const forceX = (targetX - currentPos.x) * forceStrength
      const forceY = (targetY - currentPos.y) * forceStrength
      const forceZ = (targetZ - currentPos.z) * forceStrength

      api.applyForce([forceX, forceY, forceZ], [0, 0, 0])

      // Add very gentle random "wind" forces for natural variation
      const windStrength = 0.1
      const windX = (Math.random() - 0.5) * windStrength
      const windY = (Math.random() - 0.5) * windStrength * 0.5  // Less vertical wind
      const windZ = (Math.random() - 0.5) * windStrength * 0.3

      api.applyForce([windX, windY, windZ], [0, 0, 0])

      // Keep tiles facing camera - reset any rotation that might occur
      api.angularVelocity.set(0, 0, 0)
      if (ref.current) {
        ref.current.rotation.set(0, 0, 0)
      }
    }
  })

  return (
    <mesh
      ref={ref}
      castShadow
      receiveShadow
    >
      <boxGeometry args={args || [1.6, 0.9, 0.1]} />
      <meshStandardMaterial
        color="white"
        roughness={0}
        envMapIntensity={1}
        map={texture}
      />
      <Outlines thickness={outlines} />
    </mesh>
  )
}

function Clump() {
  const { outlines } = useControls({ outlines: { value: 0.0, step: 0.01, min: 0, max: 0.05 } })

  // Load both textures and configure them to cover full surface
  const speakerTexture = useTexture("/images/speaker.png")
  const waveformTexture = useTexture("/images/audio-waveform.png")

  // Configure textures to cover the full tile surface
  React.useEffect(() => {
    if (speakerTexture) {
      speakerTexture.wrapS = THREE.ClampToEdgeWrapping
      speakerTexture.wrapT = THREE.ClampToEdgeWrapping
      speakerTexture.repeat.set(1, 1)
      speakerTexture.offset.set(0, 0)
      speakerTexture.flipY = true
      speakerTexture.needsUpdate = true
    }
    if (waveformTexture) {
      waveformTexture.wrapS = THREE.ClampToEdgeWrapping
      waveformTexture.wrapT = THREE.ClampToEdgeWrapping
      waveformTexture.repeat.set(1, 1)
      waveformTexture.offset.set(0, 0)
      waveformTexture.flipY = true
      waveformTexture.needsUpdate = true
    }
  }, [speakerTexture, waveformTexture])

  // Create array of 2 tiles positioned to overlap, closer to camera
  const tiles = [
    {
      position: [0.5, 0, 6],      // Waveform tile - back layer, closer to camera
      texture: waveformTexture,
      args: [3.2, 4.06, 0.1]      // Correct portrait aspect ratio (657/834 * 3.2) - twice the speaker width
    },
    {
      position: [-0.8, 0, 7],     // Speaker tile - front layer, overlapping and even closer
      texture: speakerTexture,
      args: [1.6, 2.33, 0.1]      // Correct portrait aspect ratio (443/304 * 1.6)
    }
  ]

  return (
    <>
      {tiles.map((tileData, i) => (
        <Tile
          key={i}
          position={tileData.position}
          outlines={outlines}
          texture={tileData.texture}
          args={tileData.args}
        />
      ))}
    </>
  )
}

