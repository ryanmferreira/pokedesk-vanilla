import { auth } from "/js/database/firebase-config.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

import { getPlayerSessions, getUserSessions, joinSession } from "/js/service/session-service.js";

import { hideLoading, showLoading } from '/js/components/loading.js';
import { showMessage } from '/js/components/message-modal.js';

const LOAD_TIMEOUT_MS = 15000;

function withTimeout(promise, milliseconds = LOAD_TIMEOUT_MS) {
    const timeout = new Promise((_, reject) => {
        setTimeout(() => {
            reject(new Error('The request took too long. Check your connection and try again.'));
        }, milliseconds);
    });

    return Promise.race([promise, timeout]);
}

document.addEventListener('DOMContentLoaded', () => {
    showLoading("Loading your sessions...");

    onAuthStateChanged(auth, async (user) => {
        let loadError = null;

        try {
            if (user) {
                const greetingsNameElement = document.getElementById('user-name');
                const firstName = (user.displayName || 'Trainer').split(' ', 1);

                if (greetingsNameElement) {
                    greetingsNameElement.textContent = `Hello, ${firstName}!`;
                }

                await withTimeout(Promise.all([
                    renderUserSessions(user),
                    renderPlayerSessions(user)
                ]));
            }
        } catch (error) {
            console.error("Error loading sessions:", error);
            loadError = error;
        } finally {
            hideLoading();
        }

        if (loadError) {
            await showMessage(`Could not load your sessions: ${loadError.message || loadError}`, { title: 'Session loading failed' });
        }
    }, error => {
        console.error("Authentication state error:", error);
        hideLoading();
        showMessage(`Could not verify your account: ${error.message || error}`, { title: 'Authentication failed' });
    });
});

function formatSessionDate(timestamp) {
    if (!timestamp) {
        return '';
    }

    const date = new Date(timestamp);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleDateString();
}

function createStateMessage(text, title = '') {
    const state = document.createElement('span');
    state.className = 'empty-state tiny-text';
    state.textContent = text;

    if (title) {
        state.title = title;
    }

    return state;
}

function createSessionItem(session, { iconClass }) {
    const sessionName = session.name || 'Unnamed Session';

    const item = document.createElement('button');
    item.type = 'button';
    item.className = `home-session-item with-icon ${iconClass}`;
    item.title = `Open session: ${sessionName}`;

    const body = document.createElement('span');
    body.className = 'home-session-item__body';

    const name = document.createElement('span');
    name.className = 'home-session-item__name';
    name.textContent = sessionName;
    body.appendChild(name);

    const date = formatSessionDate(session.createdAt);

    if (date) {
        const meta = document.createElement('span');
        meta.className = 'home-session-item__meta';
        meta.textContent = date;
        body.appendChild(meta);
    }

    const chevron = document.createElement('span');
    chevron.className = 'home-session-item__chevron';
    chevron.setAttribute('aria-hidden', 'true');

    item.append(body, chevron);

    return item;
}

async function openSession(sessionId) {
    try {
        await joinSession(sessionId);
    } catch (error) {
        console.error("Error opening session:", error);
        await showMessage(`Could not open this session: ${error.message || error}`, { title: 'Session join failed' });
    }
}

async function renderSessionList(containerId, loadSessions, { emptyText, errorText, iconClass }) {
    const container = document.getElementById(containerId);

    if (!container) {
        return;
    }

    let sessions;

    try {
        sessions = await loadSessions();
    } catch (error) {
        console.error(`Error loading sessions for #${containerId}:`, error);

        container.innerHTML = '';
        container.appendChild(createStateMessage(errorText, error.message || String(error)));
        return;
    }

    container.innerHTML = '';

    if (sessions.length === 0) {
        container.appendChild(createStateMessage(emptyText));
        return;
    }

    for (const session of sessions) {
        const item = createSessionItem(session, { iconClass });
        item.addEventListener('click', () => openSession(session.id));
        container.appendChild(item);
    }
}

function renderUserSessions(user) {
    return renderSessionList('user-sessions', () => getUserSessions(user.uid), {
        emptyText: "You haven't created any sessions yet.",
        errorText: 'Could not load your created sessions.',
        iconClass: 'icon-dice'
    });
}

function renderPlayerSessions(user) {
    return renderSessionList('player-sessions', () => getPlayerSessions(user.uid), {
        emptyText: "You haven't joined any sessions as a player yet.",
        errorText: 'Could not load the sessions you play in.',
        iconClass: 'icon-pokeball'
    });
}
