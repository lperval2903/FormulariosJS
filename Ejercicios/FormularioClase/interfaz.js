// --- 1. ESTADO Y SELECTORES DEL DOM ---
// Guarda el ID del libro que se está editando (null si estamos creando uno nuevo)
let idEditando = null;
// Guarda la función que se ejecutará cuando el usuario pulse "OK" en el modal de confirmación
let accionModalPendiente = null;

// Controles de la barra superior y de la tabla
const switchShowDeleted = document.querySelector("#switch-show-deleted");
const btnNewBook = document.querySelector("#btn-new-book");
const tbody = document.querySelector("#tbody-books");
const contadorLibros = document.querySelector("#contador-libros");

// Controles del formulario principal
const form = document.querySelector("#form-book");
const formTitulo = document.querySelector("#form-titulo");
const inputTitle = document.querySelector("#title");
const inputIsbn = document.querySelector("#isbn");
const inputPages = document.querySelector("#pages");
const inputStatus = document.querySelector("#status");
const inputPublishedDate = document.querySelector("#publishedDate");

// Controles de autores dinámicos y autocompletado
const listaAutores = document.querySelector("#lista-autores");
const contenedorAutores = document.querySelector("#contenedor-autores");
const btnAddAuthor = document.querySelector("#btn-add-author");

// Controles de categorías
const contenedorCategorias = document.querySelector("#contenedor-categorias");
const errorCategorias = document.querySelector("#error-categorias");

// Controles de Bestseller, Available y Rating (con sus notas de "not set")
const radioBestsellerYes = document.querySelector("#bestseller-yes");
const radioBestsellerNo = document.querySelector("#bestseller-no");
const notaBestseller = document.querySelector("#nota-bestseller");
const errorBestseller = document.querySelector("#error-bestseller");

const inputAvailable = document.querySelector("#available");
const notaAvailable = document.querySelector("#nota-available");

const inputRating = document.querySelector("#rating");
const notaRating = document.querySelector("#nota-rating");
const estrellasRating = document.querySelector("#estrellas-rating");

// Controles de URL, descripciones y botón cancelar
const inputThumbnailUrl = document.querySelector("#thumbnailUrl");
const inputShortDescription = document.querySelector("#shortDescription");
const contadorShort = document.querySelector("#contador-short");
const inputLongDescription = document.querySelector("#longDescription");
const btnCancel = document.querySelector("#btn-cancel");

// Controles del modal de confirmación de Bootstrap
const modalElemento = document.querySelector("#modal-confirm");
const modalMensaje = document.querySelector("#modal-message");
const btnModalOk = document.querySelector("#btn-modal-ok");
const modalConfirm = new bootstrap.Modal(modalElemento);

// --- 2. INICIALIZACIÓN DE CONTROLES DINÁMICOS ---
// Genera los checkboxes de categorías y las opciones del datalist de autores desde los datos cargados
function rellenarCategoriasYAutores() {
  const categorias = obtenerCategoriasUnicas();
  contenedorCategorias.innerHTML = categorias.map((cat, idx) => `
    <div class="form-check form-check-inline">
      <input class="form-check-input" type="checkbox" id="cat-${idx}" value="${cat}">
      <label class="form-check-label" for="cat-${idx}">${cat}</label>
    </div>
  `).join("");

  const autores = obtenerAutoresUnicos();
  listaAutores.innerHTML = autores.map(autor => `<option value="${autor}">`).join("");
}

// Dibuja tantas estrellas rellenas (★) como indique el slider de rating (de 0 a 5)
function pintarEstrellas(valor) {
  const num = Number(valor);
  estrellasRating.textContent = "★".repeat(num) + "☆".repeat(5 - num);
}

// Desactiva el botón de borrar autor ("×") si solo queda 1 fila de autor en el formulario
function actualizarBotonesQuitarAutor() {
  const filas = contenedorAutores.querySelectorAll(".input-group");
  const deshabilitar = filas.length === 1;
  filas.forEach(fila => {
    fila.querySelector(".btn-quitar-autor").disabled = deshabilitar;
  });
}

// Crea y añade una nueva caja de texto para un autor dentro del formulario
function agregarFilaAutor(valor = "") {
  const div = document.createElement("div");
  div.className = "input-group";
  div.innerHTML = `
    <input type="text" class="form-control input-autor" list="lista-autores" value="${valor}">
    <button type="button" class="btn btn-outline-danger btn-quitar-autor">&times;</button>
    <div class="invalid-feedback"></div>
  `;
  contenedorAutores.appendChild(div);
  actualizarBotonesQuitarAutor();
}

