# Birdy and the Hollow Crown

A browser action-adventure inspired by *Cult of the Lamb*. Everyone in the forest is a cute talking animal, and the Hollow King has put bone masks on most of them. You are Birdy. Make friends, borrow their skills, break the masks, take the crown.

## Play online

- Original edition: https://morisil.github.io/birdy/
- 3D edition: https://morisil.github.io/birdy/3d/

## Play locally

Open `index.html` in a browser. There is no build step and nothing to install.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD or arrows | Drag on the game |
| Swing | Click or J (hold to combo) | Swing |
| Dodge | Space, Shift or right click | Dodge |
| Talk, use | E | Tap the prompt |
| Friend skills | 1 to 4 | Tap the portrait |
| Friends book, pause, mute | B, Esc, M | Buttons |

## The 3D edition

Open `3d/index.html`. It is the same story, cast and rules, rebuilt in a 3D world: every critter and prop is a toon-shaded model built in code from the original colours, and the map has hills, water and shadows. **Q** and **R** turn the camera and the mouse wheel zooms; on a touch screen, a second finger turns the camera. The first edition is unchanged, and the two keep separate saves.

## How to win

1. Befriend animals. Five give you a task; four want to be beaten in a duel first. Each friend shares a skill, and one can walk and fight beside you.
2. Clear the four camps. Each has three waves and a captain who holds a seal.
3. With four seals and at least four friends, the court gate opens. Defeat the Hollow King.

Spend embers at the shrine by the hearth on hearts, damage and bond. Progress is saved in the browser.

## Code

Plain scripts on a 2D canvas, loaded in this order:

- `js/art.js`: critters, trees and props, all drawn in code
- `js/audio.js`: synthesised sound and music
- `js/data.js`: cast, enemies, skills, places and balance numbers
- `js/world.js`: seeded map and painted ground
- `js/combat.js`: enemy moves, skills, arenas
- `js/quests.js`: dialogue, tasks, duels, ending
- `js/ui.js`: HUD, dialogue box, menus, saving
- `js/main.js`: input, main loop, rendering

The 3D edition lives in `3d/` and has its own copy of the game logic, so the two can grow apart. What differs:

- `3d/js/core.js`: shared helpers and the names of scenery models
- `3d/js/models.js`: toon and ink materials, the geometry kit, the critter rig, portraits
- `3d/js/scenery.js`: terrain, trees, water and buildings
- `3d/js/view.js`: game state to 3D scene, camera, light, speech bubbles
- `3d/vendor/`: three.js r159 (MIT)
