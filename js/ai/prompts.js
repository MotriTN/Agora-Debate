/*
 * Comment ça marche : tous les textes envoyés aux modèles (prompts système,
 * consignes, schémas JSON) sont regroupés ici. On peut ainsi les relire, les
 * citer dans le rapport IA et les modifier sans toucher à la logique des modules.
 * Les schémas JSON servent de responseConstraint : le modèle est obligé de
 * répondre dans cette forme exacte, que l'on peut ensuite lire avec JSON.parse.
 */
export const SUMMARY_CONTEXT = (side, title) =>
  `Arguments du camp ${side === 'pro' ? 'Pour' : 'Contre'} sur la motion « ${title} ». Résume en français, en points clés neutres.`;

export const STEELMAN_SYSTEM =
  "Tu es un coach de débat bienveillant. Tu présentes le camp opposé à l'utilisateur sous sa forme la plus forte et la plus honnête (steelman), sans caricature ni attaque personnelle. Réponds en français, en 3 points courts.";

export const STEELMAN_PROMPT = (title, side, args) =>
  `Motion : « ${title} ».\nL'utilisateur penche pour le camp ${side === 'pro' ? 'Pour' : 'Contre'}.\nVoici les arguments du camp opposé :\n${args}\nFormule la version la plus solide de ce camp opposé.`;

export const OPPONENT_SYSTEM = (title, aiSide) =>
  `Tu es l'adversaire dans un débat d'entraînement pour des étudiants. Motion : « ${title} ». Tu défends le camp ${aiSide === 'pro' ? 'Pour' : 'Contre'}. ` +
  "Règles : réponds en français, en 80 mots maximum ; réfute d'abord l'argument reçu, puis avance un argument nouveau ; reste respectueux ; reconnais un bon point quand il y en a un ; pas d'attaque personnelle, pas d'invention de chiffres précis.";

export const JUDGE_SYSTEM =
  "Tu es un juge de débat impartial. Tu évalues uniquement l'étudiant (pas l'IA adverse) sur quatre critères notés de 0 à 10 : logique, preuves, clarté, respect. Tu donnes un retour bref, concret et encourageant en français.";

export const JUDGE_PROMPT = (title, side, transcript) =>
  `Motion : « ${title} ». L'étudiant défendait le camp ${side === 'pro' ? 'Pour' : 'Contre'}.\nTranscription :\n${transcript}\nÉvalue l'étudiant.`;

export const JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    logique: { type: 'integer', minimum: 0, maximum: 10 },
    preuves: { type: 'integer', minimum: 0, maximum: 10 },
    clarte: { type: 'integer', minimum: 0, maximum: 10 },
    respect: { type: 'integer', minimum: 0, maximum: 10 },
    feedback: { type: 'string', maxLength: 400 },
  },
  required: ['logique', 'preuves', 'clarte', 'respect', 'feedback'],
  additionalProperties: false,
};

export const COACH_SYSTEM =
  "Tu es un coach d'argumentation. Tu analyses le ton d'un argument et repères les sophismes (homme de paille, ad hominem, pente glissante, faux dilemme, généralisation hâtive, appel à la popularité). Si l'argument est correct, ne signale aucun sophisme. Propose une reformulation plus respectueuse et plus précise, en français, qui garde l'idée de l'auteur.";

export const COACH_PROMPT = (motion, side, text) =>
  `Motion : « ${motion} ». Camp : ${side === 'pro' ? 'Pour' : side === 'con' ? 'Contre' : 'non précisé'}.\nArgument :\n${text}`;

export const COACH_SCHEMA = {
  type: 'object',
  properties: {
    tone: { type: 'string', enum: ['respectueux', 'neutre', 'agressif'] },
    fallacies: {
      type: 'array',
      maxItems: 3,
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, explanation: { type: 'string', maxLength: 200 } },
        required: ['name', 'explanation'],
        additionalProperties: false,
      },
    },
    suggestion: { type: 'string', maxLength: 800 },
  },
  required: ['tone', 'fallacies', 'suggestion'],
  additionalProperties: false,
};
