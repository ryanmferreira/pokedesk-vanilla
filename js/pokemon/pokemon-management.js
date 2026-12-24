import { characterState } from "../player/player-state.js";
import { showMessage } from "../components/message-modal.js";
import { loadAttackType, renderTypeBadges } from "./pokemon-info.js";
import { clearSelection, closeEditPokemon, openEditPokemon, showSelectedPokemon } from "./pokemon-modals.js";
import { formatLevelSpeed, getHealthState, openPokemonInfoModal, renderAllPokemon, renderCapturedPokemons, renderPokemonAttacks } from "./pokemon-render.js";
import { addXP, calculateLevel, getMaxHp, updateLevel } from "./pokemon-rules.js";

/* ==========================================================================
   STATES AND GLOBAL SELECTORS
   ========================================================================== */
const capturedPokemonElement = document.getElementById('captured-pokemon-list');

const pokemonLocationSelect = document.getElementById('pokemon-location-change');

const teamSizeElement = document.getElementById('team-size');
const addToTeamButton = document.getElementById('add-selected-pokemon');

// ===== Pokémon Attributtes =====
export let currentPokemon = null;

export function setCurrentPokemon(pokemon) {
    currentPokemon = pokemon;
}

export const maxPartySize = 6;

// Text
const pokemonHapiness = document.getElementById('poke-happiness');

// Select (no value args)
const pokeLevelVelocity = document.getElementById('poke-level-velocity');

const pokemonType1 = document.getElementById('poke-type-1');
const pokemonType2 = document.getElementById('poke-type-2');

const pokemonGender = document.getElementById('poke-gender');

const pokemonPokeball = document.getElementById('poke-pokeball-used');

const pokemonNature = document.getElementById('poke-nature');
const pokemonAbility = document.getElementById('poke-ability');

// Input
const pokemonSpecie = document.getElementById('poke-specie');
const pokemonImage = document.getElementById('add-image-input');

const totalXP = document.getElementById('poke-total-xp');
const pokemonHealth = document.getElementById('poke-hp');

const pokemonItem = document.getElementById('poke-item');

const pokemonStatusHp = document.getElementById('poke-status-hp');
const pokemonStatusAtk = document.getElementById('poke-status-atk');
const pokemonStatusSpAtk = document.getElementById('poke-status-sp-atk');
const pokemonStatusDef = document.getElementById('poke-status-def');
const pokemonStatusSpDef = document.getElementById('poke-status-sp-def');
const pokemonStatusSpd = document.getElementById('poke-status-spd');

// ===== Selected Pokemon Info =====
const selectedNameDetails = document.getElementById('manage-pokemon-name');
const selectedImgDetails = document.getElementById('detail-img');
const selectedTypesDetails = document.getElementById('detail-types');
const selectedGenderDetails = document.getElementById('detail-gender');

const selectedXpBarDetails = document.getElementById('detail-exp-bar');
const selectedLvlDetails = document.getElementById('detail-lvl-num');
const selectedLevelSpeedDetails = document.getElementById('detail-level-speed');
const selectedXpDetails = document.getElementById('detail-exp-num');

const selectedHappinessDetails = document.getElementById('detail-happy-text');

const selectedHealthDetails = document.getElementById('detail-hp-text');
const selectedHealthBarDetails = document.getElementById('detail-life-bar');

const selectedNatureDetails = document.getElementById('detail-nature-text');
const selectedAbilityDetails = document.getElementById('detail-ability-text');
const selectedItemDetails = document.getElementById('detail-item-text');
const selectedPokeballDetails = document.getElementById('detail-pokeball-text');

export function debugPokemon() {
    console.log(characterState.capturedPokemon.attacks)
}

export function updateLifeBar(pokemon) {
    let maxHp = getMaxHp(pokemon);
    const currentHp = pokemon?.hp;

    const percentage = Math.max(0, Math.min(100, Math.round((currentHp / maxHp) * 100)));

    return `${percentage}%`;
}

export function updateXpBar(pokemon) {
    let { currentXpInLevel, costForNextLevel } = calculateLevel(pokemon.xp, pokemon.levelSpeed);

    if (costForNextLevel <= 0) {
        return '100.00%';
    }

    var percentage = (currentXpInLevel / costForNextLevel) * 100;
    var clampedPercentage = Math.max(0, Math.min(100, percentage));

    return `${clampedPercentage.toFixed(2)}%`;
}

export function handlePokemonSelect(pokemon) {
    console.log(pokemon);

    showSelectedPokemon();
    renderPokemonAttacks(pokemon);

    currentPokemon = pokemon;

    loadCurrentPokemonInfo();
    updateTeamButton();
}

