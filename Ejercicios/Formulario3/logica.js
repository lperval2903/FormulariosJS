let peliculas = [];
let contadorId = 1;

export function cargarPeliculas(datosJson) {
  peliculas = datosJson.peliculas;

  for (const pelicula of peliculas) {
    if (typeof pelicula.id === "number" && pelicula.id >= contadorId) {
      contadorId = pelicula.id + 1;
    }
  }
}

export function obtenerPeliculas() {
  return peliculas;
}

export function obtenerPeliculasPorId(id) {
  return peliculas.find(r => String(r.id) === String(id));
}

export function obtenerGenerosUnicos() {
  const generos = [];

  for (const pelicula of peliculas) {
    for (const gen of (pelicula.generos || [])) {
      const limpia = gen.trim();
      if (limpia !== "" && !generos.includes(limpia)) {
        generos.push(limpia);
      }
    }
  }

  return generos;
}



 export function crearPelicula(datos) {
  const nueva = {
    id: contadorId++,
    titulo: datos.titulo.trim(),
    director: datos.director.trim(),
    generos: datos.generos,
    duracion: Number(datos.duracion),
    vista: Boolean(datos.vista),
    nota: Number(datos.nota),
  };

  peliculas.push(nueva);
  return nueva;
}

export function validarPelicula(datos) {
  const errores = {};

  if (!datos.titulo || datos.titulo.trim().length < 2) {
    errores.titulo = "El título debe tener al menos 2 caracteres.";
  }

  if (!datos.director || datos.director.trim().length < 2) {
    errores.director = "El director debe tener al menos 2 caracteres.";
  }

  if (!datos.generos || datos.generos.length === 0) {
    errores.generos = "Elige al menos un género.";
  }

  const duracion = Number(datos.duracion);
  if (datos.duracion === "" || !Number.isInteger(duracion) || duracion <= 0) {
    errores.duracion = "La duración debe ser un número entero mayor que 0.";
  }

  if (typeof datos.vista !== "boolean") {
    errores.vista = "Indica si la película está vista o no.";
  }

  const nota = Number(datos.nota);
  if (datos.nota === "" || isNaN(nota) || nota < 0 || nota > 10) {
    errores.nota = "La nota debe estar entre 0 y 10.";
  }

  return errores;
}

export function borrarPelicula(id) {
  const indice = peliculas.findIndex(r => String(r.id) === String(id));

  if (indice !== -1) {
    peliculas.splice(indice, 1);
    return true;
  }

  return false;
}

export function modificarPelicula(id, datos) {
  const encontrado = obtenerPeliculasPorId(id);

  if (encontrado) {
    encontrado.titulo = datos.titulo.trim();
    encontrado.director = datos.director.trim();
    encontrado.generos = datos.generos;
    encontrado.duracion = Number(datos.duracion);
    encontrado.vista = Boolean(datos.vista);
    encontrado.nota = Number(datos.nota);
    return encontrado;
  }

  return null;
}

export function filtrarPeliculasVistas(peliculas, soloVistas) {
  if (!soloVistas) return peliculas; 
  return peliculas.filter(p => p.vista === true);
}

export function filtrarPeliculasGenero(peliculas, genero) {
  if (!genero || genero === "Todos") return peliculas;
  return peliculas.filter(p => p.generos.includes(genero));
}

export function filtrarPeliculasTexto(peliculas, texto) {
  const limpio = (texto || "").trim().toLowerCase();
  if (limpio === "") return peliculas;

  return peliculas.filter(p =>
    p.titulo.toLowerCase().includes(limpio) ||
    p.director.toLowerCase().includes(limpio)
  );
}