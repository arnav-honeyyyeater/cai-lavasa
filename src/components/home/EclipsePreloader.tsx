"use client";

import { useEffect, useRef, useCallback } from "react";
import { gsap } from "gsap";
import {
  getIntroPhase,
  requestIntroSkip,
  resetIntroPhase,
  setIntroPhase,
  useIntroPhase,
} from "@/lib/intro-phase";

interface EclipsePreloaderProps {
  onComplete: () => void;
}

const VERT_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// Ported 1:1 from divulgacion.trioeclipses.es WebGL total eclipse shader:
// Sun = Circular CHRIST University crest seal; Moon = Official Centre for AI emblem
const FRAG_SRC = `
precision highp float;

uniform vec2  uRes;
uniform float uDpr;
uniform float uTime;
uniform float uFade;
uniform float uZoom;
uniform vec2  uMoon;
uniform float uR;
uniform float uCov;
uniform float uFlare;
uniform float uTotal;
uniform float uRot;
uniform sampler2D uSky;
uniform sampler2D uCor;
uniform sampler2D uSunLogo;
uniform sampler2D uMoonLogo;
uniform float uSkyReady;
uniform float uCorReady;
uniform float uSunLogoReady;
uniform float uMoonLogoReady;
uniform float uSkyAspect;

const vec3 NAVY = vec3(0.0, 0.0, 0.11);

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float stars(vec2 px) {
  float s = 0.0;
  for (int i = 0; i < 3; i++) {
    float cs = 26.0 + float(i) * 19.0;
    vec2 g = px / cs + float(i) * 17.3;
    vec2 cell = floor(g), f = fract(g);
    float h = hash(cell);
    if (h > 0.9) {
      vec2 pos = vec2(hash(cell + 1.7), hash(cell + 4.3));
      float d = length(f - pos) * cs;
      float b = (h - 0.9) / 0.1;
      float tw = 0.65 + 0.35 * sin(uTime * (0.8 + h * 2.5) + h * 40.0);
      s += b * b * exp(-d * d / (0.35 + b * 0.9)) * tw;
    }
  }
  return s;
}

vec3 toneMap(vec3 c) {
  vec3 hi = 0.82 + 0.18 * (1.0 - exp(-(c - 0.82) * 4.0));
  return mix(c, hi, step(0.82, c));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - uRes * 0.5) / uDpr;
  float Rm = uR;
  float Rs = uR * 0.972;

  vec2 uv = frag / uRes;
  float sa = uRes.x / uRes.y;
  if (sa > uSkyAspect) uv.y = (uv.y - 0.5) * uSkyAspect / sa + 0.5;
  else uv.x = (uv.x - 0.5) * sa / uSkyAspect + 0.5;
  uv = (uv - 0.5) / uZoom + 0.5;
  vec3 sky = mix(vec3(0.32, 0.60, 0.92), texture2D(uSky, uv).rgb, uSkyReady);

  float dark = pow(smoothstep(0.36, 1.0, uCov), 2.2);
  float maxDim = max(uRes.x, uRes.y) / uDpr;
  float dl = length(p - uMoon * 1.8) / maxDim;
  float darkLocal = clamp(dark * 1.32 - dl * 0.55 * (1.0 - dark), 0.0, 1.0);
  vec3 col = mix(sky, sky * vec3(0.28, 0.36, 0.66), smoothstep(0.0, 0.55, darkLocal));
  col = mix(col, NAVY, smoothstep(0.28, 1.0, darkLocal));

  float hy = frag.y / uRes.y;
  col += vec3(0.95, 0.50, 0.22) * 0.19 * dark * pow(1.0 - hy, 4.0) * (1.0 - uTotal * 0.45);
  col += vec3(0.85, 0.9, 1.0) * stars(frag / uDpr) * smoothstep(0.88, 1.0, uCov);

  // SUN: Circular CHRIST University Seal
  float r = length(p);
  float sunD = 1.0 - smoothstep(Rs - 0.8, Rs + 0.6, r);
  float rr = clamp(r / Rs, 0.0, 1.0);
  float mu = sqrt(max(0.0, 1.0 - rr * rr));
  float limb = 1.0 - 0.24 * (1.0 - mu);
  float gran = 0.98 + 0.02 * noise(p * 0.35 + uTime * 0.3);

  vec2 pm = p - uMoon;
  float rm = length(pm);
  float ang = atan(pm.y, pm.x);
  float moonD = 1.0 - smoothstep(Rm - 0.75, Rm + 0.75, rm);

  float vis = 1.0 - uCov;
  float sunVisible = sunD * (1.0 - moonD);
  float angS = atan(p.y, p.x);
  float beads = smoothstep(0.3, 0.75, noise(vec2(angS * 38.0, 2.0)));
  sunVisible *= mix(1.0, beads, smoothstep(0.978, 0.998, uCov));

  float rout = max(r - Rs, 0.0);
  float glare = (exp(-rout / (Rs * 0.42)) * 0.68 + exp(-rout / (Rs * 2.1)) * 0.18) * pow(vis, 0.55);
  col += vec3(1.0, 0.94, 0.82) * glare * (1.0 - dark);

  vec3 sunBase = vec3(1.0, 0.96, 0.88) * 1.08 * limb * gran;
  vec2 sunUv = vec2(p.x / (Rs * 2.0) + 0.5, -p.y / (Rs * 2.0) + 0.5);
  vec4 sTex = texture2D(uSunLogo, clamp(sunUv, 0.0, 1.0));
  float sunLogoMask = (1.0 - smoothstep(Rs * 0.86, Rs * 0.97, r)) * uSunLogoReady;
  vec3 sunWithLogo = mix(sunBase, sTex.rgb * (0.98 * limb), sunLogoMask);
  sunWithLogo = mix(sunWithLogo, vec3(1.0, 0.95, 0.86) * 2.8, smoothstep(0.94, 1.0, uCov));
  col = mix(col, sunWithLogo, sunVisible);

  // Totality corona & streamers matched to DOM eclipse-corona.webp scale (2*Rm/0.34)
  if (uTotal > 0.001) {
    float W = 2.0 * Rm / 0.34;
    vec2 q = vec2(pm.x, -pm.y) / W;
    float c = cos(uRot), s = sin(uRot);
    vec2 qq = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) + 0.5;
    vec3 cor = texture2D(uCor, clamp(vec2(qq.x, 1.0 - qq.y), 0.0, 1.0)).rgb * uCorReady;
    cor = max(cor - 0.03, 0.0) * 1.05;
    float dm = length(q);
    cor *= 1.0 - smoothstep(0.24, 0.48, dm);

    float rn = rm / Rm;
    float str = noise(vec2(ang * 7.0 + uRot * 3.0, 0.5)) * noise(vec2(ang * 23.0, uTime * 0.05));
    float streamer = pow(str, 2.0) * exp(-max(rn - 1.0, 0.0) * 2.6) * step(1.0, rn);
    float halo = exp(-max(rn - 1.0, 0.0) * 5.2) * 0.45 + exp(-max(rn - 1.0, 0.0) * 1.5) * 0.14;
    vec3 coronaCol = cor + vec3(0.86, 0.84, 0.78) * (halo + streamer * 0.45);
    col = 1.0 - (1.0 - col) * (1.0 - clamp(coronaCol * uTotal, 0.0, 1.0));
  }

  // MOON: Official Centre for AI Disc (pixel-locked to DOM Hero center)
  vec2 moonUv = vec2(pm.x / (Rm * 2.0) + 0.5, -pm.y / (Rm * 2.0) + 0.5);
  vec4 mTex = texture2D(uMoonLogo, clamp(moonUv, 0.0, 1.0));
  vec3 moonCol = vec3(0.0, 0.0, 0.11);
  float moonLogoMask = (1.0 - smoothstep(Rm * 0.88, Rm * 0.98, rm)) * uMoonLogoReady;
  float revealMark = smoothstep(0.55, 0.98, uCov);
  moonCol = mix(moonCol, mTex.rgb * 1.04, moonLogoMask * revealMark);
  float rimGlow = exp(-abs(rm - Rm) / 1.5) * smoothstep(0.68, 1.0, uCov) * 0.42;
  moonCol += vec3(0.88, 0.76, 0.45) * rimGlow;

  float approachVis = smoothstep(0.05, 0.35, uCov + dark * 0.7);
  float moonVis = moonD * smoothstep(0.0, 0.25, uFade) * approachVis;
  col = mix(col, moonCol, moonVis);

  // Diamond Ring Flare & Anamorphic Streak
  if (uFlare > 0.001) {
    vec2 dir = normalize(-uMoon + vec2(0.0001, 0.0));
    if (length(uMoon) < 0.5) dir = vec2(-1.0, 0.0);
    vec2 fq = p - dir * Rs;
    float d = length(fq);
    float core = exp(-d / 3.5) * 2.8 + exp(-d / 22.0) * 0.85 + exp(-d / 110.0) * 0.26;
    float streakH = exp(-abs(fq.y) / 1.4) * exp(-abs(fq.x) / 320.0);
    float spikeV = exp(-abs(fq.x) / 1.2) * exp(-abs(fq.y) / 84.0);
    col += vec3(1.0, 0.97, 0.90) * uFlare * core;
    col += vec3(0.82, 0.88, 1.0) * uFlare * (streakH * 0.9 + spikeV * 0.42);
  }

  col = toneMap(col);
  col = mix(NAVY, col, uFade);
  vec2 vv = frag / uRes - 0.5;
  col *= 1.0 - smoothstep(0.28, 0.96, length(vv) * 1.22) * 0.2;
  col += (hash(frag + fract(uTime)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) throw new Error("Failed to allocate WebGL shader");
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log || "Shader compilation failed");
  }
  return s;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function rasterizeCircularDisc(
  img: HTMLImageElement,
  innerColor: string,
  outerColor: string,
  padScale = 0.78
): HTMLCanvasElement {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  const grad = ctx.createRadialGradient(
    size * 0.45,
    size * 0.4,
    size * 0.08,
    size * 0.5,
    size * 0.5,
    size * 0.52
  );
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const w = img.naturalWidth || 240;
  const h = img.naturalHeight || 240;
  const maxDim = size * padScale;
  const scale = Math.min(maxDim / w, maxDim / h);
  const dw = w * scale;
  const dh = h * scale;
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
  return c;
}

export function getEclipseDiscRadius(): number {
  if (typeof window === "undefined") return 220 / 2;
  if (window.innerWidth < 768) return 132 / 2;
  if (window.innerWidth < 1024) return 180 / 2;
  return 220 / 2;
}

function overlapFraction(rs: number, rm: number, d: number): number {
  if (d >= rs + rm) return 0;
  if (d <= rm - rs) return 1;
  const a = Math.acos((d * d + rs * rs - rm * rm) / (2 * d * rs));
  const b = Math.acos((d * d + rm * rm - rs * rs) / (2 * d * rm));
  const area =
    rs * rs * a +
    rm * rm * b -
    0.5 *
      Math.sqrt(Math.max(0, (-d + rs + rm) * (d + rs - rm) * (d - rs + rm) * (d + rs + rm)));
  return Math.min(1, area / (Math.PI * rs * rs));
}

export function EclipsePreloader({ onComplete }: EclipsePreloaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phase = useIntroPhase();

  const handleSkip = useCallback(() => {
    requestIntroSkip();
  }, []);

  useEffect(() => {
    resetIntroPhase();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setIntroPhase("ui");
      setIntroPhase("handoff");
      setIntroPhase("done");
      onComplete();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      setIntroPhase("ui");
      setIntroPhase("handoff");
      setIntroPhase("done");
      onComplete();
      return;
    }

    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
    });
    if (!gl) {
      setIntroPhase("ui");
      setIntroPhase("handoff");
      setIntroPhase("done");
      onComplete();
      return;
    }

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compileShader(gl, gl.VERTEX_SHADER, VERT_SRC));
      gl.attachShader(program, compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error("Program link failed");
      }
    } catch (err) {
      console.error("WebGL Eclipse init fallback:", err);
      setIntroPhase("ui");
      setIntroPhase("handoff");
      setIntroPhase("done");
      onComplete();
      return;
    }

    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      res: gl.getUniformLocation(program, "uRes"),
      dpr: gl.getUniformLocation(program, "uDpr"),
      time: gl.getUniformLocation(program, "uTime"),
      fade: gl.getUniformLocation(program, "uFade"),
      zoom: gl.getUniformLocation(program, "uZoom"),
      moon: gl.getUniformLocation(program, "uMoon"),
      r: gl.getUniformLocation(program, "uR"),
      cov: gl.getUniformLocation(program, "uCov"),
      flare: gl.getUniformLocation(program, "uFlare"),
      total: gl.getUniformLocation(program, "uTotal"),
      rot: gl.getUniformLocation(program, "uRot"),
      sky: gl.getUniformLocation(program, "uSky"),
      cor: gl.getUniformLocation(program, "uCor"),
      sunLogo: gl.getUniformLocation(program, "uSunLogo"),
      moonLogo: gl.getUniformLocation(program, "uMoonLogo"),
      skyReady: gl.getUniformLocation(program, "uSkyReady"),
      corReady: gl.getUniformLocation(program, "uCorReady"),
      sunLogoReady: gl.getUniformLocation(program, "uSunLogoReady"),
      moonLogoReady: gl.getUniformLocation(program, "uMoonLogoReady"),
      skyAspect: gl.getUniformLocation(program, "uSkyAspect"),
    };

    const makeTex = (unit: number, fallback: [number, number, number, number]) => {
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(fallback)
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    };

    const tSky = makeTex(0, [70, 146, 224, 255]);
    const tCor = makeTex(1, [0, 0, 0, 255]);
    const tSunLogo = makeTex(2, [255, 245, 224, 255]);
    const tMoonLogo = makeTex(3, [0, 0, 28, 255]);

    gl.uniform1i(loc.sky, 0);
    gl.uniform1i(loc.cor, 1);
    gl.uniform1i(loc.sunLogo, 2);
    gl.uniform1i(loc.moonLogo, 3);

    let skyReady = 0;
    let corReady = 0;
    let sunLogoReady = 0;
    let moonLogoReady = 0;
    let skyAspect = 16 / 9;

    const uploadTex = (tex: WebGLTexture, unit: number, src: TexImageSource, flipY = true) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, flipY ? 1 : 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    };

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    const state = { fade: 0.18, zoom: 1.12, p: 0, flare: 0, total: 0 };
    const startOffset = (() => {
      const dist = 1.972 * getEclipseDiscRadius();
      return { x: 0.94 * dist, y: -0.34 * dist };
    })();

    const t0 = performance.now();
    let destroyed = false;

    const render = () => {
      if (destroyed || getIntroPhase() === "done") return;
      const R = getEclipseDiscRadius();
      const mx = startOffset.x * (1 - state.p);
      const my = startOffset.y * (1 - state.p);
      const cov = overlapFraction(0.972 * R, R, Math.hypot(mx, my));
      const elapsed = (performance.now() - t0) / 1000;

      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.time, elapsed);
      gl.uniform1f(loc.fade, state.fade);
      gl.uniform1f(loc.zoom, state.zoom);
      gl.uniform2f(loc.moon, mx, my);
      gl.uniform1f(loc.r, R);
      gl.uniform1f(loc.cov, cov);
      gl.uniform1f(loc.flare, state.flare);
      gl.uniform1f(loc.total, state.total);
      gl.uniform1f(loc.rot, (elapsed / 140) * Math.PI * 2);
      gl.uniform1f(loc.skyReady, skyReady);
      gl.uniform1f(loc.corReady, corReady);
      gl.uniform1f(loc.sunLogoReady, sunLogoReady);
      gl.uniform1f(loc.moonLogoReady, moonLogoReady);
      gl.uniform1f(loc.skyAspect, skyAspect);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    render();
    gsap.ticker.add(render);

    const easeName = "power2.inOut";
    const easeFn = gsap.parseEase(easeName);
    const R = getEclipseDiscRadius();
    const M = 1.972 * R;
    let N = 1;
    for (let i = 0; i <= 2000; i++) {
      const t = i / 2000;
      if ((1 - easeFn(t)) * M <= R * (1 - 0.972)) {
        N = t;
        break;
      }
    }
    const S = 0.55 + 2.35 * N;

    const tl = gsap.timeline({ paused: true });
    tl.to(state, { fade: 1, duration: 0.45, ease: "power2.out" }, 0)
      .to(state, { zoom: 1.02, duration: S + 0.9, ease: "power1.out" }, 0)
      .to(state, { p: 1, duration: 2.35, ease: easeName }, 0.55)
      .to(state, { flare: 1, duration: 0.34, ease: "power2.in" }, Math.max(0.55, S - 0.34))
      .to(state, { flare: 0, duration: 0.72, ease: "power2.out" }, S)
      .to(state, { total: 1, duration: 1.25, ease: "expo.out" }, Math.max(0.55, S - 0.06))
      .call(() => setIntroPhase("ui"), [], S + 0.05)
      .call(() => setIntroPhase("handoff"), [], S + 1.25)
      .to(canvas, { opacity: 0, duration: 0.85, ease: "power2.inOut" }, S + 1.4)
      .call(
        () => {
          gsap.ticker.remove(render);
          setIntroPhase("done");
          onComplete();
        },
        [],
        S + 2.28
      );

    let started = false;
    const startTimeline = () => {
      if (!started && !destroyed) {
        started = true;
        tl.play();
      }
    };

    const failSafe = window.setTimeout(startTimeline, 900);

    loadImage("/visuals/blue-sky.webp")
      .then((img) => {
        if (destroyed) return;
        skyAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        uploadTex(tSky, 0, img, true);
        skyReady = 1;
        startTimeline();
      })
      .catch(startTimeline);

    loadImage("/visuals/eclipse-corona.webp")
      .then((img) => {
        if (destroyed) return;
        uploadTex(tCor, 1, img, true);
        corReady = 1;
      })
      .catch(() => undefined);

    loadImage("/brand/christ-crest-seal.png")
      .then((img) => {
        if (destroyed) return;
        const sunCanvas = rasterizeCircularDisc(
          img,
          "rgb(255, 252, 244)",
          "rgb(245, 214, 134)",
          0.86
        );
        uploadTex(tSunLogo, 2, sunCanvas, false);
        sunLogoReady = 1;
      })
      .catch(() => undefined);

    loadImage("/brand/cai-eclipse-emblem.webp")
      .then((img) => {
        if (destroyed) return;
        const moonCanvas = rasterizeCircularDisc(
          img,
          "rgb(0, 0, 28)",
          "rgb(0, 0, 28)",
          1.0
        );
        uploadTex(tMoonLogo, 3, moonCanvas, false);
        moonLogoReady = 1;
      })
      .catch(() => undefined);

    const onSkip = () => {
      if (destroyed) return;
      startTimeline();
      tl.timeScale(4.5);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && getIntroPhase() !== "done") {
        onSkip();
      }
    };

    window.addEventListener("cai-eclipse-skip", onSkip);
    window.addEventListener("keydown", onKey);

    return () => {
      destroyed = true;
      window.clearTimeout(failSafe);
      tl.kill();
      gsap.ticker.remove(render);
      window.removeEventListener("resize", resize);
      window.removeEventListener("cai-eclipse-skip", onSkip);
      window.removeEventListener("keydown", onKey);
    };
  }, [onComplete]);

  if (phase === "done") return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-25 block h-full w-full"
      />
      {phase === "sky" && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex items-center justify-between gap-3 bg-gradient-to-t from-night-950/80 via-night-950/40 to-transparent px-4 pt-12 pb-6 sm:px-8">
          <span className="min-w-0 truncate font-mono text-xs tracking-[0.08em] text-ink-light/95">
            <span className="sm:hidden">CHRIST Lavasa · CAI</span>
            <span className="hidden sm:inline">CHRIST University · Centre for AI Lavasa</span>
          </span>
          <button
            type="button"
            onClick={handleSkip}
            className="pointer-events-auto shrink-0 cursor-pointer whitespace-nowrap rounded-[2px] border border-ink-light/25 bg-night-950/75 px-4 py-2 font-mono text-xs tracking-[0.08em] text-ink-light uppercase backdrop-blur-sm transition-colors hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
          >
            Skip intro
          </button>
        </div>
      )}
    </>
  );
}
