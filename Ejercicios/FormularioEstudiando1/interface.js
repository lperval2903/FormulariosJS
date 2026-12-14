// Importamos las funciones puras de lógica desde logic.js (sin tocar el DOM)
import {
  getNextId,
  getCounts,
  getVisibleGames,
  createGame,
  updateGame,
  softDeleteGame,
  restoreGame,
  validateGame,
} from "./logic.js";

// Estado en memoria de la aplicación (el JSON original nunca se modifica)
let games = [];       // Lista actual de juegos en memoria
let editingId = null; // null = creando juego nuevo; número = id del juego que estamos editando
let showDeleted = false; // Controla si el toggle "Show deleted" está activado o no

// Pinta el contador de juegos activos y borrados debajo de la tabla
function renderCounter() {
  // Sacamos active y deleted usando la función pura de logic.js
  const { active, deleted } = getCounts(games);
  // Buscamos el párrafo del contador en el HTML y actualizamos su texto
  const counter = document.getElementById("counter");
  counter.textContent = `Showing ${active} games (${deleted} deleted)`;
}

// Formatea el valor booleano de multiplayer para mostrarlo limpio en la tabla
function formatBooleanCell(value) {
  if (value === undefined) return "—"; // Si no tiene dato definido
  return value ? "Yes" : "No";         // true -> "Yes", false -> "No"
}

