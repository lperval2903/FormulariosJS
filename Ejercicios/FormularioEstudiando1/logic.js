// Devuelve el siguiente id numérico único (incluyendo los borrados)
export const getNextId = (games) => {
    // TODO

    const ids = games.map((g) => g.id ?? 0);
    return Math.max(0, ...ids) + 1;

};

// Devuelve los juegos visibles según showDeleted (false -> solo activos, true -> todos)
export const getVisibleGames = (games, showDeleted) => {
    // TODO

    if (showDeleted) {return games;}

    else {return games.filter((g) => !g.deleted?.isDeleted);}

};

// Devuelve { active, deleted } con el recuento total
export const getCounts = (games) => {
    // TODO

    return{
        active: games.filter((g) => !g.deleted?.isDeleted).length,
        deleted: games.filter((g) => g.deleted?.isDeleted).length,
    };

};

// Añade un juego nuevo al final sin mutar el array original
export const createGame = (games, gameData) => {
    // TODO

    return [...games, { ...gameData, id: getNextId(games) }];
};

// Actualiza el juego con ese id sin mutar el array ni los objetos originales
export const updateGame = (games, id, gameData) => {
    // TODO
    return games.map((g) => (g.id === id ? { ...g, ...gameData } : g));
};

// Marca deleted: { isDeleted: true } en el juego con ese id sin mutar
export const softDeleteGame = (games, id) => {
    // TODO

    return games.map((g) => (g.id === id? { ...g, deleted: { isDeleted: true } } : g));
};

// Restaura el juego quitando la propiedad deleted.
// Si ya existe otro juego activo con el mismo code, devuelve { games, restored: false }.
// Si se puede restaurar, devuelve { games: nuevoArray, restored: true }.
export const restoreGame = (games, id) => {
    const target = games.find((g) => g.id === id);
    if (!target) return { games, restored: false };

    const targetCode = (target.code ?? "").trim().toLowerCase();
    const duplicateActive = games.some(
        (g) =>
            g.id !== id &&
            !g.deleted?.isDeleted &&
            (g.code ?? "").trim().toLowerCase() === targetCode
    );

    if (duplicateActive) {
        return { games, restored: false };
    }

    const updatedGames = games.map((g) => {
        if (g.id !== id) return g;
        const { deleted, ...rest } = g;
        return rest;
    });

    return { games: updatedGames, restored: true };
};
// Valida los datos del formulario (sin RegExp) y devuelve un objeto errors = {}
export const validateGame = (data, games, editingId = null) => {
  const errors = {};

  // title
  if ((data.title ?? "").trim().length < 2) {
    errors.title = "Fallo en el title";
  }

  // code
  const code = (data.code ?? "").trim();
  const isDuplicateCode = games.some(
    (g) =>
      g.id !== editingId &&
      !g.deleted?.isDeleted &&
      (g.code ?? "").trim().toLowerCase() === code.toLowerCase()
  );
  if (code.length !== 6) {
    errors.code = "Fallo en el code";
  } else if (isDuplicateCode) {
    errors.code = "Código repetido";
  }

  // hours
  if (!Number.isInteger(data.hours) || data.hours <= 0) {
    errors.hours = "Fallo en hours";
  }

  // status
  if (!data.status) {
    errors.status = "Fallo en status";
  }

  // genres
  if (!data.genres || data.genres.length === 0) {
    errors.genres = "Fallo en genres";
  }

  // multiplayer
  if (data.multiplayer === null || data.multiplayer === undefined) {
    errors.multiplayer = "Fallo en multiplayer";
  }

  // notes
  if ((data.notes ?? "").length > 200) {
    errors.notes = "Fallo en notes";
  }

  return errors;
};