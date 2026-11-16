import * as THREE from 'three';
import type { ChibiAvatarRig } from './baseModels';

export interface NavWaypoint {
  id: string;
  x: number;
  y: number;
  z: number;
  lookAtYaw?: number;
}

interface NavEdge {
  to: string;
  dist: number;
}

interface NavNode extends NavWaypoint {
  edges: NavEdge[];
}

export type IdleVariant = 'look_around' | 'stretch' | 'inspect_rest';

const PLOT_STEP = 2.55;
const PATH_Y = 0.044;

const GRID_XS = [-5.15, -2.55, 0.0, 2.55, 5.15] as const;
const GRID_ZS = [-5.35, -2.55, 0.0, 2.55, 5.35] as const;

const LANDMARK_IDS = ['silo', 'order_board', 'airship', 'bridge'] as const;

function buildNavigationGraph(): Map<string, NavNode> {
  const nodes = new Map<string, NavNode>();

  const ensureNode = (
    id: string,
    x: number,
    y: number,
    z: number,
    lookAtYaw?: number
  ): NavNode => {
    const existing = nodes.get(id);
    if (existing) return existing;
    const node: NavNode = { id, x, y, z, lookAtYaw, edges: [] };
    nodes.set(id, node);
    return node;
  };

  const connect = (aId: string, bId: string) => {
    const a = nodes.get(aId);
    const b = nodes.get(bId);
    if (!a || !b) return;
    const dist = Math.hypot(b.x - a.x, b.z - a.z);
    if (!a.edges.some((e) => e.to === bId)) {
      a.edges.push({ to: bId, dist });
    }
    if (!b.edges.some((e) => e.to === aId)) {
      b.edges.push({ to: aId, dist });
    }
  };

  const gridId = (ci: number, ri: number) => `g_${ci}_${ri}`;

  // 1. Base 5x5 orthogonal path intersections
  for (let ri = 0; ri < GRID_ZS.length; ri += 1) {
    for (let ci = 0; ci < GRID_XS.length; ci += 1) {
      ensureNode(gridId(ci, ri), GRID_XS[ci], PATH_Y, GRID_ZS[ri]);
    }
  }

  // 2. Vertical edges (along x = GRID_XS[ci])
  // West edge (ci = 0) contains Silo & Order Board stops; all other vertical spans connect directly
  for (let ci = 0; ci < GRID_XS.length; ci += 1) {
    for (let ri = 0; ri < GRID_ZS.length - 1; ri += 1) {
      if (ci === 0 && ri === 1) {
        // Split segment g_0_1 (-2.55) <-> g_0_2 (0.0) at Silo stop (-5.15, -2.4)
        ensureNode('silo', -5.15, PATH_Y, -2.4, -Math.PI / 2);
        connect(gridId(0, 1), 'silo');
        connect('silo', gridId(0, 2));
      } else if (ci === 0 && ri === 3) {
        // Split segment g_0_3 (2.55) <-> g_0_4 (5.35) at Order Board stop (-5.15, 3.0)
        ensureNode('order_board', -5.15, PATH_Y, 3.0, -Math.PI / 2);
        connect(gridId(0, 3), 'order_board');
        connect('order_board', gridId(0, 4));
      } else {
        connect(gridId(ci, ri), gridId(ci, ri + 1));
      }
    }
  }

  // 3. Horizontal edges (along z = GRID_ZS[ri])
  // Insert each plot's front doorstep node on the horizontal path directly south of that plot,
  // plus the Airship Dock stop on the north promenade.
  for (let ri = 0; ri < GRID_ZS.length; ri += 1) {
    const z = GRID_ZS[ri];
    for (let ci = 0; ci < GRID_XS.length - 1; ci += 1) {
      const leftId = gridId(ci, ri);
      const rightId = gridId(ci + 1, ri);

      if (ri === 0 && ci === 2) {
        // North promenade segment g_2_0 (0.0) <-> g_3_0 (2.55): insert Airship Dock stop at (0.2, -5.35)
        ensureNode('airship', 0.2, PATH_Y, -5.35, Math.PI);
        connect(leftId, 'airship');
        connect('airship', rightId);
      } else if (ri >= 1 && ri <= 4) {
        // South doorstep of plot (row = ri - 1, col = ci) sits midway between GRID_XS[ci] and GRID_XS[ci+1]
        const row = ri - 1;
        const col = ci;
        const plotIndex = row * 4 + col;
        const px = (col - 1.5) * PLOT_STEP;
        const pz = (row - 1.5) * PLOT_STEP;
        const doorId = `plot_${plotIndex}`;
        const lookYaw = Math.atan2(px - px, pz - z); // faces north toward the building (Math.PI)
        ensureNode(doorId, px, PATH_Y, z, lookYaw);
        connect(leftId, doorId);
        connect(doorId, rightId);
      } else {
        connect(leftId, rightId);
      }
    }
  }

  // 4. Bridge spur from east aisle (5.15, 2.55) onto the wooden footbridge (6.85, 2.55)
  ensureNode('bridge_ramp', 5.85, 0.14, 2.55);
  ensureNode('bridge', 6.85, 0.20, 2.55, Math.PI); // look toward rotating waterwheel
  connect(gridId(4, 3), 'bridge_ramp');
  connect('bridge_ramp', 'bridge');

  return nodes;
}

