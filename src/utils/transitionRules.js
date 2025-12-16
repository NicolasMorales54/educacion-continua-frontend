const REQUIRED_FIELDS = [
  "code",
  "title",
  "typeProject",
  "year",
  "semester",
  "faculty",
  "description",
  "justification",
  "location",
  "objectiveGeneral",
  "objectivesSpecific",
  "populations",
  "results",
  "impacts",
  "director"
];

function validateRequiredFields(project) {
  for (const field of REQUIRED_FIELDS) {
    if (!project[field] || (Array.isArray(project[field]) && project[field].length === 0)) {
      return `El campo obligatorio '${field}' no está diligenciado.`;
    }
  }
  return null;
}

const transitions = {
  formulador: {
    en_formulacion: ["en_revision_director"]
  },

  director_programa: {
    en_revision_director: ["en_revision_decano", "en_formulacion"]
  },

  decano: {
    en_revision_decano: ["en_revision_fries", "en_formulacion"]
  },

  fries: {
    en_revision_fries: [
      "en_revision_fries",      // devolverse
      "en_revision_director",
      "en_revision_decano",
      "en_revision_vicerrectoria",
      "en_formulacion"
    ],
  },

  vicerrectoria: {
    en_revision_vicerrectoria: ["aprobado", "rechazado", "en_formulacion"]
  },

  administrador: {
    // administrador puede TODO
    en_formulacion: [
      "en_revision_director", "en_revision_decano",
      "en_revision_fries", "en_revision_vicerrectoria",
      "aprobado", "rechazado"
    ],
    en_revision_director: [
      "en_formulacion", "en_revision_decano",
      "en_revision_fries", "en_revision_vicerrectoria",
      "aprobado", "rechazado"
    ],
    en_revision_decano: [
      "en_formulacion", "en_revision_director",
      "en_revision_fries", "en_revision_vicerrectoria",
      "aprobado", "rechazado"
    ],
    en_revision_fries: [
      "en_formulacion", "en_revision_director",
      "en_revision_decano", "en_revision_vicerrectoria",
      "aprobado", "rechazado"
    ],
    en_revision_vicerrectoria: [
      "en_formulacion", "en_revision_fries",
      "aprobado", "rechazado"
    ]
  }
};

exports.canTransition = (role, currentStatus, nextStatus) => {
  // 🟦 Administrador puede ir a cualquier estado excepto a los inválidos
  if (role === "administrador") {
    return true;
  }

  // 🟧 FRIES: puede todo MENOS aprobar / rechazar
  if (role === "fries") {
    if (nextStatus === "aprobado" || nextStatus === "rechazado") return false;
    return true; 
  }

  // 🟩 Roles normales → usar matriz de transiciones
  const allowed = transitions[role] || {};
  return allowed[currentStatus]?.includes(nextStatus) || false;
};

exports.validateRequiredFields = validateRequiredFields;
