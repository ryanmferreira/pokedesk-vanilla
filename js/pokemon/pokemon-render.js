import { getReadableTextColor, getTypeColor, renderTypeBadges } from "./pokemon-info.js";
import { checkPokemons, currentPokemon as selectedPcPokemon, handlePokemonEdit, handlePokemonSelect, maxPartySize, updateLifeBar, updateXpBar } from "./pokemon-management.js";
import { calculateLevel, getMaxHp } from "./pokemon-rules.js";
import { showMessage } from "../components/message-modal.js";

/* ==========================================================================
   CAPTURED POKEMON MANAGEMENT
   ========================================================================== */

const teamPokemonElement = document.getElementById('pokemon-grid');
const teamSizeElement = document.getElementById('team-size');
const capturedPokemonElement = document.getElementById('captured-pokemon-list');
const pokemonLocationSelect = document.getElementById('pokemon-location-change');
const pokemonAttacksElement = document.getElementById('attacks-grid');

document.addEventListener('click', (event) => {
    const effectButton = event.target.closest?.('.attack-card__effect-btn');

    if (!effectButton || effectButton.disabled) {
        return;
    }

    const effect = effectButton.dataset.attackEffect;
    if (!effect) {
        return;
    }

    const attackName = effectButton.dataset.attackName || "Attack";
    showMessage(effect, { title: `${attackName} - Effect`, okText: "Close" });
});

/* ==========================================================================
   POKEMON PARTY
   ========================================================================== */

export function renderPokemonParty() {
    const partyEl = teamPokemonElement || document.getElementById('pokemon-grid');

    if (!partyEl) {
        return;
    }

    partyEl.innerHTML = '';

    const { team } = checkPokemons();
    let totalPokemons = 0;

    for (const pokemonInfo of team) {
        const pokemonSlot = document.createElement('button');
        pokemonSlot.type = 'button';
        pokemonSlot.className = 'pokemon-slot active-slot';
        pokemonSlot.title = `View ${pokemonInfo.species} in your party`;

        totalPokemons++;

        const { level } = calculateLevel(pokemonInfo.xp, pokemonInfo.levelSpeed);

        pokemonSlot.innerHTML = `
            <div class="detail-box avatar-box pokemon-avatar">
                <img class="flex-grow" src="${pokemonInfo.imgUrl || "/assets/icons/pokeball.svg"}" alt="${pokemonInfo.species}">
            </div>

            <div class="column pokemon-info">
                <div class="static-row align-between pokemon-info__title">
                    <h5>${pokemonInfo.species}</h5>
                    <span class="pokemon-info__level">LVL ${level}</span>
                </div>

                ${statBar("HP", `${pokemonInfo.hp ?? 0} / ${getMaxHp(pokemonInfo)}`, "hp", updateLifeBar(pokemonInfo))}
            </div>
        `;

        pokemonSlot.addEventListener('click', () => {
            openPokemonInfoModal(pokemonInfo);
        });

        partyEl.appendChild(pokemonSlot);
    }

    /* ---------------------------------------------------------------------
       EMPTY PARTY SLOTS
       --------------------------------------------------------------------- */

    const partyLimit = maxPartySize || 6;
    const emptySlotsNeeded = Math.max(0, partyLimit - totalPokemons);

    for (let i = 0; i < emptySlotsNeeded; i++) {
        const emptySlot = document.createElement('button');
        emptySlot.type = 'button';
        emptySlot.className = 'pokemon-slot empty-slot';
        emptySlot.title = 'Empty Pokémon party slot';
        emptySlot.setAttribute('aria-label', 'Empty Pokémon party slot');
        emptySlot.textContent = '(+) Empty';
        partyEl.appendChild(emptySlot);
    }

    /* ---------------------------------------------------------------------
       PARTY SIZE
       --------------------------------------------------------------------- */

    const sizeEl = teamSizeElement || document.getElementById('team-size');
    if (sizeEl) {
        sizeEl.textContent = `${totalPokemons} / ${partyLimit}`;
    }
}

/* ==========================================================================
   SHARED POKEMON DETAILS
   ========================================================================== */

function detailTile(label, value, wrap = false) {
    return `
        <div class="detail-box">
            <span class="panel-label">${label}</span>
            <span class="panel-value${wrap ? " panel-value--wrap" : ""}">${value}</span>
        </div>
    `;
}

