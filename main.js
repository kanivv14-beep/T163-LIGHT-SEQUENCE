const MOVE_LIMIT = 5;
const LEVEL_THREE_MOVE_LIMIT = 18;
const LEVEL_THREE_TIME_LIMIT = 60;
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
  || relaySwitches.some((relay) => !relay.closest('.relay-card')?.querySelector('.relay-connections strong'))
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

function getSwitchMovesRemainingMessage() {
  return `${switchMovesRemaining} ${switchMovesRemaining === 1 ? 'move remains' : 'moves remain'}`;
}

function updateCombinationOutputs() {
  const activeRelays = new Set(selectedRelays);

  combinationOutputs.forEach((output, index) => {
    const combination = combinationRequirements[index];
    const isLit = combination.switches.every((name) => activeRelays.has(name));
    const isPartiallyPowered = !isLit && combination.switches.some((name) => activeRelays.has(name));
    const lampName = `${combination.lamp[0].toUpperCase()}${combination.lamp.slice(1)}`;
    const requiredSwitches = combination.switches
      .map((name) => relayLabels[name])
      .join(' and ');

    output.classList.toggle('is-lit', isLit);
    output.classList.toggle('is-partial', isPartiallyPowered);
    output.querySelector('.combination-status').textContent = isLit ? 'ON' : isPartiallyPowered ? 'WAIT' : 'OFF';
    const state = isLit ? 'on' : isPartiallyPowered ? 'partially powered' : 'off';
    output.setAttribute('aria-label', `${lampName} lamp, ${state}; requires ${requiredSwitches} switches`);
  });
}

