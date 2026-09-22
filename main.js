/**
 * Menura Plume Studio — front-end behavior
 *
 * Two independent pieces of logic, no dependencies, no build step:
 *   1. drawWordmarkRing() — draws the 10 hero letters onto a circle
 *   2. sendIntake()       — composes a mailto: link from the contact form
 *
 * Loaded with `defer` (see index.html), so the DOM is guaranteed to
 * exist before either of these runs.
 */

/**
 * Build the circular wordmark ring inside the hero SVG (#ringLetters).
 *
 * The word wraps "MENURA" + "PLUM" as one continuous 10-letter loop,
 * one letter every 36° (360° / 10 letters), starting at 12 o'clock
 * and going clockwise. Each letter is rotated to match its position —
 * the same construction as the numbers on a clock face — so it reads
 * tangent to the circle instead of staying upright.
 *
 * This is a from-scratch reconstruction of a hand-drawn logo (source:
 * a JPG, not vector art), so treat RADIUS / font-size / letter-spacing
 * below as approximations to check against the original artwork.
 */
(function drawWordmarkRing() {
  const LETTERS = ['M', 'E', 'N', 'U', 'R', 'A', 'P', 'L', 'U', 'M'];
  const CENTER_X = 120;
  const CENTER_Y = 120;
  const RADIUS = 92; // px — inside the 240×240 viewBox, clear of the 120px edge
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ring = document.getElementById('ringLetters');
  if (!ring) return; // don't error out if this markup isn't on the page

  LETTERS.forEach((letter, i) => {
    const angleDeg = i * 36;
    const angleRad = (angleDeg * Math.PI) / 180;

    // 0° = top of the circle, angle increases clockwise
    const x = CENTER_X + RADIUS * Math.sin(angleRad);
    const y = CENTER_Y - RADIUS * Math.cos(angleRad);

    const textEl = document.createElementNS(SVG_NS, 'text');
    textEl.setAttribute('x', x);
    textEl.setAttribute('y', y);
    // Rotate the letter around its own point, not the circle's center,
    // so it stays anchored at (x, y) while facing outward correctly.
    textEl.setAttribute('transform', `rotate(${angleDeg} ${x} ${y})`);
    textEl.setAttribute('text-anchor', 'middle');
    textEl.setAttribute('dominant-baseline', 'middle');
    textEl.textContent = letter;

    ring.appendChild(textEl);
  });
})();

/**
 * Compose a pre-filled email from the contact "intake" form fields
 * and hand off to the visitor's own email client via a mailto: link.
 *
 * There is no backend behind this: nothing is sent from the page,
 * nothing is stored, and it depends on the visitor having a mail
 * client configured. See README.md → "Known limitations" for the
 * upgrade path (form service, or a small server function).
 */
function sendIntake() {
  const STUDIO_EMAIL = 'hello@menuraplume.studio'; // TODO: replace with the real inbox (also update in index.html)

  const name = document.getElementById('inName').value;
  const email = document.getElementById('inEmail').value;
  const type = document.getElementById('inType').value;
  const message = document.getElementById('inMsg').value;

  const subject = encodeURIComponent('Project inquiry' + (type ? ` — ${type}` : ''));
  const body = encodeURIComponent(
    `Name: ${name}\n` +
    `Email: ${email}\n` +
    `Project type: ${type}\n\n` +
    message
  );

  window.location.href = `mailto:${STUDIO_EMAIL}?subject=${subject}&body=${body}`;
}
