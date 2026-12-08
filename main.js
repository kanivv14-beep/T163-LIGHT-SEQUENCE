const MOVE_LIMIT = 5;
const LEVEL_THREE_MOVE_LIMIT = 18;
const LEVEL_THREE_TIME_LIMIT = 60;
const LEVEL_FOUR_MOVE_LIMIT = 32;
const LEVEL_FOUR_TIME_LIMIT = 60;
const LEVEL_FIVE_MOVE_LIMIT = 23;
const LEVEL_FIVE_TIME_LIMIT = 60;
const GAME_LEVEL_COUNT = 5;
const GAME_POINTS_PER_LEVEL = 100;
const GAME_MAX_SCORE = GAME_LEVEL_COUNT * GAME_POINTS_PER_LEVEL;
const completedLevels = new Set();
const navigationLinks = document.querySelectorAll('.primary-link, .secondary-link, .level-three-link, .level-four-link, .level-five-link');

function recordLevelCompletion(level) {
  completedLevels.add(level);
  updateMasterVictoryScreen();
}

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
      recordLevelCompletion(1);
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
const levelFourSection = document.querySelector('.level-four-section');
const masterChallengeSection = document.querySelector('.master-challenge-section');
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
  || !masterChallengeSection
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
      recordLevelCompletion(2);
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
const levelFourLink = document.querySelector('.level-four-link');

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
  || !levelFourSection
  || !levelFourLink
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
  recordLevelCompletion(3);
  advancedResetButton.textContent = 'Play again';
  const movesUsed = LEVEL_THREE_MOVE_LIMIT - advancedMovesRemaining;
  advancedResultSummary.textContent = `All three switches and five lamps are confirmed. Moves used: ${movesUsed} of ${LEVEL_THREE_MOVE_LIMIT}. Time left: ${formatAdvancedTime(advancedTimeRemaining)}.`;
  advancedResult.hidden = false;
  levelFourSection.hidden = false;
  setAdvancedFeedback('Puzzle confirmed! Level 4 is unlocked.', 'success');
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

const expertClueItems = [...document.querySelectorAll('.expert-clue')];
const expertStageClues = [...document.querySelectorAll('.expert-stage-clue')];
const expertClueMarkers = [...document.querySelectorAll('.expert-clue-marker')];
const expertGrid = document.querySelector('.expert-grid:not(.master-grid)');
const expertLampClues = expertClueItems
  .map((item) => ({
    lamp: item.dataset.lamp,
    order: Number(item.dataset.order),
    message: item.querySelector('p')?.textContent.trim(),
  }))
  .sort((left, right) => left.order - right.order);
const expertSequence = expertLampClues.map((clue) => clue.lamp);
const expertClueReveals = expertClueMarkers
  .map((marker) => (marker.dataset.reveals ?? '').split(/\s+/).filter(Boolean));
const expertRevealedLamps = expertClueReveals.reduce((lampsList, reveals) => lampsList.concat(reveals), []);
const expertLamps = [...expertGrid.querySelectorAll('.expert-lamp')];
const expertSwitches = [...expertGrid.querySelectorAll('.expert-switch')]
  .sort((left, right) => Number(left.dataset.order) - Number(right.dataset.order));
const expertSwitchControls = expertSwitches.map((relay) => ({
  name: relay.dataset.switch,
  order: Number(relay.dataset.order),
  lamps: (relay.dataset.controls ?? '').split(/\s+/).filter(Boolean),
}));
const expertControlTargets = expertSwitchControls.flatMap((control) => control.lamps);
const expertGridCells = [...expertGrid.querySelectorAll('.expert-cell')];
const expertObstacles = [...document.querySelectorAll('.expert-obstacle')];
const expertAllTiles = [...expertGridCells, ...expertObstacles];
const expertCoordinates = expertAllTiles.map((cell) => `${cell.dataset.row}:${cell.dataset.column}`);
const expertGridPositions = new Map(expertGridCells.map((cell) => [
  `${cell.dataset.row}:${cell.dataset.column}`,
  cell,
]));
const expertBlockedPositions = new Set(expertObstacles.map((cell) => `${cell.dataset.row}:${cell.dataset.column}`));
const expertFeedback = document.querySelector('.expert-feedback');
const expertClueCount = document.querySelector('.expert-clue-count');
const expertClueSearchHint = document.querySelector('.expert-clue-search-hint');
const expertStageCount = document.querySelector('.expert-stage-count');
const expertStageProgress = document.querySelector('.expert-stage-progress');
const expertProgressTrack = expertGrid.parentElement.querySelector('.expert-progress-track');
const expertProgressCount = expertGrid.parentElement.querySelector('.expert-progress-count');
const expertProgressSegments = expertProgressTrack?.querySelectorAll('span') ?? [];
const expertMovesRemainingDisplay = document.querySelector('.expert-moves-remaining');
const expertMoveBudget = document.querySelector('.expert-move-budget');
const expertTimeRemainingDisplay = document.querySelector('.expert-time-remaining');
const expertTimeBudget = document.querySelector('.expert-time-budget');
const expertConfirmButton = document.querySelector('.expert-confirm-button');
const expertResetButton = document.querySelector('.expert-reset-button');
const expertResult = document.querySelector('.level-four-result');
const expertResultSummary = document.querySelector('.level-four-result-summary');
const masterChallengeLink = document.querySelector('.level-five-link');

if (
  expertLampClues.length !== 7
  || expertLampClues.some((clue, index) => !clue.lamp || !clue.message || clue.order !== index + 1)
  || new Set(expertSequence).size !== expertSequence.length
  || expertStageClues.length !== 3
  || expertStageClues.some((stage, index) => (
    Number(stage.dataset.stage) !== index + 1
    || !Number.isInteger(Number(stage.dataset.through))
    || Number(stage.dataset.through) !== [2, 4, 7][index]
    || !stage.querySelector('p')?.textContent.trim()
  ))
  || expertClueMarkers.length !== 4
  || expertClueMarkers.some((marker, index) => (
    !marker.dataset.clue
    || !expertClueReveals[index].length
    || new Set(expertClueReveals[index]).size !== expertClueReveals[index].length
    || expertClueReveals[index].some((lamp) => !expertSequence.includes(lamp))
  ))
  || new Set(expertClueMarkers.map((marker) => marker.dataset.clue)).size !== expertClueMarkers.length
  || new Set(expertRevealedLamps).size !== expertSequence.length
  || expertRevealedLamps.some((lamp) => !expertSequence.includes(lamp))
  || expertLamps.length !== expertSequence.length
  || new Set(expertLamps.map((lamp) => lamp.dataset.lamp)).size !== expertLamps.length
  || expertLamps.some((lamp) => !expertSequence.includes(lamp.dataset.lamp))
  || expertSwitchControls.length !== 4
  || expertSwitchControls.some((control, index) => (
    !control.name
    || control.order !== index + 1
    || !control.lamps.length
    || new Set(control.lamps).size !== control.lamps.length
    || control.lamps.some((lamp) => !expertSequence.includes(lamp))
    || !expertSwitches[index].querySelector('.expert-switch-state')
  ))
  || expertControlTargets.length !== expertSequence.length
  || new Set(expertControlTargets).size !== expertSequence.length
  || expertSequence.some((lamp) => !expertControlTargets.includes(lamp))
  || expertObstacles.length !== 3
  || expertGridCells.length !== 18
  || new Set(expertCoordinates).size !== 21
  || expertAllTiles.some((cell) => (
    !Number.isInteger(Number(cell.dataset.row))
    || !Number.isInteger(Number(cell.dataset.column))
    || Number(cell.dataset.row) < 1
    || Number(cell.dataset.row) > 3
    || Number(cell.dataset.column) < 1
    || Number(cell.dataset.column) > 7
  ))
  || [...Array(3)].some((_, row) => [...Array(7)].some((__, column) => (
    !expertCoordinates.includes(`${row + 1}:${column + 1}`)
  )))
  || !expertGrid
  || !expertFeedback
  || !expertClueCount
  || !expertClueSearchHint
  || !expertStageCount
  || !expertStageProgress
  || !expertProgressTrack
  || !expertProgressCount
  || !expertMovesRemainingDisplay
  || !expertMoveBudget
  || !expertTimeRemainingDisplay
  || !expertTimeBudget
  || !expertConfirmButton
  || !expertResetButton
  || !expertResult
  || !expertResultSummary
  || !masterChallengeLink
  || expertProgressSegments.length !== expertSequence.length
) {
  throw new Error('The Level 4 expert challenge is missing required puzzle elements.');
}

