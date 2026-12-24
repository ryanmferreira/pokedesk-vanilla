import { characterState } from "./player-state.js";

/* ==========================================================================
   STATES AND GLOBAL SELECTORS
   ========================================================================== */

// Player Elements
const characterImageElement = document.getElementById('character-image-element');
const avaliablePoints = document.getElementById('points-label');
const lastSavedElement = document.getElementById('last-saved');

// Player Health Displays
const playerHealthElement = document.getElementById('player-health');
const maxHpElement = document.getElementById('max-hp');
const currentHpElement = document.getElementById('hp-display');
const hpPercentageElement = document.getElementById('hp-percentage');
const hpCurrentPercentageElement = document.getElementById('hp-current-percentage');
const hpStatusElement = document.getElementById('hp-status');
const hpDonutElement = document.querySelector('.hp-donut');

// Player Form Inputs
const characterName = document.getElementById('character-name');
const characterRace = document.getElementById('character-race');
const characterClass = document.getElementById('character-class');
const characterCash = document.getElementById('inventory-cash');
const characterImageInput = document.getElementById('character-image');

// Player Attribute Displays
// (updated dynamically via `attr-<name>` ids)

// Player Base Values
const baseHp = 0;

let characterMaxHp = calculateMaxHP();

// Modals and Buttons
const addCharacterImage = document.getElementById('add-image-button');
const addCharacterImageModal = document.getElementById('add-character-image-modal');

/* ==========================================================================
   PLAYER MANAGEMENT
   ========================================================================== */

export function calculateMaxHP() {
    const resistance = getAttributeTotal('resistance');
    return Math.max(0, baseHp + (resistance * 15));
}

export function updateMaxHP() {
    characterMaxHp = calculateMaxHP();
}

export function updatePlayerHP() {
    updateMaxHP();

    const currentHp = characterState?.hp ?? 0;
    const maxHp = Math.max(0, characterMaxHp);

    if (currentHpElement) {
        currentHpElement.textContent = currentHp;
    }

    if (maxHpElement) {
        maxHpElement.textContent = maxHp;
    }

    if (hpStatusElement) {
        hpStatusElement.textContent = `${currentHp}/${maxHp}`;
    }

    const percentage = maxHp > 0
        ? Math.max(0, Math.min(100, Math.round((currentHp / maxHp) * 100)))
        : 0;

    if (hpPercentageElement) {
        hpPercentageElement.textContent = `${percentage}%`;
    }

    if (hpCurrentPercentageElement) {
        hpCurrentPercentageElement.textContent = `${percentage}%`;
    }

    let healthState = 'healthy';

    if (percentage < 30) {
        healthState = 'critical';
    } else if (percentage <= 75) {
        healthState = 'wounded';
    }

    if (playerHealthElement) {
        playerHealthElement.dataset.healthState = healthState;
    }

    if (hpDonutElement) {
        hpDonutElement.style.setProperty('--percentage', `${percentage}%`);
    }
}

const ATTRIBUTE_NAMES = ['resistance', 'strength', 'mind', 'agility'];

function getAdditionalPoints(attributeName) {
    const additionalPoints = characterState?.additionalPoints;

    if (!additionalPoints || typeof additionalPoints !== 'object') {
        return 0;
    }

    return Number(additionalPoints[attributeName]) || 0;
}

export function getAttributeTotal(attributeName) {
    const baseValue = Number(characterState?.attributes?.[attributeName]) || 0;

    return baseValue + getAdditionalPoints(attributeName);
}

function updateAttributeDisplay(attributeName) {
    const attrDisplay = document.getElementById(`attr-${attributeName}`);

    if (attrDisplay) {
        attrDisplay.textContent = getAttributeTotal(attributeName);
    }
}

export function alterAdditionalPoints(attributeName, quantity) {
    if (!ATTRIBUTE_NAMES.includes(attributeName)) {
        return 0;
    }

    if (!characterState.additionalPoints || typeof characterState.additionalPoints !== 'object') {
        characterState.additionalPoints = {
            resistance: 0,
            strength: 0,
            mind: 0,
            agility: 0
        };
    }

    const currentValue = getAdditionalPoints(attributeName);
    const newValue = currentValue + quantity;

    characterState.additionalPoints[attributeName] = newValue;

    updateAttributeDisplay(attributeName);
    updatePlayerHP();

    return newValue;
}

function getUsedAttributePoints() {
    let usedPoints = 0;

    for (const value of Object.values(characterState?.attributes ?? {})) {
        usedPoints += Number(value) || 0;
    }

    return usedPoints;
}

function getMaxAttributePoints() {
    return (Number(characterState?.points) || 0) + 4;
}

export function getAvailableAttributePoints() {
    return getMaxAttributePoints() - getUsedAttributePoints();
}

export function updateAvailablePoints() {
    if (!avaliablePoints) return;

    avaliablePoints.innerText = `Points to distribute: ${getAvailableAttributePoints()}`;
}

export function alterCharacterPoints(quantity) {
    const currentPoints = Math.max(0, Number(characterState.points) || 0);
    const minimumPoints = Math.max(0, getUsedAttributePoints() - 4);
    const lowerBound = Math.min(currentPoints, minimumPoints);
    const newPoints = Math.max(lowerBound, currentPoints + quantity);

    characterState.points = newPoints;
    updateAvailablePoints();

    return newPoints;
}

