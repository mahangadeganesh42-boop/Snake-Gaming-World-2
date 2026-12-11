# Final PUBG-Style Game Update Specification

This document records the consolidated update requested for Battlefield Survival. It is a scope/acceptance checklist, not a claim that every item is already implemented.

## Preserve existing work
- Keep the current PUBG-style game separate from the old Snake game.
- Preserve Elena, Marcus, Dante source packs, skeletons, existing controls, level progression, and working gameplay.
- Back up existing outfit/model assets before replacement. Remove only verified legacy clothing/outfit assets; never delete character bodies, faces, skeletons, or animation sources.
- Do not use PUBG-owned copyrighted models, animations, music, logos, or extracted game files. Use original work and assets with verified redistribution licenses.

## High-quality battlefield environment
- Replace placeholder/stylized building previews and primitive-only scenery with a cohesive, mobile-optimized 3D environment asset set.
- Include detailed exterior/interior buildings, doors, windows, stairs, rooms, furniture, cover props, roads, fences, rocks, cliffs, large mountain ranges, valleys, forests, grass, shrubs, rivers, ponds/pools, and waterfalls.
- Add water surfaces with flow/ripples/reflections and shoreline transitions; waterfall mist/splash; wind animation for foliage; sky/clouds; day, dusk, and night lighting; shadows and distance fog.
- Make each level's terrain, buildings, vegetation, water and lighting visually distinct. Preserve mobile performance through LODs, texture compression, instancing, culling, and quality settings.
- Verify every external asset's license and include notices in ASSET-LICENSES.md.

## Character scale and outfits
- Target player character height +15% relative to the current normalized player model.
- Target enemy height at 96.5% of the player's resulting height (3.5% shorter), consistently across all enemy character models.
- Validate collision capsules, camera follow, weapon grip, animation retargeting, and door/cover navigation after scaling.
- Remove legacy outfit assets only after identifying exact files and confirming they are not shared character/rig assets.
- Add new original high-quality outfits, level-appropriate outfit unlocks, preview/equip UI, and cloth/gear motion that does not clip during locomotion or combat.

## Full animation coverage
Audit every Elena, Marcus, and Dante pack before integrating. Record clip names, skeleton/bone compatibility, frame rates, root motion, and missing clips.
Required states/transitions: idle, turn, walk, jog, sprint, start/stop, strafe, crouch, crouch-walk, prone, crawl, jump, fall, land, vault, climb, swim if supported, aim/ADS, hip-fire, burst-fire, recoil, weapon raise/lower, weapon switch, reload, empty reload, grenade throw, melee, hit reactions, knockdown/revive if supported, death, loot pickup, item use/heal, and victory/mission transitions.
Retarget only after skeleton compatibility checks. Blend transitions and test movement while aiming/firing.

## Weapon handling and aiming
- In normal movement, carry the weapon in a relaxed low-ready position; raise it with a smooth two-hand transition only when aiming/firing.
- Align both hands, shoulders, torso, weapon muzzle, and camera aim direction.
- On release, smoothly lower the weapon. Add weapon-specific recoil, reload, magazine, and switch animations.
- Keep a small always-visible center hip-fire reticle; ADS changes the camera/scope presentation but does not remove the center aiming reference unless a scope-specific reticle replaces it.
- Support the existing requested small crosshair without requiring an extra selection tap.

## Enemy firing and combat correctness
- Enemy head, torso, arms, and muzzle must face the target direction before firing.
- Fire projectiles from the actual muzzle transform, not from the enemy origin or a decorative line.
- Move projectiles through the world and apply damage only on confirmed collision with the player hitbox.
- Buildings, walls, rocks, terrain, and other solid cover must block shots (line-of-sight and projectile collision).
- Add muzzle flash, projectile/tracer, impact, recoil, firing animation, reload timing, ammo limits, and weapon-specific fire cadence.
- Test enemies firing from front, sides, behind cover, different elevations, and multiple ranges. Prevent hits through walls and shots fired while not facing the target.

## Full-screen game opening and loading
- Create an original cinematic full-screen character intro using the selected/available operators, high-quality 3D scene, camera movement, idle/weapon animations, and original music.
- Show real loading progress while required assets load; do not fake completion with an infinite decorative bar.
- Transition to the main menu only after startup readiness; transition to battle only after the selected level and its assets are ready.
- Keep the game canvas full-screen with correct mobile safe-area handling and HUD placement.

## Original music and sound
- Create original, royalty-free game music specifically for this project; do not copy PUBG or other game soundtracks.
- Include distinct original lobby, loading, exploration, combat, victory and defeat cues, with level-specific variations.
- Add environmental ambience (wind, birds, flowing river, waterfall), plus original weapon, reload, footsteps, impacts, explosions and vehicle/helicopter-style sound effects where implemented.
- Provide separate music and effects volume controls and an overall mute option.
- Include source/license notes for every audio asset.

## Final verification and delivery
- Run build and static checks; verify no missing asset references.
- Test on a mobile-sized viewport and Android APK.
- Test every character, level, weapon, animation transition, enemy firing/cover case, loading transition, and sound control.
- Check performance, memory, and frame rate on a mid-range Android device.
- Deliver one consolidated APK only after the build succeeds and the acceptance checks above are completed. Clearly list any remaining unsupported items rather than claiming they are done.
