// Word bank. Keep words family-friendly, drawable, and free of brand/character names.
// Easy: single objects anyone can sketch in seconds.
// Medium: still concrete, but needs a bit more detail or a scene.
// Hard: actions, ideas and compound scenes that need creative drawing.

const EASY = `
apple banana cherry grapes lemon orange pear pineapple strawberry watermelon
carrot corn potato tomato mushroom onion pepper broccoli egg bread
cheese cookie cake donut pizza candy lollipop pie muffin pancake
cat dog fish bird duck frog snake mouse rabbit horse
cow pig sheep chicken bee ant spider snail worm owl
bear lion tiger monkey elephant giraffe zebra whale shark turtle
sun moon star cloud rain snow rainbow tree flower leaf
grass mountain river island volcano cactus rock fire wave lightning
house door window chair table bed lamp clock key lock
cup mug bowl spoon fork knife plate bottle jar box
book pencil crayon scissors ruler paper envelope backpack bag basket
ball kite balloon drum guitar piano bell trumpet whistle dice
car bus train truck boat ship plane bike rocket tractor
hat shoe sock shirt dress glasses ring crown scarf glove
eye nose ear mouth hand foot tooth hair heart smile
phone computer television camera robot ladder umbrella candle bucket broom
ghost snowman pumpkin flag map tent bridge castle anchor sword
`;

const MEDIUM = `
airplane astronaut snow-globe bicycle butterfly treasure-chest campfire dragon dinosaur fireworks
hamburger helicopter igloo jellyfish kangaroo lighthouse mermaid octopus parachute penguin
pirate sandcastle scarecrow skateboard submarine sunflower telescope tornado treasure unicorn
waterfall windmill wizard popcorn toothbrush hammock compass saxophone microscope vampire
zipper peacock flamingo hedgehog porcupine squirrel raccoon dolphin seahorse starfish
crocodile chameleon gorilla koala panda parrot ostrich rhinoceros hippopotamus scorpion
caterpillar ladybug dragonfly mosquito bat lobster crab jellybean pretzel sandwich
spaghetti sushi taco burrito pancakes waffle cupcake milkshake smoothie barbecue
ferris-wheel carousel trampoline swing slide seesaw sandbox playground treehouse snowball
skyscraper pyramid windmill lighthouse cathedral palace stadium airport hospital library
fire-truck ambulance police-car garbage-truck bulldozer crane forklift motorcycle scooter sailboat
canoe kayak hot-air-balloon spaceship satellite parachute jetpack wheelchair stroller wagon
toolbox hammer screwdriver wrench saw drill paintbrush easel sewing-machine vacuum
refrigerator microwave toaster blender kettle frying-pan dishwasher washing-machine chandelier fireplace
bathtub shower toilet mirror hairdryer toothpaste comb perfume lipstick necklace
headphones microphone keyboard calculator battery magnet lightbulb flashlight remote-control joystick
mailbox doorbell fence scarecrow birdhouse beehive greenhouse wheelbarrow watering-can lawnmower
volleyball basketball football baseball tennis bowling archery skiing surfing boxing
knight princess ninja cowboy chef doctor firefighter farmer clown magician
mummy zombie witch skeleton alien monster superhero giant fairy genie
`;

const HARD = `
time-machine black-hole gravity echo nightmare invisible jet-lag birthday-party traffic-jam self-portrait
solar-eclipse deja-vu hibernation photosynthesis stage-fright brainstorm daydream electricity shadow-puppet haunted-house
midnight-snack tug-of-war treasure-map sleepwalking mind-reading earthquake avalanche tsunami sunburn hiccup
yawn sneeze shiver goosebumps heartbeat fingerprint footprint reflection silence gossip
procrastination teamwork friendship jealousy curiosity nostalgia freedom loneliness confusion surprise
homework deadline vacation retirement graduation wedding honeymoon housewarming sleepover road-trip
camping-trip picnic marathon tightrope hide-and-seek musical-chairs pillow-fight snowball-fight water-balloon food-fight
spring-cleaning laundry-day rush-hour lunch-break power-outage wifi password autocorrect selfie screenshot
global-warming recycling evolution democracy inflation rocket-launch constellation northern-lights shooting-star full-moon
alarm-clock snooze-button cold-shoulder brain-freeze butterflies-in-stomach couch-potato bookworm night-owl early-bird copycat
`;

// hyphens join multi-word phrases inside the template strings above; they become spaces
const parse = (s) => [...new Set(s.trim().split(/\s+/).map((w) => w.replace(/-/g, ' ')))];

// restore accents that can't be typed in the lists above
const FIX = { 'deja vu': 'déjà vu' };
const clean = (list) => list.map((w) => FIX[w] ?? w);

export const WORDS = {
  easy: clean(parse(EASY)),
  medium: clean(parse(MEDIUM)),
  hard: clean(parse(HARD)),
};
