# Ironfall

A single-player mech game for desktop and mobile browsers. Build a mech from five frame families in the Workshop, then defend a refinery, fight a six-legged walker in a rainy city or face a flying carrier over the shipyard.

![The Kestrel in the hangar](docs/hangar.jpg)

## Play on a phone

Connect the computer and phone to the same Wi-Fi. With Node.js 22 and the dependencies installed, run this in the project folder on the computer.

```sh
npm run mobile
```

Open the **Network** URL printed by Vite on your phone in a WebGL 2 browser. Use the address for the computer’s Wi-Fi connection. The command builds the game and serves the contents of `dist/` on port 4173. Leave the terminal open while playing and press Ctrl+C to stop sharing. Other devices on the network can reach this preview. For a hosted version, serve the contents of `dist/` at the root of a static site.

Landscape gives you the widest view. You can rotate the phone during a fight. Touch devices start with Performance graphics. Select **Workshop → Graphics** to change the preset. Your credits and loadouts stay in the browser where you played, with separate saves for each site address.

![Mobile duel in landscape](docs/mobile-duel.jpg)

| Action | Touch control |
| --- | --- |
| Move | Drag the left stick. Push farther for full speed. |
| Aim | Tracking starts automatically. Swipe the view or drag Fire to aim manually. |
| Track or switch targets | Tap Lock to resume tracking or Next to change targets. |
| Fire | Hold Fire. Tap Salvo with an enemy selected. |
| Charge | Hold Charge and release to fire. |
| Lunge | Tap Blade within 24 m. |
| Quick boost | Tap Boost while moving. Hold Rise with Boost for vertical thrust. |
| Fly or dive | Hold Rise or tap Dive in the air. |
| Inspect the mech | Drag to rotate and pinch to zoom in the hangar. |

[Portrait hangar](docs/mobile-hangar.jpg) · [Portrait combat](docs/mobile-portrait.jpg)

## Play locally on desktop

Use Node.js 22 and a desktop browser with WebGL 2. From the project folder run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Dependencies are already installed in the original workspace, so only `npm run dev` is needed there. Fonts, textures, geometry and audio all run locally.

Drag the mech in the hangar to rotate it, scroll to inspect it, or use the four paint swatches to customize it. Select **01** for Dust Breach, **02** for Neon Siege or **03** for Sky Break, then click **Deploy**. **Duel** starts a one-on-one fight against Vesper.

| Action | Controls |
| --- | --- |
| Move | W A S D |
| Turn and aim | Mouse or arrow keys |
| Track or cycle targets | Tab |
| Quick boost | Shift plus a movement direction |
| Ascend | Hold Space |
| Vertical or diagonal boost | Space + Shift, optionally with a movement direction |
| Fast dive | C while airborne |
| Blade lunge | E |
| Charged pulse | Hold Q, then release |
| Pulse rifle | Left mouse button or F |
| Missile salvo | Right mouse button or R |
| Pause | Escape or P |

When mouse capture is unavailable, hold a mouse button and drag to aim or use the arrow keys. Center an enemy to acquire a lock. Press Tab to track a target while moving, then aim manually to resume free look. Release thrust to recharge. Quick boosts cost 24 energy. Blade lunges cost 16 and work best within 24 m.

## Difficulty and credits

The hangar defaults to **Veteran**. Enemies aim ahead of your movement, fire more frequently and recover from stagger sooner. Change direction after they fire. On **Ace**, some enemies also cover your current position. **Standard** keeps the original combat balance.

| Difficulty | Incoming damage multiplier | Credit multiplier |
| --- | ---: | ---: |
| Standard | 1× | 1× |
| Veteran | 1.25× | 1.4× |
| Ace | 1.55× | 1.8× |

A completed sortie earns 15 CR per enemy destroyed, including on defeat. Winning adds 300 CR for Dust Breach, 425 CR for Neon Siege, 460 CR for Sky Break or 320 CR for the duel. The multiplier applies to the total. Leaving mid-fight pays nothing. Credits, wins, unlocked parts, loadout and difficulty are saved locally in this browser.

## Blade and audio

Close to within 24 m and tap **E**. A successful strike briefly pauses the action and triggers a burst of sparks, a metallic clang and a camera kick. The hit indicator reports total armor removed. In **Workshop → Graphics**, set camera shake to Full, Reduced or Off. Use the speaker button in the hangar to mute audio. [The Web Audio synth](src/audio.js) generates the sounds locally.

![A blade strike lands on Vesper](docs/blade.jpg)

## Fighting Vesper

Dust Breach has eleven drones and one rival across three waves. Vesper arrives in the third wave. The standalone duel starts with target tracking enabled and gives Vesper more armor.

