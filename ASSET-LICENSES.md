# Third-party 3D asset licenses

The optional world models bundled by `scripts/extract-game-packs.mjs` are sourced from the
[Touhid-HZ Shooter Asset Library](https://github.com/Touhid-HZ/shooter-asset-library).

That library identifies the included Kenney and Quaternius packs as **CC0 1.0 / public domain**.
The game uses a small mobile-friendly subset of those GLB models:

- Buildings: Kenney City Suburban and City Industrial
- Trees, rocks, cliff and bush: Kenney Nature and Quaternius Nature 150
- Weapon display models: Quaternius Guns 50 and Kenney Weapon

CC0 permits use, modification and redistribution, including in commercial projects, without
mandatory attribution. Credit is retained here as a courtesy. See the source library's
`ATTRIBUTION.md` and `LICENSE` for its full pack-level details.

These are optimized/stylized game assets, not photogrammetry or PUBG-owned assets.


## Level-by-level CC0 assets
Additional Kenney/Quaternius assets from `Touhid-HZ/shooter-asset-library` are downloaded during the build and bundled offline. These include barricade doorway/window pieces, high border cover, shotgun, Uzi, sniper, machine gun, grenade, and additional assault-rifle models. They are CC0 assets. In-game world props are unlocked visually by campaign level; the existing weapon inventory and firing logic remain separate.
