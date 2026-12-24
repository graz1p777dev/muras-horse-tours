import { buildArrow, LENGTH, STRIDE } from "./arrowModel";
import {
  AIR_FRAGMENT, ARROW_FRAGMENT, ARROW_VERTEX, DRAWING_FRAGMENT, DRAWING_VERTEX, HEAT_FRAGMENT, SCREEN_VERTEX,
} from "./arrowShaders";
import type { Flight } from "./flight";

type Colour = [number, number, number];
export interface Palette {
  paper: Colour;
  cold: Colour;
  streak: Colour;
  rock: Colour;
  page: Colour;
  ember: Colour;
  drawing: number;
  night: boolean;
}

/** Rock drawings along the way: middle on the screen, width (shares of the screen width, less on a phone held sideways), and where on the way. */
const DRAWINGS = [
  { name: "sun", ratio: 899 / 930, x: 0.74, width: 0.46, at: 0.72 },
  { name: "rider", ratio: 1000 / 974, x: 0.42, width: 0.74, at: 1.5 },
  { name: "wolf", ratio: 1000 / 691, x: 0.64, width: 0.8, at: 2.32 },
  { name: "plough", ratio: 1000 / 646, x: 0.45, width: 0.84, at: 3.1 },
  { name: "ibex", ratio: 681 / 649, x: 0.72, width: 0.56, at: 3.85 },
] as const;

/** Distance of the eye, in heights of the screen: a long lens bends the arrow less. */
const EYE = 1.55;
const SHADOWS = 14;

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) {
    const log = gl.getAttachedShaders(made)?.map((shader) => gl.getShaderInfoLog(shader)).join("\n");
    throw new Error(`Arrow shader: ${gl.getProgramInfoLog(made)}\n${log}`);
  }
  const places = new Map<string, WebGLUniformLocation | null>();
  const place = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
    return places.get(name)!;
  };
  return {
    use: () => gl.useProgram(made),
    set(values: Record<string, number | readonly number[]>) {
      for (const [name, value] of Object.entries(values)) {
        const list = typeof value === "number" ? [value] : value;
        if (list.length === 9) gl.uniformMatrix3fv(place(name), false, list);
        else (gl[`uniform${list.length as 1 | 2 | 3 | 4}fv`] as (at: WebGLUniformLocation | null, list: readonly number[]) => void).call(gl, place(name), list);
      }
    },
    dispose: () => gl.deleteProgram(made),
  };
}

/** Turned around its own axis, leaned towards the visitor, tilted on the screen; columns of a matrix. */
function turnOf({ spin, pitch, tilt }: Flight): number[] {
  const [cs, ss, cp, sp, ct, st] = [Math.cos(spin), Math.sin(spin), Math.cos(pitch), Math.sin(pitch), Math.cos(tilt), Math.sin(tilt)];
  const column = (x: number, y: number, z: number) => {
    const [x1, z1] = [cs * x + ss * z, -ss * x + cs * z];
    // The feathers go away from the eye, the tip comes nearer.
    const [y2, z2] = [cp * y + sp * z1, -sp * y + cp * z1];
    return [ct * x1 - st * y2, st * x1 + ct * y2, z2];
  };
  return [...column(1, 0, 0), ...column(0, 1, 0), ...column(0, 0, 1)];
}

