import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface HeroScene3DProps {
  reducedMotion?: boolean;
}

const _targetRot = { x: 0, y: 0 };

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

export const HeroScene3D: React.FC<HeroScene3DProps> = ({ reducedMotion = false }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 560;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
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
    scene.fog = new THREE.FogExp2(0x070d0b, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 9.5);

    // Warm/cool studio rig
    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(6, 7, 8);
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(0x4ad6a2, 0x0b1713, 1.1);
    scene.add(hemi);

    const rimLight = new THREE.DirectionalLight(0xb6e35c, 1.1);
    rimLight.position.set(-7, 2, -6);
    scene.add(rimLight);

    // Central composite circular artifact group
    const rootGroup = new THREE.Group();
    rootGroup.position.set(2.4, 0, -0.5);
    scene.add(rootGroup);

    const emeraldMat = new THREE.MeshPhysicalMaterial({
      color: 0x10b981,
      metalness: 0.15,
      roughness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.15,
    });

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4b47c,
      metalness: 0.9,
      roughness: 0.28,
    });

    const oakMat = new THREE.MeshStandardMaterial({
      color: 0x5d442d,
      metalness: 0.05,
      roughness: 0.72,
    });

    const limeEmissiveMat = new THREE.MeshStandardMaterial({
      color: 0xb6e35c,
      emissive: 0x7aa832,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.1,
    });

    // Primary circular ring assembly (multi-part)
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.06, 24, 96), emeraldMat);
    outerRing.rotation.x = Math.PI * 0.22;
    rootGroup.add(outerRing);

    const innerBrassRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.032, 18, 84), brassMat);
    innerBrassRing.rotation.y = Math.PI * 0.32;
    innerBrassRing.rotation.x = -Math.PI * 0.18;
    rootGroup.add(innerBrassRing);

    const timberRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.11, 16, 64), oakMat);
    timberRing.rotation.x = Math.PI * 0.5;
    rootGroup.add(timberRing);

    // Core faceted botanical crystal
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), emeraldMat);
    rootGroup.add(core);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 32, 1, true), brassMat);
    collar.rotation.x = 0.25;
    rootGroup.add(collar);

    // Floating orbital node satellites
    const orbiters: THREE.Mesh[] = [];
    const nodeGeo = new THREE.IcosahedronGeometry(0.14, 0);
    for (let i = 0; i < 7; i++) {
      const mat = i % 2 === 0 ? limeEmissiveMat : brassMat;
      const orb = new THREE.Mesh(nodeGeo, mat);
      const angle = (i / 7) * Math.PI * 2;
      orb.position.set(Math.cos(angle) * 2.3, Math.sin(angle) * 0.9, Math.sin(angle) * 2.3);
      orbiters.push(orb);
      rootGroup.add(orb);
    }

    // Instanced subtle atmospheric dust particles
    const particleCount = 110;
    const pGeo = new THREE.OctahedronGeometry(0.03, 0);
    const pMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.45,
    });
    const instanced = new THREE.InstancedMesh(pGeo, pMat, particleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < particleCount; i++) {
      const r = 1.6 + (i % 9) * 0.55;
      const theta = (i * 1.6180339) * Math.PI * 2;
      const y = ((i % 15) - 7) * 0.42;
      dummy.position.set(Math.cos(theta) * r - 1.2, y, Math.sin(theta) * r - 1.2);
      const scale = 0.5 + (i % 4) * 0.28;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
    instanced.computeBoundingSphere();
    scene.add(instanced);

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion) return;
      _targetRot.y = ((e.clientX / window.innerWidth) - 0.5) * 0.5;
      _targetRot.x = ((e.clientY / window.innerHeight) - 0.5) * 0.3;
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 560;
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

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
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

      if (!reducedMotion) {
        outerRing.rotation.z = elapsed * 0.14;
        innerBrassRing.rotation.z = -elapsed * 0.19;
        timberRing.rotation.z = elapsed * 0.1;
        core.rotation.y = elapsed * 0.25;
        core.rotation.x = Math.sin(elapsed * 0.4) * 0.2;
        instanced.rotation.y = elapsed * 0.025;

        orbiters.forEach((orb, idx) => {
          const a = elapsed * 0.24 + (idx / 7) * Math.PI * 2;
          orb.position.set(
            Math.cos(a) * 2.32,
            Math.sin(a * 1.5 + idx) * 0.65,
            Math.sin(a) * 2.32
          );
        });

        rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, _targetRot.y, 2.5, dt);
        rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, _targetRot.x, 2.5, dt);
      }

      renderer.render(scene, camera);

      if (reducedMotion) return;
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('resize', onResize);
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
  }, [reducedMotion]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
};