const selectedExpertSwitches = [];
const selectedExpertLamps = [];
const discoveredExpertClues = new Set();
let activeExpertCell = expertSwitches[0];
let isExpertComplete = false;
let isExpertOutOfMoves = false;
let isExpertOutOfTime = false;
let expertMovesRemaining = LEVEL_FOUR_MOVE_LIMIT;
let expertTimeRemaining = LEVEL_FOUR_TIME_LIMIT;
let expertTimerDeadline = null;
let expertTimerInterval = null;
let currentExpertStage = 1;
let expertStagesUnlocked = 0;

function getExpertSwitchForLamp(lampName) {
  return expertSwitchControls.find((control) => control.lamps.includes(lampName));
}

function getExpertMovesRemainingMessage() {
  return expertMovesRemaining === 1
    ? '1 move remains'
    : `${expertMovesRemaining} moves remain`;
}

function setExpertFeedback(message, state) {
  expertFeedback.textContent = message;
  expertFeedback.classList.toggle('is-error', state === 'error');
  expertFeedback.classList.toggle('is-success', state === 'success');
}

function updateExpertProgress() {
  expertProgressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedExpertLamps.length);
  });
  expertProgressTrack.setAttribute('aria-valuenow', String(selectedExpertLamps.length));
  expertProgressCount.innerHTML = `${selectedExpertLamps.length} <span>/ ${expertSequence.length}</span>`;
}

function updateExpertMovesRemaining() {
  expertMovesRemainingDisplay.textContent = String(expertMovesRemaining);
  expertMoveBudget.classList.toggle('is-low', expertMovesRemaining > 0 && expertMovesRemaining <= 5);
  expertMoveBudget.classList.toggle('is-empty', expertMovesRemaining === 0);
}

function formatExpertTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

function updateExpertTimeRemaining() {
  expertTimeRemainingDisplay.textContent = formatExpertTime(expertTimeRemaining);
  expertTimeBudget.classList.toggle('is-low', expertTimeRemaining > 0 && expertTimeRemaining <= 15);
  expertTimeBudget.classList.toggle('is-empty', expertTimeRemaining === 0);
}

function updateExpertControls() {
  const hasAllClues = discoveredExpertClues.size === expertClueMarkers.length;
  const isLocked = isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime;
  const hasAllSwitches = selectedExpertSwitches.length === expertSwitches.length;
  const hasCurrentStageClue = expertStagesUnlocked >= currentExpertStage;

  expertSwitches.forEach((relay) => {
    const isOn = selectedExpertSwitches.includes(relay.dataset.switch);
    relay.setAttribute('aria-pressed', String(isOn));
    relay.setAttribute('aria-disabled', String(!hasAllClues || hasAllSwitches || isLocked));
    relay.classList.toggle('is-on', isOn);
    relay.querySelector('.expert-switch-state').textContent = isOn ? 'ON' : 'OFF';
  });

  expertLamps.forEach((lamp) => {
    const name = lamp.dataset.lamp;
    const controllingSwitch = getExpertSwitchForLamp(name);
    const isPowered = selectedExpertSwitches.includes(controllingSwitch.name);
    const isLit = selectedExpertLamps.includes(name);
    const canActivate = hasAllClues && hasCurrentStageClue && hasAllSwitches && isPowered && !isLocked;

    lamp.setAttribute('aria-pressed', String(isLit));
    lamp.setAttribute('aria-disabled', String(!canActivate));
    lamp.classList.toggle('is-powered', isPowered);
    lamp.classList.toggle('is-lit', isLit);
    lamp.querySelector('.expert-lamp-state').textContent = isLit ? 'ON' : isPowered ? 'READY' : 'OFF';
  });

  expertGridCells
    .filter((cell) => cell.classList.contains('expert-floor'))
    .forEach((cell) => cell.setAttribute('aria-disabled', String(isLocked)));

  expertConfirmButton.disabled = selectedExpertLamps.length !== expertSequence.length || isLocked;
}

function updateExpertGridFocus(shouldFocus) {
  expertGridCells.forEach((cell) => {
    const isCurrent = cell === activeExpertCell;
    cell.classList.toggle('is-current', isCurrent);
    cell.tabIndex = isCurrent ? 0 : -1;
    if (isCurrent) {
      cell.setAttribute('aria-current', 'true');
    } else {
      cell.removeAttribute('aria-current');
    }
  });

  if (shouldFocus) {
    activeExpertCell.focus({ preventScroll: true });
  }
}

function updateExpertClueCollection() {
  const foundCount = discoveredExpertClues.size;
  const hasAllClues = foundCount === expertClueMarkers.length;

  expertClueCount.textContent = `${foundCount} / ${expertClueMarkers.length} FOUND`;
  expertClueSearchHint.textContent = hasAllClues
    ? 'All four circuit clues found. Stage 1 is ready; later stages unlock as you progress.'
    : `${foundCount} of ${expertClueMarkers.length} clues found. Search the inscriptions around the vault.`;

  if (hasAllClues) {
    expertStagesUnlocked = Math.max(expertStagesUnlocked, 1);
    activeExpertCell = expertSwitches[0];
  }

  updateExpertStageClues();
  updateExpertControls();

  if (hasAllClues) {
    updateExpertGridFocus(true);
  }
}

function updateExpertStageClues() {
  const hasAllClues = discoveredExpertClues.size === expertClueMarkers.length;
  expertStageClues.forEach((stage, index) => {
    stage.hidden = index >= expertStagesUnlocked;
  });

  if (!hasAllClues) {
    expertStageCount.textContent = 'LOCKED';
    expertStageProgress.textContent = 'Find all four inscriptions to reveal the first stage clue.';
    return;
  }

  expertStageCount.textContent = `${expertStagesUnlocked} / ${expertStageClues.length} REVEALED`;
  expertStageProgress.textContent = selectedExpertLamps.length === expertSequence.length
    ? 'All three stages are complete. Confirm the full pattern to open the vault.'
    : `Stage ${currentExpertStage} is active. Clear its lamps to reveal the next clue.`;
}

