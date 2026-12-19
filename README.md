# Pocket Mortys Wiki

A wiki made of plain files. Every Morty page is built automatically from the game's own JSON files, and you can add notes to any Morty by writing a small text file. This README explains what each part is for and why.

## Where things live

| Folder | What it is | Do you edit it? |
|---|---|---|
| `game-data/` | The raw game JSON files (`MortyInfo.json`, `mpMortyInfo.json`, `AttackInfo.json`, `EN.json`). | Replace them after a game update. |
| `docs/public/assets/MortyFront/` | Morty images, named like `MortyStrayCatFront.png` (the game's asset name plus `Front.png`). | Add images here. |
| `notes/mortys/` | Optional extra notes for a Morty, one file per Morty, e.g. `051-stray-cat-morty.md`. | Yes, write whatever you like in Markdown. |
| `docs/.vitepress/config.mjs` | Site name and the top-bar dropdown menus. | Rarely. |
| `docs/.vitepress/lib/gamedata.mjs` | The code that turns the raw JSON into readable data. | Only when the game's data format changes. |
| `docs/.vitepress/theme/` | The look of the site (`style.css`) and its page parts (`components/`). | When you restyle. |

Why it works this way: the site never stores a copy of the game data in the pages. It reads `game-data/` every time it is built, so fixing or updating the data fixes every page at once.

## Run it on your computer

1. Install Node.js (the "LTS" version) from nodejs.org. The site is built with it.
2. Open a terminal in this folder and run `npm install`. This downloads the tools the site needs, once.
3. Run `npm run dev`. It prints an address like `http://localhost:5173`; open it. Edits show up as you save.
4. After adding or removing images in `MortyFront/`, stop (`Ctrl+C`) and run `npm run dev` again so the site notices.

## Morty images that do not show

Run `npm run check-images`. It lists every Morty that has no image, every image file that matches no Morty, and its best guess for which file belongs to which Morty. Capital letters and `.png`/`.webp` do not matter. If a file simply has a different name, add a line to `game-data/image-overrides.json`, for example `{ "MortyBirdperson": "SomeOtherName.png" }`, then restart `npm run dev`.

## Add notes to a Morty

Create `notes/mortys/<page-name>.md`. The page name is the end of the Morty's address, for example `https://yoursite/mortys/051-stray-cat-morty` uses `051-stray-cat-morty.md`. Everything in the file appears under "Notes and tips". Every Morty page also has an "Add notes" link that opens GitHub's editor for exactly this file.

## Emotes

Put an image in `docs/public/assets/emotes/` and use its file name between colons in any markdown page or notes file. For example `male.png` is written `:male:`. Capitals do not matter, and `.png`, `.gif`, `.webp`, `.jpg` and `.svg` all work. If no image has that name, the text stays as typed. Emotes are not applied inside code (between backticks). After adding a new emote while `npm run dev` is running, save the markdown file again to see it.

## Update after a game update

Replace the four JSON files in `game-data/` and save. New Mortys get pages automatically and existing notes are untouched.

## Put it on GitHub (private) and publish later

1. Unzip this folder, then create a new **private** repository on github.com. Don't tick "add a README". The repository name becomes part of the site address.
2. Easiest upload: install GitHub Desktop, choose File > Add local repository, pick this folder, then "Publish repository" with "Keep this code private" ticked. It uploads hidden folders like `.github` correctly and handles hundreds of images, which the website uploader does not.
3. After that, to save changes: edit files, open GitHub Desktop, write a short summary, click "Commit to main" then "Push origin".

A free GitHub account only publishes Pages sites from public repositories, so while the repository is private you view the site on your own computer with `npm run dev`. When you are ready to go live:

1. Make the repository public (Settings, bottom of the page), or move to a paid plan that allows Pages from private repositories. Either way the published site itself is public.
2. In Settings > Pages, set Source to "GitHub Actions".
3. In `.github/workflows/deploy.yml`, follow the comment at the top to turn on automatic publishing.
4. Your address will be `https://YOUR-NAME.github.io/REPO-NAME/`. After this, every save to `main` rebuilds and republishes the site.

## Not built yet

Attacks, items and other database pages, the calculators, custom emotes, "where found" information, and the guides. The top-bar menu in `config.mjs` is where new sections get added.