export function formatLevelSpeed(levelSpeed) {
    const value = String(levelSpeed || "").trim();

    if (!value) {
        return "-";
    }

    return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getHealthState(percentage) {
    const numericPercentage = parseFloat(percentage);

    if (Number.isNaN(numericPercentage)) {
        return "healthy";
    }

    if (numericPercentage < 30) {
        return "critical";
    }

    if (numericPercentage <= 75) {
        return "wounded";
    }

    return "healthy";
}

export function statBar(label, value, variant, percentage, state = "") {
    const resolvedState = state || (variant === "hp" ? getHealthState(percentage) : "");
    const stateClass = resolvedState ? ` stat-bar--${resolvedState}` : "";

    return `
        <div class="stat-bar stat-bar--${variant}${stateClass}">
            <div class="stat-bar__head">
                <span class="stat-bar__label">${label}</span>
                <span class="stat-bar__value">${value}</span>
            </div>

            <div class="stat-bar__track">
                <div class="stat-bar__fill" style="width: ${percentage};"></div>
            </div>
        </div>
    `;
}

function isEmptyAttackSlot(attack) {
    if (!attack) {
        return true;
    }

    const name = String(attack.name || "").trim();
    const hasName = name !== "" && name.toLowerCase() !== "attack name";
    const hasStats = [attack.pwr, attack.acc, attack.pp].some(value => Number(value) > 0);
    const hasType = Boolean(attack.type && attack.type !== "None");
    const hasEffect = Boolean(
        attack.haveEffect
        && attack.effect
        && String(attack.effect).trim() !== ""
        && String(attack.effect).trim().toLowerCase() !== "regular damage"
    );

    return !hasName && !hasStats && !hasType && !hasEffect;
}

function renderEmptyAttackCard() {
    return `
        <article class="attack-card attack-card--empty">
            <span class="attack-card__empty-label">Empty move slot</span>
        </article>
    `;
}

function escapeAttribute(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

function formatAttackValue(value, suffix = "") {
    const numericValue = Number(value);

    if (!Number.isFinite(numericValue) || numericValue <= 0) {
        return "~";
    }

    return `${numericValue}${suffix}`;
}

function renderAttackCard(attack) {
    const attackName = attack.name || "Unnamed Attack";
    const safeAttackName = escapeAttribute(attackName);
    const hasType = attack.type && attack.type !== "None";
    const typeBadge = hasType ? renderTypeBadges(attack.type) : "";
    const typeColor = hasType ? getTypeColor(attack.type) : "";
    const typeStyle = hasType
        ? ` style="--attack-type-color: ${typeColor}; --attack-type-text-color: ${getReadableTextColor(typeColor)};"`
        : "";
    const hasEffect = Boolean(attack.haveEffect && attack.effect && String(attack.effect).trim() !== "");
    const effectButton = hasEffect
        ? `<button type="button" class="attack-card__effect-btn with-icon icon-arrow-right"
                data-attack-name="${safeAttackName}"
                data-attack-effect="${escapeAttribute(attack.effect)}"
                title="View attack effect">View Effect</button>`
        : `<button type="button" class="attack-card__effect-btn with-icon icon-arrow-right" disabled
                title="This attack has no effect">View Effect</button>`;

    return `
        <article class="attack-card"${typeStyle}>
            <header class="attack-card__head">
                <h4 title="${safeAttackName}">${attackName}</h4>
                ${typeBadge}
            </header>

            <div class="attack-card__stats">
                <div class="attack-stat attack-stat--main">
                    <span class="attack-stat__label">POWER</span>
                    <span class="attack-stat__value">${formatAttackValue(attack.pwr)}</span>
                </div>

                <div class="attack-stat attack-stat--main">
                    <span class="attack-stat__label">ACC</span>
                    <span class="attack-stat__value">${formatAttackValue(attack.acc, "%")}</span>
                </div>

                <div class="attack-stat attack-stat--muted">
                    <span class="attack-stat__label">PP</span>
                    <span class="attack-stat__value">${formatAttackValue(attack.pp)}</span>
                </div>
            </div>

            ${effectButton}
        </article>
    `;
}

function getClampedHp(pokemon) {
    const maxHp = getMaxHp(pokemon);
    const currentHp = Math.max(0, Math.min(maxHp, Number(pokemon.hp) || 0));

    return { maxHp, currentHp };
}

function applyHpBar(statBarElement, pokemon) {
    if (!statBarElement) {
        return;
    }

    const { maxHp, currentHp } = getClampedHp(pokemon);
    const percentage = updateLifeBar(pokemon);

    statBarElement.classList.remove('stat-bar--healthy', 'stat-bar--wounded', 'stat-bar--critical');
    statBarElement.classList.add(`stat-bar--${getHealthState(percentage)}`);

    const valueEl = statBarElement.querySelector('.stat-bar__value');
    if (valueEl) {
        valueEl.textContent = `${currentHp} / ${maxHp}`;
    }

    const fillEl = statBarElement.querySelector('.stat-bar__fill');
    if (fillEl) {
        fillEl.style.width = percentage;
    }
}

function renderHpManager(pokemon) {
    const { maxHp, currentHp } = getClampedHp(pokemon);

    return `
        <details class="inspect-disclosure hp-manager" data-hp-section>
            <summary class="inspect-disclosure__head">
                <span class="section-title">ADJUST HP</span>

                <span class="inspect-disclosure__meta">
                    <span class="inspect-disclosure__value" data-hp-summary>${currentHp} / ${maxHp}</span>
                    <span class="inspect-disclosure__hint" aria-hidden="true"></span>
                    <span class="inspect-disclosure__chevron" aria-hidden="true"></span>
                </span>
            </summary>

            <div class="inspect-disclosure__body">
                <div class="hp-manager__grid">
                    <div class="hp-manager__group">
                        <label class="panel-label" for="hp-delta-amount">Adjust by</label>
                        <div class="hp-manager__row">
                            <input id="hp-delta-amount" type="number" class="hp-manager__input"
                                data-hp-delta-input value="10" min="1" step="1" inputmode="numeric"
                                aria-label="Amount to add or remove">
                            <button type="button" class="hp-manager__btn" data-hp-delta-sign="-1">- Remove</button>
                            <button type="button" class="hp-manager__btn" data-hp-delta-sign="1">+ Add</button>
                        </div>
                    </div>

                    <div class="hp-manager__group">
                        <label class="panel-label" for="hp-set-value">Set current HP</label>
                        <div class="hp-manager__row">
                            <input id="hp-set-value" type="number" class="hp-manager__input"
                                data-hp-set-input value="${currentHp}" min="0" max="${maxHp}" step="1"
                                inputmode="numeric" aria-label="Current HP value">
                            <button type="button" class="hp-manager__btn hp-manager__btn--primary" data-hp-set-btn>Set HP</button>
                        </div>
                    </div>
                </div>
            </div>
        </details>
    `;
}

/**
 * Builds the shared "inspect" markup for a Pokémon. Used by both the player
 * (session) and the Game Master modals so they always stay in sync.
 */
export function renderPokemonDetails(pokemon, options = {}) {
    const { editableHp = false } = options;
    const { currentXpInLevel, costForNextLevel } = calculateLevel(pokemon.xp, pokemon.levelSpeed);

    const maxHp = getMaxHp(pokemon);
    const currentHp = pokemon.hp ?? 0;
    const status = pokemon.status || {};

    return `
        <div class="inspect-layout">
            <div class="inspect-layout__main">
                <h3 class="section-title">Pokémon Stats</h3>

                <div class="info-hero">
                    <div class="detail-box avatar-box info-hero__image">
                        <img src="${pokemon.imgUrl || "/assets/icons/pokeball.svg"}" alt="${pokemon.species || "Pokémon"}">
                    </div>

                    <div class="tiles info-tiles">
                        ${detailTile("LEVEL SPEED", formatLevelSpeed(pokemon.levelSpeed), true)}
                        ${detailTile("HAPPINESS", `${pokemon.happiness ?? 0} / 10`)}
                        ${detailTile("NATURE", pokemon.nature || "-", true)}
                        ${detailTile("ABILITY", pokemon.ability || "-", true)}
                        ${detailTile("ITEM", pokemon.item || "-", true)}
                        ${detailTile("POKÉ BALL", pokemon.capturedBy || "-", true)}
                    </div>
                </div>

                <div class="bar-grid">
                    ${statBar("HP", `${currentHp} / ${maxHp}`, "hp", updateLifeBar(pokemon))}
                    ${statBar("XP", `${currentXpInLevel} / ${costForNextLevel}`, "xp", updateXpBar(pokemon))}
                </div>

                ${editableHp ? renderHpManager(pokemon) : ""}

                <hr>

                <div class="detail-section">
                    <h3 class="section-title">BASE STATS</h3>

                    <table class="base-stats-table">
                        <thead>
                            <tr>
                                <th scope="col">HP</th>
                                <th scope="col">ATK</th>
                                <th scope="col">DEF</th>
                                <th scope="col">SP. ATK</th>
                                <th scope="col">SP. DEF</th>
                                <th scope="col">SPD</th>
                            </tr>
                        </thead>

                        <tbody>
                            <tr>
                                <td>${status.hp ?? 0}</td>
                                <td>${status.atk ?? 0}</td>
                                <td>${status.def ?? 0}</td>
                                <td>${status.spAtk ?? 0}</td>
                                <td>${status.spDef ?? 0}</td>
                                <td>${status.spd ?? 0}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

        </div>
    `;
}

/**
 * Builds the attacks panel markup shown beside the Pokémon inspection modal.
 */
export function renderPokemonAttacksPanel(pokemon) {
    const attacks = Array.isArray(pokemon?.attacks)
        ? pokemon.attacks.filter(Boolean)
        : [];
    const filledAttackCount = attacks.filter(attack => !isEmptyAttackSlot(attack)).length;
    const attackCountLabel = attacks.length > 0
        ? `${filledAttackCount} / ${attacks.length}`
        : "0";

    return `
        <div class="section-head">
            <h3 class="section-title">ATTACKS</h3>
            <span class="section-count">${attackCountLabel}</span>
        </div>

        <hr>

        <div class="attack-list">
            ${attacks.length > 0
        ? attacks.map(attack => isEmptyAttackSlot(attack) ? renderEmptyAttackCard() : renderAttackCard(attack)).join("")
        : `<span class="tiny-text">No attacks available.</span>`}
        </div>
    `;
}

/* ==========================================================================
   POKEMON INFO MODAL
   ========================================================================== */

function syncPokemonHpControls(pokemon, root) {
    if (!root) {
        return;
    }

    const { maxHp, currentHp } = getClampedHp(pokemon);
    applyHpBar(root.querySelector('.inspect-layout__main .stat-bar--hp'), pokemon);

    const summary = root.querySelector('[data-hp-summary]');
    if (summary) {
        summary.textContent = `${currentHp} / ${maxHp}`;
    }

    root.querySelectorAll('[data-hp-delta-sign]').forEach(button => {
        const sign = Number(button.dataset.hpDeltaSign) || 0;
        button.disabled = sign < 0 ? currentHp <= 0 : currentHp >= maxHp;
    });

    const setInput = root.querySelector('[data-hp-set-input]');
    if (setInput) {
        setInput.max = maxHp;
        if (document.activeElement !== setInput) {
            setInput.value = currentHp;
        }
    }
}

function updatePcInspectorHp(pokemon) {
    if (pokemon !== selectedPcPokemon) {
        return;
    }

    applyHpBar(document.getElementById('detail-life-bar')?.closest('.stat-bar'), pokemon);
}

function setInspectedPokemonHp(pokemon, value) {
    const maxHp = getMaxHp(pokemon);
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) {
        return;
    }

    pokemon.hp = Math.max(0, Math.min(maxHp, parsed));

    syncPokemonHpControls(pokemon, document.getElementById('pokemon-info-content'));
    updatePcInspectorHp(pokemon);
    renderAllPokemon();
}

function bindPokemonHpControls(pokemon, root) {
    const section = root?.querySelector('[data-hp-section]');
    if (!section) {
        return;
    }

    const deltaInput = section.querySelector('[data-hp-delta-input]');
    const setInput = section.querySelector('[data-hp-set-input]');

    section.querySelectorAll('.hp-manager__input').forEach(input => {
        input.addEventListener('focus', () => input.select());
    });

    section.querySelectorAll('[data-hp-delta-sign]').forEach(button => {
        button.addEventListener('click', () => {
            const amount = Math.max(1, Math.abs(Number.parseInt(deltaInput?.value, 10)) || 1);
            const sign = Number(button.dataset.hpDeltaSign) || 0;
            setInspectedPokemonHp(pokemon, (Number(pokemon.hp) || 0) + sign * amount);
        });
    });

    const applySet = () => {
        const value = Number.parseInt(setInput?.value, 10);

        if (Number.isNaN(value)) {
            syncPokemonHpControls(pokemon, root);
            return;
        }

        setInspectedPokemonHp(pokemon, value);
    };

    section.querySelector('[data-hp-set-btn]')?.addEventListener('click', applySet);
    setInput?.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
            event.preventDefault();
            applySet();
        }
    });

    syncPokemonHpControls(pokemon, root);
}