function stopExpertTimer() {
  if (expertTimerInterval !== null) {
    window.clearInterval(expertTimerInterval);
    expertTimerInterval = null;
  }
  expertTimerDeadline = null;
}

function expireExpertChallenge() {
  if (isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime) {
    return;
  }

  isExpertOutOfTime = true;
  stopExpertTimer();
  updateExpertControls();
  expertResetButton.textContent = 'Retry puzzle';
  setExpertFeedback("Time's up. Retry Level 4 to start a fresh attempt.", 'error');
  expertResetButton.focus({ preventScroll: true });
}

function updateExpertTimer() {
  if (expertTimerDeadline === null) {
    return;
  }

  expertTimeRemaining = Math.max(0, Math.ceil((expertTimerDeadline - Date.now()) / 1000));
  updateExpertTimeRemaining();
  if (expertTimeRemaining === 0) {
    expireExpertChallenge();
  }
}

function startExpertTimer() {
  if (expertTimerDeadline === null) {
    if (expertTimeRemaining === 0) {
      expireExpertChallenge();
      return;
    }

    expertTimerDeadline = Date.now() + expertTimeRemaining * 1000;
    expertTimerInterval = window.setInterval(updateExpertTimer, 250);
  }

  updateExpertTimer();
}

function consumeExpertMove() {
  if (isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime) {
    return false;
  }

  startExpertTimer();
  if (isExpertOutOfTime) {
    return false;
  }

  expertMovesRemaining -= 1;
  updateExpertMovesRemaining();
  return true;
}

function getExpertPathDistance(startCell, targetCell) {
  const start = `${startCell.dataset.row}:${startCell.dataset.column}`;
  const target = `${targetCell.dataset.row}:${targetCell.dataset.column}`;
  const queue = [{ position: start, distance: 0 }];
  const visited = new Set([start]);

  while (queue.length) {
    const current = queue.shift();
    if (current.position === target) {
      return current.distance;
    }

    const [row, column] = current.position.split(':').map(Number);
    const neighbors = [
      `${row - 1}:${column}`,
      `${row + 1}:${column}`,
      `${row}:${column - 1}`,
      `${row}:${column + 1}`,
    ];

    neighbors.forEach((position) => {
      if (
        visited.has(position)
        || expertBlockedPositions.has(position)
        || !expertGridPositions.has(position)
      ) {
        return;
      }

      visited.add(position);
      queue.push({ position, distance: current.distance + 1 });
    });
  }

  throw new Error(`The Level 4 route from ${start} to ${target} is blocked.`);
}

function getMinimumExpertMovesToFinish() {
  let minimumMoves = 0;
  let currentCell = activeExpertCell;

  expertSwitchControls.slice(selectedExpertSwitches.length).forEach((control) => {
    const target = expertSwitches.find((relay) => relay.dataset.switch === control.name);
    if (!target) {
      throw new Error(`The Level 4 ${control.name} switch is missing from the vault grid.`);
    }

    minimumMoves += getExpertPathDistance(currentCell, target) + 1;
    currentCell = target;
  });

  expertSequence.slice(selectedExpertLamps.length).forEach((name) => {
    const target = expertLamps.find((lamp) => lamp.dataset.lamp === name);
    if (!target) {
      throw new Error(`The Level 4 ${name} lamp is missing from the vault grid.`);
    }

    minimumMoves += getExpertPathDistance(currentCell, target) + 1;
    currentCell = target;
  });

  return minimumMoves + 1;
}

function finishExpertAttemptIfOutOfMoves(message = 'The remaining moves cannot cover the shortest successful route. Retry Level 4.') {
  if (
    isExpertComplete
    || isExpertOutOfMoves
    || isExpertOutOfTime
    || expertMovesRemaining >= getMinimumExpertMovesToFinish()
  ) {
    return;
  }

  isExpertOutOfMoves = true;
  stopExpertTimer();
  updateExpertControls();
  expertResetButton.textContent = 'Retry puzzle';
  setExpertFeedback(message, 'error');
  expertResetButton.focus({ preventScroll: true });
}

function getExpertCellLabel(cell) {
  if (cell.classList.contains('expert-switch')) {
    return `${cell.dataset.switch[0].toUpperCase()}${cell.dataset.switch.slice(1)} switch`;
  }
  if (cell.classList.contains('expert-lamp')) {
    return `${cell.dataset.lamp[0].toUpperCase()}${cell.dataset.lamp.slice(1)} lamp`;
  }
  return 'open walkway';
}

function handleExpertGridKeydown(event) {
  const directions = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  const direction = directions[event.key];
  if (!direction) {
    return;
  }

  event.preventDefault();
  if (isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime) {
    return;
  }

  const row = Number(activeExpertCell.dataset.row) + direction[0];
  const column = Number(activeExpertCell.dataset.column) + direction[1];
  if (row < 1 || row > 3 || column < 1 || column > 7) {
    setExpertFeedback('The vault wall blocks that route. Choose another direction.');
    return;
  }

  const position = `${row}:${column}`;
  if (expertBlockedPositions.has(position)) {
    setExpertFeedback('Laser barrier ahead. Route around it through an open column; no move used.');
    return;
  }

  const nextCell = expertGridPositions.get(position);
  if (!nextCell) {
    throw new Error(`The Level 4 vault tile at row ${row}, column ${column} is missing.`);
  }

  if (!consumeExpertMove()) {
    return;
  }

  activeExpertCell = nextCell;
  updateExpertGridFocus(true);
  setExpertFeedback(`Moved to ${getExpertCellLabel(nextCell)}. ${getExpertMovesRemainingMessage()}.`);
  finishExpertAttemptIfOutOfMoves();
}

function handleExpertSwitchSelection(relay) {
  if (isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime) {
    return;
  }

  if (activeExpertCell !== relay) {
    setExpertFeedback('Use the arrow keys to reach a switch before activating it.', 'error');
    activeExpertCell.focus({ preventScroll: true });
    return;
  }

  if (discoveredExpertClues.size !== expertClueMarkers.length) {
    setExpertFeedback('Find all four vault clues before activating the switches.');
    return;
  }

  const name = relay.dataset.switch;
  if (selectedExpertSwitches.includes(name)) {
    setExpertFeedback(`${name[0].toUpperCase() + name.slice(1)} is already on. Continue to the next switch.`);
    return;
  }

  if (!consumeExpertMove()) {
    return;
  }

  if (name !== expertSwitchControls[selectedExpertSwitches.length].name) {
    selectedExpertSwitches.length = 0;
    selectedExpertLamps.length = 0;
    currentExpertStage = 1;
    updateExpertProgress();
    updateExpertStageClues();
    updateExpertControls();
    relay.classList.add('is-error');
    window.setTimeout(() => relay.classList.remove('is-error'), 260);
    setExpertFeedback('Wrong switch order. All switches reset; follow Forge, Tide, Prism, then Gate.', 'error');
    finishExpertAttemptIfOutOfMoves();
    return;
  }

  selectedExpertSwitches.push(name);
  updateExpertControls();
  if (selectedExpertSwitches.length === expertSwitches.length) {
    setExpertFeedback('All seven lamps are powered. Route back to the top row and follow the revealed pattern.');
  } else {
    const connectedLamps = expertSwitchControls
      .find((control) => control.name === name)
      .lamps
      .map((lamp) => lamp[0].toUpperCase() + lamp.slice(1))
      .join(' and ');
    const nextSwitch = expertSwitchControls[selectedExpertSwitches.length].name;
    setExpertFeedback(`${name[0].toUpperCase() + name.slice(1)} powers ${connectedLamps}. Activate ${nextSwitch} next.`);
  }

  finishExpertAttemptIfOutOfMoves();
}

