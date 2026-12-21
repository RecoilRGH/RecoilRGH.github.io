# PrizmMC Schematic Porter

Bring Java Edition builds to **Minecraft Xbox 360 Edition**.

The Schematic Porter turns a Java schematic into a file the PrizmMC mod menu can place in your world in seconds. Drop in a build, check what changed, download it, copy it to the console and place it from the menu.

Everything runs in your browser. Your files are never uploaded anywhere.

## What it accepts

| Format | Made with |
|---|---|
| `.litematic` | Litematica (all regions are joined into one build) |
| `.schem` | WorldEdit, Sponge schematic versions 1 to 3 |
| `.nbt` | Structure blocks |

Builds made in **Java 1.13 to 1.16** port best, because Xbox 360 Edition has about the same blocks as Java 1.13. Newer builds work too; their newer blocks are swapped for close matches.

## What it does for you

- **Swaps blocks the console doesn't have.** Deepslate becomes cobblestone or stone bricks, copper becomes terracotta, azalea leaves become oak leaves, and so on. Stairs, doors, logs and slabs keep the way they face.
- **Trims empty space** around the build.
- **Keeps it inside the console's limits**, folding rarely used block variants into close matches when a build has too many.
- **Shows you everything first:** size, block count, a top view, and a list of every block that was swapped or left out.

## Limits

| | |
|---|---|
| Width and length | up to 512 x 512 blocks |
| Height | up to 256 blocks |
| Total box | up to 4,000,000 blocks |
| Block types | up to 254 |
| Builds in the menu | up to 16 at a time |

Chests, signs and banners are placed empty: their contents and text are not carried over.

## Using it

1. Open the page and drop in your schematic.
2. Check the report, pick a short file name and download it.
3. Download `blocks.map` from the page once.
4. Copy both files to `HDD:\Prizm\MC\Schematics\` on the console.
5. In a creative world where you are the host, open the menu with **LT + D-Pad Up**, go to **Player > Schematics**, choose **Refresh List**, pick your build, **Load**, check it with **Show Preview**, then **Place Build**.

## Requirements

- A modded (RGH/JTAG) Xbox 360 running Minecraft Xbox 360 Edition, final title update.
- The PrizmMC mod menu.

---

Not affiliated with Mojang or Microsoft.

## Textures tab

Drop a Java texture pack `.zip` (or pick its unzipped folder), name it, and download `<name>.zip`. Unzip it and copy the `<name>` folder into `HDD:\Prizm\MC\Textures\Ported\` on the console, then choose it under **Weather > Textures > Ported Packs > Texture Pack** and switch **Use Pack** on. Each pack is a folder there; the page makes one holding `Blocks.raw`, `Entities.pak` and `HUD.bin`. Blocks go in `Blocks.raw`; mobs, animals, chests, boats, paintings and item pictures go in `Entities.pak`. Hearts, food, the armor bar, hotbar, XP bar, bubbles and worn armor go in `HUD.bin`. Old pack names (`textures/blocks`, `textures/items`, `gui/icons.png`, `models/armor`) are understood. Menu screens and (for 1.13 and newer packs) particles are not ported. Anything the pack does not cover keeps the game's own picture.

The Pixel Art tab turns a picture into a `.litematic` made of concrete, wool and terracotta.
