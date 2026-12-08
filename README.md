# Forkbound

A small, playable DNA replication adventure with original vector enzyme characters. The molecule view uses a bundled copy of Three.js for real 3D graphics and draggable rotation. No backend, accounts, or paid services are needed to play.

## Play

Public game: https://b1shtream.github.io/forkbound/

For a local preview, install Node.js 22 or later, open a terminal in this folder, and run:

```sh
npm start
```

Open http://127.0.0.1:4317 in a modern browser. The server listens only on this computer. To stop it, press Ctrl+C.

## Controls

- Select an enzyme, then click a DNA site. For polymerase, choose a DNA base before clicking.
- **1 / 2 / 3 / 4:** helicase / primase / DNA polymerase / ligase.
- **A / T / G / C:** select a DNA nucleotide.
- **Enter:** use the selected enzyme at the next available site.
- **Tab + Space:** navigate and activate individual buttons.
- **Esc:** pause or dismiss a dialog.
- **Arrow keys:** move between DNA site buttons when a site has keyboard focus.

Settings include optional sound, reduced motion, and target highlights. Sound is muted by default. All missions are untimed. Progress and settings stay in the current browser's local storage.

## Expeditions

1. **First fork:** a guided eight-base-pair mission.
2. **Fragment forest:** twelve base pairs and three lagging fragments.
3. **The great copy:** sixteen base pairs and four lagging fragments.
4. **Wild-type run:** replayable randomized DNA with eighteen base pairs and shorter fragments.

Earn one to three stars, crew XP, and a rank after each completed mission. All stars represent successful DNA copying; fewer corrections earn more stars. Mistakes provide explanations without losing lives or preventing completion.

## Biology represented

Helicase separates template strands. Primase supplies RNA primers. DNA polymerase requires a primer and extends a 3′ end with complementary DNA, always synthesizing 5′ to 3′. The leading strand extends toward the fork; the lagging strand extends away from it in Okazaki fragments. RNA primers use U instead of T. A cleanup team removes RNA and fills the gaps with DNA. Ligase seals all resulting backbone nicks. The final two daughter DNA molecules each contain an original strand and a new strand: semiconservative replication.

This is a readable teaching model: one fork, short DNA, one-tile primers, and staged enzyme actions. Real primers contain multiple nucleotides; real replication uses many proteins simultaneously. Topoisomerase, single-strand binding proteins, sliding clamps, and proofreading work off-screen. The game does not depict chromosome ends or telomere replication. RNA cleanup intentionally represents a team rather than claiming every DNA polymerase removes RNA primers itself.

Scientific references:

- [OpenStax Biology 2e, basics of DNA replication](https://openstax.org/books/biology-2e/pages/14-3-basics-of-dna-replication)
- [OpenStax Biology 2e, DNA replication in prokaryotes](https://openstax.org/books/biology-2e/pages/14-4-dna-replication-in-prokaryotes)
- [NHGRI, DNA replication glossary](https://www.genome.gov/genetics-glossary/DNA-Replication)

The Amoeba Sisters game-box image inspired the educational premise. It is preserved locally in `references/` and is not included in the published game. All game characters, branding, graphics, and code were created for Forkbound.

## Verification and development

```sh
npm test
```

The gameplay engine is independent of the UI. Tests exercise complete missions, randomized sequences, primer placement, opposite strand extension directions, wrong actions, fork advancement, RNA replacement, and ligation boundaries.

- `engine.mjs`: game rules and mission definitions.
- `game.js`: DOM interface, keyboard input, progress, accessibility, and audio.
- `art.mjs`: original procedural SVG characters and DNA illustration.
- `molecule.mjs`: live Three.js DNA model, 3D enzyme characters, and pointer rotation.
- `assets/three*.js`: bundled Three.js 0.180.0, with its MIT license.
- `style.css`: responsive layout and animation.
- `server.mjs`: dependency-free local static server.

GitHub Pages serves the files directly from `main`, with `.nojekyll` so ES modules are preserved. Updating the game only requires committing and pushing the changed game files. No build command is needed.