function handleExpertLampSelection(lamp) {
  if (isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime) {
    return;
  }

  if (activeExpertCell !== lamp) {
    setExpertFeedback('Use the arrow keys to reach a lamp before activating it.', 'error');
    activeExpertCell.focus({ preventScroll: true });
    return;
  }

  if (discoveredExpertClues.size !== expertClueMarkers.length) {
    setExpertFeedback('Find all four vault clues before activating the lamps.');
    return;
  }

  if (selectedExpertSwitches.length !== expertSwitches.length) {
    if (consumeExpertMove()) {
      setExpertFeedback('Activate Forge, Tide, Prism, and Gate before selecting the lamps.', 'error');
      finishExpertAttemptIfOutOfMoves();
    }
    return;
  }

  if (selectedExpertLamps.length === expertSequence.length) {
    setExpertFeedback('All seven lamps are lit in order. Confirm the sequence to open the vault.', 'success');
    return;
  }

  if (!consumeExpertMove()) {
    return;
  }

  const name = lamp.dataset.lamp;
  if (name !== expertSequence[selectedExpertLamps.length]) {
    const stageStart = currentExpertStage === 1
      ? 0
      : Number(expertStageClues[currentExpertStage - 2].dataset.through);
    selectedExpertLamps.length = stageStart;
    expertLamps.forEach((item) => item.classList.remove('is-error'));
    lamp.classList.add('is-error');
    window.setTimeout(() => lamp.classList.remove('is-error'), 260);
    updateExpertProgress();
    updateExpertStageClues();
    updateExpertControls();
    const restartLamp = expertSequence[stageStart];
    setExpertFeedback(`Wrong lamp. Stage ${currentExpertStage} resets to ${restartLamp[0].toUpperCase() + restartLamp.slice(1)}; earlier stages and switches stay on.`, 'error');
    finishExpertAttemptIfOutOfMoves();
    return;
  }

  selectedExpertLamps.push(name);
  updateExpertProgress();
  updateExpertControls();
  const stageEnd = Number(expertStageClues[currentExpertStage - 1].dataset.through);
  if (
    selectedExpertLamps.length === stageEnd
    && currentExpertStage < expertStageClues.length
  ) {
    const completedStage = currentExpertStage;
    currentExpertStage += 1;
    expertStagesUnlocked = Math.max(expertStagesUnlocked, currentExpertStage);
    updateExpertStageClues();
    updateExpertControls();
    const nextClue = expertStageClues[currentExpertStage - 1].querySelector('p').textContent.trim();
    setExpertFeedback(`Stage ${completedStage} complete! New clue revealed: ${nextClue}`);
  } else if (selectedExpertLamps.length === expertSequence.length) {
    updateExpertStageClues();
    setExpertFeedback('All seven lamps are lit in order. Confirm the sequence to open the vault.', 'success');
  } else {
    const nextLamp = expertSequence[selectedExpertLamps.length];
    setExpertFeedback(`${name[0].toUpperCase() + name.slice(1)} is on. Continue to ${nextLamp[0].toUpperCase() + nextLamp.slice(1)}.`);
  }

  finishExpertAttemptIfOutOfMoves();
}

function handleExpertFloorSelection(cell) {
  if (isExpertComplete || isExpertOutOfMoves || isExpertOutOfTime) {
    return;
  }
  if (activeExpertCell !== cell) {
    activeExpertCell.focus({ preventScroll: true });
    setExpertFeedback('Use the arrow keys to move through the open vault tiles.');
    return;
  }
  setExpertFeedback('This tile is an open passage. Navigate to the next switch or lamp.');
}

function confirmExpertSequence() {
  if (
    isExpertComplete
    || selectedExpertSwitches.length !== expertSwitches.length
    || selectedExpertLamps.length !== expertSequence.length
  ) {
    return;
  }

  if (!consumeExpertMove()) {
    return;
  }

  isExpertComplete = true;
  stopExpertTimer();
  updateExpertControls();
  recordLevelCompletion(4);
  expertResetButton.textContent = 'Play again';
  const movesUsed = LEVEL_FOUR_MOVE_LIMIT - expertMovesRemaining;
  expertResultSummary.textContent = `All four switches and seven lamps are confirmed. Moves used: ${movesUsed} of ${LEVEL_FOUR_MOVE_LIMIT}. Time left: ${formatExpertTime(expertTimeRemaining)}.`;
  expertResult.hidden = false;
  masterChallengeSection.hidden = false;
  setExpertFeedback('Vault opened! The final Master Challenge is unlocked.', 'success');
}

function resetExpertChallenge() {
  const isRetry = isExpertOutOfMoves || isExpertOutOfTime || isExpertComplete;
  selectedExpertSwitches.length = 0;
  selectedExpertLamps.length = 0;
  currentExpertStage = 1;
  isExpertComplete = false;
  isExpertOutOfMoves = false;
  isExpertOutOfTime = false;
  expertResult.hidden = true;

  if (isRetry) {
    stopExpertTimer();
    expertMovesRemaining = LEVEL_FOUR_MOVE_LIMIT;
    expertTimeRemaining = LEVEL_FOUR_TIME_LIMIT;
    activeExpertCell = expertSwitches[0];
  }

  expertResetButton.textContent = 'Reset puzzle';
  expertLamps.forEach((lamp) => lamp.classList.remove('is-error'));
  expertSwitches.forEach((relay) => relay.classList.remove('is-error'));
  updateExpertProgress();
  updateExpertStageClues();
  updateExpertMovesRemaining();
  updateExpertTimeRemaining();
  updateExpertControls();
  updateExpertGridFocus(true);
  setExpertFeedback(isRetry
    ? `Fresh attempt. You have ${LEVEL_FOUR_TIME_LIMIT} seconds and ${LEVEL_FOUR_MOVE_LIMIT} moves. Route around the lasers.`
    : `Puzzle reset. ${getExpertMovesRemainingMessage()}; the timer continues. Find the clues and retrace your route.`);
  finishExpertAttemptIfOutOfMoves();
}

expertGrid.addEventListener('keydown', handleExpertGridKeydown);

