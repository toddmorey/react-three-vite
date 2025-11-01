# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React Three Fiber + Vite starter project that demonstrates interactive 3D physics simulation with WebGL. The project features 40 physics-enabled spheres with collision detection, mouse interaction, HDR lighting, and post-processing effects.

**Tech Stack:**
- React 19 + React Three Fiber 9.3.0 (declarative 3D)
- Three.js 0.180.0 (WebGL 3D engine)
- Vite 7.1.6 (build tool)
- Cannon.js physics (@react-three/cannon 6.6.0)
- Drei utilities (@react-three/drei 10.7.6)
- Post-processing effects (@react-three/postprocessing 3.0.4)
- Leva 0.10.0 (GUI controls)

## Development Commands

```bash
# Start development server (accessible from network)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Install dependencies
npm install
```

## Architecture Overview

**Entry Point Flow:**
`index.html` → `src/index.jsx` (React root) → `src/App.jsx` (main R3F Canvas)

**Component Structure:**
```
<App />
  └─ <Canvas> (React Three Fiber WebGL context)
      ├─ Lighting (ambient + spot with shadows)
      ├─ <Physics> (Cannon.js simulation)
      │   ├─ <Pointer /> (mouse-tracking kinematic body)
      │   └─ <Clump /> (40 physics spheres with InstancedMesh)
      │       └─ <Outlines /> (custom shader component)
      ├─ <Environment /> (HDR lighting from adamsbridge.hdr)
      └─ <EffectComposer> (N8AO + Bloom + SMAA)
```

**Key Files:**
- `src/App.jsx` - Main application with Canvas setup
- `src/Outlines.tsx` - Custom TypeScript shader component demonstrating advanced R3F patterns
- `src/index.jsx` - React 19 root entry point
- `public/adamsbridge.hdr` - HDR environment map
- `public/cross.jpg` - Texture applied to spheres
- `vite.config.js` - Vite configuration with @src alias

## Key Patterns & Performance Optimizations

**Shared Objects:**
- Single `sphereGeometry` and `baubleMaterial` created outside components
- Used by InstancedMesh for GPU instancing (40 spheres = 1 draw call)

**Physics Configuration:**
- Gravity: [0, 2, 0] (moderate downward)
- 10 solver iterations per frame
- Linear damping: 0.65, Angular damping: 0.1
- Center-attraction force: -40 applied each frame

**Essential R3F Hooks:**
- `useFrame` - Run code every animation frame
- `useThree` - Access canvas, camera, viewport context
- `useSphere` - Create physics rigid bodies
- `useTexture` - Async texture loading
- `useControls` (Leva) - Runtime GUI controls

## Development Considerations

**Mixed Language Support:**
- Main app files are JSX (App.jsx, index.jsx)
- Custom components can be TypeScript (Outlines.tsx)
- @src alias configured for cleaner imports

**Browser Requirements:**
- Modern ES modules (no IE support)
- WebGL 2 required
- Mobile responsive CSS but limited functionality on small screens

**Asset Management:**
- Static assets in public/ served directly (no processing)
- HDR files for environment lighting
- JPG textures for material mapping

**Hot Refresh Notes:**
- JSX changes hot reload instantly
- Shader or geometry changes may require full page reload
- Physics parameter changes hot reload via Leva controls

## Adding New Features

**New 3D Objects:** Create components inside `<Physics>` wrapper using physics hooks
**New UI Controls:** Use `useControls` from Leva for runtime parameter adjustment
**New Models:** Load with `useGLTF` from drei
**New Effects:** Chain components in `<EffectComposer>`
**New Physics:** Use `useBox`, `usePlane`, `useCylinder` from cannon

## Code Quality

- Prettier configured (140 char width, 2-space indent, single quotes for JSX)
- Modern dependency versions with exact pinning for stability
- Proper cleanup patterns in useLayoutEffect for geometry disposal
- Performance-first patterns with shared resources and instancing