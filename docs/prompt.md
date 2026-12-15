# Original project prompts

This file records the user's project instructions verbatim, including spelling and capitalization. New user prompts should be appended in chronological order. Design interpretations and assistant suggestions belong in the other documents, not here.

## Prompt 1 — Initial concept and development approach

We create a tower defense game using unity and blender or other tools, we will define those later 

For now focus should be on the game mechanics and playability 

The game will have many levels and some story involved.
So let's create all the necessary docs first and initialise new git repo for it

It could be a survival game where humans are shrunken to some few camps 

Our job as a player is to help them survive

This tower defense game also includes player setting barricades by player so as to create custom path for waves of enemies and then when the waves our towers shoot but also we do fight with our guns or weapons, sometimes we take higher ground and fight from there

Tower defense is core of the game
But we also use snipers bombs rpgs etc for other missions between

Like each base camp has some numbers of waves depending on difficulty level and game progression

Then we have some missions where we move from one camp to another and we all kinds of missions

Also for tower defense and our weapons and skills we get upgrades or new towers of tools unlocked on wave completion, special items in camp missions etc
Some missions are mandatory for game progress while other are just there for fun and still give some rewards

We will have all kinds of weird creatures, ai bots, insects, dream monsters etc 
And all the towers would also be absurd like mutated shower head, evolved nail clipper, some creatures etc


So there will be game related docs/game  with gameCore (the idea of game),
Game_mechanics md , 
Game_missions md
Game_weapons.md , game_towers.md
Game_levels.md, game_camps_maps, 
Game_cinematics
Game_story, game_skill_tree (contains all kinds of skills and upgrades, some can branch out and go deeper)


Note that the camps can be in any location, from land (all kinds of terrain like city, village in hills, himalayan like mountains, desert, rainforests with floating homes, undersea camps, 
Camps on space station, on moon, on Mars

So a coherent story binding everything together
Game v1 we start on earth and reach Mars to survive
Next game we come back to take back earth and moon etc part 2 of the game

On missions we fight on roof of flying trains, and other such things, we get lizard drones

For all of these we explore weird and fun ideas like floating boat houses for rainforests, igloos for Himalayas and so on


In docs also prompt.md includes all my prompts 

docs/code folder contains everything implementation related
And general other docs in the docs folder itself 

We will first create docs, explore ideas etc

For implantation firstly we focus on skeleton of game without focusing on any assets , we can be a dot, enemies can be dots of different colours, towers can be shapes and different colours etc

Our final game will be 3d
But first to test playability we create 2d simple rectangle, triangle and stuff 
Where all game logics work

Also docs/sound with music and sound related md files 
Also docs/tests folder 

Our game will also have a mode during development with all rules and features etc where it can be played with only data no visuals, like some kind of system to test game missions and levels only with data driven events which is exactly the same as the actual game but without visuals, i want this so i can let agents play the game without visuals. 
But this mode can also have visuals enabled, when enabled we can see everything like on actual game


Before doing anything tell me if you can create the repo or not, 


We will also create a react app initially which we will use to explore ideas, all game related images, docs, where i can write my own inputs, read your suggestions, select those with icons to add, reject, add our comment with each suggestion

Full app where everything added or suggestions gets added to the this react app, we can also send these listed items(added items, added suggestions etc) all items are shown
So can be sent to be explored for visual design, where these are marked so next iteration images are generated for those, multiple images we can choose, or mark for regeneration with added comments

All data in this react app is stored in files, gets appeneded or removed etc
Everything in docs/temp folder while react app is at root
This react app separates everything properly, while also connects and links everything

Like we can plan on which levels, mission we unlock what skills or towers or weapons etc
Like this app will be full game planning and exploring ideas etc


First tell if you can create a repo or not

## Prompt 2 — Repository and branches

https://github.com/j1qwerty/Tower1.git

Also we create all initial docs in main and then all the planning with dics etc in another branch, so create these two branches and add a readme on main first

## Prompt 3 — Initial documentation

Create all docs including docs for Headless simulation engine
2D playable prototype

While also including my intel prompt on the prompt.md 

## Prompt 4 — Planning studio agent, exploration and art direction

Give me prompt so i can start another agent to create this studio
Along with instructions to read my prompt first initial prompt only and also to throughly explore ideas one at a time, write detailed prompts for image generation for it also

React studio development
Phase 1- create studio react app
Phase 2- explore each and every idea one by one and add suggestions etc
Phase 3 - explore overall game art style such that final game is 3d but if performant and can run on 2gb graphics card also
But the style looks amazing, almond with several images for art style selection

Once we decide an art style then we generate images for everything else in that art style

## Prompt 5 — Next.js studio and saved agent prompt

We are creating next js app instead of react app note this and update and commit while also include the prompt fir studio that you have in a md file

## Prompt 6 — Unity, independent simulation and image commits

okay we are choosing unity and mention this also in docs like the independent **Independent C# simulation engine**  and also all the generated image that you just generated into the proper commit at proper locations
