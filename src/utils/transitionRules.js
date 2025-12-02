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
    en_formulacion: ["en_revision_director"],
  },
  director_programa: {
    en_revision_director: ["en_revision_decano", "en_formulacion"],
  },
  decano: {
    en_revision_decano: ["en_revision_fries", "en_formulacion"],
  },
  fries: {
    en_revision_fries: ["en_revision_vicerrectoria", "en_formulacion"],
  },
  vicerrectoria: {
    en_revision_vicerrectoria: ["aprobado", "rechazado", "en_formulacion"],
  },
};

exports.canTransition = (role, currentStatus, nextStatus) => {
  const allowed = transitions[role] || {};
  return allowed[currentStatus]?.includes(nextStatus) || false;
};

exports.validateRequiredFields = validateRequiredFields;
