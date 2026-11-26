import React, { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, PerformanceMonitor, RoundedBox, useGLTF } from '@react-three/drei';
import { Bloom, DepthOfField, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { BlendFunction, ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BrancheConfig, DemoScene } from '../../data/demoScenes';
import { BranchSite, SITE_SIZE, type SiteVariant } from './BranchSite';
import { PhoneScreen } from './PhoneScreen';
import type { PlayerState } from './useDemoPlayer';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const MODEL_URL = `${BASE}3d/mac-draco.glb`;
const HDRI_URL = `${BASE}3d/studio_small_03_1k.hdr`;

// Draco-Decoder lokal aus public/draco/ (kein Google-CDN)
useGLTF.setDecoderPath(`${BASE}draco/`);
RectAreaLightUniformsLib.init();

/** Displayfläche im Modell (Material screen.001): 8,308 × 5,381 Einheiten, Mittelpunkt z = −0,0885 */
const SCREEN_W = 8.308;
/** drei-Html mit `transform`: 1 Welteinheit = 40 CSS-Pixel */
const HTML_PX_PER_UNIT = 40;
const LID_ANGLE = -0.36;
const TABLE_Y = -0.214;
const CS_Z = 2;

type LaptopGLTF = GLTF & {
  nodes: Record<'Cube008' | 'Cube008_1' | 'Cube008_2' | 'keyboard' | 'Cube002' | 'Cube002_1' | 'touchbar', THREE.Mesh>;
};

export interface Scene3DProps {
  config: BrancheConfig;
  scene: DemoScene;
  state: PlayerState;
  variant: SiteVariant;
  availableImages: readonly string[];
  /** false = Szene außerhalb des Viewports: Rendering pausiert */
  active: boolean;
  /** Maus relativ zur Bühne, −1 … 1 */
  pointer: RefObject<{ x: number; y: number }>;
  onReady?: () => void;
}

/* ---------- Materialien ---------- */

function useMaterials() {
  return useMemo(
    () => ({
      aluminium: new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#3a3c41'),
        metalness: 1,
        roughness: 0.42,
        clearcoat: 0.12,
        clearcoatRoughness: 0.45,
      }),
      bezel: new THREE.MeshPhysicalMaterial({ color: '#060607', metalness: 0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
      screen: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 1.15, 1.15), toneMapped: false }),
      keys: new THREE.MeshStandardMaterial({ color: '#0b0b0d', metalness: 0, roughness: 0.82 }),
      trackpad: new THREE.MeshPhysicalMaterial({ color: '#3e4045', metalness: 0.2, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
      touchbar: new THREE.MeshStandardMaterial({ color: '#050506', metalness: 0, roughness: 0.3 }),
      phoneFrame: new THREE.MeshPhysicalMaterial({ color: '#2e3034', metalness: 1, roughness: 0.4, clearcoat: 0.1 }),
      phoneGlass: new THREE.MeshPhysicalMaterial({ color: '#030304', metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }),
      phoneLit: new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 0), toneMapped: false }),
      penMetal: new THREE.MeshPhysicalMaterial({ color: '#b8bbc1', metalness: 1, roughness: 0.22, clearcoat: 0.5 }),
      penBlack: new THREE.MeshStandardMaterial({ color: '#111113', metalness: 0.4, roughness: 0.4 }),
    }),
    [],
  );
}

/** Feines Rauschen als Rauheits-/Farbtextur. Wird im Browser erzeugt (keine Datei, keine Lizenz nötig). */
function useNoiseTexture(size: number, strength: number, seed: number, stretchX = 1, mean = 128) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    let s = seed;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    // Grobe Struktur (leicht gestreckt = Maserung) + feines Korn
    const coarse = new Float32Array(64 * 64).map(() => rnd());
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cx = ((x / size) * 64) / stretchX;
        const cy = (y / size) * 64;
        const c = coarse[(Math.floor(cy) % 64) * 64 + (Math.floor(cx) % 64)]!;
        const v = mean + (c - 0.5) * strength * 0.6 + (rnd() - 0.5) * strength;
        const i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }, [size, strength, seed, stretchX, mean]);
}

