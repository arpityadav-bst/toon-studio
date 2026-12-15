import { useEffect, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/**
 * The one loader hook family (GL-03): every texture or model holds the render until it has been DRAWN once.
 * Lesson (2026-12-14): Remotion's ThreeCanvas only draws when the frame changes, so releasing delayRender when the
 * file arrives captures a frame without it (a blank white plate). Fix: after the asset is in place, draw once with
 * R3F `advance`, then release two animation frames later. `invalidate()` does nothing there.
 */

const cache = new Map<string, unknown>();

function useHeld<T>(key: string, load: (done: (v: T) => void, fail: (e: unknown) => void) => void): T | null {
  const [value, setValue] = useState<T | null>((cache.get(key) as T) ?? null);
  const [handle] = useState(() => (cache.has(key) ? null : delayRender(`asset ${key}`, { timeoutInMilliseconds: 120000 })));
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (value) return;
    load(
      (v) => { cache.set(key, v); setValue(v); },
      (e) => cancelRender(new Error(`asset failed to load: ${key}: ${String(e)} (is the file in videos/<slug>/assets or plates? run node tools/sync.mjs)`)),
    );
  }, [key]);
  useEffect(() => {
    if (!value || handle === null) return;
    advance(performance.now());
    requestAnimationFrame(() => requestAnimationFrame(() => continueRender(handle)));
  }, [value, handle, advance]);
  return value;
}

/** A texture from public/ (videos' files are synced to public/v/<slug>/ by tools/sync.mjs). */
export const useTex = (file: string, repeat?: [number, number]) =>
  useHeld<THREE.Texture>(`tex:${file}:${repeat ?? ""}`, (done, fail) => {
    new THREE.TextureLoader().load(staticFile(file), (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      if (repeat) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(...repeat);
      }
      done(t);
    }, undefined, fail);
  });

/** A GLB served from public/ (a video's assets/ folder is copied to public/v/<slug>/assets/ by tools/sync.mjs). */
export const useGlb = (file: string) =>
  useHeld<GLTF>(`glb:${file}`, (done, fail) => new GLTFLoader().load(staticFile(file), done, undefined, fail));
