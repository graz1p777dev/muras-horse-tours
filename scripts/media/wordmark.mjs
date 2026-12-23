#!/usr/bin/env node
/**
 * Casts the MURAS lettering in old gold. It reflects media/stills/hero.jpg, so its light is the light
 * of the first screen. Writes public/media/images/muras-wordmark.webp.
 */
import path from "node:path";
import sharp from "sharp";
import { openStudio, ROOT } from "./chrome.mjs";

const studio = await openStudio();
const page = await studio.page();
const data = await page.evaluate(async () => {
  const [W, H] = [2400, 720];
  const css = await (await fetch("https://fonts.googleapis.com/css2?family=Della+Respira&text=MURAS")).text();
  const font = new FontFace("Wordmark", `url(${/url\((.*?)\)/.exec(css)[1]})`);
  document.fonts.add(await font.load());

  /** The lettering, softened by `blur` px, as a height field. */
  const letters = (blur) => {
    const canvas = new OffscreenCanvas(W, H);
    const ctx = canvas.getContext("2d");
    ctx.filter = blur ? `blur(${blur}px)` : "none";
    ctx.font = "560px Wordmark";
    ctx.letterSpacing = "10px";
    ctx.fillStyle = "#fff";
    const box = ctx.measureText("MURAS");
    ctx.fillText("MURAS", (W - box.width + 10) / 2, 545);
    return canvas;
  };
  const scene = new Image();
  scene.src = "/media/stills/hero.jpg";
  await scene.decode();
  const light = new OffscreenCanvas(256, 144);
  const lightCtx = light.getContext("2d");
  lightCtx.filter = "blur(3px)";
  lightCtx.drawImage(scene, 0, 0, 256, 144);

  const canvas = new OffscreenCanvas(W, H);
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: false, preserveDrawingBuffer: true });
  const program = gl.createProgram();
  const add = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  };
  add(gl.VERTEX_SHADER, "#version 300 es\nin vec2 p; out vec2 uv; void main(){uv=p*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(p,0,1);}");
  add(gl.FRAGMENT_SHADER, `#version 300 es
  precision highp float; in vec2 uv; out vec4 color;
  uniform sampler2D sharp, edge, body, shadow, scene; const vec2 S = vec2(${W}., ${H}.);
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
  float height(vec2 q){
    float bevel=smoothstep(.46,1.,texture(edge,q).a)*15.+smoothstep(.3,1.,texture(body,q).a)*16.;
    vec2 g=q*S; return bevel+fbm(g*.018)*8.+fbm(g*vec2(.05,.09)+3.)*2.6+noise(g*.55)*.22; }
  void main(){
    float a=texture(sharp,uv).a; vec2 e=vec2(1.5)/S;
    vec3 n=normalize(vec3(height(uv-vec2(e.x,0))-height(uv+vec2(e.x,0)),height(uv-vec2(0,e.y))-height(uv+vec2(0,e.y)),5.2));
    // What this spot of metal mirrors: sky from the upper bevels, the meadow from the lower ones.
    vec2 r=vec2(.55+n.x*.42+(uv.x-.5)*.22,.40+n.y*.62+(uv.y-.5)*.30);
    vec3 env=pow(texture(scene,clamp(r,.02,.98)).rgb,vec3(1.9));
    vec3 sun=normalize(vec3(.62,-.58,.52));
    float d=max(dot(n,sun),0.), sp=pow(max(dot(reflect(-sun,n),vec3(0,0,1)),0.),26.);
    vec3 gold=vec3(.90,.585,.235);
    vec3 c=gold*(env*1.75+.03+d*.20)+vec3(1.,.80,.50)*sp*.42;
    float wear=smoothstep(.42,.72,fbm(uv*S*.011+11.)); c*=mix(1.,.72,wear);
    c*=mix(.42,1.,smoothstep(.5,.92,texture(edge,uv).a));
    c*=mix(.30,1.,smoothstep(-.12,.95,uv.x))*mix(1.08,.66,smoothstep(.25,.8,uv.y)); // The light comes from the horse's side.
    c=pow(c,vec3(1./1.92)); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);
    float s=texture(shadow,uv+vec2(.0045,-.018)).a*.72;
    float out_a=a+s*(1.-a); color=vec4(mix(vec3(.035,.022,.014),c,a/max(out_a,.001)),out_a); }`);
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, "p"));
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  Object.entries({ sharp: letters(0), edge: letters(5), body: letters(20), shadow: letters(24), scene: light }).forEach(([name, picture], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    for (const [key, value] of [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${key}`], gl[value]);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  });
  gl.viewport(0, 0, W, H);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
});
await studio.close();
const info = await sharp(Buffer.from(data, "base64"))
  .trim({ background: "#00000000", threshold: 4 })
  .webp({ quality: 86, alphaQuality: 92 })
  .toFile(path.join(ROOT, "public/media/images/muras-wordmark.webp"));
console.log(`${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB`);