export function loadCurrentPokemonInfo() {
    const allSlots = capturedPokemonElement?.querySelectorAll('.captured-item') || [];
    allSlots.forEach(slot => slot.classList.remove('selected'));

    const currentTarget = window.event?.currentTarget;
    if (currentTarget && currentTarget.classList) {
        currentTarget.classList.add('selected');
    }

    const { level, currentXpInLevel, costForNextLevel } = calculateLevel(currentPokemon.xp, currentPokemon.levelSpeed);

    selectedXpDetails.textContent = `${currentXpInLevel} / ${costForNextLevel}`;
    selectedLvlDetails.textContent = `LVL ${level}`;

    if (selectedLevelSpeedDetails) {
        selectedLevelSpeedDetails.textContent = formatLevelSpeed(currentPokemon.levelSpeed);
    }

    selectedHappinessDetails.textContent = currentPokemon.happiness ?? 0;
    selectedHealthDetails.textContent = `${currentPokemon.hp ?? 0} / ${getMaxHp(currentPokemon) || '?'}`;
    selectedNameDetails.textContent = currentPokemon === null ? "No Pokémon Selected" : currentPokemon.species;

    if (selectedTypesDetails) {
        selectedTypesDetails.innerHTML = renderTypeBadges(currentPokemon.type1, currentPokemon.type2);
    }

    if (selectedGenderDetails) {
        selectedGenderDetails.textContent = currentPokemon.gender || "-";
    }

    if (selectedNatureDetails) {
        selectedNatureDetails.textContent = currentPokemon.nature || '-';
    }

    if (selectedAbilityDetails) {
        selectedAbilityDetails.textContent = currentPokemon.ability || '-';
    }

    if (selectedItemDetails) {
        selectedItemDetails.textContent = currentPokemon.item || '-';
    }

    if (selectedPokeballDetails) {
        selectedPokeballDetails.textContent = currentPokemon.capturedBy || '-';
    }

    selectedImgDetails.innerHTML = `<img src="${currentPokemon.imgUrl || '/assets/icons/pokeball.svg'}" alt="${currentPokemon.species || 'Pokémon'}">`;

    selectedHealthBarDetails.style.width = updateLifeBar(currentPokemon);
    selectedXpBarDetails.style.width = updateXpBar(currentPokemon);

    const selectedHealthBar = selectedHealthBarDetails.closest('.stat-bar');
    if (selectedHealthBar) {
        selectedHealthBar.classList.remove('stat-bar--healthy', 'stat-bar--wounded', 'stat-bar--critical');
        selectedHealthBar.classList.add(`stat-bar--${getHealthState(updateLifeBar(currentPokemon))}`);
    }
}

export function handlePokemonEdit() {
    console.log("Editing: ", currentPokemon.species);
    loadAttackType();
    setCurrentPokemonInfo();
}

export function handlePokemonDelete() {
    console.log("Deleting: ", currentPokemon.species);

    const index = characterState.capturedPokemon.indexOf(currentPokemon);
    characterState.capturedPokemon.splice(index, 1);

    renderCapturedPokemons();
    clearSelection();
}

export function handlePokemonInspect() {
    console.log("Inspecting: ", currentPokemon.species);
    openPokemonInfoModal(currentPokemon);
}

export function alterPokemonHappiness(quantity) {
    let pokeHappiness = parseInt(pokemonHapiness.textContent, 10);

    pokeHappiness += quantity;

    if (pokeHappiness > 10) {
        pokeHappiness = 10;
    }
    else if (pokeHappiness < 0) {
        pokeHappiness = 0;
    }

    pokemonHapiness.textContent = pokeHappiness;
}

export function addPokemon() {
    const { box } = checkPokemons();

    box.push({
        species: 'Pokémon Name',
        gender: '',
        type1: '',
        type2: '',
        levelSpeed: 'fast',
        xp: 0,
        hp: 0,
        capturedBy: '',
        item: '',
        happiness: 1,
        nature: '',
        ability: '',
        status: {
            hp: 5,
            atk: 5,
            spAtk: 5,
            def: 5,
            spDef: 5,
            spd: 5
        },
        attacks: [
            { name: 'Attack name', type: '', pp: 0, pwr: 0, acc: 0, haveEffect: false, effect: 'Regular Damage' },
            { name: 'Attack name', type: '', pp: 0, pwr: 0, acc: 0, haveEffect: false, effect: 'Regular Damage' },
            { name: 'Attack name', type: '', pp: 0, pwr: 0, acc: 0, haveEffect: false, effect: 'Regular Damage' },
            { name: 'Attack name', type: '', pp: 0, pwr: 0, acc: 0, haveEffect: false, effect: 'Regular Damage' },
        ],
        imgUrl: 'https://raw.githubusercontent.com/ryanmferreira/pokedesk-vanilla/refs/heads/main/assets/icons/pokeball.svg'
    });

    console.log(characterState);

    renderCapturedPokemons();
    clearSelection();
}

