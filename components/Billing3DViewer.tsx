'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { formatMoney } from '@/lib/format';
import { attachContextLossHandlers, getGraphicsProfile, observeElementVisibility } from '@/lib/webgl';

type BillingFinish = 'purple' | 'emerald' | 'obsidian';

interface Billing3DViewerProps {
  institutionName: string;
  invoiceId: string;
  totalAmount: number;
  currency: string;
  vatLabel: string;
  tableLabel?: string;
  heightClass?: string;
}

const FINISH_PALETTES: Record<BillingFinish, { label: string; header: string; accent: string; base: string; swatch: string }> = {
  purple: { label: 'Ambre', header: '#14162B', accent: '#474AF0', base: '#E2E5F0', swatch: '#474AF0' },
  emerald: { label: 'Pétrole', header: '#075750', accent: '#0F9B8E', base: '#DAF0ED', swatch: '#0F9B8E' },
  obsidian: { label: 'Obsidienne', header: '#15151C', accent: '#B2B5F8', base: '#302721', swatch: '#14162B' },
};

function drawReceiptCanvas(
  params: {
    institutionName: string;
    invoiceId: string;
    totalAmount: number;
    currency: string;
    vatLabel: string;
    header: string;
    accent: string;
  },
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 576;
  const ctx = c.getContext('2d')!;
  ctx.scale(0.75, 0.75);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 512, 768);

  // Header band
  ctx.fillStyle = params.header;
  ctx.fillRect(0, 0, 512, 168);
  ctx.fillStyle = params.accent;
  ctx.fillRect(0, 0, 512, 14);

  ctx.fillStyle = '#B2B5F8';
  ctx.font = 'bold 20px "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FACTURE NUMÉRIQUE', 256, 62);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Instrument Sans", sans-serif';
  ctx.fillText((params.institutionName || 'TableoX').slice(0, 22), 256, 112);

  ctx.fillStyle = '#CFD2FB';
  ctx.font = '600 22px monospace';
  ctx.fillText(`#${params.invoiceId}`, 256, 146);

  // Sample lines
  ctx.textAlign = 'left';
  ctx.fillStyle = '#5A607F';
  ctx.font = '600 20px "Instrument Sans", sans-serif';
  const rows = [
    ['1x Formule Signature', formatMoney(Math.round(params.totalAmount * 0.65), params.currency)],
    ['2x Boisson Maison', formatMoney(Math.round(params.totalAmount * 0.35), params.currency)],
  ];
  rows.forEach(([label, price], idx) => {
    const y = 240 + idx * 54;
    ctx.fillStyle = '#14162B';
    ctx.fillText(label, 44, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 468, y);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#E2E5F0';
    ctx.fillRect(44, y + 18, 424, 2);
  });

  // VAT & Total
  ctx.fillStyle = '#5A607F';
  ctx.font = '600 20px "Instrument Sans", sans-serif';
  ctx.fillText(params.vatLabel, 44, 386);

  ctx.fillStyle = '#14162B';
  ctx.font = 'bold 28px "Instrument Sans", sans-serif';
  ctx.fillText('TOTAL NET', 44, 446);
  ctx.textAlign = 'right';
  ctx.fillStyle = params.accent;
  ctx.font = 'bold 34px "Instrument Sans", sans-serif';
  ctx.fillText(formatMoney(params.totalAmount, params.currency), 468, 446);

  // Procedural stylized QR graphic
  ctx.fillStyle = '#F6F7FC';
  ctx.fillRect(156, 490, 200, 200);
  ctx.strokeStyle = '#CFD2FB';
  ctx.lineWidth = 3;
  ctx.strokeRect(156, 490, 200, 200);

  ctx.fillStyle = '#14162B';
  const qrSeed = params.invoiceId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 7);
  const cell = 14;
  for (let r = 0; r < 11; r++) {
    for (let col = 0; col < 11; col++) {
      const corner =
        (r < 3 && col < 3) || (r < 3 && col > 7) || (r > 7 && col < 3);
      const fill = corner || ((r * 13 + col * 7 + qrSeed) % 3 === 0);
      if (fill) {
        ctx.fillRect(179 + col * cell, 513 + r * cell, cell - 2, cell - 2);
      }
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5A607F';
  ctx.font = '600 18px "Instrument Sans", sans-serif';
  ctx.fillText('Scannez pour régler ou archiver', 256, 728);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export default function Billing3DViewer({
  institutionName,
  invoiceId,
  totalAmount,
  currency,
  vatLabel,
  tableLabel = 'T1',
  heightClass = 'h-[360px]',
}: Billing3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const receiptMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const standAccentRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const maxAnisoRef = useRef<number>(4);
  const requestRenderRef = useRef<() => void>(() => {});
  const [finish, setFinish] = useState<BillingFinish>('purple');
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const profile = getGraphicsProfile();
    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 240);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF0FF');
    scene.fog = new THREE.Fog('#EEF0FF', 8, 18);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(2.4, 2.3, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: profile.antialias, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(profile.pixelRatio);
    renderer.shadowMap.enabled = profile.enableShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    maxAnisoRef.current = Math.min(profile.maxAnisotropy, renderer.capabilities.getMaxAnisotropy() || 1);

    let envTex: THREE.Texture | null = null;
    if (profile.enableEnvMap) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    }

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#AAB0FA', profile.enableEnvMap ? 1.0 : 1.28);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF6E5', profile.enableEnvMap ? 2.0 : 2.15);
    key.position.set(4, 7, 5);
    key.castShadow = profile.enableShadows;
    if (key.castShadow) {
      key.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    }
    scene.add(key);

    // Podium base
    const podiumGeo = new THREE.CylinderGeometry(2.3, 2.45, 0.16, 32);
    const podiumMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55, metalness: 0.08 });
    const podium = new THREE.Mesh(podiumGeo, podiumMat);
    podium.position.y = -0.08;
    podium.receiveShadow = profile.enableShadows;
    scene.add(podium);

    // Invoice Card composite
    const cardGroup = new THREE.Group();
    cardGroup.position.set(-0.6, 1.38, 0.1);
    cardGroup.rotation.y = 0.22;

    const cardBodyMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.42, metalness: 0.06 });
    const cardBody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.52, 0.08), cardBodyMat);
    cardBody.castShadow = true;
    cardGroup.add(cardBody);

    const receiptFaceMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.55, metalness: 0.02 });
    receiptMatRef.current = receiptFaceMat;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 2.44), receiptFaceMat);
    face.position.z = 0.042;
    cardGroup.add(face);
    scene.add(cardGroup);

    // Countertop QR stand
    const standGroup = new THREE.Group();
    standGroup.position.set(1.05, 0, -0.1);
    standGroup.rotation.y = -0.32;

    const baseStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.12, 0.72),
      new THREE.MeshStandardMaterial({ color: '#14162B', roughness: 0.4, metalness: 0.35 })
    );
    baseStand.position.y = 0.06;
    baseStand.castShadow = true;
    standGroup.add(baseStand);

    const standAccentMat = new THREE.MeshStandardMaterial({ color: '#474AF0', roughness: 0.3, metalness: 0.25 });
    standAccentRef.current = standAccentMat;
    const standPanel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.25, 0.08), standAccentMat);
    standPanel.position.set(0, 0.68, -0.05);
    standPanel.rotation.x = -0.18;
    standPanel.castShadow = true;
    standGroup.add(standPanel);

    const miniTex = drawReceiptCanvas(
      {
        institutionName: tableLabel ? `${institutionName} · ${tableLabel}` : institutionName,
        invoiceId,
        totalAmount,
        currency,
        vatLabel,
        header: FINISH_PALETTES[finish].header,
        accent: FINISH_PALETTES[finish].accent,
      },
      maxAnisoRef.current
    );
    receiptFaceMat.map = miniTex;
    receiptFaceMat.needsUpdate = true;

    const screenMat = new THREE.MeshStandardMaterial({ map: miniTex, roughness: 0.25, metalness: 0.1 });
    const standScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.12), screenMat);
    standScreen.position.set(0, 0.68, 0.005);
    standScreen.rotation.x = -0.18;
    standGroup.add(standScreen);

    scene.add(standGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0.1, 1.2, 0);
    controls.enableDamping = profile.damping;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 2.8;
    controls.maxDistance = 9;
    controls.update();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let isVisible = true;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const requestRender = () => {
      if (disposed || !isVisible) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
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

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(container);

    const stopVis = observeElementVisibility(container, (vis) => {
      isVisible = vis;
      if (vis && !disposed) requestRender();
    });

    const detachCtx = attachContextLossHandlers(
      renderer.domElement,
      () => setContextLost(true),
      () => {
        setContextLost(false);
        requestRender();
      }
    );

    if (!profile.isSoftwareGl) renderer.compile(scene, camera);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      stopVis();
      detachCtx();
      controls.dispose();
      miniTex.dispose();
      receiptFaceMat.dispose();
      screenMat.dispose();
      cardBodyMat.dispose();
      standAccentMat.dispose();
      podiumGeo.dispose();
      podiumMat.dispose();
      if (envTex) envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-paint procedural invoice texture when billing settings or finish change
  useEffect(() => {
    const faceMat = receiptMatRef.current;
    const accentMat = standAccentRef.current;
    if (!faceMat || !accentMat) return;
    const palette = FINISH_PALETTES[finish];
    accentMat.color.set(palette.accent);

    const nextTex = drawReceiptCanvas(
      {
        institutionName,
        invoiceId,
        totalAmount,
        currency,
        vatLabel,
        header: palette.header,
        accent: palette.accent,
      },
      maxAnisoRef.current
    );
    const oldTex = faceMat.map;
    faceMat.map = nextTex;
    faceMat.needsUpdate = true;
    if (oldTex) oldTex.dispose();
    requestRenderRef.current();
  }, [institutionName, invoiceId, totalAmount, currency, vatLabel, finish]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#CFD2FB] bg-[#EEF0FF]`}>
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 bg-[#EEF0FF]/95 flex flex-col items-center justify-center gap-2 text-center p-6 z-30">
          <i className="fa-solid fa-receipt text-2xl text-[#474AF0]" aria-hidden="true" />
          <p className="text-sm font-black text-[#14162B]">Facture 3D temporairement en pause</p>
          <p className="text-xs text-[#5A607F]">Les ressources graphiques vont redémarrer automatiquement.</p>
        </div>
      )}

      <div className="absolute top-3 left-3 bg-white/95 border border-[#CFD2FB] rounded-xl px-3 py-1.5 text-[11px] font-bold text-[#14162B] pointer-events-none">
        <i className="fa-solid fa-cube text-[#474AF0] mr-1.5" aria-hidden="true" />
        Facture & terminal QR 3D
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/95 border border-[#CFD2FB] rounded-xl px-3 py-1.5 flex items-center gap-2 shadow-md">
        {(Object.keys(FINISH_PALETTES) as BillingFinish[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFinish(k)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              finish === k ? 'bg-[#14162B] text-white' : 'text-[#5A607F] hover:bg-[#EEF0FF]'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/40"
              style={{ backgroundColor: FINISH_PALETTES[k].swatch }}
            />
            {FINISH_PALETTES[k].label}
          </button>
        ))}
      </div>
    </div>
  );
}