export function openPokemonInfoModal(pokemonInfo) {
    const modal = document.getElementById('pokemon-info-modal');
    const content = document.getElementById('pokemon-info-content');
    const attacksEl = document.getElementById('pokemon-info-attacks');
    const nameEl = document.getElementById('info-pokemon-name');
    const typesEl = document.getElementById('info-pokemon-types');
    const genderEl = document.getElementById('info-pokemon-gender');
    const levelEl = document.getElementById('info-pokemon-level');
    const trainerEl = document.getElementById('info-pokemon-trainer');

    const editPokemonBtn = document.getElementById('edit-pokemon-btn');

    if (!modal || !content || !nameEl || !typesEl || !pokemonInfo) {
        return;
    }

    /* Rebind on every open so a single listener always targets the
       currently inspected Pokémon. */
    if (editPokemonBtn) {
        editPokemonBtn.onclick = () => {
            closePokemonInfo();
            handlePokemonSelect(pokemonInfo);
            handlePokemonEdit();
        };
    }

    nameEl.textContent = pokemonInfo.species || "Unknown Pokémon";
    typesEl.innerHTML = renderTypeBadges(pokemonInfo.type1, pokemonInfo.type2)
        || '<span class="tiny-text">Unknown Type</span>';

    if (genderEl) {
        genderEl.textContent = pokemonInfo.gender || "-";
    }

    if (levelEl) {
        const { level } = calculateLevel(pokemonInfo.xp, pokemonInfo.levelSpeed);
        levelEl.textContent = `LVL ${level}`;
    }

    if (trainerEl) {
        const playerName = document.querySelector('.get-player-name')?.textContent?.trim();
        trainerEl.textContent = playerName || "Unknown";
    }

    content.innerHTML = renderPokemonDetails(pokemonInfo, { editableHp: true });
    bindPokemonHpControls(pokemonInfo, content);

    if (attacksEl) {
        attacksEl.innerHTML = renderPokemonAttacksPanel(pokemonInfo);
    }

    modal.classList.remove("hidden");
}