/** Draws the whole first part of the phone page. Returns null where WebGL 2 is missing. */
export function createArrowScene(canvas: HTMLCanvasElement, onPicture: () => void) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, stencil: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const airProgram = program(gl, SCREEN_VERTEX, AIR_FRAGMENT);
  const drawingProgram = program(gl, DRAWING_VERTEX, DRAWING_FRAGMENT);
  const arrowProgram = program(gl, ARROW_VERTEX, ARROW_FRAGMENT);
  const heatProgram = program(gl, SCREEN_VERTEX, HEAT_FRAGMENT);

  const data = buildArrow();
  const nothing = gl.createVertexArray();
  const arrow = gl.createVertexArray();
  const buffer = gl.createBuffer();
  gl.bindVertexArray(arrow);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [3, 3, 2, 1].reduce((offset, count, index) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, count, gl.FLOAT, false, STRIDE * 4, offset * 4);
    return offset + count;
  }, 0);

  const texture = () => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    }
    return made;
  };
  const copy = texture();
  let copied = "";
  const pictures = new Map<string, WebGLTexture>();
  let gone = false;
  for (const { name } of DRAWINGS) {
    const image = new Image();
    image.onload = () => {
      if (gone) return;
      const made = texture()!;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      pictures.set(name, made);
      onPicture();
    };
    image.src = `/media/heritage/${name}.webp`;
  }

  return {
    /** `unit`: px of the canvas for one px of the layout. */
    draw(flight: Flight, palette: Palette, time: number, unit: number) {
      const [width, height] = [canvas.width, canvas.height];
      const size = [width, height];
      const tip = [flight.x * width, flight.y * height];
      const back = [-Math.sin(flight.tilt), -Math.cos(flight.tilt)];
      const parting = { tip, back, unit, air: flight.air };
      const night = palette.night ? 1 : 0;
      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(nothing);

      // Once the hot air has covered everything, only the page is left.
      const covered = flight.burst >= 1 && flight.heat <= 0;
      if (!covered) {
        airProgram.use();
        airProgram.set({ ...parting, size, paper: palette.paper, cold: palette.cold, streak: palette.streak, way: flight.way, time });
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
        drawingProgram.use();
        drawingProgram.set({ ...parting, size, rock: palette.rock, strength: palette.drawing });
        gl.activeTexture(gl.TEXTURE0);
        for (const { name, ratio, x, width: share, at } of DRAWINGS) {
          const picture = pictures.get(name);
          const w = share * Math.min(width, height * 0.75);
          const h = w / ratio;
          const top = (0.5 + at - flight.way * 0.98) * height - h / 2;
          if (!picture || top > height || top + h < 0) continue;
          gl.bindTexture(gl.TEXTURE_2D, picture);
          drawingProgram.set({ box: [x * width - w / 2, top, w, h] });
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        gl.bindVertexArray(arrow);
        gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        arrowProgram.use();
        // One unit of the arrow is 1 / LENGTH of its length; the tip lies at the wanted place of the screen.
        const eye = (EYE * LENGTH) / flight.size;
        const lens = [(2 * EYE * height) / width, 2 * EYE];
        const at = [((flight.x * 2 - 1) * eye) / lens[0], ((1 - flight.y * 2) * eye) / lens[1], -eye];
        arrowProgram.set({ turn: turnOf(flight), at, lens, night, glow: flight.heat });
        // A soft shadow on the air behind: a few pale copies, every one a little further away.
        gl.enable(gl.STENCIL_TEST);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        for (let i = 0; i < SHADOWS; i++) {
          const spread = 1 + (i / SHADOWS) * 1.3;
          const [wide, high] = [Math.cos(i * 2.4), Math.sin(i * 2.4)].map((side) => side * 0.0032 * Math.sqrt(i));
          // Where the arrow hides itself the shadow must not get darker.
          gl.stencilFunc(gl.NOTEQUAL, i + 1, 255);
          arrowProgram.set({
            shadow: [(0.05 * spread + wide) * (height / width) * 0.5, -0.03 * spread + high, 0.9],
            shade: [0.12, 0.09, 0.07, (palette.night ? 0.044 : 0.018) * (1 - flight.burst)],
          });
          gl.drawArrays(gl.TRIANGLES, 0, data.length / STRIDE);
        }
        gl.disable(gl.STENCIL_TEST);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        arrowProgram.set({ shadow: [0, 0, 0] });
        gl.drawArrays(gl.TRIANGLES, 0, data.length / STRIDE);
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(nothing);
      }

      if (flight.line < 1.1) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, copy);
        if (copied !== size.join()) gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, width, height, 0);
        else if (!covered) gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, width, height);
        copied = size.join();
        heatProgram.use();
        heatProgram.set({
          size, unit, time, night, hole: [tip[0], flight.line * height], line: flight.line * height, dent: flight.dent,
          burst: flight.burst, heat: flight.heat, page: palette.page, ember: palette.ember,
        });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    },
    dispose() {
      gone = true;
      [airProgram, drawingProgram, arrowProgram, heatProgram].forEach((item) => item.dispose());
      pictures.forEach((item) => gl.deleteTexture(item));
      gl.deleteTexture(copy);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(arrow);
      gl.deleteVertexArray(nothing);
    },
  };
}
