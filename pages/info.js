// About / contact / legal pages. `info: true` puts them in the footer's second row;
// `plain: true` drops the big "play now" calls to action.
// The privacy and terms text describes what the code actually does. Re-check it whenever
// you add analytics, accounts, ads or anything that stores player data.

export const CONTACT_EMAIL = 'contact@doodledash.online';
export const ORG = { name: 'Tronologic', url: 'https://tronologic.com' };

const UPDATED = '22 December 2026';
const mail = `<a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`;

export const INFO_PAGES = [
  {
    slug: 'about',
    info: true,
    nav: 'About',
    blurb: 'Who makes Doodle Dash and why.',
    title: 'About Doodle Dash – Free Draw & Guess Game by Tronologic',
    description: 'Doodle Dash is a free, phone-first multiplayer drawing and guessing game made by Tronologic. Learn what it is and who is behind it.',
    h1: 'About <span class="hl">Doodle Dash</span>',
    lead: 'Doodle Dash is a free multiplayer draw-and-guess game you play in your browser. It’s made by <a href="https://tronologic.com" target="_blank" rel="noopener">Tronologic</a>.',
    body: `
      <section>
        <h2>What we’re building</h2>
        <p>We love drawing-and-guessing games, and most of the time we play them on our phones, so we built one that’s designed for phones first. Everything you need fits on one screen: the drawing, the guesses and the players. Private rooms come with a password. Public rooms are listed on the homepage so you can always find a game.</p>
        <p>Doodle Dash is free to play, needs no account and no download, and works on phones, tablets and computers.</p>
      </section>
      <section>
        <h2>Who makes it</h2>
        <p>Doodle Dash is designed and built by <a href="https://tronologic.com" target="_blank" rel="noopener">Tronologic</a>. Questions, ideas or bug reports are always welcome at ${mail}.</p>
      </section>`,
    related: ['contact', 'draw-and-guess-game', 'pictionary-words'],
  },
  {
    slug: 'contact',
    info: true,
    plain: true,
    nav: 'Contact',
    blurb: 'Get in touch with the Doodle Dash team.',
    title: 'Contact Doodle Dash',
    description: `Contact the Doodle Dash team at ${CONTACT_EMAIL} for questions, feedback, bug reports or partnerships.`,
    h1: 'Contact us',
    lead: `The best way to reach us is by email: ${mail}. We read everything and usually reply within a few working days.`,
    body: `
      <section>
        <h2>What to include</h2>
        <ul>
          <li><strong>Bug reports:</strong> your phone or computer, browser, and what happened (a screenshot helps).</li>
          <li><strong>Inappropriate content in a public room:</strong> the room name and roughly when it happened.</li>
          <li><strong>Word suggestions:</strong> tell us the word and which difficulty you think it is.</li>
          <li><strong>Schools, teams and partnerships:</strong> tell us a little about your group.</li>
        </ul>
      </section>
      <section>
        <h2>Company</h2>
        <p>Doodle Dash is made by <a href="https://tronologic.com" target="_blank" rel="noopener">Tronologic</a>.</p>
      </section>`,
    related: ['about', 'privacy', 'terms'],
  },
  {
    slug: 'privacy',
    info: true,
    plain: true,
    nav: 'Privacy',
    blurb: 'What data Doodle Dash uses and why.',
    title: 'Privacy Policy – Doodle Dash',
    description: 'How Doodle Dash handles your data: no accounts, no tracking cookies, no analytics. Game data lives in memory only while you play.',
    h1: 'Privacy policy',
    lead: `Last updated ${UPDATED}. Doodle Dash is built to need as little data as possible: no accounts, no tracking cookies and no analytics.`,
    body: `
      <section>
        <h2>What we process while you play</h2>
        <ul>
          <li><strong>Your nickname and avatar</strong>, which you choose. They’re shown to the other players in your room.</li>
          <li><strong>Chat messages, guesses and drawings</strong>, which are sent to the other players in your room in real time.</li>
          <li><strong>Room details</strong>: room name, settings and, for private rooms, a scrambled (hashed) version of the password.</li>
        </ul>
        <p>All of this is kept only in the game server’s memory while the room exists. It’s deleted when everyone leaves or the server restarts. We don’t save drawings or chats to a database.</p>
      </section>
      <section>
        <h2>Stored on your device</h2>
        <p>Your browser remembers your nickname, avatar and sound setting (local storage), plus a random player ID for the current tab (session storage), so you can rejoin after a refresh. You can clear these any time in your browser settings. We don’t use cookies for tracking or advertising.</p>
      </section>
      <section>
        <h2>Service providers</h2>
        <ul>
          <li><strong>Hosting:</strong> the site runs on Hostinger. Like any web server, it may keep standard technical logs (such as IP address and browser type) for security and troubleshooting.</li>
          <li><strong>Fonts:</strong> pages load fonts from Google Fonts, so your browser connects to Google’s servers.</li>
        </ul>
      </section>
      <section>
        <h2>Children</h2>
        <p>Doodle Dash doesn’t ask for anyone’s real name, email or age. For younger players we recommend private rooms with a password, so only invited people can join and chat.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Questions about privacy: ${mail}.</p>
      </section>`,
    related: ['terms', 'contact', 'about'],
  },
  {
    slug: 'terms',
    info: true,
    plain: true,
    nav: 'Terms',
    blurb: 'The rules for using Doodle Dash.',
    title: 'Terms of Use – Doodle Dash',
    description: 'The terms for using Doodle Dash, the free online draw-and-guess game: fair play, respectful behaviour and how the service is provided.',
    h1: 'Terms of use',
    lead: `Last updated ${UPDATED}. By playing Doodle Dash you agree to these terms. They’re short, we promise.`,
    body: `
      <section>
        <h2>Play nice</h2>
        <ul>
          <li>Don’t draw, write or name rooms with anything hateful, sexual, violent or harassing.</li>
          <li>Don’t share other people’s personal information.</li>
          <li>Don’t cheat, spam, or try to disrupt the game or the servers.</li>
        </ul>
        <p>Room hosts can remove players. We may close rooms or block access when these rules are broken.</p>
      </section>
      <section>
        <h2>Your content</h2>
        <p>You’re responsible for what you draw and type. Drawings and messages are shared live with the players in your room and aren’t stored after the room closes.</p>
      </section>
      <section>
        <h2>The service</h2>
        <p>Doodle Dash is provided free and "as is". We work hard to keep it running smoothly, but we can’t promise it will always be available or error-free, and games in progress can end when we update the site. We may change or discontinue features at any time.</p>
      </section>
      <section>
        <h2>Trademarks</h2>
        <p>Doodle Dash is an independent game. Pictionary is a trademark of Mattel. Drawsaurus, Skribbl.io and other product names belong to their owners. We aren’t affiliated with them.</p>
      </section>
      <section>
        <h2>Changes and contact</h2>
        <p>We may update these terms. The date at the top shows the latest version. Questions: ${mail}.</p>
      </section>`,
    related: ['privacy', 'contact', 'about'],
  },
];
