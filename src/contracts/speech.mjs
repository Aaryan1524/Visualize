// A lesson is recorded sentence by sentence. The page plays a sentence only
// when it matches the words on screen, so the voice can never say something else.
export const sentences = text => String(text ?? "").replace(/\s+/g, " ").trim()
  .split(/(?<=[.?!][”"')]?)\s+(?=[A-Z0-9“"'(])/).filter(Boolean);

// Links and their question, or the rows and verdict of a comparison, in the order they are said.
export const chainWords = (question, links) => [question, ...links];
// What the guide says after an answer: the learner's own mistake, then the reason.
export const answerWords = (choice, index) => [choice.whyNot?.[index], choice.explanation].filter(Boolean).join(" ");
