import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AGENTS, AGENT_META, getAgentColor } from "../../constants";

/**
 * Multi-agent network.
 *
 *  centre   Supervisor Core (faceted gold, counter-rotating wire shell, two orbit rings)
 *  nodes    the ten specialists, placed on a gently undulating orbit in pipeline order
 *  spokes   supervisor -> agent (task dispatch)
 *  loop     agent -> next agent (context hand-off)
 *  pulses   a dispatch pulse leaves the core for agent i while agent i-1 hands its
 *           result to agent i. Receiving nodes glow. The cycle repeats, so the motion
 *           describes the actual orchestration order rather than decoration.
 *
 * Everything animates inside one useFrame; no per-frame allocation. Pulses are two
 * InstancedMeshes, lines are two LineSegments with shared buffers, particles are one Points.
 */

const N = AGENTS.length;
const CYCLE = N * 1.0 + 3.2;
const BASE = AGENTS.map((_, i) => {
  const a = (i / N) * Math.PI * 2 - Math.PI / 2;
  const r = 2.75 + 0.42 * Math.sin(a * 3 + 0.6);
  return new THREE.Vector3(Math.cos(a) * r, Math.sin(a * 2 + 0.5) * 0.8, Math.sin(a) * r * 0.82);
});

const PALETTE = {
  dark: { gold: "#D4B36B", core: "#E9D3A0", line: "#D4B36B", dim: "#6B6556", particle: "#D4B36B", env: 0.55, blend: THREE.AdditiveBlending, partOpacity: 0.8, lineBase: 0.26 },
  light: { gold: "#96702D", core: "#B08A42", line: "#7A5C25", dim: "#A39A86", particle: "#8A6528", env: 0.95, blend: THREE.NormalBlending, partOpacity: 0.55, lineBase: 0.34 },
};

const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _o = new THREE.Object3D();

let glowTex;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.22, "rgba(255,255,255,0.4)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

