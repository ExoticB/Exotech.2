"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

interface MeshColors {
  primary: number;
  wire: number;
  node: number;
}

function readThemeColors(): MeshColors {
  const styles = getComputedStyle(document.documentElement);
  const parseHex = (name: string, fallback: number): number => {
    const raw = styles.getPropertyValue(name).trim();
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) {
      return Number.parseInt(raw.slice(1), 16);
    }
    return fallback;
  };

  return {
    primary: parseHex("--et-color-primary", 0x5e6ad2),
    wire: parseHex("--et-color-hairline-strong", 0x34343a),
    node: parseHex("--et-color-ink-subtle", 0x8a8f98),
  };
}

function StaticTopologyFallback({ ariaLabel }: { ariaLabel: string }) {
  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="flex h-full w-full items-center justify-center p-6"
    >
      <svg
        viewBox="0 0 320 240"
        className="h-full w-full max-w-[340px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <polygon
          points="160,28 248,78 160,128 72,78"
          stroke="var(--et-color-hairline-strong)"
          strokeWidth="1"
        />
        <polygon
          points="160,72 232,114 160,156 88,114"
          stroke="var(--et-color-primary)"
          strokeWidth="1.25"
        />
        <polygon
          points="160,116 248,166 160,216 72,166"
          stroke="var(--et-color-hairline-strong)"
          strokeWidth="1"
        />
        <line
          x1="160"
          y1="28"
          x2="160"
          y2="216"
          stroke="var(--et-color-hairline)"
          strokeWidth="1"
        />
        <line
          x1="72"
          y1="78"
          x2="72"
          y2="166"
          stroke="var(--et-color-hairline)"
          strokeWidth="1"
        />
        <line
          x1="248"
          y1="78"
          x2="248"
          y2="166"
          stroke="var(--et-color-hairline)"
          strokeWidth="1"
        />
        <circle cx="160" cy="28" r="3" fill="var(--et-color-ink-subtle)" />
        <circle cx="160" cy="114" r="4" fill="var(--et-color-primary)" />
        <circle cx="232" cy="114" r="3" fill="var(--et-color-primary)" />
        <circle cx="88" cy="114" r="3" fill="var(--et-color-primary)" />
        <circle cx="160" cy="216" r="3" fill="var(--et-color-ink-subtle)" />
      </svg>
    </div>
  );
}

/**
 * Client-only Three.js 3D topology centerpiece:
 * 3-tier architectural node mesh (Entry / Orchestration / Provisioning) +
 * subtle data-flow particles gliding along vertical interconnects.
 * Degrades cleanly for prefers-reduced-motion or unavailable WebGL.
 */
