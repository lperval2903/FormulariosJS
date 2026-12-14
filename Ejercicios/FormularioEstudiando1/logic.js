// Devuelve el siguiente id numérico disponible sin modificar el array original
export const getNextId = (games) => {
  // Extrae todos los ids (si alguno falta, usa 0 para evitar NaN)
  const ids = games.map((g) => g.id ?? 0);
  // Busca el mayor y suma 1 (si está vacío, Math.max(0) da 0 y devuelve 1)
  return Math.max(0, ...ids) + 1;
};

// Devuelve { active, deleted } con cuántos juegos están activos y cuántos borrados
export const getCounts = (games) => {
  return {
    active: games.filter((g) => !g.deleted?.isDeleted).length,
    deleted: games.filter((g) => g.deleted?.isDeleted).length,
  };
};

// Devuelve los juegos visibles según el toggle showDeleted (true = todos, false = solo activos)
export const getVisibleGames = (games, showDeleted) => {
  if (showDeleted) return [...games];
  return games.filter((g) => !g.deleted?.isDeleted);
};

// Añade un juego nuevo al final devolviendo un array nuevo (sin mutar games)
export const createGame = (games, gameData) => {
  return [...games, { ...gameData, id: getNextId(games) }];
};

// Actualiza el juego con ese id devolviendo un array y objeto nuevos (sin mutar)
export const updateGame = (games, id, gameData) => {
  return games.map((g) => (g.id === id ? { ...g, ...gameData, id } : g));
};

// Marca borrado lógico (deleted: { isDeleted: true }) en el juego con ese id sin mutar
export const softDeleteGame = (games, id) => {
  return games.map((g) =>
    g.id === id ? { ...g, deleted: { isDeleted: true } } : g
  );
};

// Restaura un juego borrado quitando la propiedad "deleted"
// Si ya existe otro juego activo con el mismo código, no restaura y devuelve { games, restored: false }
export const restoreGame = (games, id) => {
  const target = games.find((g) => g.id === id);
  if (!target) return { games, restored: false };

  // Normalizamos el código sin espacios en los extremos y en minúsculas
  const targetCode = (target.code ?? "").trim().toLowerCase();

  // Comprobamos si hay otro juego distinto (g.id !== id) activo que ya use ese código
  const duplicateActive = games.some(
    (g) =>
      g.id !== id &&
      !g.deleted?.isDeleted &&
      (g.code ?? "").trim().toLowerCase() === targetCode
  );

  if (duplicateActive) {
    return { games, restored: false };
  }

  // Devolvemos un array nuevo y, en el juego restaurado, quitamos "deleted" con destructuración
  const updatedGames = games.map((g) => {
    if (g.id !== id) return g;
    const { deleted, ...rest } = g;
    return rest;
  });

  return { games: updatedGames, restored: true };
};

// Valida los datos del formulario (sin RegExp) y devuelve un objeto errors = {}
// Solo añade una clave en errors si ese campo no cumple su regla
export const validateGame = (data, games, editingId = null) => {
  const errors = {};

  // Título: al menos 2 caracteres sin contar espacios a los lados
  const title = (data.title ?? "").trim();
  if (title.length < 2) {
    errors.title = "El título debe tener al menos 2 caracteres.";
  }

  // Código: exactamente 6 caracteres y sin repetir en otro juego activo
  const code = (data.code ?? "").trim();
  const isDuplicateCode = games.some(
    (g) =>
      g.id !== editingId &&
      !g.deleted?.isDeleted &&
      (g.code ?? "").trim().toLowerCase() === code.toLowerCase()
  );
  if (code.length !== 6) {
    errors.code = "El código debe tener exactamente 6 caracteres.";
  } else if (isDuplicateCode) {
    errors.code = "Ya existe otro juego activo con ese código.";
  }

  // Horas: número entero estrictamente mayor que 0
  if (!Number.isInteger(data.hours) || data.hours <= 0) {
    errors.hours = "Las horas deben ser un número entero mayor que 0.";
  }

  // Estado: obligatorio seleccionar uno
  if (!data.status) {
    errors.status = "Selecciona un estado.";
  }

  // Géneros: al menos uno marcado
  if (!data.genres || data.genres.length === 0) {
    errors.genres = "Selecciona al menos un género.";
  }

  // Multijugador: debe estar definido (true o false), no null ni undefined
  if (data.multiplayer === null || data.multiplayer === undefined) {
    errors.multiplayer = "Selecciona Yes o No.";
  }

  // Notas: máximo 200 caracteres
  if ((data.notes ?? "").length > 200) {
    errors.notes = "Las notas no pueden superar los 200 caracteres.";
  }

  return errors;
};