// Vacía los autores actuales y crea las cajas correspondientes a la lista recibida
function resetearAutores(lista = [""]) {
  contenedorAutores.innerHTML = "";
  const autoresFinales = lista.length > 0 ? lista : [""];
  autoresFinales.forEach(autor => agregarFilaAutor(autor));
}

// --- 3. PINTADO DE LA TABLA ---
// Convierte true -> "Yes", false -> "No", y undefined -> "—"
function formatearBooleano(valor) {
  if (valor === true) return "Yes";
  if (valor === false) return "No";
  return "—";
}

// Construye el HTML de una fila <tr> de la tabla para un libro (activo o borrado)
function crearFilaHTML(libro) {
  const idTexto = obtenerIdTexto(libro);
  const estaBorrado = Boolean(libro.deleted?.isDeleted);
  // Une los autores por coma ignorando los strings vacíos
  const autores = (libro.authors || [])
    .filter(autor => autor.trim() !== "")
    .join(", ");

  // Si está borrado, muestra debajo del título la fecha en la que se eliminó
  const fechaBorrado = estaBorrado
    ? `<br><small class="text-muted">Deleted: ${new Date(libro.deleted.date).toLocaleString()}</small>`
    : "";

  // Si está borrado muestra el botón verde "Restore"; si está activo muestra "Edit" y "Delete"
  const botones = estaBorrado
    ? `<button type="button" class="btn btn-outline-success btn-sm btn-restaurar">Restore</button>`
    : `<button type="button" class="btn btn-outline-primary btn-sm btn-edit">Edit</button>
       <button type="button" class="btn btn-outline-danger btn-sm btn-borrar">Delete</button>`;

  return `
    <tr data-id="${idTexto}" class="${estaBorrado ? "table-secondary text-muted" : ""}">
      <td>${libro.title}${fechaBorrado}</td>
      <td>${autores}</td>
      <td>${libro.pageCount}</td>
      <td>${libro.status}</td>
      <td>${formatearBooleano(libro.available)}</td>
      <td>${formatearBooleano(libro.bestseller)}</td>
      <td class="text-nowrap">${botones}</td>
    </tr>
  `;
}

// Filtra los libros según el switch "Show deleted", pinta las filas y actualiza el contador inferior
function pintarTabla() {
  const todos = obtenerLibros();
  const activos = todos.filter(libro => !libro.deleted?.isDeleted);
  const borrados = todos.length - activos.length;
  const listaVisible = switchShowDeleted.checked ? todos : activos;

  tbody.innerHTML = listaVisible.map(crearFilaHTML).join("");
  contadorLibros.textContent = `Showing ${activos.length} books (${borrados} deleted)`;
}

// --- 4. GESTIÓN DE ERRORES ---
// Quita los bordes rojos (is-invalid) y vacía todos los mensajes de error del formulario
function limpiarErrores() {
  [inputTitle, inputIsbn, inputPages, inputStatus, inputPublishedDate, inputThumbnailUrl, inputShortDescription].forEach(input => {
    input.classList.remove("is-invalid");
    input.nextElementSibling.textContent = "";
  });

  contenedorAutores.querySelectorAll(".input-autor").forEach(input => {
    input.classList.remove("is-invalid");
    input.parentElement.querySelector(".invalid-feedback").textContent = "";
  });

  errorCategorias.textContent = "";
  errorCategorias.classList.add("d-none");

  [radioBestsellerYes, radioBestsellerNo].forEach(radio => radio.classList.remove("is-invalid"));
  errorBestseller.textContent = "";
  errorBestseller.classList.add("d-none");

  inputAvailable.classList.remove("is-invalid");
  inputRating.classList.remove("is-invalid");
}

