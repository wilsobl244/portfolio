let answer: boolean | undefined;

/**
 * True when the browser draws 3D without a graphics chip (or not at all), for example because
 * graphics acceleration is off. Drawing is then very slow, so the village uses
 * a lighter picture and Classic keeps its still one.
 */
export function drawsSlowly() {
  if (answer !== undefined) return answer;
  answer = true; // no WebGL at all
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const gl = canvas.getContext("webgl2");
  if (gl) {
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    answer = /swiftshader|basic render|llvmpipe|softpipe|software/i.test(name);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return answer;
}
