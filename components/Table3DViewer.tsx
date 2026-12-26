'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { attachContextLossHandlers, getGraphicsProfile, observeElementVisibility } from '@/lib/webgl';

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
  perspective: { pos: [3.4, 2.55, 3.85], target: [0, 0.72, 0] },
  top: { pos: [0.01, 5.6, 1.0], target: [0, 0.45, 0] },
  front: { pos: [0, 1.85, 4.7], target: [0, 0.76, 0] },
};

function createProceduralSurfaceTexture(finish: TableFinish, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  if (finish === 'marble') {
    ctx.fillStyle = '#F2F4FA';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(71, 74, 240, 0.14)' : 'rgba(130, 114, 100, 0.11)';
      ctx.lineWidth = 1 + (i % 2);
      ctx.beginPath();
      const startY = ((i * 53) % 240) + 8;
      ctx.moveTo(0, startY);
      ctx.bezierCurveTo(85, startY + ((i % 5) - 2) * 18, 170, startY + (((i + 2) % 5) - 2) * 18, 256, startY + ((i % 3) - 1) * 14);
      ctx.stroke();
    }
  } else {
    const base = finish === 'oak' ? '#D7B996' : '#6A4936';
    const grain = finish === 'oak' ? 'rgba(130, 92, 52, 0.14)' : 'rgba(42, 24, 15, 0.22)';
    const highlight = finish === 'oak' ? 'rgba(255, 244, 226, 0.14)' : 'rgba(155, 110, 82, 0.12)';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      ctx.strokeStyle = y % 9 === 0 ? highlight : grain;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 64) {
        const wave = Math.sin(x * 0.03 + y * 0.14) * 2.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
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
    grad.addColorStop(0, 'rgba(20, 22, 43, 0.28)');
    grad.addColorStop(0.55, 'rgba(130, 72, 24, 0.1)');
    grad.addColorStop(1, 'rgba(247, 242, 236, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface SharedTableAssets {
  chairSeatGeo: THREE.ExtrudeGeometry;
  chairBackGeo: THREE.BoxGeometry;
  chairPipeGeo: THREE.CylinderGeometry;
  chairLegGeo: THREE.CylinderGeometry;
  chairSpineGeo: THREE.BoxGeometry;
  plateGeo: THREE.CylinderGeometry;
  innerPlateGeo: THREE.CylinderGeometry;
  napkinGeo: THREE.BoxGeometry;
  glassGeo: THREE.CylinderGeometry;
  hipsGeo: THREE.BoxGeometry;
  chestGeo: THREE.CylinderGeometry;
  shouldersGeo: THREE.CapsuleGeometry;
  neckGeo: THREE.CylinderGeometry;
  headGeo: THREE.SphereGeometry;
  hairGeo: THREE.SphereGeometry;
  bunGeo: THREE.SphereGeometry;
  upperArmGeo: THREE.CylinderGeometry;
  foreArmGeo: THREE.CylinderGeometry;
  thighGeo: THREE.CylinderGeometry;
  calfGeo: THREE.CylinderGeometry;
  shoeGeo: THREE.BoxGeometry;
  skinMats: THREE.MeshStandardMaterial[];
  topMats: THREE.MeshStandardMaterial[];
  bottomMats: THREE.MeshStandardMaterial[];
  hairMats: THREE.MeshStandardMaterial[];
  shoeMat: THREE.MeshStandardMaterial;
  legMat: THREE.MeshStandardMaterial;
  upholsteryMat: THREE.MeshStandardMaterial;
  mintTrimMat: THREE.MeshStandardMaterial;
  plateMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
}

function buildChair(shared: SharedTableAssets, castShadow: boolean): THREE.Group {
  const group = new THREE.Group();

  const seatMesh = new THREE.Mesh(shared.chairSeatGeo, shared.upholsteryMat);
  seatMesh.position.y = 0.48;
  seatMesh.castShadow = castShadow;
  seatMesh.receiveShadow = true;
  group.add(seatMesh);

  const backMesh = new THREE.Mesh(shared.chairBackGeo, shared.upholsteryMat);
  backMesh.position.set(0, 0.72, -0.18);
  backMesh.rotation.x = -0.1;
  backMesh.castShadow = castShadow;
  group.add(backMesh);

  const pipeMesh = new THREE.Mesh(shared.chairPipeGeo, shared.mintTrimMat);
  pipeMesh.position.set(0, 0.89, -0.2);
  group.add(pipeMesh);

  const offsets: Array<[number, number, number, number]> = [
    [-0.17, 0.15, 0.05, -0.05],
    [0.17, 0.15, 0.05, 0.05],
    [-0.17, -0.16, -0.06, -0.05],
    [0.17, -0.16, -0.06, 0.05],
  ];
  offsets.forEach(([x, z, rx, rz]) => {
    const leg = new THREE.Mesh(shared.chairLegGeo, shared.legMat);
    leg.position.set(x, 0.225, z);
    leg.rotation.set(rx, 0, rz);
    leg.castShadow = castShadow;
    group.add(leg);
  });

  [-0.12, 0.12].forEach((sx) => {
    const spine = new THREE.Mesh(shared.chairSpineGeo, shared.legMat);
    spine.position.set(sx, 0.57, -0.16);
    spine.rotation.x = -0.12;
    group.add(spine);
  });

  return group;
}

function buildPlaceSetting(shared: SharedTableAssets, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();

  const plate = new THREE.Mesh(shared.plateGeo, shared.plateMat);
  plate.position.y = 0.011;
  plate.receiveShadow = true;
  plate.castShadow = castShadow;
  g.add(plate);

  const inner = new THREE.Mesh(shared.innerPlateGeo, shared.plateMat);
  inner.position.y = 0.012;
  g.add(inner);

  const napkin = new THREE.Mesh(shared.napkinGeo, shared.mintTrimMat);
  napkin.position.set(0, 0.028, 0.01);
  napkin.rotation.y = 0.12;
  g.add(napkin);

  const glass = new THREE.Mesh(shared.glassGeo, shared.glassMat);
  glass.position.set(0.16, 0.048, -0.08);
  g.add(glass);

  return g;
}

const GUEST_PALETTES = [
  { skin: 0x5c3a21, top: 0x0f6b84, bottom: 0x1f2730, hair: 0x19120d },
  { skin: 0x7b4c2d, top: 0xe66f14, bottom: 0x2a2420, hair: 0x1e1510 },
  { skin: 0x4b2e19, top: 0xf4ece3, bottom: 0x143845, hair: 0x140e0a },
  { skin: 0x8f5b38, top: 0x1d4e5f, bottom: 0x3b2d24, hair: 0x241913 },
  { skin: 0x674025, top: 0xc94f1c, bottom: 0x22262d, hair: 0x19120d },
  { skin: 0x76472a, top: 0x2e7d63, bottom: 0x26201c, hair: 0x1c140e },
  { skin: 0x53331d, top: 0x231a14, bottom: 0x52453c, hair: 0x120d0a },
  { skin: 0x875432, top: 0xd98a12, bottom: 0x1d2b36, hair: 0x1c140e },
];

function buildSeatedPerson(index: number, shared: SharedTableAssets, castShadow: boolean): THREE.Group {
  const pIdx = index % GUEST_PALETTES.length;
  const g = new THREE.Group();

  const skinMat = shared.skinMats[pIdx];
  const topMat = shared.topMats[pIdx];
  const bottomMat = shared.bottomMats[pIdx];
  const hairMat = shared.hairMats[pIdx];

  const hips = new THREE.Mesh(shared.hipsGeo, bottomMat);
  hips.position.set(0, 0.545, -0.02);
  hips.castShadow = castShadow;
  g.add(hips);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.6, -0.02);
  torsoGroup.rotation.x = 0.08;

  const chest = new THREE.Mesh(shared.chestGeo, topMat);
  chest.position.y = 0.18;
  chest.scale.set(1.1, 1, 0.78);
  chest.castShadow = castShadow;
  torsoGroup.add(chest);

  const shoulders = new THREE.Mesh(shared.shouldersGeo, topMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 0.33, 0);
  shoulders.castShadow = castShadow;
  torsoGroup.add(shoulders);

  const neck = new THREE.Mesh(shared.neckGeo, skinMat);
  neck.position.set(0, 0.39, 0.01);
  torsoGroup.add(neck);

  const head = new THREE.Mesh(shared.headGeo, skinMat);
  head.position.set(0, 0.5, 0.015);
  head.scale.set(0.92, 1.06, 0.96);
  head.castShadow = castShadow;
  torsoGroup.add(head);

  const hair = new THREE.Mesh(shared.hairGeo, hairMat);
  hair.position.set(0, 0.515, -0.004);
  hair.rotation.x = -0.2;
  hair.scale.set(0.94, 1.05, 0.98);
  torsoGroup.add(hair);

  if (index % 2 === 1) {
    const bun = new THREE.Mesh(shared.bunGeo, hairMat);
    bun.position.set(0, 0.555, -0.095);
    torsoGroup.add(bun);
  }

  [-1, 1].forEach((side) => {
    const upperArm = new THREE.Mesh(shared.upperArmGeo, topMat);
    upperArm.position.set(side * 0.17, 0.22, 0.06);
    upperArm.rotation.set(0.55, 0, side * -0.14);
    upperArm.castShadow = castShadow;
    torsoGroup.add(upperArm);

    const foreArm = new THREE.Mesh(shared.foreArmGeo, skinMat);
    foreArm.position.set(side * 0.145, 0.15, 0.21);
    foreArm.rotation.set(Math.PI / 2 - 0.16, 0, side * 0.18);
    torsoGroup.add(foreArm);
  });

  g.add(torsoGroup);

  [-0.085, 0.085].forEach((lx) => {
    const thigh = new THREE.Mesh(shared.thighGeo, bottomMat);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(lx, 0.54, 0.13);
    thigh.castShadow = castShadow;
    g.add(thigh);

    const calf = new THREE.Mesh(shared.calfGeo, bottomMat);
    calf.position.set(lx, 0.27, 0.265);
    calf.castShadow = castShadow;
    g.add(calf);

    const shoe = new THREE.Mesh(shared.shoeGeo, shared.shoeMat);
    shoe.position.set(lx, 0.03, 0.305);
    shoe.castShadow = castShadow;
    g.add(shoe);
  });

  return g;
}

