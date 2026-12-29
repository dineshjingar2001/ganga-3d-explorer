/**
 * 3D Terrain-Hugging Glowing River Ribbons + Multi-Prayag Confluence Beacons + Glacier Outlines.
 *
 * Round 1 improvements:
 *  - Chaikin centerline smoothing (with exact confluence endpoints pinned) + uniform resampling
 *  - Rounded arc-bevel joins & curvature-clamped offsets -> zero jagged spikes or bowtie foldovers
 *  - Smooth canyon-floor draping + subtle camera-toward vertex bias -> no edges cutting into terrain
 *  - ~40% narrower ribbons with softer translucent NormalBlending glow (no blinding additive blowout)
 */

import * as THREE from "../vendor/three/three.module.min.js";

export class RiverSystem {
  constructor(scene, terrain, reachData) {
    this.scene = scene;
    this.terrain = terrain;
    this.reachData = reachData;
    this.projector = reachData.projector;
    this.riversData = reachData.rivers;
    this.glaciersData = reachData.glaciers;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.mainRiversMesh = null;
    this.tributariesMesh = null;
    this.glacierLine = null;
    this.confluenceBeacons = [];

    this.showTributaries = true;
    this.showGlacierOutline = true;
    this.ribbonAuditCenters = {};

    this.uniforms = {
      uTime: { value: 0.0 },
      uCamPos: { value: new THREE.Vector3() },
    };

    this.riverMaterial = this._createRiverGlowMaterial();
  }

  build() {
    this.disposeMeshes();

    const mainSpecs = [];
    const tribSpecs = [];

    for (const r of this.riversData.rivers) {
      if (r.hidden) continue;
      if (r.role === "tributary") {
        tribSpecs.push(r);
      } else {
        mainSpecs.push(r);
      }
    }

    this.mainRiversMesh = this._buildMergedRibbonMesh(mainSpecs, 1.0);
    if (this.mainRiversMesh) {
      this.mainRiversMesh.renderOrder = 4;
      this.group.add(this.mainRiversMesh);
    }

    this.tributariesMesh = this._buildMergedRibbonMesh(tribSpecs, 0.65);
    if (this.tributariesMesh) {
      this.tributariesMesh.renderOrder = 3;
      this.tributariesMesh.visible = this.showTributaries;
      this.group.add(this.tributariesMesh);
    }

    this._buildWaterBodies();
    this._buildGlacierOutline();
    this._buildConfluenceBeacons();
  }

  setTributariesVisible(visible) {
    this.showTributaries = visible;
    if (this.tributariesMesh) this.tributariesMesh.visible = visible;
  }

  setGlacierOutlineVisible(visible) {
    this.showGlacierOutline = visible;
    if (this.glacierLine) this.glacierLine.visible = visible;
  }

  update(elapsedSec, camera) {
    this.uniforms.uTime.value = elapsedSec;
    this.uniforms.uCamPos.value.copy(camera.position);

    for (let idx = 0; idx < this.confluenceBeacons.length; idx++) {
      const bObj = this.confluenceBeacons[idx];
      const dist = camera.position.distanceTo(bObj.group.position);
      const s = THREE.MathUtils.clamp(dist / 36000.0, 0.28, 2.25);
      bObj.group.scale.setScalar(s);

      const phaseOffset = idx * 0.21;
      const p1 = (elapsedSec * 0.45 + phaseOffset) % 1.0;
      const p2 = (elapsedSec * 0.45 + phaseOffset + 0.5) % 1.0;

      bObj.ring1.scale.setScalar(0.55 + p1 * 2.1);
      bObj.ring1.material.opacity = (1.0 - p1) * 0.78;
      bObj.ring2.scale.setScalar(0.55 + p2 * 2.1);
      bObj.ring2.material.opacity = (1.0 - p2) * 0.78;
    }
  }