expertClueMarkers.forEach((marker, index) => {
  marker.addEventListener('click', () => {
    const clueName = marker.dataset.clue;
    if (!clueName) {
      throw new Error('A Level 4 environmental clue is missing its marker name.');
    }

    if (discoveredExpertClues.has(clueName)) {
      setExpertFeedback('You already found this inscription. Search for another mark.');
      return;
    }

    expertClueReveals[index].forEach((lampName) => {
      const clue = expertClueItems.find((item) => item.dataset.lamp === lampName);
      if (!clue) {
        throw new Error('A Level 4 inscription points to a missing lamp clue.');
      }
      clue.hidden = false;
    });

    discoveredExpertClues.add(clueName);
    marker.classList.add('is-found');
    marker.setAttribute('aria-expanded', 'true');
    updateExpertClueCollection();
    if (discoveredExpertClues.size === expertClueMarkers.length) {
      setExpertFeedback('All four circuit clues found. Stage 1 is unlocked: activate Amber, then Cyan.');
    } else {
      setExpertFeedback(`Inscription found. ${discoveredExpertClues.size} of ${expertClueMarkers.length} clues discovered.`);
    }
  });
});

expertSwitches.forEach((relay) => relay.addEventListener('click', () => handleExpertSwitchSelection(relay)));
expertLamps.forEach((lamp) => lamp.addEventListener('click', () => handleExpertLampSelection(lamp)));
expertGridCells
  .filter((cell) => cell.classList.contains('expert-floor'))
  .forEach((cell) => cell.addEventListener('click', () => handleExpertFloorSelection(cell)));
expertConfirmButton.addEventListener('click', confirmExpertSequence);
expertResetButton.addEventListener('click', resetExpertChallenge);
updateExpertClueCollection();
updateExpertProgress();
updateExpertMovesRemaining();
updateExpertTimeRemaining();
updateExpertGridFocus(false);

const masterGrid = document.querySelector('.master-grid');
const masterLamps = [...masterGrid.querySelectorAll('.master-lamp')];
const masterSwitches = [...masterGrid.querySelectorAll('.master-switch')]
  .sort((left, right) => Number(left.dataset.order) - Number(right.dataset.order));
const masterClueMarkers = [...document.querySelectorAll('.master-clue-marker')];
const masterClueItems = [...document.querySelectorAll('.master-clue')];
const masterStageClues = [...document.querySelectorAll('.master-stage-clue')];
const masterSequence = masterLamps
  .map((lamp) => ({ name: lamp.dataset.lamp, order: Number(lamp.dataset.order) }))
  .sort((left, right) => left.order - right.order)
  .map((lamp) => lamp.name);
const masterSwitchControls = masterSwitches.map((relay) => ({
  name: relay.dataset.switch,
  order: Number(relay.dataset.order),
  lamps: (relay.dataset.controls ?? '').split(/\s+/).filter(Boolean),
}));
const masterGridCells = [...masterGrid.querySelectorAll('.expert-cell')];
const masterObstacles = [...masterGrid.querySelectorAll('.master-obstacle')];
const masterAllTiles = [...masterGridCells, ...masterObstacles];
const masterCoordinates = masterAllTiles.map((cell) => `${cell.dataset.row}:${cell.dataset.column}`);
const masterGridPositions = new Map(masterGridCells.map((cell) => [
  `${cell.dataset.row}:${cell.dataset.column}`,
  cell,
]));
const masterBlockedPositions = new Set(masterObstacles.map((cell) => `${cell.dataset.row}:${cell.dataset.column}`));
const masterFeedback = document.querySelector('.master-feedback');
const masterClueCount = document.querySelector('.master-clue-count');
const masterClueSearchHint = document.querySelector('.master-clue-search-hint');
const masterStageCount = document.querySelector('.master-stage-count');
const masterStageProgress = document.querySelector('.master-stage-progress');
const masterProgressTrack = masterGrid.parentElement.querySelector('.expert-progress-track');
const masterProgressCount = masterGrid.parentElement.querySelector('.expert-progress-count');
const masterProgressSegments = masterProgressTrack?.querySelectorAll('span') ?? [];
const masterMovesRemainingDisplay = document.querySelector('.master-moves-remaining');
const masterMoveBudget = masterGrid.parentElement.querySelector('.expert-move-budget');
const masterTimeRemainingDisplay = document.querySelector('.master-time-remaining');
const masterTimeBudget = masterGrid.parentElement.querySelector('.expert-time-budget');
const masterConfirmButton = document.querySelector('.master-confirm-button');
const masterResetButton = document.querySelector('.master-reset-button');
const masterResult = document.querySelector('.master-result');
const masterResultTitle = document.querySelector('#master-result-title');
const masterResultSummary = document.querySelector('.master-result-summary');
const masterAttemptSummary = document.querySelector('.master-attempt-summary');
const masterFinalScore = document.querySelector('.master-final-score');
const masterCompletedCount = document.querySelector('.master-completed-count');
const masterGameStatus = document.querySelector('.master-game-status');
const masterCompletedLevels = document.querySelector('.master-completed-levels');

if (
  masterLamps.length !== 5
  || masterLamps.some((lamp, index) => (
    !lamp.dataset.lamp || Number(lamp.dataset.order) !== index + 1
  ))
  || new Set(masterSequence).size !== masterSequence.length
  || masterSwitchControls.length !== 3
  || masterSwitchControls.some((control, index) => (
    !control.name
    || control.order !== index + 1
    || !control.lamps.length
    || new Set(control.lamps).size !== control.lamps.length
    || control.lamps.some((lamp) => !masterSequence.includes(lamp))
    || !masterSwitches[index].querySelector('.expert-switch-state')
  ))
  || new Set(masterSwitchControls.flatMap((control) => control.lamps)).size !== masterSequence.length
  || masterSequence.some((lamp) => !masterSwitchControls.some((control) => control.lamps.includes(lamp)))
  || masterClueMarkers.length !== 3
  || masterClueMarkers.some((marker) => !marker.dataset.clue)
  || new Set(masterClueMarkers.map((marker) => marker.dataset.clue)).size !== masterClueMarkers.length
  || masterClueItems.length !== masterClueMarkers.length
  || masterStageClues.length !== 3
  || masterStageClues.some((stage, index) => (
    Number(stage.dataset.stage) !== index + 1
    || Number(stage.dataset.through) !== [2, 4, 5][index]
    || !stage.querySelector('p')?.textContent.trim()
  ))
  || masterObstacles.length !== 2
  || masterGridCells.length !== 13
  || new Set(masterCoordinates).size !== 15
  || [...Array(3)].some((_, row) => [...Array(5)].some((__, column) => (
    !masterCoordinates.includes(`${row + 1}:${column + 1}`)
  )))
  || masterAllTiles.some((cell) => (
    !Number.isInteger(Number(cell.dataset.row))
    || !Number.isInteger(Number(cell.dataset.column))
    || Number(cell.dataset.row) < 1
    || Number(cell.dataset.row) > 3
    || Number(cell.dataset.column) < 1
    || Number(cell.dataset.column) > 5
  ))
  || !masterGrid
  || !masterFeedback
  || !masterClueCount
  || !masterClueSearchHint
  || !masterStageCount
  || !masterStageProgress
  || !masterProgressTrack
  || !masterProgressCount
  || masterProgressSegments.length !== masterSequence.length
  || !masterMovesRemainingDisplay
  || !masterMoveBudget
  || !masterTimeRemainingDisplay
  || !masterTimeBudget
  || !masterConfirmButton
  || !masterResetButton
  || !masterResult
  || !masterResultTitle
  || !masterResultSummary
  || !masterAttemptSummary
  || !masterFinalScore
  || !masterCompletedCount
  || !masterGameStatus
  || !masterCompletedLevels
) {
  throw new Error('The final Master Challenge is missing required puzzle elements.');
}

