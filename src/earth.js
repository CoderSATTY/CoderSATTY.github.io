// Orthographic sphere with separate surface, cloud and nighttime light maps.
const fragment = `
precision highp float;
uniform vec2 center;
uniform float radius, spin, tilt;
uniform sampler2D surfaceMap, clouds, lights;
void main(){
 vec2 p=(gl_FragCoord.xy-center)/radius;
 float d=length(p);
 if(d>1.16)discard;
 float z=sqrt(max(0.,1.-d*d));
 vec3 n=vec3(p,z);
 vec3 sun=normalize(vec3(-.62,.67,-.46));
 float daylight=dot(n,sun);
 float limb=clamp(.53+.55*daylight,.12,1.);
 vec3 blue=vec3(.1,.49,1.);
 float halo=exp(-max(0.,d-1.)*53.);
 vec3 haze=blue*halo*limb+vec3(.76,.94,1.)*pow(halo,7.)*limb;
 if(d>=1.){gl_FragColor=vec4(haze,min(1.,halo));return;}
 float c=cos(tilt), s=sin(tilt);
 vec3 v=vec3(n.x,n.y*c+n.z*s,n.z*c-n.y*s);
 vec2 uv=vec2(.5+atan(v.x,v.z)/6.283185+spin,.5-asin(clamp(v.y,-1.,1.))/3.14159);
 vec3 land=texture2D(surfaceMap,uv).rgb;
 float vapor=texture2D(clouds,uv+vec2(.075*spin,0.)).r;
 vec3 night=texture2D(lights,uv).rgb;
 float day=smoothstep(-.15,.42,daylight);
 vec3 ground=land*vec3(.64,.81,1.13);
 vec3 color=mix(ground,vec3(.85,.93,1.),vapor*.63)*(.045+.94*day);
 color+=max(night-.058,0.)*vec3(1.,.84,.62)*1.5*(1.-day);
 color+=blue*pow(1.-z,3.)*limb*1.12+vec3(.76,.95,1.)*pow(1.-z,16.)*limb;
 gl_FragColor=vec4(color,1.);
}`;

export function createEarth(canvas, request) {
  const gl = canvas.getContext("webgl", {
    alpha: true,

    antialias: false,
    depth: false,
  });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return null;
  // Software rasterization can block the main thread during scrolling.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const software =
    info &&
    /swiftshader|llvmpipe|software/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    );
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(
    gl.VERTEX_SHADER,
    "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}",
  );
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const attr = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const center = uniform("center"),
    radius = uniform("radius"),
    spin = uniform("spin"),
    tilt = uniform("tilt");
  let ready = 0,
    disposed = false;
  const textures = ["land.webp", "clouds.webp", "lights.webp"].map(
    (file, i) => {
      const tex = gl.createTexture(),
        img = new Image();
      gl.uniform1i(uniform(["surfaceMap", "clouds", "lights"][i]), i);
      img.onload = () => {
        if (disposed) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          img,
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.generateMipmap(gl.TEXTURE_2D);
        ready++;
        request();
      };
      img.src = "/earth/" + file;
      return tex;
    },
  );
  return {
    software,
    draw(w, p, rotation) {
      if (ready < 3) return false;
      const size = software
        ? 512
        : Math.round(
            Math.min(2048, Math.max(1024, w * devicePixelRatio * 1.2)),
          );
      if (canvas.width !== size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(center, size / 2, size / 2);
      gl.uniform1f(radius, size / 2.32);
      gl.uniform1f(spin, 0.225 + rotation);
      gl.uniform1f(tilt, -0.68 + p * 0.9);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    dispose() {
      disposed = true;
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}