export function alterAttribute(attributeName, quantity) {
    if (!characterState?.attributes) return;

    const currentUsedPoints = getUsedAttributePoints();
    const maxPointsAllowed = getMaxAttributePoints();

    if (quantity > 0 && currentUsedPoints >= maxPointsAllowed) {
        updateAvailablePoints();
        return;
    }

    const currentValue = characterState.attributes[attributeName] || 0;
    const newValue = currentValue + quantity;

    if (newValue < 1) return;

    characterState.attributes[attributeName] = newValue;

    updateAvailablePoints();
    updateAttributeDisplay(attributeName);
    updatePlayerHP();
}

export function alterHP(quantity) {
    updateMaxHP();

    characterState.hp = (characterState.hp || 0) + quantity;

    if (characterState.hp > characterMaxHp) {
        characterState.hp = characterMaxHp;
    } else if (characterState.hp < 0) {
        characterState.hp = 0;
    }

    updatePlayerHP();
}

/* ==========================================================================
   LOAD / SAVE PLAYER STATUS
   ========================================================================== */

export function getPlayerInfo() {
    if (characterName) {
        characterState.name = characterName.value;
    }

    if (characterRace) {
        characterState.race = characterRace.value;
    }

    if (characterClass) {
        characterState.class = characterClass.value;
    }

    if (characterCash) {
        characterState.cash = parseFloat(characterCash.value);
    }

    if (characterImageInput) {
        characterState.image = characterImageInput.value;
    }

    updateLastSaved();
    updatePlayerImage();
    updatePlayerHP();
    updatePlayerName();
}

export function updateLastSaved() {
    if (!lastSavedElement || !characterState?.lastSaved) {
        if (lastSavedElement) {
            lastSavedElement.textContent = '';
        }
        return;
    }

    const date = new Date(characterState.lastSaved);

    if (isNaN(date.getTime())) {
        lastSavedElement.textContent = '';
        return;
    }

    lastSavedElement.textContent = "Last saved: " + date.toLocaleString("pt-BR", {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    });
}

window.updateLastSaved = updateLastSaved;

export function setPlayerInfo() {
    const nameInput = document.getElementById('character-name');
    const raceInput = document.getElementById('character-race');
    const classInput = document.getElementById('character-class');
    const cashInput = document.getElementById('inventory-cash');
    const imageInput = document.getElementById('character-image');

    if (nameInput) {
        nameInput.value = characterState.name ?? '';
    }

    if (raceInput) {
        raceInput.value = characterState.race ?? '';
    }

    if (classInput) {
        classInput.value = characterState.class ?? '';
    }

    if (cashInput) {
        cashInput.value = characterState.cash ?? 0;
    }

    if (imageInput) {
        imageInput.value = characterState.image ?? '';
    }

    updateLastSaved();

    if (characterState.attributes) {
        for (const attr of Object.keys(characterState.attributes)) {
            updateAttributeDisplay(attr);
        }
    }

    updatePlayerImage();
    updatePlayerHP();
    updatePlayerName();

    alterAttribute('resistance', 0);
}

export function updatePlayerName() {
    const nameElements = document.querySelectorAll('.get-player-name');
    const nameToDisplay = (characterState.name || 'Player').toUpperCase();

    nameElements.forEach(el => {
        el.textContent = nameToDisplay;
    });
}

export function updatePlayerImage() {
    if (characterImageElement) {
        characterImageElement.src = characterState.image || '';
    }
}

/* ==========================================================================
   MODAL IMAGE CONTROLS
   ========================================================================== */

export function openCharacterAddImage() {
    if (characterImageInput) {
        characterImageInput.value = characterState.image || '';
    }

    addCharacterImageModal?.classList.remove('hidden');
}

export function closeCharacterAddImage() {
    if (characterImageInput) {
        characterState.image = characterImageInput.value;
    }

    updatePlayerImage();

    addCharacterImageModal?.classList.add('hidden');
}

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */

characterName?.addEventListener('change', getPlayerInfo);
characterRace?.addEventListener('change', getPlayerInfo);
characterClass?.addEventListener('change', getPlayerInfo);
characterCash?.addEventListener('change', getPlayerInfo);

addCharacterImage?.addEventListener('click', () => {
    openCharacterAddImage();
});

/* ==========================================================================
   GLOBAL FUNCTIONS
   ========================================================================== */

window.calculateMaxHP = calculateMaxHP;
window.updateMaxHP = updateMaxHP;
window.updatePlayerHP = updatePlayerHP;
window.alterAttribute = alterAttribute;
window.alterAdditionalPoints = alterAdditionalPoints;
window.alterCharacterPoints = alterCharacterPoints;
window.alterHP = alterHP;
window.getPlayerInfo = getPlayerInfo;
window.setPlayerInfo = setPlayerInfo;
window.updatePlayerName = updatePlayerName;
window.updatePlayerImage = updatePlayerImage;
window.openCharacterAddImage = openCharacterAddImage;
window.closeCharacterAddImage = closeCharacterAddImage;