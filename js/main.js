/**
 * ============================================================
 * Menura Plume Studio — main.js
 * ============================================================
 *
 * JavaScript is responsible for BEHAVIOUR: things that move,
 * react to clicks, or change while the page is running.
 *
 * This file has two main jobs:
 *
 *   1. WORDMARK
 *      - create the MENURAPLUME letters inside the SVG
 *      - place them evenly around a circle
 *      - rotate the circle slowly
 *      - on hover/focus, finish the current turn and stop with M at 12 o'clock
 *      - on click, synthesize the Menura Plume sonic mark
 *
 *   2. CONTACT FORM
 *      - read the form values
 *      - build a mailto: link
 *      - open the visitor's email application
 *
 * There are no external JavaScript libraries and no build step.
 */


/* ============================================================
   WORDMARK
   ============================================================ */

(function initWordmark() {
  /*
   * [...'MENURAPLUME'] converts a string into an array of characters:
   *
   *   'MENURAPLUME'
   *          ↓
   *   ['M','E','N','U','R','A','P','L','U','M','E']
   *
   * Because the spacing below is calculated from LETTERS.length,
   * you can change the word without manually calculating new angles.
   */
  const LETTERS = [...'MULPARUNE'];

  /*
   * IMPORTANT: THIS IS THE ONE SETTING TO CHANGE THE DIRECTION.
   *
   *   -1 = counter-clockwise  ← current design
   *    1 = clockwise
   *
   * DIRECTION affects BOTH:
   *   - the order in which the letters are placed around the circle;
   *   - the direction in which the whole ring rotates.
   */
  const DIRECTION = -1;

  /*
   * The SVG has viewBox="0 0 240 240" in index.html.
   * Therefore (120, 120) is its exact center.
   */
  const CENTER_X = 120;
  const CENTER_Y = 120;

  /*
   * Distance of each letter from the center of the SVG.
   * Smaller number = letters move inward.
   * Larger number  = letters move outward.
   */
  const RADIUS = 92;

  /*
   * SVG elements need to be created in the SVG XML namespace.
   * document.createElement('text') would create an HTML element;
   * createElementNS(...) creates a real SVG <text> element.
   */
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /*
   * Idle rotation speed, measured in DEGREES PER SECOND.
   *
   * 360° / 60 seconds = one complete revolution per minute.
   * Multiplying by DIRECTION makes the speed negative for
   * counter-clockwise rotation and positive for clockwise rotation.
   *
   * Try:
   *   360 / 30  → one revolution every 30 seconds
   *   360 / 90  → one revolution every 90 seconds
   */
  const BASE_SPEED = DIRECTION * (360 / 30);

  // Grab the existing SVG group and button from index.html.
  const ring = document.getElementById('ringLetters');
  const button = document.getElementById('wordmarkButton');

  // Defensive check: if the required HTML is missing, stop safely.
  if (!ring || !button) return;


  /* ------------------------------------------------------------
     CREATE AND POSITION THE LETTERS
     ------------------------------------------------------------ */

  /*
   * A circle contains 360 degrees.
   * Dividing 360 by the number of letters gives equal spacing.
   *
   * With 11 letters:
   *     360 / 11 ≈ 32.73° between each character.
   */
  const step = 360 / LETTERS.length;

  LETTERS.forEach((letter, i) => {
    /*
     * i is the letter index: 0, 1, 2, 3 ...
     *
     * DIRECTION = -1 gives:
     *   M =   0°
     *   E = -32.73°
     *   N = -65.45°
     *   ...
     *
     * Negative SVG/CSS rotation is counter-clockwise.
     */
    const angleDeg = DIRECTION * i * step;

    // JavaScript's Math.sin/cos use radians, not degrees.
    const angleRad = (angleDeg * Math.PI) / 180;

    /*
     * Convert our angle + radius into x/y coordinates on the circle.
     *
     * The formulas are slightly rearranged so 0° starts at 12 o'clock
     * instead of the usual mathematical 3 o'clock position.
     */
    const x = CENTER_X + RADIUS * Math.sin(angleRad);
    const y = CENTER_Y - RADIUS * Math.cos(angleRad);

    // Create one SVG text element for the current character.
    const textEl = document.createElementNS(SVG_NS, 'text');

    // Put the character at the calculated point on the circle.
    textEl.setAttribute('x', x);
    textEl.setAttribute('y', y);

    /*
     * Rotate each character around ITS OWN position.
     * Without this, every character would remain upright while sitting
     * around the ring. Rotating it makes it follow the circle visually.
     */
    textEl.setAttribute('transform', `rotate(${angleDeg} ${x} ${y})`);

    // Center the glyph horizontally and vertically on its coordinate.
    textEl.setAttribute('text-anchor', 'middle');
    textEl.setAttribute('dominant-baseline', 'middle');

    // Put the actual letter inside the <text> element.
    textEl.textContent = letter;

    // Add the finished letter to <g id="ringLetters"> in the SVG.
    ring.appendChild(textEl);
  });


  /* ------------------------------------------------------------
     ANIMATION STATE
     ------------------------------------------------------------ */

  /*
   * Some users ask their operating system to reduce animation.
   * We respect that accessibility preference by keeping the mark still.
   */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /*
   * angle    = current rotation of the whole ring in degrees.
   * velocity = current speed in degrees per second.
   * mode     = which animation behaviour is currently active.
   *
   * Possible modes:
   *   'spin'   → normal continuous rotation
   *   'settle' → smoothly moving toward M-at-the-top
   *   'hold'   → stopped exactly on M
   */
  let angle = 0;
  let velocity = prefersReducedMotion.matches ? 0 : BASE_SPEED;
  let mode = prefersReducedMotion.matches ? 'hold' : 'spin';

  // Timestamp of the previous animation frame.
  let lastFrame = performance.now();

  // Variables used only during the smooth hover-settle animation.
  let settleStartTime = 0;
  let settleStartAngle = 0;
  let settleTargetAngle = 0;
  let settleDuration = 0;


  /* ------------------------------------------------------------
     SMALL ANIMATION HELPERS
     ------------------------------------------------------------ */

  /** Apply one rotation value directly to the SVG letter group. */
  function setRingAngle(value) {
    ring.style.transform = `rotate(${value}deg)`;
  }

  /**
   * Cubic ease-out.
   *
   * Input t goes from 0 → 1.
   * Output also goes from 0 → 1, but it moves quickly at first
   * and slows down near the end. That produces the soft landing.
   */
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  /**
   * Find the next 360° boundary IN THE CURRENT DIRECTION OF TRAVEL.
   * Every multiple of 360 puts the first M back at exactly 12 o'clock.
   *
   * Examples with counter-clockwise direction:
   *   current angle -40°  → target -360°
   *   current angle -390° → target -720°
   *
   * Examples with clockwise direction:
   *   current angle 40°   → target 360°
   *   current angle 390°  → target 720°
   */
  function getNextAlignedAngle(currentAngle) {
    const turns = currentAngle / 360;

    if (DIRECTION < 0) {
      return Math.floor(turns) * 360;
    }

    return Math.ceil(turns) * 360;
  }


  /* ------------------------------------------------------------
     HOVER / FOCUS: MOVE M TO 12 O'CLOCK
     ------------------------------------------------------------ */

  function startSettling() {
    // With reduced motion enabled, jump directly to the nearest alignment.
    if (prefersReducedMotion.matches) {
      angle = Math.round(angle / 360) * 360;
      velocity = 0;
      mode = 'hold';
      setRingAngle(angle);
      return;
    }

    // Find the next full-turn boundary without reversing direction.
    const target = getNextAlignedAngle(angle);
    const distance = Math.abs(target - angle);

    /*
     * If we are already less than 0.75° away from perfect alignment,
     * there is no reason to animate another almost-complete revolution.
     */
    if (distance < 0.75) {
      angle = target;
      velocity = 0;
      mode = 'hold';
      setRingAngle(angle);
      return;
    }

    // Record where and when this transition started.
    settleStartAngle = angle;
    settleTargetAngle = target;
    settleStartTime = performance.now();

    /*
     * Longer remaining distances get slightly longer transition times.
     * Range: roughly 0.7 to 1.6 seconds.
     */
    settleDuration = 700 + (distance / 360) * 900;
    mode = 'settle';
  }

  /** Resume normal rotation after hover/focus ends. */
  function resumeSpinning() {
    if (prefersReducedMotion.matches) return;

    mode = 'spin';

    /*
     * Start from zero speed and let animate() ease velocity back toward
     * BASE_SPEED. This prevents a sudden jerk when the rotation resumes.
     */
    velocity = 0;
    lastFrame = performance.now();
  }

  /** Return true while mouse hover OR keyboard focus should hold the logo. */
  function shouldStaySettled() {
    return button.matches(':hover') || document.activeElement === button;
  }


  /* ------------------------------------------------------------
     MAIN ANIMATION LOOP
     ------------------------------------------------------------ */

  function animate(now) {
    /*
     * requestAnimationFrame() does not guarantee a fixed frame rate.
     * dt = elapsed time since the previous frame, in seconds.
     *
     * Math.min(..., 0.05) prevents one huge jump after, for example,
     * switching away from the browser tab and coming back later.
     */
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    if (mode === 'spin') {
      /*
       * Gradually move current velocity toward BASE_SPEED.
       * This creates a soft acceleration instead of instantly jumping
       * from 0 to full speed.
       */
      velocity += (BASE_SPEED - velocity) * Math.min(1, dt * 3.2);

      // angle = angle + speed × time
      angle += velocity * dt;
      setRingAngle(angle);
    } else if (mode === 'settle') {
      // progress runs from 0 to 1 over settleDuration milliseconds.
      const progress = Math.min(1, (now - settleStartTime) / settleDuration);

      // Ease between the starting angle and the exact target angle.
      angle = settleStartAngle +
        (settleTargetAngle - settleStartAngle) * easeOutCubic(progress);

      setRingAngle(angle);

      // Once the movement finishes, either hold or resume rotation.
      if (progress >= 1) {
        angle = settleTargetAngle;
        velocity = 0;
        mode = shouldStaySettled() ? 'hold' : 'spin';
      }
    }

    /*
     * Ask the browser to call animate() again before its next repaint.
     * This creates the continuous animation loop.
     */
    requestAnimationFrame(animate);
  }

  // Draw the initial angle, then start the animation loop.
  setRingAngle(angle);
  requestAnimationFrame(animate);


  /* ------------------------------------------------------------
     POINTER + KEYBOARD EVENTS
     ------------------------------------------------------------ */

  // Mouse arrives → complete the current directional turn and align M.
  button.addEventListener('mouseenter', startSettling);

  // Mouse leaves → resume, unless keyboard focus is still on the button.
  button.addEventListener('mouseleave', () => {
    if (document.activeElement !== button) resumeSpinning();
  });

  // Keyboard users get the same behaviour when tabbing onto the mark.
  button.addEventListener('focus', startSettling);

  // Resume when keyboard focus leaves, unless the pointer is still hovering.
  button.addEventListener('blur', () => {
    if (!button.matches(':hover')) resumeSpinning();
  });

  /*
   * If the OS reduced-motion preference changes while this page is open,
   * respond immediately rather than requiring a refresh.
   */
  prefersReducedMotion.addEventListener?.('change', (event) => {
    if (event.matches) {
      angle = Math.round(angle / 360) * 360;
      velocity = 0;
      mode = 'hold';
      setRingAngle(angle);
    } else if (!shouldStaySettled()) {
      resumeSpinning();
    }
  });


  /* ============================================================
     SONIC MARK — WEB AUDIO API
     ============================================================
   *
   * No MP3/WAV file is loaded here.
   * The browser creates the sound mathematically in real time.
   *
   * The sound has three layers:
   *   1. BODY    → low sine wave, gives warmth/weight
   *   2. VOICE   → rising sine wave, gives the melodic movement
   *   3. PLUME   → filtered random noise, gives an airy shimmer
   *
   * AudioContext is created only after a click because browsers generally
   * block audio that starts without a direct user interaction.
   */

  let audioContext = null;

  async function playSonicMark() {
    // Browser compatibility: Safari historically used webkitAudioContext.
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    // Reuse the AudioContext instead of creating a new one on every click.
    if (!audioContext || audioContext.state === 'closed') {
      audioContext = new AudioContext();
    }

    // Some browsers suspend audio contexts until the user interacts.
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    const ctx = audioContext;
    const now = ctx.currentTime;

    /* ----------------------------------------------------------
       MASTER VOLUME
       ---------------------------------------------------------- */

    const master = ctx.createGain();

    /*
     * Gain is volume. We never ramp exponential gain from exactly 0,
     * so 0.0001 is used as a practically-silent starting value.
     */
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.16, now + 0.025);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    master.connect(ctx.destination); // destination = speakers/headphones


    /* ----------------------------------------------------------
       LAYER 1 — BODY
       ----------------------------------------------------------
     * A sine oscillator generates a clean tone.
     * Frequency is measured in Hertz (cycles per second).
     * 196 Hz ≈ G3, 246.94 Hz ≈ B3.
     */

    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(196, now);
    body.frequency.exponentialRampToValueAtTime(246.94, now + 0.55);

    // Give this layer a quick attack and a longer fade.
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.42, now + 0.025);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);

    // Audio graph: oscillator → layer volume → master volume → speakers.
    body.connect(bodyGain).connect(master);

    body.start(now);
    body.stop(now + 0.85);


    /* ----------------------------------------------------------
       LAYER 2 — VOICE
       ----------------------------------------------------------
     * A higher sine wave rises from ~D5 to ~B5.
     * It enters slightly later so the logo has a small melodic gesture.
     */

    const voice = ctx.createOscillator();
    const voiceGain = ctx.createGain();

    voice.type = 'sine';
    voice.frequency.setValueAtTime(587.33, now + 0.08);
    voice.frequency.exponentialRampToValueAtTime(987.77, now + 0.62);

    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.setValueAtTime(0.0001, now + 0.07);
    voiceGain.gain.exponentialRampToValueAtTime(0.2, now + 0.16);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);

    voice.connect(voiceGain).connect(master);

    voice.start(now + 0.07);
    voice.stop(now + 0.95);


    /* ----------------------------------------------------------
       LAYER 3 — PLUME / AIR
       ----------------------------------------------------------
     * This layer uses random numbers rather than an oscillator.
     * Raw random audio sounds like broadband static.
     * A band-pass filter keeps only a narrow high-frequency region,
     * turning the static into a short airy shimmer.
     */

    const shimmerLength = Math.floor(ctx.sampleRate * 0.34);
    const shimmerBuffer = ctx.createBuffer(1, shimmerLength, ctx.sampleRate);
    const data = shimmerBuffer.getChannelData(0);

    // Fill the audio buffer with random values from -1 to +1.
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const shimmer = ctx.createBufferSource();
    const shimmerFilter = ctx.createBiquadFilter();
    const shimmerGain = ctx.createGain();

    shimmer.buffer = shimmerBuffer;

    // Keep only a moving band of high frequencies.
    shimmerFilter.type = 'bandpass';
    shimmerFilter.frequency.setValueAtTime(3600, now + 0.42);
    shimmerFilter.frequency.exponentialRampToValueAtTime(6200, now + 0.72);
    shimmerFilter.Q.value = 1.1;

    // Fade the shimmer in and out so it feels light, not like harsh static.
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.4);
    shimmerGain.gain.exponentialRampToValueAtTime(0.07, now + 0.47);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    // Audio graph: noise → filter → layer volume → master → speakers.
    shimmer.connect(shimmerFilter).connect(shimmerGain).connect(master);

    shimmer.start(now + 0.4);
    shimmer.stop(now + 0.8);


    /* ----------------------------------------------------------
       VISUAL CLICK FEEDBACK
       ----------------------------------------------------------
     * CSS watches for the .is-sounding class and briefly pulses the dot.
     */

    button.classList.remove('is-sounding');

    /*
     * Reading offsetWidth forces a browser layout calculation.
     * That tiny trick allows the CSS animation to restart even when the
     * user clicks several times quickly.
     */
    void button.offsetWidth;

    button.classList.add('is-sounding');
    window.setTimeout(() => button.classList.remove('is-sounding'), 750);
  }

  // A click is the user gesture that starts the sonic mark.
  button.addEventListener('click', playSonicMark);
})();


