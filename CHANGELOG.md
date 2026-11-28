# Changelog

## 1.0.2

- Fixed: worlds using the pack were flagged as "experimental settings", so Realms would not
  load them and singleplayer showed a warning when opening the world. The cause was the
  Esc-menu / Quick Actions shortcut, which needed a dialog file; any such file counts as
  experimental. The shortcut is removed: use `/trigger shop` and `/trigger balance` (or the
  clickable buttons in the welcome message).
- The build now refuses to include anything except functions, so this cannot come back.

## 1.0.1

- Fixed: the "Sell my backpack" preview did not update when you moved items in or out of
  your backpack while it was open. It now refreshes live (the sale itself was always correct).
- Fixed: the same for "You carry" and the SELL ALL button on an item's page.

## 1.0.0 — first public release

For Minecraft Java Edition 26.3.

- Chest shop opened with `/trigger shop`: a 6-row double chest with 1,535 items in
  10 categories and 62 sub-categories, 45 items per page.
- Item page with amount buttons (−64 to +64), Buy, Sell and Sell all.
- "Sell my backpack" with confirmation; hotbar, armour and enchanted, renamed or damaged
  items are never sold.
- Prices derived from vanilla recipes, with an automated check that no recipe can be bought,
  crafted and sold at a profit.
- Progression unlocks for iron, diamond, Nether, trial-chamber, netherite, End, dragon and
  beacon items.
- Automatic earnings for mining, digging, chopping, harvesting, breeding, fishing and killing
  monsters, with Silk Touch and re-placed blocks excluded.
- `/trigger balance`, an Esc-menu and Quick Actions entry, and a small API for other packs.
- A wallet from the earlier "Economy" data pack (`currency` score) is carried over.