function updateRelayConnections() {
  relaySwitches.forEach((relay) => {
    const connectionLabel = relay.closest('.relay-card')?.querySelector('.relay-connections strong');
    const relayName = relay.dataset.relay;

    if (!connectionLabel || !relayName) {
      throw new Error('A Level 2 switch is missing its connected-lamp display.');
    }

    const connectedLamps = combinationRequirements
      .filter((combination) => combination.switches.includes(relayName))
      .map((combination) => combination.lamp.toUpperCase());

    if (connectedLamps.length === 0) {
      throw new Error(`The ${relayLabels[relayName]} switch is not connected to a lamp.`);
    }

    connectionLabel.textContent = connectedLamps.join(' + ');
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
    : `Switches reset. ${getSwitchMovesRemainingMessage()}. Read the clue, then activate the Lunar switch.`);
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
        setSwitchFeedback(`Wrong switch order. Relays and lamps reset. ${getSwitchMovesRemainingMessage()}.`, 'error');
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
      switchCompletionSummary.textContent = `All three lamps are powered. Moves used: ${MOVE_LIMIT - switchMovesRemaining} of ${MOVE_LIMIT}; ${getSwitchMovesRemainingMessage()}.`;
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
updateRelayConnections();
switchResetButton.addEventListener('click', resetSwitchChallenge);

const advancedClueItems = [...document.querySelectorAll('.advanced-clue')];
const advancedClueMarkers = [...document.querySelectorAll('.advanced-clue-marker')];
const advancedClueCount = document.querySelector('.advanced-clue-count');
const advancedClueSearchHint = document.querySelector('.advanced-clue-search-hint');
const advancedSequenceClues = advancedClueItems
  .map((item) => ({
    lamp: item.dataset.lamp,
    order: Number(item.dataset.order),
    message: item.querySelector('p')?.textContent.trim(),
  }))
  .sort((left, right) => left.order - right.order);
const advancedSequence = advancedSequenceClues.map((clue) => clue.lamp);
const advancedClueReveals = advancedClueMarkers
  .map((marker) => (marker.dataset.reveals ?? '').split(/\s+/).filter(Boolean));
const advancedRevealedLamps = advancedClueReveals.reduce((lamps, reveals) => lamps.concat(reveals), []);
const advancedLamps = [...document.querySelectorAll('.advanced-lamp')];
const advancedSwitches = [...document.querySelectorAll('.advanced-switch')];
const advancedSwitchSequence = advancedSwitches.map((relay) => relay.dataset.switch);
const advancedSwitchControls = advancedSwitches.map((relay) => ({
  name: relay.dataset.switch,
  lamps: (relay.dataset.controls ?? '').split(/\s+/).filter(Boolean),
}));
const advancedControlTargets = advancedSwitchControls.flatMap((control) => control.lamps);
const advancedGrid = document.querySelector('.advanced-lamp-grid');
const advancedGridCells = [...advancedLamps, ...advancedSwitches];
const advancedGridCoordinates = advancedGridCells.map((cell) => `${cell.dataset.row}:${cell.dataset.column}`);
const advancedFeedback = document.querySelector('.advanced-feedback');
const advancedProgressTrack = document.querySelector('.advanced-progress-track');
const advancedProgressCount = document.querySelector('.advanced-progress-count');
const advancedProgressSegments = advancedProgressTrack?.querySelectorAll('span') ?? [];
const advancedMovesRemainingDisplay = document.querySelector('.advanced-moves-remaining');
const advancedMoveBudget = document.querySelector('.advanced-move-budget');
const advancedTimeRemainingDisplay = document.querySelector('.advanced-time-remaining');
const advancedTimeBudget = document.querySelector('.advanced-time-budget');
const advancedConfirmButton = document.querySelector('.advanced-confirm-button');
const advancedResetButton = document.querySelector('.advanced-reset-button');
const advancedResult = document.querySelector('.level-three-result');
const advancedResultSummary = document.querySelector('.level-three-result-summary');

if (
  advancedSequenceClues.length !== 5
  || advancedSequenceClues.some((clue, index) => (
    !clue.lamp
    || !clue.message
    || clue.order !== index + 1
  ))
  || new Set(advancedSequence).size !== advancedSequence.length
  || advancedClueMarkers.length !== 3
  || advancedClueMarkers.some((marker, index) => (
    !marker.dataset.clue
    || !advancedClueReveals[index].length
    || new Set(advancedClueReveals[index]).size !== advancedClueReveals[index].length
    || advancedClueReveals[index].some((lamp) => !advancedSequence.includes(lamp))
  ))
  || new Set(advancedClueMarkers.map((marker) => marker.dataset.clue)).size !== advancedClueMarkers.length
  || new Set(advancedRevealedLamps).size !== advancedSequence.length
  || advancedRevealedLamps.some((lamp) => !advancedSequence.includes(lamp))
  || advancedLamps.length !== advancedSequence.length
  || new Set(advancedLamps.map((lamp) => lamp.dataset.lamp)).size !== advancedLamps.length
  || advancedLamps.some((lamp) => !advancedSequence.includes(lamp.dataset.lamp))
  || advancedSwitchSequence.join(' ') !== 'lunar ember exit'
  || advancedSwitchControls.some((control, index) => (
    !control.name
    || !control.lamps.length
    || new Set(control.lamps).size !== control.lamps.length
    || control.lamps.some((lamp) => !advancedSequence.includes(lamp))
    || !advancedSwitches[index].querySelector('.advanced-switch-state')
    || !advancedSwitches[index].querySelector('.advanced-switch-connections')
  ))
  || advancedControlTargets.length !== advancedSequence.length
  || new Set(advancedControlTargets).size !== advancedSequence.length
  || advancedSequence.some((lamp) => !advancedControlTargets.includes(lamp))
  || new Set(advancedGridCoordinates).size !== advancedGridCells.length
  || advancedGridCells.some((cell) => (
    !Number.isInteger(Number(cell.dataset.row))
    || !Number.isInteger(Number(cell.dataset.column))
    || Number(cell.dataset.row) < 1
    || Number(cell.dataset.row) > 2
    || Number(cell.dataset.column) < 1
    || Number(cell.dataset.column) > 5
  ))
  || !advancedGrid
  || !advancedFeedback
  || !advancedClueCount
  || !advancedClueSearchHint
  || !advancedProgressTrack
  || !advancedProgressCount
  || !advancedMovesRemainingDisplay
  || !advancedMoveBudget
  || !advancedTimeRemainingDisplay
  || !advancedTimeBudget
  || !advancedConfirmButton
  || !advancedResetButton
  || !advancedResult
  || !advancedResultSummary
  || advancedProgressSegments.length !== advancedSequence.length
) {
  throw new Error('The Level 3 advanced challenge is missing required interface elements.');
}

const selectedAdvancedSwitches = [];
const selectedAdvancedLamps = [];
const discoveredAdvancedClues = new Set();
let activeAdvancedCell = advancedSwitches[0];
let isAdvancedComplete = false;
let isAdvancedOutOfMoves = false;
let isAdvancedOutOfTime = false;
let advancedMovesRemaining = LEVEL_THREE_MOVE_LIMIT;
let advancedTimeRemaining = LEVEL_THREE_TIME_LIMIT;
let advancedTimerDeadline = null;
let advancedTimerInterval = null;

function getAdvancedSwitchForLamp(lampName) {
  return advancedSwitchControls.find((control) => control.lamps.includes(lampName));
}

function getAdvancedMovesRemainingMessage() {
  return advancedMovesRemaining === 1
    ? '1 move remains'
    : `${advancedMovesRemaining} moves remain`;
}

function setAdvancedFeedback(message, state) {
  advancedFeedback.textContent = message;
  advancedFeedback.classList.toggle('is-error', state === 'error');
  advancedFeedback.classList.toggle('is-success', state === 'success');
}

function updateAdvancedProgress() {
  advancedProgressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedAdvancedLamps.length);
  });
  advancedProgressTrack.setAttribute('aria-valuenow', String(selectedAdvancedLamps.length));
  advancedProgressCount.innerHTML = `${selectedAdvancedLamps.length} <span>/ ${advancedSequence.length}</span>`;
}