// Pinta todas las filas visibles en el cuerpo de la tabla (<tbody>)
function renderGames() {
  const tbody = document.getElementById("games-tbody");
  // Filtramos qué juegos toca enseñar según el estado de showDeleted
  const visibleGames = getVisibleGames(games, showDeleted);

  // Transformamos cada objeto juego en una fila <tr> usando map + join("")
  tbody.innerHTML = visibleGames
    .map((game) => {
      // Comprobamos de forma segura si el juego tiene borrado lógico
      const isDeleted = Boolean(game.deleted?.isDeleted);
      // Unimos el array de géneros con comas (ej. ["RPG", "Action"] -> "RPG, Action")
      const genresText = (game.genres ?? []).join(", ");

      // Si está borrado solo mostramos botón Restore; si está activo, Edit y Delete
      // Usamos data-action y data-id para identificar qué botón se pulsó luego
      const actionsHtml = isDeleted
        ? `<button type="button" class="btn btn-sm btn-success" data-action="restore" data-id="${game.id}">Restore</button>`
        : `<button type="button" class="btn btn-sm btn-warning" data-action="edit" data-id="${game.id}">Edit</button>
           <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${game.id}">Delete</button>`;

      // Si está borrado añadimos la clase Bootstrap "table-secondary" para atenuar la fila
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
    .join(""); // Unimos el array de strings HTML en un único texto sin comas

  // Cada vez que repintamos la tabla, actualizamos también el contador
  renderCounter();
}

// Lee todos los valores actuales del formulario y los devuelve en un objeto limpio
function readFormData() {
  const title = document.getElementById("title").value;
  const code = document.getElementById("code").value;

  // Los inputs HTML devuelven siempre texto (string):
  // Si está vacío ponemos NaN; si tiene texto lo convertimos a número con Number()
  const hoursRaw = document.getElementById("hours").value;
  const hours = hoursRaw === "" ? NaN : Number(hoursRaw);

  const status = document.getElementById("status").value;

  // Recogemos todos los checkboxes marcados de géneros y sacamos su .value en un array
  const genres = Array.from(document.querySelectorAll('input[name="genres"]:checked')).map(
    (el) => el.value
  );

  // Buscamos el radio button marcado de multiplayer; si no hay ninguno, devolvemos null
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

// Muestra los mensajes de error en pantalla (o los limpia si errors está vacío {})
function renderErrors(errors) {
  const fields = ["title", "code", "hours", "status", "genres", "multiplayer", "notes"];
  fields.forEach((field) => {
    const errorEl = document.getElementById(`error-${field}`);
    if (errorEl) {
      // Si existe error para ese campo lo escribe; si no, lo deja vacío ("")
      errorEl.textContent = errors[field] ?? "";
    }
  });
}

// Vacía el formulario, sale del modo edición y limpia los mensajes de error
function resetForm() {
  document.getElementById("game-form").reset();
  editingId = null;
  renderErrors({});
}

// Carga los datos de un juego en el formulario al pulsar "Edit"
function fillForm(game) {
  document.getElementById("title").value = game.title ?? "";
  document.getElementById("code").value = game.code ?? "";
  document.getElementById("hours").value = game.hours ?? "";
  document.getElementById("status").value = game.status ?? "";
  document.getElementById("notes").value = game.notes ?? "";

  // Marca solo los checkboxes cuyo value esté dentro del array game.genres
  document.querySelectorAll('input[name="genres"]').forEach((el) => {
    el.checked = (game.genres ?? []).includes(el.value);
  });

  // Marca el radio button cuyo value ("true" o "false") coincida con game.multiplayer
  document.querySelectorAll('input[name="multiplayer"]').forEach((el) => {
    el.checked =
      game.multiplayer !== null &&
      game.multiplayer !== undefined &&
      el.value === String(game.multiplayer);
  });

  // Guardamos el id del juego que estamos editando y limpiamos errores previos
  editingId = game.id;
  renderErrors({});
}

// Registra todos los eventos de la página usando addEventListener
function initEvents() {
  const form = document.getElementById("game-form");
  const tbody = document.getElementById("games-tbody");
  const toggleDeleted = document.getElementById("show-deleted");
  const cancelBtn = document.getElementById("cancel-edit");

  // 1. Envío del formulario (crear o guardar edición)
  form.addEventListener("submit", (event) => {
    event.preventDefault(); // Evita que la página se recargue al enviar el form

    const data = readFormData();
    const errors = validateGame(data, games, editingId);

    // Si el objeto errors tiene alguna clave, mostramos los fallos y paramos
    if (Object.keys(errors).length > 0) {
      renderErrors(errors);
      return;
    }

    // Si editingId es null creamos juego nuevo; si tiene id actualizamos el existente
    if (editingId === null) {
      games = createGame(games, data);
    } else {
      games = updateGame(games, editingId, data);
    }

    resetForm();
    renderGames();
  });

  // 2. Delegación de eventos en la tabla para los botones Edit, Delete y Restore
  tbody.addEventListener("click", (event) => {
    // Busca el botón con data-action más cercano al elemento donde se hizo clic
    const btn = event.target.closest("button[data-action]");
    if (!btn) return; // Si se hizo clic en otra parte de la fila, no hace nada

    // dataset.id viene como texto del HTML, lo pasamos a número con Number()
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;

    if (action === "edit") {
      const game = games.find((g) => g.id === id);
      if (game) fillForm(game);
    } else if (action === "delete") {
      games = softDeleteGame(games, id);
      // Si borramos el juego que justo estaba cargado en el formulario, lo limpiamos
      if (editingId === id) resetForm();
      renderGames();
    } else if (action === "restore") {
      const result = restoreGame(games, id);
      // Solo actualiza y repinta si no había otro juego activo con el mismo código
      if (result.restored) {
        games = result.games;
        renderGames();
      }
    }
  });

  // 3. Interruptor "Show deleted" para mostrar u ocultar los borrados
  if (toggleDeleted) {
    toggleDeleted.addEventListener("change", (event) => {
      showDeleted = event.target.checked;
      renderGames();
    });
  }

  // 4. Botón opcional de cancelar edición
  if (cancelBtn) {
    cancelBtn.addEventListener("click", () => {
      resetForm();
    });
  }
}

// Carga inicial de datos desde games.json al arrancar la página
fetch("./games.json")
  .then((res) => res.json()) // Convierte la respuesta HTTP a objeto/array JS
  .then((data) => {
    // Soporta tanto un array directo [...] como un objeto { games: [...] }
    games = Array.isArray(data) ? data : (data.games ?? []);
    initEvents();  // Engancha los eventos una sola vez
    renderGames(); // Pinta la tabla y el contador iniciales
  });