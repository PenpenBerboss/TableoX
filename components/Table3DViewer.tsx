'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type TableFinish = 'oak' | 'walnut' | 'marble';
export type CameraPreset = 'perspective' | 'top' | 'front';

interface Table3DViewerProps {
  seats: number;
  tableLabel?: string;
  heightClass?: string;
  initialFinish?: TableFinish;
  showControls?: boolean;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  perspective: { pos: [3.2, 2.55, 3.6], target: [0, 0.55, 0] },
  top: { pos: [0.01, 5.2, 0.9], target: [0, 0.4, 0] },
  front: { pos: [0, 1.75, 4.4], target: [0, 0.65, 0] },
};

function createProceduralSurfaceTexture(finish: TableFinish, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  if (finish === 'marble') {
    ctx.fillStyle = '#F6F4FA';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 24; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(124, 92, 191, 0.14)' : 'rgba(120, 114, 138, 0.11)';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      const startY = Math.random() * 512;
      ctx.moveTo(0, startY);
      ctx.bezierCurveTo(170, startY + (Math.random() - 0.5) * 140, 340, startY + (Math.random() - 0.5) * 140, 512, startY + (Math.random() - 0.5) * 100);
      ctx.stroke();
    }
  } else {
    const base = finish === 'oak' ? '#D7B996' : '#6A4936';
    const grain = finish === 'oak' ? 'rgba(130, 92, 52, 0.14)' : 'rgba(42, 24, 15, 0.22)';
    const highlight = finish === 'oak' ? 'rgba(255, 244, 226, 0.14)' : 'rgba(155, 110, 82, 0.12)';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      ctx.strokeStyle = y % 9 === 0 ? highlight : grain;
      ctx.lineWidth = 1 + (y % 4 === 0 ? 1 : 0);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 64) {
        const wave = Math.sin(x * 0.015 + y * 0.09) * 3.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = Math.min(8, maxAnisotropy || 1);
  texture.needsUpdate = true;
  return texture;
}