function updateAdvancedMovesRemaining() {
  advancedMovesRemainingDisplay.textContent = String(advancedMovesRemaining);
  advancedMoveBudget.classList.toggle('is-low', advancedMovesRemaining > 0 && advancedMovesRemaining <= 3);
  advancedMoveBudget.classList.toggle('is-empty', advancedMovesRemaining === 0);
}

function formatAdvancedTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

function updateAdvancedTimeRemaining() {
  advancedTimeRemainingDisplay.textContent = formatAdvancedTime(advancedTimeRemaining);
  advancedTimeBudget.classList.toggle('is-low', advancedTimeRemaining > 0 && advancedTimeRemaining <= 10);
  advancedTimeBudget.classList.toggle('is-empty', advancedTimeRemaining === 0);
}

function updateAdvancedControls() {
  const hasAllClues = discoveredAdvancedClues.size === advancedClueMarkers.length;
  const isLocked = isAdvancedComplete || isAdvancedOutOfMoves || isAdvancedOutOfTime;
  const hasAllSwitches = selectedAdvancedSwitches.length === advancedSwitches.length;

  advancedSwitches.forEach((relay) => {
    const isOn = selectedAdvancedSwitches.includes(relay.dataset.switch);
    relay.setAttribute('aria-pressed', String(isOn));
    relay.setAttribute('aria-disabled', String(!hasAllClues || hasAllSwitches || isLocked));
    relay.classList.toggle('is-on', isOn);
    relay.querySelector('.advanced-switch-state').textContent = isOn ? 'ON' : 'OFF';
    relay.querySelector('.advanced-switch-connections').textContent = advancedSwitchControls
      .find((control) => control.name === relay.dataset.switch)
      .lamps
      .map((lamp) => lamp.toUpperCase())
      .join(' + ');
  });

  advancedLamps.forEach((lamp) => {
    const name = lamp.dataset.lamp;
    const controllingSwitch = getAdvancedSwitchForLamp(name);
    const isPowered = selectedAdvancedSwitches.includes(controllingSwitch.name);
    const isLit = selectedAdvancedLamps.includes(name);
    const canActivate = hasAllClues && hasAllSwitches && isPowered && !isLocked;

    lamp.setAttribute('aria-pressed', String(isLit));
    lamp.setAttribute('aria-disabled', String(!canActivate));
    lamp.classList.toggle('is-powered', isPowered);
    lamp.classList.toggle('is-lit', isLit);
    lamp.querySelector('.advanced-lamp-state').textContent = isLit ? 'ON' : isPowered ? 'READY' : 'OFF';
  });

  advancedConfirmButton.disabled = selectedAdvancedLamps.length !== advancedSequence.length || isLocked;
}

