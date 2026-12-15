import * as THREE from "three";

const geometryCache = new Map();
const accentCache = new Map();
const sharedMaterialCache = new Map();
const enemyTemplateCache = new Map();
let surfaceTexture;

function cached(key, create) {
  if (!geometryCache.has(key)) geometryCache.set(key, create());
  return geometryCache.get(key);
}

function armorBox(width, height, depth, bevel = 0.04) {
  const radius = Math.max(0.008, Math.min(bevel, width * 0.42, height * 0.42));
  const edge = radius * 0.3;
  const key = `plate:${width}:${height}:${depth}:${radius}`;
  return cached(key, () => {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2 + radius, -height / 2);
    shape.lineTo(width / 2 - radius, -height / 2);
    shape.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius);
    shape.lineTo(width / 2, height / 2 - radius);
    shape.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2);
    shape.lineTo(-width / 2 + radius, height / 2);
    shape.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius);
    shape.lineTo(-width / 2, -height / 2 + radius);
    shape.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: edge,
      bevelThickness: edge,
      curveSegments: 2,
    });
    geometry.translate(0, 0, -depth / 2 - edge);
    return geometry;
  });
}

function cylinder(top, bottom, height, segments = 8) {
  const key = `cylinder:${top}:${bottom}:${height}:${segments}`;
  return cached(key, () => new THREE.CylinderGeometry(top, bottom, height, segments));
}

function icosahedron(radius, detail = 0) {
  const key = `icosahedron:${radius}:${detail}`;
  return cached(key, () => new THREE.IcosahedronGeometry(radius, detail));
}

function dodecahedron(radius, detail = 0) {
  const key = `dodecahedron:${radius}:${detail}`;
  return cached(key, () => new THREE.DodecahedronGeometry(radius, detail));
}

function octahedron(radius, detail = 0) {
  const key = `octahedron:${radius}:${detail}`;
  return cached(key, () => new THREE.OctahedronGeometry(radius, detail));
}

function accentMaterial(color) {
  if (!accentCache.has(color)) {
    accentCache.set(color, new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.25,
      metalness: 0.48,
      roughness: 0.26,
    }));
  }
  return accentCache.get(color);
}

function sharedMaterial(key, create) {
  if (!sharedMaterialCache.has(key)) sharedMaterialCache.set(key, create());
  return sharedMaterialCache.get(key);
}

function getSurfaceTexture() {
  if (surfaceTexture) return surfaceTexture;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const image = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const noise = 168 + ((x * 37 + y * 71 + x * y * 13) % 72);
      const index = (y * canvas.width + x) * 4;
      image.data[index] = noise;
      image.data[index + 1] = noise;
      image.data[index + 2] = noise;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  context.strokeStyle = "rgba(255,255,255,0.28)";
  context.lineWidth = 1;
  for (let scratch = 0; scratch < 24; scratch += 1) {
    const x = (scratch * 47 + 13) % canvas.width;
    const y = (scratch * 29 + 7) % canvas.height;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 2 + (scratch % 9), y + (scratch % 3));
    context.stroke();
  }
  surfaceTexture = new THREE.CanvasTexture(canvas);
  surfaceTexture.wrapS = THREE.RepeatWrapping;
  surfaceTexture.wrapT = THREE.RepeatWrapping;
  surfaceTexture.repeat.set(2, 2);
  return surfaceTexture;
}