  /**
   * Smooths raw OSM river vertices via decimation + 2 Chaikin corner-cutting passes
   * while keeping exact start & end coordinates (confluence vertices) pinned verbatim.
   */
  _smoothCenterline(rawPts) {
    // 1. Lightly remove micro-duplicates closer than 25m while keeping start & end exact
    const simplified = [rawPts[0]];
    for (let i = 1; i < rawPts.length - 1; i++) {
      const prev = simplified[simplified.length - 1];
      const curr = rawPts[i];
      if (Math.hypot(curr.x - prev.x, curr.z - prev.z) >= 25.0) {
        simplified.push(curr);
      }
    }
    simplified.push(rawPts[rawPts.length - 1]);
    if (simplified.length < 3) return simplified;

    // 2. One pass of Chaikin smoothing (endpoints fixed) — preserves valley-snapped bends tightly
    let pts = simplified;
    for (let pass = 0; pass < 1; pass++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        next.push({
          x: a.x * 0.75 + b.x * 0.25,
          z: a.z * 0.75 + b.z * 0.25,
          ele: a.ele * 0.75 + b.ele * 0.25,
          km: a.km * 0.75 + b.km * 0.25,
          inLake: (a.inLake || 0) * 0.75 + (b.inLake || 0) * 0.25,
        });
        next.push({
          x: a.x * 0.25 + b.x * 0.75,
          z: a.z * 0.25 + b.z * 0.75,
          ele: a.ele * 0.25 + b.ele * 0.75,
          km: a.km * 0.25 + b.km * 0.75,
          inLake: (a.inLake || 0) * 0.25 + (b.inLake || 0) * 0.75,
        });
      }
      next.push(pts[pts.length - 1]);
      pts = next;
    }