const masterSwitchSequence = masterSwitchControls.map((control) => control.name);
const selectedMasterSwitches = [];
const selectedMasterLamps = [];
const discoveredMasterClues = new Set();
let activeMasterCell = masterSwitches[0];
let currentMasterStage = 1;
let masterStagesUnlocked = 0;
let isMasterComplete = false;
let isMasterOutOfMoves = false;
let isMasterOutOfTime = false;
let masterMovesRemaining = LEVEL_FIVE_MOVE_LIMIT;
let masterTimeRemaining = LEVEL_FIVE_TIME_LIMIT;
let masterTimerDeadline = null;
let masterTimerInterval = null;

function updateMasterVictoryScreen() {
  const completedCount = completedLevels.size;
  const isVictory = completedCount === GAME_LEVEL_COUNT;
  const score = completedCount * GAME_POINTS_PER_LEVEL;
  const levelNames = [...Array(GAME_LEVEL_COUNT)]
    .map((_, index) => index + 1)
    .filter((level) => completedLevels.has(level))
    .map((level) => `Level ${level}`);
  const remainingCount = GAME_LEVEL_COUNT - completedCount;

  masterResultTitle.textContent = isVictory ? 'Victory!' : 'Master challenge cleared!';
  masterFinalScore.textContent = `${score} / ${GAME_MAX_SCORE}`;
  masterCompletedCount.textContent = `${completedCount} / ${GAME_LEVEL_COUNT}`;
  masterGameStatus.textContent = isVictory ? 'VICTORY' : 'INCOMPLETE';
  masterCompletedLevels.textContent = levelNames.length
    ? `Completed levels: ${levelNames.join(', ')}.`
    : 'Completed levels: none yet.';
  masterResultSummary.textContent = isVictory
    ? 'You completed all five levels of Light Sequences.'
    : `The Master Challenge is solved, but ${remainingCount} ${remainingCount === 1 ? 'level remains' : 'levels remain'}. Complete it for a full-game victory.`;
}

function setMasterFeedback(message, state) {
  masterFeedback.textContent = message;
  masterFeedback.classList.toggle('is-error', state === 'error');
  masterFeedback.classList.toggle('is-success', state === 'success');
}

function updateMasterProgress() {
  masterProgressSegments.forEach((segment, index) => {
    segment.classList.toggle('is-filled', index < selectedMasterLamps.length);
  });
  masterProgressTrack.setAttribute('aria-valuenow', String(selectedMasterLamps.length));
  masterProgressCount.innerHTML = `${selectedMasterLamps.length} <span>/ ${masterSequence.length}</span>`;
}

function updateMasterMovesRemaining() {
  masterMovesRemainingDisplay.textContent = String(masterMovesRemaining);
  masterMoveBudget.classList.toggle('is-low', masterMovesRemaining > 0 && masterMovesRemaining <= 4);
  masterMoveBudget.classList.toggle('is-empty', masterMovesRemaining === 0);
}

function formatMasterTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = String(seconds % 60).padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
}

function updateMasterTimeRemaining() {
  masterTimeRemainingDisplay.textContent = formatMasterTime(masterTimeRemaining);
  masterTimeBudget.classList.toggle('is-low', masterTimeRemaining > 0 && masterTimeRemaining <= 15);
  masterTimeBudget.classList.toggle('is-empty', masterTimeRemaining === 0);
}

function updateMasterControls() {
  const hasAllClues = discoveredMasterClues.size === masterClueMarkers.length;
  const hasAllSwitches = selectedMasterSwitches.length === masterSwitches.length;
  const hasCurrentStageClue = masterStagesUnlocked >= currentMasterStage;
  const isLocked = isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime;

  masterSwitches.forEach((relay) => {
    const isOn = selectedMasterSwitches.includes(relay.dataset.switch);
    relay.setAttribute('aria-pressed', String(isOn));
    relay.setAttribute('aria-disabled', String(!hasAllClues || hasAllSwitches || isLocked));
    relay.classList.toggle('is-on', isOn);
    relay.querySelector('.expert-switch-state').textContent = isOn ? 'ON' : 'OFF';
  });

  masterLamps.forEach((lamp) => {
    const name = lamp.dataset.lamp;
    const control = masterSwitchControls.find((item) => item.lamps.includes(name));
    const isPowered = selectedMasterSwitches.includes(control.name);
    const isLit = selectedMasterLamps.includes(name);
    const canActivate = hasAllClues && hasCurrentStageClue && hasAllSwitches && isPowered && !isLocked;

    lamp.setAttribute('aria-pressed', String(isLit));
    lamp.setAttribute('aria-disabled', String(!canActivate));
    lamp.classList.toggle('is-powered', isPowered);
    lamp.classList.toggle('is-lit', isLit);
    lamp.querySelector('.expert-lamp-state').textContent = isLit ? 'ON' : isPowered ? 'READY' : 'OFF';
  });

  masterGridCells
    .filter((cell) => cell.classList.contains('master-floor'))
    .forEach((cell) => cell.setAttribute('aria-disabled', String(isLocked)));

  masterConfirmButton.disabled = selectedMasterLamps.length !== masterSequence.length || isLocked;
}

function updateMasterGridFocus(shouldFocus) {
  masterGridCells.forEach((cell) => {
    const isCurrent = cell === activeMasterCell;
    cell.classList.toggle('is-current', isCurrent);
    cell.tabIndex = isCurrent ? 0 : -1;
    if (isCurrent) {
      cell.setAttribute('aria-current', 'true');
    } else {
      cell.removeAttribute('aria-current');
    }
  });
  if (shouldFocus) {
    activeMasterCell.focus({ preventScroll: true });
  }
}

function updateMasterStageClues() {
  masterStageClues.forEach((stage, index) => {
    stage.hidden = index >= masterStagesUnlocked;
  });
  if (discoveredMasterClues.size !== masterClueMarkers.length) {
    masterStageCount.textContent = 'LOCKED';
    masterStageProgress.textContent = 'Find all three inscriptions to reveal the first stage clue.';
    return;
  }
  masterStageCount.textContent = `${masterStagesUnlocked} / ${masterStageClues.length} REVEALED`;
  masterStageProgress.textContent = selectedMasterLamps.length === masterSequence.length
    ? 'All three stages are complete. Confirm the full pattern to activate the Prism Core.'
    : `Stage ${currentMasterStage} is active. Clear its lamps to reveal the next clue.`;
}

function updateMasterClueCollection() {
  const foundCount = discoveredMasterClues.size;
  const hasAllClues = foundCount === masterClueMarkers.length;
  masterClueCount.textContent = `${foundCount} / ${masterClueMarkers.length} FOUND`;
  masterClueSearchHint.textContent = hasAllClues
    ? 'All circuit clues found. Stage 1 is ready; later stages unlock as you progress.'
    : `${foundCount} of ${masterClueMarkers.length} clues found. Search the Prism Core inscriptions.`;
  if (hasAllClues) {
    masterStagesUnlocked = Math.max(masterStagesUnlocked, 1);
    activeMasterCell = masterSwitches[0];
  }
  updateMasterStageClues();
  updateMasterControls();
  if (hasAllClues) {
    updateMasterGridFocus(true);
  }
}

