# Vanilla Economy

**A chest shop and activity earnings for singleplayer Minecraft — no mods, no plugins, no cheats.**

Server economy plugins give you a `/shop` chest full of items and pay you for mining and
fighting. Singleplayer has never had that. Vanilla Economy brings it to any Java Edition world
as a plain data pack.

- **A 6-row chest shop** with 1,535 items in 10 categories and 62 sub-categories
- **Coins for playing**: mining, digging, chopping, harvesting, breeding, fishing and fighting
- **Fair prices**: everything craftable is priced from its real recipe, so there is no
  buy → craft → sell money loop
- **Safe selling**: your hotbar, armour and enchanted, renamed or damaged items are never sold
- **Progression**: Nether, End and boss items unlock in the shop once you reach that stage

Requires **Minecraft Java Edition 26.3**.

**Download:** [Modrinth](https://modrinth.com/datapack/vanilla-economy) · [GitHub releases](../../releases) ·
**Website:** [vanilla-economy.github.io/vanilla-economy](https://vanilla-economy.github.io/vanilla-economy/)

## Install

1. Download `Vanilla-Economy-<version>.zip` from
   [Modrinth](https://modrinth.com/datapack/vanilla-economy) or the [releases](../../releases) page.
2. Put the zip (do not unzip it) into your world's `datapacks` folder:
   `.minecraft/saves/<your world>/datapacks/`
3. Open the world. You start with **250 coins**.

For a new world: **Create New World → More → Data Packs**, then drag the zip into the window.

## How to use it

| Command | What it does |
|---|---|
| `/trigger shop` | Places the shop chest in front of you. Right-click it to shop. Run it again to put it away. |
| `/trigger balance` | Shows how many coins you have. |

Triggers work in survival worlds without cheats. The welcome message when you join also has
clickable buttons for both.

**In the shop**

1. Click a category, a sub-category, then an item. Hover an item to see its buy and sell price.
2. Change the amount with the red and green panes (−64, −16, −1, +1, +16, +64).
3. Click **BUY** (emerald block), **SELL** (redstone block) or **SELL ALL** (hopper).
4. The arrow goes back. The barrier closes the shop.

**Sell my backpack** on the first page sells everything sellable in your backpack at once,
after you confirm.

The chest needs two free blocks in front of you at head height. It removes itself when you
close it, walk more than 8 blocks away, or leave it idle for 5 minutes. Anything you put into
it by mistake is handed back.

## Earning coins

You are paid automatically, with a small `+N` above your hotbar.

| Activity | Coins |
|---|---|
| Dirt, netherrack | 0.1 each |
| Stone, deepslate, sand, gravel and similar | 0.2 each |
| Clay | 0.6 |
| Logs and nether stems | 1 |
| Coal and copper ore 3 · quartz 4 · redstone 5 · iron 6 · lapis 7 · gold 9 | |
| Emerald ore 30 · diamond ore 40 · ancient debris 200 | |
| Obsidian, amethyst clusters | 3 |
| Harvested crops (wheat, carrots, potatoes, beetroot, melons, pumpkins, sugar cane, cactus, bamboo, nether wart, cocoa) | 0.2 – 1.2 |
| Breeding animals 2 · each fishing catch 8 | |
| Monsters | 2 (silverfish) to 30 (evoker) — zombie 6, skeleton 7, creeper 9, enderman 10 |
| Bosses | elder guardian 200, warden 500, wither 1,000, ender dragon 2,000 |

Fractions add up: ten stone blocks make 2 coins.

To keep it fair, two things pay nothing: ores mined with a **Silk Touch** tool (the ore could
just be placed again), and crops broken before they are ripe or blocks placed and broken again.

## Prices and selling

- Raw materials have hand-set prices. Every craftable item is priced from its cheapest vanilla
  recipe, so a crafted item is always worth what goes into it.
- Selling pays **50%** of the buy price.
- Only plain, untouched items are bought back. Enchanted, renamed and damaged items are never
  counted or taken, so selling "Diamond Sword" cannot take your enchanted one.
- Enchanted books, a selection of potions and firework rockets can be bought but not sold.

**Unlocks.** Iron, diamond, Nether, trial-chamber, netherite, End, dragon and beacon items can
only be bought after you have reached that stage (tracked with vanilla advancements). A locked
item shows what unlocks it. Selling always works.

## Changing the rules

These need cheats or operator rights.

```
/scoreboard players set #start ve.cfg 250      coins a new player starts with
/scoreboard players set #sellpct ve.cfg 50     selling pays this % of the buy price
/scoreboard players set #paypct ve.cfg 100     earnings from activities, in %
/scoreboard players set #prog ve.cfg 0         0 = nothing locked, 1 = unlock with progress
/scoreboard players add <player> ve.bal 1000   give a player coins
/function vanilla_economy:uninstall            remove every score and all stored data
```

**For other data packs and command blocks** (run as a player):

```
function vanilla_economy:api/give {amount:100}
function vanilla_economy:api/take {amount:100}   fails, and takes nothing, if they cannot pay
function vanilla_economy:api/balance             returns the balance
```

## Compatibility

- Built and tested for **Java Edition 26.3** (data pack format 121). Older versions are not
  supported because 26.3 changed several data formats. Newer versions are untested.
- Works in singleplayer and LAN worlds. Every player has their own wallet and shop chest.
- **Realms:** since 1.0.2 the pack contains only functions, so it no longer marks worlds as
  using "experimental settings", which Realms refuses to run. Java Realms has no way to add a
  data pack to a running Realm: put the zip in a local world's `datapacks` folder, open the
  world once, then upload it to the Realm (Realm settings → replace world). To update the pack
  later, download the world, swap the zip, and upload it again.
- Uses its own namespace (`vanilla_economy`) and the trigger names `shop` and `balance`. Another
  pack that also defines `/trigger shop` would conflict.

## Building from source

The pack is generated by Node.js scripts from the game's own data, read from your local
Minecraft installation. Nothing is downloaded.

Requirements: Node.js 22+, and Minecraft Java 26.3 installed and launched once with the official
launcher (that installs the game files and the Java runtime the tools use).

```
npm run extract    read items, recipes, tags and command syntax from your 26.3 install
npm run build      generate dist/Vanilla-Economy-<version>.zip
npm test           boot a local headless 26.3 server with the pack and run ~1,900 checks
npm run world      generate a fresh test world with the pack installed
npm run prices     print the catalog and its prices
```

`npm test` starts a server bound to 127.0.0.1 from your installed game files, in `cache/server`.
Running a Minecraft server means accepting the
[Minecraft EULA](https://www.minecraft.net/eula), which the test script does for that folder.

| Path | Contents |
|---|---|
| `src/catalog/` | Base prices, exclusions, unlocks (`data.mjs`), categories, the pricing engine |
| `src/modules/` | The pack itself: core and wallet, catalog database, chest shop, earnings |
| `tools/` | Game data extraction, zip and SNBT writers, test server and test suite |
| `docs/` | [How it works](docs/how-it-works.md), the [playtest checklist](docs/PLAYTEST.md) |
| `site/` | The website, published to GitHub Pages by `.github/workflows/pages.yml` |

To change prices, edit `src/catalog/data.mjs`. The build fails if any item ends up without a
price or if any recipe could be bought, crafted and sold at a profit.

## License and disclaimer

[MIT](LICENSE).

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
