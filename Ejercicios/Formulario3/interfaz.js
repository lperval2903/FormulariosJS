import {
  cargarPeliculas,
  obtenerPeliculas,
  obtenerPeliculasPorId,
  crearPelicula,
  validarPelicula,
  obtenerGenerosUnicos,
  borrarPelicula,
  modificarPelicula,
  filtrarPeliculasVistas,
  filtrarPeliculasGenero,
  filtrarPeliculasTexto

} from "./logica.js";

let idEditando = null;
let soloVistas = false;

const tbody = document.querySelector("#tbody");
const inputTitulo = document.querySelector("#titulo");
const inputDirector = document.querySelector("#director");
const casillaGeneros = document.querySelector("#generos");
const inputDuracion = document.querySelector("#duracion");
const inputVista = document.querySelector("#vista");
const inputNota = document.querySelector("#nota");
const errorGeneros = document.querySelector("#error-generos");
const form = document.querySelector("#form");
const btnGuardar = document.querySelector("#btn-guardar");
const btnCancelar = document.querySelector("#btn-cancelar");
const ordGenero = document.querySelector("#f-genero");
const ordVista = document.querySelector("#f-vistas");
const ordTexto = document.querySelector("#f-texto");


function rellenarGeneros() {
  const generos = obtenerGenerosUnicos();
  casillaGeneros.innerHTML = generos.map((cat, idx) => `
    <div class="form-check form-check-inline">
      <input class="form-check-input" type="checkbox" id="cat-${idx}" value="${cat}">
      <label class="form-check-label" for="cat-${idx}">${cat}</label>
    </div>
  `).join("");

 ordGenero.innerHTML = '<option value="Todos">Todos</option>';
  ordGenero.innerHTML += generos.map((cat, idx) => `
  <option value="${cat}">${cat}</option>
`).join("");
}


function crearFilaHTML(pelicula) {

  const generos = (pelicula.generos || [])
    .filter(genero => genero.trim() !== "")
    .join(", ");

  return `
    <tr data-id="${pelicula.id}">
      <td>${pelicula.titulo}</td>
      <td>${pelicula.director}</td>
      <td>${generos}</td>
      <td>${pelicula.duracion}</td>
      <td>${pelicula.vista ? "✓" : "×"}</td>
      <td>${pelicula.nota}</td>
      <td>
        <button type="button" class="btn btn-outline-danger btn-sm btn-borrar">Borrar</button>
        <button type="button" class="btn  btn-sm btn-editar">Editar</button>
      </td>
    </tr>
  `;
}


function pintarTabla() {
  let lista = obtenerPeliculas();
  lista = filtrarPeliculasVistas(lista, ordVista.checked);
  lista = filtrarPeliculasGenero(lista, ordGenero.value);
  lista = filtrarPeliculasTexto(lista, ordTexto.value);
  tbody.innerHTML = lista.map(crearFilaHTML).join("");
}

function limpiarErrores() {
  [inputTitulo, inputDirector, inputDuracion, inputNota].forEach(input => {
    input.classList.remove("is-invalid");
    input.nextElementSibling.textContent = "";
  });

  errorGeneros.textContent = "";
  
}

function mostrarErrores(errores) {
  if (errores.titulo) {
    inputTitulo.classList.add("is-invalid");
    inputTitulo.nextElementSibling.textContent = errores.titulo;
  }
  if (errores.director) {
    inputDirector.classList.add("is-invalid");
    inputDirector.nextElementSibling.textContent = errores.director;
  }
  if (errores.generos) {
    errorGeneros.textContent = errores.generos;
  }
  if (errores.duracion) {
    inputDuracion.classList.add("is-invalid");
    inputDuracion.nextElementSibling.textContent = errores.duracion;
  }
  if (errores.vista) {
    inputVista.classList.add("is-invalid");
    inputVista.nextElementSibling.textContent = errores.vista;
  }
  if (errores.nota) {
    inputNota.classList.add("is-invalid");
    inputNota.nextElementSibling.textContent = errores.nota;
  }
}

function cancelarEdicion() {
  idEditando = null;
  form.reset();
  limpiarErrores();
  btnGuardar.textContent = "Crear";
  btnCancelar.classList.add("d-none");
}


form.addEventListener("submit", (e) => {
  e.preventDefault();
  limpiarErrores();

  const generos = [];
  casillaGeneros.querySelectorAll("input:checked").forEach(checkbox => {
    generos.push(checkbox.value);
  });

  const datos = {
    titulo: inputTitulo.value,
    director: inputDirector.value,
    generos,
    duracion: inputDuracion.value,
    vista: inputVista.checked,
    nota: inputNota.value
  };

  if (idEditando === null) {
    const errores = validarPelicula(datos, true);
    if (Object.keys(errores).length > 0) {
      mostrarErrores(errores);
      return;
    }

    crearPelicula(datos);
    cancelarEdicion();
    pintarTabla();
    return;
  }

  const errores = validarPelicula(datos, false);
  if (Object.keys(errores).length > 0) {
    mostrarErrores(errores);
    return;
  }

  modificarPelicula(idEditando, datos);
  cancelarEdicion();
  pintarTabla();
});


tbody.addEventListener("click", (e) => {
  const fila = e.target.closest("tr");
  if (!fila) return;

  const id = fila.dataset.id;

  if (e.target.classList.contains("btn-borrar")) {
    borrarPelicula(id);
    if (idEditando === id) cancelarEdicion();
    pintarTabla();
    return;
  }

  const pelicula = obtenerPeliculasPorId(id);
  if (!pelicula) return;

  idEditando = id;
  limpiarErrores();
  inputTitulo.value = pelicula.titulo;
  inputDirector.value = pelicula.director;
  inputDuracion.value = pelicula.duracion;
  inputNota.value = pelicula.nota;
  inputVista.checked = pelicula.vista;

  for (const genero of pelicula.generos) {
  const checkbox = casillaGeneros.querySelector(`input[value="${genero}"]`);
  if (checkbox) checkbox.checked = true;
}


  btnGuardar.textContent = "Guardar";
  btnCancelar.classList.remove("d-none");
});


ordVista.addEventListener("change", () => {
  pintarTabla();
});

ordGenero.addEventListener("change", () => {
  pintarTabla();
});

ordTexto.addEventListener("input", () => {
  pintarTabla();
});


document.addEventListener("DOMContentLoaded", async () => {
  const respuesta = await fetch("datos.json");
  const datos = await respuesta.json();
  cargarPeliculas(datos);
  pintarTabla();
  rellenarGeneros();
});