export function isPokemonInTeam() {
    if (!currentPokemon) {
        return { inTeam: false, teamIndex: -1, boxIndex: -1 };
    }

    const { team, box } = checkPokemons();

    const indexInTeam = team.indexOf(currentPokemon);
    const indexInBox = box.indexOf(currentPokemon);

    return {
        inTeam: indexInTeam !== -1,
        teamIndex: indexInTeam,
        boxIndex: indexInBox
    };
}

export function checkPokemons() {
    if (!characterState.team) {
        characterState.team = [];
    }

    if (!characterState.capturedPokemon) {
        characterState.capturedPokemon = [];
    }

    return {
        team: characterState.team,
        box: characterState.capturedPokemon,
    };
}

export function moveToTeam() {
    if (!currentPokemon) {
        return;
    }

    const { team, box } = checkPokemons();
    const { inTeam, teamIndex, boxIndex } = isPokemonInTeam();

    if (inTeam) {
        const pokemonToMove = team.splice(teamIndex, 1)[0];
        box.push(pokemonToMove);
    } else {
        if (team.length >= 6) {
            showMessage("Team already full!", { title: 'Team full' });
            return;
        }

        const pokemonToMove = box.splice(boxIndex, 1)[0];
        team.push(pokemonToMove);
    }

    updateTeamButton();
    renderAllPokemon();

    clearSelection();
}

export function updateTeamButton() {
    const { inTeam } = isPokemonInTeam();

    if (inTeam) {
        addToTeamButton.textContent = "Send to PC";
    } else {
        addToTeamButton.textContent = "Move to Party";
    }
}

export function getAttackElements(index) {
    return {
        name: document.getElementById(`attack-name-${index}`),
        pwr: document.getElementById(`attack-power-${index}`),
        pp: document.getElementById(`attack-pp-points-${index}`),
        acc: document.getElementById(`attack-acc-points-${index}`),
        haveEffect: document.getElementById(`attack-have-effect-${index}`),
        effect: document.getElementById(`attack-effect-${index}`),
        type: document.getElementById(`attack-type-${index}`)
    };
}

export function getPokemonInfo() {
    if (!currentPokemon) {
        return;
    }

    currentPokemon.species = pokemonSpecie?.value;
    currentPokemon.gender = pokemonGender?.value;
    currentPokemon.levelSpeed = pokeLevelVelocity?.value;
    currentPokemon.type1 = pokemonType1?.value;
    currentPokemon.type2 = pokemonType2?.value;
    currentPokemon.capturedBy = pokemonPokeball?.value;
    currentPokemon.nature = pokemonNature?.value;
    currentPokemon.ability = pokemonAbility?.value;
    currentPokemon.item = pokemonItem?.value;
    currentPokemon.imgUrl = pokemonImage?.value;

    let { level } = calculateLevel(currentPokemon.xp, currentPokemon.levelSpeed)

    currentPokemon.xp = parseInt(totalXP?.value, 10);
    currentPokemon.level = level;
    currentPokemon.happiness = parseInt(pokemonHapiness?.textContent, 10);
    currentPokemon.hp = parseInt(pokemonHealth?.value, 10);

    currentPokemon.status = {
        hp: parseInt(pokemonStatusHp?.value, 10),
        atk: parseInt(pokemonStatusAtk?.value, 10),
        spAtk: parseInt(pokemonStatusSpAtk?.value, 10),
        def: parseInt(pokemonStatusDef?.value, 10),
        spDef: parseInt(pokemonStatusSpDef?.value, 10),
        spd: parseInt(pokemonStatusSpd?.value, 10)
    };

    if (currentPokemon.attacks) {
        for (const attack of currentPokemon.attacks) {
            var index = currentPokemon.attacks.indexOf(attack);
            const els = getAttackElements(index);

            if (els.name) { attack.name = els.name.value; }
            if (els.pwr) { attack.pwr = parseInt(els.pwr.value, 10); }
            if (els.pp) { attack.pp = parseInt(els.pp.value, 10); }
            if (els.acc) { attack.acc = parseInt(els.acc.value, 10); }
            if (els.effect) { attack.effect = els.effect.value; }
            if (els.type) { attack.type = els.type.value; }
            if (els.haveEffect) { attack.haveEffect = els.haveEffect.checked; }
        }
    }

    handlePokemonSelect(currentPokemon);

    renderAllPokemon();

    closeEditPokemon();
}

