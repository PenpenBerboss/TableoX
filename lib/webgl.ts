'use client';

export type GraphicsTier = 'software' | 'tablet' | 'desktop';

export interface GraphicsProfile {
  tier: GraphicsTier;
  isSoftwareGl: boolean;
  isTouchTablet: boolean;
  pixelRatio: number;
  antialias: boolean;
  enableShadows: boolean;
  shadowMapSize: 512 | 1024;
  enableEnvMap: boolean;
  maxAnisotropy: number;
  damping: boolean;
}

let cachedProfile: GraphicsProfile | null = null;

export function isLegacyAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const match = ua.match(/Android\s+(\d+)\.(\d+)/i);
  if (!match) return false;
  return parseInt(match[1], 10) < 5;
}

function probeSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  if (isLegacyAndroidBrowser()) return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext || (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext))) {
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function getGraphicsProfile(): GraphicsProfile {
  if (cachedProfile) return cachedProfile;

  const isSoftwareGl = probeSoftwareGl();
  const hasCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const maxWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const devMem =
    typeof navigator !== 'undefined'
      ? ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8)
      : 8;
  const hwThreads = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency ?? 8) : 8;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  const isTouchTablet = !isSoftwareGl && (hasCoarsePointer || maxWidth <= 1180 || devMem <= 4 || hwThreads <= 4);

  const tier: GraphicsTier = isSoftwareGl ? 'software' : isTouchTablet ? 'tablet' : 'desktop';

  cachedProfile = {
    tier,
    isSoftwareGl,
    isTouchTablet,
    pixelRatio: tier === 'software' ? 1 : tier === 'tablet' ? Math.min(dpr, 1.25) : Math.min(dpr, 1.5),
    antialias: tier !== 'software',
    enableShadows: tier !== 'software',
    shadowMapSize: tier === 'desktop' ? 1024 : 512,
    enableEnvMap: tier === 'desktop',
    maxAnisotropy: tier === 'software' ? 1 : tier === 'tablet' ? 2 : 4,
    damping: tier !== 'software',
  };

  return cachedProfile;
}

export function observeElementVisibility(
  element: HTMLElement,
  onVisibilityChange: (visible: boolean) => void
): () => void {
  let inViewport = true;
  let pageVisible = typeof document === 'undefined' ? true : document.visibilityState !== 'hidden';

  const emit = () => {
    onVisibilityChange(inViewport && pageVisible);
  };

  let io: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        inViewport = entry.isIntersecting;
        emit();
      },
      { threshold: 0.01, rootMargin: '80px' }
    );
    io.observe(element);
  }

  const onVisChange = () => {
    pageVisible = document.visibilityState !== 'hidden';
    emit();
  };
  document.addEventListener('visibilitychange', onVisChange);

  return () => {
    io?.disconnect();
    document.removeEventListener('visibilitychange', onVisChange);
  };
}

export function attachContextLossHandlers(
  canvas: HTMLCanvasElement,
  onLost: () => void,
  onRestored: () => void
): () => void {
  const handleLost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  const handleRestored = () => {
    onRestored();
  };
  canvas.addEventListener('webglcontextlost', handleLost, false);
  canvas.addEventListener('webglcontextrestored', handleRestored, false);

  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost, false);
    canvas.removeEventListener('webglcontextrestored', handleRestored, false);
  };
}