const NAV_GRAPH = buildNavigationGraph();

export function getNavNode(id: string): NavNode | undefined {
  return NAV_GRAPH.get(id);
}

/**
 * Shortest path via Dijkstra with subtle edge jitter so multiple survivors
 * naturally choose varied cobble corridors between buildings.
 */
export function findPath(
  fromId: string,
  toId: string,
  jitterSeed = 0
): NavWaypoint[] {
  const start = NAV_GRAPH.get(fromId);
  const goal = NAV_GRAPH.get(toId);
  if (!start || !goal) return [];
  if (fromId === toId) {
    return [{ id: goal.id, x: goal.x, y: goal.y, z: goal.z, lookAtYaw: goal.lookAtYaw }];
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string>();
  const visited = new Set<string>();
  const queue: string[] = [fromId];
  dist.set(fromId, 0);

  while (queue.length > 0) {
    let bestIdx = 0;
    let bestD = dist.get(queue[0]) ?? Infinity;
    for (let i = 1; i < queue.length; i += 1) {
      const d = dist.get(queue[i]) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    const currId = queue.splice(bestIdx, 1)[0];
    if (visited.has(currId)) continue;
    visited.add(currId);
    if (currId === toId) break;

    const curr = NAV_GRAPH.get(currId);
    if (!curr) continue;

    for (let i = 0; i < curr.edges.length; i += 1) {
      const edge = curr.edges[i];
      if (visited.has(edge.to)) continue;
      // Subtle deterministic jitter (up to +14%) creates natural route diversity
      const hash = Math.abs(Math.sin(jitterSeed * 13.7 + i * 7.3 + curr.x * 3.1 + curr.z * 5.7));
      const cost = edge.dist * (1 + hash * 0.14);
      const nextD = bestD + cost;
      if (nextD < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, nextD);
        prev.set(edge.to, currId);
        queue.push(edge.to);
      }
    }
  }

  if (!prev.has(toId)) return [];

  const path: NavWaypoint[] = [];
  let step: string | undefined = toId;
  while (step && step !== fromId) {
    const node = NAV_GRAPH.get(step);
    if (node) {
      path.push({
        id: node.id,
        x: node.x,
        y: node.y,
        z: node.z,
        lookAtYaw: node.lookAtYaw,
      });
    }
    step = prev.get(step);
  }
  path.reverse();
  return path;
}

export function pickNextDestination(
  currentNodeId: string,
  builtPlotIndices: number[]
): string {
  const candidates: string[] = [];

  // Weight built buildings 2x so survivors actively walk between base structures
  for (const idx of builtPlotIndices) {
    const id = `plot_${idx}`;
    if (id !== currentNodeId && NAV_GRAPH.has(id)) {
      candidates.push(id, id);
    }
  }

  for (const lm of LANDMARK_IDS) {
    if (lm !== currentNodeId) {
      candidates.push(lm);
    }
  }

  if (candidates.length === 0) return 'silo';
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function dampAngle(current: number, target: number, lambda: number, delta: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  return current + diff * (1 - Math.exp(-lambda * delta));
}

/**
 * Brisk chibi walk cycle with subtle torso swagger and vertical hop.
 */
export function applyChibiWalkPose(
  rig: ChibiAvatarRig,
  elapsed: number,
  phaseOffset: number,
  delta: number
) {
  const cycle = elapsed * 9.6 + phaseOffset;
  const stride = Math.sin(cycle);
  const hop = Math.abs(Math.sin(cycle)) * 0.042;
  const k = 14;

  rig.legL.rotation.x = THREE.MathUtils.damp(rig.legL.rotation.x, stride * 0.58, k, delta);
  rig.legR.rotation.x = THREE.MathUtils.damp(rig.legR.rotation.x, -stride * 0.58, k, delta);
  rig.legL.rotation.z = THREE.MathUtils.damp(rig.legL.rotation.z, 0, k, delta);
  rig.legR.rotation.z = THREE.MathUtils.damp(rig.legR.rotation.z, 0, k, delta);

  rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, -stride * 0.46, k, delta);
  rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, stride * 0.46, k, delta);
  rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, 0.06, k, delta);
  rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, -0.06, k, delta);

  rig.upperBody.position.y = THREE.MathUtils.damp(rig.upperBody.position.y, 0.16 + hop, k, delta);
  rig.upperBody.rotation.x = THREE.MathUtils.damp(rig.upperBody.rotation.x, 0.06, k, delta);
  rig.upperBody.rotation.z = THREE.MathUtils.damp(
    rig.upperBody.rotation.z,
    Math.cos(cycle) * 0.05,
    k,
    delta
  );

  rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, 0.03, k, delta);
  rig.headGroup.rotation.y = THREE.MathUtils.damp(
    rig.headGroup.rotation.y,
    Math.sin(elapsed * 1.4 + phaseOffset) * 0.16,
    8,
    delta
  );
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, k, delta);
}