// Marca en rojo los campos que hayan fallado en validarLibro y muestra su texto de ayuda
function mostrarErrores(errores) {
  if (errores.title) {
    inputTitle.classList.add("is-invalid");
    inputTitle.nextElementSibling.textContent = errores.title;
  }
  if (errores.isbn) {
    inputIsbn.classList.add("is-invalid");
    inputIsbn.nextElementSibling.textContent = errores.isbn;
  }
  if (errores.pages) {
    inputPages.classList.add("is-invalid");
    inputPages.nextElementSibling.textContent = errores.pages;
  }
  if (errores.status) {
    inputStatus.classList.add("is-invalid");
    inputStatus.nextElementSibling.textContent = errores.status;
  }
  if (errores.publishedDate) {
    inputPublishedDate.classList.add("is-invalid");
    inputPublishedDate.nextElementSibling.textContent = errores.publishedDate;
  }
  if (errores.thumbnailUrl) {
    inputThumbnailUrl.classList.add("is-invalid");
    inputThumbnailUrl.nextElementSibling.textContent = errores.thumbnailUrl;
  }
  if (errores.shortDescription) {
    inputShortDescription.classList.add("is-invalid");
    inputShortDescription.nextElementSibling.textContent = errores.shortDescription;
  }
  if (errores.authors) {
    const primerAutor = contenedorAutores.querySelector(".input-autor");
    primerAutor.classList.add("is-invalid");
    primerAutor.parentElement.querySelector(".invalid-feedback").textContent = errores.authors;
  }
  if (errores.categories) {
    errorCategorias.textContent = errores.categories;
    errorCategorias.classList.remove("d-none");
  }
  if (errores.bestseller) {
    [radioBestsellerYes, radioBestsellerNo].forEach(radio => radio.classList.add("is-invalid"));
    errorBestseller.textContent = errores.bestseller;
    errorBestseller.classList.remove("d-none");
  }
  if (errores.available) {
    inputAvailable.classList.add("is-invalid");
  }
  if (errores.rating) {
    inputRating.classList.add("is-invalid");
  }
}

// --- 5. MODO CREACIÓN / EDICIÓN ---
// Devuelve el formulario a su estado inicial ("New book") limpiando datos y errores
function cancelarEdicion() {
  idEditando = null;
  form.reset();
  limpiarErrores();
  resetearAutores([""]);

  formTitulo.textContent = "New book";
  btnCancel.classList.add("d-none");

  notaBestseller.classList.add("d-none");
  notaAvailable.classList.add("d-none");
  notaRating.classList.add("d-none");

  inputAvailable.checked = true;
  inputRating.value = 0;
  pintarEstrellas(0);
  contadorShort.textContent = "0/300";
}

// Rellena todos los campos del formulario con los datos de un libro existente para editarlo
function cargarLibroEnFormulario(libro) {
  cancelarEdicion();
  idEditando = obtenerIdTexto(libro);

  formTitulo.textContent = "Edit book";
  btnCancel.classList.remove("d-none");

  inputTitle.value = libro.title || "";
  inputIsbn.value = libro.isbn || "";
  inputPages.value = libro.pageCount || "";
  inputStatus.value = libro.status || "";

  // Extrae solo los 10 primeros caracteres (YYYY-MM-DD) de la fecha ISO para el input date
  const fechaRaw = typeof libro.publishedDate === "object"
    ? libro.publishedDate.$date
    : (libro.publishedDate || "");
  inputPublishedDate.value = fechaRaw ? fechaRaw.slice(0, 10) : "";

  // Crea una caja por cada autor no vacío del libro
  const autoresLimpios = (libro.authors || []).filter(a => a.trim() !== "");
  resetearAutores(autoresLimpios);

  // Marca los checkboxes de las categorías que tenga el libro
  contenedorCategorias.querySelectorAll("input[type='checkbox']").forEach(cb => {
    cb.checked = (libro.categories || []).includes(cb.value);
  });

  // Marca el radio de bestseller o muestra el aviso "not set" si el libro antiguo no lo tenía
  radioBestsellerYes.checked = libro.bestseller === true;
  radioBestsellerNo.checked = libro.bestseller === false;
  if (libro.bestseller === undefined) {
    notaBestseller.classList.remove("d-none");
  }

  // Marca el switch de available o muestra el aviso "not set"
  inputAvailable.checked = libro.available === true;
  if (libro.available === undefined) {
    notaAvailable.classList.remove("d-none");
  }

  // Ajusta el slider y las estrellas del rating o muestra el aviso "not set"
  const valorRating = libro.rating !== undefined ? libro.rating : 0;
  inputRating.value = valorRating;
  pintarEstrellas(valorRating);
  if (libro.rating === undefined) {
    notaRating.classList.remove("d-none");
  }

  inputThumbnailUrl.value = libro.thumbnailUrl || "";
  inputShortDescription.value = libro.shortDescription || "";
  contadorShort.textContent = `${inputShortDescription.value.length}/300`;
  inputLongDescription.value = libro.longDescription || "";
}

