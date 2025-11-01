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

function Tile({ position, outlines, texture }) {
  const [ref, api] = useBox(() => ({
    args: [1.6, 0.9, 0.1],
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

    // Check if 1 second has passed
    const elapsed = state.clock.elapsedTime - startTimeRef.current
    if (elapsed >= 1.0 && !animationStarted) {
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
    <RoundedBox
      ref={ref}
      args={[1.6, 0.9, 0.1]}
      radius={0.02}
      smoothness={8}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color="white"
        roughness={0}
        envMapIntensity={1}
        map={texture}
      />
      <Outlines thickness={outlines} />
    </RoundedBox>
  )
}

function Clump() {
  const { outlines } = useControls({ outlines: { value: 0.0, step: 0.01, min: 0, max: 0.05 } })
  const texture = useTexture("/cross.jpg")

  // Create array of 4 tiles in 2x2 grid formation
  const gridPositions = [
    [-1.2, 0.7, 0],   // Top-left
    [1.2, 0.7, 0],    // Top-right
    [-1.2, -0.7, 0],  // Bottom-left
    [1.2, -0.7, 0]    // Bottom-right
  ]

  const tiles = gridPositions.map((position, i) => (
    <Tile
      key={i}
      position={position}
      outlines={outlines}
      texture={texture}
    />
  ))

  return <>{tiles}</>
}