/* ============================================================
   CONTACT FORM
   ============================================================ */

/**
 * Build a pre-filled email using a mailto: URL.
 *
 * Important: this does NOT send anything from the website itself.
 * It asks the visitor's operating system/browser to open their configured
 * email application with the address, subject and message already filled in.
 */
function sendIntake() {
  // Change this address when the studio inbox changes.
  const STUDIO_EMAIL = 'hello@menuraplume.studio';

  // Read the current values from the form fields in index.html.
  const name = document.getElementById('inName').value;
  const email = document.getElementById('inEmail').value;
  const type = document.getElementById('inType').value;
  const message = document.getElementById('inMsg').value;

  /*
   * encodeURIComponent() makes user-entered text safe to place inside a URL.
   * For example, spaces and special characters are converted appropriately.
   */
  const subject = encodeURIComponent(
    'Project inquiry' + (type ? ` — ${type}` : '')
  );

  /*
   * Template literals use backticks: `...`
   * ${variable} inserts a JavaScript value inside the string.
   * \n means a line break in plain text.
   */
  const body = encodeURIComponent(
    `Name: ${name}\n` +
    `Email: ${email}\n` +
    `Project type: ${type}\n\n` +
    message
  );

  // Navigating to mailto: hands the message over to the email application.
  window.location.href = `mailto:${STUDIO_EMAIL}?subject=${subject}&body=${body}`;
}