Watch the red warning and move out of the marked area before a volley or blade rush lands. A dive is useful when changing direction in midair. Charge a pulse and follow it with a blade strike or salvo to fill the yellow stagger bar. Stagger interrupts an attack and briefly makes the target vulnerable to extra damage.

![Vesper preparing a volley](docs/duel.jpg)

![Combat at the refinery](docs/mission.jpg)

## 02 · Neon Siege

Clear the Warden and two Skimmers in the factory district. Use the rooftops to get a clear view down the streets. The High graphics preset adds reflections to the rain-soaked pavement.

![Factory district in the rain](docs/neon-siege.jpg)

When Colossus arrives, watch for the expanding shockwave. Hold **Space** to lift off before it reaches you. Save a charged pulse for the exposed core.

![Colossus in Neon Siege](docs/colossus.jpg)

## 03 · Sky Break

Seraph and two Skimmers patrol the shipyard. When the Skyfall rings appear, use **Shift** with a movement key to boost clear of the marked ground. Both bosses take 1.6× damage while their cores are exposed and attack faster below half armor.

![Seraph marking strike zones at the shipyard](docs/seraph.jpg)

In both new missions, towers, silos and depots inside the arena block shots. Land on reachable roofs or break through cover with boosts, blade lunges and dives. Damaged structures crack and collapse into rubble. The distant skyline and the original refinery are scenery.

## Workshop

**Frame** equips a complete set. Swift, Kestrel and Bastion are available immediately. Click Strix or Atlas to preview it and choose **Buy & equip** to unlock all three of its parts. Base stats below exclude modules.

**Parts** lets you mix a core, arms and legs from any owned sets. Each contributes armor, travel speed and boost speed. The preview and totals update as you change the build.

**Shop** upgrades three modules, one of which can be active at a time. Each level of Arc Edge adds 12 blade damage, Flux Cell restores 4 extra energy per second and Hull Weave adds 8 armor. Levels cost 180, 330 and 540 CR. Buying a level equips that module. Swap modules in Parts.

| Frame and model download | Class | Armor | Speed | Boost | Close-up triangles | Reduced triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [LX-03 Swift](models/swift.glb) | Light | 76 | 25 m/s | 87 m/s | 107,776 | 39,132 |
| [VX-07 Kestrel](models/kestrel.glb) | Balanced | 100 | 19 m/s | 72 m/s | 107,224 | 38,580 |
| [HX-12 Bastion](models/bastion.glb) | Heavy | 144 | 14 m/s | 58 m/s | 112,088 | 43,444 |
| [SX-18 Strix](models/strix.glb) · 650 CR | Interceptor | 85 | 20 m/s | 96 m/s | 109,992 | 41,348 |
| [AX-24 Atlas](models/atlas.glb) · 900 CR | Fortress | 162 | 12 m/s | 54 m/s | 113,016 | 44,372 |

![Strix preview](docs/strix.jpg)

![Atlas preview](docs/atlas.jpg)

![Mixing parts in the Workshop](docs/workshop.jpg)

**Paint** changes the armor, trim and accent colors independently. Switch between satin, matte and alloy finishes or hide shoulder markings. Your browser stores the frame and preferences locally. The palette applies to all five frames.

**Graphics** offers High, Balanced and Performance. High enables heat distortion during quick boosts. Balanced lowers the resolution cap and shadow size and switches to reduced geometry sooner. Performance keeps reduced geometry, contact shadows and a lower render resolution. Turn on the frame rate display to compare settings on your GPU.

## Model source

The hangar and arena share the same Three.js rig. Edit the pivots in [kestrel.js](src/kestrel.js), the frame assemblies in [armor.js](src/armor.js) and the material maps in [surface.js](src/surface.js). [suspension.js](src/suspension.js) follows the joint anchors and [exhaust.js](src/exhaust.js) draws the thruster effects. GLBs contain named pivots and default paint in the hangar pose. The game generates the models locally and runs the animation and effects at runtime.

## Build and verify

| Command | Purpose |
| --- | --- |
| `npm test` | Check movement, melee, stagger, cover, demolition, boss attacks, difficulty, loadouts and rewards |
| `npm run build` | Build the static site in `dist/` |
| `npm run preview` | Serve the latest production build locally |
| `npm run smoke` | Test the production build in headless Chrome with mouse capture disabled |
| `npm run smoke:mobile` | Check portrait and landscape layouts, simultaneous touches, aim and combat actions in Chrome mobile emulation |
| `npm run model` | Export all five frames to GLB and verify geometry counts and pivots |

The last three commands use installed Chrome through Playwright Core. Set the environment variable `BROWSER_CHANNEL` to `msedge` to use installed Edge instead.

See [PLAN.md](PLAN.md) for the implementation stages and future work.