/* ==========================================================================
   CAPTURED POKEMON / BOX
   ========================================================================== */

export function renderCapturedPokemons() {
    const listEl = capturedPokemonElement || document.getElementById('captured-pokemon-list');
    if (!listEl) {
        return;
    }

    listEl.innerHTML = '';

    const { team, box } = checkPokemons();
    const locSelect = pokemonLocationSelect || document.getElementById('pokemon-location-change');
    const location = locSelect?.value?.toLowerCase() || 'box';

    let pokemonLocation = [];

    /* ---------------------------------------------------------------------
       LOCATION
       --------------------------------------------------------------------- */

    switch (location) {
        case 'party':
            pokemonLocation = team;
            break;

        case 'all':
            pokemonLocation = [...team, ...box];
            break;

        case 'box':
        default:
            pokemonLocation = box;
            break;
    }

    /* ---------------------------------------------------------------------
       RENDER POKEMON
       --------------------------------------------------------------------- */

    const countEl = document.getElementById('captured-count');
    if (countEl) {
        countEl.textContent = pokemonLocation.length;
    }

    const totalEl = document.getElementById('pc-total-count');
    const partyEl = document.getElementById('pc-party-count');
    const boxEl = document.getElementById('pc-box-count');

    if (totalEl) {
        totalEl.textContent = team.length + box.length;
    }

    if (partyEl) {
        partyEl.textContent = team.length;
    }

    if (boxEl) {
        boxEl.textContent = box.length;
    }

    if (pokemonLocation.length === 0) {
        listEl.innerHTML = `<span class="empty-state tiny-text">No Pokémon found here.</span>`;
        return;
    }

    for (const pokemonInfo of pokemonLocation) {
        const pokemonSlot = document.createElement('button');
        pokemonSlot.type = 'button';
        pokemonSlot.className = 'captured-item';
        pokemonSlot.title = `Select ${pokemonInfo.species || 'Pokémon'} to inspect`;

        const { level } = calculateLevel(pokemonInfo.xp, pokemonInfo.levelSpeed);

        pokemonSlot.innerHTML = `
            <div class="detail-box avatar-box">
                <img src="${pokemonInfo.imgUrl || '/assets/icons/pokeball.svg'}" alt="${pokemonInfo.species || 'Pokémon'}">
            </div>

            <div class="item-info column">
                <div class="static-row align-between">
                    <span class="poke-item-name">${pokemonInfo.species || 'Unknown'}</span>
                    <span class="poke-item-lvl">LVL ${level}</span>
                </div>

                ${statBar("HP", `${pokemonInfo.hp ?? 0} / ${getMaxHp(pokemonInfo)}`, "hp", updateLifeBar(pokemonInfo))}
            </div>
        `;

        if (pokemonInfo === selectedPcPokemon) {
            pokemonSlot.classList.add('selected');
        }

        pokemonSlot.addEventListener('click', () => {
            handlePokemonSelect(pokemonInfo);
        });

        listEl.appendChild(pokemonSlot);
    }
}