function createRoundedRectShape(w: number, d: number, r: number): THREE.Shape {
  const hw = w / 2;
  const hd = d / 2;
  const radius = Math.min(r, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + radius, -hd);
  shape.lineTo(hw - radius, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + radius);
  shape.lineTo(hw, hd - radius);
  shape.quadraticCurveTo(hw, hd, hw - radius, hd);
  shape.lineTo(-hw + radius, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - radius);
  shape.lineTo(-hw, -hd + radius);
  shape.quadraticCurveTo(-hw, -hd, -hw + radius, -hd);
  return shape;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    grad.addColorStop(0, 'rgba(31, 24, 48, 0.22)');
    grad.addColorStop(0.55, 'rgba(92, 68, 150, 0.08)');
    grad.addColorStop(1, 'rgba(244, 241, 250, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildChair(
  upholsteryMat: THREE.MeshStandardMaterial,
  legMat: THREE.MeshStandardMaterial,
  trimMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();

  // Seat cushion (rounded box via extrude)
  const seatShape = createRoundedRectShape(0.44, 0.42, 0.09);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  seatGeo.rotateX(Math.PI / 2);
  const seatMesh = new THREE.Mesh(seatGeo, upholsteryMat);
  seatMesh.position.y = 0.48;
  seatMesh.castShadow = true;
  seatMesh.receiveShadow = true;
  group.add(seatMesh);

  // Curved backrest
  const backGeo = new THREE.BoxGeometry(0.42, 0.34, 0.065);
  const backMesh = new THREE.Mesh(backGeo, upholsteryMat);
  backMesh.position.set(0, 0.72, -0.18);
  backMesh.rotation.x = -0.1;
  backMesh.castShadow = true;
  group.add(backMesh);

  // Subtle mint accent piping bar across back top
  const pipeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8);
  pipeGeo.rotateZ(Math.PI / 2);
  const pipeMesh = new THREE.Mesh(pipeGeo, trimMat);
  pipeMesh.position.set(0, 0.89, -0.2);
  group.add(pipeMesh);

  // 4 tapered legs sitting flush at y = 0
  const legGeo = new THREE.CylinderGeometry(0.018, 0.012, 0.46, 10);
  const offsets: Array<[number, number, number, number]> = [
    [-0.17, 0.15, 0.05, -0.05],
    [0.17, 0.15, 0.05, 0.05],
    [-0.17, -0.16, -0.06, -0.05],
    [0.17, -0.16, -0.06, 0.05],
  ];
  offsets.forEach(([x, z, rx, rz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x, 0.225, z);
    leg.rotation.set(rx, 0, rz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Support spine connecting seat to backrest
  const spineGeo = new THREE.BoxGeometry(0.04, 0.24, 0.03);
  [-0.12, 0.12].forEach((sx) => {
    const spine = new THREE.Mesh(spineGeo, legMat);
    spine.position.set(sx, 0.57, -0.16);
    spine.rotation.x = -0.12;
    group.add(spine);
  });

  return group;
}

function buildPlaceSetting(
  plateMat: THREE.MeshStandardMaterial,
  napkinMat: THREE.MeshStandardMaterial,
  glassMat: THREE.MeshPhysicalMaterial
): THREE.Group {
  const g = new THREE.Group();

  // Ceramic dinner plate
  const plateGeo = new THREE.CylinderGeometry(0.14, 0.1, 0.022, 24);
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.y = 0.011;
  plate.receiveShadow = true;
  plate.castShadow = true;
  g.add(plate);

  // Subtle inner plate rim
  const innerGeo = new THREE.CylinderGeometry(0.098, 0.095, 0.026, 20);
  const inner = new THREE.Mesh(innerGeo, plateMat);
  inner.position.y = 0.012;
  g.add(inner);

  // Mint sage folded napkin
  const napkinGeo = new THREE.BoxGeometry(0.11, 0.014, 0.065);
  const napkin = new THREE.Mesh(napkinGeo, napkinMat);
  napkin.position.set(0, 0.028, 0.01);
  napkin.rotation.y = 0.12;
  g.add(napkin);

  // Glass tumbler
  const glassGeo = new THREE.CylinderGeometry(0.034, 0.028, 0.095, 16);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(0.16, 0.048, -0.08);
  g.add(glass);

  return g;
}

function buildCenterPiece(
  accentMat: THREE.MeshStandardMaterial,
  bodyMat: THREE.MeshStandardMaterial,
  screenMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();

  // Sleek ordering tablet stand
  const baseGeo = new THREE.BoxGeometry(0.16, 0.015, 0.11);
  const base = new THREE.Mesh(baseGeo, bodyMat);
  base.position.set(0.08, 0.008, 0);
  g.add(base);

  const screenGeo = new THREE.BoxGeometry(0.19, 0.14, 0.014);
  const screen = new THREE.Mesh(screenGeo, bodyMat);
  screen.position.set(0.08, 0.08, -0.01);
  screen.rotation.x = -0.35;
  screen.castShadow = true;
  g.add(screen);

  const faceGeo = new THREE.PlaneGeometry(0.165, 0.115);
  const face = new THREE.Mesh(faceGeo, screenMat);
  face.position.set(0.08, 0.081, -0.001);
  face.rotation.x = -0.35;
  g.add(face);

  // Minimal ceramic vase with subtle lavender bud
  const vaseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.03, 0),
      new THREE.Vector2(0.055, 0.05),
      new THREE.Vector2(0.045, 0.13),
      new THREE.Vector2(0.028, 0.17),
    ],
    18
  );
  const vase = new THREE.Mesh(vaseGeo, accentMat);
  vase.position.set(-0.14, 0, -0.02);
  vase.castShadow = true;
  g.add(vase);

  const budGeo = new THREE.SphereGeometry(0.034, 12, 12);
  const bud = new THREE.Mesh(budGeo, new THREE.MeshStandardMaterial({ color: 0x0e9f84, roughness: 0.65 }));
  bud.position.set(-0.14, 0.21, -0.02);
  g.add(bud);

  return g;
}

