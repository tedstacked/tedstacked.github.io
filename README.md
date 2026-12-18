# tedstacked.github.io

My personal site. One page in sections: plain HTML, CSS and JavaScript. No framework and no build step.

Built with Claude Code.

## Files

- `index.html`: the page, section by section, and the icons
- `style.css`: layout, colours (light and dark) and motion
- `theme.js`: the light/dark switch
- `main.js`: the rail on the right, things rising in as you scroll, the card animation in About, the Experience line
- `fonts/`: Familjen Grotesk, served from this site
- `assets/profile.jpg` and `assets/profile-mask.png`: the photo, and the shape that cuts it to the person's outline
- `assets/logos/`: logos of the tools and certificate issuers named on the page

## Run it

From this folder run `python3 -m http.server 4173`, then open `http://localhost:4173`. (Opened straight from the file, the photo shows with its background, because browsers block the cut-out shape for local files.)

## Credits

- Font: [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk), SIL Open Font License (`fonts/OFL.txt`)
- Icons: [Lucide](https://lucide.dev), ISC License.
- Logos: [gilbarbara/logos](https://github.com/gilbarbara/logos), CC0. Product names and logos are trademarks of their owners.
- The incident.io, Forethought and Metronome icons are the site icons from incident.io, forethought.ai and metronome.com.
- The BigQuery and Stripe icons are from [Simple Icons](https://simpleicons.org), CC0.
- Google's "G" mark is drawn in `index.html` (the `i-google` icon), not taken from a file.