const Label = React.forwardRef(function Label({ meta, offset = 0.6 }, ref) {
  return (
    <Html position={[0, offset, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <div className="net-label" role="status" ref={ref}>
        <span className="net-label-tag">{meta.tag} · {meta.category}</span>
        <strong className="net-label-name">{meta.name}</strong>
        <span className="net-label-desc">{meta.catchphrase}</span>
      </div>
    </Html>
  );
});

function Network({ dark, selectedKeys, focusedKey, onSelectAgent, onHoverAgent, scrollProgressRef, reducedMotion, mode }) {
  const p = dark ? PALETTE.dark : PALETTE.light;
  const { gl, scene, size, camera, pointer } = useThree();
  const rig = useRef();
  const coreGroup = useRef();
  const coreWire = useRef();
  const ringA = useRef();
  const ringB = useRef();
  const coreGlow = useRef();
  const reg = useRef(Array.from({ length: N }, () => ({})));
  const spokePulse = useRef();
  const handPulse = useRef();
  const spokes = useRef();
  const loop = useRef();
  const focusLines = useRef();
  const pts = useRef();
  const labelRef = useRef(null);
  const ndcX = useRef(new Float32Array(N));
  const state = useRef({ spin: 0, px: 0, py: 0, active: false, speed: 1, camZ: 11.6 });

  const enabled = useMemo(() => AGENTS.map((a) => !selectedKeys || selectedKeys.includes(a.key)), [selectedKeys]);
  const focusIndex = focusedKey && focusedKey !== "supervisor" ? AGENTS.findIndex((a) => a.key === focusedKey) : -1;
  const focusCore = focusedKey === "supervisor";
  const agentColors = useMemo(() => AGENTS.map((a) => new THREE.Color(getAgentColor(a.key, dark)).lerp(new THREE.Color(p.gold), 0.6)), [dark, p.gold]);

  // Image-based lighting generated procedurally (no network request) so the metal reads as metal.
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const rt = pm.fromScene(env, 0.04);
    scene.environment = rt.texture;
    return () => { scene.environment = null; rt.dispose(); pm.dispose(); env.dispose?.(); };
  }, [gl, scene]);
  useEffect(() => { scene.environmentIntensity = p.env; }, [scene, p.env]);

  // Track whether the pointer is actually over the canvas so idle state never "attracts" nodes.
  useEffect(() => {
    const el = gl.domElement;
    const move = () => { state.current.active = true; };
    const leave = () => { state.current.active = false; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, [gl]);

  const lineGeo = useMemo(() => {
    const mk = (segments) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segments * 6), 3));
      return g;
    };
    return { spokes: mk(N), loop: mk(N), focus: mk(N) };
  }, []);
  useEffect(() => () => { lineGeo.spokes.dispose(); lineGeo.loop.dispose(); lineGeo.focus.dispose(); }, [lineGeo]);

  const particles = useMemo(() => {
    const count = 260;
    const base = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = 3.4 + Math.random() * 4.2;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      base[i * 3] = r * Math.sin(ph) * Math.cos(th);
      base[i * 3 + 1] = (r * Math.cos(ph)) * 0.55;
      base[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      phase[i] = Math.random() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
    return { geo, base, phase, count };
  }, []);
  useEffect(() => () => particles.geo.dispose(), [particles]);

  const hover = (key) => (e) => {
    e.stopPropagation();
    onHoverAgent?.(key);
    document.body.style.cursor = "pointer";
  };
  const unhover = () => { onHoverAgent?.(null); document.body.style.cursor = "auto"; };

  useFrame((_, dt) => {
    const s = state.current;
    const t = reducedMotion ? 5.5 : performance.now() / 1000;
    const k = 1 - Math.pow(0.001, dt);

    // Pointer + scroll response
    const tx = s.active ? pointer.x : 0;
    const ty = s.active ? pointer.y : 0;
    s.px += (tx - s.px) * k * 0.7;
    s.py += (ty - s.py) * k * 0.7;
    s.speed += ((focusedKey ? 0.18 : 1) - s.speed) * k * 0.8;
    if (!reducedMotion) s.spin += dt * 0.085 * s.speed;
    const sp = scrollProgressRef?.current || 0;
    // Fit the whole network (radius ~3.4) inside whatever canvas we are given.
    const aspect = size.width / Math.max(size.height, 1);
    const fitZ = Math.max(8.2, 4.3 / (0.344 * aspect));
    s.camZ += (fitZ + sp * 1.4 - s.camZ) * k * 0.5;
    camera.position.z = s.camZ;
    camera.position.y = 0.5 + sp * 0.5;
    camera.lookAt(0, 0, 0);

    const r = rig.current;
    if (!r) return;
    r.rotation.y = s.spin + s.px * 0.42;
    r.rotation.x = 0.26 + sp * 0.3 - s.py * 0.2;
    r.updateMatrixWorld();

    // Orchestration timeline
    const ct = t % CYCLE;
    let bump = 0;

    for (let i = 0; i < N; i++) {
      const node = reg.current[i];
      if (!node.group) continue;
      const b = BASE[i];
      node.group.position.set(b.x, b.y + Math.sin(t * 0.7 + i * 1.3) * 0.09, b.z);
      node.mesh.rotation.set(t * 0.3 + i, t * 0.45 + i * 0.7, 0);

      const local = ct - i;
      let act = 0;
      if (enabled[i]) {
        if (local >= 0 && local < 1) act = ease(local);
        else if (local >= 1 && local < 2.4) act = 1 - (local - 1) / 1.4;
        if (local >= 0 && local < 1) bump = Math.max(bump, Math.exp(-local * 5));
      }

      // Proximity to pointer (screen space) and hover focus
      _v.copy(node.group.position).applyMatrix4(r.matrixWorld).project(camera);
      ndcX.current[i] = _v.x;
      const d2 = (_v.x - pointer.x) ** 2 + (_v.y - pointer.y) ** 2;
      const prox = s.active ? Math.exp(-d2 * 14) * 0.35 : 0;
      const focused = i === focusIndex;
      const target = (focused ? 1.55 : 1 + prox) * (enabled[i] ? 1 : 0.8);
      const cur = node.mesh.scale.x;
      node.mesh.scale.setScalar(cur + (target - cur) * k);

      node.mat.emissiveIntensity = 0.12 + act * 1.5 + (focused ? 0.9 : 0) + prox * 1.2;
      node.mat.opacity = enabled[i] ? 1 : 0.35;
      const g = 0.35 + act * 0.9 + (focused ? 0.7 : 0) + prox * 0.8;
      node.glow.scale.setScalar(g * 1.15);
      node.glow.material.opacity = (enabled[i] ? 0.5 : 0.1) * Math.min(1, 0.35 + act + (focused ? 1 : 0));

      // Spoke pulse (core -> node i) and hand-off pulse (node i-1 -> node i)
      const out = (ct - i) / 1.0;
      if (enabled[i] && out > 0 && out < 1) {
        _o.position.copy(_a.set(0, 0, 0)).lerp(node.group.position, ease(out));
        _o.scale.setScalar(1);
      } else { _o.position.set(0, 0, 0); _o.scale.setScalar(0); }
      _o.updateMatrix();
      spokePulse.current.setMatrixAt(i, _o.matrix);

      const prev = reg.current[(i + N - 1) % N].group;
      const hv = (ct - i) / 1.0;
      if (enabled[i] && i > 0 && prev && hv > 0 && hv < 1) {
        _o.position.copy(_b.copy(prev.position)).lerp(node.group.position, ease(hv));
        _o.scale.setScalar(0.8);
      } else { _o.position.set(0, 0, 0); _o.scale.setScalar(0); }
      _o.updateMatrix();
      handPulse.current.setMatrixAt(i, _o.matrix);
    }
    spokePulse.current.instanceMatrix.needsUpdate = true;
    handPulse.current.instanceMatrix.needsUpdate = true;

    // Lines follow the moving nodes
    const sp3 = lineGeo.spokes.attributes.position.array;
    const lp3 = lineGeo.loop.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const a = reg.current[i].group.position;
      const n = reg.current[(i + 1) % N].group.position;
      sp3[i * 6] = 0; sp3[i * 6 + 1] = 0; sp3[i * 6 + 2] = 0;
      sp3[i * 6 + 3] = a.x; sp3[i * 6 + 4] = a.y; sp3[i * 6 + 5] = a.z;
      lp3[i * 6] = a.x; lp3[i * 6 + 1] = a.y; lp3[i * 6 + 2] = a.z;
      lp3[i * 6 + 3] = n.x; lp3[i * 6 + 4] = n.y; lp3[i * 6 + 5] = n.z;
    }
    lineGeo.spokes.attributes.position.needsUpdate = true;
    lineGeo.loop.attributes.position.needsUpdate = true;

    // Keep the floating label fully inside the canvas
    if (labelRef.current && focusIndex >= 0) {
      const x = ((ndcX.current[focusIndex] + 1) / 2) * size.width;
      const half = labelRef.current.offsetWidth / 2 || 120;
      const shift = Math.min(0, size.width - 10 - (x + half)) + Math.max(0, 10 - (x - half));
      labelRef.current.style.left = `${shift.toFixed(1)}px`;
    }

    // Focus lines: the hovered agent's spoke and its two hand-off links (or all spokes for the core)
    const fp = lineGeo.focus.attributes.position.array;
    let segs = 0;
    const put = (ax, ay, az, bx, by, bz) => {
      const o = segs * 6;
      fp[o] = ax; fp[o + 1] = ay; fp[o + 2] = az; fp[o + 3] = bx; fp[o + 4] = by; fp[o + 5] = bz; segs++;
    };
    if (focusCore) {
      for (let i = 0; i < N; i++) { const a = reg.current[i].group.position; put(0, 0, 0, a.x, a.y, a.z); }
    } else if (focusIndex >= 0) {
      const a = reg.current[focusIndex].group.position;
      const pv = reg.current[(focusIndex + N - 1) % N].group.position;
      const nx = reg.current[(focusIndex + 1) % N].group.position;
      put(0, 0, 0, a.x, a.y, a.z);
      put(pv.x, pv.y, pv.z, a.x, a.y, a.z);
      put(a.x, a.y, a.z, nx.x, nx.y, nx.z);
    }
    lineGeo.focus.setDrawRange(0, segs * 2);
    lineGeo.focus.attributes.position.needsUpdate = true;
    const hasFocus = segs > 0;
    const fm = focusLines.current.material;
    fm.opacity += ((hasFocus ? 0.95 : 0) - fm.opacity) * k;
    spokes.current.material.opacity += ((hasFocus ? p.lineBase * 0.45 : p.lineBase) - spokes.current.material.opacity) * k;
    loop.current.material.opacity += ((hasFocus ? 0.08 : p.lineBase * 0.55) - loop.current.material.opacity) * k;

    // Supervisor core
    coreGroup.current.rotation.y = t * 0.25;
    coreGroup.current.rotation.x = Math.sin(t * 0.3) * 0.15;
    coreWire.current.rotation.y = -t * 0.18;
    coreWire.current.rotation.z = t * 0.1;
    ringA.current.rotation.set(1.2, t * 0.22, 0);
    ringB.current.rotation.set(0.4, -t * 0.15, 0.8);
    const cs = 1 + Math.sin(t * 1.6) * 0.025 + bump * 0.08 + (focusCore ? 0.12 : 0);
    coreGroup.current.scale.setScalar(cs);
    coreGlow.current.scale.setScalar(2.4 + bump * 0.9 + (focusCore ? 0.8 : 0));

    // Particles: slow orbit + individual vertical drift
    const pp = pts.current;
    pp.rotation.y = -s.spin * 0.6 + s.px * 0.12;
    pp.rotation.x = 0.1 - s.py * 0.08;
    if (!reducedMotion) {
      const arr = particles.geo.attributes.position.array;
      for (let i = 0; i < particles.count; i++) {
        arr[i * 3 + 1] = particles.base[i * 3 + 1] + Math.sin(t * 0.35 + particles.phase[i]) * 0.14;
      }
      particles.geo.attributes.position.needsUpdate = true;
    }
  });

  const supMeta = AGENT_META.supervisor;
  return (
    <>
      <ambientLight intensity={dark ? 0.25 : 0.5} />
      <directionalLight position={[4, 5, 6]} intensity={dark ? 1.0 : 1.1} color={dark ? "#fff3d6" : "#ffffff"} />
      <pointLight position={[0, 0, 0]} intensity={dark ? 14 : 6} distance={9} color={p.gold} />
      <directionalLight position={[-5, -2, -4]} intensity={dark ? 0.5 : 0.25} color="#9db4d0" />

      <points ref={pts} geometry={particles.geo}>
        <pointsMaterial map={glowTexture()} color={p.particle} size={dark ? 0.085 : 0.075} sizeAttenuation transparent opacity={p.partOpacity} depthWrite={false} blending={p.blend} />
      </points>

      <group ref={rig}>
        {/* Supervisor core */}
        <group
          onPointerOver={hover("supervisor")}
          onPointerOut={unhover}
          onClick={(e) => { e.stopPropagation(); onSelectAgent?.("supervisor"); }}
        >
          <mesh visible={false}><sphereGeometry args={[0.95, 12, 12]} /><meshBasicMaterial /></mesh>
          <group ref={coreGroup}>
            <mesh>
              <icosahedronGeometry args={[0.46, 1]} />
              <meshStandardMaterial color={p.core} metalness={1} roughness={0.22} flatShading emissive={p.gold} emissiveIntensity={dark ? 0.35 : 0.12} />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.2, 0]} />
              <meshBasicMaterial color={dark ? "#FFF4D6" : "#FFF4D6"} toneMapped={false} />
            </mesh>
          </group>
          <mesh ref={coreWire}>
            <icosahedronGeometry args={[0.78, 1]} />
            <meshBasicMaterial color={p.line} wireframe transparent opacity={dark ? 0.35 : 0.5} />
          </mesh>
          <mesh ref={ringA}>
            <torusGeometry args={[1.05, 0.006, 8, 120]} />
            <meshBasicMaterial color={p.gold} transparent opacity={0.65} />
          </mesh>
          <mesh ref={ringB}>
            <torusGeometry args={[1.28, 0.004, 8, 120]} />
            <meshBasicMaterial color={p.gold} transparent opacity={0.4} />
          </mesh>
          <sprite ref={coreGlow} scale={[2.4, 2.4, 1]}>
            <spriteMaterial map={glowTexture()} color={p.gold} transparent opacity={dark ? 0.55 : 0.35} depthWrite={false} blending={p.blend} />
          </sprite>
          {focusCore && mode === "hero" && <Label meta={supMeta} offset={1.25} />}
        </group>

        {/* Connections */}
        <lineSegments ref={spokes} geometry={lineGeo.spokes}>
          <lineBasicMaterial color={p.line} transparent opacity={p.lineBase} depthWrite={false} />
        </lineSegments>
        <lineSegments ref={loop} geometry={lineGeo.loop}>
          <lineBasicMaterial color={p.line} transparent opacity={p.lineBase * 0.55} depthWrite={false} />
        </lineSegments>
        <lineSegments ref={focusLines} geometry={lineGeo.focus} frustumCulled={false}>
          <lineBasicMaterial color={dark ? "#F1DDA8" : "#6E4F18"} transparent opacity={0} depthWrite={false} />
        </lineSegments>

        {/* Orchestration pulses */}
        <instancedMesh ref={spokePulse} args={[undefined, undefined, N]} frustumCulled={false}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshBasicMaterial color={dark ? "#FFF0C4" : "#6E4F18"} toneMapped={false} />
        </instancedMesh>
        <instancedMesh ref={handPulse} args={[undefined, undefined, N]} frustumCulled={false}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshBasicMaterial color={p.gold} toneMapped={false} />
        </instancedMesh>

        {/* Specialist agents */}
        {AGENTS.map((agent, i) => (
          <group key={agent.key} ref={(el) => { reg.current[i].group = el; }} position={BASE[i].toArray()}>
            <mesh visible={false}
              onPointerOver={hover(agent.key)}
              onPointerOut={unhover}
              onClick={(e) => { e.stopPropagation(); onSelectAgent?.(agent.key); }}>
              <sphereGeometry args={[0.5, 12, 12]} />
              <meshBasicMaterial />
            </mesh>
            <mesh ref={(el) => { reg.current[i].mesh = el; }}>
              <icosahedronGeometry args={[0.2, 1]} />
              <meshStandardMaterial ref={(el) => { reg.current[i].mat = el; }} color={agentColors[i]} metalness={0.95} roughness={0.28} flatShading transparent emissive={agentColors[i]} emissiveIntensity={0.12} />
            </mesh>
            <sprite ref={(el) => { reg.current[i].glow = el; }} scale={[0.5, 0.5, 1]}>
              <spriteMaterial map={glowTexture()} color={agentColors[i]} transparent opacity={0.3} depthWrite={false} blending={p.blend} />
            </sprite>
            {focusIndex === i && mode === "hero" && <Label ref={labelRef} meta={agent} offset={0.62} />}
          </group>
        ))}
      </group>
    </>
  );
}

export default function SwarmScene3D({ dark, selectedKeys, focusedKey, onSelectAgent, onHoverAgent, scrollProgressRef, reducedMotion, active, mode = "hero" }) {
  return (
    <Canvas
      camera={{ position: [0, 0.5, 11.6], fov: 38 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={!active ? "never" : reducedMotion ? "demand" : "always"}
      onPointerMissed={() => onHoverAgent?.(null)}
      style={{ background: "transparent" }}
    >
      <Network dark={dark} selectedKeys={selectedKeys} focusedKey={focusedKey} onSelectAgent={onSelectAgent} onHoverAgent={onHoverAgent}
        scrollProgressRef={scrollProgressRef} reducedMotion={reducedMotion} mode={mode} />
    </Canvas>
  );
}