function updateAdvancedGridFocus(shouldFocus) {
  advancedGridCells.forEach((cell) => {
    const isCurrent = cell === activeAdvancedCell;
    cell.classList.toggle('is-current', isCurrent);
    cell.tabIndex = isCurrent ? 0 : -1;
    if (isCurrent) {
      cell.setAttribute('aria-current', 'true');
    } else {
      cell.removeAttribute('aria-current');
    }
  });

  if (shouldFocus) {
    activeAdvancedCell.focus({ preventScroll: true });
  }
}

function updateAdvancedClueCollection() {
  const foundCount = discoveredAdvancedClues.size;
  const hasAllClues = foundCount === advancedClueMarkers.length;

  advancedClueCount.textContent = `${foundCount} / ${advancedClueMarkers.length} FOUND`;
  advancedClueSearchHint.textContent = hasAllClues
    ? 'All clues found. Start at Lunar, then follow the switch and lamp sequences.'
    : `${foundCount} of ${advancedClueMarkers.length} clues found. Search the etchings around the room.`;
  updateAdvancedControls();

  if (hasAllClues) {
    activeAdvancedCell = advancedSwitches[0];
    updateAdvancedGridFocus(true);
  }
}

function stopAdvancedTimer() {
  if (advancedTimerInterval !== null) {
    window.clearInterval(advancedTimerInterval);
    advancedTimerInterval = null;
  }
  advancedTimerDeadline = null;
}

function expireAdvancedChallenge() {
  if (isAdvancedComplete || isAdvancedOutOfMoves || isAdvancedOutOfTime) {
    return;
  }

  isAdvancedOutOfTime = true;
  stopAdvancedTimer();
  updateAdvancedControls();
  advancedResetButton.textContent = 'Retry puzzle';
  setAdvancedFeedback("Time's up. Retry Level 3 to start a fresh attempt.", 'error');
  advancedResetButton.focus({ preventScroll: true });
}

function updateAdvancedTimer() {
  if (advancedTimerDeadline === null) {
    return;
  }

  advancedTimeRemaining = Math.max(0, Math.ceil((advancedTimerDeadline - Date.now()) / 1000));
  updateAdvancedTimeRemaining();
  if (advancedTimeRemaining === 0) {
    expireAdvancedChallenge();
  }
}

function startAdvancedTimer() {
  if (advancedTimerDeadline === null) {
    if (advancedTimeRemaining === 0) {
      expireAdvancedChallenge();
      return;
    }

    advancedTimerDeadline = Date.now() + advancedTimeRemaining * 1000;
    advancedTimerInterval = window.setInterval(updateAdvancedTimer, 250);
  }

  updateAdvancedTimer();
}

function consumeAdvancedMove() {
  if (isAdvancedComplete || isAdvancedOutOfMoves || isAdvancedOutOfTime) {
    return false;
  }

  startAdvancedTimer();
  if (isAdvancedOutOfTime) {
    return false;
  }

  advancedMovesRemaining -= 1;
  updateAdvancedMovesRemaining();
  return true;
}

function getMinimumMovesToFinishAdvancedChallenge() {
  let minimumMoves = 0;
  let currentCell = activeAdvancedCell;
  const remainingSwitches = advancedSwitchSequence.slice(selectedAdvancedSwitches.length);
  const remainingLamps = advancedSequence.slice(selectedAdvancedLamps.length);

  remainingSwitches.forEach((name) => {
    const target = advancedSwitches.find((relay) => relay.dataset.switch === name);
    if (!target) {
      throw new Error(`The Level 3 ${name} switch is missing from the navigation grid.`);
    }

    minimumMoves += Math.abs(Number(currentCell.dataset.row) - Number(target.dataset.row));
    minimumMoves += Math.abs(Number(currentCell.dataset.column) - Number(target.dataset.column)) + 1;
    currentCell = target;
  });

  remainingLamps.forEach((name) => {
    const target = advancedLamps.find((lamp) => lamp.dataset.lamp === name);
    if (!target) {
      throw new Error(`The Level 3 ${name} lamp is missing from the navigation grid.`);
    }

    minimumMoves += Math.abs(Number(currentCell.dataset.row) - Number(target.dataset.row));
    minimumMoves += Math.abs(Number(currentCell.dataset.column) - Number(target.dataset.column)) + 1;
    currentCell = target;
  });

  return minimumMoves + 1;
}

