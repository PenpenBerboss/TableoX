'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Order, RestaurantTable, ServerStaff } from '@/store/useStore';
import { attachContextLossHandlers, getGraphicsProfile, observeElementVisibility } from '@/lib/webgl';

interface ServerFloor3DViewerProps {
  tables: RestaurantTable[];
  servers: ServerStaff[];
  orders: Order[];
  heightClass?: string;
}

const TABLE_STATUS_COLORS: Record<RestaurantTable['status'], string> = {
  vacant: '#0F9B8E',
  occupied: '#474AF0',
  billing: '#474AF0',
  reserved: '#D99B00',
  merged: '#5A607F',
};

function makeBadgeSprite(text: string, bg: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 64, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 42);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.39, 1);
  return sprite;
}

function buildFloorTable(table: RestaurantTable): THREE.Group {
  const group = new THREE.Group();
  const color = TABLE_STATUS_COLORS[table.status] || '#474AF0';

  const topMat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.14 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#1E213B', roughness: 0.52, metalness: 0.4 });
  const chairMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.65, metalness: 0.05 });

  const width = table.seats >= 6 ? 1.55 : table.seats <= 2 ? 0.9 : 1.2;
  const depth = table.seats >= 6 ? 0.95 : 0.85;

  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, depth), topMat);
  top.position.y = 0.72;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.68, 12), legMat);
  pedestal.position.y = 0.34;
  group.add(pedestal);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 14), legMat);
  foot.position.y = 0.03;
  group.add(foot);

  const seats = Math.min(8, Math.max(2, table.seats));
  const perSide = Math.ceil(seats / 2);
  for (let i = 0; i < seats; i++) {
    const side = i < perSide ? -1 : 1;
    const idxOnSide = i % perSide;
    const span = perSide > 1 ? width * 0.72 : 0;
    const x = perSide > 1 ? -span / 2 + (idxOnSide * span) / (perSide - 1) : 0;
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.32), chairMat);
    chair.position.set(x, 0.22, side * (depth / 2 + 0.24));
    group.add(chair);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.06), chairMat);
    back.position.set(x, 0.56, side * (depth / 2 + 0.37));
    group.add(back);
  }

  const label = makeBadgeSprite(table.id, color);
  label.position.set(0, 1.45, 0);
  group.add(label);

  return group;
}

function buildServerAvatar(server: ServerStaff, carryingCount: number): THREE.Group {
  const group = new THREE.Group();
  const bodyColor = server.available ? '#0F9B8E' : '#474AF0';

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.28, 0.85, 14),
    new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.45, metalness: 0.1 })
  );
  torso.position.y = 0.82;
  torso.castShadow = true;
  group.add(torso);

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.42, 0.18),
    new THREE.MeshStandardMaterial({ color: '#14162B', roughness: 0.7 })
  );
  apron.position.set(0, 0.55, 0.14);
  group.add(apron);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 14),
    new THREE.MeshStandardMaterial({ color: '#C0C3FB', roughness: 0.65 })
  );
  head.position.y = 1.46;
  head.castShadow = true;
  group.add(head);

  if (carryingCount > 0) {
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.24, 0.04, 16),
      new THREE.MeshStandardMaterial({ color: '#D4DAE6', roughness: 0.22, metalness: 0.88 })
    );
    tray.position.set(0.36, 1.12, 0.18);
    group.add(tray);

    const cloche = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#474AF0', roughness: 0.3, metalness: 0.3 })
    );
    cloche.position.set(0.36, 1.14, 0.18);
    group.add(cloche);
  }

  const badge = makeBadgeSprite(server.avatarInitials, server.available ? '#0A7A70' : '#2B2EC0');
  badge.position.set(0, 2.02, 0);
  badge.scale.set(0.95, 0.3, 1);
  group.add(badge);

  return group;
}

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const obj = group.children[0];
    group.remove(obj);
    obj.traverse((child) => {
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) {
        const sm = mat as THREE.SpriteMaterial;
        if (sm.map) sm.map.dispose();
        mat.dispose();
      }
    });
  }
}

