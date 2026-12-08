const MOVE_LIMIT = 5;
const navigationLinks = document.querySelectorAll('.primary-link, .secondary-link, .level-three-link');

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
const movesRemainingDisplay = document.querySelector('.moves-remaining');
const moveBudget = document.querySelector('.move-budget');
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
  || !movesRemainingDisplay
  || !moveBudget
  || progressSegments.length !== sequence.length
) {
  throw new Error('The Level 1 game is missing required interface elements.');
}

const selectedLamps = [];
let isComplete = false;
let isOutOfMoves = false;
let movesRemaining = MOVE_LIMIT;

function updateProgress() {
  progressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedLamps.length);
  });
  progressBar.setAttribute('aria-valuenow', String(selectedLamps.length));
  progressCount.innerHTML = `${selectedLamps.length} <span>/ ${sequence.length}</span>`;
}

function updateMovesRemaining() {
  movesRemainingDisplay.textContent = String(movesRemaining);
  moveBudget.classList.toggle('is-low', movesRemaining > 0 && movesRemaining <= 2);
  moveBudget.classList.toggle('is-empty', movesRemaining === 0);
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
  const isRetry = isOutOfMoves;
  selectedLamps.length = 0;
  isComplete = false;
  isOutOfMoves = false;
  if (isRetry) {
    movesRemaining = MOVE_LIMIT;
  }
  resetButton.textContent = 'Reset room';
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
  updateMovesRemaining();
  setFeedback(isRetry
    ? `New attempt. You have ${MOVE_LIMIT} moves. Inspect the clues, then select your first lamp.`
    : `Room reset. ${movesRemaining} moves remain. Inspect the clues, then select your first lamp.`);
}

lamps.forEach((lamp) => {
  lamp.addEventListener('click', () => {
    if (isComplete || isOutOfMoves) {
      return;
    }

    const name = lamp.dataset.lamp;
    if (selectedLamps.includes(name)) {
      setFeedback(`${name} is already on. Choose another lamp.`);
      return;
    }

    movesRemaining -= 1;
    updateMovesRemaining();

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
      if (movesRemaining === 0) {
        isOutOfMoves = true;
        lamps.forEach((item) => {
          item.disabled = true;
        });
        resetButton.textContent = 'Retry level';
        setFeedback('Out of moves. Retry the level to start a fresh attempt.', 'error');
      } else {
        setFeedback(`That is not the next lamp. Start again and follow the clue. ${movesRemaining} moves remain.`, 'error');
      }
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

    if (movesRemaining === 0) {
      isOutOfMoves = true;
      lamps.forEach((item) => {
        item.disabled = true;
      });
      resetButton.textContent = 'Retry level';
      setFeedback('Out of moves. Retry the level to start a fresh attempt.', 'error');
      return;
    }

    setFeedback(`${name} is on. Choose the next lamp in the sequence.`);
  });
});

updateMovesRemaining();
resetButton.addEventListener('click', resetRoom);

const relaySequence = ['moon', 'ember', 'exit'];
const relayLabels = { moon: 'Lunar', ember: 'Ember', exit: 'Exit' };
const relaySwitches = [...document.querySelectorAll('.relay-switch')];
const combinationOutputs = [...document.querySelectorAll('.combination-output')];
const switchFeedback = document.querySelector('.switch-feedback');
const switchProgressTrack = document.querySelector('.switch-progress-track');
const switchProgressCount = document.querySelector('.switch-progress-count');
const switchResetButton = document.querySelector('.switch-reset-button');
const switchProgressSegments = switchProgressTrack?.querySelectorAll('span') ?? [];
const switchMovesRemainingDisplay = document.querySelector('.switch-moves-remaining');
const switchMoveBudget = document.querySelector('.switch-move-budget');
const switchCompletionResult = document.querySelector('.level-two-result');
const switchCompletionSummary = document.querySelector('.level-two-result-summary');
const levelThreeSection = document.querySelector('.level-three-section');
const combinationRequirements = combinationOutputs.map((output) => ({
  lamp: output.dataset.combinationLamp,
  switches: (output.dataset.requires ?? '').split(/\s+/).filter(Boolean),
}));