/* ==========================================================================
   POKEMON ATTACKS - EDIT MODAL
   ========================================================================== */

export function renderPokemonAttacks(pokemon) {
    const attacksEl = pokemonAttacksElement || document.getElementById('attacks-grid');
    if (!attacksEl || !pokemon || !pokemon.attacks) return;

    attacksEl.innerHTML = '';

    for (const attack of pokemon.attacks) {
        const attackSlot = document.createElement('div');
        attackSlot.className = 'attack-card';

        const index = pokemon.attacks.indexOf(attack);

        attackSlot.innerHTML = `
            <div class="static-row">
                <div class="column flex-grow">
                    <h6>ATTACK</h6>
                    <input id="attack-name-${index}" type="text" class="inventory-item-input">
                </div>
            </div>

            <div class="static-row">
                <div class="column">
                    <h6>PWR</h6>
                    <input id="attack-power-${index}" type="text" class="inventory-item-input text-center">
                </div>

                <div class="column">
                    <h6>ACC</h6>
                    <input id="attack-acc-points-${index}" type="text" class="inventory-item-input text-center">
                </div>

                <div class="column">
                    <h6>PP</h6>
                    <input id="attack-pp-points-${index}" type="text" class="inventory-item-input text-center">
                </div>
            </div>

            <div class="column">
                <h6>Attack Type</h6>
                <select id="attack-type-${index}" class="custom-select-red">
                    <option selected disabled value="">Select Type...</option>
                </select>
            </div>

            <hr class="red-text">

            <h6>HAVE EFFECT?</h6>

            <div class="static-row">
                <input id="attack-have-effect-${index}" type="checkbox" class="custom-checkbox" onchange="toggleEffectInput(this)">
                <input id="attack-effect-${index}" type="text" class="inventory-item-input">
            </div>
        `;

        attacksEl.appendChild(attackSlot);
    }
}