function materials(color, accent = 0x6cf3dc, uniqueAccent = false) {
  const accentMat = uniqueAccent
    ? new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.25, metalness: 0.48, roughness: 0.26 })
    : accentMaterial(accent);
  const surface = getSurfaceTexture();
  return {
    armor: new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.14,
      metalness: 0.72,
      roughness: 0.34,
      roughnessMap: surface,
      bumpMap: surface,
      bumpScale: 0.012,
    }),
    fabric: sharedMaterial("fabric", () => new THREE.MeshStandardMaterial({
      color: 0x18202b,
      roughness: 0.88,
      metalness: 0.08,
      roughnessMap: surface,
      bumpMap: surface,
      bumpScale: 0.018,
    })),
    trim: sharedMaterial("trim", () => new THREE.MeshStandardMaterial({ color: 0x687a89, metalness: 0.82, roughness: 0.28 })),
    dark: sharedMaterial("dark", () => new THREE.MeshStandardMaterial({ color: 0x101822, metalness: 0.7, roughness: 0.4 })),
    accent: accentMat,
    visor: uniqueAccent
      ? new THREE.MeshStandardMaterial({ color: 0x07121a, emissive: accent, emissiveIntensity: 0.42, metalness: 0.86, roughness: 0.16 })
      : sharedMaterial(`visor:${accent}`, () => new THREE.MeshStandardMaterial({
        color: 0x07121a,
        emissive: accent,
        emissiveIntensity: 0.42,
        metalness: 0.86,
        roughness: 0.16,
      })),
  };
}

function addMesh(parent, geometry, material, position, scale, rotation) {
  const mesh = new THREE.Mesh(geometry, material);
  if (position) mesh.position.set(position[0], position[1], position[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

function addRod(parent, start, end, radius, material) {
  const from = new THREE.Vector3(...start);
  const to = new THREE.Vector3(...end);
  const direction = to.clone().sub(from);
  const mesh = new THREE.Mesh(cylinder(radius * 0.78, radius, direction.length(), 8), material);
  mesh.position.copy(from).add(to).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  parent.add(mesh);
  return mesh;
}

function mergeStaticMeshes(parent, preservedChildren = []) {
  const preserved = new Set(preservedChildren);
  const batches = new Map();
  const identity = new THREE.Matrix4();

  function collect(node, parentMatrix) {
    for (const child of node.children) {
      child.updateMatrix();
      const matrix = parentMatrix.clone().multiply(child.matrix);
      if (preserved.has(child)) continue;
      if (child.isMesh) {
        const material = child.material;
        const geometry = child.geometry.clone().applyMatrix4(matrix);
        const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
        if (nonIndexed !== geometry) geometry.dispose();
        if (!batches.has(material)) batches.set(material, []);
        batches.get(material).push(nonIndexed);
      } else {
        collect(child, matrix);
      }
    }
  }

  collect(parent, identity);
  for (const child of [...parent.children]) {
    if (!preserved.has(child)) parent.remove(child);
  }

  for (const [material, geometries] of batches) {
    const attributes = Object.keys(geometries[0].attributes);
    const merged = new THREE.BufferGeometry();
    for (const name of attributes) {
      const itemSize = geometries[0].attributes[name].itemSize;
      const length = geometries.reduce((sum, geometry) => sum + geometry.attributes[name].count * itemSize, 0);
      const values = new Float32Array(length);
      let offset = 0;
      for (const geometry of geometries) {
        const attribute = geometry.attributes[name];
        values.set(attribute.array, offset);
        offset += attribute.array.length;
      }
      merged.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
    }
    geometries.forEach((geometry) => geometry.dispose());
    merged.computeBoundingSphere();
    parent.add(new THREE.Mesh(merged, material));
  }
}

function torsoGeometry() {
  return cached("torso-extrude", () => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.3, 0);
    shape.lineTo(0.31, 0);
    shape.lineTo(0.36, 0.18);
    shape.lineTo(0.46, 0.62);
    shape.lineTo(0.34, 0.77);
    shape.lineTo(-0.34, 0.77);
    shape.lineTo(-0.46, 0.62);
    shape.lineTo(-0.36, 0.18);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    });
    geometry.translate(0, 0, -0.28);
    return geometry;
  });
}

function helmetGeometry() {
  return cached("helmet-lathe", () => new THREE.LatheGeometry([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.15, 0),
    new THREE.Vector2(0.22, 0.09),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.2, 0.38),
    new THREE.Vector2(0.1, 0.44),
    new THREE.Vector2(0, 0.45),
  ], 10));
}