function finishAdvancedAttemptIfOutOfMoves(message = 'Not enough moves remain to finish the route. Retry Level 3 to start fresh.') {
  if (
    isAdvancedComplete
    || isAdvancedOutOfTime
    || advancedMovesRemaining >= getMinimumMovesToFinishAdvancedChallenge()
  ) {
    return;
  }

  isAdvancedOutOfMoves = true;
  stopAdvancedTimer();
  updateAdvancedControls();
  advancedResetButton.textContent = 'Retry puzzle';
  setAdvancedFeedback(message, 'error');
  advancedResetButton.focus({ preventScroll: true });
}

function setAdvancedActiveCell(cell) {
  activeAdvancedCell = cell;
  updateAdvancedGridFocus(true);
}

function getAdvancedCellLabel(cell) {
  if (cell.classList.contains('advanced-switch')) {
    return `${cell.dataset.switch[0].toUpperCase()}${cell.dataset.switch.slice(1)} switch`;
  }
  const lampName = cell.dataset.lamp;
  return `${lampName[0].toUpperCase()}${lampName.slice(1)} lamp`;
}

function resetAdvancedChallenge() {
  const isRetry = isAdvancedOutOfMoves || isAdvancedOutOfTime || isAdvancedComplete;
  selectedAdvancedSwitches.length = 0;
  selectedAdvancedLamps.length = 0;
  isAdvancedComplete = false;
  isAdvancedOutOfMoves = false;
  isAdvancedOutOfTime = false;
  advancedResult.hidden = true;

  if (isRetry) {
    stopAdvancedTimer();
    advancedMovesRemaining = LEVEL_THREE_MOVE_LIMIT;
    advancedTimeRemaining = LEVEL_THREE_TIME_LIMIT;
    activeAdvancedCell = advancedSwitches[0];
  }

  advancedResetButton.textContent = 'Reset puzzle';
  advancedLamps.forEach((lamp) => lamp.classList.remove('is-error'));
  advancedSwitches.forEach((relay) => relay.classList.remove('is-error'));

  updateAdvancedProgress();
  updateAdvancedMovesRemaining();
  updateAdvancedTimeRemaining();
  updateAdvancedControls();
  updateAdvancedGridFocus(true);
  setAdvancedFeedback(isRetry
    ? `Fresh attempt. You have ${LEVEL_THREE_TIME_LIMIT} seconds and ${LEVEL_THREE_MOVE_LIMIT} moves. Follow the clues and navigate carefully.`
    : `Puzzle reset. ${getAdvancedMovesRemainingMessage()}; the timer continues. Find the clues and retrace your route.`);
  finishAdvancedAttemptIfOutOfMoves();
}