/* ---------- Tisch ---------- */

function Table() {
  const rough = useNoiseTexture(256, 30, 7, 3, 225);
  useMemo(() => rough.repeat.set(22, 22), [rough]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, TABLE_Y, 0]} receiveShadow>
      <planeGeometry args={[160, 160]} />
      <meshStandardMaterial color="#151417" roughness={1} roughnessMap={rough} bumpMap={rough} bumpScale={0.15} metalness={0} envMapIntensity={0.35} />
    </mesh>
  );
}

/* ---------- Laptop ---------- */

/** QWERTZ-Positionen auf der Tastatur (Weltkoordinaten x, z) für das Tastenlicht */
const KEY_ROWS = ['1234567890ß', 'qwertzuiopü', 'asdfghjklöä', 'yxcvbnm,.-'];
function keyPosition(ch: string): [number, number] {
  const c = ch.toLowerCase();
  if (c === ' ') return [-0.2, 3.32];
  for (let r = 0; r < KEY_ROWS.length; r++) {
    const col = KEY_ROWS[r]!.indexOf(c);
    if (col >= 0) return [-2.75 + col * 0.53 + r * 0.16, 1.72 + r * 0.42];
  }
  return [-2 + Math.random() * 4, 1.9 + Math.random() * 1.2];
}

function useGlowTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);
}

function KeyGlow({ pulse, lastChar }: { pulse: number; lastChar: string }) {
  const tex = useGlowTexture();
  const ref = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const strength = useRef(0);
  useEffect(() => {
    if (!pulse || !ref.current) return;
    const [x, z] = keyPosition(lastChar);
    ref.current.position.set(x, 0.05, z);
    strength.current = 1;
  }, [pulse, lastChar]);
  useFrame((_, dt) => {
    strength.current = Math.max(0, strength.current - dt * 7);
    if (mat.current) mat.current.opacity = strength.current * 0.22;
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} renderOrder={2}>
      <planeGeometry args={[0.9, 0.9]} />
      <meshBasicMaterial ref={mat} map={tex} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} color="#dfe6ff" toneMapped={false} />
    </mesh>
  );
}

