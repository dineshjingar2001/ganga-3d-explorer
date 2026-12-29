# Ganga 3D River Explorer — Alaknanda & Panch Prayag

An interactive Three.js 3D terrain and river explorer covering the **Alaknanda River** from **Satopanth Glacier** through all five sacred **Panch Prayag** confluences (**Vishnuprayag**, **Nandprayag**, **Karnaprayag**, **Rudraprayag**, and **Devprayag**) down into the Ganga in Uttarakhand, India.

![Alaknanda & Panch Prayag 3D Terrain Overview](./preview.jpg)

> **Educational project. Heights and river paths are approximate. Not for navigation or safety use.**

---

## Live Demo

`https://dineshjingar2001.github.io/ganga-3d-explorer/`

---

## How to Use

- **Orbit / Pan / Zoom**: Left-drag to orbit, right-drag (or two-finger drag) to pan, scroll/pinch to zoom.
- **Free-Fly Keyboard**: `W A S D` or Arrow keys to move horizontally, `Q / E` to descend/climb, hold `Shift` for faster travel.
- **Panch Prayag Tour**: Click **Panch Prayag Tour** to fly smoothly down the Alaknanda with automatic pauses at all five confluences (Vishnuprayag → Devprayag).
- **Fly the River & Elevation Profile**: Click **Fly the River** for continuous flight (`0.5×`–`4×` speed), or click/drag anywhere along the bottom elevation profile to scrub along the river.
- **Bookmarks & Search**: Jump straight to any Prayag from the top bar, or search 600+ Himalayan peaks, towns, glaciers, dams, and temples.
- **Language Switch (`EN | हिं | Both`)**: Toggle between English, Hindi (OpenStreetMap `name:hi` plus editor-added names for key places and rivers), or bilingual labels.
- **Spot Elevations & Compass**: Double-click anywhere on the 3D terrain to inspect the Copernicus 30 m elevation and coordinates; click the compass to align North up.
- **Layers & Sun**: Open **Layers & Sun** to adjust sun azimuth/elevation, vertical scale (`1.0×` true metric to `1.5×`), or toggle secondary tributaries and glacier margins.

---

## Data Credits & Sources

All terrain, satellite imagery, rivers, and landmarks are built from open geospatial datasets:

- **3D Elevation (DEM)**: **Copernicus DEM GLO-30 (30 m)** — *produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.* ([AWS Open Data](https://registry.opendata.aws/copernicus-dem/)). *Riverbeds slightly adjusted so rivers flow downhill.*
- **Satellite Imagery**: **Sentinel-2 cloudless (2016 edition)** — [s2maps.eu](https://s2maps.eu/) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), licensed under **CC BY 4.0**.
- **Rivers, Peaks, Towns, Glaciers, Dams & Temples**: **© OpenStreetMap contributors** ([openstreetmap.org/copyright](https://www.openstreetmap.org/copyright)), licensed under **ODbL 1.0**.
- **3D Engine**: **Three.js (r170)** — MIT License, © 2010–2024 Three.js authors ([threejs.org](https://threejs.org/)).

---

## Licensing

- **Application Code (`index.html`, `styles/`, `src/`)**: Licensed under the **MIT License** — see [`LICENSE`](./LICENSE).
- **Map Data (`data/`) & Third-Party Libraries (`vendor/`)**: Retain their own respective open licenses (Copernicus DEM, CC BY 4.0, ODbL 1.0, and Three.js MIT) — see [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md).
