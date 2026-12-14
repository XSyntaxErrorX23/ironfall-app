# Ironfall implementation plan

Build an original single-player, third-person mech game for desktop browsers. The first release should answer two questions. Does the machine hold up when viewed close up? Is it fun to slide, boost and fight in it?

## First playable

1. **Model and rendering.** Build the Kestrel from custom tapered armor shells, articulated joints, exposed machinery, vents, painted markings and luminous sensors. Keep a hierarchy of rigid moving parts. Batch the static geometry on each joint by material. Use Three.js, physically based materials, environment lighting, contact shadows and a capped render resolution. Inspect both sides in a rotatable hangar. Reuse the actual rig in combat.
2. **Hangar.** Frame the machine on a maintenance platform with a mission brief, controls, paint selection and deployment. Persist the pilot's preferences locally.
3. **Movement and combat.** Build a bounded industrial battlefield, a chase camera, energy-limited quick boosts and lift, target acquisition, sustained primary fire and a secondary salvo. Make enemy fire visible and dodgeable. Communicate armor, energy, target health, threats and cooldowns on the HUD.
4. **Mission loop.** Escalate through successive enemy waves, track destruction and elapsed time, then show a debrief. Support pause, retry and return to hangar without reloading.
5. **Validation.** Exercise resource limits and combat outcomes in automated tests. Check the production build and run a browser smoke test including hangar rotation, deployment, movement and pause. Inspect images for clipping, detail, readability and contrast.

## Phase 1 delivered

The Workshop includes three frame silhouettes with different movement and armor values. The active frame uses either full geometry or a simplified set of assemblies based on projected size and quality settings. The GLB export checks the 100,000–150,000 triangle budget per full frame. Chrome tests cover frame selection, preference persistence, graphics changes, deployment and returning to the hangar.

## Phase 2 delivered

The player can combine directional and vertical boosts, dive, track a target, charge a pulse and close with a blade lunge. The camera banks and trails movement, and the rig compresses on landing. Stagger interrupts enemy attacks and opens a short damage window. Vesper uses the Bastion chassis with distinctive armor and a cycle of strafing, aerial volleys and blade rushes. The rival appears in the final wave and in a separate duel with higher armor.

## Phase 3 delivered

The hangar now offers three missions. Neon Siege spans 288 m and introduces the Warden, Skimmers and the six-legged Colossus. Sky Break spans 332 m and pits the player against Seraph and two escorts at the shipyard. Both maps support rooftop landings and destructible cover. The same structure bounds govern movement, shot interception and camera occlusion.

[District rules](src/district.js) define the layouts and collision queries. [City scenery](src/city.js) handles weather, lighting and destruction effects. [Enemy models](src/giants.js) animate the new enemies. Automated checks cover mission transitions, boss attacks, destruction and victories.

## Phase 4 delivered

The Workshop supports five frame presets, separate core, arm and leg selection, and one active upgrade module. Players can preview Strix and Atlas before unlocking their parts. The game saves wins, credits, upgrades and the active build with the existing browser preferences. [Frame and economy rules](src/frames.js) determine both Workshop stats and combat performance.

Veteran and Ace introduce leading shots, shorter recovery windows and follow-up attacks. Standard retains the original tuning. The blade now produces distinct swing and hit cues, a brief pause on contact, visible recoil and an adjustable camera kick. [Audio patches](src/audio.js) layer filtered noise and pitched sounds with stereo positioning.

## Next milestones

- Profile GPU frame times on real target hardware at 1080p. Aim for 60 fps, with a 16.7 ms frame budget. Measure the existing quality presets and consider adaptive shadow resolution where measurements warrant it.
- Add saved loadout presets and side-by-side stat comparisons.
- Add alternate mission objectives and remappable inputs. Playtest difficulty and camera comfort before adding more maps.
