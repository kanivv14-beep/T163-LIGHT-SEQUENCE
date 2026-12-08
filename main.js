const navigationLinks = document.querySelectorAll('.primary-link, .secondary-link');

navigationLinks.forEach((link) => {
  link.addEventListener('click', () => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });
});

const clueMarkers = [...document.querySelectorAll('.environment-clue')];
const clueEntries = [...document.querySelectorAll('.clue-entry')];
const clueDiscoveryCount = document.querySelector('.clue-discovery-count');
const clueSearchHint = document.querySelector('.clue-search-hint');
const sequenceClues = clueMarkers
  .map((marker) => ({
    id: marker.dataset.clue,
    lamp: marker.dataset.lamp,
    order: Number(marker.dataset.order),
    message: marker.dataset.message,
  }))
  .sort((left, right) => left.order - right.order);
const sequence = sequenceClues.map((clue) => clue.lamp);
const lamps = [...document.querySelectorAll('.game-lamp')];
const feedback = document.querySelector('.game-feedback');
const progressBar = document.querySelector('.progress-track');
const progressCount = document.querySelector('.progress-count');
const resetButton = document.querySelector('.reset-button');
const progressSegments = progressBar?.querySelectorAll('span') ?? [];
const discoveredClues = new Set();

if (
  sequenceClues.length !== 3
  || sequenceClues.some((clue, index) => !clue.id || !clue.lamp || !clue.message || clue.order !== index + 1)
  || new Set(sequence).size !== sequence.length
  || lamps.length !== sequence.length
  || new Set(lamps.map((lamp) => lamp.dataset.lamp)).size !== lamps.length
  || lamps.some((lamp) => !sequence.includes(lamp.dataset.lamp))
  || clueEntries.length !== sequenceClues.length
  || clueEntries.some((entry) => !sequenceClues.some((clue) => clue.id === entry.dataset.clueEntry))
  || !feedback
  || !progressBar
  || !progressCount
  || !resetButton
  || !clueDiscoveryCount
  || !clueSearchHint
  || progressSegments.length !== sequence.length
) {
  throw new Error('The Level 1 game is missing required interface elements.');
}

const selectedLamps = [];
let isComplete = false;

function updateProgress() {
  progressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedLamps.length);
  });
  progressBar.setAttribute('aria-valuenow', String(selectedLamps.length));
  progressCount.innerHTML = `${selectedLamps.length} <span>/ ${sequence.length}</span>`;
}

function setFeedback(message, state) {
  feedback.textContent = message;
  feedback.classList.toggle('is-error', state === 'error');
  feedback.classList.toggle('is-success', state === 'success');
}

clueMarkers.forEach((marker) => {
  marker.addEventListener('click', () => {
    const clue = sequenceClues.find((item) => item.id === marker.dataset.clue);
    const entry = clueEntries.find((item) => item.dataset.clueEntry === marker.dataset.clue);

    if (!clue || !entry) {
      throw new Error('An environmental clue is missing its matching clue entry.');
    }

    if (discoveredClues.has(clue.id)) {
      setFeedback(`Clue already found: ${clue.message}`);
      return;
    }

    discoveredClues.add(clue.id);
    marker.classList.add('is-found');
    marker.setAttribute('aria-expanded', 'true');
    entry.hidden = false;
    clueDiscoveryCount.textContent = `${discoveredClues.size} / ${sequenceClues.length} FOUND`;

    if (discoveredClues.size === sequenceClues.length) {
      const lampOrder = sequenceClues
        .map((item) => `${item.lamp[0].toUpperCase()}${item.lamp.slice(1)}`)
        .join(' → ');
      clueSearchHint.textContent = `All clues found. Sequence: ${lampOrder}.`;
    } else {
      clueSearchHint.textContent = `${discoveredClues.size} of ${sequenceClues.length} clues found. Keep looking around the room.`;
    }

    setFeedback(`Clue discovered: ${clue.message}`);
  });
});

function resetRoom() {
  selectedLamps.length = 0;
  isComplete = false;
  discoveredClues.clear();

  lamps.forEach((lamp) => {
    lamp.classList.remove('is-lit');
    lamp.disabled = false;
    lamp.setAttribute('aria-pressed', 'false');
  });

  clueMarkers.forEach((marker) => {
    marker.classList.remove('is-found');
    marker.setAttribute('aria-expanded', 'false');
  });
  clueEntries.forEach((entry) => {
    entry.hidden = true;
  });
  clueDiscoveryCount.textContent = `0 / ${sequenceClues.length} FOUND`;
  clueSearchHint.textContent = 'Inspect the glowing marks around the room to uncover the sequence.';

  updateProgress();
  setFeedback('Room reset. Inspect the clues, then select your first lamp.');
}

