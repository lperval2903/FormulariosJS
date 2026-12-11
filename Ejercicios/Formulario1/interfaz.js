// --- 1. SELECCIÓN DE ELEMENTOS DEL DOM ---
const tbody = document.querySelector("#tbody-reservas");
const form = document.querySelector("#form-reserva");
const inputNombre = document.querySelector("#nombre");
const inputApellido = document.querySelector("#apellido");
const inputFecha = document.querySelector("#fecha");
const inputPlazas = document.querySelector("#plazas");
const inputAsistencia = document.querySelector("#asistencia");
const btnGuardar = document.querySelector("#btn-guardar");
const btnCancelar = document.querySelector("#btn-cancelar");
const thead = document.querySelector("#thead-reservas");

let campoOrden = null;
let ordenAscendente = true;

let idEditando = null;

// --- 2. PINTAR LA TABLA ---
function crearFilaHTML(reserva) {
  return `
    <tr data-id="${reserva.id}">
      <td>${reserva.nombre}</td>
      <td>${reserva.apellido}</td>
      <td>${reserva.fecha}</td>
      <td>${reserva.plazas}</td>
      <td>${reserva.asistencia ? "✓" : "×"}</td>
      <td>
        <button type="button" class="btn btn-outline-danger btn-sm btn-borrar">Borrar</button>
      </td>
    </tr>
  `;
}

function pintarTabla() {
  const lista = obtenerReservas();
  tbody.innerHTML = lista.map(crearFilaHTML).join("");
}

// --- 3. GESTIÓN DE ERRORES DE VALIDACIÓN ---
function limpiarErrores() {
  [inputNombre, inputApellido, inputFecha, inputPlazas].forEach(input => {
    input.classList.remove("is-invalid");
    input.nextElementSibling.textContent = "";
  });
}

function mostrarErrores(errores) {
  if (errores.nombre) {
    inputNombre.classList.add("is-invalid");
    inputNombre.nextElementSibling.textContent = errores.nombre;
  }
  if (errores.apellido) {
    inputApellido.classList.add("is-invalid");
    inputApellido.nextElementSibling.textContent = errores.apellido;
  }
  if (errores.fecha) {
    inputFecha.classList.add("is-invalid");
    inputFecha.nextElementSibling.textContent = errores.fecha;
  }
  if (errores.plazas) {
    inputPlazas.classList.add("is-invalid");
    inputPlazas.nextElementSibling.textContent = errores.plazas;
  }
}

// --- 4. REINICIAR FORMULARIO / SALIR DE EDICIÓN ---
function cancelarEdicion() {
  idEditando = null;
  form.reset();
  limpiarErrores();
  inputNombre.disabled = false;
  inputApellido.disabled = false;
  btnGuardar.textContent = "Crear";
  btnCancelar.classList.add("d-none");
}

btnCancelar.addEventListener("click", cancelarEdicion);

// --- 5. CREAR O MODIFICAR AL ENVIAR EL FORMULARIO ---
form.addEventListener("submit", (e) => {
  e.preventDefault();
  limpiarErrores();

  const datos = {
    nombre: inputNombre.value,
    apellido: inputApellido.value,
    fecha: inputFecha.value,
    plazas: inputPlazas.value,
    asistencia: inputAsistencia.checked
  };

  if (idEditando === null) {
    const errores = validarReserva(datos, true);
    if (Object.keys(errores).length > 0) {
      mostrarErrores(errores);
      return;
    }

    crearReserva(datos);
    cancelarEdicion();
    pintarTabla();
    return;
  }

  const errores = validarReserva(datos, false);
  if (Object.keys(errores).length > 0) {
    mostrarErrores(errores);
    return;
  }

  modificarReserva(idEditando, datos);
  cancelarEdicion();
  pintarTabla();
});

// --- 6. CLICS EN LA TABLA (BORRAR O CARGAR PARA EDITAR) ---
tbody.addEventListener("click", (e) => {
  const fila = e.target.closest("tr");
  if (!fila) return;

  const id = fila.dataset.id;

  if (e.target.classList.contains("btn-borrar")) {
    borrarReserva(id);
    if (idEditando === id) cancelarEdicion();
    pintarTabla();
    return;
  }

  const reserva = obtenerReservaPorId(id);
  if (!reserva) return;

  idEditando = id;
  limpiarErrores();
  inputNombre.value = reserva.nombre;
  inputApellido.value = reserva.apellido;
  inputFecha.value = reserva.fecha;
  inputPlazas.value = reserva.plazas;
  inputAsistencia.checked = reserva.asistencia;

  inputNombre.disabled = true;
  inputApellido.disabled = true;

  btnGuardar.textContent = "Guardar";
  btnCancelar.classList.remove("d-none");
});

// --- 7. CARGA INICIAL AL ABRIR LA PÁGINA ---
document.addEventListener("DOMContentLoaded", async () => {
  const respuesta = await fetch("reservas.json");
  const datos = await respuesta.json();
  cargarReservas(datos);
  pintarTabla();
});

// --- ORDENAR AL HACER CLIC EN LAS CABECERAS ---
thead.addEventListener("click", (e) => {
  // Buscamos el <th> pulsado y comprobamos que tenga data-campo
  const th = e.target.closest("th");
  if (!th || !th.dataset.campo) return;

  const campo = th.dataset.campo;

  // Si pulsó el mismo campo que ya estaba ordenado, invertimos el orden
  if (campoOrden === campo) {
    ordenAscendente = !ordenAscendente;
  }

  // Si pulsó un campo distinto al anterior, empezamos ordenando ascendente
  if (campoOrden !== campo) {
    campoOrden = campo;
    ordenAscendente = true;
  }

  ordenarReservas(campoOrden, ordenAscendente);
  pintarTabla();
});