function stopMasterTimer() {
  if (masterTimerInterval !== null) {
    window.clearInterval(masterTimerInterval);
    masterTimerInterval = null;
  }
  masterTimerDeadline = null;
}

function expireMasterChallenge() {
  if (isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime) {
    return;
  }
  isMasterOutOfTime = true;
  stopMasterTimer();
  updateMasterControls();
  masterResetButton.textContent = 'Retry challenge';
  setMasterFeedback("Time's up. Retry the Master Challenge for a fresh attempt.", 'error');
  masterResetButton.focus({ preventScroll: true });
}

function updateMasterTimer() {
  if (masterTimerDeadline === null) {
    return;
  }
  masterTimeRemaining = Math.max(0, Math.ceil((masterTimerDeadline - Date.now()) / 1000));
  updateMasterTimeRemaining();
  if (masterTimeRemaining === 0) {
    expireMasterChallenge();
  }
}

function startMasterTimer() {
  if (masterTimerDeadline === null) {
    if (masterTimeRemaining === 0) {
      expireMasterChallenge();
      return;
    }
    masterTimerDeadline = Date.now() + masterTimeRemaining * 1000;
    masterTimerInterval = window.setInterval(updateMasterTimer, 250);
  }
  updateMasterTimer();
}

function consumeMasterMove() {
  if (isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime) {
    return false;
  }
  startMasterTimer();
  if (isMasterOutOfTime) {
    return false;
  }
  masterMovesRemaining -= 1;
  updateMasterMovesRemaining();
  return true;
}

function getMasterPathDistance(startCell, targetCell) {
  const start = `${startCell.dataset.row}:${startCell.dataset.column}`;
  const target = `${targetCell.dataset.row}:${targetCell.dataset.column}`;
  const queue = [{ position: start, distance: 0 }];
  const visited = new Set([start]);

  while (queue.length) {
    const current = queue.shift();
    if (current.position === target) {
      return current.distance;
    }
    const [row, column] = current.position.split(':').map(Number);
    [
      `${row - 1}:${column}`,
      `${row + 1}:${column}`,
      `${row}:${column - 1}`,
      `${row}:${column + 1}`,
    ].forEach((position) => {
      if (
        visited.has(position)
        || masterBlockedPositions.has(position)
        || !masterGridPositions.has(position)
      ) {
        return;
      }
      visited.add(position);
      queue.push({ position, distance: current.distance + 1 });
    });
  }
  throw new Error(`The Master Challenge route from ${start} to ${target} is blocked.`);
}

function getMinimumMasterMovesToFinish() {
  let minimumMoves = 0;
  let currentCell = activeMasterCell;

  masterSwitchSequence.slice(selectedMasterSwitches.length).forEach((name) => {
    const target = masterSwitches.find((relay) => relay.dataset.switch === name);
    if (!target) {
      throw new Error(`The Master Challenge ${name} switch is missing from the grid.`);
    }
    minimumMoves += getMasterPathDistance(currentCell, target) + 1;
    currentCell = target;
  });

  masterSequence.slice(selectedMasterLamps.length).forEach((name) => {
    const target = masterLamps.find((lamp) => lamp.dataset.lamp === name);
    if (!target) {
      throw new Error(`The Master Challenge ${name} lamp is missing from the grid.`);
    }
    minimumMoves += getMasterPathDistance(currentCell, target) + 1;
    currentCell = target;
  });
  return minimumMoves + 1;
}

function finishMasterAttemptIfOutOfMoves() {
  if (
    isMasterComplete
    || isMasterOutOfMoves
    || isMasterOutOfTime
    || masterMovesRemaining >= getMinimumMasterMovesToFinish()
  ) {
    return;
  }
  isMasterOutOfMoves = true;
  stopMasterTimer();
  updateMasterControls();
  masterResetButton.textContent = 'Retry challenge';
  setMasterFeedback('The remaining moves cannot cover the shortest successful route. Retry the Master Challenge.', 'error');
  masterResetButton.focus({ preventScroll: true });
}

function handleMasterGridKeydown(event) {
  const directions = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  const direction = directions[event.key];
  if (!direction) {
    return;
  }
  event.preventDefault();
  if (isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime) {
    return;
  }
  const row = Number(activeMasterCell.dataset.row) + direction[0];
  const column = Number(activeMasterCell.dataset.column) + direction[1];
  if (row < 1 || row > 3 || column < 1 || column > 5) {
    setMasterFeedback('The Prism Core wall blocks that route. Choose another direction.');
    return;
  }
  const position = `${row}:${column}`;
  if (masterBlockedPositions.has(position)) {
    setMasterFeedback('Laser barrier ahead. Route through an open column; no move used.');
    return;
  }
  const nextCell = masterGridPositions.get(position);
  if (!nextCell) {
    throw new Error(`The Master Challenge tile at row ${row}, column ${column} is missing.`);
  }
  if (!consumeMasterMove()) {
    return;
  }
  activeMasterCell = nextCell;
  updateMasterGridFocus(true);
  setMasterFeedback(`Moved to ${nextCell.classList.contains('master-switch') ? `${nextCell.dataset.switch} switch` : nextCell.classList.contains('master-lamp') ? `${nextCell.dataset.lamp} lamp` : 'open walkway'}. ${masterMovesRemaining} moves remain.`);
  finishMasterAttemptIfOutOfMoves();
}

function handleMasterSwitchSelection(relay) {
  if (isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime || activeMasterCell !== relay) {
    return;
  }
  if (discoveredMasterClues.size !== masterClueMarkers.length) {
    setMasterFeedback('Find all three Prism Core clues before activating the switches.');
    return;
  }
  const name = relay.dataset.switch;
  if (selectedMasterSwitches.includes(name)) {
    setMasterFeedback(`${name[0].toUpperCase() + name.slice(1)} is already on. Continue to the next switch.`);
    return;
  }
  if (!consumeMasterMove()) {
    return;
  }
  if (name !== masterSwitchSequence[selectedMasterSwitches.length]) {
    selectedMasterSwitches.length = 0;
    selectedMasterLamps.length = 0;
    currentMasterStage = 1;
    updateMasterProgress();
    updateMasterStageClues();
    updateMasterControls();
    relay.classList.add('is-error');
    window.setTimeout(() => relay.classList.remove('is-error'), 260);
    setMasterFeedback('Wrong switch order. Start again with Beacon, then Current, then Crown.', 'error');
    finishMasterAttemptIfOutOfMoves();
    return;
  }
  selectedMasterSwitches.push(name);
  updateMasterControls();
  if (selectedMasterSwitches.length === masterSwitches.length) {
    setMasterFeedback('All three switches are on. Follow the revealed lamp stages to complete the circuit.');
  } else {
    const nextSwitch = masterSwitchSequence[selectedMasterSwitches.length];
    setMasterFeedback(`${name[0].toUpperCase() + name.slice(1)} is on. Activate ${nextSwitch[0].toUpperCase() + nextSwitch.slice(1)} next.`);
  }
  finishMasterAttemptIfOutOfMoves();
}