function createHand(parent, x, y, z, material) {
  const hand = new THREE.Group();
  hand.position.set(x, y, z);
  parent.add(hand);
  addMesh(hand, armorBox(0.13, 0.15, 0.12, 0.035), material, [0, 0, 0], [1, 1, 1]);
  for (let finger = 0; finger < 4; finger += 1) {
    const offset = (finger - 1.5) * 0.032;
    addRod(hand, [offset, -0.04, -0.01], [offset, -0.105, -0.04], 0.018, material);
  }
  addRod(hand, [0.055, 0.005, -0.01], [0.09, -0.035, -0.045], 0.02, material);
  return hand;
}

export function createWeaponModel(weaponId, accentColor) {
  const group = new THREE.Group();
  const mats = materials(0x293744, accentColor);
  const heavy = ["nova", "laser", "rocket"].includes(weaponId);
  const long = ["arc", "laser"].includes(weaponId);
  const compact = ["void", "dual"].includes(weaponId);
  const shotgun = weaponId === "shotgun";
  const dual = weaponId === "dual";
  const rocket = weaponId === "rocket";
  const receiverWidth = rocket ? 0.38 : dual ? 0.36 : heavy ? 0.3 : compact ? 0.22 : 0.25;
  const barrelLength = long ? 0.72 : rocket ? 0.42 : shotgun ? 0.4 : heavy ? 0.48 : 0.58;

  addMesh(group, armorBox(receiverWidth, 0.2, 0.47, 0.035), mats.armor, [0, 0, 0], [1, 1, 1]);
  addMesh(group, armorBox(receiverWidth * 0.88, 0.095, 0.3, 0.02), mats.trim, [0, 0.105, -0.035], [1, 1, 1]);
  addMesh(group, armorBox(0.12, 0.12, 0.25, 0.025), mats.dark, [0, 0, 0.32], [1, 1, 1]);
  addMesh(group, armorBox(0.08, 0.055, 0.35, 0.012), mats.trim, [0, 0.14, -0.13], [1, 1, 1]);
  addMesh(group, armorBox(0.1, 0.07, 0.24, 0.018), mats.accent, [0, 0.035, -0.12], [1, 1, 1]);

  const barrelCount = rocket ? 1 : heavy || shotgun || dual ? 2 : 1;
  for (let index = 0; index < barrelCount; index += 1) {
    const side = barrelCount === 1 ? 0 : (index - 0.5) * (dual ? 0.22 : 0.14);
    const barrel = addMesh(
      group,
      cylinder(0.052, heavy ? 0.078 : 0.06, barrelLength, 10),
      mats.trim,
      [side, -0.005, -0.35 - barrelLength * 0.42],
      [1, 1, 1],
      [-Math.PI / 2, 0, 0],
    );
    addMesh(
      group,
      cylinder(0.072, 0.072, 0.07, 10),
      mats.dark,
      [side, -0.005, -0.35 - barrelLength * 0.85],
      [1, 1, 1],
      [-Math.PI / 2, 0, 0],
    );
    barrel.name = "weapon-barrel";
  }

  const magazine = addMesh(group, armorBox(0.13, heavy ? 0.25 : 0.2, 0.16, 0.025), mats.armor, [0, -0.19, -0.05], [1, 1, 1]);
  magazine.rotation.x = -0.12;
  addMesh(group, armorBox(0.12, 0.17, 0.1, 0.02), mats.dark, [0, -0.15, 0.23], [1, 1, 1], [-0.25, 0, 0]);
  addMesh(group, armorBox(0.075, 0.12, 0.13, 0.018), mats.accent, [0, 0.23, -0.02], [1, 1, 1]);

  if (long) {
    addMesh(group, armorBox(0.11, 0.1, 0.31, 0.02), mats.dark, [0, 0.25, 0.15], [1, 1, 1]);
    addMesh(group, cylinder(0.085, 0.07, 0.2, 8), mats.trim, [0, 0.25, 0.15], [1, 1, 1], [-Math.PI / 2, 0, 0]);
    if (weaponId === "laser") addMesh(group, cylinder(0.095, 0.095, 0.42, 8), mats.accent, [0, 0.12, -0.12], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  } else if (rocket) {
    addMesh(group, cylinder(0.15, 0.18, 0.76, 10), mats.armor, [0, 0.04, -0.18], [1, 1, 1], [-Math.PI / 2, 0, 0]);
    addMesh(group, armorBox(0.34, 0.18, 0.22, 0.035), mats.accent, [0, 0.18, -0.1], [1, 1, 1]);
  } else if (shotgun) {
    addMesh(group, armorBox(0.16, 0.08, 0.27, 0.02), mats.dark, [0, -0.11, -0.29], [1, 1, 1]);
    addMesh(group, armorBox(0.08, 0.14, 0.16, 0.02), mats.accent, [0, 0.02, 0.16], [1, 1, 1]);
  } else if (dual) {
    for (const side of [-1, 1]) {
      addMesh(group, armorBox(0.12, 0.18, 0.17, 0.025), mats.dark, [side * 0.2, -0.16, 0.17], [1, 1, 1]);
    }
  } else if (compact) {
    addMesh(group, armorBox(0.1, 0.09, 0.2, 0.02), mats.accent, [0.16, 0.02, -0.12], [1, 1, 1]);
  } else {
    addMesh(group, armorBox(0.08, 0.09, 0.18, 0.02), mats.dark, [0, 0.21, 0.04], [1, 1, 1]);
  }

  group.userData.muzzlePosition = new THREE.Vector3(0, 0, -0.35 - barrelLength * 0.92);
  group.userData.bolt = magazine;
  group.userData.ownedMaterials = [mats.armor];
  return group;
}

export function createPlayerModel(accentColor) {
  const group = new THREE.Group();
  const mats = materials(0x273440, accentColor, true);
  const body = new THREE.Group();
  body.position.y = 1.08;
  group.add(body);

  addMesh(body, cylinder(0.31, 0.37, 0.69, 10), mats.fabric, [0, 0.34, 0], [1, 1, 0.78]);
  addMesh(body, torsoGeometry(), mats.armor, [0, -0.01, 0], [1, 1, 1]);
  addMesh(body, armorBox(0.48, 0.28, 0.09, 0.04), mats.trim, [0, 0.54, -0.3], [1, 1, 1]);
  addMesh(body, armorBox(0.34, 0.15, 0.075, 0.025), mats.armor, [0, 0.32, -0.31], [1, 1, 1]);
  addMesh(body, armorBox(0.22, 0.1, 0.07, 0.025), mats.accent, [0, 0.54, -0.36], [1, 1, 1]);
  for (let plate = 0; plate < 3; plate += 1) {
    addMesh(body, armorBox(0.3 - plate * 0.035, 0.075, 0.055, 0.018), mats.dark, [0, 0.22 - plate * 0.1, -0.29], [1, 1, 1]);
  }
  for (const side of [-1, 1]) {
    addMesh(body, icosahedron(0.26, 1), mats.armor, [side * 0.45, 0.49, -0.015], [1.18, 0.72, 0.92]);
    addMesh(body, armorBox(0.12, 0.2, 0.16, 0.035), mats.accent, [side * 0.48, 0.48, -0.13], [1, 1, 1]);
    addMesh(body, armorBox(0.12, 0.11, 0.08, 0.025), mats.trim, [side * 0.37, 0.18, -0.18], [1, 1, 1]);
  }

  addMesh(body, cylinder(0.12, 0.14, 0.15, 8), mats.dark, [0, 0.76, 0], [1, 1, 1]);
  addMesh(body, helmetGeometry(), mats.armor, [0, 0.76, 0], [1, 1, 1]);
  addMesh(body, armorBox(0.36, 0.105, 0.075, 0.035), mats.visor, [0, 0.96, -0.18], [1, 1, 1]);
  addMesh(body, armorBox(0.42, 0.06, 0.1, 0.025), mats.trim, [0, 1.04, -0.13], [1, 1, 1]);
  addMesh(body, armorBox(0.13, 0.07, 0.08, 0.018), mats.accent, [0, 0.83, -0.22], [1, 1, 1]);
  for (const side of [-1, 1]) {
    addMesh(body, cylinder(0.07, 0.07, 0.12, 8), mats.trim, [side * 0.22, 0.82, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    addMesh(body, armorBox(0.12, 0.18, 0.13, 0.025), mats.dark, [side * 0.32, 0.52, 0.28], [1, 1, 1]);
    addMesh(body, armorBox(0.09, 0.12, 0.16, 0.02), mats.accent, [side * 0.32, 0.52, 0.36], [1, 1, 1]);
  }
  addMesh(body, armorBox(0.44, 0.44, 0.23, 0.04), mats.armor, [0, 0.35, 0.37], [1, 1, 1]);
  addMesh(body, armorBox(0.28, 0.15, 0.08, 0.025), mats.trim, [0, 0.38, 0.52], [1, 1, 1]);
  addMesh(body, cylinder(0.055, 0.075, 0.32, 8), mats.accent, [0.18, 0.82, 0.34], [1, 1, 1]);
  for (let pouch = 0; pouch < 3; pouch += 1) {
    addMesh(body, armorBox(0.12, 0.12, 0.1, 0.02), mats.dark, [-0.24 + pouch * 0.24, 0.08, -0.24], [1, 1, 1]);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.2, 0.94, 0);
    group.add(leg);
    addRod(leg, [0, 0, 0], [side * 0.025, -0.37, 0.015], 0.13, mats.fabric);
    addMesh(leg, armorBox(0.25, 0.22, 0.3, 0.035), mats.armor, [side * 0.015, -0.28, -0.045], [1, 1, 1]);
    addMesh(leg, armorBox(0.2, 0.15, 0.12, 0.03), mats.trim, [side * 0.025, -0.43, -0.16], [1, 1, 1]);
    addRod(leg, [side * 0.025, -0.42, 0.015], [side * 0.035, -0.76, -0.02], 0.105, mats.fabric);
    addMesh(leg, armorBox(0.19, 0.3, 0.12, 0.03), mats.armor, [side * 0.03, -0.61, -0.11], [1, 1, 1]);
    addMesh(leg, armorBox(0.12, 0.08, 0.035, 0.012), mats.accent, [side * 0.03, -0.6, -0.18], [1, 1, 1]);
    addMesh(leg, armorBox(0.23, 0.18, 0.39, 0.045), mats.dark, [side * 0.04, -0.88, -0.105], [1, 1, 1]);
    addMesh(leg, armorBox(0.23, 0.06, 0.42, 0.018), mats.trim, [side * 0.04, -0.98, -0.105], [1, 1, 1]);
    legs.push(leg);
  }

  const arms = new THREE.Group();
  body.add(arms);
  addRod(arms, [-0.43, 0.52, 0], [-0.34, 0.2, -0.25], 0.105, mats.fabric);
  addRod(arms, [-0.34, 0.2, -0.25], [-0.05, 0.12, -0.51], 0.09, mats.fabric);
  addRod(arms, [0.43, 0.52, 0], [0.36, 0.2, -0.22], 0.105, mats.fabric);
  addRod(arms, [0.36, 0.2, -0.22], [0.28, 0.15, -0.5], 0.09, mats.fabric);
  for (const side of [-1, 1]) {
    addMesh(body, armorBox(0.21, 0.27, 0.22, 0.04), mats.armor, [side * 0.4, 0.36, -0.08], [1, 1, 1], [0, 0, side * -0.16]);
    addMesh(body, armorBox(0.18, 0.22, 0.18, 0.035), mats.trim, [side * 0.35, 0.13, -0.29], [1, 1, 1]);
  }
  createHand(arms, -0.05, 0.11, -0.51, mats.trim);
  createHand(arms, 0.28, 0.14, -0.5, mats.trim);

  const weapon = createWeaponModel("pulse", accentColor);
  weapon.position.set(0.18, 1.27, -0.25);
  group.add(weapon);
  return { group, body, legs, weapon, materials: mats };
}

function createTrooper(type, color) {
  const group = new THREE.Group();
  const accent = type === "stalker" ? 0xa184ff : type === "brute" ? 0xffaa4c : color;
  const mats = materials(color, accent);
  const scale = type === "brute" ? [1.34, 1.28, 1.22] : type === "stalker" ? [0.9, 1.12, 0.88] : [1, 1, 1];
  const rig = new THREE.Group();
  rig.name = "trooper-rig";
  rig.scale.set(...scale);
  group.add(rig);

  addMesh(rig, cylinder(0.29, 0.38, 0.55, 8), mats.fabric, [0, 1.08, 0], [1, 1, 0.82]);
  const chest = addMesh(rig, torsoGeometry(), mats.armor, [0, 0.75, 0], [0.82, 0.82, 0.82]);
  addMesh(rig, armorBox(type === "brute" ? 0.66 : 0.48, 0.27, 0.13, 0.04), mats.trim, [0, 1.35, -0.28], [1, 1, 1]);
  addMesh(rig, armorBox(0.22, 0.13, 0.08, 0.025), mats.accent, [0, 1.33, -0.36], [1, 1, 1]);
  addMesh(rig, helmetGeometry(), mats.armor, [0, 1.56, 0], [0.92, 0.92, 0.92]);
  addMesh(rig, armorBox(0.29, 0.09, 0.06, 0.025), mats.visor, [0, 1.77, -0.16], [1, 1, 1]);

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.name = side < 0 ? "trooper-leg-left" : "trooper-leg-right";
    leg.position.set(side * 0.18, 0.82, 0);
    rig.add(leg);
    addRod(leg, [0, 0, 0], [side * 0.02, -0.34, 0], 0.11, mats.fabric);
    addMesh(leg, armorBox(0.2, 0.2, 0.24, 0.035), mats.armor, [side * 0.02, -0.29, -0.04], [1, 1, 1]);
    addMesh(leg, armorBox(0.17, 0.12, 0.1, 0.025), mats.trim, [side * 0.02, -0.4, -0.12], [1, 1, 1]);
    addRod(leg, [side * 0.02, -0.4, 0], [side * 0.025, -0.72, -0.015], 0.09, mats.fabric);
    addMesh(leg, armorBox(0.18, 0.24, 0.12, 0.025), mats.armor, [side * 0.025, -0.59, -0.08], [1, 1, 1]);
    addMesh(leg, armorBox(0.19, 0.14, 0.32, 0.035), mats.dark, [side * 0.03, -0.82, -0.09], [1, 1, 1]);
    legs.push(leg);
  }
  for (const side of [-1, 1]) {
    addRod(rig, [side * 0.4, 1.38, 0], [side * 0.48, 1.1, -0.16], 0.12, mats.fabric);
    addMesh(rig, icosahedron(type === "brute" ? 0.27 : 0.19), mats.armor, [side * 0.42, 1.4, 0], [1.2, 0.8, 0.9]);
    addRod(rig, [side * 0.48, 1.1, -0.16], [side * 0.35, 1.02, -0.44], 0.09, mats.trim);
  }
  addMesh(rig, armorBox(0.32, 0.28, 0.34, 0.045), mats.armor, [0, 1.1, 0.28], [1, 1, 1]);
  addMesh(rig, armorBox(0.22, 0.12, 0.1, 0.02), mats.accent, [0, 1.1, -0.19], [1, 1, 1]);

  const weapon = createWeaponModel(type === "brute" ? "nova" : type === "stalker" ? "arc" : "pulse", accent);
  weapon.position.set(0.32, 1.05, -0.43);
  weapon.scale.setScalar(type === "brute" ? 1.28 : 0.72);
  weapon.userData = {};
  rig.add(weapon);

  if (type === "stalker") {
    for (const side of [-1, 1]) {
      addRod(rig, [side * 0.18, 1.85, 0.02], [side * 0.3, 2.08, -0.02], 0.045, mats.accent);
    }
    addMesh(rig, armorBox(0.1, 0.28, 0.15, 0.025), mats.accent, [-0.49, 0.98, -0.22], [1, 1, 1]);
  } else if (type === "brute") {
    for (const side of [-1, 1]) {
      addMesh(rig, armorBox(0.16, 0.23, 0.18, 0.03), mats.dark, [side * 0.43, 1.38, -0.12], [1, 1, 1]);
      addMesh(rig, armorBox(0.38, 0.14, 0.12, 0.025), mats.accent, [side * 0.42, 1.38, -0.2], [1, 1, 1]);
    }
  }

  group.scale.setScalar(type === "brute" ? 1.15 : 1);
  return { group, material: mats.armor, legs, rig, chest };
}

function createDrone(color) {
  const group = new THREE.Group();
  const mats = materials(color, 0x65f2d6);
  const body = new THREE.Group();
  body.name = "drone-body";
  group.add(body);
  addMesh(body, dodecahedron(0.56, 1), mats.armor, [0, 0, 0], [1.2, 0.78, 0.9]);
  addMesh(body, armorBox(0.55, 0.2, 0.38, 0.05), mats.trim, [0, 0.02, -0.08], [1, 1, 1]);
  addMesh(body, octahedron(0.2, 1), mats.accent, [0, 0.04, -0.32], [1, 1, 1]);
  addMesh(body, armorBox(0.28, 0.14, 0.18, 0.035), mats.visor, [0, 0.17, -0.38], [1, 1, 1]);

  const rotors = [];
  for (const side of [-1, 1]) {
    addRod(body, [side * 0.3, 0, 0], [side * 0.95, 0.02, 0.02], 0.1, mats.armor);
    const rotor = new THREE.Group();
    rotor.name = side < 0 ? "drone-rotor-left" : "drone-rotor-right";
    rotor.position.set(side * 1.03, 0.08, 0);
    body.add(rotor);
    addMesh(rotor, cylinder(0.12, 0.12, 0.13, 8), mats.trim, [0, 0, 0], [1, 1, 1]);
    for (let blade = 0; blade < 4; blade += 1) {
      const angle = (blade / 4) * Math.PI * 2;
      addMesh(rotor, armorBox(0.07, 0.025, 0.42, 0.01), mats.accent, [Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2], [1, 1, 1], [0, -angle, 0]);
    }
    rotors.push(rotor);
    const cannon = new THREE.Group();
    cannon.position.set(side * 0.5, -0.14, -0.2);
    body.add(cannon);
    addMesh(cannon, armorBox(0.18, 0.16, 0.28, 0.025), mats.dark, [0, 0, -0.1], [1, 1, 1]);
    addMesh(cannon, cylinder(0.045, 0.06, 0.33, 8), mats.accent, [0, 0, -0.38], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  }
  addMesh(body, armorBox(0.48, 0.15, 0.24, 0.035), mats.armor, [0, -0.44, 0.02], [1, 1, 1]);
  return { group, material: mats.armor, rotors, body };
}

function createBoss(color) {
  const group = new THREE.Group();
  const mats = materials(color, 0xffb25d);
  const torso = new THREE.Group();
  torso.name = "boss-torso";
  group.add(torso);
  addMesh(torso, armorBox(1.55, 1.25, 0.72, 0.14), mats.armor, [0, 1.75, 0], [1, 1, 1]);
  addMesh(torso, armorBox(1.12, 0.65, 0.2, 0.09), mats.trim, [0, 1.83, -0.42], [1, 1, 1]);
  addMesh(torso, icosahedron(0.42, 1), mats.accent, [0, 1.82, -0.56], [1, 1, 0.55]);
  addMesh(torso, armorBox(0.48, 0.28, 0.16, 0.05), mats.visor, [0, 2.48, -0.3], [1, 1, 1]);
  addMesh(torso, icosahedron(0.42, 1), mats.armor, [0, 2.55, 0], [1.05, 0.78, 0.86]);
  for (const side of [-1, 1]) {
    addMesh(torso, armorBox(0.68, 0.58, 0.68, 0.1), mats.armor, [side * 0.91, 2.1, 0], [1, 1, 1]);
    addMesh(torso, armorBox(0.45, 0.13, 0.12, 0.025), mats.accent, [side * 0.9, 2.1, -0.39], [1, 1, 1]);
    addRod(torso, [side * 0.91, 2.42, 0.03], [side * 1.12, 2.82, 0.02], 0.11, mats.trim);
  }

  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.name = side < 0 ? "boss-arm-left" : "boss-arm-right";
    arm.position.set(side * 1.05, 1.96, 0);
    torso.add(arm);
    addMesh(arm, armorBox(0.42, 0.65, 0.46, 0.09), mats.armor, [side * 0.12, -0.34, 0], [1, 1, 1]);
    addRod(arm, [side * 0.12, -0.54, 0], [side * 0.2, -1.02, -0.04], 0.2, mats.trim);
    addMesh(arm, armorBox(0.36, 0.38, 0.44, 0.07), mats.armor, [side * 0.2, -1.1, 0], [1, 1, 1]);
    addMesh(arm, armorBox(0.16, 0.13, 0.3, 0.03), mats.accent, [side * 0.2, -1.1, -0.25], [1, 1, 1]);
    arms.push(arm);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.name = side < 0 ? "boss-leg-left" : "boss-leg-right";
    leg.position.set(side * 0.55, 1.18, 0.02);
    group.add(leg);
    addMesh(leg, armorBox(0.5, 0.6, 0.55, 0.08), mats.armor, [side * 0.08, -0.31, 0], [1, 1, 1]);
    addRod(leg, [side * 0.08, -0.54, 0], [side * 0.1, -1.02, 0.02], 0.19, mats.trim);
    addMesh(leg, armorBox(0.43, 0.5, 0.54, 0.08), mats.armor, [side * 0.1, -1.12, 0], [1, 1, 1]);
    addMesh(leg, armorBox(0.5, 0.28, 0.8, 0.09), mats.dark, [side * 0.1, -1.42, -0.08], [1, 1, 1]);
    legs.push(leg);
  }
  return { group, material: mats.armor, arms, legs, torso };
}

export function createEnemyModel(type, color) {
  if (!enemyTemplateCache.has(type)) {
    const template = type === "spitter"
      ? createDrone(color)
      : type === "boss"
        ? createBoss(color)
        : createTrooper(type, color);
    if (type === "spitter") {
      mergeStaticMeshes(template.body, template.rotors);
      template.rotors.forEach((rotor) => mergeStaticMeshes(rotor));
    } else if (type === "boss") {
      mergeStaticMeshes(template.torso, template.arms);
      template.arms.forEach((arm) => mergeStaticMeshes(arm));
      template.legs.forEach((leg) => mergeStaticMeshes(leg));
    } else {
      mergeStaticMeshes(template.rig);
      template.legs = [];
    }
    enemyTemplateCache.set(type, template);
  }

  const template = enemyTemplateCache.get(type);
  const group = template.group.clone(true);
  const material = template.material.clone();
  group.traverse((object) => {
    if (object.isMesh && object.material === template.material) object.material = material;
  });
  const named = (name) => group.getObjectByName(name);
  return {
    group,
    material,
    legs: type === "boss" ? ["boss-leg-left", "boss-leg-right"].map(named) : [],
    rotors: type === "spitter" ? ["drone-rotor-left", "drone-rotor-right"].map(named) : [],
    arms: type === "boss" ? ["boss-arm-left", "boss-arm-right"].map(named) : [],
    rig: type === "boss" || type === "spitter" ? null : named("trooper-rig"),
    body: type === "spitter" ? named("drone-body") : null,
    torso: type === "boss" ? named("boss-torso") : null,
  };
}
