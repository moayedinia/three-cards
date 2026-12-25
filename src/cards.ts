// The words sent to the visitor's model, and the reader that turns its streamed answer into cards.
// The answer is labelled lines rather than JSON, so a card can be drawn while it is still being written.

export interface StoryCard {
  title: string;
  hook: string;
  twist: string;
}

export const MAX_IDEA = 280;
const DEAL = 'Deal three cards for this idea: ';
const SCENE = 'Write the opening scene for the card titled: ';

export const SYSTEM = `You help writers find a direction for a story.

When asked to deal three cards, answer with exactly three cards and nothing else, in this form:
Title: up to five words
Hook: one sentence with who wants what, and what stands in the way
Twist: one sentence that changes what the reader believed
Leave an empty line between cards. Keep the English labels. The three directions must differ in genre and in main character.

When asked for an opening scene, write 120 to 160 words of prose that follow the chosen card. Start inside a moment. No heading and no comments.

Write in the language of the visitor's idea. Use no Markdown.`;

export const dealQuestion = (idea: string) => DEAL + idea;
export const sceneQuestion = (card: StoryCard) => SCENE + card.title;
export const isDeal = (question: string) => question.startsWith(DEAL);
export const ideaOf = (question: string) => question.slice(DEAL.length);
export const titleOf = (question: string) => question.slice(SCENE.length);

const LINE = /^[\s*#>\d.)-]*(title|hook|twist)[\s*]*:[\s*]*(.*)$/i;

/** Reads the cards out of an answer that may still be streaming. A field not written yet is empty. */
export function readCards(answer: string): StoryCard[] {
  const cards: StoryCard[] = [];
  let field: keyof StoryCard | null = null;
  for (const line of answer.split('\n')) {
    const found = LINE.exec(line);
    if (found) {
      field = found[1].toLowerCase() as keyof StoryCard;
      if (field === 'title') {
        cards.push({ title: '', hook: '', twist: '' });
      }
    }
    const card = cards.at(-1);
    const text = (found ? found[2] : line).replace(/\*+/g, '').trim();
    if (card && field && text) {
      card[field] = card[field] ? `${card[field]} ${text}` : text;
    }
  }
  return cards.slice(0, 3);
}
