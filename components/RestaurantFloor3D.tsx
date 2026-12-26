'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RestaurantTable } from '@/store/useStore';
import { attachContextLossHandlers, getGraphicsProfile, observeElementVisibility } from '@/lib/webgl';

export type FloorPreset = 'global' | 'dining' | 'kitchen' | 'cashier' | 'office';

interface RestaurantFloor3DProps {
  tables?: RestaurantTable[];
  selectedTableId?: string | null;
  unlockedTableId?: string | null;
  onSelectTable?: (tableId: string, seats: number) => void;
  disableOccupied?: boolean;
  heightClass?: string;
  initialPreset?: FloorPreset;
  showDock?: boolean;
}

type FloorTableMeta = {
  slotIndex: number;
  defaultId: string;
  defaultLabel: string;
  defaultZone: string;
  seats: number;
  kind: 'booth' | 'bistro';
  x: number;
  z: number;
  tableW: number;
  tableD: number;
};

const FLOOR_SLOTS: FloorTableMeta[] = [
  // 4 banquette booths along the dark patterned back accent wall (z = -3.45)
  { slotIndex: 0, defaultId: 'T1', defaultLabel: 'Table 01', defaultZone: 'Salle principale', seats: 4, kind: 'booth', x: 1.65, z: -3.35, tableW: 1.55, tableD: 1.0 },
  { slotIndex: 1, defaultId: 'T2', defaultLabel: 'Table 02', defaultZone: 'Salle principale', seats: 4, kind: 'booth', x: 3.7, z: -3.35, tableW: 1.55, tableD: 1.0 },
  { slotIndex: 2, defaultId: 'T3', defaultLabel: 'Table 03', defaultZone: 'Salle principale', seats: 4, kind: 'booth', x: 5.75, z: -3.35, tableW: 1.55, tableD: 1.0 },
  { slotIndex: 3, defaultId: 'T4', defaultLabel: 'Table 04', defaultZone: 'Salon VIP', seats: 4, kind: 'booth', x: 7.8, z: -3.35, tableW: 1.55, tableD: 1.0 },
  // 4 two-seater bistro tables along the front sunlit windows (z = 3.65)
  { slotIndex: 4, defaultId: 'T5', defaultLabel: 'Table 05', defaultZone: 'Baie vitrée', seats: 2, kind: 'bistro', x: 1.85, z: 3.75, tableW: 0.92, tableD: 0.85 },
  { slotIndex: 5, defaultId: 'T6', defaultLabel: 'Table 06', defaultZone: 'Baie vitrée', seats: 2, kind: 'bistro', x: 3.85, z: 3.75, tableW: 0.92, tableD: 0.85 },
  { slotIndex: 6, defaultId: 'T7', defaultLabel: 'Table 07', defaultZone: 'Baie vitrée', seats: 2, kind: 'bistro', x: 5.85, z: 3.75, tableW: 0.92, tableD: 0.85 },
  { slotIndex: 7, defaultId: 'T8', defaultLabel: 'Table 08', defaultZone: 'Terrasse vitrée', seats: 2, kind: 'bistro', x: 7.85, z: 3.75, tableW: 0.92, tableD: 0.85 },
];

const DEFAULT_DEMO_TABLES: RestaurantTable[] = [
  { id: 'T1', label: 'Table 01', zone: 'Salle principale', seats: 4, status: 'occupied' },
  { id: 'T2', label: 'Table 02', zone: 'Salle principale', seats: 4, status: 'vacant' },
  { id: 'T3', label: 'Table 03', zone: 'Salle principale', seats: 4, status: 'reserved' },
  { id: 'T4', label: 'Table 04', zone: 'Salon VIP', seats: 4, status: 'vacant' },
  { id: 'T5', label: 'Table 05', zone: 'Baie vitrée', seats: 2, status: 'occupied' },
  { id: 'T6', label: 'Table 06', zone: 'Baie vitrée', seats: 2, status: 'vacant' },
  { id: 'T7', label: 'Table 07', zone: 'Baie vitrée', seats: 2, status: 'vacant' },
  { id: 'T8', label: 'Table 08', zone: 'Terrasse vitrée', seats: 2, status: 'reserved' },
];

const CAMERA_PRESETS: Record<FloorPreset, { pos: [number, number, number]; target: [number, number, number]; label: string; icon: string }> = {
  global: { pos: [-7.5, 16.5, 20.5], target: [0.4, 0.2, 0.2], label: 'Globale', icon: 'fa-solid fa-cube' },
  dining: { pos: [5.5, 9.2, 11.4], target: [4.6, 0.35, 0.1], label: 'Salle', icon: 'fa-solid fa-utensils' },
  kitchen: { pos: [-7.8, 7.6, 9.8], target: [-5.1, 0.45, 2.7], label: 'Cuisine', icon: 'fa-solid fa-fire-burner' },
  cashier: { pos: [-0.2, 6.2, 10.6], target: [-0.4, 0.5, 2.7], label: 'Caisse', icon: 'fa-solid fa-cash-register' },
  office: { pos: [-9.8, 8.8, 3.8], target: [-6.1, 0.4, -2.5], label: 'Bureau', icon: 'fa-solid fa-briefcase' },
};

const SKIN_TONES = [0x6f4328, 0x8b5838, 0x56321d, 0xa26d49, 0x7a4b2d, 0x935d3b];
const OUTFIT_COLORS = [0x1e4e5f, 0x2b221e, 0xca6e20, 0x3b4d5a, 0x6b2f2a, 0x2f5a4a, 0xf2ebe2, 0x453429];

function createOakFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c9935a';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 8;
    const rowH = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const tone = ((r * 37) % 18) - 9;
      const rr = Math.min(255, Math.max(0, 198 + tone));
      const gg = Math.min(255, Math.max(0, 144 + Math.round(tone * 0.78)));
      const bb = Math.min(255, Math.max(0, 88 + Math.round(tone * 0.55)));
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(0, y, 256, rowH);

      ctx.strokeStyle = 'rgba(110, 66, 30, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 4; g++) {
        ctx.beginPath();
        const gy = y + 3 + g * ((rowH - 6) / 4);
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(85, gy + ((r + g) % 3) - 1, 170, gy - ((r + g) % 3) + 1, 256, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(92, 54, 24, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();

      const offset = (r % 3) * 85 + 30;
      ctx.beginPath();
      ctx.moveTo(offset % 256, y);
      ctx.lineTo(offset % 256, y + rowH);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTileFloorTexture(maxAnisotropy: number, base = '#ebe9e4', grout = '#b5b1aa', tiles = 6): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const step = 256 / tiles;
    ctx.strokeStyle = grout;
    ctx.lineWidth = 2;
    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(256, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAccentWallpaperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b1512';
    ctx.fillRect(0, 0, 512, 256);
    // warm graphic hospitality motifs (coffee cups, plates, cloches, leaves)
    ctx.strokeStyle = '#d7b48d';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 64; i++) {
      const gx = ((i * 89) % 480) + 16;
      const gy = ((i * 53) % 220) + 18;
      const r = 8 + (i % 4) * 3;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(((i * 37) % 360) * (Math.PI / 180));
      ctx.globalAlpha = 0.25 + (i % 3) * 0.14;
      if (i % 4 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      } else if (i % 4 === 1) {
        // cloche arc
        ctx.beginPath();
        ctx.arc(0, 3, r * 0.85, Math.PI, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -r * 0.72, 2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (i % 4 === 2) {
        // botanical leaf
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.45, r * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.9);
        ctx.lineTo(0, r * 0.9);
        ctx.stroke();
      } else {
        // espresso cup
        ctx.strokeRect(-r * 0.45, -r * 0.35, r * 0.9, r * 0.8);
        ctx.beginPath();
        ctx.arc(r * 0.45, 0, r * 0.25, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createWindowSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#6db0e3');
    grad.addColorStop(0.65, '#c5e2f5');
    grad.addColorStop(1, '#e8f3fa');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(75, 110, 48, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(115, 102, 34, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(190, 145, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPosScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#ca6e20';
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('TableoX POS', 10, 15);
    ctx.fillStyle = '#2d231d';
    ctx.fillRect(10, 30, 144, 120);
    ctx.fillStyle = '#1e4e5f';
    ctx.fillRect(162, 30, 84, 120);
    for (let i = 0; i < 6; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      ctx.fillStyle = i === 0 ? '#ca6e20' : '#40332b';
      ctx.fillRect(16 + col * 68, 38 + row * 36, 62, 28);
      ctx.fillStyle = '#f8f5f0';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText(`T0${i + 1}`, 22 + col * 68, 55 + row * 36);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('Total', 172, 54);
    ctx.fillStyle = '#f2c494';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('18 500 F', 172, 72);
    ctx.fillStyle = '#ca6e20';
    ctx.fillRect(172, 120, 66, 21);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('ENCAISSER', 180, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlateWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7e8185';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let y = 0; y <= 256; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1);
  return tex;
}

function createBox(w: number, h: number, d: number, mat: THREE.Material, castShadow = true, receiveShadow = true): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

interface SharedFloorGeometries {
  chairRing: THREE.TorusGeometry;
  chairLeg: THREE.CylinderGeometry;
  chairSeat: THREE.CylinderGeometry;
  chairBackOuter: THREE.CylinderGeometry;
  chairBackTop: THREE.TorusGeometry;
  chairBackCore: THREE.CylinderGeometry;
  guestTorso: THREE.CylinderGeometry;
  guestShoulders: THREE.CapsuleGeometry;
  guestHead: THREE.SphereGeometry;
  guestHair: THREE.SphereGeometry;
  guestThigh: THREE.CapsuleGeometry;
  guestShin: THREE.CapsuleGeometry;
  guestArm: THREE.CapsuleGeometry;
  skinMats: THREE.MeshStandardMaterial[];
  outfitMats: THREE.MeshStandardMaterial[];
  pantsMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
}

function createSharedFloorGeometries(): SharedFloorGeometries {
  return {
    chairRing: new THREE.TorusGeometry(0.24, 0.014, 6, 16),
    chairLeg: new THREE.CylinderGeometry(0.015, 0.013, 0.36, 6),
    chairSeat: new THREE.CylinderGeometry(0.265, 0.255, 0.1, 14),
    chairBackOuter: new THREE.CylinderGeometry(0.285, 0.275, 0.36, 14, 1, true, Math.PI * 0.65, Math.PI * 1.7),
    chairBackTop: new THREE.TorusGeometry(0.255, 0.045, 8, 14, Math.PI * 1.45),
    chairBackCore: new THREE.CylinderGeometry(0.235, 0.235, 0.34, 12, 1, false, Math.PI * 0.68, Math.PI * 1.64),
    guestTorso: new THREE.CylinderGeometry(0.145, 0.125, 0.42, 10),
    guestShoulders: new THREE.CapsuleGeometry(0.075, 0.22, 4, 8),
    guestHead: new THREE.SphereGeometry(0.115, 10, 8),
    guestHair: new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
    guestThigh: new THREE.CapsuleGeometry(0.055, 0.22, 3, 6),
    guestShin: new THREE.CapsuleGeometry(0.045, 0.24, 3, 6),
    guestArm: new THREE.CapsuleGeometry(0.042, 0.22, 3, 6),
    skinMats: SKIN_TONES.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68, metalness: 0.02 })),
    outfitMats: OUTFIT_COLORS.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, metalness: 0.02 })),
    pantsMat: new THREE.MeshStandardMaterial({ color: 0x242120, roughness: 0.85 }),
    hairMat: new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.9 }),
  };
}

function buildBarrelChair(
  upholsteryMat: THREE.Material,
  frameMat: THREE.Material,
  shared: SharedFloorGeometries,
  castShadow: boolean
): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(shared.chairRing, frameMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);

  const legOffsets = [
    [-0.17, -0.17],
    [0.17, -0.17],
    [-0.17, 0.17],
    [0.17, 0.17],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(shared.chairLeg, frameMat);
    leg.position.set(lx, 0.2, lz);
    leg.castShadow = castShadow;
    g.add(leg);
  }

  const seat = new THREE.Mesh(shared.chairSeat, upholsteryMat);
  seat.position.y = 0.4;
  seat.castShadow = castShadow;
  seat.receiveShadow = true;
  g.add(seat);

  const backOuter = new THREE.Mesh(shared.chairBackOuter, upholsteryMat);
  backOuter.position.y = 0.56;
  backOuter.castShadow = castShadow;
  backOuter.receiveShadow = true;
  g.add(backOuter);

  const backSolid = new THREE.Mesh(shared.chairBackTop, upholsteryMat);
  backSolid.rotation.x = Math.PI / 2;
  backSolid.rotation.z = Math.PI * 0.78;
  backSolid.position.y = 0.72;
  backSolid.castShadow = castShadow;
  g.add(backSolid);

  const backCore = new THREE.Mesh(shared.chairBackCore, upholsteryMat);
  backCore.position.y = 0.56;
  g.add(backCore);

  return g;
}

function buildBanquetteBooth(length: number, upholsteryMat: THREE.Material, darkTrimMat: THREE.Material, castShadow: boolean): THREE.Group {
  const g = new THREE.Group();
  const base = createBox(length, 0.1, 0.66, darkTrimMat, castShadow);
  base.position.y = 0.05;
  g.add(base);

  const seat = createBox(length, 0.32, 0.68, upholsteryMat, castShadow);
  seat.position.set(0, 0.26, 0.02);
  g.add(seat);

  const backrest = createBox(length, 0.86, 0.2, upholsteryMat, castShadow);
  backrest.position.set(0, 0.58, -0.25);
  g.add(backrest);

  const topRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, length - 0.02, 10), upholsteryMat);
  topRoll.rotation.z = Math.PI / 2;
  topRoll.position.set(0, 1.01, -0.25);
  g.add(topRoll);

  const sideL = createBox(0.05, 0.86, 0.68, darkTrimMat, castShadow);
  sideL.position.set(-length / 2 - 0.02, 0.43, 0);
  const sideR = createBox(0.05, 0.86, 0.68, darkTrimMat, castShadow);
  sideR.position.set(length / 2 + 0.02, 0.43, 0);
  g.add(sideL, sideR);

  return g;
}