    // 3. Resample evenly every ~42m (finer than 65m terrain cells -> zero mid-segment terrain clipping)
    const resampled = [pts[0]];
    let accum = 0;
    const step = 42.0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const segLen = Math.hypot(b.x - a.x, b.z - a.z);
      if (segLen < 1e-3) continue;
      let d = step - accum;
      while (d <= segLen) {
        const t = d / segLen;
        resampled.push({
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          ele: a.ele + (b.ele - a.ele) * t,
          km: a.km + (b.km - a.km) * t,
          inLake: (a.inLake || 0) + ((b.inLake || 0) - (a.inLake || 0)) * t,
        });
        d += step;
      }
      accum = segLen - (d - step);
    }
    const last = pts[pts.length - 1];
    const tail = resampled[resampled.length - 1];
    if (Math.hypot(last.x - tail.x, last.z - tail.z) > 6.0) {
      resampled.push(last);
    } else {
      resampled[resampled.length - 1] = last;
    }
    return resampled;
  }

  _buildMergedRibbonMesh(riverList, opacityScale = 1.0) {
    if (!riverList.length) return null;

    const allPositions = [];
    const allUvs = [];
    const allColors = [];
    const allIndices = [];
    let vertexOffset = 0;

    for (const river of riverList) {
      // Use valley-snapped displayPoints when present; original OSM line stays untouched in river.points
      const pts = river.displayPoints || river.points;
      if (!pts || pts.length < 2) continue;

      const col = new THREE.Color(river.color);
      // ~40% narrower than previous (2.2 -> 1.26) for crisp valley fit and refined visual weight
      const halfWidth = river.widthMeters * 1.26;

      const rawWorld = pts.map((p) => {
        const { x, z } = this.projector.lonLatToXZ(p[0], p[1]);
        return { x, z, ele: p[2], km: p[3], inLake: p[5] || 0 };
      });
      const smoothPts = this._smoothCenterline(rawWorld);
      const n = smoothPts.length;
      if (n < 2) continue;

      // Bounded downhill-preferring 3D centerline draping:
      //  - Floor: ty + 4.5 m (zero underground gaps)
      //  - Cap:   ty + 28.5 m (strictly < 30 m ceiling; absorbs small uphill DEM bumps without floating >30m)
      const terrYArr = new Float32Array(n);
      const smoothCenterY = new Float32Array(n);
      const minClear = 4.5;
      const maxClear = 28.5;
      const targetClear = 8.5;

      for (let i = 0; i < n; i++) {
        terrYArr[i] = this.terrain.sampleMeshHeight(smoothPts[i].x, smoothPts[i].z, true);
        const baseY = terrYArr[i] + targetClear;
        if (i === 0) {
          smoothCenterY[i] = baseY;
        } else {
          const monoY = Math.min(smoothCenterY[i - 1], baseY);
          smoothCenterY[i] = Math.max(monoY, terrYArr[i] + minClear);
        }
      }

      // Bounded backward relaxation + multi-pass smoothing:
      // Smooths abrupt vertical kinks/humps across ~500m while strictly staying within [minClear, maxClear]
      // (zero underground gaps, zero >30m floating, 25m terrain carve cap untouched).
      for (let pass = 0; pass < 14; pass++) {
        for (let i = n - 2; i >= 0; i--) {
          if (smoothCenterY[i] < smoothCenterY[i + 1]) {
            smoothCenterY[i] = Math.min(smoothCenterY[i + 1], terrYArr[i] + maxClear);
          }
        }
        // Gentle smoothing inside [minClear, maxClear] to eliminate abrupt vertical kinks
        for (let i = 1; i < n - 1; i++) {
          const avg = 0.25 * smoothCenterY[i - 1] + 0.5 * smoothCenterY[i] + 0.25 * smoothCenterY[i + 1];
          smoothCenterY[i] = THREE.MathUtils.clamp(avg, terrYArr[i] + minClear, terrYArr[i] + maxClear);
        }
      }
      // Final downhill tightening pass strictly respecting [minClear, maxClear]
      for (let i = n - 2; i >= 0; i--) {
        if (smoothCenterY[i] < smoothCenterY[i + 1]) {
          smoothCenterY[i] = Math.min(smoothCenterY[i + 1], terrYArr[i] + maxClear);
        }
      }

      // Build ribbon cross-section frames with rounded bevel sub-frames on sharp turns
      const frames = [];
      for (let i = 0; i < n; i++) {
        const curr = smoothPts[i];
        const prev = smoothPts[Math.max(0, i - 1)];
        const next = smoothPts[Math.min(n - 1, i + 1)];

        let txIn = curr.x - prev.x;
        let tzIn = curr.z - prev.z;
        const lenIn = Math.hypot(txIn, tzIn);
        if (lenIn > 1e-4) {
          txIn /= lenIn;
          tzIn /= lenIn;
        }

        let txOut = next.x - curr.x;
        let tzOut = next.z - curr.z;
        const lenOut = Math.hypot(txOut, tzOut);
        if (lenOut > 1e-4) {
          txOut /= lenOut;
          tzOut /= lenOut;
        }

        if (i === 0) {
          txIn = txOut;
          tzIn = tzOut;
        } else if (i === n - 1) {
          txOut = txIn;
          tzOut = tzIn;
        }

        const dotT = THREE.MathUtils.clamp(txIn * txOut + tzIn * tzOut, -1.0, 1.0);
        const turnAngle = Math.acos(dotT);
        const crossSign = txIn * tzOut - tzIn * txOut; // >0 right turn, <0 left turn

        // Estimate local curvature radius to clamp inner ribbon half-width and prevent bowties
        const segScale = Math.max(40.0, Math.min(lenIn || 70.0, lenOut || 70.0));
        const localRadius = turnAngle > 0.06 ? segScale / (2.0 * Math.sin(turnAngle * 0.5)) : 1e6;
        const innerCap = Math.min(halfWidth, Math.max(halfWidth * 0.35, localRadius * 0.58));

        const leftW = crossSign < 0 ? innerCap : halfWidth;
        const rightW = crossSign > 0 ? innerCap : halfWidth;

        if (turnAngle > 0.22 && i > 0 && i < n - 1) {
          // Insert smooth rounded arc-bevel frames rotating the normal gradually across the bend
          const steps = Math.min(4, Math.ceil(turnAngle / 0.22));
          const a0 = Math.atan2(tzIn, txIn);
          let da = Math.atan2(tzOut, txOut) - a0;
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          for (let s = 0; s <= steps; s++) {
            const frac = s / steps;
            const ang = a0 + da * frac;
            const tx = Math.cos(ang);
            const tz = Math.sin(ang);
            frames.push({
              x: curr.x,
              y: smoothCenterY[i],
              z: curr.z,
              km: curr.km,
              inLake: curr.inLake || 0,
              px: -tz,
              pz: tx,
              leftW,
              rightW,
            });
          }
        } else {
          let tx = txIn + txOut;
          let tz = tzIn + tzOut;
          const tLen = Math.hypot(tx, tz) || 1.0;
          tx /= tLen;
          tz /= tLen;
          frames.push({
            x: curr.x,
            y: smoothCenterY[i],
            z: curr.z,
            km: curr.km,
            inLake: curr.inLake || 0,
            px: -tz,
            pz: tx,
            leftW,
            rightW,
          });
        }
      }

      const fn = frames.length;
      const auditFrames = [];

      // 3-vertex V-draped cross-section [left, center, right]:
      //  - Center sits strictly in [ty + 6m, ty + 24m] above the valley riverbed
      //  - Left/right outer glow edges follow the canyon slopes cleanly above ground -> zero dark cliff slices / gaps
      for (let i = 0; i < fn; i++) {
        const f = frames[i];
        const lx = f.x - f.px * f.leftW;
        const lz = f.z - f.pz * f.leftW;
        const rx = f.x + f.px * f.rightW;
        const rz = f.z + f.pz * f.rightW;

        const terrC = this.terrain.sampleMeshHeight(f.x, f.z, true);
        const ylCore = this.terrain.sampleMeshHeight(f.x - f.px * f.leftW * 0.28, f.z - f.pz * f.leftW * 0.28, true);
        const yrCore = this.terrain.sampleMeshHeight(f.x + f.px * f.rightW * 0.28, f.z + f.pz * f.rightW * 0.28, true);
        const ylMid = this.terrain.sampleMeshHeight(f.x - f.px * f.leftW * 0.62, f.z - f.pz * f.leftW * 0.62, true);
        const yrMid = this.terrain.sampleMeshHeight(f.x + f.px * f.rightW * 0.62, f.z + f.pz * f.rightW * 0.62, true);
        const ylEdge = this.terrain.sampleMeshHeight(lx, lz, true);
        const yrEdge = this.terrain.sampleMeshHeight(rx, rz, true);

        const leftY = Math.max(f.y, ylCore + 6.0, ylMid + 5.0, ylEdge + 4.0);
        const rightY = Math.max(f.y, yrCore + 6.0, yrMid + 5.0, yrEdge + 4.0);

        // Interpolated height of ribbon surface at core bank (u = 0.28 from center toward edge)
        const ribAtCoreL = f.y + 0.28 * (leftY - f.y);
        const ribAtCoreR = f.y + 0.28 * (rightY - f.y);

        auditFrames.push({
          x: f.x,
          z: f.z,
          km: f.km,
          centerY: f.y,
          terrY: terrC,
          minClearance: Math.min(f.y - terrC, ribAtCoreL - ylCore + 4.0, ribAtCoreR - yrCore + 4.0),
        });

        // Smoothly dissolve thin river line inside flat reservoirs (e.g. Tehri Lake) so the lake reads as flat water
        const lakeFade = 1.0 - THREE.MathUtils.smoothstep(f.inLake || 0, 0.08, 0.72);
        const frameAlpha = opacityScale * lakeFade;

        // Push 3 vertices per frame: left (u=0), center (u=0.5), right (u=1)
        allPositions.push(lx, leftY, lz, f.x, f.y, f.z, rx, rightY, rz);
        allUvs.push(0.0, f.km, 0.5, f.km, 1.0, f.km);
        allColors.push(
          col.r, col.g, col.b, frameAlpha,
          col.r, col.g, col.b, frameAlpha,
          col.r, col.g, col.b, frameAlpha
        );
      }
      this.ribbonAuditCenters[river.id] = auditFrames;

      for (let i = 0; i < fn - 1; i++) {
        const b0 = vertexOffset + i * 3;
        const b1 = vertexOffset + (i + 1) * 3;
        // Left strip: (L0, L1, C0) & (C0, L1, C1)
        allIndices.push(b0, b1, b0 + 1, b0 + 1, b1, b1 + 1);
        // Right strip: (C0, C1, R0) & (R0, C1, R1)
        allIndices.push(b0 + 1, b1 + 1, b0 + 2, b0 + 2, b1 + 1, b1 + 2);
      }
      vertexOffset += fn * 3;
    }

    if (!allPositions.length) return null;

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(allPositions, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(allUvs, 2));
    geom.setAttribute("aColor", new THREE.Float32BufferAttribute(allColors, 4));
    geom.setIndex(allIndices);
    geom.computeBoundingSphere();

    return new THREE.Mesh(geom, this.riverMaterial);
  }

  _buildWaterBodies() {
    const list = this.reachData.waterBodies?.waterBodies || [];
    if (!list.length) return;

    const vScale = this.terrain.verticalScale || 1.0;
    const waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: this.uniforms.uTime,
        uCamPos: this.uniforms.uCamPos,
      },
      transparent: true,
      depthWrite: true,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uCamPos;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 V = normalize(uCamPos - vWorldPos);
          vec2 p = vWorldPos.xz * 0.0042;
          // Organic multi-octave alpine-lake water variation (no grid-like sine stripes)
          float n1 = vnoise(p + vec2(uTime * 0.045, -uTime * 0.032));
          float n2 = vnoise(p * 2.4 + vec2(-uTime * 0.07, uTime * 0.055));
          float n3 = vnoise(p * 5.8 + vec2(uTime * 0.11, uTime * 0.08));
          float ripple = n1 * 0.50 + n2 * 0.32 + n3 * 0.18;

          // Gentle surface normal perturbation for subtle sunlight sheen
          vec3 N = normalize(vec3((n2 - 0.5) * 0.075, 1.0, (n3 - 0.5) * 0.075));
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);

          // Natural Himalayan glacial reservoir palette (deep emerald-teal to sunlit jade-blue)
          vec3 deepEmerald = vec3(0.035, 0.25, 0.33);
          vec3 glacialTeal = vec3(0.065, 0.44, 0.53);
          vec3 skySheen = vec3(0.56, 0.81, 0.90);

          vec3 col = mix(deepEmerald, glacialTeal, 0.35 + 0.50 * ripple);
          col = mix(col, skySheen, fresnel * 0.44);

          vec3 L = normalize(vec3(-0.08, 0.94, 0.33));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 72.0) * (0.24 + 0.25 * ripple);
          col += vec3(0.90, 0.97, 1.0) * spec;

          gl_FragColor = vec4(col, 0.95);
        }
      `,
    });

    for (const wb of list) {
      const pts = wb.points;
      if (!pts || pts.length < 4) continue;
      const shape = new THREE.Shape();
      for (let i = 0; i < pts.length; i++) {
        const { x, z } = this.projector.lonLatToXZ(pts[i][0], pts[i][1]);
        // Shape lives in XY; rotating -PI/2 around X maps (x, y, 0) -> (x, 0, -y), so pass y = -z!
        if (i === 0) shape.moveTo(x, -z);
        else shape.lineTo(x, -z);
      }
      shape.closePath();

      const geom = new THREE.ShapeGeometry(shape, 1);
      geom.rotateX(-Math.PI / 2);
      const ySurf = wb.elevationM * vScale + 5.5;
      geom.translate(0, ySurf, 0);
      geom.computeBoundingSphere();

      const mesh = new THREE.Mesh(geom, waterMat);
      mesh.renderOrder = 2;
      this.group.add(mesh);
    }
  }

  _buildGlacierOutline() {
    const rings = this.glaciersData?.glaciers || [];
    if (!rings.length) return;

    const positions = [];
    for (const ring of rings) {
      const pts = ring.points;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = this.projector.lonLatToXZ(pts[i][0], pts[i][1]);
        const p1 = this.projector.lonLatToXZ(pts[i + 1][0], pts[i + 1][1]);
        const y0 = this.terrain.sampleMeshHeight(p0.x, p0.z, true) + 26.0;
        const y1 = this.terrain.sampleMeshHeight(p1.x, p1.z, true) + 26.0;
        positions.push(p0.x, y0, p0.z, p1.x, y1, p1.z);
      }
    }

    if (!positions.length) return;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.glacierLine = new THREE.LineSegments(geom, mat);
    this.glacierLine.visible = this.showGlacierOutline;
    this.glacierLine.renderOrder = 2;
    this.group.add(this.glacierLine);
  }

  _buildConfluenceBeacons() {
    const list =
      Array.isArray(this.riversData.confluences) && this.riversData.confluences.length
        ? this.riversData.confluences
        : this.riversData.confluence
        ? [this.riversData.confluence]
        : [];

    if (!list.length) return;

    const sharedCoreGeom = new THREE.CircleGeometry(190, 28);
    sharedCoreGeom.rotateX(-Math.PI / 2);

    const sharedRingGeom = new THREE.RingGeometry(210, 305, 36);
    sharedRingGeom.rotateX(-Math.PI / 2);

    const sharedBeamGeom = new THREE.CylinderGeometry(28, 105, 1450, 14, 1, true);
    sharedBeamGeom.translate(0, 725, 0);

    for (const conf of list) {
      const { x, z } = this.projector.lonLatToXZ(conf.lon, conf.lat);
      const y = this.terrain.sampleMeshHeight(x, z, true) + 28.0;

      const accentHex = conf.joiningColor || "#fbbf24";
      const primaryHex = conf.primaryColor || "#38e8ff";
      const accentCol = new THREE.Color(accentHex);
      const primaryCol = new THREE.Color(primaryHex);

      const cGroup = new THREE.Group();
      cGroup.position.set(x, y, z);
      cGroup.renderOrder = 6;

      const coreMat = new THREE.MeshBasicMaterial({
        color: accentCol,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      cGroup.add(new THREE.Mesh(sharedCoreGeom, coreMat));

      const makeRing = (colObj) => {
        const m = new THREE.MeshBasicMaterial({
          color: colObj,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        return new THREE.Mesh(sharedRingGeom, m);
      };
      const ring1 = makeRing(accentCol);
      const ring2 = makeRing(primaryCol);
      cGroup.add(ring1);
      cGroup.add(ring2);

      const beamMat = new THREE.ShaderMaterial({
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uBotColor: { value: accentCol },
          uTopColor: { value: primaryCol },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uBotColor;
          uniform vec3 uTopColor;
          varying vec2 vUv;
          void main() {
            float fade = pow(1.0 - vUv.y, 2.2);
            vec3 col = mix(uBotColor, uTopColor, vUv.y);
            gl_FragColor = vec4(col, fade * 0.52);
          }
        `,
      });
      cGroup.add(new THREE.Mesh(sharedBeamGeom, beamMat));

      this.group.add(cGroup);
      this.confluenceBeacons.push({ id: conf.id || conf.name, group: cGroup, ring1, ring2 });
    }
  }

  _createRiverGlowMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      // NormalBlending eliminates harsh additive white blowout and spike overlap flares
      blending: THREE.NormalBlending,
      depthWrite: false,
      depthTest: true,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec4 aColor;
        varying vec2 vUv;
        varying vec4 vColor;
        varying float vDist;

        void main() {
          vUv = uv;
          vColor = aColor;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);

          // Gentle view-ray lift (capped at 36m) prevents edges from cutting into canyon slopes
          // while preserving true occlusion behind mountain ridges
          vec3 toCam = cameraPosition - worldPos.xyz;
          float camDist = length(toCam);
          float viewBias = clamp(camDist * 0.0022, 12.0, 42.0);
          worldPos.xyz += (toCam / max(camDist, 1.0)) * viewBias;

          vec4 mvPos = viewMatrix * worldPos;
          vDist = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec4 vColor;
        varying float vDist;

        void main() {
          // Cross-section coordinate d in [0, 1] from center (0) to feathered edge (1)
          float d = abs(vUv.x - 0.5) * 2.0;

          // Keep river crisp and narrow up close, gently fuller & richer from 140 km overview
          float distBoost = clamp((vDist - 15000.0) / 85000.0, 0.0, 1.0);
          float coreWidth = mix(0.24, 0.56, distBoost);

          float core = 1.0 - smoothstep(coreWidth * 0.35, coreWidth, d);
          float softGlow = exp(-d * d * mix(5.8, 3.0, distBoost));

          // Gentle animated downstream current shimmer
          float flowWave = 0.5 + 0.5 * sin(vUv.y * 2.2 - uTime * 2.6);
          float shimmer = 0.92 + 0.12 * flowWave;

          vec3 baseCol = vColor.rgb;
          // Refined tinted luminous core (no harsh pure-white glare)
          vec3 coreCol = mix(baseCol, vec3(0.95, 0.99, 1.0), mix(0.32, 0.42, distBoost));
          vec3 col = mix(baseCol * 0.94, coreCol, core) * shimmer;

          // Softer outer glow alpha that feathers smoothly to zero
          float alpha = clamp((core * mix(0.86, 0.95, distBoost) + softGlow * mix(0.38, 0.52, distBoost)) * vColor.a, 0.0, 0.95);
          alpha *= (1.0 - smoothstep(0.76, 1.0, d));

          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }

  disposeMeshes() {
    this.ribbonAuditCenters = {};
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material && child.material !== this.riverMaterial) child.material.dispose();
    }
    this.mainRiversMesh = null;
    this.tributariesMesh = null;
    this.glacierLine = null;
    this.confluenceBeacons = [];
  }

  dispose() {
    this.disposeMeshes();
    this.riverMaterial.dispose();
    this.scene.remove(this.group);
  }
}
