// SEO landing pages. Each page targets one search intent with genuinely useful content.
// Rules: be truthful, never claim affiliation with other games, never make claims about
// competitors' features — describe Doodle Dash only.
import { WORDS } from '../words.js';
import { esc } from './layout.js';

const chips = (list) => `<ul class="word-chips">${list.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>`;
const howToPlay = `
  <section>
    <h2>How to play in 4 steps</h2>
    <ol class="steps">
      <li><strong>Open doodledash.online</strong> on your phone or computer. Pick an avatar and a name. No account needed.</li>
      <li><strong>Join or create a room.</strong> Tap Quick Play, pick a public room, or create a private room with a password and share the link.</li>
      <li><strong>Take turns drawing.</strong> The artist picks one of three secret words and draws it. No letters or numbers allowed!</li>
      <li><strong>Guess fast.</strong> Type guesses in the chat. Quicker guesses score more points, and the artist scores when people get it.</li>
    </ol>
  </section>`;
const features = `
  <section>
    <h2>Why players like Doodle Dash</h2>
    <ul class="feature-grid">
      <li><b>📱 Made for phones</b>Everything fits on one screen: canvas, guesses and players. Big buttons, smooth touch drawing.</li>
      <li><b>🔒 Private rooms</b>Name your room, set a password and invite friends with one tap.</li>
      <li><b>🌐 Public rooms</b>See open games on the homepage and jump in any time.</li>
      <li><b>💡 Fair guessing</b>Letter hints over time, private "close!" alerts, and no spoilers from players who already guessed.</li>
      <li><b>🎨 Real drawing tools</b>21 colours, 5 brush sizes, eraser, fill bucket and undo.</li>
      <li><b>📝 Your own words</b>Add custom words for inside jokes, classrooms or team events.</li>
    </ul>
  </section>`;

