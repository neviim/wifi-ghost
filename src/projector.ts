import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  ShaderMaterial,
  Vector2,
} from "three";

// A smooth inner surface with a luminous grazing angle and horizontal light bands.
// Wire and particles share its depth buffer, hiding edges on the far hemisphere.
export function cortex(root: Group, invalidate: () => void) {
  const glow = new Color("#42e3fa"),
    white = new Color(1, 1, 1);
  const skin = new ShaderMaterial({
    uniforms: {
      energy: { value: glow },
      boost: { value: 0 },
      sweep: { value: 0 },
    },
    vertexShader: `
      varying vec3 n, p;
      void main(){
        n = normalMatrix*normal;
        p = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p;
      uniform vec3 energy;
      uniform float boost,sweep;
      void main() {
        vec3 N = normalize(n);
        float facing = max(0.,N.z);
        float rim = pow(1.-facing,2.1);
        float diffuse = max(0.,dot(N,normalize(vec3(-.6,.87,.45))));
        float contour = max(0.,dot(N,normalize(p*vec3(1.,1.3,1.))));
        float scan = sin(gl_FragCoord.y * 2.05 + sweep);
        float focus = pow(max(0.,cos(6.*p.y+sweep)),16.);
        float strength = .018 + contour*(.04+.22*diffuse) + rim*(.28+.88*contour)
          + .085*focus + .045*diffuse;
        vec3 col = energy * strength * (.83 + .17*scan) * (1.+boost)
          + vec3(.001,.008,.023) + .42*pow(rim,3.)*contour;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const grid = new MeshBasicMaterial({
    color: "#79ecff",
    wireframe: true,
    opacity: 0.15,
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
  });
  const nodes = new PointsMaterial({
    size: 1.25,
    color: "#d3fdff",
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  fetch("/cortex.bin")
    .then((res) => {
      if (!res.ok) throw Error("Modelo indisponível");
      return res.arrayBuffer();
    })
    .then((bytes) => {
      const [count, indices] = new Uint32Array(bytes, 0, 2);
      const mesh = new BufferGeometry();
      const unpack = (start: number) =>
        new BufferAttribute(
          Float32Array.from(
            new Int16Array(bytes, start, count * 3),
            (v) => v / 32767,
          ),
          3,
        );
      mesh.setAttribute("position", unpack(8));
      mesh.setAttribute("normal", unpack(8 + count * 6));
      mesh.setIndex(
        new BufferAttribute(new Uint16Array(bytes, 8 + count * 12, indices), 1),
      );
      root.add(new Mesh(mesh, skin), new Mesh(mesh, grid));
      const particles = new BufferGeometry();
      particles.setAttribute("position", mesh.getAttribute("position"));
      root.add(new Points(particles, nodes));
      invalidate();
    })
    .catch(() => {
      const msg = document.getElementById("modelError")!;
      msg.hidden = false;
    });
  return (
    color: string,
    level: number,
    pulse: number,
    now: number,
    size: number,
  ) => {
    glow.set(color);
    grid.color.copy(glow);
    nodes.color.copy(glow).lerp(white, 0.46);
    grid.opacity = Math.min(0.17, 0.09 * size);
    nodes.size = Math.max(0.72, Math.min(2.35, 1.1 * size));
    skin.uniforms.boost.value = 0.42 * level + 0.42 * pulse;
    skin.uniforms.sweep.value = now * 0.0014;
  };
}

// Turned metal. The radial profile contains the bevels, recesses and rim of each tier.
export function chassis(deck: Group, y: number) {
  const metal = new ShaderMaterial({
    side: DoubleSide,
    vertexShader: `
      varying vec3 n,p;
      void main(){
        n = normalMatrix * normal;
        p = position;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n,p;
      void main(){
        vec3 N = normalize(n);
        vec3 v = reflect(vec3(0.,0.,-1.),N);
        float angle = atan(v.x,v.z);
        float stripe = pow(abs(cos(3.*angle-.8)),18.);
        float key = pow(abs(cos(1.5*angle+.7)),18.);
        float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.13,7.72)))*1427.);
        float top = max(0.,N.y);
        float edge = pow(1.-abs(N.z),4.);
        float l = (.018+.08*stripe+.24*key+.09*edge)*(.24+.76*top);
        float brushed = .88+.08*sin(length(p.xz)*540.)+.04*grain;
        vec3 mat = vec3(.77,.9,1.)*l*brushed + vec3(.001,.004,.006);
        mat += vec3(.015,.08,.12)*top*exp(-1.2*length(p.xz));
        gl_FragColor = vec4(mat,1.);
        #include <colorspace_fragment>
      }`,
  });
  function turn(profile: number[][], color?: string) {
    const g = new LatheGeometry(
      profile.map(([r, h]) => new Vector2(r, h + y)),
      144,
    );
    deck.add(
      new Mesh(
        g,
        color ? new MeshBasicMaterial({ color, side: DoubleSide }) : metal,
      ),
    );
  }
  for (const [r, h] of [
    [2.85, -0.39],
    [2.78, -0.2],
    [2.68, 0],
    [1.75, 0.1],
    [1.25, 0.18],
  ]) {
    turn([
      [0, h - 0.15],
      [r - 0.06, h - 0.15],
      [r, h - 0.115],
      [r, h - 0.038],
      [r - 0.04, h],
      [r - 0.14, h],
      [r - 0.16, h - 0.016],
      [0, h - 0.016],
    ]);
  }
  turn(
    [
      [2.74, -0.217],
      [2.74, -0.272],
    ],
    "#10141d",
  );
  turn(
    [
      [2.73, -0.35],
      [2.73, -0.375],
    ],
    "#ff9849",
  );
  turn(
    [
      [2.62, -0.153],
      [2.62, -0.196],
    ],
    "#58dfff",
  );
  turn(
    [
      [1.68, 0.085],
      [1.55, 0.086],
    ],
    "#142433",
  );
  turn(
    [
      [1.47, 0.086],
      [1.43, 0.086],
    ],
    "#ffa556",
  );
  turn(
    [
      [1.11, 0.17],
      [0, 0.17],
    ],
    "#04151d",
  );
}