function handleMasterLampSelection(lamp) {
  if (isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime || activeMasterCell !== lamp) {
    return;
  }
  if (discoveredMasterClues.size !== masterClueMarkers.length) {
    setMasterFeedback('Find all three Prism Core clues before activating the lamps.');
    return;
  }
  if (selectedMasterSwitches.length !== masterSwitches.length) {
    setMasterFeedback('Activate Beacon, Current, and Crown before selecting the lamps.', 'error');
    return;
  }
  if (selectedMasterLamps.length === masterSequence.length) {
    setMasterFeedback('All five lamps are lit. Confirm the pattern to activate the Prism Core.', 'success');
    return;
  }
  if (!consumeMasterMove()) {
    return;
  }
  const name = lamp.dataset.lamp;
  if (name !== masterSequence[selectedMasterLamps.length]) {
    const stageStart = currentMasterStage === 1
      ? 0
      : Number(masterStageClues[currentMasterStage - 2].dataset.through);
    selectedMasterLamps.length = stageStart;
    masterLamps.forEach((item) => item.classList.remove('is-error'));
    lamp.classList.add('is-error');
    window.setTimeout(() => lamp.classList.remove('is-error'), 260);
    updateMasterProgress();
    updateMasterStageClues();
    updateMasterControls();
    const restartLamp = masterSequence[stageStart];
    setMasterFeedback(`Wrong lamp. Stage ${currentMasterStage} resets to ${restartLamp[0].toUpperCase() + restartLamp.slice(1)}; earlier stages and switches stay on.`, 'error');
    finishMasterAttemptIfOutOfMoves();
    return;
  }
  selectedMasterLamps.push(name);
  updateMasterProgress();
  updateMasterControls();
  const stageEnd = Number(masterStageClues[currentMasterStage - 1].dataset.through);
  if (selectedMasterLamps.length === stageEnd && currentMasterStage < masterStageClues.length) {
    const completedStage = currentMasterStage;
    currentMasterStage += 1;
    masterStagesUnlocked = Math.max(masterStagesUnlocked, currentMasterStage);
    updateMasterStageClues();
    updateMasterControls();
    const nextClue = masterStageClues[currentMasterStage - 1].querySelector('p').textContent.trim();
    setMasterFeedback(`Stage ${completedStage} complete! New clue revealed: ${nextClue}`);
  } else if (selectedMasterLamps.length === masterSequence.length) {
    updateMasterStageClues();
    setMasterFeedback('All five lamps are lit. Confirm the pattern to activate the Prism Core.', 'success');
  } else {
    const nextLamp = masterSequence[selectedMasterLamps.length];
    setMasterFeedback(`${name[0].toUpperCase() + name.slice(1)} is on. Continue to ${nextLamp[0].toUpperCase() + nextLamp.slice(1)}.`);
  }
  finishMasterAttemptIfOutOfMoves();
}

function handleMasterFloorSelection(cell) {
  if (isMasterComplete || isMasterOutOfMoves || isMasterOutOfTime) {
    return;
  }
  if (activeMasterCell !== cell) {
    activeMasterCell.focus({ preventScroll: true });
    setMasterFeedback('Use the arrow keys to move through the open passages.');
    return;
  }
  setMasterFeedback('This tile is an open passage. Navigate to the next switch or lamp.');
}

function confirmMasterSequence() {
  if (
    isMasterComplete
    || selectedMasterSwitches.length !== masterSwitches.length
    || selectedMasterLamps.length !== masterSequence.length
  ) {
    return;
  }
  if (!consumeMasterMove()) {
    return;
  }
  isMasterComplete = true;
  stopMasterTimer();
  updateMasterControls();
  masterResetButton.textContent = 'Play again';
  recordLevelCompletion(5);
  const movesUsed = LEVEL_FIVE_MOVE_LIMIT - masterMovesRemaining;
  masterAttemptSummary.textContent = `Master Challenge moves: ${movesUsed} of ${LEVEL_FIVE_MOVE_LIMIT}. Time left: ${formatMasterTime(masterTimeRemaining)}.`;
  masterResult.hidden = false;
  setMasterFeedback('Prism Core online! You completed the final Master Challenge.', 'success');
}

function resetMasterChallenge() {
  const isRetry = isMasterOutOfMoves || isMasterOutOfTime || isMasterComplete;
  selectedMasterSwitches.length = 0;
  selectedMasterLamps.length = 0;
  currentMasterStage = 1;
  isMasterComplete = false;
  isMasterOutOfMoves = false;
  isMasterOutOfTime = false;
  masterResult.hidden = true;

  if (isRetry) {
    stopMasterTimer();
    masterMovesRemaining = LEVEL_FIVE_MOVE_LIMIT;
    masterTimeRemaining = LEVEL_FIVE_TIME_LIMIT;
    activeMasterCell = masterSwitches[0];
  }
  masterResetButton.textContent = 'Reset puzzle';
  masterLamps.forEach((lamp) => lamp.classList.remove('is-error'));
  masterSwitches.forEach((relay) => relay.classList.remove('is-error'));
  updateMasterProgress();
  updateMasterStageClues();
  updateMasterMovesRemaining();
  updateMasterTimeRemaining();
  updateMasterControls();
  updateMasterGridFocus(true);
  setMasterFeedback(isRetry
    ? `Fresh attempt. You have ${LEVEL_FIVE_TIME_LIMIT} seconds and ${LEVEL_FIVE_MOVE_LIMIT} moves. Search the clues and plan your route.`
    : `Puzzle reset. ${masterMovesRemaining} moves remain; the timer continues. Find the clues and retrace your route.`);
  finishMasterAttemptIfOutOfMoves();
}

masterGrid.addEventListener('keydown', handleMasterGridKeydown);
masterClueMarkers.forEach((marker, index) => {
  marker.addEventListener('click', () => {
    const clueName = marker.dataset.clue;
    if (!clueName) {
      throw new Error('A Master Challenge clue is missing its marker name.');
    }
    if (discoveredMasterClues.has(clueName)) {
      setMasterFeedback('You already found this inscription. Search for another mark.');
      return;
    }
    masterClueItems[index].hidden = false;
    discoveredMasterClues.add(clueName);
    marker.classList.add('is-found');
    marker.setAttribute('aria-expanded', 'true');
    updateMasterClueCollection();
    setMasterFeedback(discoveredMasterClues.size === masterClueMarkers.length
      ? 'All three clues found. Stage 1 is unlocked: activate Amber, then Cyan.'
      : `Inscription found. ${discoveredMasterClues.size} of ${masterClueMarkers.length} clues discovered.`);
  });
});
masterSwitches.forEach((relay) => relay.addEventListener('click', () => handleMasterSwitchSelection(relay)));
masterLamps.forEach((lamp) => lamp.addEventListener('click', () => handleMasterLampSelection(lamp)));
masterGridCells
  .filter((cell) => cell.classList.contains('master-floor'))
  .forEach((cell) => cell.addEventListener('click', () => handleMasterFloorSelection(cell)));
masterConfirmButton.addEventListener('click', confirmMasterSequence);
masterResetButton.addEventListener('click', resetMasterChallenge);
updateMasterClueCollection();
updateMasterProgress();
updateMasterMovesRemaining();
updateMasterTimeRemaining();
updateMasterGridFocus(false);
