# Ganga 3D River Explorer — Gaumukh to Ganga Sagar

Follow the Ganga in 3D from the Himalayan glacier to the sea across six interactive journeys built with real satellite imagery, elevation data, and OpenStreetMap rivers and places, in Hindi and English (**EN | हिं | Both**). गोमुख से गंगासागर तक।

![Ganga 3D — Gaumukh to Ganga Sagar (Devprayag confluence and Himalayan peaks)](./preview-ganga.jpg)

> **Educational project. Heights and river paths are approximate. Not for navigation or safety use.**

---

## Live Demo

`https://dineshjingar2001.github.io/ganga-3d-explorer/`

---

## Six Sections

Switch between all six sections from the top-left menu (each section loads on demand):

1. **Alaknanda & Panch Prayag / अलकनंदा व पंच प्रयाग** — Traces the Alaknanda from Satopanth Glacier through all five sacred Panch Prayag confluences (Vishnuprayag, Nandprayag, Karnaprayag, Rudraprayag, and Devprayag) into the Ganga. *Panch Prayag Tour* pauses at all 5 confluences.
2. **Gangotri to Rishikesh / गंगोत्री से ऋषिकेश** — Follows the Bhagirathi from Gaumukh and Gangotri past Harsil, Uttarkashi, and Tehri Dam (flat reservoir water) to Devprayag, where it meets the Alaknanda to form the Ganga, and on to Rishikesh. *Gangotri Tour* pauses at 7 stops.
3. **Rishikesh to Haridwar / ऋषिकेश से हरिद्वार** — Shows the braided Ganga at real river width along with Pashulok Barrage, Chila Power Channel, Bhimgoda Barrage, the Upper Ganga Canal, and Har Ki Pauri as the river leaves the mountains for the plains. *Haridwar Tour* pauses at 7 stops.
4. **Haridwar to Prayagraj / हरिद्वार से प्रयागराज** — Crosses the upper Gangetic plains with confirmed OpenStreetMap tributaries (including Solani, Ramganga, Kali East, Pandu, and Yamuna) to the Sangam at Prayagraj. *Prayagraj Tour* pauses at 9 stops.
5. **Prayagraj to Farakka / प्रयागराज से फरक्का** — Continues across the middle and lower plains past Mirzapur, Varanasi (where the Ganga flows north), Ghazipur, Buxar, Patna, Munger, and Bhagalpur, with joining tributaries (Tons, Gomti, Karmanasa, Ghaghara, Son, Gandak, Punpun, Burhi Gandak, Kosi, and others) to Farakka Barrage. *Farakka Tour* pauses at 11 stops.
6. **Farakka to Ganga Sagar / फरक्का से गंगासागर** — Follows the man-made Farakka Feeder Canal into the Ganga (Bhagirathi–Hooghly) past Murshidabad, Katwa, Nabadwip, Tribeni, Kolkata, Diamond Harbour, and Haldia to Sagar Island and the Bay of Bengal at Ganga Sagar, alongside the main channel entering Bangladesh as the Padma and 12 OpenStreetMap tributaries. Tidal river heights from Tribeni to the sea are shown as *near sea level*. *Ganga Sagar Tour* pauses at 9 stops, and the end of *Fly the River* includes a button to start again from Gaumukh.

---

## Tours, Navigation & Terrain Relief

- **Guided Tours & Fly the River**: Every section includes a guided tour that flies down the river and pauses at key confluences, barrages, towns, and landmarks, plus a continuous **Fly the River** mode (`0.5×`–`4×` speed) and an interactive elevation profile slider.
- **Height Exaggeration on the Plains**: The Himalayan mountain sections default to true `1×` metric relief. Because the Gangetic plains and Bengal delta are nearly flat over hundreds of kilometres, **Haridwar to Prayagraj**, **Prayagraj to Farakka**, and **Farakka to Ganga Sagar** use **8× height exaggeration** by default (shown on screen as `Height exaggerated 8x`) so valleys, embankments, and delta terrain remain legible. You can adjust the vertical scale in **Layers & Sun**.
- **Orbit / Pan / Zoom & Free-Fly**: Left-drag to orbit, right-drag (or two-finger drag) to pan, scroll/pinch to zoom; `W A S D` / Arrow keys and `Q / E` for keyboard fly-through.
- **Language Switch (`EN | हिं | Both`)**: Switch labels between English, Hindi (OpenStreetMap `name:hi` plus editor-added names for key places and rivers), or both.
- **Spot Elevations, Compass & Search**: Double-click anywhere on the terrain to read the Copernicus 30 m elevation and coordinates, click the compass to align North up, or search places along the active section.

---

## Data Credits & Sources

All terrain, satellite imagery, rivers, and landmarks are built from open geospatial datasets:

- **3D Elevation (DEM)**: **Copernicus DEM GLO-30 (30 m)** — *produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.* ([AWS Open Data](https://registry.opendata.aws/copernicus-dem/)). *Riverbeds slightly adjusted so rivers flow downhill.*
- **Satellite Imagery**: **Sentinel-2 cloudless (2016 edition)** — [s2maps.eu](https://s2maps.eu/) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017), licensed under **CC BY 4.0**. *Satellite image colours were adjusted in Haridwar to Prayagraj and Prayagraj to Farakka to soften visible imagery edges.*
- **Rivers, Peaks, Towns, Glaciers, Dams & Temples**: **© OpenStreetMap contributors** ([openstreetmap.org/copyright](https://www.openstreetmap.org/copyright)), licensed under **ODbL 1.0**.
- **3D Engine**: **Three.js (r170)** — MIT License, © 2010–2024 Three.js authors ([threejs.org](https://threejs.org/)).

---

## Licensing

- **Application Code (`index.html`, `styles/`, `src/`)**: Licensed under the **MIT License** — see [`LICENSE`](./LICENSE).
- **Map Data (`data/`) & Third-Party Libraries (`vendor/`)**: Retain their own respective open licenses (Copernicus DEM, CC BY 4.0, ODbL 1.0, and Three.js MIT) — see [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md).