export default function ServerFloor3DViewer({
  tables,
  servers,
  orders,
  heightClass = 'h-[460px]',
}: ServerFloor3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [viewMode, setViewMode] = useState<'iso' | 'top'>('iso');
  const camTargetRef = useRef<{ pos: [number, number, number]; target: [number, number, number] } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const profile = getGraphicsProfile();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EEF0FF');
    scene.fog = new THREE.Fog('#EEF0FF', 18, 36);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 8.8, 12.2);

    const renderer = new THREE.WebGLRenderer({ antialias: profile.antialias, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(profile.pixelRatio);
    renderer.shadowMap.enabled = profile.enableShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    let envTex: THREE.Texture | null = null;
    if (profile.enableEnvMap) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    }

    const hemi = new THREE.HemisphereLight('#FFFFFF', '#A8ACFA', profile.enableEnvMap ? 1.1 : 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF7E8', profile.enableEnvMap ? 1.85 : 2.0);
    key.position.set(8, 14, 9);
    key.castShadow = profile.enableShadows;
    if (key.castShadow) {
      key.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      key.shadow.camera.left = -12;
      key.shadow.camera.right = 12;
      key.shadow.camera.top = 12;
      key.shadow.camera.bottom = -12;
      key.shadow.bias = -0.0005;
    }
    scene.add(key);

    // Room floor slab
    const floorGeo = new THREE.BoxGeometry(16, 0.2, 11);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.78, metalness: 0.04 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.1;
    floor.receiveShadow = profile.enableShadows;
    scene.add(floor);

    const grid = new THREE.GridHelper(16, 16, '#C6C9FC', '#DEE0FD');
    grid.position.y = 0.01;
    scene.add(grid);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.5, 0);
    controls.enableDamping = profile.damping;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 5;
    controls.maxDistance = 24;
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

        if (camTargetRef.current) {
          const t = camTargetRef.current;
          const tp = new THREE.Vector3(t.pos[0], t.pos[1], t.pos[2]);
          const tl = new THREE.Vector3(t.target[0], t.target[1], t.target[2]);
          if (profile.isSoftwareGl) {
            camera.position.copy(tp);
            controls.target.copy(tl);
            camTargetRef.current = null;
          } else {
            camera.position.lerp(tp, 0.14);
            controls.target.lerp(tl, 0.14);
            if (camera.position.distanceTo(tp) < 0.06) camTargetRef.current = null;
            else renderDirty = true;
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
    controls.addEventListener('start', () => {
      camTargetRef.current = null;
    });

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 260);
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
      disposeGroupChildren(contentGroup);
      floorGeo.dispose();
      floorMat.dispose();
      if (envTex) envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroupChildren(group);

    const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(tables.length || 1))));
    const rows = Math.ceil((tables.length || 1) / cols);
    const spacingX = 3.2;
    const spacingZ = 2.8;

    tables.forEach((tbl, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = (col - (cols - 1) / 2) * spacingX;
      const z = (row - (rows - 1) / 2) * spacingZ;
      const mesh = buildFloorTable(tbl);
      mesh.position.set(x, 0, z);
      group.add(mesh);
    });

    const floorStaff = servers.filter((s) => !s.roleKey || s.roleKey === 'server').slice(0, 6);
    floorStaff.forEach((srv, idx) => {
      const carrying = orders.filter(
        (o) => o.assignedServerId === srv.id && (o.status === 'finished' || o.paymentStatus === 'awaiting_cashier')
      ).length;
      const avatar = buildServerAvatar(srv, carrying);
      const x = -((floorStaff.length - 1) * 1.9) / 2 + idx * 1.9;
      avatar.position.set(x, 0, 4.35);
      group.add(avatar);
    });

    requestRenderRef.current();
  }, [tables, servers, orders]);

  const switchView = (mode: 'iso' | 'top') => {
    setViewMode(mode);
    camTargetRef.current =
      mode === 'iso' ? { pos: [0, 8.8, 12.2], target: [0, 0.5, 0] } : { pos: [0, 15.5, 0.5], target: [0, 0, 0.4] };
    requestRenderRef.current();
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#CFD2FB] bg-[#EEF0FF]`}>
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 bg-[#EEF0FF]/95 flex flex-col items-center justify-center gap-2 text-center p-6 z-30">
          <i className="fa-solid fa-cube text-2xl text-[#474AF0]" aria-hidden="true" />
          <p className="text-sm font-black text-[#14162B]">Plan 3D temporairement en pause</p>
          <p className="text-xs text-[#5A607F]">Les ressources graphiques vont se restaurer automatiquement.</p>
        </div>
      )}

      {/* Static status legend */}
      <div className="absolute top-3 left-3 bg-white/95 border border-[#CFD2FB] rounded-xl px-3.5 py-2 text-[11px] font-bold text-[#14162B] flex flex-wrap items-center gap-3 pointer-events-none">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0F9B8E]" /> Libre
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#474AF0]" /> Occupée
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#474AF0]" /> À encaisser
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D99B00]" /> Réservée
        </span>
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-t-lg bg-white/95 border border-b-0 border-[#CFD2FB] text-[10px] font-bold text-[#5A607F] hover:text-[#14162B] cursor-pointer"
        >
          <i className={`fa-solid ${dockOpen ? 'fa-chevron-down' : 'fa-chevron-up'} mr-1`} aria-hidden="true" />
          {dockOpen ? 'Masquer' : 'Contrôles'}
        </button>
        {dockOpen && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 border border-[#CFD2FB] shadow-md">
            <button
              type="button"
              onClick={() => switchView('iso')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === 'iso' ? 'bg-[#474AF0] text-white' : 'text-[#5A607F] hover:bg-[#EEF0FF]'
              }`}
            >
              <i className="fa-solid fa-cube" aria-hidden="true" />
              Perspective
            </button>
            <button
              type="button"
              onClick={() => switchView('top')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === 'top' ? 'bg-[#474AF0] text-white' : 'text-[#5A607F] hover:bg-[#EEF0FF]'
              }`}
            >
              <i className="fa-solid fa-map" aria-hidden="true" />
              Plan dessus
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