function buildSeatedGuest(index: number, shared: SharedFloorGeometries, castShadow: boolean): THREE.Group {
  const guest = new THREE.Group();
  const skinMat = shared.skinMats[index % shared.skinMats.length];
  const outfitMat = shared.outfitMats[index % shared.outfitMats.length];

  const torso = new THREE.Mesh(shared.guestTorso, outfitMat);
  torso.position.set(0, 0.67, -0.02);
  torso.castShadow = castShadow;
  guest.add(torso);

  const shoulders = new THREE.Mesh(shared.guestShoulders, outfitMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.set(0, 0.84, -0.02);
  shoulders.castShadow = castShadow;
  guest.add(shoulders);

  const head = new THREE.Mesh(shared.guestHead, skinMat);
  head.position.set(0, 1.04, 0.01);
  head.castShadow = castShadow;
  guest.add(head);

  const hair = new THREE.Mesh(shared.guestHair, shared.hairMat);
  hair.position.set(0, 1.055, -0.01);
  guest.add(hair);

  for (const side of [-0.08, 0.08]) {
    const thigh = new THREE.Mesh(shared.guestThigh, shared.pantsMat);
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(side, 0.47, 0.12);
    guest.add(thigh);

    const shin = new THREE.Mesh(shared.guestShin, shared.pantsMat);
    shin.position.set(side, 0.22, 0.24);
    guest.add(shin);

    const arm = new THREE.Mesh(shared.guestArm, outfitMat);
    arm.position.set(side * 2.1, 0.72, 0.1);
    arm.rotation.x = Math.PI / 3;
    guest.add(arm);
  }

  return guest;
}

function buildWindowFrame(width: number, height: number, skyMat: THREE.Material, frameMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.12, height - 0.12), skyMat);
  glass.position.z = 0.03;
  g.add(glass);
  const topBar = createBox(width, 0.08, 0.08, frameMat, false);
  topBar.position.y = height / 2 - 0.04;
  const botBar = createBox(width, 0.08, 0.08, frameMat, false);
  botBar.position.y = -height / 2 + 0.04;
  const leftBar = createBox(0.08, height, 0.08, frameMat, false);
  leftBar.position.x = -width / 2 + 0.04;
  const rightBar = createBox(0.08, height, 0.08, frameMat, false);
  rightBar.position.x = width / 2 - 0.04;
  const midV = createBox(0.045, height - 0.1, 0.06, frameMat, false);
  const midH = createBox(width - 0.1, 0.045, 0.06, frameMat, false);
  g.add(topBar, botBar, leftBar, rightBar, midV, midH);
  return g;
}

