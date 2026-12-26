'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Order, ServerStaff } from '@/store/useStore';
import { formatTimeAgo } from '@/lib/format';
import { attachContextLossHandlers, getGraphicsProfile, observeElementVisibility } from '@/lib/webgl';

type KitchenCameraPreset = 'overview' | 'tickets' | 'grill' | 'bar';

interface Kitchen3DViewerProps {
  orders: Order[];
  servers?: ServerStaff[];
  ticketFilter?: 'ALL' | 'KOT' | 'BOT';
  onUpdateOrderStatus?: (orderId: string, status: Order['status'], preferredServerId?: string) => void;
  heightClass?: string;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function makeLabelTexture(text: string, subText: string, accent: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.75, 0.75);
  ctx.fillStyle = '#0F1124';
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 160 - 6, 512, 6);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 44px "Instrument Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 76);

  ctx.fillStyle = '#B2B5F8';
  ctx.font = '600 26px "Instrument Sans", sans-serif';
  ctx.fillText(subText, 256, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeTicketTexture(order: Order, selected: boolean, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 270;
  canvas.height = 345;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.75, 0.75);

  const accent =
    order.status === 'finished' ? '#0F9B8E' : order.status === 'preparing' ? '#474AF0' : '#D98A00';
  const statusLabel =
    order.status === 'finished' ? 'PRÊTE' : order.status === 'preparing' ? 'EN PRÉPA' : 'ATTENTE';

  // Crisp paper background (360x460 virtual space)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 360, 460);

  if (selected) {
    ctx.strokeStyle = '#474AF0';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 346, 446);
  } else {
    ctx.strokeStyle = '#D0D4E4';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 356, 456);
  }

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 360, 108);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px "Instrument Sans", sans-serif';
  ctx.textAlign = 'left';
  const tableLabel = order.tableId || 'COMPTOIR';
  ctx.fillText(tableLabel.slice(0, 8), 24, 60);

  ctx.textAlign = 'right';
  ctx.font = 'bold 24px "Instrument Sans", sans-serif';
  ctx.fillText(statusLabel, 336, 52);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '600 22px "Instrument Sans", sans-serif';
  ctx.fillText(`#${order.id} · ${order.guestCount || 1} pers.`, 24, 92);

  ctx.fillStyle = '#14162B';
  ctx.font = 'bold 25px "Instrument Sans", sans-serif';
  const items = order.items.slice(0, 5);
  let y = 152;
  items.forEach((it) => {
    const tag = it.ticketType === 'BOT' ? '[B]' : '[K]';
    const raw = `${it.quantity}x ${it.name}`;
    const line = raw.length > 19 ? raw.slice(0, 18) + '…' : raw;
    ctx.fillStyle = it.ticketType === 'BOT' ? '#0F9B8E' : '#474AF0';
    ctx.font = 'bold 21px "Instrument Sans", sans-serif';
    ctx.fillText(tag, 24, y);
    ctx.fillStyle = '#14162B';
    ctx.font = '600 24px "Instrument Sans", sans-serif';
    ctx.fillText(line, 66, y);
    y += 44;
  });

  if (order.items.length > 5) {
    ctx.fillStyle = '#5A607F';
    ctx.font = '600 21px "Instrument Sans", sans-serif';
    ctx.fillText(`+ ${order.items.length - 5} autre(s) article(s)`, 24, y);
  }

  ctx.strokeStyle = '#E2E5F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, 392);
  ctx.lineTo(336, 392);
  ctx.stroke();

  ctx.fillStyle = '#5A607F';
  ctx.font = 'bold 22px "Instrument Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(formatTimeAgo(order.createdAt), 24, 430);

  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = 'bold 22px "Instrument Sans", sans-serif';
  ctx.fillText('Ouvrir >', 336, 430);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export default function Kitchen3DViewer({
  orders,
  servers = [],
  ticketFilter = 'ALL',
  onUpdateOrderStatus,
  heightClass = 'h-[520px]',
}: Kitchen3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const ticketMeshesRef = useRef<THREE.Object3D[]>([]);
  const hoveredOrderIdRef = useRef<string | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const maxAnisoRef = useRef<number>(4);
  const presetTargetRef = useRef<{ pos: [number, number, number]; target: [number, number, number] } | null>(null);

  const [preset, setPreset] = useState<KitchenCameraPreset>('tickets');
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [preferredServerId, setPreferredServerId] = useState<string>('');

  const activeTickets = useMemo(() => {
    const base = orders.filter(
      (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'finished'
    );
    const filtered =
      ticketFilter === 'ALL'
        ? base
        : base.filter((o) => o.items.some((item) => (item.ticketType || 'KOT') === ticketFilter));
    return filtered.slice(0, 8);
  }, [orders, ticketFilter]);

  const selectedOrder = useMemo(
    () => activeTickets.find((o) => o.id === selectedOrderId) || null,
    [activeTickets, selectedOrderId]
  );

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const preparingCount = orders.filter((o) => o.status === 'preparing').length;
  const readyCount = orders.filter((o) => o.status === 'finished').length;
  const freeServers = servers.filter((s) => s.available);

  const kotActive = orders.filter(
    (o) => (o.status === 'pending' || o.status === 'preparing') && o.items.some((i) => (i.ticketType || 'KOT') === 'KOT')
  ).length;
  const botActive = orders.filter(
    (o) => (o.status === 'pending' || o.status === 'preparing') && o.items.some((i) => i.ticketType === 'BOT')
  ).length;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const profile = getGraphicsProfile();
    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0F1124');
    scene.fog = new THREE.Fog('#0F1124', 15, 32);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 3.6, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: profile.antialias,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.setPixelRatio(profile.pixelRatio);
    renderer.shadowMap.enabled = profile.enableShadows;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(profile.maxAnisotropy, renderer.capabilities.getMaxAnisotropy() || 1);
    maxAnisoRef.current = maxAniso;

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    if (profile.enableEnvMap) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = track(pmrem.fromScene(new RoomEnvironment(), 0.04).texture);
      scene.environment = envTex;
      pmrem.dispose();
    }

    // Lighting rig: warm key, cool hemisphere, amber rim
    const hemi = new THREE.HemisphereLight('#B2B5F8', '#1F223D', profile.enableEnvMap ? 0.95 : 1.25);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF3DC', profile.enableEnvMap ? 2.1 : 2.25);
    keyLight.position.set(6, 10, 6);
    keyLight.castShadow = profile.enableShadows;
    if (keyLight.castShadow) {
      keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 26;
      const d = 9;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#5EDAD0', profile.enableEnvMap ? 0.75 : 0.9);
    rimLight.position.set(-7, 6, -5);
    scene.add(rimLight);

    // Floor & tiled backdrop
    const floor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(24, 18)),
      track(new THREE.MeshStandardMaterial({ color: '#1B1E38', roughness: 0.78, metalness: 0.08 }))
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const backWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(20, 6.2, 0.3)),
      track(new THREE.MeshStandardMaterial({ color: '#1E213B', roughness: 0.85, metalness: 0.05 }))
    );
    backWall.position.set(0, 3.1, -4.4);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const steelMat = track(new THREE.MeshStandardMaterial({ color: '#D4DAE6', roughness: 0.24, metalness: 0.82 }));
    const darkTrimMat = track(new THREE.MeshStandardMaterial({ color: '#16100C', roughness: 0.4, metalness: 0.45 }));
    const amberMat = track(new THREE.MeshStandardMaterial({ color: '#474AF0', roughness: 0.38, metalness: 0.15 }));
    const petrolMat = track(new THREE.MeshStandardMaterial({ color: '#0F9B8E', roughness: 0.36, metalness: 0.12 }));

    // === 1. GRILL / KOT STATION (Left) ===
    const grillStation = new THREE.Group();
    grillStation.position.set(-2.9, 0, -2.5);
    const grillBody = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 0.96, 1.5)), steelMat);
    grillBody.position.y = 0.48;
    grillBody.castShadow = true;
    grillBody.receiveShadow = true;
    grillStation.add(grillBody);
    const grillBand = new THREE.Mesh(track(new THREE.BoxGeometry(4.04, 0.14, 1.54)), amberMat);
    grillBand.position.y = 0.86;
    grillStation.add(grillBand);

    const burnerGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18));
    const emberMat = track(
      new THREE.MeshStandardMaterial({
        color: '#474AF0',
        emissive: '#3D40EA',
        emissiveIntensity: kotActive > 0 ? 1.5 : 0.35,
        roughness: 0.3,
      })
    );
    [-1.1, 0, 1.1].forEach((bx) => {
      const burner = new THREE.Mesh(burnerGeo, darkTrimMat);
      burner.position.set(bx, 0.98, 0);
      grillStation.add(burner);
      const glow = new THREE.Mesh(track(new THREE.RingGeometry(0.12, 0.22, 16)), emberMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(bx, 1.005, 0);
      grillStation.add(glow);
    });

    const hood = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.72, 1.7)), steelMat);
    hood.position.set(0, 3.0, -0.05);
    grillStation.add(hood);

    const kotSignTex = track(makeLabelTexture('GRILL · KOT', `${kotActive} ticket(s) actifs`, '#474AF0', maxAniso));
    const kotSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.5, 0.78)),
      track(new THREE.MeshBasicMaterial({ map: kotSignTex }))
    );
    kotSign.position.set(0, 3.0, 0.82);
    grillStation.add(kotSign);
    scene.add(grillStation);

    // === 2. BAR / BOT STATION (Right) ===
    const barStation = new THREE.Group();
    barStation.position.set(2.9, 0, -2.5);
    const barBody = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 0.96, 1.4)), steelMat);
    barBody.position.y = 0.48;
    barBody.castShadow = true;
    barBody.receiveShadow = true;
    barStation.add(barBody);
    const barAccent = new THREE.Mesh(track(new THREE.BoxGeometry(4.04, 0.12, 1.44)), petrolMat);
    barAccent.position.y = 0.86;
    barStation.add(barAccent);

    const bottleColors = ['#474AF0', '#0F9B8E', '#F59E0B', '#D1435B', '#5EDAD0'];
    const bottleGeo = track(new THREE.CylinderGeometry(0.08, 0.1, 0.42, 12));
    bottleColors.forEach((hex, idx) => {
      const b = new THREE.Mesh(
        bottleGeo,
        track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.18, metalness: 0.08 }))
      );
      b.position.set(-1.3 + idx * 0.65, 1.17, -0.15);
      barStation.add(b);
    });

    const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.1, 0.85)), darkTrimMat);
    shelf.position.set(0, 2.75, -0.4);
    barStation.add(shelf);
    const botSignTex = track(makeLabelTexture('BAR · BOT', `${botActive} ticket(s) actifs`, '#0F9B8E', maxAniso));
    const botSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.4, 0.75)),
      track(new THREE.MeshBasicMaterial({ map: botSignTex }))
    );
    botSign.position.set(0, 2.75, 0.05);
    barStation.add(botSign);
    scene.add(barStation);

    // === 3. CENTRAL PASS / EXPEDITOR ISLAND WITH TICKET RAIL ===
    const passIsland = new THREE.Group();
    passIsland.position.set(0, 0, 1.2);

    const passBase = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 0.88, 1.65)), steelMat);
    passBase.position.y = 0.44;
    passBase.castShadow = true;
    passBase.receiveShadow = true;
    passIsland.add(passBase);

    const passTrim = new THREE.Mesh(track(new THREE.BoxGeometry(7.66, 0.12, 1.7)), amberMat);
    passTrim.position.y = 0.86;
    passIsland.add(passTrim);

    // Overhead ticket gantry rail
    const postGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 1.85, 10));
    const leftPost = new THREE.Mesh(postGeo, darkTrimMat);
    leftPost.position.set(-3.45, 1.82, 0);
    passIsland.add(leftPost);
    const rightPost = new THREE.Mesh(postGeo, darkTrimMat);
    rightPost.position.set(3.45, 1.82, 0);
    passIsland.add(rightPost);
    const barBeam = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.14, 0.22)), darkTrimMat);
    barBeam.position.set(0, 2.72, 0);
    passIsland.add(barBeam);

    // Thin brushed clip rail for hanging order tickets
    const ticketRail = new THREE.Mesh(track(new THREE.BoxGeometry(6.9, 0.07, 0.08)), steelMat);
    ticketRail.position.set(0, 2.55, 0.18);
    passIsland.add(ticketRail);

    // Warm overhead lamps
    const lampMat = track(
      new THREE.MeshStandardMaterial({ color: '#FFE4A3', emissive: '#FFB340', emissiveIntensity: 0.9, roughness: 0.2 })
    );
    [-2.1, 0, 2.1].forEach((lx) => {
      const shade = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 0.2, 14)), steelMat);
      shade.position.set(lx, 2.56, -0.2);
      passIsland.add(shade);
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 12, 10)), lampMat);
      bulb.position.set(lx, 2.46, -0.2);
      passIsland.add(bulb);
    });

    scene.add(passIsland);

    // Dynamic ticket slips + plates group
    const dynamicGroup = new THREE.Group();
    dynamicGroup.position.set(0, 0.94, 1.2);
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.65, 1.1);
    controls.enableDamping = profile.damping;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 3.2;
    controls.maxDistance = 15;
    controls.update();

    // Raycaster for interactive 3D ticket clicking & hovering
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;

    const getHitOrderId = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(ticketMeshesRef.current, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.orderId as string) || null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const hitId = getHitOrderId(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      if (hoveredOrderIdRef.current !== hitId) {
        hoveredOrderIdRef.current = hitId;
        ticketMeshesRef.current.forEach((mesh) => {
          if (mesh.userData.isTicketSlip) {
            const isHot = mesh.userData.orderId === hitId;
            mesh.scale.setScalar(isHot ? 1.07 : 1.0);
          }
        });
        requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 6) return;
      const hitId = getHitOrderId(e.clientX, e.clientY);
      if (hitId) {
        setSelectedOrderId((prev) => (prev === hitId ? null : hitId));
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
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
        if (presetTargetRef.current) {
          const t = presetTargetRef.current;
          _camTargetPos.set(t.pos[0], t.pos[1], t.pos[2]);
          _camTargetLook.set(t.target[0], t.target[1], t.target[2]);
          if (profile.isSoftwareGl) {
            camera.position.copy(_camTargetPos);
            controls.target.copy(_camTargetLook);
            presetTargetRef.current = null;
          } else {
            camera.position.lerp(_camTargetPos, 0.14);
            controls.target.lerp(_camTargetLook, 0.14);
            if (camera.position.distanceTo(_camTargetPos) < 0.05) {
              presetTargetRef.current = null;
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
    controls.addEventListener('start', () => {
      presetTargetRef.current = null;
    });

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const ro = new ResizeObserver(handleResize);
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync interactive 3D hanging ticket slips + pass plates
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0] as THREE.Mesh;
      group.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          const sm = m as THREE.MeshStandardMaterial;
          if (sm.map) sm.map.dispose();
          sm.dispose();
        });
      }
    }
    ticketMeshesRef.current = [];

    const count = activeTickets.length;
    if (count === 0) {
      requestRenderRef.current();
      return;
    }

    const spacing = Math.min(0.95, 6.2 / Math.max(count, 1));
    const startX = -((count - 1) * spacing) / 2;

    activeTickets.forEach((order, i) => {
      const x = startX + i * spacing;
      const isSelected = order.id === selectedOrderId;
      const color =
        order.status === 'finished' ? '#0F9B8E' : order.status === 'preparing' ? '#474AF0' : '#D98A00';

      // Plate + status cloche on the pass counter
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.22, 0.05, 20),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.28, metalness: 0.08 })
      );
      plate.position.set(x, 0.025, 0.15);
      plate.userData = { orderId: order.id };
      group.add(plate);
      ticketMeshesRef.current.push(plate);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: isSelected ? 0.55 : 0.24,
          roughness: 0.24,
          metalness: 0.5,
        })
      );
      dome.position.set(x, 0.05, 0.15);
      dome.userData = { orderId: order.id };
      group.add(dome);
      ticketMeshesRef.current.push(dome);

      // Metallic ticket clip on overhead rail
      const clip = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.09, 0.06),
        new THREE.MeshStandardMaterial({
          color: isSelected ? '#474AF0' : '#B2B5F8',
          roughness: 0.3,
          metalness: 0.72,
        })
      );
      clip.position.set(x, 1.59, 0.2);
      group.add(clip);

      // Interactive 3D hanging ticket slip
      const slipTex = makeTicketTexture(order, isSelected, maxAnisoRef.current);
      const slip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.96),
        new THREE.MeshBasicMaterial({ map: slipTex, side: THREE.DoubleSide })
      );
      slip.position.set(x, 1.07, 0.22);
      slip.rotation.x = -0.05;
      if (isSelected) slip.scale.setScalar(1.09);
      slip.userData = { orderId: order.id, isTicketSlip: true };
      group.add(slip);
      ticketMeshesRef.current.push(slip);
    });

    requestRenderRef.current();
  }, [activeTickets, selectedOrderId]);

  const applyPreset = (p: KitchenCameraPreset) => {
    setPreset(p);
    if (p === 'tickets') {
      presetTargetRef.current = { pos: [0, 3.6, 6.2], target: [0, 1.65, 1.1] };
    } else if (p === 'overview') {
      presetTargetRef.current = { pos: [0, 5.6, 9.4], target: [0, 1.35, -0.4] };
    } else if (p === 'grill') {
      presetTargetRef.current = { pos: [-3.4, 3.1, 2.2], target: [-2.9, 1.3, -2.5] };
    } else {
      presetTargetRef.current = { pos: [3.4, 3.1, 2.2], target: [2.9, 1.3, -2.5] };
    }
    requestRenderRef.current();
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-white/15 bg-[#0F1124]`}>
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 bg-[#0F1124]/95 flex flex-col items-center justify-center gap-2 text-center p-6 z-30">
          <i className="fa-solid fa-fire-burner text-2xl text-[#474AF0]" aria-hidden="true" />
          <p className="text-sm font-black text-white">Cuisine 3D en pause</p>
          <p className="text-xs text-white/65">Les ressources graphiques vont redémarrer automatiquement.</p>
        </div>
      )}

      {/* Top counters badge (no backdrop-blur over WebGL) */}
      <div className="absolute top-3 left-3 bg-[#1B1E38]/95 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white flex flex-wrap items-center gap-3">
        <span className="font-bold text-[#B2B5F8]">
          <i className="fa-solid fa-cube mr-1.5" aria-hidden="true" />
          Cuisine 3D
        </span>
        <span className="text-white/75 tabular-nums">
          <strong className="text-[#FBBF24]">{pendingCount}</strong> attente
        </span>
        <span className="text-white/75 tabular-nums">
          <strong className="text-[#B2B5F8]">{preparingCount}</strong> prépa
        </span>
        <span className="text-white/75 tabular-nums">
          <strong className="text-[#5EDAD0]">{readyCount}</strong> prêtes
        </span>
      </div>

      {/* Quick ticket selector strip on top-right for touch devices */}
      {activeTickets.length > 0 && (
        <div className="hidden md:flex absolute top-3 right-3 items-center gap-1.5 bg-[#1B1E38]/95 border border-white/15 rounded-xl p-1.5 max-w-[46%] overflow-x-auto no-scrollbar">
          {activeTickets.map((order) => {
            const isSel = order.id === selectedOrderId;
            const dot =
              order.status === 'finished'
                ? 'bg-[#5EDAD0]'
                : order.status === 'preparing'
                  ? 'bg-[#474AF0]'
                  : 'bg-[#F59E0B]';
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrderId(isSel ? null : order.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  isSel ? 'bg-[#474AF0] text-white' : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${dot}`} aria-hidden="true" />
                {order.tableId || `#${order.id}`}
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Ticket Inspector Drawer when a 3D ticket is clicked */}
      {selectedOrder && (
        <div className="absolute top-14 right-3 w-[290px] sm:w-[320px] max-w-[calc(100%-24px)] max-h-[calc(100%-120px)] overflow-y-auto bg-[#191C34]/98 border border-[#474AF0]/60 rounded-2xl shadow-2xl p-4 text-white z-20">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#B2B5F8]">
                Ticket #{selectedOrder.id} · {formatTimeAgo(selectedOrder.createdAt)}
              </p>
              <h4 className="text-lg font-black leading-tight mt-0.5">
                Table {selectedOrder.tableId || 'Comptoir'}
              </h4>
              <p className="text-xs text-white/65">
                {selectedOrder.zone || 'Salle'} · {selectedOrder.guestCount || 1} convive(s)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedOrderId(null)}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 inline-flex items-center justify-center text-white/80 cursor-pointer shrink-0"
              aria-label="Fermer le ticket"
            >
              <i className="fa-solid fa-xmark text-xs" aria-hidden="true" />
            </button>
          </div>

          <ul className="py-3 space-y-2 border-b border-white/10">
            {selectedOrder.items.map((item, idx) => (
              <li key={`${item.productId}-${idx}`} className="flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-white">
                    {item.quantity}x {item.name}
                  </span>
                  {item.selectedOptions && item.selectedOptions.length > 0 && (
                    <p className="text-[11px] text-white/60">
                      {item.selectedOptions.map((o) => o.name).join(', ')}
                    </p>
                  )}
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                    item.ticketType === 'BOT' ? 'bg-[#0F9B8E] text-white' : 'bg-[#474AF0]/30 text-[#B2B5F8]'
                  }`}
                >
                  {item.ticketType || 'KOT'}
                </span>
              </li>
            ))}
          </ul>

          {selectedOrder.remarks && (
            <p className="mt-2.5 text-[11px] text-[#FBBF24] bg-[#F59E0B]/10 rounded-lg px-2.5 py-1.5">
              <i className="fa-regular fa-note-sticky mr-1.5" aria-hidden="true" />
              {selectedOrder.remarks}
            </p>
          )}

          {selectedOrder.assignedServerName && (
            <p className="mt-2.5 text-[11px] text-[#5EDAD0]">
              <i className="fa-solid fa-bell-concierge mr-1.5" aria-hidden="true" />
              Serveur assigné : <strong>{selectedOrder.assignedServerName}</strong>
            </p>
          )}

          {onUpdateOrderStatus && (
            <div className="mt-3 space-y-2">
              {selectedOrder.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => onUpdateOrderStatus(selectedOrder.id, 'preparing')}
                  className="w-full py-2.5 rounded-xl bg-[#474AF0] hover:bg-[#3437D6] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <i className="fa-solid fa-play" aria-hidden="true" />
                  Démarrer la préparation
                </button>
              )}

              {selectedOrder.status === 'preparing' && (
                <>
                  {freeServers.length > 0 && (
                    <select
                      value={preferredServerId}
                      onChange={(e) => setPreferredServerId(e.target.value)}
                      className="w-full bg-[#0F1124] border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-[#474AF0]"
                    >
                      <option value="">Attribution serveur automatique</option>
                      {freeServers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.zone})
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateOrderStatus(selectedOrder.id, 'finished', preferredServerId || undefined);
                      setPreferredServerId('');
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#0F9B8E] hover:bg-[#0A7A70] text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <i className="fa-solid fa-bell-concierge" aria-hidden="true" />
                    Marquer prête & assigner
                  </button>
                </>
              )}

              {selectedOrder.status === 'finished' && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateOrderStatus(selectedOrder.id, 'served');
                    setSelectedOrderId(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#B2B5F8] hover:bg-[#8D91F6] text-[#14162B] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <i className="fa-solid fa-check" aria-hidden="true" />
                  Marquer servie
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible camera dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="px-3 py-1 rounded-t-lg bg-[#1B1E38]/95 border border-b-0 border-white/15 text-[10px] font-bold text-white/80 hover:text-white cursor-pointer"
        >
          <i className={`fa-solid ${dockOpen ? 'fa-chevron-down' : 'fa-chevron-up'} mr-1`} aria-hidden="true" />
          {dockOpen ? 'Masquer' : 'Caméras'}
        </button>
        {dockOpen && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#1B1E38]/95 border border-white/15 shadow-lg">
            {(
              [
                { id: 'tickets', label: 'Tickets', icon: 'fa-solid fa-receipt' },
                { id: 'overview', label: 'Global', icon: 'fa-solid fa-video' },
                { id: 'grill', label: 'Grill / KOT', icon: 'fa-solid fa-fire-flame-curved' },
                { id: 'bar', label: 'Bar / BOT', icon: 'fa-solid fa-martini-glass-citrus' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => applyPreset(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  preset === btn.id ? 'bg-[#474AF0] text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <i className={btn.icon} aria-hidden="true" />
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