/**
 * Rich expressive idle animations (looking around, stretching, relaxed breathing/resting).
 */
export function applyChibiIdlePose(
  rig: ChibiAvatarRig,
  variant: IdleVariant,
  idleElapsed: number,
  idleDuration: number,
  phaseOffset: number,
  delta: number
) {
  const k = 8.5;
  const breath = Math.sin(idleElapsed * 2.4 + phaseOffset);

  // Relax legs into standing stance with subtle weight shift
  const shift = variant === 'inspect_rest' ? Math.sin(idleElapsed * 1.3 + phaseOffset) * 0.05 : 0;
  rig.legL.rotation.x = THREE.MathUtils.damp(rig.legL.rotation.x, shift, k, delta);
  rig.legR.rotation.x = THREE.MathUtils.damp(rig.legR.rotation.x, -shift, k, delta);
  rig.legL.rotation.z = THREE.MathUtils.damp(rig.legL.rotation.z, 0.03, k, delta);
  rig.legR.rotation.z = THREE.MathUtils.damp(rig.legR.rotation.z, -0.03, k, delta);

  if (variant === 'stretch') {
    // Smooth rise -> hold -> lower envelope across the idle window
    const norm = THREE.MathUtils.clamp(idleElapsed / Math.max(0.5, idleDuration), 0, 1);
    const stretchEnv = Math.sin(norm * Math.PI);
    const armRaiseX = -2.35 * stretchEnv + breath * 0.04;
    const armOutZ = 0.28 * stretchEnv + 0.06;

    rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, armRaiseX, k, delta);
    rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, armRaiseX, k, delta);
    rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, armOutZ, k, delta);
    rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, -armOutZ, k, delta);

    rig.upperBody.position.y = THREE.MathUtils.damp(
      rig.upperBody.position.y,
      0.16 + 0.028 * stretchEnv + breath * 0.008,
      k,
      delta
    );
    rig.upperBody.rotation.x = THREE.MathUtils.damp(
      rig.upperBody.rotation.x,
      -0.16 * stretchEnv,
      k,
      delta
    );
    rig.upperBody.rotation.z = THREE.MathUtils.damp(rig.upperBody.rotation.z, 0, k, delta);

    rig.headGroup.rotation.x = THREE.MathUtils.damp(
      rig.headGroup.rotation.x,
      -0.22 * stretchEnv,
      k,
      delta
    );
    rig.headGroup.rotation.y = THREE.MathUtils.damp(
      rig.headGroup.rotation.y,
      Math.sin(idleElapsed * 1.4) * 0.14,
      k,
      delta
    );
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, k, delta);
    return;
  }

  if (variant === 'look_around') {
    // Smoothly glance left, pause, glance right with curious head tilt
    const scan = Math.sin(idleElapsed * 1.45 + phaseOffset);
    const headYaw = THREE.MathUtils.clamp(scan * 0.72, -0.62, 0.62);
    const headTilt = Math.sin(idleElapsed * 0.9 + phaseOffset) * 0.1;

    rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, breath * 0.08, k, delta);
    rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, -breath * 0.08, k, delta);
    rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, 0.08, k, delta);
    rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, -0.08, k, delta);

    rig.upperBody.position.y = THREE.MathUtils.damp(
      rig.upperBody.position.y,
      0.16 + breath * 0.009,
      k,
      delta
    );
    rig.upperBody.rotation.x = THREE.MathUtils.damp(rig.upperBody.rotation.x, 0, k, delta);
    rig.upperBody.rotation.z = THREE.MathUtils.damp(
      rig.upperBody.rotation.z,
      headYaw * 0.06,
      k,
      delta
    );

    rig.headGroup.rotation.x = THREE.MathUtils.damp(
      rig.headGroup.rotation.x,
      Math.sin(idleElapsed * 2.1) * 0.07,
      k,
      delta
    );
    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headYaw, 6.5, delta);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headTilt, 6.5, delta);
    return;
  }

  // 'inspect_rest': relaxed breathing, gentle torso sway & occasional friendly nod
  const sway = Math.sin(idleElapsed * 1.3 + phaseOffset);
  rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, -0.14 + breath * 0.05, k, delta);
  rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, -0.14 - breath * 0.05, k, delta);
  rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, 0.2, k, delta);
  rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, -0.2, k, delta);

  rig.upperBody.position.y = THREE.MathUtils.damp(
    rig.upperBody.position.y,
    0.16 + breath * 0.011,
    k,
    delta
  );
  rig.upperBody.rotation.x = THREE.MathUtils.damp(rig.upperBody.rotation.x, 0.03, k, delta);
  rig.upperBody.rotation.z = THREE.MathUtils.damp(rig.upperBody.rotation.z, sway * 0.045, k, delta);

  rig.headGroup.rotation.x = THREE.MathUtils.damp(
    rig.headGroup.rotation.x,
    Math.sin(idleElapsed * 2.8) * 0.08,
    k,
    delta
  );
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, sway * 0.25, k, delta);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, -sway * 0.05, k, delta);
}

