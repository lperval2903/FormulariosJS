import {
    getNextId,
    getVisibleGames,
    getCounts,
    createGame,
    updateGame,
    softDeleteGame,
    restoreGame,
    validateGame,
} from "./logic.js";

let games = [];
let editingId = null;
let showDeleted = false;

// TODO: helpers para mensajes (3s), modal de confirmación, pintar tabla/filas,
// leer/cargar/resetear formulario, mostrar errores Bootstrap y eventos delegados.

document.addEventListener("DOMContentLoaded", async () => {
    // TODO: cargar games.json con fetch, pintar estado inicial y registrar eventos

    function renderCounter() {
        const { active, deleted } = getCounts(games);
        const counter = document.getElementById("counter");
        counter.textContent = `Showing ${active} games (${deleted} deleted)`;
    }

    function formatBooleanCell(value) {
        if (value === undefined) return "—";
        return value ? "Yes" : "No";
    }

    function renderGames() {
        const tbody = document.getElementById("games-tbody");
        const visibleGames = getVisibleGames(games, showDeleted);

        tbody.innerHTML = visibleGames
            .map((game) => {
                const isDeleted = Boolean(game.deleted?.isDeleted);
                const genresText = (game.genres ?? []).join(", ");
                const actionsHtml = isDeleted
                    ? `<button type="button" class="btn btn-sm btn-success" data-action="restore" data-id="${game.id}">Restore</button>`
                    : `<button type="button" class="btn btn-sm btn-warning" data-action="edit" data-id="${game.id}">Edit</button>
           <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${game.id}">Delete</button>`;

                return `
        <tr class="${isDeleted ? "table-secondary" : ""}">
          <td>${game.id}</td>
          <td>${game.title ?? ""}</td>
          <td>${game.code ?? ""}</td>
          <td>${game.hours ?? ""}</td>
          <td>${game.status ?? ""}</td>
          <td>${genresText}</td>
          <td>${formatBooleanCell(game.multiplayer)}</td>
          <td>${game.notes ?? ""}</td>
          <td>${actionsHtml}</td>
        </tr>
      `;
            })
            .join("");

        renderCounter();
    }

    function readFormData() {
        const title = document.getElementById("title").value;
        const code = document.getElementById("code").value;
        const hoursRaw = document.getElementById("hours").value;
        const hours = hoursRaw === "" ? NaN : Number(hoursRaw);
        const status = document.getElementById("status").value;
        const genres = Array.from(document.querySelectorAll('input[name="genres"]:checked')).map(
            (el) => el.value
        );
        const selectedRadio = document.querySelector('input[name="multiplayer"]:checked');
        const multiplayer = selectedRadio ? selectedRadio.value === "true" : null;
        const notes = document.getElementById("notes").value;

        return {
            title,
            code,
            hours,
            status,
            genres,
            multiplayer,
            notes,
        };
    }

    function renderErrors(errors) {
        const fields = ["title", "code", "hours", "status", "genres", "multiplayer", "notes"];
        fields.forEach((field) => {
            const errorEl = document.getElementById(`error-${field}`);
            if (errorEl) {
                errorEl.textContent = errors[field] ?? "";
            }
        });
    }

    function resetForm() {
        document.getElementById("game-form").reset();
        editingId = null;
        renderErrors({});
    }

    function fillForm(game) {
        document.getElementById("title").value = game.title ?? "";
        document.getElementById("code").value = game.code ?? "";
        document.getElementById("hours").value = game.hours ?? "";
        document.getElementById("status").value = game.status ?? "";
        document.getElementById("notes").value = game.notes ?? "";

        document.querySelectorAll('input[name="genres"]').forEach((el) => {
            el.checked = (game.genres ?? []).includes(el.value);
        });

        document.querySelectorAll('input[name="multiplayer"]').forEach((el) => {
            el.checked =
                game.multiplayer !== null &&
                game.multiplayer !== undefined &&
                el.value === String(game.multiplayer);
        });

        editingId = game.id;
        renderErrors({});
    }

    function initEvents() {
        const form = document.getElementById("game-form");
        const tbody = document.getElementById("games-tbody");
        const toggleDeleted = document.getElementById("show-deleted");
        const cancelBtn = document.getElementById("cancel-edit");

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const data = readFormData();
            const errors = validateGame(data, games, editingId);

            if (Object.keys(errors).length > 0) {
                renderErrors(errors);
                return;
            }

            if (editingId === null) {
                games = createGame(games, data);
            } else {
                games = updateGame(games, editingId, data);
            }

            resetForm();
            renderGames();
        });

        tbody.addEventListener("click", (event) => {
            const btn = event.target.closest("button[data-action]");
            if (!btn) return;

            const id = Number(btn.dataset.id);
            const action = btn.dataset.action;

            if (action === "edit") {
                const game = games.find((g) => g.id === id);
                if (game) fillForm(game);
            } else if (action === "delete") {
                games = softDeleteGame(games, id);
                if (editingId === id) resetForm();
                renderGames();
            } else if (action === "restore") {
                const result = restoreGame(games, id);
                if (result.restored) {
                    games = result.games;
                    renderGames();
                }
            }
        });

        if (toggleDeleted) {
            toggleDeleted.addEventListener("change", (event) => {
                showDeleted = event.target.checked;
                renderGames();
            });
        }

        if (cancelBtn) {
            cancelBtn.addEventListener("click", () => {
                resetForm();
            });
        }
    }

    fetch("./games.json")
        .then((res) => res.json())
        .then((data) => {
            games = Array.isArray(data) ? data : (data.games ?? []);
            initEvents();
            renderGames();
        });
});