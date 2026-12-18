import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Pause, Play, RotateCcw } from 'lucide-react';
import { UNIVERSE_STAGES } from '../data/demoData';

interface CircularUniverse3DProps {
  selectedStageId: string;
  onSelectStage: (stageId: string) => void;
  reducedMotion?: boolean;
}

const _camTarget = new THREE.Vector3();
const _origin = new THREE.Vector3(0, 0, 0);

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createPlanetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0c2b22');
  grad.addColorStop(0.5, '#09221b');
  grad.addColorStop(1, '#071712');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle botanical continents
  ctx.fillStyle = '#1b5d44';
  const blobs = [
    [95, 95, 58, 36],
    [165, 145, 42, 48],
    [285, 92, 66, 38],
    [355, 130, 50, 32],
    [430, 170, 38, 26],
  ];
  blobs.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });

  // Longitude/latitude contour grid
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CircularUniverse3D: React.FC<CircularUniverse3DProps> = ({
  selectedStageId,
  onSelectStage,
  reducedMotion = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef(selectedStageId);
  const onSelectRef = useRef(onSelectStage);
  const playingRef = useRef(!reducedMotion);
  const resetFlagRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(!reducedMotion);
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    selectedRef.current = selectedStageId;
  }, [selectedStageId]);

  useEffect(() => {
    onSelectRef.current = onSelectStage;
  }, [onSelectStage]);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 520;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060d0a);
    scene.fog = new THREE.FogExp2(0x060d0a, 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 4.6, 11.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.62;
    const onControlStart = () => {
      resetFlagRef.current = false;
    };
    controls.addEventListener('start', onControlStart);

    // Warm key + cool emerald hemisphere fill + rim
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(7, 9, 8);
    scene.add(keyLight);
    scene.add(new THREE.HemisphereLight(0x5eead4, 0x08130f, 1.0));
    const rim = new THREE.DirectionalLight(0xb6e35c, 0.9);
    rim.position.set(-8, 2, -8);
    scene.add(rim);

    // Central Earth / Ecosystem Core (composite group)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const earthTex = createPlanetTexture();
    earthTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 48, 32),
      new THREE.MeshStandardMaterial({
        map: earthTex,
        roughness: 0.65,
        metalness: 0.15,
      })
    );
    coreGroup.add(earthMesh);

    // Atmospheric shell
    const atmos = new THREE.Mesh(
      new THREE.SphereGeometry(1.68, 32, 24),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
      })
    );
    coreGroup.add(atmos);

    // Brass meridian ring
    const meridian = new THREE.Mesh(
      new THREE.TorusGeometry(2.05, 0.025, 16, 96),
      new THREE.MeshStandardMaterial({ color: 0xcab07e, metalness: 0.9, roughness: 0.25 })
    );
    meridian.rotation.x = Math.PI * 0.35;
    coreGroup.add(meridian);

    // Main circular orbital pathway
    const orbitRadius = 4.4;
    const track = new THREE.Mesh(
      new THREE.TorusGeometry(orbitRadius, 0.035, 16, 128),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x0a6d4d,
        emissiveIntensity: 0.7,
        roughness: 0.35,
      })
    );
    track.rotation.x = Math.PI * 0.5;
    scene.add(track);

    // Subtle secondary inclined ring
    const trackTilt = new THREE.Mesh(
      new THREE.TorusGeometry(orbitRadius * 0.96, 0.012, 12, 96),
      new THREE.MeshBasicMaterial({ color: 0xb6e35c, transparent: true, opacity: 0.35 })
    );
    trackTilt.rotation.x = Math.PI * 0.42;
    trackTilt.rotation.y = Math.PI * 0.15;
    scene.add(trackTilt);

    // 7 interconnected composite stage nodes
    const stageGroups: Array<{ id: string; group: THREE.Group; core: THREE.Mesh; ring: THREE.Mesh }> = [];
    const hitProxies: THREE.Mesh[] = [];
    const proxyGeo = new THREE.SphereGeometry(0.62, 12, 10);
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

    UNIVERSE_STAGES.forEach((stage, idx) => {
      const angle = (idx / UNIVERSE_STAGES.length) * Math.PI * 2 - Math.PI * 0.5;
      const g = new THREE.Group();
      g.position.set(Math.cos(angle) * orbitRadius, 0.15 * Math.sin(angle * 2), Math.sin(angle) * orbitRadius);

      const nodeCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 1),
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(stage.color),
          emissive: new THREE.Color(stage.color),
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.2,
          clearcoat: 0.8,
        })
      );
      g.add(nodeCore);

      const nodeRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.03, 12, 48),
        new THREE.MeshStandardMaterial({
          color: 0xd9e6df,
          metalness: 0.85,
          roughness: 0.22,
        })
      );
      nodeRing.rotation.x = Math.PI * 0.5;
      g.add(nodeRing);

      // Spoke connection line toward central ecosystem
      const spokePoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(-g.position.x * 0.52, -g.position.y * 0.52, -g.position.z * 0.52)];
      const spokeGeo = new THREE.BufferGeometry().setFromPoints(spokePoints);
      const spoke = new THREE.Line(
        spokeGeo,
        new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.28 })
      );
      g.add(spoke);

      // Raycast hit proxy
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.userData = { stageId: stage.id };
      g.add(proxy);
      hitProxies.push(proxy);

      scene.add(g);
      stageGroups.push({ id: stage.id, group: g, core: nodeCore, ring: nodeRing });
    });

    // Moving glowing journey token traveling around the circular economy path
    const traveler = new THREE.Group();
    const travelerBody = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.16, 1),
      new THREE.MeshBasicMaterial({ color: 0xb6e35c })
    );
    const travelerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.015, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })
    );
    traveler.add(travelerBody, travelerHalo);
    scene.add(traveler);

    // Instanced star/resource field
    const fieldCount = 160;
    const fGeo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
    const fMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.4 });
    const field = new THREE.InstancedMesh(fGeo, fMat, fieldCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < fieldCount; i++) {
      const r = 6 + (i % 10) * 1.1;
      const theta = i * 2.39996;
      const y = ((i % 17) - 8) * 0.55;
      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
      dummy.rotation.set(i * 0.2, i * 0.3, 0);
      dummy.updateMatrix();
      field.setMatrixAt(i, dummy.matrix);
    }
    field.computeBoundingSphere();
    scene.add(field);

    // Click raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitProxies, false);
      if (hits.length > 0) {
        const sid = hits[0].object.userData.stageId as string;
        if (sid) onSelectRef.current(sid);
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let journeyAngle = -Math.PI * 0.5;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (playingRef.current) {
        earthMesh.rotation.y += dt * 0.14;
        meridian.rotation.z -= dt * 0.1;
        journeyAngle += dt * 0.42;
      }

      traveler.position.set(Math.cos(journeyAngle) * orbitRadius, 0.22, Math.sin(journeyAngle) * orbitRadius);
      traveler.rotation.y = elapsed * 1.8;
      travelerHalo.rotation.x = elapsed * 2.1;

      stageGroups.forEach((sg, idx) => {
        const active = sg.id === selectedRef.current;
        const targetScale = active ? 1.38 : 1.0;
        sg.group.scale.setScalar(THREE.MathUtils.damp(sg.group.scale.x, targetScale, 6, dt));
        sg.core.rotation.y += dt * (active ? 1.2 : 0.4);
        sg.ring.rotation.z += dt * (active ? 1.0 : 0.25);
        const mat = sg.core.material as THREE.MeshPhysicalMaterial;
        mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, active ? 0.95 : 0.3, 6, dt);
        if (playingRef.current) {
          sg.group.position.y = Math.sin(elapsed * 0.9 + idx * 0.9) * 0.2;
        }
      });

      if (resetFlagRef.current) {
        _camTarget.set(0, 4.6, 11.4);
        camera.position.lerp(_camTarget, 0.12);
        controls.target.lerp(_origin, 0.12);
        if (camera.position.distanceTo(_camTarget) < 0.08) {
          resetFlagRef.current = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      earthTex.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[500px] sm:h-[560px] rounded-2xl overflow-hidden border border-white/10 bg-[#060d0a]">
      {/* Dedicated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal top-left title overlay (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="absolute top-4 left-4 pointer-events-none rounded-lg px-3.5 py-2 bg-[#070d0b]/85 border border-white/10">
        <p className="text-xs text-emerald-300 font-medium">Interactive 3D ecosystem · Drag to orbit · Click any node</p>
      </div>

      {/* Collapsible bottom control dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-[820px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-[#0d1713]/92 border border-white/15 text-[#c8d5cf] hover:text-white transition-colors whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide controls' : 'Show controls'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl bg-[#0b1511]/94 border border-white/12 p-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5 sm:pb-0">
              {UNIVERSE_STAGES.map((stage) => {
                const active = stage.id === selectedStageId;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => onSelectStage(stage.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-500 text-[#050b09]'
                        : 'text-[#b8c5bf] hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {stage.index}. {stage.title}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-[#e4ece8] transition-colors whitespace-nowrap"
                aria-label={isPlaying ? 'Pause orbit animation' : 'Play orbit animation'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetFlagRef.current = true;
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-[#e4ece8] transition-colors whitespace-nowrap"
                aria-label="Reset camera view"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
