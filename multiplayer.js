

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
    getAuth,
    signInAnonymously,
    inMemoryPersistence,
    setPersistence
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    getDatabase,
    ref,
    get,
    set,
    remove,
    onValue,
    onDisconnect,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyDtyW2J0UKCwfKb7uaW_X0iJzXsQrUQEvA",
    authDomain: "vice-city-multiplayer.firebaseapp.com",
    databaseURL: "https://vice-city-multiplayer-default-rtdb.firebaseio.com",
    projectId: "vice-city-multiplayer",
    storageBucket: "vice-city-multiplayer.firebasestorage.app",
    messagingSenderId: "380747801039",
    appId: "1:380747801039:web:7e77863300cc49b6f1b2ba"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

export async function openMultiplayer(popup, startGame) {
    await setPersistence(auth, inMemoryPersistence);

    const user = auth.currentUser ||
        (await signInAnonymously(auth)).user;

    const uid = user.uid;
    const panel = popup.firstElementChild;

    let playerRef = null;
    let disconnect = null;
    let unsubscribe = null;

    panel.innerHTML = `
        <h2>Private Multiplayer</h2>
        <button id="mp-create">Create Room</button>
        <br><br>
        <input id="mp-code" maxlength="6"
            placeholder="Room Code">
        <br><br>
        <button id="mp-join">Join Room</button>
        <br><br>
        <p id="mp-status"></p>
        <div id="mp-players"></div>
<button id="mp-start" hidden>Start Game</button>
<br><br>
        <button id="mp-back">Back</button>
    `;

    panel.querySelectorAll("button").forEach(button => {
        button.style.cssText = `
            width:100%;
            padding:12px;
            background:#583779;
            color:white;
            border:0;
            border-radius:8px;
            cursor:pointer;
            font-size:16px;
        `;
    });

    const status = panel.querySelector("#mp-status");

    function generateCode() {
        const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        const values = crypto.getRandomValues(new Uint32Array(6));
        return Array.from(values, n => chars[n % chars.length]).join("");
    }

    async function joinRoom(code) {
        const roomRef = ref(db, "rooms/" + code);
        const snapshot = await get(roomRef);

        if (!snapshot.exists()) {
            throw new Error("Room not found.");
        }

        const room = snapshot.val();

        if (room.started) {
            throw new Error("Room already started.");
        }

        if (Object.keys(room.players || {}).length >= 4) {
            throw new Error("Room is full.");
        }

        playerRef = ref(db, `rooms/${code}/players/${uid}`);
        disconnect = onDisconnect(playerRef);

        await disconnect.remove();

        await set(playerRef, {
            joinedAt: serverTimestamp()
        });

        panel.querySelector("#mp-create").hidden = true;
        panel.querySelector("#mp-join").hidden = true;
        panel.querySelector("#mp-code").hidden = true;
        panel.querySelector("#mp-back").textContent = "Leave Room";
 const startButton = panel.querySelector("#mp-start");

startButton.onclick = () => run(async () => {
    await set(ref(db, `rooms/${code}/started`), true);
});
        unsubscribe = onValue(roomRef, snapshot => {
            const data = snapshot.val();

            if (!data) {
                status.textContent = "Room closed.";
                return;
            }

            const count = Object.keys(data.players || {}).length;

            status.textContent =
                "Room Code: " + code +
                " | Players: " + count + "/4";
            const isHost = data.host === uid;

startButton.hidden = !isHost;
startButton.disabled = count < 2;

const players = Object.keys(data.players || {});

panel.querySelector("#mp-players").textContent =
    players.map((id, i) =>
        "Player " + (i + 1) +
        (id === data.host ? " (Host)" : "") +
        (id === uid ? " (You)" : "")
    ).join(" | ");

if (data.started === true) {
    if (unsubscribe) unsubscribe();

    window.multiplayerSession = {
        roomCode: code,
        playerId: uid,
        isHost: isHost
    };

    startGame();
}
        });
    }

    async function run(action) {
        const buttons = panel.querySelectorAll("button");
        buttons.forEach(b => b.disabled = true);

        try {
            await action();
        } catch (error) {
            status.textContent = error.message;
        } finally {
            buttons.forEach(b => b.disabled = false);
        }
    }

    panel.querySelector("#mp-create").onclick = () => run(async () => {
        status.textContent = "Creating room...";

        const code = generateCode();

        await set(ref(db, `rooms/${code}/host`), uid);
        await set(ref(db, `rooms/${code}/started`), false);

        await joinRoom(code);
    });

    panel.querySelector("#mp-join").onclick = () => run(async () => {
        const code = panel.querySelector("#mp-code")
            .value.trim().toUpperCase();

        if (!/^[A-Z0-9]{6}$/.test(code)) {
            throw new Error("Enter a valid six-character room code.");
        }

        await joinRoom(code);
    });

    panel.querySelector("#mp-back").onclick = () => run(async () => {
        if (unsubscribe) unsubscribe();
        if (playerRef) await remove(playerRef);
        if (disconnect) await disconnect.cancel();

        location.reload();
    });
}
