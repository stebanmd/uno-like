(() => {
  let interval = null;
  const log = [];

  function start({ jumpDelayMs = [400, 1700], playDelayMs = 1500, tickMs = 100 } = {}) {
    stop();
    log.length = 0;
    const note = message => log.push(`${new Date().toISOString().slice(11, 23)} ${message}`);
    const jumpDeadlines = new WeakMap();
    let busyUntil = 0;
    let lastToast = '';

    interval = setInterval(() => {
      const buttons = [...document.querySelectorAll('button')].filter(button => !button.disabled);
      const labels = new Map(buttons.map(button => [button, button.getAttribute('aria-label') || button.innerText.trim()]));
      const label = button => labels.get(button);
      const find = pattern => buttons.find(button => pattern.test(label(button)));
      const now = Date.now();

      const toast = [...document.querySelectorAll('[role=status],[role=alert]')].map(el => el.innerText).join(' | ');
      if (toast && toast !== lastToast) note(`TOAST ${toast}`);
      lastToast = toast;

      const jump = find(/^Jump in with/);
      if (jump) {
        if (!jumpDeadlines.has(jump)) {
          const [min, max] = jumpDelayMs;
          jumpDeadlines.set(jump, now + min + Math.random() * (max - min));
          note(`SEE ${label(jump)}`);
        }
        if (now >= jumpDeadlines.get(jump)) {
          note(`JUMP ${label(jump)}`);
          jumpDeadlines.set(jump, Infinity);
          jump.click();
        }
      }

      const urgent = find(/^Catch/i) ?? find(/Last card/i);
      if (urgent) {
        note(`CLICK ${label(urgent)}`);
        urgent.click();
        return;
      }
      if (now < busyUntil) return;

      const swapWith = buttons.filter(button => label(button).startsWith('Swap hands with'));
      const color = buttons.find(button => /^(red|yellow|green|blue)$/i.test(label(button)));
      const drawn = find(/^Play (?!again)/);
      const playable = buttons.filter(button => button.className.includes('playable'));
      const card = drawn ?? playable.find(button => !/wild/.test(label(button))) ?? playable[0];
      const myTurn = /Your turn|or draw|Draw \d/.test(document.body.innerText);
      const challenge = Math.random() < 0.5 ? find(/^Challenge$/) : undefined;
      const target = swapWith[Math.floor(Math.random() * swapWith.length)];
      const action =
        target ?? color ?? card ?? challenge ?? (myTurn ? find(/^Draw (a card|\d+ cards)(, a trap is set)?$|^Pass$/) : undefined);
      if (!action) return;
      note(`${target ? 'SWAP' : color ? 'COLOR' : card ? 'PLAY' : 'ACT'} ${label(action)}`);
      action.click();
      busyUntil = now + playDelayMs;
    }, tickMs);
    return 'autoplayer started';
  }

  function stop() {
    clearInterval(interval);
    interval = null;
    return 'autoplayer stopped';
  }

  window.autoplayer = { start, stop, log };
  return 'autoplayer loaded: autoplayer.start({ jumpDelayMs, playDelayMs }), autoplayer.stop(), autoplayer.log';
})();