export function HeroMeshCanvas({ ariaLabel }: { ariaLabel: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 6.2);
    camera.lookAt(0, 0, 0);

    const root = new THREE.Group();
    scene.add(root);

    const colors = readThemeColors();

    // Shared trackable disposables
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const wireMat = new THREE.LineBasicMaterial({
      color: colors.wire,
      transparent: true,
      opacity: 0.9,
    });
    const accentLineMat = new THREE.LineBasicMaterial({
      color: colors.primary,
      transparent: true,
      opacity: 0.85,
    });
    const nodeMat = new THREE.MeshBasicMaterial({ color: colors.node });
    const accentNodeMat = new THREE.MeshBasicMaterial({ color: colors.primary });
    const particleMat = new THREE.PointsMaterial({
      color: colors.primary,
      size: 0.09,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });
    materials.push(
      wireMat,
      accentLineMat,
      nodeMat,
      accentNodeMat,
      particleMat,
    );

    // 3 architectural concentric layer rings (Entry -> Orchestration -> Provisioning)
    const tierY = [1.1, 0, -1.1];
    const tierRadii = [1.35, 1.15, 1.35];
    const tierSegments = [6, 6, 6];
    const tierVertices: THREE.Vector3[][] = [];

    const nodeGeo = new THREE.SphereGeometry(0.055, 10, 10);
    const coreGeo = new THREE.OctahedronGeometry(0.42, 0);
    const coreEdgesGeo = new THREE.EdgesGeometry(coreGeo);
    geometries.push(nodeGeo, coreGeo, coreEdgesGeo);

    const coreWire = new THREE.LineSegments(coreEdgesGeo, accentLineMat);
    root.add(coreWire);

    tierY.forEach((y, tierIndex) => {
      const radius = tierRadii[tierIndex]!;
      const count = tierSegments[tierIndex]!;
      const ringPoints: THREE.Vector3[] = [];
      const verts: THREE.Vector3[] = [];

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const point = new THREE.Vector3(
          Math.cos(angle) * radius,
          y,
          Math.sin(angle) * radius,
        );
        verts.push(point);
        ringPoints.push(point);

        const mesh = new THREE.Mesh(
          nodeGeo,
          tierIndex === 1 ? accentNodeMat : nodeMat,
        );
        mesh.position.copy(point);
        root.add(mesh);
      }
      ringPoints.push(verts[0]!);
      tierVertices.push(verts);

      const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPoints);
      geometries.push(ringGeo);
      const ringLine = new THREE.Line(
        ringGeo,
        tierIndex === 1 ? accentLineMat : wireMat,
      );
      root.add(ringLine);
    });

    // Inter-layer vertical + diagonal edges
    const linkPoints: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) {
      const top = tierVertices[0]![i]!;
      const mid = tierVertices[1]![i]!;
      const bot = tierVertices[2]![i]!;
      const midNext = tierVertices[1]![(i + 1) % 6]!;
      linkPoints.push(top, mid, mid, bot, top, midNext);
    }
    const linksGeo = new THREE.BufferGeometry().setFromPoints(linkPoints);
    geometries.push(linksGeo);
    root.add(new THREE.LineSegments(linksGeo, wireMat));

    // Data-flow particles traveling smoothly along the 6 vertical columns
    const particleCount = 12;
    const particlePositions = new Float32Array(particleCount * 3);
    const particlePhases = new Float32Array(particleCount);
    const particleColumns = new Uint8Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      particleColumns[i] = i % 6;
      particlePhases[i] = (i / particleCount) * 1.0;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3),
    );
    geometries.push(particlesGeo);
    const particles = new THREE.Points(particlesGeo, particleMat);
    root.add(particles);

    const updateParticles = (elapsedSec: number) => {
      const posAttr = particlesGeo.getAttribute(
        "position",
      ) as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const col = particleColumns[i]!;
        const progress = (elapsedSec * 0.22 + particlePhases[i]!) % 1;
        const y = 1.1 - progress * 2.2;
        const tMid = 1 - Math.abs(progress - 0.5) * 2;
        const radius = 1.35 - tMid * 0.2;
        const angle = (col / 6) * Math.PI * 2;
        arr[i * 3] = Math.cos(angle) * radius;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = Math.sin(angle) * radius;
      }
      posAttr.needsUpdate = true;
    };

    // Initial frame placement
    root.rotation.set(0.18, 0.52, 0);
    updateParticles(0.15);
    renderer.render(scene, camera);

    // Sync colors automatically when Dark <-> Light theme toggles
    const themeObserver = new MutationObserver(() => {
      const next = readThemeColors();
      wireMat.color.setHex(next.wire);
      accentLineMat.color.setHex(next.primary);
      nodeMat.color.setHex(next.node);
      accentNodeMat.color.setHex(next.primary);
      particleMat.color.setHex(next.primary);
      renderer.render(scene, camera);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.max(Math.floor(entry.contentRect.width), 1);
      const nextHeight = Math.max(Math.floor(entry.contentRect.height), 1);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    // Pointer tracking (ref only, zero React re-renders)
    const handlePointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerRef.current.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const handlePointerLeave = () => {
      pointerRef.current.x = 0;
      pointerRef.current.y = 0;
    };

    let rafId = 0;
    let currentRotX = 0.18;
    let currentRotY = 0.52;
    const startTime = performance.now();

    if (!prefersReducedMotion) {
      container.addEventListener("pointermove", handlePointerMove);
      container.addEventListener("pointerleave", handlePointerLeave);

      const tick = (now: number) => {
        const elapsedSec = (now - startTime) / 1000;
        const targetRotX = 0.18 + pointerRef.current.y * 0.16;
        const targetRotY = elapsedSec * 0.16 + 0.52 + pointerRef.current.x * 0.24;

        currentRotX += (targetRotX - currentRotX) * 0.06;
        currentRotY += (targetRotY - currentRotY) * 0.06;

        root.rotation.x = currentRotX;
        root.rotation.y = currentRotY;
        coreWire.rotation.y = -elapsedSec * 0.35;
        coreWire.rotation.x = elapsedSec * 0.18;

        updateParticles(elapsedSec);
        renderer.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return <StaticTopologyFallback ariaLabel={ariaLabel} />;
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className="h-full w-full cursor-default select-none"
    />
  );
}
