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
    <Physics gravity={[0, 2, 0]} iterations={10}>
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
    angularDamping: 0.1,
    linearDamping: 0.65,
    position
  }))

  const startTimeRef = React.useRef(null)
  const [animationStarted, setAnimationStarted] = React.useState(false)

  useFrame((state) => {
    // Initialize start time on first frame
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime
    }

    // Check if 2 seconds have passed
    const elapsed = state.clock.elapsedTime - startTimeRef.current
    if (elapsed >= 2.0 && !animationStarted) {
      setAnimationStarted(true)

      // Apply initial scattering force toward camera with randomness
      const randomX = (Math.random() - 0.5) * 100  // Random X force (-50 to 50)
      const randomY = (Math.random() - 0.5) * 100  // Random Y force (-50 to 50)
      const forwardZ = 150 + Math.random() * 100   // Forward force toward camera (150-250)

      api.applyImpulse([randomX, randomY, forwardZ], [0, 0, 0])

      // Apply random angular impulse for flipping/rotation motion
      const rotationX = (Math.random() - 0.5) * 20  // Random rotation around X-axis
      const rotationY = (Math.random() - 0.5) * 20  // Random rotation around Y-axis
      const rotationZ = (Math.random() - 0.5) * 20  // Random rotation around Z-axis

      api.applyTorqueImpulse([rotationX, rotationY, rotationZ])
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