if (
  relaySwitches.length !== relaySequence.length
  || relaySwitches.some((relay) => !relaySequence.includes(relay.dataset.relay))
  || new Set(relaySwitches.map((relay) => relay.dataset.relay)).size !== relaySwitches.length
  || combinationOutputs.length !== relaySequence.length
  || combinationRequirements.some((combination, index) => (
    !combination.lamp
    || !combination.switches.length
    || !relaySequence.includes(combination.lamp)
    || new Set(combination.switches).size !== combination.switches.length
    || combination.switches.some((name) => !relaySequence.includes(name))
    || !combinationOutputs[index].querySelector('.combination-status')
  ))
  || new Set(combinationRequirements.map((combination) => combination.lamp)).size !== combinationOutputs.length
  || !switchFeedback
  || !switchProgressTrack
  || !switchProgressCount
  || !switchResetButton
  || !switchMovesRemainingDisplay
  || !switchMoveBudget
  || !switchCompletionResult
  || !switchCompletionSummary
  || !levelThreeSection
  || switchProgressSegments.length !== relaySequence.length
) {
  throw new Error('The Level 2 switch challenge is missing required interface elements.');
}

const selectedRelays = [];
let isSwitchChallengeComplete = false;
let isSwitchOutOfMoves = false;
let switchMovesRemaining = MOVE_LIMIT;

function updateSwitchProgress() {
  switchProgressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedRelays.length);
  });
  switchProgressTrack.setAttribute('aria-valuenow', String(selectedRelays.length));
  switchProgressCount.innerHTML = `${selectedRelays.length} <span>/ ${relaySequence.length}</span>`;
}

function updateSwitchMovesRemaining() {
  switchMovesRemainingDisplay.textContent = String(switchMovesRemaining);
  switchMoveBudget.classList.toggle('is-low', switchMovesRemaining > 0 && switchMovesRemaining <= 2);
  switchMoveBudget.classList.toggle('is-empty', switchMovesRemaining === 0);
}

function updateCombinationOutputs() {
  const activeRelays = new Set(selectedRelays);

  combinationOutputs.forEach((output, index) => {
    const combination = combinationRequirements[index];
    const isLit = combination.switches.every((name) => activeRelays.has(name));
    const lampName = `${combination.lamp[0].toUpperCase()}${combination.lamp.slice(1)}`;
    const requiredSwitches = combination.switches
      .map((name) => relayLabels[name])
      .join(' and ');

    output.classList.toggle('is-lit', isLit);
    output.querySelector('.combination-status').textContent = isLit ? 'ON' : 'OFF';
    output.setAttribute('aria-label', `${lampName} lamp, ${isLit ? 'on' : 'off'}; requires ${requiredSwitches} switches`);
  });
}

function setSwitchFeedback(message, state) {
  switchFeedback.textContent = message;
  switchFeedback.classList.toggle('is-error', state === 'error');
  switchFeedback.classList.toggle('is-success', state === 'success');
}

function resetSwitchChallenge() {
  const isRetry = isSwitchOutOfMoves;
  selectedRelays.length = 0;
  isSwitchChallengeComplete = false;
  isSwitchOutOfMoves = false;
  if (isRetry) {
    switchMovesRemaining = MOVE_LIMIT;
  }
  switchResetButton.textContent = 'Reset switches';

  relaySwitches.forEach((relay) => {
    const card = relay.closest('.relay-card');
    const switchState = relay.querySelector('.switch-state');

    if (!card || !switchState) {
      throw new Error('A Level 2 switch is missing its status display.');
    }

    card.classList.remove('is-powered', 'is-error');
    relay.disabled = false;
    relay.setAttribute('aria-pressed', 'false');
    switchState.textContent = 'OFF';
  });

  updateCombinationOutputs();
  updateSwitchProgress();
  updateSwitchMovesRemaining();
  setSwitchFeedback(isRetry
    ? `New attempt. You have ${MOVE_LIMIT} moves. Read the clue, then activate the Lunar switch.`
    : `Switches reset. ${switchMovesRemaining} moves remain. Read the clue, then activate the Lunar switch.`);
}

