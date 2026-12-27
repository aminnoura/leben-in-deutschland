# What the licence covers

The [MIT licence](LICENSE) covers the source code of this project. It does **not** cover:

- **The German test questions and answers** in `assets/js/`. They come from the official question catalogue (*Gesamtfragenkatalog*) of the Federal Office for Migration and Refugees ([BAMF](https://www.bamf.de)).
- **The question images** in `assets/images/app/` (maps, flags, coats of arms, ballot papers). They come from the same catalogue. Using coats of arms and other official symbols can be restricted by law.
- **The app's name, icon and logo.** If you publish your own version, please give it a different name and icon, and use your own bundle ID and Expo project.

## Photos that are not included

The catalogue uses photographs for questions 55, 70, 181, 216 and 235. Their rights may belong to photographers or agencies, so this repository contains placeholders instead. The questions still work.

If you have the right to use the photos, save them as `private-images/055.png`, `070.png`, `181.png`, `216.png` and `235.png`. The build picks them up automatically (see `metro.config.js`), and git ignores the folder.

## Not an official app

This is an independent, private project. It is not affiliated with, endorsed by or connected to BAMF or any other German authority.
