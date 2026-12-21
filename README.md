# Pocket Mortys Wiki

An archive of Pocket Mortys game data. Multiplayer shut down in April 2026, so the game will not change again and this wiki does not need to follow game updates. It records the data as it was.

The wiki is made of plain files. Every Morty page is built automatically from the game's own JSON files plus the multiplayer numbers measured for this wiki, and you can add notes to any Morty by writing a small text file. This README explains what each part is for and why.

## Where things live

| Folder | What it is | Do you edit it? |
|---|---|---|
| `game-data/` | The raw game JSON files (`MortyInfo.json` is campaign data, `mpMortyInfo.json` multiplayer, plus `AttackInfo.json` and `EN.json`). | Only to fix a wrong value. |
| `game-data/multiplayer/` | Multiplayer numbers the game files do not have: `AllSpawnsMP.txt` (where each Morty spawned and how often), `MortyXPsMP.txt` (multiplayer Base XP), `MortyStatsMP.csv` (only its Where Found column is used) and `spawn-overrides.json` (hand-written entries, such as Pocket Sized Morty's unknown spawn rate). | Only to fix a wrong value. |
| `docs/public/assets/MortyFront/` | Original Morty images, named like `MortyStrayCatFront.png` (the game's asset name plus `Front.png`). | Add images here. |
| `docs/public/assets/MortyBack/` | Back pictures, named like `MortyAcidRainBack.png`. Tapping the front picture on a Morty page shows the back. | Add images here. |
| `docs/public/assets/OverworldSprites/` | Walking sprites in `Down/`, `Side/` and `Up/`, named like `MortyAcePilotDown_1.png`. Any number of frames works. | Add images here. |
| `docs/public/assets/emotes/` | Small images used as emotes, including `male.png`, `female.png` and every Morty icon. | Add images here. |
| `docs/guides/` | Knowledge & Guides pages, one `.md` file per page. | Yes, add and edit pages. |
| `docs/calculators/` | The calculator pages. The maths is in `docs/.vitepress/theme/lib/calc.js`. | Rarely. |
| `notes/mortys/` | Optional extra notes for a Morty, one file per Morty, e.g. `051-stray-cat-morty.md`. | Yes, write whatever you like in Markdown. |
| `docs/.vitepress/config.mjs` | Site name and the top-bar dropdown menus. | Rarely. |
| `docs/.vitepress/lib/gamedata.mjs` | The code that turns the raw JSON into readable data. | Only when the game's data format changes. |
| `docs/.vitepress/theme/` | The look of the site (`style.css`) and its page parts (`components/`). | When you restyle. |

Why it works this way: the site never stores a copy of the game data in the pages. It reads `game-data/` every time it is built, so fixing a value fixes every page at once.

## Campaign and Multiplayer on Morty pages

Each Morty page has a Campaign / Multiplayer switch under the picture. It starts on Campaign, and the browser remembers the last choice for the next page. Nothing appears in both modes:

- **Campaign:** the badge requirement (how many badges you need before the Morty can spawn), or "Does spawn: No" when `MortyInfo.json` has -1 or blank; whether it's in Blips & Chitz capsules (`includeingacha` in `MortyInfo.json`); Unique (it neither spawns nor is in capsules); and the campaign Base XP from `MortyInfo.json`.
- **Multiplayer:** the dimensions it spawned in with each spawn chance (from `AllSpawnsMP.txt`), how many are needed to evolve, the multiplayer Base XP (the Base XP column of `MortyXPsMP.txt`), and Where found from `MortyStatsMP.csv` (split at each `|`). For #422 and #480 the CSV's minus-numbered rows are used, because they match the spawn data. The "Needs" numbers in the evolution chain also only show in this mode.

The All Mortys list has the same switch. Campaign adds the campaign Base XP and Badges columns; Multiplayer adds multiplayer Base XP, To evolve and Spawn chance. Spawn chance shows each Morty's highest chance and the dimension it's from, so sorting the column lists the most and least common Mortys (click the heading again to flip the order). Mortys that never spawn, or whose rate was never measured, always sort last.

The list's **Where found** drop-down filters by tick boxes, and its options follow the switch. Campaign offers Spawns in the wild, Blips & Chitz capsules and Unique. Multiplayer offers each dimension and each Where found entry from `MortyStatsMP.csv` ("LvL5 Capsules" is merged into "LvL 5 Capsules"). A Morty shows only if it matches every ticked box, and each mode keeps its own ticks.

The bars next to base stats run from the lowest to the highest value any Morty has for that stat, so the weakest Morty has an empty bar and the strongest a full one.

World numbers in `AllSpawnsMP.txt` map to dimension names in `docs/.vitepress/lib/gamedata.mjs` (`WORLDS`): 1 Mortyland, 2 Plumbubo Prime 51b, 3 Mortopia, 4 GF Mortanic, 5 Anime Dimension, 6 Anatomy Park, 7 Froopyland.

## Run it on your computer

1. Install Node.js (the "LTS" version) from nodejs.org. The site is built with it.
2. Open a terminal in this folder and run `npm install`. This downloads the tools the site needs, once.
3. Run `npm run dev`. It prints an address like `http://localhost:5173`; open it. Edits show up as you save.
4. After adding or removing images in `MortyFront/`, stop (`Ctrl+C`) and run `npm run dev` again so the site notices.

The `npm run dev` preview is only for your own computer. Don't start it with `--host` or open its port to the internet: the preview tool (Vite) has known security holes when other people can reach it. The finished site that GitHub Pages publishes is plain files and is not affected.

## Attacks on Morty pages

The attacks table follows mortyBot.py's lookup command, laid out like pocketmortys.net. Each action of a move gets its own line across the Type, Target, Power and Accuracy columns. A move with several actions shows the bot's markers: ▶️ means the move keeps going even if that action misses, and ⏹️ means the rest of the move is skipped if it misses (an action written `Accuracy:0.9:false` in `AttackInfo.json`). Tapping or hovering a marker, or the names Crit chance, Next attack crit and Next attack, shows an explanation. Tapping an attack opens its description from `EN.json`, plus a button for the attack database. The button says "coming soon" until you set `attackPages: true` in `docs/.vitepress/config.mjs`; after that it links to `/attacks/<attack-name>`.

## Why every Morty looks the same size

The official pictures come in many sizes with different amounts of empty, see-through space around them. The files are never changed. Instead, when the site is built it measures where the Morty actually is inside each picture, and every page shows only that part, scaled to fit a square. So a tall Morty fills the square's height and a wide Morty fills its width, wherever it sits in its file. The measurements are saved in `docs/.vitepress/cache/image-bounds.json` so later builds are fast, and a picture is measured again whenever you replace it. The code is in `docs/.vitepress/lib/imagebounds.mjs` (measuring) and `docs/.vitepress/theme/lib/crop.js` (showing).

## Morty images that do not show

Run `npm run check-images`. It lists every Morty that has no image, every image file that matches no Morty, and its best guess for which file belongs to which Morty. Capital letters and `.png`/`.webp` do not matter. If a file simply has a different name, add a line to `game-data/image-overrides.json`, for example `{ "MortyBirdperson": "SomeOtherName.png" }`, then restart `npm run dev`.

## Add notes to a Morty

Create `notes/mortys/<page-name>.md`. Notes show near the top of the Morty page, above Attacks; an empty notes file shows nothing. The page name is the end of the Morty's address, for example `https://yoursite/mortys/051-stray-cat-morty` uses `051-stray-cat-morty.md`. Everything in the file appears under "Notes and tips". Every Morty page also has an "Add notes" link that opens GitHub's editor for exactly this file.

## Emotes

Put an image in `docs/public/assets/emotes/` and use its file name between colons in any markdown page or notes file. For example `male.png` is written `:male:`. Capitals do not matter, and `.png`, `.gif`, `.webp`, `.jpg` and `.svg` all work. If no image has that name, the text stays as typed. Emotes are not applied inside code (between backticks). After adding a new emote while `npm run dev` is running, save the markdown file again to see it.

The site also uses some emotes by name:

- **Gender:** `male` and `female` show next to the gender on every Morty page.
- **Attack icons:** `normaltype`, `rocktype`, `papertype` and `scissorstype` for typed attacks, `buff` and `debuff` for stat changes, `poisoned`, `paralyzed`, `absorb`, and `regenrock`, `regenpaper` and `regenscissors` for typed absorbs. Without the file, the word shows on its own.
- **Rarity and types:** `CommonStar`, `RareStar`, `EpicStar`, `ExoticStar` (replace the coloured dot), and the four type emotes above inside every type label.
- **Other labels:** `hpstat`, `attackstat`, `defensestat`, `speedstat` (base stats), `badge` (badge requirement), `xp` (Base XP), `evolve` (number to evolve), `shiny` and `pulsing` (the effect buttons), and one per dimension: `mortyland`, `plumbuboprime51b`, `mortopia`, `gfmortanic`, `animedimension`, `anatomypark`, `froopyland`.
- **Morty icons:** the Morty list shows each Morty's icon, named as the 3-digit number plus the English name with a final " Morty" dropped and spaces and punctuation removed. So `001Morty.png` is Default Morty, `564PocketSized.png` is Pocket Sized Morty and `475MrStabby.png` is Mr. Stabby Morty. Punctuation in the file name doesn't matter, so `323MortyJr..png` and `366Beth'sPet.png` work too. A Morty with no icon file shows its front picture instead, or its number if it has no picture either.

## Knowledge & Guides pages

Save guide and notes files as UTF-8 if your editor asks. Files saved as Windows-1252 (some Windows editors do this) are read correctly too, so curly quotes and apostrophes don't turn into � diamonds; `docs/.vitepress/lib/readtext.mjs` handles that.

Every `.md` file in `docs/guides/` is one page and gets a line in the Knowledge & Guides menu. The file name is the menu name, with underscores turned into spaces: `How_to_get_shinies.md` shows as "How to get shinies". The menu is sorted by name.

If the first line of the file has an emote (like `# :rocktype: Rock tips` or a line with only `:rocktype:`), the first emote on that line shows next to the name in the menu and is left out of the page itself. Only emotes that have an image in `docs/public/assets/emotes/` count.

Anyone can add a guide, so guide pages are made safe to edit: HTML written in a guide shows as plain text (so `<Morty name>` appears exactly as typed and can't break the build), and `{{ }}` is not run as code. Markdown and emotes work as usual.

A line that starts with `-# ` (a dash, a hash and a space) shows as small grey text, like Discord's subtext.

Pictures, videos and other files for a guide go in `docs/guides/` next to the guide's `.md` file (subfolders are fine). In the guide, use the file's name:

- Picture (png, jpg, gif, webp): an exclamation mark, then the name in square brackets and the file in round brackets, like `![Shiny Morty](shiny.png)`
- Video (mp4, webm, mov): the same, like `![How to evolve](media/evolve.mp4)`, shows a video player
- Any other file to download: a plain link, like `[Download the save editor](save-editor.zip)`
- A file somewhere else on GitHub: link its raw address, like `[Download](https://github.com/OWNER/REPO/raw/main/path/to/file.zip)`

Capitals in file names matter on GitHub, so `Shiny.PNG` and `shiny.png` are different files. A file name that's wrong or missing shows as a broken picture, and the build prints a "Guide file not found" warning, but the site still builds. Files in `docs/public/guides/` work too, written as `/guides/name.png`. GitHub won't take a single file over 100 MB, and the published site should stay under 1 GB, so keep videos short or link to them on YouTube.

The menu's small "+ Add new page" button opens GitHub's new-file page inside `docs/guides/` with the name `New_page.md` filled in; change it to the page's name. Every guide page ends with an "Edit page" section that opens that file in GitHub's editor. The menu is built when the site starts, so while `npm run dev` is running, restart it to see a new page in the menu.

## Search and the home page

The search box in the top bar finds every page (guides, calculators, All Mortys) and every Morty by name, number, type or rarity, including its notes. It is VitePress's built-in search; `docs/.vitepress/lib/search.mjs` adds the Morty pages to it, because they are made from the game data and have no file of their own.

The home page has three buttons: Morty database, IV calculator and FAQ. Their emotes are `BlankMortyIcon`, `IQEnhancingHelmet` and `MrMeeseek`, set in the `buttons` list at the top of `docs/.vitepress/theme/components/HomePage.vue`. The FAQ button opens `docs/guides/FAQ.md` (capitals don't matter) and says "coming soon" until that file exists. Random picks, Random Morty and the type and rarity counts are at the top of the All Mortys page; tapping a type or rarity there filters the table.

## Calculators

The Calculators menu has the IV, Stat, XP and Disobedience calculators, with tabs above each one to switch between them. The maths is the beta mortyBot's (`ivs_calculator_beta`, `ivs_predictor_calculator_beta`, `stats_calculator_beta`, `xp_calculator_developer`, `base_xp_calculator_developer` and `obedience_calculator_beta`); the layout follows pocketmortys.net. In the IV and Stat calculators, Min (0), Max (65535) or Custom sets the EVs, and Custom adds an EV box to each stat. When the IV calculator can't find some IVs, an "Estimate IVs?" button runs the bot's IV finder, using the Mega Seeds you enter. The XP calculator can either work out the XP from a battle or find a Morty's Base XP from the XP you got. They use the wiki's base stats, which are the same as the bot's stats CSV. The maths is in `docs/.vitepress/theme/lib/calc.js`.

The **Damage calculator** follows the game's own damage code (`MortyDefs.ApplyDamage`, version 2.40.2), with the multiplayer rules agreed for this wiki: the crit chance is 10% plus 1% per point of Crit buff plus the Next attack crit buff, Next attack stacks multiply the damage by 2×, 3×, 4×, 5×, 5.5× and 6× (rounded down), both of those being best guesses because multiplayer battles are worked out on the server, poison takes a tenth of max HP, rounded up, at the end of the turn, and the campaign badge boosts are left out. Picking a Morty is optional (without one, pick the defender's type). The attack box searches by name, the attacker's own attacks first, and only attacks that do damage or poison are listed. Each total also shows its share of the defender's max HP when the HP box is filled in. The "Raid boss" box locks the defender's HP to 30860800 and Defense to 433 and starts the level at 100. Results are laid out like pocketmortys.net: total damage to the enemy and to the attacker, then one box per effect with its min, max and critical damage.

The **EV calculator** counts dazes as 65536 ÷ base stat, rounded up, because each daze adds your own Morty's base stats as EVs and battles fill EVs up to 65536. "Use seeds: Yes" locks the seed boxes and fills in just enough Mega Seeds (2560 EV each) that Attack, Defense and Speed need no more dazes than HP. Levels use the game's XP rules (level L starts at L × L × L XP, wild Mortys give Base XP × level ÷ 7 with the level-gap penalty) and the dimension's average multiplayer Base XP, weighted by spawn chance (Pocket Sized Morty is left out). Training only counts as finished at the first level up after the last daze (the game shows new EVs in the stats on a level up), so every answer has at least one level up. It always shows a finish level: with nothing else entered, the lowest level you can finish at; with a target level, the highest daze level that finishes at or under it. When an entry can't work (for example level 100 comes before the training is done), it says so and suggests the closest daze level that does. Suggestions never use Mortys below level 4, though any daze level from 1 to 100 can be entered. The Custom dimension takes your own Base XP. The IV and Stat calculators' Max EV is 65536 too.

## Put it on GitHub (private) and publish later

1. Unzip this folder, then create a new **private** repository on github.com. Don't tick "add a README". The repository name becomes part of the site address.
2. Easiest upload: install GitHub Desktop, choose File > Add local repository, pick this folder, then "Publish repository" with "Keep this code private" ticked. It uploads hidden folders like `.github` correctly and handles hundreds of images, which the website uploader does not.
3. After that, to save changes: edit files, open GitHub Desktop, write a short summary, click "Commit to main" then "Push origin".

A free GitHub account only publishes Pages sites from public repositories, so while the repository is private you view the site on your own computer with `npm run dev`. When you are ready to go live:

1. Make the repository public (Settings, bottom of the page), or move to a paid plan that allows Pages from private repositories. Either way the published site itself is public.
2. In Settings > Pages, set Source to "GitHub Actions".
3. In `.github/workflows/deploy.yml`, follow the comment at the top to turn on automatic publishing.
4. Your address will be `https://YOUR-NAME.github.io/REPO-NAME/`. After this, every save to `main` rebuilds and republishes the site.

## Download the official assets link

The top bar has a "Download the official assets" link to the Asset Bundle Viewer, where players can download the game's pictures. The address is in the `nav` list in `docs/.vitepress/config.mjs`. The Discord icon beside the GitHub icon is in `socialLinks` in the same file. The small "Create your own shiny pulsing images here" link under the walking sprites goes to the PmShinyEffect page; it's in `docs/.vitepress/theme/components/MortySprite.vue`.

## Not built yet

Attacks, items and other database pages. The top-bar menu in `config.mjs` is where new sections get added.