relaySwitches.forEach((relay) => {
  relay.addEventListener('click', () => {
    if (isSwitchChallengeComplete || isSwitchOutOfMoves) {
      return;
    }

    const name = relay.dataset.relay;
    if (!name) {
      throw new Error('A Level 2 switch is missing its circuit name.');
    }

    if (selectedRelays.includes(name)) {
      setSwitchFeedback(`${relayLabels[name]} switch is already on. Activate the next switch.`);
      return;
    }

    switchMovesRemaining -= 1;
    updateSwitchMovesRemaining();

    if (name !== relaySequence[selectedRelays.length]) {
      selectedRelays.length = 0;
      relaySwitches.forEach((item) => {
        const card = item.closest('.relay-card');
        const switchState = item.querySelector('.switch-state');

        if (!card || !switchState) {
          throw new Error('A Level 2 switch is missing its status display.');
        }

        card.classList.remove('is-powered');
        item.disabled = false;
        item.setAttribute('aria-pressed', 'false');
        switchState.textContent = 'OFF';
      });

      const card = relay.closest('.relay-card');
      if (!card) {
        throw new Error('A Level 2 switch is not attached to its control panel.');
      }

      card.classList.add('is-error');
      window.setTimeout(() => card.classList.remove('is-error'), 260);
      updateCombinationOutputs();
      updateSwitchProgress();
      if (switchMovesRemaining === 0) {
        isSwitchOutOfMoves = true;
        relaySwitches.forEach((item) => {
          item.disabled = true;
        });
        switchResetButton.textContent = 'Retry level';
        setSwitchFeedback('Out of moves. Retry the level to start a fresh attempt.', 'error');
      } else {
        setSwitchFeedback(`Wrong switch order. Relays and lamps reset. ${switchMovesRemaining} moves remain.`, 'error');
      }
      return;
    }

    const relayCard = relay.closest('.relay-card');
    const switchState = relay.querySelector('.switch-state');

    if (!relayCard || !switchState) {
      throw new Error('A Level 2 switch is missing its status display.');
    }

    selectedRelays.push(name);
    relayCard.classList.add('is-powered');
    relay.disabled = true;
    relay.setAttribute('aria-pressed', 'true');
    switchState.textContent = 'ON';
    updateCombinationOutputs();
    updateSwitchProgress();

    if (selectedRelays.length === relaySequence.length) {
      if (!combinationOutputs.every((output) => output.classList.contains('is-lit'))) {
        throw new Error('The completed switch sequence did not activate every lamp combination.');
      }
      isSwitchChallengeComplete = true;
      switchCompletionSummary.textContent = `All three lamps are powered. Moves used: ${MOVE_LIMIT - switchMovesRemaining} of ${MOVE_LIMIT}; ${switchMovesRemaining} remain.`;
      switchCompletionResult.hidden = false;
      levelThreeSection.hidden = false;
      setSwitchFeedback('Level 2 complete! All lamps are powered. Level 3 is unlocked.', 'success');
      return;
    }

    if (switchMovesRemaining === 0) {
      isSwitchOutOfMoves = true;
      relaySwitches.forEach((item) => {
        item.disabled = true;
      });
      switchResetButton.textContent = 'Retry level';
      setSwitchFeedback('Out of moves. Retry the level to start a fresh attempt.', 'error');
      return;
    }

    setSwitchFeedback(`${relayLabels[name]} switch is on. Check the lamp outputs and activate the next switch.`);
  });
});

updateSwitchMovesRemaining();
updateCombinationOutputs();
switchResetButton.addEventListener('click', resetSwitchChallenge);
