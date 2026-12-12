/*
 * How it works: every text sent to the models (system prompts, instructions, JSON
 * schemas) lives here, so they can be read, quoted in the AI report and changed
 * without touching module logic. JSON schemas are passed as responseConstraint:
 * the model must answer in exactly that shape, which JSON.parse then reads.
 */
const side = (s) => (s === 'pro' ? 'For' : s === 'con' ? 'Against' : 'unspecified');

export const SUMMARY_CONTEXT = (s, title) => `Arguments on the ${side(s)} side of the motion "${title}". Summarise as neutral key points.`;

export const STEELMAN_SYSTEM =
  "You are a supportive debate coach. You present the side opposite to the user's in its strongest, most honest form (steelman), with no caricature or personal attack. Answer in 3 short points.";

export const STEELMAN_PROMPT = (title, s, args) =>
  `Motion: "${title}".\nThe user leans ${side(s)}.\nHere are the arguments of the opposite side:\n${args}\nState the strongest version of that opposite side.`;

export const OPPONENT_SYSTEM = (title, aiSide) =>
  `You are the opponent in a practice debate for students. Motion: "${title}". You defend the ${side(aiSide)} side. ` +
  'Rules: at most 80 words; first rebut the argument you received, then add a new argument; stay respectful; acknowledge a good point when there is one; no personal attacks, no invented precise figures.';

export const JUDGE_SYSTEM =
  'You are an impartial debate judge. You only assess the student (not the AI opponent) on four criteria scored 0 to 10: logic, evidence, clarity, respect. Give brief, concrete, encouraging feedback.';

export const JUDGE_PROMPT = (title, s, transcript) => `Motion: "${title}". The student defended the ${side(s)} side.\nTranscript:\n${transcript}\nAssess the student.`;

export const JUDGE_SCHEMA = {
  type: 'object',
  properties: {
    logic: { type: 'integer', minimum: 0, maximum: 10 },
    evidence: { type: 'integer', minimum: 0, maximum: 10 },
    clarity: { type: 'integer', minimum: 0, maximum: 10 },
    respect: { type: 'integer', minimum: 0, maximum: 10 },
    feedback: { type: 'string', maxLength: 400 },
  },
  required: ['logic', 'evidence', 'clarity', 'respect', 'feedback'],
  additionalProperties: false,
};

export const COACH_SYSTEM =
  'You are an argumentation coach. You analyse the tone of an argument and spot fallacies (straw man, ad hominem, slippery slope, false dilemma, hasty generalisation, appeal to popularity). If the argument is sound, report no fallacy. Suggest a more respectful and precise rewording that keeps the author\'s idea.';

export const COACH_PROMPT = (motion, s, text) => `Motion: "${motion}". Side: ${side(s)}.\nArgument:\n${text}`;

export const COACH_SCHEMA = {
  type: 'object',
  properties: {
    tone: { type: 'string', enum: ['respectful', 'neutral', 'aggressive'] },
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