function Laptop({ props, night, mats }: { props: Scene3DProps; night: boolean; mats: ReturnType<typeof useMaterials> }) {
  const { nodes } = useGLTF(MODEL_URL) as unknown as LaptopGLTF;
  const lidRef = useRef<THREE.Mesh>(null);
  const baseRef = useRef<THREE.Mesh>(null);
  const screenLight = useRef<THREE.RectAreaLight>(null);
  const size = SITE_SIZE[props.variant];
  const htmlScale = (SCREEN_W * HTML_PX_PER_UNIT) / size.w;

  useFrame((_, dt) => {
    const l = screenLight.current;
    if (l) l.intensity = THREE.MathUtils.damp(l.intensity, night ? 2.6 : 0.9, 2, dt);
  });

  const lastChar = props.state.input.slice(-1);

  return (
    <group>
      <group rotation-x={LID_ANGLE} position={[0, -0.04, 0.41]}>
        <group position={[0, 2.96, -0.13]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh ref={lidRef} material={mats.aluminium} geometry={nodes.Cube008.geometry} castShadow />
          <mesh material={mats.bezel} geometry={nodes.Cube008_1.geometry} />
          <mesh material={mats.screen} geometry={nodes.Cube008_2.geometry}>
            <Html
              transform
              occlude={[lidRef, baseRef] as RefObject<THREE.Object3D>[]}
              position={[0, 0.05, -0.0885]}
              rotation-x={-Math.PI / 2}
              scale={htmlScale}
              zIndexRange={[20, 0]}
              className="lt-html"
            >
              <div className="lt-screen" style={{ width: size.w, height: size.h }}>
                <BranchSite config={props.config} scene={props.scene} state={props.state} variant={props.variant} availableImages={props.availableImages} />
                <div className="lt-glass" aria-hidden="true" />
              </div>
            </Html>
          </mesh>
          {/* Licht des Bildschirms auf Tastatur und Tisch */}
          <rectAreaLight ref={screenLight} width={8.2} height={5.3} intensity={0.9} color="#eef2ff" position={[0, 0.12, -0.09]} rotation-x={Math.PI / 2} />
        </group>
      </group>
      <mesh material={mats.keys} geometry={nodes.keyboard.geometry} position={[1.79, 0, 3.45]} />
      <group position={[0, -0.1, 3.39]}>
        <mesh ref={baseRef} material={mats.aluminium} geometry={nodes.Cube002.geometry} castShadow receiveShadow />
        <mesh material={mats.trackpad} geometry={nodes.Cube002_1.geometry} />
      </group>
      <mesh material={mats.touchbar} geometry={nodes.touchbar.geometry} position={[0, -0.03, 1.2]} />
      <KeyGlow pulse={props.state.keyPulse} lastChar={lastChar} />
    </group>
  );
}

/* ---------- Handy ---------- */

const PHONE = { w: 2.05, d: 4.3, h: 0.2, screenW: 1.9, screenD: 4.12 };

function Phone({ props, mats }: { props: Scene3DProps; mats: ReturnType<typeof useMaterials> }) {
  const on = props.state.notify !== null;
  const level = useRef(0);
  useFrame((_, dt) => {
    level.current = THREE.MathUtils.damp(level.current, on ? 1 : 0, on ? 5 : 2.5, dt);
    const v = level.current * 0.55;
    mats.phoneLit.color.setRGB(v * 0.9, v * 0.92, v);
  });
  const scale = (PHONE.screenW * HTML_PX_PER_UNIT) / 300;
  return (
    <group position={[7.1, TABLE_Y + PHONE.h / 2, 4.3]} rotation-y={-0.28}>
      <RoundedBox args={[PHONE.w, PHONE.h, PHONE.d]} radius={0.09} smoothness={4} material={mats.phoneFrame} castShadow />
      <RoundedBox args={[PHONE.w - 0.05, 0.02, PHONE.d - 0.05]} radius={0.01} smoothness={2} position={[0, PHONE.h / 2 - 0.004, 0]} material={mats.phoneGlass} />
      <mesh rotation-x={-Math.PI / 2} position={[0, PHONE.h / 2 + 0.008, 0]} material={mats.phoneLit}>
        <planeGeometry args={[PHONE.screenW, PHONE.screenD]} />
      </mesh>
      <Html transform position={[0, PHONE.h / 2 + 0.012, 0]} rotation-x={-Math.PI / 2} scale={scale} zIndexRange={[19, 0]} className="lt-html">
        <PhoneScreen scene={props.scene} notify={props.state.notify} sender={props.config.bot.notifySender} />
      </Html>
    </group>
  );
}

/* ---------- Notizbuch + Stift ---------- */

function Desk({ mats }: { mats: ReturnType<typeof useMaterials> }) {
  const fabric = useNoiseTexture(256, 60, 3, 1, 230);
  useMemo(() => fabric.repeat.set(3, 4), [fabric]);
  return (
    <group position={[-8.0, TABLE_Y, 3.7]} rotation-y={0.14}>
      {/* Seitenblock */}
      <RoundedBox args={[4.15, 0.26, 5.9]} radius={0.03} smoothness={2} position={[0.04, 0.15, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#ddd6c6" roughness={0.95} />
      </RoundedBox>
      {/* Einband unten / oben (Stoff) */}
      <RoundedBox args={[4.3, 0.04, 6.05]} radius={0.015} smoothness={2} position={[0, 0.02, 0]} castShadow>
        <meshStandardMaterial color="#1f2023" roughness={1} roughnessMap={fabric} bumpMap={fabric} bumpScale={0.6} />
      </RoundedBox>
      <RoundedBox args={[4.3, 0.04, 6.05]} radius={0.015} smoothness={2} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1f2023" roughness={1} roughnessMap={fabric} bumpMap={fabric} bumpScale={0.6} />
      </RoundedBox>
      {/* Gummiband */}
      <mesh position={[1.7, 0.16, 0]}>
        <boxGeometry args={[0.13, 0.34, 6.07]} />
        <meshStandardMaterial color="#141416" roughness={0.7} />
      </mesh>
      {/* Stift auf dem Notizbuch */}
      <group position={[-0.3, 0.44, 0.3]} rotation={[0, 0.55, Math.PI / 2]}>
        <mesh material={mats.penMetal} castShadow>
          <cylinderGeometry args={[0.105, 0.105, 3.6, 32]} />
        </mesh>
        <mesh material={mats.penBlack} position={[0, 2.0, 0]}>
          <cylinderGeometry args={[0.105, 0.105, 0.4, 32]} />
        </mesh>
        <mesh material={mats.penMetal} position={[0, -2.05, 0]} rotation-z={Math.PI}>
          <coneGeometry args={[0.105, 0.5, 32]} />
        </mesh>
        <mesh material={mats.penMetal} position={[0.13, 1.3, 0]}>
          <boxGeometry args={[0.04, 1.1, 0.07]} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- Licht ---------- */

function Lights({ night }: { night: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useFrame((_, dt) => {
    const k = night ? 0.9 : 3.2;
    if (key.current) key.current.intensity = THREE.MathUtils.damp(key.current.intensity, k, 2, dt);
    if (rim.current) rim.current.intensity = THREE.MathUtils.damp(rim.current.intensity, night ? 0.5 : 1.3, 2, dt);
    scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity, night ? 0.1 : 0.26, 2, dt);
  });
  return (
    <>
      <directionalLight
        ref={key}
        position={[-7, 15, 7]}
        intensity={2.1}
        color="#fff8f0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={9}
        shadow-blurSamples={16}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={45}
      />
      {/* Kantenlicht von hinten für die Lichtkante am Deckel */}
      <directionalLight ref={rim} position={[3, 7, -14]} intensity={1.3} color="#e8eeff" />
    </>
  );
}

/* ---------- Kamera ---------- */

const CAMERA = {
  desktop: { pos: new THREE.Vector3(0, 9.8, 22.5), target: new THREE.Vector3(-0.2, 1.7, 2.4), fov: 30 },
  // Mobil: senkrecht vor dem Display (Displaymitte ≈ 0 | 2,78 | −0,74, Deckel 20,6° nach hinten geneigt)
  compact: { pos: new THREE.Vector3(0, 7.62, 13.25), target: new THREE.Vector3(0, 2.5, -0.35), fov: 30 },
};

function CameraRig({ variant, pointer }: { variant: SiteVariant; pointer: RefObject<{ x: number; y: number }> }) {
  const cfg = CAMERA[variant];
  const smooth = useRef({ x: 0, y: 0 });
  const offset = useMemo(() => cfg.pos.clone().sub(cfg.target), [cfg]);
  const spherical = useMemo(() => new THREE.Spherical().setFromVector3(offset), [offset]);
  const tmp = useMemo(() => new THREE.Spherical(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, clock }, dt) => {
    const t = clock.elapsedTime;
    const p = pointer.current ?? { x: 0, y: 0 };
    smooth.current.x = THREE.MathUtils.damp(smooth.current.x, p.x, 2.2, dt);
    smooth.current.y = THREE.MathUtils.damp(smooth.current.y, p.y, 2.2, dt);
    const deg = Math.PI / 180;
    // Ruhiges Atmen: langsames Schwenken (±2°), leichtes Heben/Senken, minimale Fahrt
    const yaw = Math.sin(t * 0.11) * 2 * deg + smooth.current.x * 4 * deg;
    const pitch = Math.sin(t * 0.083 + 1) * 0.8 * deg - smooth.current.y * 2.5 * deg;
    const dolly = 1 + Math.sin(t * 0.06) * 0.012;
    tmp.set(spherical.radius * dolly, spherical.phi + pitch, spherical.theta + yaw);
    v.setFromSpherical(tmp).add(cfg.target);
    camera.position.copy(v);
    camera.lookAt(cfg.target);
  });
  return null;
}

/* ---------- Post-Processing ---------- */

function Effects({ quality, night, variant }: { quality: number; night: boolean; variant: SiteVariant }) {
  const dof = quality >= 2 && variant === 'desktop';
  const bloom = quality >= 1;
  const gl = useThree((st) => st.gl);
  // Mit Post-Processing übernimmt der ToneMapping-Effekt das ACES-Mapping (sonst würden Vignette/Korn auf HDR-Werten arbeiten)
  useEffect(() => {
    gl.toneMapping = THREE.NoToneMapping;
    return () => {
      gl.toneMapping = THREE.ACESFilmicToneMapping;
    };
  }, [gl]);
  return (
    <EffectComposer key={`fx-${quality}-${variant}`} multisampling={quality >= 2 ? 4 : 0} enableNormalPass={false}>
      {[
        dof ? <DepthOfField key="dof" target={[0, 2.3, 0.9]} focalLength={0.018} bokehScale={2.2} /> : null,
        bloom ? <Bloom key="bloom" mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={night ? 0.55 : 0.32} radius={0.6} /> : null,
        <ToneMapping key="tm" mode={ToneMappingMode.ACES_FILMIC} />,
        <Vignette key="vig" offset={0.28} darkness={night ? 0.62 : 0.5} />,
        <Noise key="noise" opacity={0.045} blendFunction={BlendFunction.OVERLAY} />,
      ].filter((e): e is React.JSX.Element => e !== null)}
    </EffectComposer>
  );
}

/* ---------- Szene ---------- */

function ReadySignal({ onReady }: { onReady?: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    // Schatten sind statisch: einmal berechnen, dann einfrieren (spart viel GPU-Zeit)
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    const id = requestAnimationFrame(() => onReady?.());
    return () => cancelAnimationFrame(id);
  }, [gl, onReady]);
  return null;
}

export default function Scene3D(props: Scene3DProps) {
  const { variant, active, scene } = props;
  const night = !!scene.night;
  // ?q=0|1|2 erzwingt eine Qualitätsstufe, ?q=-1 schaltet Post-Processing ganz ab (nur zum Prüfen)
  const forcedQ = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('q') : null;
  const [quality, setQuality] = useState(forcedQ !== null ? Number(forcedQ) : variant === 'compact' ? 1 : 2);
  const mats = useMaterials();
  const cam = CAMERA[variant];

  return (
    <Canvas
      className="lt-canvas"
      dpr={[1, 2]}
      shadows
      frameloop={active ? 'always' : 'never'}
      camera={{ position: cam.pos.toArray(), fov: cam.fov, near: 0.5, far: 90 }}
      gl={{ antialias: false, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl, events }) => {
        gl.toneMappingExposure = 1;
        events.disconnect?.(); // keine 3D-Klick-Events nötig, spart Raycasting
      }}
    >
      <color attach="background" args={['#0a0817']} />
      <fog attach="fog" args={['#0a0817', 20, 52]} />
      <PerformanceMonitor flipflops={3} onDecline={() => forcedQ === null && setQuality((q) => Math.max(0, q - 1))} onFallback={() => forcedQ === null && setQuality(0)}>
        <Suspense fallback={null}>
          <Environment files={HDRI_URL} environmentIntensity={0.26} environmentRotation={[0, Math.PI * 0.35, 0]} />
          <Lights night={night} />
          <Table />
          <Laptop props={props} night={night} mats={mats} />
          {variant === 'desktop' && (
            <>
              <Phone props={props} mats={mats} />
              <Desk mats={mats} />
            </>
          )}
          {/* drei-ContactShadows bildet mit three r187 in der Tiefe gespiegelt ab; die gespiegelte Gruppe gleicht das aus. */}
            <group scale={[1, 1, -1]} position={[0, 0, 2 * CS_Z]}>
              <ContactShadows position={[0, TABLE_Y + 0.005, CS_Z]} scale={[40, 22]} far={4} blur={2.4} opacity={0.75} resolution={1024} frames={1} color="#000000" />
            </group>
          <CameraRig variant={variant} pointer={props.pointer} />
          {quality >= 0 && <Effects quality={quality} night={night} variant={variant} />}
          <ReadySignal onReady={props.onReady} />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}

useGLTF.preload(MODEL_URL);
