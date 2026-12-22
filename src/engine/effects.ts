import * as THREE from 'three';

interface ActiveTracer {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  age: number;
  maxAge: number;
}

interface ActiveSpark {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface ActiveImpact {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
}

/**
 * Lightweight 3D hit sparks, bullet tracers, and wall impact marks.
 */
export class EffectsManager {
  public readonly group = new THREE.Group();
  private tracers: ActiveTracer[] = [];
  private sparks: ActiveSpark[] = [];
  private impacts: ActiveImpact[] = [];

  private sparkGeo = new THREE.BoxGeometry(0.032, 0.032, 0.032);
  private impactGeo = new THREE.CircleGeometry(0.036, 8);

  public spawnTracer(from: THREE.Vector3, to: THREE.Vector3): void {
    const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    const mat = new THREE.LineBasicMaterial({
      color: 0xffe29a,
      transparent: true,
      opacity: 0.75,
    });
    const line = new THREE.Line(geo, mat);
    this.group.add(line);
    this.tracers.push({ line, mat, age: 0, maxAge: 0.065 });
  }

  public spawnHitSparks(point: THREE.Vector3, isHeadshot: boolean): void {
    const count = isHeadshot ? 14 : 7;
    const color = isHeadshot ? 0xffd54a : 0xff5a5f;

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : color,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.copy(point);
      mesh.scale.setScalar(isHeadshot ? 1.35 : 0.9);
      this.group.add(mesh);

      const speed = isHeadshot ? 2.5 + Math.random() * 4.5 : 1.5 + Math.random() * 2.5;
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 1.6 + 0.2,
        (Math.random() - 0.5) * 2
      )
        .normalize()
        .multiplyScalar(speed);

      this.sparks.push({
        mesh,
        mat,
        vel,
        age: 0,
        maxAge: isHeadshot ? 0.28 : 0.18,
      });
    }
  }

  public spawnWallImpact(point: THREE.Vector3, normal: THREE.Vector3): void {
    // Dark bullet hole decal slightly offset from wall surface
    const mat = new THREE.MeshBasicMaterial({
      color: 0x1a1a1d,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(this.impactGeo, mat);
    mesh.position.copy(point).addScaledVector(normal, 0.012);
    mesh.lookAt(point.clone().add(normal));
    this.group.add(mesh);
    this.impacts.push({ mesh, mat, age: 0, maxAge: 4.5 });

    // Dust sparks
    for (let i = 0; i < 4; i++) {
      const sMat = new THREE.MeshBasicMaterial({
        color: 0xd8cfc2,
        transparent: true,
        opacity: 0.85,
      });
      const sMesh = new THREE.Mesh(this.sparkGeo, sMat);
      sMesh.position.copy(point);
      sMesh.scale.setScalar(0.65);
      this.group.add(sMesh);

      const vel = normal
        .clone()
        .add(new THREE.Vector3((Math.random() - 0.5) * 1.4, Math.random() * 1.0, (Math.random() - 0.5) * 1.4))
        .normalize()
        .multiplyScalar(1.4 + Math.random() * 1.6);

      this.sparks.push({ mesh: sMesh, mat: sMat, vel, age: 0, maxAge: 0.2 });
    }
  }

  public update(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.age += dt;
      if (t.age >= t.maxAge) {
        this.group.remove(t.line);
        t.line.geometry.dispose();
        t.mat.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.mat.opacity = 0.75 * (1 - t.age / t.maxAge);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      if (s.age >= s.maxAge) {
        this.group.remove(s.mesh);
        s.mat.dispose();
        this.sparks.splice(i, 1);
      } else {
        s.vel.y -= 11.5 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        const ratio = 1 - s.age / s.maxAge;
        s.mat.opacity = ratio;
        s.mesh.scale.setScalar(Math.max(0.1, ratio));
      }
    }

    for (let i = this.impacts.length - 1; i >= 0; i--) {
      const imp = this.impacts[i];
      imp.age += dt;
      if (imp.age >= imp.maxAge) {
        this.group.remove(imp.mesh);
        imp.mat.dispose();
        this.impacts.splice(i, 1);
      } else if (imp.age > imp.maxAge - 1.0) {
        imp.mat.opacity = 0.85 * (imp.maxAge - imp.age);
      }
    }
  }

  public clear(): void {
    for (const t of this.tracers) {
      this.group.remove(t.line);
      t.line.geometry.dispose();
      t.mat.dispose();
    }
    this.tracers = [];

    for (const s of this.sparks) {
      this.group.remove(s.mesh);
      s.mat.dispose();
    }
    this.sparks = [];

    for (const imp of this.impacts) {
      this.group.remove(imp.mesh);
      imp.mat.dispose();
    }
    this.impacts = [];
  }
}
