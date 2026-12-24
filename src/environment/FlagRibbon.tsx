"use client";

import { useEffect, useRef } from "react";
import { loadPicture } from "@/cinematic/renderer";
import styles from "./FlagRibbon.module.css";

/** Pieces in public/media/images/ribbon.webp and how wide one is next to its height. */
const PIECES = 20;
const PIECE = 200 / 256;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D cloth;
uniform vec2 view;
uniform float time;
out vec4 color;
void main() {
  vec2 at = vec2(gl_FragCoord.x, view.y - gl_FragCoord.y) / view.y;
  float x = at.x;
  // Slow waves run along the ribbon; its lower edge hangs freer than the upper one.
  float a = x * 2.1 - time * 0.55, b = x * 4.7 - time * 0.83 + 1.7;
  float hang = 0.35 + 0.65 * at.y;
  float lift = (0.075 * sin(a) + 0.032 * sin(b)) * hang;
  float v = (at.y - lift) / 0.84;
  float u = (x + time * 0.012 + 0.012 * sin(b) * hang) / (0.84 * ${PIECE.toFixed(4)});
  float slope = cos(a) + 0.6 * cos(b);
  vec3 c = texture(cloth, vec2(u / ${PIECES}.0, clamp(v, 0.0, 1.0))).rgb;
  c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.68);
  float seam = min(fract(u), 1.0 - fract(u));
  c *= (0.68 + 0.17 * slope) * mix(0.8, 1.0, smoothstep(0.0, 0.05, seam));
  float edge = 1.5 / view.y;
  float cover = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, v);
  // Transparent all over and more so towards the text below.
  float alpha = cover * mix(0.5, 0.3, smoothstep(0.35, 1.0, v));
  color = vec4(c * alpha, alpha);
}`;
const VERTEX = "#version 300 es\nin vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";

/** A long ribbon sewn from parts of many flags, moving slowly in the wind behind the menu and the title of the camp. */
export function FlagRibbon({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = active ? canvas?.getContext("webgl2", { antialias: false }) : null;
    if (!canvas || !gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const cloth = gl.createTexture();
    const [view, time] = [gl.getUniformLocation(program, "view"), gl.getUniformLocation(program, "time")];

    const abort = new AbortController();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const draw = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const [width, height] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      gl.viewport(0, 0, width, height);
      gl.uniform2f(view, width, height);
      gl.uniform1f(time, now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) raf = requestAnimationFrame(draw);
    };
    loadPicture("/media/images/ribbon.webp", abort.signal)
      .then((picture) => {
        gl.bindTexture(gl.TEXTURE_2D, cloth);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        picture.close();
        raf = requestAnimationFrame(draw);
      })
      // Without the ribbon the title stands on its own.
      .catch((error: unknown) => {
        if (!abort.signal.aborted) console.warn(error);
      });

    return () => {
      abort.abort();
      cancelAnimationFrame(raf);
      gl.deleteTexture(cloth);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [active]);

  return <canvas ref={ref} className={styles.ribbon} aria-hidden="true" />;
}