export function setCurrentPokemonInfo() {
    if (!currentPokemon) {
        return;
    }

    if (pokemonSpecie) { pokemonSpecie.value = currentPokemon.species; }
    if (pokemonGender) { pokemonGender.value = currentPokemon.gender; }
    if (pokeLevelVelocity) { pokeLevelVelocity.value = currentPokemon.levelSpeed; }
    if (pokemonType1) { pokemonType1.value = currentPokemon.type1; }
    if (pokemonType2) { pokemonType2.value = currentPokemon.type2; }
    if (pokemonPokeball) { pokemonPokeball.value = currentPokemon.capturedBy; }
    if (pokemonNature) { pokemonNature.value = currentPokemon.nature; }
    if (pokemonAbility) { pokemonAbility.value = currentPokemon.ability; }
    if (pokemonItem) { pokemonItem.value = currentPokemon.item; }
    if (pokemonHapiness) { pokemonHapiness.textContent = currentPokemon.happiness; }

    if (totalXP) { totalXP.value = currentPokemon.xp; }
    if (pokemonHealth) { pokemonHealth.value = currentPokemon.hp; }
    if (pokemonImage) { pokemonImage.value = currentPokemon.imgUrl; }

    if (pokemonStatusHp) { pokemonStatusHp.value = currentPokemon.status?.hp; }
    if (pokemonStatusAtk) { pokemonStatusAtk.value = currentPokemon.status?.atk; }
    if (pokemonStatusSpAtk) { pokemonStatusSpAtk.value = currentPokemon.status?.spAtk; }
    if (pokemonStatusDef) { pokemonStatusDef.value = currentPokemon.status?.def; }
    if (pokemonStatusSpDef) { pokemonStatusSpDef.value = currentPokemon.status?.spDef; }
    if (pokemonStatusSpd) { pokemonStatusSpd.value = currentPokemon.status?.spd; }

    if (currentPokemon.attacks) {
        for (const attack of currentPokemon.attacks) {
            var index = currentPokemon.attacks.indexOf(attack);
            const els = getAttackElements(index);

            if (els.name) { els.name.value = attack.name || ''; }
            if (els.pwr) { els.pwr.value = attack.pwr ?? 0; }
            if (els.pp) { els.pp.value = attack.pp ?? 0; }
            if (els.acc) { els.acc.value = attack.acc ?? 0; }
            if (els.effect) { els.effect.value = attack.effect || ''; }
            if (els.type) { els.type.value = attack.type || ''; }
            if (els.haveEffect) { els.haveEffect.checked = Boolean(attack.haveEffect); }
        }
    }

    updateLevel();
    openEditPokemon();
}

/* ==========================================================================
   EVENT LISTENERS
   ========================================================================== */

document.getElementById('add-pokemon-btn')?.addEventListener('click', () => {
    addPokemon();
});

document.getElementById('add-selected-pokemon')?.addEventListener('click', () => {
    moveToTeam();
});

document.getElementById('delete-selected-pokemon')?.addEventListener('click', () => {
    handlePokemonDelete();
});

document.getElementById('edit-selected-pokemon')?.addEventListener('click', () => {
    handlePokemonEdit();
});

document.getElementById('inspect-selected-pokemon')?.addEventListener('click', () => {
    handlePokemonInspect();
});


document.getElementById('save-pokemon-btn')?.addEventListener('click', () => {
    getPokemonInfo();
});

document.getElementById('add-xp')?.addEventListener('click', () => {
    addXP();
});

pokemonLocationSelect?.addEventListener('change', () => {
    renderAllPokemon();
    clearSelection();
});

pokeLevelVelocity?.addEventListener('change', () => {
    updateLevel();
});

window.debugPokemon = debugPokemon;
window.updateLifeBar = updateLifeBar;
window.updateXpBar = updateXpBar;
window.handlePokemonSelect = handlePokemonSelect;
window.loadCurrentPokemonInfo = loadCurrentPokemonInfo;
window.handlePokemonEdit = handlePokemonEdit;
window.handlePokemonDelete = handlePokemonDelete;
window.alterPokemonHappiness = alterPokemonHappiness;
window.addPokemon = addPokemon;
window.isPokemonInTeam = isPokemonInTeam;
window.checkPokemons = checkPokemons;
window.moveToTeam = moveToTeam;
window.updateTeamButton = updateTeamButton;
window.getAttackElements = getAttackElements;
window.getPokemonInfo = getPokemonInfo;
window.setCurrentPokemonInfo = setCurrentPokemonInfo;