function handleAdvancedGridKeydown(event) {
  const directions = {
    ArrowUp: [-1, 0],
    ArrowRight: [0, 1],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
  };
  const direction = directions[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  if (isAdvancedComplete || isAdvancedOutOfMoves || isAdvancedOutOfTime) {
    return;
  }

  if (discoveredAdvancedClues.size !== advancedClueMarkers.length) {
    setAdvancedFeedback('Find all three environmental clues before navigating the puzzle.');
    return;
  }

  const row = Number(activeAdvancedCell.dataset.row) + direction[0];
  const column = Number(activeAdvancedCell.dataset.column) + direction[1];
  const nextCell = advancedGridCells.find((cell) => (
    Number(cell.dataset.row) === row && Number(cell.dataset.column) === column
  ));

  if (!nextCell) {
    setAdvancedFeedback('There is no lamp or switch in that direction.', 'error');
    return;
  }

  if (!consumeAdvancedMove()) {
    return;
  }

  setAdvancedActiveCell(nextCell);
  setAdvancedFeedback(`Moved to ${getAdvancedCellLabel(nextCell)}. ${getAdvancedMovesRemainingMessage()}.`);
  finishAdvancedAttemptIfOutOfMoves('That route used too many moves to finish. Retry Level 3 to start fresh.');
}

function handleAdvancedSwitchSelection(relay) {
  if (isAdvancedComplete || isAdvancedOutOfMoves || isAdvancedOutOfTime) {
    return;
  }

  if (activeAdvancedCell !== relay) {
    setAdvancedFeedback('Use the arrow keys to reach a switch before activating it.', 'error');
    activeAdvancedCell.focus({ preventScroll: true });
    return;
  }

  if (discoveredAdvancedClues.size !== advancedClueMarkers.length) {
    setAdvancedFeedback('Find all three environmental clues before activating the switches.');
    return;
  }

  const name = relay.dataset.switch;
  if (selectedAdvancedSwitches.includes(name)) {
    setAdvancedFeedback(`${name[0].toUpperCase() + name.slice(1)} is already on. Continue to the next switch.`);
    return;
  }

  if (!consumeAdvancedMove()) {
    return;
  }

  if (name !== advancedSwitchSequence[selectedAdvancedSwitches.length]) {
    selectedAdvancedSwitches.length = 0;
    selectedAdvancedLamps.length = 0;
    updateAdvancedProgress();
    updateAdvancedControls();
    relay.classList.add('is-error');
    window.setTimeout(() => relay.classList.remove('is-error'), 260);
    setAdvancedFeedback('Wrong switch order. All switches reset; follow Lunar, Ember, then Exit.', 'error');
    finishAdvancedAttemptIfOutOfMoves('Wrong switch order. There are not enough moves left to finish; retry Level 3.');
    return;
  }

  selectedAdvancedSwitches.push(name);
  updateAdvancedControls();

  if (selectedAdvancedSwitches.length === advancedSwitchSequence.length) {
    setAdvancedFeedback('All five lamps are powered. Move up to Ember, then left to Jade to begin the lamp sequence.');
  } else {
    const connectedLamps = advancedSwitchControls
      .find((control) => control.name === name)
      .lamps
      .map((lamp) => lamp[0].toUpperCase() + lamp.slice(1))
      .join(' and ');
    const nextSwitch = advancedSwitchSequence[selectedAdvancedSwitches.length];
    setAdvancedFeedback(`${relay.dataset.switch[0].toUpperCase() + relay.dataset.switch.slice(1)} powers ${connectedLamps}. Activate the ${nextSwitch} switch next.`);
  }

  finishAdvancedAttemptIfOutOfMoves();
}

function handleAdvancedLampSelection(lamp) {
  if (isAdvancedComplete || isAdvancedOutOfMoves || isAdvancedOutOfTime) {
    return;
  }

  if (activeAdvancedCell !== lamp) {
    setAdvancedFeedback('Use the arrow keys to reach a lamp before activating it.', 'error');
    activeAdvancedCell.focus({ preventScroll: true });
    return;
  }

  if (discoveredAdvancedClues.size !== advancedClueMarkers.length) {
    setAdvancedFeedback('Find all three environmental clues before activating the lamps.');
    return;
  }

  if (selectedAdvancedSwitches.length !== advancedSwitchSequence.length) {
    if (consumeAdvancedMove()) {
      setAdvancedFeedback('Activate Lunar, Ember, and Exit in order before selecting the lamps.', 'error');
      finishAdvancedAttemptIfOutOfMoves('Lamp selected before the switches were ready. Retry Level 3 to stay within the move limit.');
    }
    return;
  }

  if (!consumeAdvancedMove()) {
    return;
  }

  const name = lamp.dataset.lamp;
  if (name !== advancedSequence[selectedAdvancedLamps.length]) {
    selectedAdvancedLamps.length = 0;
    advancedLamps.forEach((item) => item.classList.remove('is-error'));
    lamp.classList.add('is-error');
    window.setTimeout(() => lamp.classList.remove('is-error'), 260);
    updateAdvancedProgress();
    updateAdvancedControls();
    setAdvancedFeedback('Wrong lamp. The lamp sequence resets to Jade; your switches stay on.', 'error');
    finishAdvancedAttemptIfOutOfMoves('Wrong lamp. There are not enough moves left to finish; retry Level 3.');
    return;
  }

  selectedAdvancedLamps.push(name);
  updateAdvancedProgress();
  updateAdvancedControls();

  if (selectedAdvancedLamps.length === advancedSequence.length) {
    setAdvancedFeedback('All five lamps are lit in order. Confirm the sequence to finish.', 'success');
  } else {
    const nextLamp = advancedSequence[selectedAdvancedLamps.length];
    setAdvancedFeedback(`${name[0].toUpperCase() + name.slice(1)} is on. Continue to ${nextLamp[0].toUpperCase() + nextLamp.slice(1)}.`);
  }

  finishAdvancedAttemptIfOutOfMoves();
}

function confirmAdvancedSequence() {
  if (
    isAdvancedComplete
    || selectedAdvancedSwitches.length !== advancedSwitchSequence.length
    || selectedAdvancedLamps.length !== advancedSequence.length
  ) {
    return;
  }

  if (!consumeAdvancedMove()) {
    return;
  }

  isAdvancedComplete = true;
  stopAdvancedTimer();
  updateAdvancedControls();
  advancedResetButton.textContent = 'Play again';
  const movesUsed = LEVEL_THREE_MOVE_LIMIT - advancedMovesRemaining;
  advancedResultSummary.textContent = `All three switches and five lamps are confirmed. Moves used: ${movesUsed} of ${LEVEL_THREE_MOVE_LIMIT}. Time left: ${formatAdvancedTime(advancedTimeRemaining)}.`;
  advancedResult.hidden = false;
  setAdvancedFeedback('Puzzle confirmed! You solved the Level 3 advanced challenge.', 'success');
}

advancedGrid.addEventListener('keydown', handleAdvancedGridKeydown);

advancedClueMarkers.forEach((marker, index) => {
  marker.addEventListener('click', () => {
    const clueName = marker.dataset.clue;
    if (!clueName) {
      throw new Error('A Level 3 environmental clue is missing its marker name.');
    }

    if (discoveredAdvancedClues.has(clueName)) {
      setAdvancedFeedback('You already found this etching. Search for another faint mark.');
      return;
    }

    advancedClueReveals[index].forEach((lampName) => {
      const clue = advancedClueItems.find((item) => item.dataset.lamp === lampName);
      if (!clue) {
        throw new Error('A Level 3 etching points to a missing pattern clue.');
      }
      clue.hidden = false;
    });

    discoveredAdvancedClues.add(clueName);
    marker.classList.add('is-found');
    marker.setAttribute('aria-expanded', 'true');
    updateAdvancedClueCollection();

    if (discoveredAdvancedClues.size === advancedClueMarkers.length) {
      setAdvancedFeedback('All three clues found. Start with the Lunar switch and follow the revealed order.');
    } else {
      setAdvancedFeedback(`Etching found. ${discoveredAdvancedClues.size} of ${advancedClueMarkers.length} clues discovered.`);
    }
  });
});

advancedSwitches.forEach((relay) => {
  relay.addEventListener('click', () => handleAdvancedSwitchSelection(relay));
});

advancedLamps.forEach((lamp) => {
  lamp.addEventListener('click', () => handleAdvancedLampSelection(lamp));
});

advancedConfirmButton.addEventListener('click', confirmAdvancedSequence);
advancedResetButton.addEventListener('click', resetAdvancedChallenge);
updateAdvancedClueCollection();
updateAdvancedProgress();
updateAdvancedMovesRemaining();
updateAdvancedTimeRemaining();
updateAdvancedGridFocus(false);