export const PAGES = [
  {
    slug: 'draw-and-guess-game',
    nav: 'Draw and guess game',
    blurb: 'How the classic drawing and guessing game works online.',
    title: 'Draw and Guess Game Online – Free Multiplayer, No Download | Doodle Dash',
    description: 'Play a free draw and guess game online with friends. One player draws, everyone guesses. Works on phones and computers, no download or sign-up.',
    h1: 'Free online <span class="hl">draw and guess</span> game',
    lead: 'Doodle Dash is a multiplayer drawing and guessing game you play in your browser. One person draws a secret word, everyone else races to guess it. It’s quick to start, easy to learn and works great on phones.',
    body: `
      ${howToPlay}
      <section>
        <h2>What makes a good draw and guess game?</h2>
        <p>The best guessing-the-drawing games are simple: a secret word, a blank canvas and a timer. What makes them fun is everything around that: fair scoring, hints when people are stuck, and no way for someone to spoil the answer. Doodle Dash rewards fast guesses, gives the artist points when people get it right, and reveals letters gradually so every round has a chance of being solved.</p>
        <p>Rounds are short (you choose 30 seconds to 3 minutes), so a full game with friends takes about 10–15 minutes. That makes it a great party game, a quick break at work, or something to play with family over a video call.</p>
      </section>
      ${features}
      <section>
        <h2>Tips for drawing so people guess faster</h2>
        <ul>
          <li><strong>Start with the big shape.</strong> Outline first, details later. People often guess from the outline alone.</li>
          <li><strong>Use colour as a clue.</strong> A yellow circle reads as "sun" much faster than a black one.</li>
          <li><strong>Draw context.</strong> For "lifeguard", draw the beach and the tower, not just a person.</li>
          <li><strong>Split long words.</strong> For "snowman", draw snow, then a man, then put them together.</li>
        </ul>
      </section>`,
    faq: [
      ['Is this draw and guess game free?', 'Yes. Doodle Dash is completely free and doesn’t need an account or download.'],
      ['How many people can play?', 'Between 2 and 16 players per room. The host chooses the limit.'],
      ['Can I play on my phone?', 'Yes. Doodle Dash is designed for phones first and also works on tablets and computers.'],
      ['Do I need to be good at drawing?', 'Not at all. Bad drawings are half the fun, and hints help people guess even the wobbliest doodles.'],
    ],
    related: ['pictionary-online', 'pictionary-words', 'drawing-games-online'],
  },

  {
    slug: 'pictionary-online',
    nav: 'Pictionary online',
    blurb: 'Play a free Pictionary-style game with friends in your browser.',
    title: 'Play Pictionary Online Free – Pictionary-Style Game with Friends | Doodle Dash',
    description: 'Looking to play Pictionary online? Doodle Dash is a free Pictionary-style drawing game for friends and family. Private rooms, phone friendly, no sign-up.',
    h1: 'Play <span class="hl">Pictionary online</span>, free',
    lead: 'Want to play Pictionary online with friends who aren’t in the same room? Doodle Dash brings the classic draw-and-guess idea to your browser: no board, no timer to flip, no pencils to find. Just share a link and start drawing.',
    body: `
      <section>
        <h2>Online Pictionary in 30 seconds</h2>
        <p>Open the site, tap <strong>Create room</strong>, choose <strong>Private</strong>, set a password and share the link with your group. When everyone is in, the host presses Start. Doodle Dash picks the words, runs the timer and keeps the score, so nobody has to sit out as the referee.</p>
      </section>
      ${howToPlay}
      <section>
        <h2>Pictionary rules, adapted for online play</h2>
        <ul>
          <li><strong>No letters or numbers</strong> in drawings. Same as the board game.</li>
          <li><strong>Everyone guesses at once</strong>, instead of teams, so nobody waits around.</li>
          <li><strong>Points for speed:</strong> the faster you guess, the more you score. The artist earns points for every correct guess.</li>
          <li><strong>Hints:</strong> letters are revealed as time runs down, so hard words still get solved.</li>
          <li><strong>Custom words:</strong> the host can add their own words, perfect for birthdays, classrooms and office parties.</li>
        </ul>
        <p>Need inspiration? See our list of <a href="/pictionary-words">450+ Pictionary words</a> sorted by difficulty.</p>
      </section>
      <section>
        <h2>Playing Pictionary over Zoom, Teams or Google Meet</h2>
        <p>Start a video call as usual, then everyone opens Doodle Dash on their phone or in another tab. Drawing on a phone with your finger is easier than using a mouse, and you can still see each other’s reactions on the call. More ideas on our <a href="/pictionary-for-teams">Pictionary for teams and classrooms</a> page.</p>
      </section>
      ${features}`,
    faq: [
      ['Can you play Pictionary online for free?', 'Yes. Doodle Dash is a free, Pictionary-style drawing game you play in your browser with friends.'],
      ['Is Doodle Dash the official Pictionary game?', 'No. Pictionary is a trademark of Mattel. Doodle Dash is an independent draw-and-guess game inspired by the same classic party-game idea.'],
      ['How do I play Pictionary online with friends?', 'Create a private room on Doodle Dash, set a password and share the invite link. Everyone joins from their own phone or computer.'],
      ['Can we play in teams?', 'Doodle Dash scores everyone individually, but you can play in teams by sharing one phone per team and adding up scores.'],
    ],
    related: ['pictionary-words', 'pictionary-for-teams', 'draw-and-guess-game'],
  },

  {
    slug: 'pictionary-words',
    nav: 'Pictionary words',
    blurb: '450+ Pictionary word ideas sorted into easy, medium and hard.',
    title: `Pictionary Words: ${WORDS.easy.length + WORDS.medium.length + WORDS.hard.length}+ Ideas (Easy, Medium & Hard) | Doodle Dash`,
    description: `A big list of Pictionary words and drawing ideas, sorted by difficulty: ${WORDS.easy.length} easy, ${WORDS.medium.length} medium and ${WORDS.hard.length} hard words. Plus a random word picker.`,
    h1: '<span class="hl">Pictionary words</span>: easy, medium &amp; hard ideas',
    lead: `Here are ${WORDS.easy.length + WORDS.medium.length + WORDS.hard.length} Pictionary words to draw, sorted by difficulty. They’re great for game night, classrooms and parties. Use the random picker, or let Doodle Dash pick words, run the timer and keep score for you.`,
    body: `
      <section class="picker" aria-live="polite">
        <h2>Random Pictionary word generator</h2>
        <div class="picker-word" id="pickerWord">Tap a button</div>
        <div class="picker-buttons">
          <button class="btn secondary" data-level="easy">Easy</button>
          <button class="btn primary" data-level="medium">Medium</button>
          <button class="btn secondary" data-level="hard">Hard</button>
        </div>
      </section>
      <section>
        <h2>Easy Pictionary words (${WORDS.easy.length})</h2>
        <p>Everyday objects, animals and food that anyone can sketch in a few seconds. Perfect for kids and warm-up rounds.</p>
        ${chips(WORDS.easy)}
      </section>
      <section>
        <h2>Medium Pictionary words (${WORDS.medium.length})</h2>
        <p>Still concrete, but these need a bit more detail or a small scene. The sweet spot for most groups.</p>
        ${chips(WORDS.medium)}
      </section>
      <section>
        <h2>Hard Pictionary words (${WORDS.hard.length})</h2>
        <p>Actions, feelings and ideas that need creative thinking to draw. Great for adults and competitive players.</p>
        ${chips(WORDS.hard)}
      </section>
      <section>
        <h2>How to pick good Pictionary words</h2>
        <ul>
          <li><strong>Mix difficulties</strong> so everyone gets a word they can manage.</li>
          <li><strong>Match your group:</strong> easy words for kids, hard words for adults who like a challenge.</li>
          <li><strong>Make it personal:</strong> inside jokes, office pets or teachers’ names make the best custom words.</li>
          <li><strong>Avoid words that are only letters</strong> (like acronyms). They’re impossible to draw.</li>
        </ul>
      </section>
      <script type="application/json" id="wordData">${JSON.stringify(WORDS).replace(/</g, '\\u003c')}</script>
      <script>
        (function () {
          var words = JSON.parse(document.getElementById('wordData').textContent);
          var out = document.getElementById('pickerWord');
          document.querySelectorAll('[data-level]').forEach(function (b) {
            b.addEventListener('click', function () {
              var list = words[b.dataset.level];
              out.textContent = list[Math.floor(Math.random() * list.length)];
              out.classList.remove('pop'); void out.offsetWidth; out.classList.add('pop');
            });
          });
        })();
      </script>`,
    faq: [
      ['What are good Pictionary words for kids?', 'Simple objects and animals work best: cat, sun, apple, house, fish, rocket. See the easy list above.'],
      ['What are hard Pictionary words for adults?', 'Ideas and actions are hardest: brain freeze, procrastination, jet lag, stage fright, power outage. See the hard list above.'],
      ['Can I use my own words in Doodle Dash?', 'Yes. The host can add custom words in the room settings and choose to play with only those words.'],
    ],
    related: ['pictionary-online', 'pictionary-for-teams', 'draw-and-guess-game'],
  },

  {
    slug: 'drawing-games-online',
    nav: 'Drawing games online',
    blurb: 'Fun multiplayer drawing games you can play with friends.',
    title: 'Drawing Games Online – Play with Friends Free on Phone or PC | Doodle Dash',
    description: 'Free multiplayer drawing games to play online with friends. Draw, guess and laugh in your browser, on phones and computers. No download, no sign-up.',
    h1: 'Online <span class="hl">drawing games</span> to play with friends',
    lead: 'Doodle Dash is a free multiplayer drawing game for friends, families and classrooms. Everyone joins from their own phone, takes turns drawing, and races to guess. It’s the easiest way to play a drawing game together, whether you’re on the same sofa or on different continents.',
    body: `
      ${features}
      <section>
        <h2>Ways to play</h2>
        <ul>
          <li><strong>Quick Play:</strong> jump into a public room with players from anywhere.</li>
          <li><strong>Private room:</strong> name your room, set a password and invite only your friends.</li>
          <li><strong>Party mode:</strong> everyone in the same room plays on their own phone. No TV or setup needed.</li>
          <li><strong>Long-distance:</strong> play over a video call with friends and family far away.</li>
        </ul>
      </section>
      ${howToPlay}
      <section>
        <h2>Is it safe for kids?</h2>
        <p>Doodle Dash has no accounts and collects no personal details. Word lists are family-friendly. For younger players we recommend private rooms with a password, so only people you invite can join and chat.</p>
      </section>`,
    faq: [
      ['What is the best drawing game to play with friends online?', 'Draw-and-guess games are the most popular because everyone plays at once. Doodle Dash is free, works on phones and supports private rooms for your group.'],
      ['Do I need to download an app?', 'No. Doodle Dash runs in your browser. You can add it to your home screen if you want it to feel like an app.'],
      ['Can I play alone?', 'You need at least 2 players. Try Quick Play to join a public room with other people.'],
    ],
    related: ['draw-and-guess-game', 'pictionary-online', 'drawsaurus-alternative'],
  },

  {
    slug: 'drawsaurus-alternative',
    nav: 'Drawsaurus alternative',
    blurb: 'A free, phone-first draw-and-guess game if you enjoy Drawsaurus.',
    title: 'Drawsaurus Alternative – Free Draw & Guess Game for Phones | Doodle Dash',
    description: 'Looking for a Drawsaurus alternative? Doodle Dash is a free draw-and-guess game built for phones, with password-protected private rooms and public games.',
    h1: 'Looking for a <span class="hl">Drawsaurus alternative</span>?',
    lead: 'If you enjoy drawing-and-guessing games like Drawsaurus, give Doodle Dash a try. It’s the same simple, social idea, built from the ground up for playing on phones, with private rooms, public games and plenty of words.',
    body: `
      <section>
        <h2>What you get with Doodle Dash</h2>
        <ul class="check-list">
          <li>Free to play, with no account and no download</li>
          <li>A one-screen layout designed for phones, plus tablets and computers</li>
          <li>Private rooms with a name and password, shared with one tap</li>
          <li>A live list of public rooms on the homepage</li>
          <li>${WORDS.easy.length + WORDS.medium.length + WORDS.hard.length}+ words in easy, medium and hard, plus your own custom words</li>
          <li>Letter hints, private "close guess" alerts and spoiler-free chat</li>
          <li>Emoji reactions, sound effects and a podium at the end</li>
        </ul>
      </section>
      ${howToPlay}
      <section>
        <h2>Switching is easy</h2>
        <p>There’s nothing to install and no account to move. Send your friends <strong>doodledash.online</strong>, create a private room and you’re playing in under a minute.</p>
      </section>`,
    faq: [
      ['Is Doodle Dash related to Drawsaurus?', 'No. Doodle Dash is an independent game and isn’t affiliated with Drawsaurus. Both are draw-and-guess games.'],
      ['Is Doodle Dash free?', 'Yes, completely free with no sign-up.'],
      ['Does it work on iPhone and Android?', 'Yes. It runs in any modern mobile browser, and you can add it to your home screen.'],
    ],
    related: ['skribbl-alternative', 'draw-and-guess-game', 'drawing-games-online'],
  },

  {
    slug: 'skribbl-alternative',
    nav: 'Skribbl.io alternative',
    blurb: 'A mobile-friendly draw-and-guess game if you like Skribbl.io.',
    title: 'Skribbl.io Alternative – Mobile-Friendly Drawing Game | Doodle Dash',
    description: 'Want a Skribbl.io alternative that works well on phones? Doodle Dash is a free multiplayer drawing and guessing game with private password rooms.',
    h1: 'A phone-friendly <span class="hl">Skribbl.io alternative</span>',
    lead: 'Love games like Skribbl.io but mostly play on your phone? Doodle Dash is a free draw-and-guess game designed for touch screens first, so drawing with your finger, guessing and chatting all fit on one screen.',
    body: `
      <section>
        <h2>Built for playing on your phone</h2>
        <ul class="check-list">
          <li>Canvas, guesses and players visible at once, with no scrolling during a round</li>
          <li>Big, evenly spaced drawing tools that are easy to tap</li>
          <li>The guess box stays in view when your keyboard is open</li>
          <li>Invite friends through your phone’s share sheet</li>
          <li>Vibration when it’s your turn and when you guess right</li>
          <li>The screen stays awake while you play</li>
        </ul>
      </section>
      ${features}
      ${howToPlay}`,
    faq: [
      ['Is Doodle Dash affiliated with Skribbl.io?', 'No. Doodle Dash is an independent game. Skribbl.io belongs to its owners.'],
      ['Can I create a private room?', 'Yes. Name your room, set a password and share the invite link.'],
      ['Can I add custom words?', 'Yes. The host can add custom words and choose to use only those.'],
    ],
    related: ['drawsaurus-alternative', 'drawing-games-online', 'pictionary-words'],
  },

  {
    slug: 'pictionary-for-teams',
    nav: 'Pictionary for teams & classrooms',
    blurb: 'Run a virtual Pictionary game for work, school or a video call.',
    title: 'Virtual Pictionary for Team Building, Classrooms & Zoom | Doodle Dash',
    description: 'Run a free virtual Pictionary game for team building, classrooms or Zoom calls. Private rooms, custom words and phone-friendly drawing. No sign-up.',
    h1: 'Virtual <span class="hl">Pictionary</span> for teams, classrooms &amp; video calls',
    lead: 'Doodle Dash makes a quick, low-effort team building activity or classroom game. Everyone joins from their own phone or laptop, the game runs itself, and a full match takes about 15 minutes.',
    body: `
      <section>
        <h2>Set up a team game in 2 minutes</h2>
        <ol class="steps">
          <li>Open <strong>doodledash.online</strong> and tap <strong>Create room</strong>.</li>
          <li>Choose <strong>Private</strong>, give it a name like “Friday Team Doodles” and set a password.</li>
          <li>In the lobby, add <strong>custom words</strong> (product names, office in-jokes, this week’s vocabulary).</li>
          <li>Share the link and password in your chat or video call, then press <strong>Start game</strong>.</li>
        </ol>
      </section>
      <section>
        <h2>Ideas for work</h2>
        <ul>
          <li><strong>Icebreaker:</strong> one quick round at the start of a meeting.</li>
          <li><strong>Onboarding:</strong> use team names, tools and projects as custom words.</li>
          <li><strong>Remote team socials:</strong> play over Zoom, Teams or Google Meet with everyone on their phones.</li>
        </ul>
      </section>
      <section>
        <h2>Ideas for teachers</h2>
        <ul>
          <li><strong>Vocabulary review:</strong> add this week’s words (any language) as custom words and tick “Use only custom words”.</li>
          <li><strong>Science and history:</strong> draw concepts like “photosynthesis”, “volcano” or “pyramid”.</li>
          <li><strong>Safe by default:</strong> private rooms need a password, there are no accounts, and the built-in words are family-friendly.</li>
        </ul>
      </section>`,
    faq: [
      ['How many people can join a team game?', 'Up to 16 players per room. For bigger groups, create a few rooms and compare scores at the end.'],
      ['Can we use our own words?', 'Yes. Add custom words in the lobby and choose to play with only your words.'],
      ['Does it work with Zoom or Microsoft Teams?', 'Yes. Keep the video call open and play Doodle Dash in a browser tab or on your phone.'],
    ],
    related: ['pictionary-words', 'pictionary-online', 'draw-and-guess-game'],
  },
];