/**
 * Active work tending pose for survivors assigned to an actively producing building.
 */
export function applyChibiWorkPose(
  rig: ChibiAvatarRig,
  elapsed: number,
  phaseOffset: number,
  delta: number
) {
  const k = 12;
  const workWave = Math.sin(elapsed * 4.8 + phaseOffset);
  rig.legL.rotation.x = THREE.MathUtils.damp(rig.legL.rotation.x, 0.06, k, delta);
  rig.legR.rotation.x = THREE.MathUtils.damp(rig.legR.rotation.x, -0.06, k, delta);
  rig.legL.rotation.z = THREE.MathUtils.damp(rig.legL.rotation.z, 0, k, delta);
  rig.legR.rotation.z = THREE.MathUtils.damp(rig.legR.rotation.z, 0, k, delta);

  rig.armL.rotation.x = THREE.MathUtils.damp(rig.armL.rotation.x, -0.25 + workWave * 0.16, k, delta);
  rig.armR.rotation.x = THREE.MathUtils.damp(rig.armR.rotation.x, -0.52 - workWave * 0.36, k, delta);
  rig.armL.rotation.z = THREE.MathUtils.damp(rig.armL.rotation.z, 0.05, k, delta);
  rig.armR.rotation.z = THREE.MathUtils.damp(rig.armR.rotation.z, -0.05, k, delta);

  rig.upperBody.position.y = THREE.MathUtils.damp(
    rig.upperBody.position.y,
    0.16 + Math.abs(workWave) * 0.018,
    k,
    delta
  );
  rig.upperBody.rotation.x = THREE.MathUtils.damp(rig.upperBody.rotation.x, 0.1, k, delta);
  rig.upperBody.rotation.z = THREE.MathUtils.damp(rig.upperBody.rotation.z, 0, k, delta);

  rig.headGroup.rotation.x = THREE.MathUtils.damp(
    rig.headGroup.rotation.x,
    0.12 + workWave * 0.05,
    k,
    delta
  );
  rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, 0, k, delta);
  rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, k, delta);
}
