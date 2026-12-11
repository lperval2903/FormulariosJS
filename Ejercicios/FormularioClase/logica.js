let libros = [];
let contadorId = 1;

function obtenerIdTexto(libro) {
  if (typeof libro._id === "object") {
    return libro._id.$oid;
  }
  return String(libro._id);
}

function cargarLibros(datosJson) {
  libros = datosJson.books;

  for (const libro of libros) {
    if (typeof libro._id === "number" && libro._id >= contadorId) {
      contadorId = libro._id + 1;
    }
  }
}

function obtenerLibros() {
  return libros;
}

function obtenerLibroPorId(id) {
  return libros.find(libro => obtenerIdTexto(libro) === String(id));
}

function obtenerCategoriasUnicas() {
  const categorias = [];

  for (const libro of libros) {
    for (const cat of (libro.categories || [])) {
      const limpia = cat.trim();
      if (limpia !== "" && !categorias.includes(limpia)) {
        categorias.push(limpia);
      }
    }
  }

  return categorias.sort();
}

function obtenerAutoresUnicos() {
  const autores = [];

  for (const libro of libros) {
    for (const autor of (libro.authors || [])) {
      const limpio = autor.trim();
      if (limpio !== "" && !autores.includes(limpio)) {
        autores.push(limpio);
      }
    }
  }

  return autores.sort();
}

function crearLibro(datos) {
  const nuevo = {
    _id: contadorId++,
    title: datos.title.trim(),
    isbn: datos.isbn.trim(),
    pageCount: Number(datos.pageCount),
    publishedDate: datos.publishedDate,
    thumbnailUrl: datos.thumbnailUrl.trim(),
    shortDescription: datos.shortDescription.trim(),
    longDescription: datos.longDescription.trim(),
    status: datos.status,
    authors: datos.authors,
    categories: datos.categories,
    available: Boolean(datos.available),
    bestseller: Boolean(datos.bestseller),
    rating: Number(datos.rating)
  };

  libros.push(nuevo);
  return nuevo;
}

function modificarLibro(id, datos) {
  const encontrado = obtenerLibroPorId(id);

  if (encontrado) {
    encontrado.title = datos.title.trim();
    encontrado.isbn = datos.isbn.trim();
    encontrado.pageCount = Number(datos.pageCount);
    encontrado.publishedDate = datos.publishedDate;
    encontrado.thumbnailUrl = datos.thumbnailUrl.trim();
    encontrado.shortDescription = datos.shortDescription.trim();
    encontrado.longDescription = datos.longDescription.trim();
    encontrado.status = datos.status;
    encontrado.authors = datos.authors;
    encontrado.categories = datos.categories;
    encontrado.available = Boolean(datos.available);
    encontrado.bestseller = Boolean(datos.bestseller);
    encontrado.rating = Number(datos.rating);
    return encontrado;
  }

  return null;
}

function borrarLibro(id) {
  const encontrado = obtenerLibroPorId(id);

  if (encontrado) {
    encontrado.deleted = {
      isDeleted: true,
      date: new Date().toISOString()
    };
    return encontrado;
  }

  return null;
}

function restaurarLibro(id) {
  const encontrado = obtenerLibroPorId(id);

  if (encontrado) {
    delete encontrado.deleted;
    return encontrado;
  }

  return null;
}

function validarIsbnRepetido(isbn, idActual = null) {
  return libros.some(libro => {
    if (libro.deleted?.isDeleted) return false;
    if (idActual !== null && obtenerIdTexto(libro) === String(idActual)) return false;

    return libro.isbn === isbn;
  });
}

function validarLibro(datos, idActual = null) {
  const errores = {};

  if (!datos.title || datos.title.trim().length < 2) {
    errores.title = "The title needs at least 2 characters.";
  }

  const isbnLimpio = (datos.isbn || "").trim();
  const regexIsbn = /^(\d{9}[\dX]|\d{13})$/;
  if (!regexIsbn.test(isbnLimpio)) {
    errores.isbn = "10 characters (9 digits and a digit or X) or 13 digits.";
  }
  if (!errores.isbn && validarIsbnRepetido(isbnLimpio, idActual)) {
    errores.isbn = "This ISBN already exists in another active book.";
  }

  const paginas = Number(datos.pageCount);
  if (datos.pageCount === "" || !Number.isInteger(paginas) || paginas <= 0) {
    errores.pages = "A whole number greater than 0.";
  }

  const estadosValidos = ["PUBLISH", "MEAP", "DISCONTINUED"];
  if (!estadosValidos.includes(datos.status)) {
    errores.status = "Choose a status.";
  }

  const autoresValidos = (datos.authors || []).filter(a => a.trim() !== "");
  if (autoresValidos.length === 0) {
    errores.authors = "Add at least one non-empty author.";
  }

  if (!datos.categories || datos.categories.length === 0) {
    errores.categories = "Choose at least one category.";
  }

  if (datos.bestseller !== true && datos.bestseller !== false) {
    errores.bestseller = "Choose Yes or No.";
  }

  if (datos.status === "DISCONTINUED" && datos.available === true) {
    errores.available = "Not available when discontinued.";
  }

  const rating = Number(datos.rating);
  if (!Number.isInteger(rating) || rating < 0 || rating > 5) {
    errores.rating = "Rating must be a whole number from 0 to 5.";
  }

  const hoy = new Date().toLocaleDateString("en-CA");
  if (datos.publishedDate && datos.publishedDate > hoy) {
    errores.publishedDate = "Publication date cannot be in the future.";
  }

  const urlLimpia = (datos.thumbnailUrl || "").trim();
  const regexUrl = /^https?:\/\/.+\..+/;
  if (urlLimpia !== "" && !regexUrl.test(urlLimpia)) {
    errores.thumbnailUrl = "Enter a valid URL.";
  }

  if ((datos.shortDescription || "").length > 300) {
    errores.shortDescription = "300 characters at most.";
  }

  return errores;
}