export default function RestaurantFloor3D({
  tables,
  selectedTableId,
  unlockedTableId,
  onSelectTable,
  disableOccupied = false,
  heightClass = 'h-[430px] sm:h-[520px]',
  initialPreset = 'global',
  showDock = true,
}: RestaurantFloor3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<FloorPreset>(initialPreset);
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<{
    id: string;
    label: string;
    zone: string;
    seats: number;
    status: RestaurantTable['status'];
    x: number;
    y: number;
  } | null>(null);

  const presetRef = useRef(CAMERA_PRESETS[initialPreset]);
  const isTransitioningRef = useRef(false);
  const requestRenderRef = useRef<() => void>(() => {});
  const onSelectRef = useRef(onSelectTable);
  const disableOccupiedRef = useRef(disableOccupied);
  const selectedTableIdRef = useRef(selectedTableId);
  const unlockedTableIdRef = useRef(unlockedTableId);

  useEffect(() => {
    onSelectRef.current = onSelectTable;
    disableOccupiedRef.current = disableOccupied;
    selectedTableIdRef.current = selectedTableId;
    unlockedTableIdRef.current = unlockedTableId;
  }, [onSelectTable, disableOccupied, selectedTableId, unlockedTableId]);

  const resolvedTables = useMemo(() => {
    const source = tables && tables.length > 0 ? tables : DEFAULT_DEMO_TABLES;
    return FLOOR_SLOTS.map((slot, idx) => {
      const matched = source[idx];
      return {
        slot,
        id: matched?.id ?? slot.defaultId,
        label: matched?.label ?? slot.defaultLabel,
        zone: matched?.zone ?? slot.defaultZone,
        seats: matched?.seats ?? slot.seats,
        status: (matched?.status ?? 'vacant') as RestaurantTable['status'],
      };
    });
  }, [tables]);

  const resolvedTablesRef = useRef(resolvedTables);
  useEffect(() => {
    resolvedTablesRef.current = resolvedTables;
  }, [resolvedTables]);

  const statusKey = useMemo(
    () => resolvedTables.map((t) => `${t.id}:${t.status}:${t.seats}`).join('|') + `|sel:${selectedTableId ?? ''}`,
    [resolvedTables, selectedTableId]
  );

  const triggerPreset = (preset: FloorPreset) => {
    setActivePreset(preset);
    presetRef.current = CAMERA_PRESETS[preset];
    isTransitioningRef.current = true;
    requestRenderRef.current();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const profile = getGraphicsProfile();
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // Renderer tuned by device tier (software / touch tablet / desktop)
    const renderer = new THREE.WebGLRenderer({
      antialias: profile.antialias,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(profile.pixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = profile.enableShadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(profile.maxAnisotropy, renderer.capabilities.getMaxAnisotropy() || 1);

    // Scene with pure crisp white architectural studio background
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const disposables: Array<{ dispose: () => void }> = [];

    if (profile.enableEnvMap) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.45;
      pmrem.dispose();
      disposables.push(envTex);
    }

    // Camera
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS[initialPreset].pos);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[initialPreset].target);
    controls.enableDamping = profile.damping;
    controls.dampingFactor = 0.08;
    controls.minDistance = 6;
    controls.maxDistance = 32;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.update();

    // Balanced daylight studio lighting (compensates cleanly when PMREM is omitted on tablets)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xf2e8dc, profile.enableEnvMap ? 1.05 : 1.3);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff9f0, profile.enableEnvMap ? 1.45 : 1.6);
    keyLight.position.set(-10, 22, 16);
    keyLight.castShadow = profile.enableShadows;
    if (profile.enableShadows) {
      keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 55;
      const d = 14;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeef6fc, profile.enableEnvMap ? 0.55 : 0.7);
    fillLight.position.set(16, 12, -10);
    scene.add(fillLight);

    // Soft white ground shadow catcher
    const groundShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.ShadowMaterial({ opacity: 0.09, color: 0x2a1f18 })
    );
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.y = -0.22;
    groundShadow.receiveShadow = profile.enableShadows;
    scene.add(groundShadow);

    // Shared Textures & Materials
    const oakFloorTex = createOakFloorTexture(maxAniso);
    const tileFloorTex = createTileFloorTexture(maxAniso);
    const bathTileTex = createTileFloorTexture(maxAniso, '#cfd3d6', '#9da2a6', 8);
    const accentWallTex = createAccentWallpaperTexture(maxAniso);
    const skyTex = createWindowSkyTexture();
    const posTex = createPosScreenTexture();
    const slateWallTex = createSlateWallTexture();
    const sharedGeo = createSharedFloorGeometries();

    disposables.push(
      oakFloorTex,
      tileFloorTex,
      bathTileTex,
      accentWallTex,
      skyTex,
      posTex,
      slateWallTex,
      sharedGeo.chairRing,
      sharedGeo.chairLeg,
      sharedGeo.chairSeat,
      sharedGeo.chairBackOuter,
      sharedGeo.chairBackTop,
      sharedGeo.chairBackCore,
      sharedGeo.guestTorso,
      sharedGeo.guestShoulders,
      sharedGeo.guestHead,
      sharedGeo.guestHair,
      sharedGeo.guestThigh,
      sharedGeo.guestShin,
      sharedGeo.guestArm,
      sharedGeo.pantsMat,
      sharedGeo.hairMat,
      ...sharedGeo.skinMats,
      ...sharedGeo.outfitMats
    );

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xefe9e2, roughness: 0.88, metalness: 0.01 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x45413d, roughness: 0.72, metalness: 0.08 });
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d9, roughness: 0.9 });
    const oakFloorMat = new THREE.MeshStandardMaterial({ map: oakFloorTex, roughness: 0.62, metalness: 0.04 });
    const kitchenTileMat = new THREE.MeshStandardMaterial({ map: tileFloorTex, roughness: 0.55, metalness: 0.06 });
    const bathFloorMat = new THREE.MeshStandardMaterial({ map: bathTileTex, roughness: 0.65, metalness: 0.05 });
    const accentWallMat = new THREE.MeshStandardMaterial({ map: accentWallTex, roughness: 0.78 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xe56b14, roughness: 0.42, metalness: 0.04 });
    const tableWoodMat = new THREE.MeshStandardMaterial({ color: 0xdab98d, roughness: 0.48, metalness: 0.04 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x261c16, roughness: 0.55, metalness: 0.12 });
    const warmCabinetMat = new THREE.MeshStandardMaterial({ color: 0xb07540, roughness: 0.58, metalness: 0.04 });
    const graniteMat = new THREE.MeshStandardMaterial({ color: 0x3b3836, roughness: 0.35, metalness: 0.18 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xc2c6ca, roughness: 0.28, metalness: 0.75 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f2, roughness: 0.42, metalness: 0.04 });
    const cognacLeatherMat = new THREE.MeshStandardMaterial({ color: 0x8f4e27, roughness: 0.52, metalness: 0.05 });
    const slateWallMat = new THREE.MeshStandardMaterial({ map: slateWallTex, roughness: 0.78 });
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex });
    const posScreenMat = new THREE.MeshBasicMaterial({ map: posTex, toneMapped: false });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd9edf7,
      transparent: true,
      opacity: 0.36,
      roughness: 0.15,
      metalness: 0.08,
    });

    const building = new THREE.Group();
    scene.add(building);

    // Architectural footprint: W = 18.4 (-9.2..+9.2), D = 10.6 (-5.3..+5.3)
    const W = 18.4;
    const D = 10.6;
    const H = 2.45; // cutaway wall height
    const T = 0.22; // exterior wall thickness

    // Base plinth
    const plinth = createBox(W + T * 2, 0.22, D + T * 2, slabMat, true, true);
    plinth.position.y = -0.11;
    building.add(plinth);

    // Floors by zone
    // Main dining + corridor + reception oak wood floor
    const diningFloor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.02, D), oakFloorMat);
    diningFloor.position.set(3.9, 0.01, 0);
    diningFloor.receiveShadow = true;
    building.add(diningFloor);

    // Office wood floor
    const officeFloor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.02, 5.4), oakFloorMat);
    officeFloor.position.set(-5.3, 0.01, -2.6);
    officeFloor.receiveShadow = true;
    building.add(officeFloor);

    // Commercial kitchen ceramic tile floor
    const kitchenFloor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.022, 5.2), kitchenTileMat);
    kitchenFloor.position.set(-5.3, 0.011, 2.7);
    kitchenFloor.receiveShadow = true;
    building.add(kitchenFloor);

    // Restroom tile strip
    const restFloor = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.024, 3.2), bathFloorMat);
    restFloor.position.set(-1.3, 0.012, -3.7);
    restFloor.receiveShadow = true;
    building.add(restFloor);

    // Exterior cutaway walls (matching image_8a7d574c.png: full height back & left, low curb on front so interior is crystal clear!)
    // Back wall (-Z)
    const backWall = createBox(W + T * 2, H, T, wallMat);
    backWall.position.set(0, H / 2, -D / 2 - T / 2);
    building.add(backWall);
    const backCap = createBox(W + T * 2 + 0.02, 0.05, T + 0.02, wallCapMat, false);
    backCap.position.set(0, H + 0.025, -D / 2 - T / 2);
    building.add(backCap);

    // Dark patterned espresso wallpaper inside dining back wall (x: 0.35..9.2)
    const wallpaper = new THREE.Mesh(new THREE.PlaneGeometry(8.85, H - 0.12), accentWallMat);
    wallpaper.position.set(4.78, H / 2, -D / 2 + 0.02);
    building.add(wallpaper);

    // Left exterior wall (-X)
    const leftWall = createBox(T, H, D + T * 2, wallMat);
    leftWall.position.set(-W / 2 - T / 2, H / 2, 0);
    building.add(leftWall);
    const leftCap = createBox(T + 0.02, 0.05, D + T * 2 + 0.02, wallCapMat, false);
    leftCap.position.set(-W / 2 - T / 2, H + 0.025, 0);
    building.add(leftCap);

    // Front cutaway low wall (+Z) so camera sees directly into dining & kitchen!
    const frontLowWall = createBox(W + T * 2, 0.48, T, wallMat);
    frontLowWall.position.set(0, 0.24, D / 2 + T / 2);
    building.add(frontLowWall);

    // Right entrance wall (+X) with glass double door & storefront windows
    const rightLowS = createBox(T, 0.48, 3.2, wallMat);
    rightLowS.position.set(W / 2 + T / 2, 0.24, 3.7);
    const rightLowN = createBox(T, 0.48, 3.2, wallMat);
    rightLowN.position.set(W / 2 + T / 2, 0.24, -3.7);
    const rightDoorL = createBox(0.06, 1.55, 1.9, glassMat, false);
    rightDoorL.position.set(W / 2 + T / 2, 0.78, 0);
    const doorFrameTop = createBox(T + 0.02, 0.08, 4.1, wallCapMat, false);
    doorFrameTop.position.set(W / 2 + T / 2, 1.58, 0);
    const doorHandleL = createBox(0.12, 0.22, 0.04, darkWoodMat, false);
    doorHandleL.position.set(W / 2 + T / 2, 0.9, -0.14);
    const doorHandleR = createBox(0.12, 0.22, 0.04, darkWoodMat, false);
    doorHandleR.position.set(W / 2 + T / 2, 0.9, 0.14);
    building.add(rightLowS, rightLowN, rightDoorL, doorFrameTop, doorHandleL, doorHandleR);

    // Window panels on right wall flanking entrance
    const rightWinS = createBox(0.06, 0.85, 2.5, glassMat, false);
    rightWinS.position.set(W / 2 + T / 2, 0.92, 3.5);
    const rightWinN = createBox(0.06, 0.85, 2.5, glassMat, false);
    rightWinN.position.set(W / 2 + T / 2, 0.92, -3.5);
    building.add(rightWinS, rightWinN);

    // Interior partition walls (cutaway height 1.55 so layout reads effortlessly)
    const pH = 1.65;
    // Office / Kitchen divider (z = 0.2, x: -9.2..-1.5)
    const divOK = createBox(7.7, pH, 0.16, wallMat);
    divOK.position.set(-5.35, pH / 2, 0.2);
    building.add(divOK);

    // Kitchen / Reception divider (x = -1.5, z: 0.2..5.2)
    const divKR = createBox(0.16, pH, 3.6, wallMat);
    divKR.position.set(-1.5, pH / 2, 2.9);
    building.add(divKR);

    // Restrooms back slate wall strip + partitions
    const restSlateBack = createBox(4.3, H - 0.1, 0.04, slateWallMat, false);
    restSlateBack.position.set(-1.7, H / 2, -5.26);
    building.add(restSlateBack);

    const restDividerX = [-3.9, -2.1, -0.35, 0.35];
    restDividerX.forEach((rx, idx) => {
      const len = idx === 3 ? 3.5 : 2.3;
      const rw = createBox(0.14, idx === 3 ? pH + 0.1 : pH - 0.25, len, idx === 3 ? wallMat : slateWallMat);
      rw.position.set(rx, (idx === 3 ? pH + 0.1 : pH - 0.25) / 2, -5.3 + len / 2);
      building.add(rw);
    });
    // Small wallpaper accent return on restroom side facing dining
    const diningReturn = new THREE.Mesh(new THREE.PlaneGeometry(3.45, pH), accentWallMat);
    diningReturn.rotation.y = Math.PI / 2;
    diningReturn.position.set(0.43, pH / 2, -3.55);
    building.add(diningReturn);

    // Front restrooms hallway partition
    const restFrontWall = createBox(1.85, pH - 0.25, 0.14, wallMat);
    restFrontWall.position.set(-1.25, (pH - 0.25) / 2, -2.8);
    building.add(restFrontWall);

    // Windows on back wall (Office & Restrooms) and left wall (Kitchen & Office)
    const winOffice1 = buildWindowFrame(1.45, 1.35, skyMat, whiteMat);
    winOffice1.position.set(-7.65, 1.35, -5.25);
    const winOffice2 = buildWindowFrame(1.45, 1.35, skyMat, whiteMat);
    winOffice2.position.set(-5.0, 1.35, -5.25);
    const winRest = buildWindowFrame(0.68, 0.56, skyMat, whiteMat);
    winRest.position.set(-0.7, 1.68, -5.25);
    building.add(winOffice1, winOffice2, winRest);

    const winLeftOffice = buildWindowFrame(1.35, 0.86, skyMat, whiteMat);
    winLeftOffice.rotation.y = Math.PI / 2;
    winLeftOffice.position.set(-9.15, 1.48, -2.55);
    const winLeftKitchen = buildWindowFrame(1.25, 0.8, skyMat, whiteMat);
    winLeftKitchen.rotation.y = Math.PI / 2;
    winLeftKitchen.position.set(-9.15, 1.48, 2.35);
    building.add(winLeftOffice, winLeftKitchen);

    // ==================== BACK OFFICE (-X, -Z) ====================
    // Wall-mounted Split AC unit
    const acBody = createBox(1.25, 0.34, 0.28, whiteMat);
    acBody.position.set(-7.65, 2.15, -5.06);
    building.add(acBody);

    // Small white cabinet in corner
    const cornerCab = createBox(0.85, 0.82, 0.65, whiteMat);
    cornerCab.position.set(-6.35, 0.41, -4.65);
    building.add(cornerCab);

    // Tufted cognac leather sofa
    const sofa = new THREE.Group();
    const sSeat = createBox(2.25, 0.4, 0.82, cognacLeatherMat);
    sSeat.position.y = 0.25;
    const sBack = createBox(2.25, 0.78, 0.24, cognacLeatherMat);
    sBack.position.set(0, 0.52, -0.32);
    const sArmL = createBox(0.22, 0.62, 0.82, cognacLeatherMat);
    sArmL.position.set(-1.02, 0.38, 0);
    const sArmR = createBox(0.22, 0.62, 0.82, cognacLeatherMat);
    sArmR.position.set(1.02, 0.38, 0);
    sofa.add(sSeat, sBack, sArmL, sArmR);
    sofa.rotation.y = Math.PI / 2;
    sofa.position.set(-8.52, 0, -2.55);
    building.add(sofa);

    // Executive white desk + monitor + chairs
    const execDesk = createBox(1.8, 0.08, 0.95, whiteMat);
    execDesk.position.set(-5.7, 0.74, -2.25);
    const execLegL = createBox(0.08, 0.72, 0.88, whiteMat);
    execLegL.position.set(-6.52, 0.36, -2.25);
    const execLegR = createBox(0.08, 0.72, 0.88, whiteMat);
    execLegR.position.set(-4.88, 0.36, -2.25);
    const officeMon = createBox(0.55, 0.34, 0.04, darkWoodMat);
    officeMon.position.set(-5.8, 1.04, -2.42);
    const officeStand = createBox(0.06, 0.14, 0.06, steelMat);
    officeStand.position.set(-5.8, 0.85, -2.42);
    building.add(execDesk, execLegL, execLegR, officeMon, officeStand);

    const buildSwivelChair = (x: number, z: number, rotY = 0) => {
      const c = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), darkWoodMat);
      base.position.y = 0.2;
      const wheelStar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 5), darkWoodMat);
      wheelStar.position.y = 0.04;
      const seat = createBox(0.46, 0.08, 0.44, darkWoodMat);
      seat.position.y = 0.42;
      const back = createBox(0.44, 0.52, 0.08, darkWoodMat);
      back.position.set(0, 0.68, -0.2);
      c.add(base, wheelStar, seat, back);
      c.position.set(x, 0, z);
      c.rotation.y = rotY;
      return c;
    };
    building.add(
      buildSwivelChair(-5.7, -3.1, 0),
      buildSwivelChair(-6.2, -1.45, Math.PI - 0.15),
      buildSwivelChair(-5.25, -1.45, Math.PI + 0.15)
    );

    // ==================== RESTROOMS (-X..0, -Z) ====================
    const buildToilet = (x: number, z: number) => {
      const t = new THREE.Group();
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.38, 12), whiteMat);
      bowl.position.set(0, 0.19, 0.14);
      const tank = createBox(0.36, 0.46, 0.22, whiteMat);
      tank.position.set(0, 0.48, -0.14);
      t.add(bowl, tank);
      t.position.set(x, 0, z);
      return t;
    };
    const buildSink = (x: number, z: number) => {
      const s = new THREE.Group();
      const van = createBox(0.55, 0.72, 0.4, warmCabinetMat);
      van.position.y = 0.36;
      const basin = createBox(0.58, 0.12, 0.44, whiteMat);
      basin.position.y = 0.78;
      s.add(van, basin);
      s.position.set(x, 0, z);
      return s;
    };
    building.add(buildToilet(-3.0, -4.65), buildToilet(-1.25, -4.65), buildSink(-0.7, -4.9));

    // ==================== COMMERCIAL KITCHEN (-X, +Z) ====================
    // Back kitchen counter run with warm oak lower cabinets & dark stone top
    const kitCabLeft = createBox(1.0, 0.85, 3.65, warmCabinetMat);
    kitCabLeft.position.set(-8.62, 0.425, 2.22);
    const kitTopLeft = createBox(1.04, 0.08, 3.7, graniteMat);
    kitTopLeft.position.set(-8.62, 0.88, 2.22);
    building.add(kitCabLeft, kitTopLeft);

    const kitCabBottom = createBox(4.8, 0.85, 0.92, warmCabinetMat);
    kitCabBottom.position.set(-5.7, 0.425, 4.68);
    const kitTopBottom = createBox(4.85, 0.08, 0.96, graniteMat);
    kitTopBottom.position.set(-5.7, 0.88, 4.68);
    building.add(kitCabBottom, kitTopBottom);

    // Double stainless steel sink
    const sinkRec = createBox(0.66, 0.06, 1.05, steelMat);
    sinkRec.position.set(-8.6, 0.94, 1.65);
    const faucet = createBox(0.05, 0.32, 0.05, steelMat);
    faucet.position.set(-8.95, 1.1, 1.65);
    building.add(sinkRec, faucet);

    // 4-burner commercial gas stove
    const stovePlate = createBox(1.1, 0.06, 0.72, darkWoodMat);
    stovePlate.position.set(-5.8, 0.94, 4.66);
    building.add(stovePlate);
    for (const [bx, bz] of [
      [-6.1, 4.48],
      [-5.5, 4.48],
      [-6.1, 4.82],
      [-5.5, 4.82],
    ]) {
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.04, 12), steelMat);
      burner.position.set(bx, 0.98, bz);
      building.add(burner);
    }

    // Stainless steel fridge
    const fridge = createBox(0.98, 1.88, 0.86, steelMat);
    fridge.position.set(-2.6, 0.94, 4.62);
    const fridgeSeam = createBox(0.99, 0.03, 0.04, darkWoodMat, false);
    fridgeSeam.position.set(-2.6, 1.15, 4.18);
    building.add(fridge, fridgeSeam);

    // ==================== RECEPTION / CASHIER DESK ====================
    const recCounterFront = createBox(0.75, 0.98, 2.55, warmCabinetMat);
    recCounterFront.position.set(-0.22, 0.49, 3.35);
    const recCounterTop = createBox(0.84, 0.09, 2.65, graniteMat);
    recCounterTop.position.set(-0.22, 1.02, 3.35);
    const recSide = createBox(1.15, 1.12, 0.48, graniteMat);
    recSide.position.set(-0.62, 0.56, 2.02);
    const posStand = createBox(0.08, 0.16, 0.08, darkWoodMat);
    posStand.position.set(-0.2, 1.14, 3.1);
    const posScreen = createBox(0.05, 0.36, 0.56, posScreenMat, false);
    posScreen.position.set(-0.24, 1.38, 3.1);
    const posBack = createBox(0.03, 0.38, 0.58, darkWoodMat);
    posBack.position.set(-0.2, 1.38, 3.1);
    const recChair = buildSwivelChair(-0.98, 3.45, Math.PI / 2);
    const recFileCab = createBox(0.55, 1.18, 0.55, tableWoodMat);
    recFileCab.position.set(-1.02, 0.59, 1.15);
    // Decorative white vase on counter corner
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.24, 10), whiteMat);
    vase.position.set(-0.22, 1.18, 2.25);
    building.add(recCounterFront, recCounterTop, recSide, posStand, posScreen, posBack, recChair, recFileCab, vase);

    // ==================== MAIN DINING TABLES (Interactive & Status-Mapped) ====================
    const clickableMeshes: THREE.Object3D[] = [];
    const statusVisuals = new Map<
      number,
      {
        ring: THREE.Mesh;
        guestsGroup: THREE.Group;
        tableTop: THREE.Mesh;
        tent: THREE.Group;
      }
    >();

    FLOOR_SLOTS.forEach((slot) => {
      const group = new THREE.Group();
      group.position.set(slot.x, 0, slot.z);
      group.userData.slotIndex = slot.slotIndex;
      building.add(group);

      // Subtle status ring flush on floor under table
      const ringGeo = new THREE.RingGeometry(
        slot.kind === 'booth' ? 0.92 : 0.62,
        slot.kind === 'booth' ? 1.04 : 0.72,
        36
      );
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x16a34a,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.028;
      group.add(ring);

      // Dining wood table
      const tableTop = createBox(slot.tableW, 0.07, slot.tableD, tableWoodMat.clone());
      tableTop.position.y = 0.74;
      tableTop.userData.slotIndex = slot.slotIndex;
      group.add(tableTop);
      clickableMeshes.push(tableTop);

      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.72, 10), darkWoodMat);
      pedestal.position.y = 0.36;
      pedestal.castShadow = true;
      const baseFoot = createBox(slot.kind === 'booth' ? 0.68 : 0.48, 0.04, slot.kind === 'booth' ? 0.5 : 0.48, darkWoodMat);
      baseFoot.position.y = 0.02;
      group.add(pedestal, baseFoot);

      // Reserved table tent sign
      const tent = new THREE.Group();
      const tentBody = createBox(0.22, 0.16, 0.12, new THREE.MeshStandardMaterial({ color: 0xca6e20, roughness: 0.4 }));
      tentBody.position.set(0, 0.85, 0);
      tent.add(tentBody);
      tent.visible = false;
      group.add(tent);

      // Guests container (populated when occupied!)
      const guestsGroup = new THREE.Group();
      group.add(guestsGroup);

      if (slot.kind === 'booth') {
        const booth = buildBanquetteBooth(slot.tableW + 0.12, orangeMat, darkWoodMat, profile.enableShadows);
        booth.position.set(0, 0, -1.02);
        booth.userData.slotIndex = slot.slotIndex;
        booth.traverse((child) => {
          child.userData.slotIndex = slot.slotIndex;
        });
        group.add(booth);
        clickableMeshes.push(booth);

        const ch1 = buildBarrelChair(orangeMat, darkWoodMat, sharedGeo, profile.enableShadows);
        ch1.position.set(-0.42, 0, 0.88);
        ch1.rotation.y = Math.PI;
        ch1.traverse((child) => {
          child.userData.slotIndex = slot.slotIndex;
        });
        const ch2 = buildBarrelChair(orangeMat, darkWoodMat, sharedGeo, profile.enableShadows);
        ch2.position.set(0.42, 0, 0.88);
        ch2.rotation.y = Math.PI;
        ch2.traverse((child) => {
          child.userData.slotIndex = slot.slotIndex;
        });
        group.add(ch1, ch2);
        clickableMeshes.push(ch1, ch2);

        const g1 = buildSeatedGuest(slot.slotIndex * 4 + 0, sharedGeo, profile.enableShadows);
        g1.position.set(-0.42, 0, -0.96);
        const g2 = buildSeatedGuest(slot.slotIndex * 4 + 1, sharedGeo, profile.enableShadows);
        g2.position.set(0.42, 0, -0.96);
        const g3 = buildSeatedGuest(slot.slotIndex * 4 + 2, sharedGeo, profile.enableShadows);
        g3.position.set(-0.42, 0, 0.86);
        g3.rotation.y = Math.PI;
        const g4 = buildSeatedGuest(slot.slotIndex * 4 + 3, sharedGeo, profile.enableShadows);
        g4.position.set(0.42, 0, 0.86);
        g4.rotation.y = Math.PI;
        guestsGroup.add(g1, g2, g3, g4);
      } else {
        const chL = buildBarrelChair(orangeMat, darkWoodMat, sharedGeo, profile.enableShadows);
        chL.position.set(-0.74, 0, 0);
        chL.rotation.y = Math.PI / 2;
        chL.traverse((child) => {
          child.userData.slotIndex = slot.slotIndex;
        });
        const chR = buildBarrelChair(orangeMat, darkWoodMat, sharedGeo, profile.enableShadows);
        chR.position.set(0.74, 0, 0);
        chR.rotation.y = -Math.PI / 2;
        chR.traverse((child) => {
          child.userData.slotIndex = slot.slotIndex;
        });
        group.add(chL, chR);
        clickableMeshes.push(chL, chR);

        const g1 = buildSeatedGuest(slot.slotIndex * 2 + 1, sharedGeo, profile.enableShadows);
        g1.position.set(-0.72, 0, 0);
        g1.rotation.y = Math.PI / 2;
        const g2 = buildSeatedGuest(slot.slotIndex * 2 + 2, sharedGeo, profile.enableShadows);
        g2.position.set(0.72, 0, 0);
        g2.rotation.y = -Math.PI / 2;
        guestsGroup.add(g1, g2);
      }

      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(slot.tableW + 0.7, 1.3, slot.kind === 'booth' ? 2.5 : 1.7),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.set(0, 0.65, slot.kind === 'booth' ? -0.1 : 0);
      hitBox.userData.slotIndex = slot.slotIndex;
      group.add(hitBox);
      clickableMeshes.push(hitBox);

      statusVisuals.set(slot.slotIndex, { ring, guestsGroup, tableTop, tent });
    });

    const updateTableVisuals = () => {
      const current = resolvedTablesRef.current;
      current.forEach((item) => {
        const vis = statusVisuals.get(item.slot.slotIndex);
        if (!vis) return;
        const isSelected = selectedTableIdRef.current && selectedTableIdRef.current === item.id;
        const ringMat = vis.ring.material as THREE.MeshBasicMaterial;
        const topMat = vis.tableTop.material as THREE.MeshStandardMaterial;

        if (isSelected) {
          ringMat.color.setHex(0x1e4e5f);
          ringMat.opacity = 0.85;
          topMat.color.setHex(0xe8c99d);
          vis.guestsGroup.visible = item.status === 'occupied' || item.status === 'billing';
          vis.tent.visible = item.status === 'reserved';
        } else if (item.status === 'occupied' || item.status === 'billing') {
          ringMat.color.setHex(0x6b5b50);
          ringMat.opacity = disableOccupiedRef.current ? 0.55 : 0.35;
          topMat.color.setHex(disableOccupiedRef.current ? 0xb5aba2 : 0xdab98d);
          vis.guestsGroup.visible = true;
          vis.tent.visible = false;
        } else if (item.status === 'reserved') {
          ringMat.color.setHex(0xca6e20);
          ringMat.opacity = 0.62;
          topMat.color.setHex(0xdab98d);
          vis.guestsGroup.visible = false;
          vis.tent.visible = true;
        } else {
          ringMat.color.setHex(0x1e4e5f);
          ringMat.opacity = 0.25;
          topMat.color.setHex(0xdab98d);
          vis.guestsGroup.visible = false;
          vis.tent.visible = false;
        }
      });
      requestRenderRef.current();
    };

    (container as unknown as { __updateFloorVisuals?: () => void }).__updateFloorVisuals = updateTableVisuals;

    // Raycasting hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const pickSlot = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, true);
      if (hits.length === 0) return null;
      const idx = hits[0].object.userData.slotIndex;
      if (typeof idx !== 'number') return null;
      return {
        meta: resolvedTablesRef.current[idx],
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const isTableBlocked = (meta: { id: string; status: RestaurantTable['status'] }) => {
      if (!disableOccupiedRef.current) return false;
      if (unlockedTableIdRef.current && meta.id.toUpperCase() === unlockedTableIdRef.current.toUpperCase()) {
        return false;
      }
      return meta.status === 'occupied' || meta.status === 'billing' || meta.status === 'reserved';
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = pickSlot(e.clientX, e.clientY);
      if (hit && hit.meta) {
        const blocked = isTableBlocked(hit.meta);
        renderer.domElement.style.cursor = blocked ? 'not-allowed' : 'pointer';
        setHoveredSlot({
          id: hit.meta.id,
          label: hit.meta.label,
          zone: hit.meta.zone,
          seats: hit.meta.seats,
          status: hit.meta.status,
          x: hit.x,
          y: hit.y,
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredSlot(null);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      isTransitioningRef.current = false;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // ignore orbit drag
      const hit = pickSlot(e.clientX, e.clientY);
      if (hit && hit.meta) {
        if (isTableBlocked(hit.meta)) return;
        onSelectRef.current?.(hit.meta.id, hit.meta.seats);
      }
    };

    const handlePointerLeave = () => {
      setHoveredSlot(null);
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // Render-on-demand loop (stops completely when idle or off-screen!)
    let rafId = 0;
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
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          rafId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          rafId = window.setTimeout(cb, 80);
        }
      };
      rafId = window.setTimeout(poll, 6);
    };

    const requestRender = () => {
      if (disposed || !isVisible) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (isTransitioningRef.current) {
          const targetPos = presetRef.current.pos;
          const targetLook = presetRef.current.target;
          if (profile.isSoftwareGl) {
            camera.position.set(targetPos[0], targetPos[1], targetPos[2]);
            controls.target.set(targetLook[0], targetLook[1], targetLook[2]);
            isTransitioningRef.current = false;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos[0], 6, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos[1], 6, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos[2], 6, dt);
            controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook[0], 6, dt);
            controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook[1], 6, dt);
            controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook[2], 6, dt);
            if (
              Math.abs(camera.position.x - targetPos[0]) < 0.04 &&
              Math.abs(camera.position.y - targetPos[1]) < 0.04 &&
              Math.abs(camera.position.z - targetPos[2]) < 0.04
            ) {
              isTransitioningRef.current = false;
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

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (disposed) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    const stopObservingVis = observeElementVisibility(container, (vis) => {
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

    updateTableVisuals();
    if (!profile.isSoftwareGl) renderer.compile(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      ro.disconnect();
      stopObservingVis();
      detachCtx();
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      disposables.forEach((dObj) => dObj.dispose());
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      delete (container as unknown as { __updateFloorVisuals?: () => void }).__updateFloorVisuals;
    };
  }, [initialPreset]);

  // Trigger lightweight visual update when table statuses or selection change
  useEffect(() => {
    const container = mountRef.current as (HTMLDivElement & { __updateFloorVisuals?: () => void }) | null;
    container?.__updateFloorVisuals?.();
  }, [statusKey, disableOccupied]);

  const statusLabel = (s: RestaurantTable['status']) => {
    if (s === 'occupied' || s === 'billing') return 'Occupée';
    if (s === 'reserved') return 'Réservée';
    return 'Libre';
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl border border-[#ECE8E3] bg-white overflow-hidden select-none`}>
      {/* Dedicated WebGL canvas mount : zero backdrop-blur overlays */}
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center gap-2 text-center p-6 z-30">
          <i className="fa-solid fa-layer-group text-2xl text-[#CA6E20]" aria-hidden="true" />
          <p className="text-sm font-black text-[#231A14]">Plan 3D temporairement mis en pause</p>
          <p className="text-xs text-[#6B5B50]">Le contexte graphique se réinitialisera automatiquement.</p>
        </div>
      )}

      {/* Crisp minimal top-left status legend (solid bg, no blur) */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2 bg-white/95 border border-[#ECE8E3] rounded-xl px-3 py-1.5 text-[11px] font-bold text-[#231A14]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#1E4E5F]" aria-hidden="true" />
          Libre
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#CA6E20]" aria-hidden="true" />
          Réservée
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[#6B5B50]" aria-hidden="true" />
          Occupée
        </span>
      </div>

      {/* Hover Tooltip */}
      {hoveredSlot && (
        <div
          className="pointer-events-none absolute z-20 px-3 py-2 rounded-xl bg-[#231A14] text-white text-xs shadow-lg whitespace-nowrap"
          style={{
            left: Math.min(Math.max(12, hoveredSlot.x + 14), 520),
            top: Math.max(12, hoveredSlot.y - 52),
          }}
        >
          <p className="font-black">
            {hoveredSlot.label} · {hoveredSlot.seats} pl.
          </p>
          <p className="text-[11px] text-white/75">
            {hoveredSlot.zone} · {statusLabel(hoveredSlot.status)}
            {disableOccupied &&
            !(unlockedTableId && hoveredSlot.id.toUpperCase() === unlockedTableId.toUpperCase()) &&
            (hoveredSlot.status === 'occupied' || hoveredSlot.status === 'billing' || hoveredSlot.status === 'reserved')
              ? hoveredSlot.status === 'reserved'
                ? ' · code requis'
                : ' (indisponible)'
              : ''}
          </p>
        </div>
      )}

      {/* Collapsible bottom camera preset dock */}
      {showDock && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-white border border-[#ECE8E3] rounded-xl p-1 shadow-sm max-w-[calc(100%-24px)] overflow-x-auto no-scrollbar">
          {dockOpen && (
            <>
              {(Object.keys(CAMERA_PRESETS) as FloorPreset[]).map((key) => {
                const active = activePreset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => triggerPreset(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#CA6E20] text-white'
                        : 'text-[#6B5B50] hover:bg-[#F7F4F0] hover:text-[#231A14]'
                    }`}
                  >
                    <i className={`${CAMERA_PRESETS[key].icon} text-[10px]`} aria-hidden="true" />
                    <span>{CAMERA_PRESETS[key].label}</span>
                  </button>
                );
              })}
            </>
          )}
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="w-7 h-7 rounded-lg text-[#6B5B50] hover:bg-[#F7F4F0] hover:text-[#231A14] flex items-center justify-center shrink-0 cursor-pointer"
            title={dockOpen ? 'Réduire les vues' : 'Afficher les vues'}
            aria-label={dockOpen ? 'Réduire les vues' : 'Afficher les vues'}
          >
            <i className={`fa-solid ${dockOpen ? 'fa-chevron-left' : 'fa-compass'} text-[11px]`} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