lamps.forEach((lamp) => {
  lamp.addEventListener('click', () => {
    if (isComplete) {
      return;
    }

    const name = lamp.dataset.lamp;
    if (selectedLamps.includes(name)) {
      setFeedback(`${name} is already on. Choose another lamp.`);
      return;
    }

    if (name !== sequence[selectedLamps.length]) {
      selectedLamps.length = 0;
      lamps.forEach((item) => {
        item.classList.remove('is-lit');
        item.disabled = false;
        item.setAttribute('aria-pressed', 'false');
      });
      lamp.classList.add('is-error');
      window.setTimeout(() => lamp.classList.remove('is-error'), 260);
      updateProgress();
      setFeedback('That is not the next lamp. Start again and follow the clue.', 'error');
      return;
    }

    selectedLamps.push(name);
    lamp.classList.add('is-lit');
    lamp.disabled = true;
    lamp.setAttribute('aria-pressed', 'true');
    updateProgress();

    if (selectedLamps.length === sequence.length) {
      isComplete = true;
      setFeedback('Sequence complete! You brought the observatory to life.', 'success');
      return;
    }

    setFeedback(`${name} is on. Choose the next lamp in the sequence.`);
  });
});

resetButton.addEventListener('click', resetRoom);

const relaySequence = ['moon', 'ember', 'exit'];
const relaySwitches = [...document.querySelectorAll('.relay-switch')];
const switchFeedback = document.querySelector('.switch-feedback');
const switchProgressTrack = document.querySelector('.switch-progress-track');
const switchProgressCount = document.querySelector('.switch-progress-count');
const switchResetButton = document.querySelector('.switch-reset-button');
const switchProgressSegments = switchProgressTrack?.querySelectorAll('span') ?? [];

if (
  relaySwitches.length !== relaySequence.length
  || relaySwitches.some((relay) => !relaySequence.includes(relay.dataset.relay))
  || !switchFeedback
  || !switchProgressTrack
  || !switchProgressCount
  || !switchResetButton
  || switchProgressSegments.length !== relaySequence.length
) {
  throw new Error('The Level 2 switch challenge is missing required interface elements.');
}

const selectedRelays = [];
let isSwitchChallengeComplete = false;

function updateSwitchProgress() {
  switchProgressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedRelays.length);
  });
  switchProgressTrack.setAttribute('aria-valuenow', String(selectedRelays.length));
  switchProgressCount.innerHTML = `${selectedRelays.length} <span>/ ${relaySequence.length}</span>`;
}

function setSwitchFeedback(message, state) {
  switchFeedback.textContent = message;
  switchFeedback.classList.toggle('is-error', state === 'error');
  switchFeedback.classList.toggle('is-success', state === 'success');
}

function resetSwitchChallenge() {
  selectedRelays.length = 0;
  isSwitchChallengeComplete = false;

  relaySwitches.forEach((relay) => {
    const card = relay.closest('.relay-card');
    const outputState = card?.querySelector('.output-state');
    const switchState = relay.querySelector('.switch-state');

    if (!card || !outputState || !switchState) {
      throw new Error('A Level 2 relay is missing its lamp status display.');
    }

    card.classList.remove('is-powered', 'is-error');
    relay.disabled = false;
    relay.setAttribute('aria-pressed', 'false');
    outputState.textContent = 'OFF';
    switchState.textContent = 'OFF';
  });

  updateSwitchProgress();
  setSwitchFeedback('Switches reset. Read the clue, then activate the Lunar relay.');
}

relaySwitches.forEach((relay) => {
  relay.addEventListener('click', () => {
    if (isSwitchChallengeComplete) {
      return;
    }

    const name = relay.dataset.relay;
    if (!name) {
      throw new Error('A Level 2 relay is missing its circuit name.');
    }

    if (selectedRelays.includes(name)) {
      setSwitchFeedback(`${name} circuit is already on. Activate the next relay.`);
      return;
    }

    if (name !== relaySequence[selectedRelays.length]) {
      selectedRelays.length = 0;
      relaySwitches.forEach((item) => {
        const card = item.closest('.relay-card');
        const outputState = card?.querySelector('.output-state');
        const switchState = item.querySelector('.switch-state');

        if (!card || !outputState || !switchState) {
          throw new Error('A Level 2 relay is missing its lamp status display.');
        }

        card.classList.remove('is-powered');
        item.disabled = false;
        item.setAttribute('aria-pressed', 'false');
        outputState.textContent = 'OFF';
        switchState.textContent = 'OFF';
      });

      const card = relay.closest('.relay-card');
      if (!card) {
        throw new Error('A Level 2 relay is not attached to its control panel.');
      }

      card.classList.add('is-error');
      window.setTimeout(() => card.classList.remove('is-error'), 260);
      updateSwitchProgress();
      setSwitchFeedback('Wrong relay. The circuit sequence reset. Try again from Moon.', 'error');
      return;
    }

    const relayCard = relay.closest('.relay-card');
    const outputState = relayCard?.querySelector('.output-state');
    const switchState = relay.querySelector('.switch-state');

    if (!relayCard || !outputState || !switchState) {
      throw new Error('A Level 2 relay is missing its lamp status display.');
    }

    selectedRelays.push(name);
    relayCard.classList.add('is-powered');
    relay.disabled = true;
    relay.setAttribute('aria-pressed', 'true');
    outputState.textContent = 'ON';
    switchState.textContent = 'ON';
    updateSwitchProgress();

    if (selectedRelays.length === relaySequence.length) {
      isSwitchChallengeComplete = true;
      setSwitchFeedback('Circuit sequence complete! All three lamps are powered.', 'success');
      return;
    }

    setSwitchFeedback(`${name} relay is on. Activate the next circuit.`);
  });
});

switchResetButton.addEventListener('click', resetSwitchChallenge);