export default function Table3DViewer({
  seats,
  tableLabel = 'Table',
  heightClass = 'h-[300px] sm:h-[360px]',
  initialFinish = 'oak',
  showControls = true,
}: Table3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [finish, setFinish] = useState<TableFinish>(initialFinish);
  const [preset, setPreset] = useState<CameraPreset>('perspective');
  const [dockOpen, setDockOpen] = useState<boolean>(true);

  const sceneRef = useRef<{
    rebuild: (seatCount: number, matFinish: TableFinish) => void;
    goToPreset: (p: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F5F2FB');
    scene.fog = new THREE.Fog('#F5F2FB', 9, 20);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.perspective.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Balanced warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf6f3ff, 0xddd4ec, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.85);
    keyLight.position.set(4.5, 6.5, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd7c7f5, 0.7);
    rimLight.position.set(-4, 3.5, -4);
    scene.add(rimLight);

    // Subtle studio floor
    const floorGeo = new THREE.CircleGeometry(9, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1fa,
      roughness: 0.92,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);

    // Soft contact shadow plane
    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(4.2, 3.2);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.y = 0.015;
    scene.add(shadowPlane);

    const tableAssembly = new THREE.Group();
    scene.add(tableAssembly);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.perspective.target);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.update();

    let currentCamTargetPos = new THREE.Vector3(...CAMERA_PRESETS.perspective.pos);
    let currentLookTarget = new THREE.Vector3(...CAMERA_PRESETS.perspective.target);
    let isTransitioning = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let activeTexture: THREE.CanvasTexture | null = null;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (isTransitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, currentCamTargetPos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, currentCamTargetPos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, currentCamTargetPos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, currentLookTarget.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, currentLookTarget.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, currentLookTarget.z, 7, delta);

          if (
            camera.position.distanceTo(currentCamTargetPos) < 0.02 &&
            controls.target.distanceTo(currentLookTarget) < 0.02
          ) {
            isTransitioning = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      isTransitioning = false;
    });

    const clearGroup = (group: THREE.Group) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material.dispose();
          }
        }
      });
      group.clear();
    };

    const rebuild = (seatCount: number, matFinish: TableFinish) => {
      clearGroup(tableAssembly);
      if (activeTexture) {
        activeTexture.dispose();
        activeTexture = null;
      }

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      activeTexture = createProceduralSurfaceTexture(matFinish, maxAniso);

      const topMat = new THREE.MeshStandardMaterial({
        map: activeTexture,
        roughness: matFinish === 'marble' ? 0.22 : matFinish === 'walnut' ? 0.42 : 0.55,
        metalness: matFinish === 'marble' ? 0.06 : 0.02,
      });

      const legMat = new THREE.MeshStandardMaterial({
        color: 0x2a213d,
        roughness: 0.3,
        metalness: 0.78,
      });

      const upholsteryMat = new THREE.MeshStandardMaterial({
        color: 0x8d70cc,
        roughness: 0.85,
        metalness: 0.04,
      });

      const mintTrimMat = new THREE.MeshStandardMaterial({
        color: 0x0e9f84,
        roughness: 0.4,
        metalness: 0.2,
      });

      const plateMat = new THREE.MeshStandardMaterial({
        color: 0xfbfafe,
        roughness: 0.18,
        metalness: 0.05,
      });

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xe6f8f4,
        roughness: 0.08,
        metalness: 0,
        transparent: true,
        opacity: isSoftwareGl ? 0.38 : 0.52,
        clearcoat: 1.0,
      });

      const tabletScreenMat = new THREE.MeshStandardMaterial({
        color: 0x9b80d8,
        emissive: 0x5c3e9e,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      });

      const clamped = Math.max(1, Math.min(8, Math.round(seatCount)));
      const tableY = 0.76;

      if (clamped <= 2) {
        // Bistro round pedestal table
        const radius = 0.58;
        const topGeo = new THREE.CylinderGeometry(radius, radius * 0.98, 0.055, 36);
        const top = new THREE.Mesh(topGeo, topMat);
        top.position.y = tableY;
        top.castShadow = true;
        top.receiveShadow = true;
        tableAssembly.add(top);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, tableY - 0.03, 18), legMat);
        pole.position.y = (tableY - 0.03) / 2 + 0.02;
        pole.castShadow = true;
        tableAssembly.add(pole);

        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.035, 24), legMat);
        foot.position.y = 0.018;
        foot.castShadow = true;
        tableAssembly.add(foot);

        shadowPlane.scale.set(0.62, 0.62, 1);

        const angles = clamped === 1 ? [0] : [Math.PI / 2, -Math.PI / 2];
        angles.forEach((a) => {
          const dist = radius + 0.3;
          const chair = buildChair(upholsteryMat, legMat, mintTrimMat);
          chair.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
          chair.rotation.y = a + Math.PI;
          tableAssembly.add(chair);

          const setting = buildPlaceSetting(plateMat, mintTrimMat, glassMat);
          setting.position.set(Math.sin(a) * (radius - 0.22), tableY + 0.028, Math.cos(a) * (radius - 0.22));
          setting.rotation.y = a + Math.PI;
          tableAssembly.add(setting);
        });
      } else {
        // Rectangular rounded table scaled by seat count
        const isSmallRect = clamped <= 4;
        const w = isSmallRect ? 1.48 : clamped <= 6 ? 2.12 : 2.65;
        const d = isSmallRect ? 1.05 : 1.12;
        const shape = createRoundedRectShape(w, d, 0.16);
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: 0.055,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.012,
          bevelSegments: 2,
        });
        geo.rotateX(Math.PI / 2);
        const top = new THREE.Mesh(geo, topMat);
        top.position.y = tableY + 0.025;
        top.castShadow = true;
        top.receiveShadow = true;
        tableAssembly.add(top);

        // 4 sturdy angled metal legs
        const legGeo = new THREE.CylinderGeometry(0.032, 0.022, tableY, 14);
        const lx = w / 2 - 0.18;
        const lz = d / 2 - 0.18;
        [
          [-lx, -lz],
          [lx, -lz],
          [-lx, lz],
          [lx, lz],
        ].forEach(([x, z]) => {
          const leg = new THREE.Mesh(legGeo, legMat);
          leg.position.set(x, tableY / 2, z);
          leg.castShadow = true;
          tableAssembly.add(leg);
        });

        shadowPlane.scale.set(w / 2.6 + 0.35, d / 1.8 + 0.35, 1);

        // Compute harmonious chair coordinates around the perimeter
        const chairPositions: Array<{ x: number; z: number; rot: number }> = [];
        if (clamped === 3) {
          chairPositions.push(
            { x: -0.35, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0.35, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0, z: -(d / 2 + 0.34), rot: 0 }
          );
        } else if (clamped === 4) {
          chairPositions.push(
            { x: -0.38, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0.38, z: d / 2 + 0.34, rot: Math.PI },
            { x: -0.38, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0.38, z: -(d / 2 + 0.34), rot: 0 }
          );
        } else if (clamped === 5) {
          chairPositions.push(
            { x: -0.58, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0.58, z: d / 2 + 0.34, rot: Math.PI },
            { x: -0.38, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0.38, z: -(d / 2 + 0.34), rot: 0 }
          );
        } else if (clamped === 6) {
          chairPositions.push(
            { x: -0.62, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0.62, z: d / 2 + 0.34, rot: Math.PI },
            { x: -0.62, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0.62, z: -(d / 2 + 0.34), rot: 0 }
          );
        } else if (clamped === 7) {
          chairPositions.push(
            { x: -0.78, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0.78, z: d / 2 + 0.34, rot: Math.PI },
            { x: -0.78, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0.78, z: -(d / 2 + 0.34), rot: 0 },
            { x: -(w / 2 + 0.34), z: 0, rot: Math.PI / 2 }
          );
        } else {
          chairPositions.push(
            { x: -0.78, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0, z: d / 2 + 0.34, rot: Math.PI },
            { x: 0.78, z: d / 2 + 0.34, rot: Math.PI },
            { x: -0.78, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0, z: -(d / 2 + 0.34), rot: 0 },
            { x: 0.78, z: -(d / 2 + 0.34), rot: 0 },
            { x: -(w / 2 + 0.34), z: 0, rot: Math.PI / 2 },
            { x: w / 2 + 0.34, z: 0, rot: -Math.PI / 2 }
          );
        }

        chairPositions.forEach(({ x, z, rot }) => {
          const chair = buildChair(upholsteryMat, legMat, mintTrimMat);
          chair.position.set(x, 0, z);
          chair.rotation.y = rot;
          tableAssembly.add(chair);

          const setting = buildPlaceSetting(plateMat, mintTrimMat, glassMat);
          // Inset place setting nicely onto the table top
          const sx = x === -(w / 2 + 0.34) ? -w / 2 + 0.24 : x === w / 2 + 0.34 ? w / 2 - 0.24 : x;
          const sz = Math.abs(z) > d / 2 ? Math.sign(z) * (d / 2 - 0.24) : z;
          setting.position.set(sx, tableY + 0.036, sz);
          setting.rotation.y = rot;
          tableAssembly.add(setting);
        });
      }

      // Centerpiece ordering tablet & ceramic vase
      const center = buildCenterPiece(plateMat, legMat, tabletScreenMat);
      center.position.y = tableY + 0.036;
      tableAssembly.add(center);

      // Pull camera gently back for larger banquet tables
      const zoomScale = clamped >= 7 ? 1.32 : clamped >= 5 ? 1.15 : 1.0;
      currentCamTargetPos.set(
        CAMERA_PRESETS[preset].pos[0] * zoomScale,
        CAMERA_PRESETS[preset].pos[1] * zoomScale,
        CAMERA_PRESETS[preset].pos[2] * zoomScale
      );
      isTransitioning = true;
      requestRender();
    };

    const goToPreset = (p: CameraPreset) => {
      const zoomScale = seats >= 7 ? 1.32 : seats >= 5 ? 1.15 : 1.0;
      currentCamTargetPos.set(
        CAMERA_PRESETS[p].pos[0] * zoomScale,
        CAMERA_PRESETS[p].pos[1] * zoomScale,
        CAMERA_PRESETS[p].pos[2] * zoomScale
      );
      currentLookTarget.set(...CAMERA_PRESETS[p].target);
      isTransitioning = true;
      requestRender();
    };

    sceneRef.current = { rebuild, goToPreset };
    rebuild(seats, finish);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 500;
      const nh = container.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      clearGroup(tableAssembly);
      floorGeo.dispose();
      floorMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      shadowTex.dispose();
      if (activeTexture) activeTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.rebuild(seats, finish);
  }, [seats, finish]);

  const handlePreset = (p: CameraPreset) => {
    setPreset(p);
    sceneRef.current?.goToPreset(p);
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#E3DBF4] bg-[#F5F2FB]`}>
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Info Label */}
      <div className="absolute top-3.5 left-3.5 pointer-events-none select-none flex items-center gap-2 bg-white/95 border border-[#E3DBF4] rounded-xl px-3 py-1.5 text-xs">
        <span className="font-black text-[#1F1830]">{tableLabel}</span>
        <span className="text-[#8E84A5]">·</span>
        <span className="font-bold text-[#7C5CBF] tabular-nums">
          {seats} {seats > 1 ? 'places' : 'place'}
        </span>
      </div>

      {/* Collapsible Bottom Control Dock (no backdrop-filter over WebGL) */}
      {showControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[94%] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1 px-2.5 py-0.5 rounded-t-lg bg-white/95 border border-[#E3DBF4] border-b-0 text-[10px] font-bold text-[#655B7A] hover:text-[#7C5CBF] cursor-pointer flex items-center gap-1"
          >
            <i className={`fa-solid ${dockOpen ? 'fa-chevron-down' : 'fa-chevron-up'} text-[9px]`} aria-hidden="true" />
            {dockOpen ? 'Masquer' : 'Options 3D'}
          </button>
          {dockOpen && (
            <div className="bg-white/95 border border-[#E3DBF4] rounded-xl px-2.5 py-1.5 shadow-sm flex flex-wrap items-center justify-center gap-2">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'oak', label: 'Chêne', color: '#D7B996' },
                    { id: 'walnut', label: 'Noyer', color: '#6A4936' },
                    { id: 'marble', label: 'Marbre', color: '#F0ECF7' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFinish(f.id)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      finish === f.id
                        ? 'bg-[#F2EDFC] text-[#6343A8]'
                        : 'text-[#655B7A] hover:bg-[#FAF9FD]'
                    }`}
                    title={f.label}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: f.color }}
                    />
                    <span className="hidden sm:inline">{f.label}</span>
                  </button>
                ))}
              </div>

              <span className="h-4 w-px bg-[#E3DBF4] hidden sm:block" />

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'perspective', label: '3D' },
                    { id: 'top', label: 'Dessus' },
                    { id: 'front', label: 'Face' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handlePreset(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      preset === c.id
                        ? 'bg-[#7C5CBF] text-white'
                        : 'text-[#655B7A] hover:bg-[#F2EDFC]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
