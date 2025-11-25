import * as THREE from "three"
import React from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Outlines, useTexture, Environment } from "@react-three/drei"
import { Physics, useBox } from "@react-three/cannon"
import { EffectComposer, N8AO, SMAA, Bloom } from "@react-three/postprocessing"
import { useControls } from "leva"

const rfs = THREE.MathUtils.randFloatSpread

function OrbitingTiles() {
  const { camera } = useThree()
  const groupRef = React.useRef()
  const tilePositions = React.useRef([])

  // Add rotation and motion controls
  const { tileRotationX, tileRotationY, tileRotationZ, orbitSpeed } = useControls('Tile Controls', {
    orbitSpeed: {
      value: 0.3,
      step: 0.01,
      min: 0,
      max: 2,
      label: 'Orbit Speed'
    },
    tileRotationX: {
      value: 0,
      step: 0.01,
      min: -Math.PI,
      max: Math.PI,
      label: 'X-Axis Rotation (Pitch)'
    },
    tileRotationY: {
      value: 0,
      step: 0.01,
      min: -Math.PI,
      max: Math.PI,
      label: 'Y-Axis Rotation (Yaw)'
    },
    tileRotationZ: {
      value: 0,
      step: 0.01,
      min: -Math.PI,
      max: Math.PI,
      label: 'Z-Axis Rotation (Roll)'
    }
  })

  // Store original tile positions for orbital calculations
  React.useEffect(() => {
    tilePositions.current = [
      [0.5, 0, 6],   // Waveform tile position
      [-0.8, 0, 7]   // Speaker tile position
    ]
  }, [])

  useFrame((state) => {
    if (groupRef.current) {
      const time = state.clock.elapsedTime
      const orbitRadius = 15  // Fixed distance from camera - moved further away

      // Calculate orbital angle
      const angle = time * orbitSpeed

      // Calculate position on circle around camera (merry-go-round style)
      // Camera is at [0, 0, 20], so orbit around that point
      const cameraPos = camera.position
      const x = cameraPos.x + Math.cos(angle) * orbitRadius
      const z = cameraPos.z + Math.sin(angle) * orbitRadius
      const y = cameraPos.y  // Same height as camera

      // Move the tile group to maintain constant distance from camera
      groupRef.current.position.set(x, y, z)

      // Make camera look at the orbiting tiles to keep them centered
      const lookAtTarget = new THREE.Vector3(x, y, z)
      camera.lookAt(lookAtTarget)

      // Calculate rotation to face camera as base orientation
      const direction = new THREE.Vector3()
      direction.subVectors(camera.position, groupRef.current.position).normalize()

      // Calculate base Y rotation to face camera (left/right)
      const baseFaceCameraY = Math.atan2(direction.x, direction.z)

      // Apply all rotations: base face-camera Y + user controls for all axes
      groupRef.current.rotation.set(
        tileRotationX,                    // X-axis: Pitch (user control)
        baseFaceCameraY + tileRotationY,  // Y-axis: Face camera + Yaw (user control)
        tileRotationZ                     // Z-axis: Roll (user control)
      )
    }
  })

  return (
    <group ref={groupRef}>
      <Clump />
    </group>
  )
}

export const App = () => (
  <Canvas shadows gl={{ antialias: false }} dpr={[1, 1.5]} camera={{ position: [0, 0, 20], fov: 35, near: 1, far: 40 }}>
    <color attach="background" args={["#000000"]} />
    <ambientLight intensity={0.5} />
    <spotLight intensity={1} angle={0.2} penumbra={1} position={[30, 30, 30]} castShadow shadow-mapSize={[512, 512]} />
    <Physics gravity={[0, 0, 0]} iterations={10}>
      <OrbitingTiles />
    </Physics>
    <Environment files="/adamsbridge.hdr" background={false} />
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
    position,
    type: 'Static'  // Make tiles completely stationary
  }))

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