// --- 6. EVENTOS DE FORMULARIO, TABLA Y MODAL ---
// Al pulsar "Save": recoge los datos, valida y crea o modifica el libro
form.addEventListener("submit", (e) => {
  e.preventDefault();
  limpiarErrores();

  // Recoge los autores escritos en las cajas dinámicas
  const authors = [];
  contenedorAutores.querySelectorAll(".input-autor").forEach(input => {
    if (input.value.trim() !== "") {
      authors.push(input.value.trim());
    }
  });

  // Recoge los valores de los checkboxes de categorías marcados
  const categories = [];
  contenedorCategorias.querySelectorAll("input:checked").forEach(checkbox => {
    categories.push(checkbox.value);
  });

  // Obtiene true, false o null según qué radio de bestseller esté marcado
  const radioMarcado = form.querySelector('input[name="bestseller"]:checked');
  const bestseller = radioMarcado ? radioMarcado.value === "true" : null;

  const datos = {
    title: inputTitle.value,
    isbn: inputIsbn.value,
    pageCount: inputPages.value,
    status: inputStatus.value,
    publishedDate: inputPublishedDate.value,
    authors,
    categories,
    bestseller,
    available: inputAvailable.checked,
    rating: inputRating.value,
    thumbnailUrl: inputThumbnailUrl.value,
    shortDescription: inputShortDescription.value,
    longDescription: inputLongDescription.value
  };

  // Valida todos los datos antes de guardar
  const errores = validarLibro(datos, idEditando);
  if (Object.keys(errores).length > 0) {
    mostrarErrores(errores);
    return;
  }

  // Si idEditando es null, crea un libro nuevo
  if (idEditando === null) {
    crearLibro(datos);
    rellenarCategoriasYAutores();
    cancelarEdicion();
    pintarTabla();
    return;
  }

  // Si hay un idEditando, actualiza el libro existente
  modificarLibro(idEditando, datos);
  rellenarCategoriasYAutores();
  cancelarEdicion();
  pintarTabla();
});

// Delegación de eventos en la tabla para manejar los clics en Edit, Delete y Restore
tbody.addEventListener("click", (e) => {
  const fila = e.target.closest("tr");
  if (!fila) return;

  const id = fila.dataset.id;
  const libro = obtenerLibroPorId(id);
  if (!libro) return;

  // Botón Edit: carga el libro en el formulario lateral
  if (e.target.classList.contains("btn-edit")) {
    cargarLibroEnFormulario(libro);
    return;
  }

  // Botón Delete: prepara la acción de borrado y abre el modal de confirmación
  if (e.target.classList.contains("btn-borrar")) {
    modalMensaje.textContent = `Delete "${libro.title}"?`;
    accionModalPendiente = () => {
      borrarLibro(id);
      if (idEditando === id) cancelarEdicion();
      pintarTabla();
    };
    modalConfirm.show();
    return;
  }

  // Botón Restore: prepara la acción de restaurado y abre el modal de confirmación
  if (e.target.classList.contains("btn-restaurar")) {
    modalMensaje.textContent = `Restore "${libro.title}"?`;
    accionModalPendiente = () => {
      restaurarLibro(id);
      pintarTabla();
    };
    modalConfirm.show();
  }
});

// Al confirmar en el modal ("OK"), ejecuta la acción pendiente (borrar o restaurar) y cierra el modal
btnModalOk.addEventListener("click", () => {
  if (accionModalPendiente) {
    accionModalPendiente();
    accionModalPendiente = null;
  }
  modalConfirm.hide();
});

// Botón "+ Add author": añade una nueva fila de autor vacía
btnAddAuthor.addEventListener("click", () => {
  agregarFilaAutor("");
});

// Delegación de eventos para eliminar una fila de autor al pulsar su botón "×"
contenedorAutores.addEventListener("click", (e) => {
  if (e.target.classList.contains("btn-quitar-autor")) {
    e.target.closest(".input-group").remove();
    actualizarBotonesQuitarAutor();
  }
});

// Actualiza las estrellas en vivo al mover el slider de rating
inputRating.addEventListener("input", () => {
  pintarEstrellas(inputRating.value);
});

// Actualiza el contador "0/300" en vivo al escribir en la descripción corta
inputShortDescription.addEventListener("input", () => {
  contadorShort.textContent = `${inputShortDescription.value.length}/300`;
});

// Repinta la tabla al activar o desactivar el interruptor "Show deleted"
switchShowDeleted.addEventListener("change", pintarTabla);
// Limpia y prepara el formulario al pulsar "New book" o "Cancel"
btnNewBook.addEventListener("click", cancelarEdicion);
btnCancel.addEventListener("click", cancelarEdicion);

// --- 7. CARGA INICIAL ---
// Al terminar de cargar el HTML, lee books.json, inicializa controles y pinta la tabla
document.addEventListener("DOMContentLoaded", async () => {
  const respuesta = await fetch("books.json");
  const datos = await respuesta.json();
  cargarLibros(datos);
  rellenarCategoriasYAutores();
  pintarTabla();
});