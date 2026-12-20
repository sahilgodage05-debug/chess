# Soldier Chess 3D — Tactical Warzone Edition

A 3D tactical warzone chess game built with **Three.js**, featuring custom soldier units, combat elimination animations, a **500-level campaign** with **12 military ranks**, and warzone audio.

## Features
- **3D Warzone Battlefield**: Camouflage & desert sand tiles, 360° surrounding mountains, green grass patches, two opposing outposts (*Chowkis*), sandbags, barrels, watchtower, flickering fire lights, and sunset sky dome.
- **Tactical Chess Units**:
  - **King**: Army General (Beret, Uniform, Medals, Pistol & Tactical Map)
  - **Queen**: Female Commander (Beret, Hair Bun & Assault Rifle)
  - **Bishop**: Kneeling Sniper (Combat Helmet, Goggles & Scoped Sniper Rifle)
  - **Knight**: Grenadier (Throws 3D Grenade → Explosion → Claims Square)
  - **Rook**: Heavy Trooper (Launches 3D Missile → Explosion → Claims Square)
  - **Pawn**: Tactical Soldier (`models/tactical_soldier_ready.glb`)
- **500-Level Campaign & Ranks**: Progress from *Recruit* to *Field Marshal* with Minimax Alpha-Beta AI scaling across 500 levels, plus **2-Player Pass & Play** mode.
- **Warzone Audio**: Procedural war drums, desert wind ambience, footsteps, gunshots, sniper cracks, and explosions (`audioEngine.js`).
- **Login Screen**: Commander name & email login (`login.html`).

## Run Locally
Because the project uses ES Modules (`<script type="module">`), serve it over a local HTTP server:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/login.html` or `http://localhost:8080` in your browser.
