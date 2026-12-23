# Land or Die • Flight Playtest 0.9

This is a complete fresh-install package. All three aircraft are unlocked. This is a fictional arcade game for WebXR, modern desktop browsers and touchscreens.

## First install

1. Extract the entire archive. Put the files and folders inside it at the top level of your GitHub repository. You should see Dockerfile alongside public, vendor, tests, package.json and server.js. Upload all folders.
2. On Render create a Web Service linked to the branch you uploaded. Choose Docker. Leave Root Directory blank and set Dockerfile Path to `./Dockerfile`. The optional health check is `/health`. No secrets or additional commands are required.
3. Open the HTTPS service address in the Quest browser. Pick a plane and a mode, start the flight and choose Enter VR. This button appears only when the browser reports support for immersive VR. Choose Performance mode before entering VR to reduce resolution.
4. To play with a friend, both players open the same service. One chooses Host crew and Create room. The other chooses Join crew and enters the five-character code on the pilot's display. Both can then enter VR. Share room codes privately.
5. Keep one service instance for multiplayer. Rooms, short codes and the multiplayer score list live in the server process. A service restart clears them. If the cabin player leaves, the pilot can continue and the seat reopens. Leaving as pilot ends the room.

For local desktop testing, run `node server.js` in this folder using Node 22 or newer. Open `http://localhost:10000`. Both Three.js and ws are included with their licenses. No package installation or third-party CDN is needed. Run `npm test` for simulation and server tests. The server uses the PORT environment variable with 10000 as its fallback. GitHub Pages alone cannot run this room server.

## Your first flight

Choose Training and the Kestrel 42. Use the on-screen hints and the green marker. In this arcade game, build speed to about 35–45 m/s, pitch up briefly and tap LEVEL to steady the nose. The plane keeps moving when you enter the cabin. Level assist never chooses a route or lands for you.

The instrument panel shows altitude above the game plane, speed, vertical speed, gear, flaps, power, fuel, distance and direction. The side displays show passenger status and the direction to the destination. The amber dot goes at the top of the navigation circle when heading toward the airport.

To finish a route, touch down on the destination strip with the gear fully down. Keep game speed at or below 54 m/s, vertical descent at or below 8 m/s and bank close to level. A soft touchdown in open terrain at or below 39 m/s counts as a field landing. Only the designated runway completes the route. Overrunning a runway while still on the ground can lead to a collision. These rules are invented for this game and have no real aviation use.

| Action | Quest Touch | Desktop |
|---|---|---|
| Increase or decrease power | Left stick forward or back | E or Q |
| Pitch and steer in the seat | Right stick | Arrows or WASD |
| Brake on the ground | Left trigger | Space |
| Select a cockpit button | Aim and press trigger | Click |
| Hold yoke or throttle | Aim, squeeze grip and move the controller | Arrows and E or Q |
| Gear / flaps / Level | Cockpit or X → Switches | G / F / L |
| Seatbelt sign / announcement | BELTS / CALL | B / I |
| Walk cabin or return to pilot seat | B as pilot | C |
| Move / strafe when walking | Left stick | WASD |
| Look or turn | Headset and right stick | Drag to look, left and right arrows to turn |
| Choose tools and passengers | X → Tools or Passengers | T or H |
| Use selected repair tool | A or USE TOOL | R |
| Chase view | Y | V |
| Flight menu | X | Esc or Menu |
| Leave a stopped aircraft / arcade glide | X → Exit aircraft or Glide | X or P |
| Restock while parked on a runway | X → Restock | Z |

During touch play use the round pad, +/− buttons, swipe to look and tap the action bar or Menu. To re-center a dragged desktop view, double-click the scene. If the plane stops responding in chase view, check that you still occupy the pilot seat.

## Crew handbook

- The pilot flies. The second player handles the cabin. Solo help automatically tends to calls and faults while airborne. The helper never flies the plane.
- Look for an amber call lamp. Select a passenger with an empty hand to talk, or select a sandwich or water and then the passenger. Each passenger has individual calm and requests. If anyone reaches zero, a 12-second irreversible cockpit emergency begins. A landing before the timer runs out can save the flight.
- Take a tool from the rear rack using the trigger or grip. You can also use the Tools list. Select the matching tool and use it twice per fault. The live display shows progress. The service bay is an enclosed side platform. Return to the cabin through its RETURN button. Grip selections release when you let go. Menu selections stay equipped until changed.
- Overhead bins, a movable food cart, working wipers, seatbelts, cabin lights, temperature controls and announcements are available. Blackwing's Aurora switch creates an in-game light display. Optional spoken announcements use the browser's installed voice service where available.
- Arcade Glide becomes available once the game altitude is at least 10 m. Your canopy opens automatically. Use your movement controls to steer. On the ground you can walk, use Drive cart and explore the simple terminal and hangar. Pickup brings you beside a parked aircraft. Use Board nearby. If the pilot glides away while airborne, the aircraft keeps moving unattended. Use Restart if stranded.
- Flight plan returns to the browser menu. In a crew room only the pilot can pause, resume or restart. The host can use Pause flight while coordinating with a friend. In solo, opening the desktop menu pauses the game. The VR action panel keeps the simulation running until Pause flight is selected.

## Modes and records

Training has a clear short route. Easy and Medium add changing weather and failures. Hard and Nightmare add city approaches, narrow strips and increasingly frequent failures. Free Flight has no scheduled emergencies. Custom Flight configures the world seed, weather, call interval, passenger count, city, route length and night start.

Endless sets another destination each time you reach the current one. Restock and continue. Terrain streams in repeating airport regions with seeded variations. Long runs are subject to normal browser and floating-point limits.

Solo progress autosaves approximately every 15 game seconds and when returning to the flight plan. Resume on the same browser and site. This build uses a separate save slot from the expanded prototype. A new solo flight replaces this slot when it saves. Crew flights are temporary. Flight log stores personal bests, recent results, local XP and the most recent recorded flight. Exterior replay reconstructs the aircraft path and weather. It retains up to about an hour of recent samples, depending on frame rate and available browser storage. Replays exclude cockpit interactions, sound and avatar motion. The server shows the ten longest qualifying Endless room runs after the host exits, restarts or ends a flight, using anonymous tags.

For testing, choose Settings → Test console, enter 0911, then start a solo flight and open Menu → Test console. The code is a convenience switch. It grants no server privileges. Test actions disable new scores and saves for that run. The console includes weather, all 20 faults, a passenger call, supply refill and a preset final approach.

## Verification and limits

Local tests cover all three aircraft from departure to a designated arrival, collision responses, gear, stability, passenger needs and panic, repair controls, Endless progression, generated terrain, two WebSocket clients, crew actions, restart, disconnection and rejoining. Chromium checks also exercised simulated headset inputs, moving through the cabin, room synchronization, glide, a ground cart, local resume and replay.

The aircraft, people, weather and scenery use original low-poly graphics. Collisions use simplified volumes. The crew avatars approximate tracked poses. The intercom uses preset calls. No voice chat, paid upgrades, permanent online accounts or permanent global score service are included. This version has not been tested on physical Quest hardware or on a live Render service.