/* ==========================================================================
   RENDER ALL
   ========================================================================== */

export function renderAllPokemon() {
    renderPokemonParty();
    renderCapturedPokemons();
}

/* ==========================================================================
   POKEMON INFO MODAL CONTROLS
   ========================================================================== */

const pokemonInfoModal = document.getElementById('pokemon-info-modal');
const closePokemonInfoModal = document.getElementById('close-pokemon-info-modal');

/* -------------------------------------------------------------------------
   CLOSE FUNCTION
   ------------------------------------------------------------------------- */

function closePokemonInfo() {
    pokemonInfoModal?.classList.add('hidden');
}

/* -------------------------------------------------------------------------
   CLOSE BUTTON
   ------------------------------------------------------------------------- */

closePokemonInfoModal?.addEventListener('click', closePokemonInfo);

/* -------------------------------------------------------------------------
   CLOSE WHEN CLICKING OVERLAY
   ------------------------------------------------------------------------- */

pokemonInfoModal?.addEventListener('click', event => {
    if (event.target === pokemonInfoModal) {
        closePokemonInfo();
    }
});

/* -------------------------------------------------------------------------
   CLOSE WITH ESCAPE
   ------------------------------------------------------------------------- */

document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
        closePokemonInfo();
    }
});

/* ==========================================================================
   WINDOW EXPORTS
   ========================================================================== */

window.renderPokemonParty = renderPokemonParty;
window.renderCapturedPokemons = renderCapturedPokemons;
window.renderPokemonAttacks = renderPokemonAttacks;
window.renderAllPokemon = renderAllPokemon;