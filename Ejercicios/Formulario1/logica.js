let reservas = [];
let contadorId = 5;

function cargarReservas(datosJson) {
  reservas = datosJson.reservas;
}

function obtenerReservas() {
  return reservas;
}

function obtenerReservaPorId(id) {
  return reservas.find(r => String(r.id) === String(id));
}

function crearReserva(datos) {
  const nueva = {
    id: `R0${contadorId++}`,
    nombre: datos.nombre.trim(),
    apellido: datos.apellido.trim(),
    fecha: datos.fecha,
    plazas: Number(datos.plazas),
    asistencia: Boolean(datos.asistencia)
  };

  reservas.push(nueva);
  return nueva;
}

function modificarReserva(id, datos) {
  const encontrada = obtenerReservaPorId(id);

  if (encontrada) {
    encontrada.fecha = datos.fecha;
    encontrada.plazas = Number(datos.plazas);
    encontrada.asistencia = Boolean(datos.asistencia);
    return encontrada;
  }

  return null;
}

function borrarReserva(id) {
  const indice = reservas.findIndex(r => String(r.id) === String(id));

  if (indice !== -1) {
    reservas.splice(indice, 1);
    return true;
  }

  return false;
}

function validarReserva(datos, esCreacion = true) {
  const errores = {};

  if (datos.nombre.trim().length < 3) {
    errores.nombre = "Mínimo 3 caracteres.";
  }

  if (datos.apellido.trim().length < 3) {
    errores.apellido = "Mínimo 3 caracteres.";
  }

  if (esCreacion && validarRepeticion(datos)) {
    errores.nombre = "Esta persona ya tiene una reserva.";
    errores.apellido = "Esta persona ya tiene una reserva.";
  }

  const hoy = new Date().toLocaleDateString("en-CA");
  if (!datos.fecha || datos.fecha < hoy) {
    errores.fecha = "Introduce una fecha correcta";
  }

  const plazas = Number(datos.plazas);
  if (!Number.isInteger(plazas) || plazas < 1 || plazas > 10) {
    errores.plazas = "Entre 1 y 10.";
  }

  return errores;
}

function validarRepeticion(datos) {
  const nom = datos.nombre.trim().toLowerCase();
  const ape = datos.apellido.trim().toLowerCase();

  return reservas.some(r =>
    r.nombre.trim().toLowerCase() === nom &&
    r.apellido.trim().toLowerCase() === ape
  );
}


function ordenarReservas(campo, ascendente = true) {
  reservas.sort((a, b) => {
    const valA = a[campo];
    const valB = b[campo];

    // Si son textos (nombre, apellido, fecha), comparamos alfabéticamente
    if (typeof valA === "string") {
      return ascendente
        ? valA.localeCompare(valB)
        : valB.localeCompare(valA);
    }

    // Si son números o booleanos (plazas, asistencia), restamos
    return ascendente ? valA - valB : valB - valA;
  });
}