function makeTabletScreenTexture(seatCount: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 356;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  // Crisp high-contrast warm alabaster UI background (coordinates scaled for 1024x712 virtual viewport)
  ctx.fillStyle = '#EFF1F9';
  ctx.fillRect(0, 0, 1024, 712);

  ctx.fillStyle = '#121428';
  ctx.fillRect(0, 0, 1024, 108);
  ctx.fillStyle = '#474AF0';
  ctx.fillRect(0, 102, 1024, 6);

  // Brand logo wordmark
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px "Instrument Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tableo', 36, 70);
  ctx.fillStyle = '#7578F7';
  ctx.fillText('X', 214, 70);

  // Table badge
  ctx.fillStyle = '#474AF0';
  ctx.fillRect(284, 28, 250, 52);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Table · ${seatCount} places`, 409, 64);

  // Carte 3D active chip
  ctx.fillStyle = '#0F9B8E';
  ctx.fillRect(790, 28, 198, 52);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px "Instrument Sans", sans-serif';
  ctx.fillText('CARTE 3D', 889, 63);

  // Category strip
  ctx.textAlign = 'left';
  ctx.fillStyle = '#474AF0';
  ctx.fillRect(34, 134, 126, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 24px "Instrument Sans", sans-serif';
  ctx.fillText('Tous', 68, 166);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#D9C5B2';
  ctx.lineWidth = 3;
  ctx.fillRect(176, 134, 164, 46);
  ctx.strokeRect(176, 134, 164, 46);
  ctx.fillStyle = '#14162B';
  ctx.fillText('Grillades', 202, 166);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(356, 134, 164, 46);
  ctx.strokeRect(356, 134, 164, 46);
  ctx.fillText('Boissons', 382, 166);

  // Left side: 4 crisp high-contrast ordering cards
  const dishes = [
    { x: 34, y: 204, title: 'Poulet Braisé', price: '4 500 FCFA', ring: '#474AF0', core: '#2A2DB8' },
    { x: 356, y: 204, title: 'Risotto Gambas', price: '6 500 FCFA', ring: '#D98A00', core: '#9F6100' },
    { x: 34, y: 448, title: 'Côtes Agneau', price: '5 500 FCFA', ring: '#0F9B8E', core: '#0A6A61' },
    { x: 356, y: 448, title: 'Cocktail Ambré', price: '2 200 FCFA', ring: '#3437D6', core: '#8D330C' },
  ];

  dishes.forEach((d) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(d.x, d.y, 300, 224);
    ctx.strokeStyle = '#D7C2AE';
    ctx.lineWidth = 4;
    ctx.strokeRect(d.x, d.y, 300, 224);

    // Vivid porcelain plate graphic
    ctx.beginPath();
    ctx.arc(d.x + 150, d.y + 78, 54, 0, Math.PI * 2);
    ctx.fillStyle = '#ECEEFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#E5D3C2';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(d.x + 150, d.y + 78, 38, 0, Math.PI * 2);
    ctx.fillStyle = d.ring;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(d.x + 150, d.y + 78, 18, 0, Math.PI * 2);
    ctx.fillStyle = d.core;
    ctx.fill();

    ctx.fillStyle = '#121428';
    ctx.font = '800 25px "Instrument Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(d.title, d.x + 20, d.y + 168);

    ctx.fillStyle = '#3A3DE0';
    ctx.font = '800 22px "Instrument Sans", sans-serif';
    ctx.fillText(d.price, d.x + 20, d.y + 202);

    ctx.fillStyle = '#0F9B8E';
    ctx.fillRect(d.x + 230, d.y + 160, 52, 48);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Instrument Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', d.x + 256, d.y + 196);
  });

  // Cart panel right column
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(684, 108, 340, 604);
  ctx.fillStyle = '#D7C2AE';
  ctx.fillRect(684, 108, 5, 604);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#121428';
  ctx.font = '800 32px "Instrument Sans", sans-serif';
  ctx.fillText('Ma commande', 714, 166);

  ctx.fillStyle = '#5D4C40';
  ctx.font = '700 22px "Instrument Sans", sans-serif';
  ctx.fillText('2 articles · TTC', 714, 204);

  // Cart item 1
  ctx.fillStyle = '#EFF1FF';
  ctx.fillRect(712, 230, 286, 98);
  ctx.strokeStyle = '#C2C5FB';
  ctx.lineWidth = 3;
  ctx.strokeRect(712, 230, 286, 98);
  ctx.fillStyle = '#121428';
  ctx.font = '800 24px "Instrument Sans", sans-serif';
  ctx.fillText('1× Poulet Braisé', 730, 272);
  ctx.fillStyle = '#3A3DE0';
  ctx.font = '800 23px "Instrument Sans", sans-serif';
  ctx.fillText('4 500 FCFA', 730, 308);

  // Cart item 2
  ctx.fillStyle = '#E7F6F4';
  ctx.fillRect(712, 348, 286, 98);
  ctx.strokeStyle = '#A8DBD4';
  ctx.strokeRect(712, 348, 286, 98);
  ctx.fillStyle = '#121428';
  ctx.font = '800 24px "Instrument Sans", sans-serif';
  ctx.fillText('1× Cocktail Ambré', 730, 390);
  ctx.fillStyle = '#0F9B8E';
  ctx.font = '800 23px "Instrument Sans", sans-serif';
  ctx.fillText('2 200 FCFA', 730, 426);

  // Total divider
  ctx.fillStyle = '#D7C2AE';
  ctx.fillRect(712, 488, 286, 3);

  ctx.fillStyle = '#5D4C40';
  ctx.font = '700 22px "Instrument Sans", sans-serif';
  ctx.fillText('TOTAL TTC', 714, 534);
  ctx.fillStyle = '#121428';
  ctx.font = '900 38px "Instrument Sans", sans-serif';
  ctx.fillText('6 700 FCFA', 714, 578);

  // Bold vivid CTA button
  ctx.fillStyle = '#474AF0';
  ctx.fillRect(712, 608, 286, 78);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Commander', 855, 658);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildCenterPiece(
  accentMat: THREE.MeshStandardMaterial,
  bodyMat: THREE.MeshStandardMaterial,
  screenMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Slightly larger sleek ordering tablet stand for clear readability
  const baseGeo = new THREE.BoxGeometry(0.24, 0.018, 0.14);
  const base = new THREE.Mesh(baseGeo, bodyMat);
  base.position.set(0.08, 0.009, 0);
  g.add(base);

  const screenGeo = new THREE.BoxGeometry(0.32, 0.23, 0.018);
  const screen = new THREE.Mesh(screenGeo, bodyMat);
  screen.position.set(0.08, 0.128, -0.01);
  screen.rotation.x = -0.26;
  screen.castShadow = true;
  g.add(screen);

  // High-contrast crisp unlit display plane placed cleanly in front of bezel
  const faceGeo = new THREE.PlaneGeometry(0.295, 0.205);
  const face = new THREE.Mesh(faceGeo, screenMat);
  face.position.set(0.08, 0.129, 0.001);
  face.rotation.x = -0.26;
  g.add(face);

  // Minimal ceramic vase with vivid tropical botanical accent
  const vaseGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.032, 0),
      new THREE.Vector2(0.058, 0.055),
      new THREE.Vector2(0.046, 0.13),
      new THREE.Vector2(0.03, 0.17),
    ],
    18
  );
  const vase = new THREE.Mesh(vaseGeo, accentMat);
  vase.position.set(-0.22, 0, -0.02);
  vase.castShadow = true;
  g.add(vase);

  const budGeo = new THREE.SphereGeometry(0.038, 12, 12);
  const bud = new THREE.Mesh(budGeo, new THREE.MeshStandardMaterial({ color: 0x168f6e, roughness: 0.55 }));
  bud.position.set(-0.22, 0.21, -0.02);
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
  const [contextLost, setContextLost] = useState(false);

  const sceneRef = useRef<{
    rebuild: (seatCount: number, matFinish: TableFinish) => void;
    goToPreset: (p: CameraPreset) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const profile = getGraphicsProfile();
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F0F2F9');
    scene.fog = new THREE.Fog('#F0F2F9', 9, 20);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(...CAMERA_PRESETS.perspective.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: profile.antialias,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(profile.pixelRatio);
    renderer.shadowMap.enabled = profile.enableShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(profile.maxAnisotropy, renderer.capabilities.getMaxAnisotropy() || 1);
    let envTex: THREE.Texture | null = null;
    if (profile.enableEnvMap) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();
    }

    // Balanced warm/cool 3-point lighting rig (tuned cleanly when PMREM is skipped on tablets)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xe0d1c1, profile.enableEnvMap ? 0.85 : 1.18);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6ea, profile.enableEnvMap ? 1.75 : 1.9);
    keyLight.position.set(4.5, 6.5, 4.0);
    keyLight.castShadow = profile.enableShadows;
    if (profile.enableShadows) {
      keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc2dce6, profile.enableEnvMap ? 0.65 : 0.8);
    rimLight.position.set(-4, 3.5, -4);
    scene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(9, 40);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf4eee6,
      roughness: 0.92,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = profile.enableShadows;
    scene.add(floor);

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

    // Pre-built shared geometries & materials (0ms re-allocation on seat/finish switches!)
    const seatShape = createRoundedRectShape(0.44, 0.42, 0.09);
    const chairSeatGeo = new THREE.ExtrudeGeometry(seatShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    chairSeatGeo.rotateX(Math.PI / 2);
    const chairPipeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8);
    chairPipeGeo.rotateZ(Math.PI / 2);

    const shared: SharedTableAssets = {
      chairSeatGeo,
      chairBackGeo: new THREE.BoxGeometry(0.42, 0.34, 0.065),
      chairPipeGeo,
      chairLegGeo: new THREE.CylinderGeometry(0.018, 0.012, 0.46, 8),
      chairSpineGeo: new THREE.BoxGeometry(0.04, 0.24, 0.03),
      plateGeo: new THREE.CylinderGeometry(0.14, 0.1, 0.022, 18),
      innerPlateGeo: new THREE.CylinderGeometry(0.098, 0.095, 0.026, 16),
      napkinGeo: new THREE.BoxGeometry(0.11, 0.014, 0.065),
      glassGeo: new THREE.CylinderGeometry(0.034, 0.028, 0.095, 12),
      hipsGeo: new THREE.BoxGeometry(0.28, 0.11, 0.22),
      chestGeo: new THREE.CylinderGeometry(0.145, 0.12, 0.36, 12),
      shouldersGeo: new THREE.CapsuleGeometry(0.068, 0.22, 4, 8),
      neckGeo: new THREE.CylinderGeometry(0.048, 0.052, 0.08, 10),
      headGeo: new THREE.SphereGeometry(0.105, 14, 12),
      hairGeo: new THREE.SphereGeometry(0.109, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      bunGeo: new THREE.SphereGeometry(0.046, 10, 8),
      upperArmGeo: new THREE.CylinderGeometry(0.042, 0.036, 0.22, 8),
      foreArmGeo: new THREE.CylinderGeometry(0.033, 0.027, 0.2, 8),
      thighGeo: new THREE.CylinderGeometry(0.062, 0.052, 0.3, 10),
      calfGeo: new THREE.CylinderGeometry(0.048, 0.038, 0.44, 8),
      shoeGeo: new THREE.BoxGeometry(0.085, 0.06, 0.16),
      skinMats: GUEST_PALETTES.map((p) => new THREE.MeshStandardMaterial({ color: p.skin, roughness: 0.62, metalness: 0.02 })),
      topMats: GUEST_PALETTES.map((p) => new THREE.MeshStandardMaterial({ color: p.top, roughness: 0.78, metalness: 0.04 })),
      bottomMats: GUEST_PALETTES.map((p) => new THREE.MeshStandardMaterial({ color: p.bottom, roughness: 0.85, metalness: 0.03 })),
      hairMats: GUEST_PALETTES.map((p) => new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.9, metalness: 0.02 })),
      shoeMat: new THREE.MeshStandardMaterial({ color: 0x201712, roughness: 0.45, metalness: 0.12 }),
      legMat: new THREE.MeshStandardMaterial({ color: 0x1d140e, roughness: 0.28, metalness: 0.8 }),
      upholsteryMat: new THREE.MeshStandardMaterial({ color: 0xe56b14, roughness: 0.68, metalness: 0.05 }),
      mintTrimMat: new THREE.MeshStandardMaterial({ color: 0x0e6e8a, roughness: 0.36, metalness: 0.22 }),
      plateMat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.06 }),
      glassMat: new THREE.MeshStandardMaterial({
        color: 0xd4eaf2,
        roughness: 0.12,
        metalness: 0.12,
        transparent: true,
        opacity: profile.isSoftwareGl ? 0.38 : 0.56,
      }),
    };

    const finishTextureCache = new Map<TableFinish, THREE.CanvasTexture>();
    const finishMaterialCache = new Map<TableFinish, THREE.MeshStandardMaterial>();
    (['oak', 'walnut', 'marble'] as TableFinish[]).forEach((f) => {
      const tex = createProceduralSurfaceTexture(f, maxAniso);
      finishTextureCache.set(f, tex);
      finishMaterialCache.set(
        f,
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: f === 'marble' ? 0.22 : f === 'walnut' ? 0.42 : 0.55,
          metalness: f === 'marble' ? 0.06 : 0.02,
        })
      );
    });

    const tabletTextureCache = new Map<number, THREE.CanvasTexture>();
    const tabletMaterialCache = new Map<number, THREE.MeshBasicMaterial>();

    const tableAssembly = new THREE.Group();
    scene.add(tableAssembly);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.perspective.target);
    controls.enablePan = false;
    controls.enableDamping = profile.damping;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.update();

    const currentCamTargetPos = new THREE.Vector3(...CAMERA_PRESETS.perspective.pos);
    const currentLookTarget = new THREE.Vector3(...CAMERA_PRESETS.perspective.target);
    let isTransitioning = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let isVisible = true;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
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
    };

    const requestRender = () => {
      if (disposed || !isVisible) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (isTransitioning) {
          if (profile.isSoftwareGl) {
            camera.position.copy(currentCamTargetPos);
            controls.target.copy(currentLookTarget);
            isTransitioning = false;
          } else {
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
        }

        const stillMoving = controls.update();
        if (stillMoving) renderDirty = true;
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed && isVisible) requestRender();
        };
        if (profile.isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      isTransitioning = false;
    });

    const clearDynamicTableMeshes = (group: THREE.Group) => {
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (m.userData.dynamicGeo) m.geometry.dispose();
          if (m.userData.dynamicMat) {
            if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
            else m.material.dispose();
          }
        }
      });
      group.clear();
    };

    const rebuild = (seatCount: number, matFinish: TableFinish) => {
      clearDynamicTableMeshes(tableAssembly);

      const topMat = finishMaterialCache.get(matFinish)!;
      const clamped = Math.max(1, Math.min(8, Math.round(seatCount)));
      const tableY = 0.76;

      let tabletScreenMat = tabletMaterialCache.get(clamped);
      if (!tabletScreenMat) {
        const tex = makeTabletScreenTexture(clamped);
        tex.anisotropy = maxAniso;
        tabletTextureCache.set(clamped, tex);
        tabletScreenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
        tabletMaterialCache.set(clamped, tabletScreenMat);
      }

      if (clamped <= 2) {
        const radius = 0.58;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.98, 0.055, 28), topMat);
        top.position.y = tableY;
        top.castShadow = profile.enableShadows;
        top.receiveShadow = true;
        top.userData.dynamicGeo = true;
        tableAssembly.add(top);

        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, tableY - 0.03, 14), shared.legMat);
        pole.position.y = (tableY - 0.03) / 2 + 0.02;
        pole.castShadow = profile.enableShadows;
        pole.userData.dynamicGeo = true;
        tableAssembly.add(pole);

        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.035, 18), shared.legMat);
        foot.position.y = 0.018;
        foot.castShadow = profile.enableShadows;
        foot.userData.dynamicGeo = true;
        tableAssembly.add(foot);

        shadowPlane.scale.set(0.62, 0.62, 1);

        const angles = clamped === 1 ? [0] : [Math.PI / 2, -Math.PI / 2];
        angles.forEach((a, idx) => {
          const dist = radius + 0.32;
          const chair = buildChair(shared, profile.enableShadows);
          chair.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
          chair.rotation.y = a + Math.PI;
          tableAssembly.add(chair);

          const guest = buildSeatedPerson(idx, shared, profile.enableShadows);
          guest.position.copy(chair.position);
          guest.rotation.y = chair.rotation.y;
          tableAssembly.add(guest);

          const setting = buildPlaceSetting(shared, profile.enableShadows);
          setting.position.set(Math.sin(a) * (radius - 0.22), tableY + 0.028, Math.cos(a) * (radius - 0.22));
          setting.rotation.y = a + Math.PI;
          tableAssembly.add(setting);
        });
      } else {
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
        top.castShadow = profile.enableShadows;
        top.receiveShadow = true;
        top.userData.dynamicGeo = true;
        tableAssembly.add(top);

        const legGeo = new THREE.CylinderGeometry(0.032, 0.022, tableY, 10);
        const lx = w / 2 - 0.18;
        const lz = d / 2 - 0.18;
        [
          [-lx, -lz],
          [lx, -lz],
          [-lx, lz],
          [lx, lz],
        ].forEach(([x, z], idx) => {
          const leg = new THREE.Mesh(legGeo, shared.legMat);
          leg.position.set(x, tableY / 2, z);
          leg.castShadow = profile.enableShadows;
          if (idx === 0) leg.userData.dynamicGeo = true;
          tableAssembly.add(leg);
        });

        shadowPlane.scale.set(w / 2.6 + 0.35, d / 1.8 + 0.35, 1);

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

        chairPositions.forEach(({ x, z, rot }, idx) => {
          const chair = buildChair(shared, profile.enableShadows);
          chair.position.set(x, 0, z);
          chair.rotation.y = rot;
          tableAssembly.add(chair);

          const guest = buildSeatedPerson(idx, shared, profile.enableShadows);
          guest.position.set(x, 0, z);
          guest.rotation.y = rot;
          tableAssembly.add(guest);

          const setting = buildPlaceSetting(shared, profile.enableShadows);
          const sx = x === -(w / 2 + 0.34) ? -w / 2 + 0.24 : x === w / 2 + 0.34 ? w / 2 - 0.24 : x;
          const sz = Math.abs(z) > d / 2 ? Math.sign(z) * (d / 2 - 0.24) : z;
          setting.position.set(sx, tableY + 0.036, sz);
          setting.rotation.y = rot;
          tableAssembly.add(setting);
        });
      }

      const center = buildCenterPiece(shared.plateMat, shared.legMat, tabletScreenMat);
      center.position.y = tableY + 0.036;
      center.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.userData.dynamicGeo = true;
          if (mesh.material !== shared.plateMat && mesh.material !== shared.legMat && mesh.material !== tabletScreenMat) {
            mesh.userData.dynamicMat = true;
          }
        }
      });
      tableAssembly.add(center);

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

    if (!profile.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 500;
      const nh = container.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const stopVis = observeElementVisibility(container, (vis) => {
      isVisible = vis;
      if (vis && !disposed) {
        lastTime = performance.now();
        requestRender();
      }
    });

    const detachCtx = attachContextLossHandlers(
      renderer.domElement,
      () => setContextLost(true),
      () => {
        setContextLost(false);
        requestRender();
      }
    );

    return () => {
      disposed = true;
      ro.disconnect();
      stopVis();
      detachCtx();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.dispose();
      clearDynamicTableMeshes(tableAssembly);
      Object.values(shared).forEach((val) => {
        if (Array.isArray(val)) val.forEach((m) => m.dispose());
        else (val as { dispose?: () => void }).dispose?.();
      });
      finishTextureCache.forEach((t) => t.dispose());
      finishMaterialCache.forEach((m) => m.dispose());
      tabletTextureCache.forEach((t) => t.dispose());
      tabletMaterialCache.forEach((m) => m.dispose());
      if (envTex) envTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      shadowTex.dispose();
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
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#CFD2FB] bg-[#F0F2F9]`}>
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {contextLost && (
        <div className="absolute inset-0 bg-[#F0F2F9]/95 flex flex-col items-center justify-center gap-2 text-center p-6 z-30">
          <i className="fa-solid fa-cube text-2xl text-[#474AF0]" aria-hidden="true" />
          <p className="text-sm font-black text-[#14162B]">Aperçu 3D temporairement en pause</p>
          <p className="text-xs text-[#5A607F]">Les ressources graphiques seront restaurées automatiquement.</p>
        </div>
      )}

      {/* Minimal Top-Left Info Label */}
      <div className="absolute top-3.5 left-3.5 pointer-events-none select-none flex items-center gap-2 bg-white/95 border border-[#CFD2FB] rounded-xl px-3 py-1.5 text-xs">
        <span className="font-black text-[#14162B]">{tableLabel}</span>
        <span className="text-[#7F85A3]">·</span>
        <span className="font-bold text-[#474AF0] tabular-nums">
          {seats} {seats > 1 ? 'places' : 'place'}
        </span>
      </div>

      {/* Collapsible Bottom Control Dock (no backdrop-filter over WebGL) */}
      {showControls && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[94%] flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="mb-1 px-2.5 py-0.5 rounded-t-lg bg-white/95 border border-[#CFD2FB] border-b-0 text-[10px] font-bold text-[#5A607F] hover:text-[#474AF0] cursor-pointer flex items-center gap-1"
          >
            <i className={`fa-solid ${dockOpen ? 'fa-chevron-down' : 'fa-chevron-up'} text-[9px]`} aria-hidden="true" />
            {dockOpen ? 'Masquer' : 'Options 3D'}
          </button>
          {dockOpen && (
            <div className="bg-white/95 border border-[#CFD2FB] rounded-xl px-2.5 py-1.5 shadow-sm flex flex-wrap items-center justify-center gap-2">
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
                        ? 'bg-[#EEF0FF] text-[#3437D6]'
                        : 'text-[#5A607F] hover:bg-[#F6F7FC]'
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

              <span className="h-4 w-px bg-[#CFD2FB] hidden sm:block" />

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
                        ? 'bg-[#474AF0] text-white'
                        : 'text-[#5A607F] hover:bg-[#EEF0FF]'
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
