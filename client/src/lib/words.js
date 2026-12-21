// Words are stored and graded as the curriculum writes them, often in
// lowercase ("el hombre", "¿cómo estás?"). On screen every word starts with a
// capital: the first letter, after any opening punctuation such as ¿ or ¡.
// Only what is shown changes; answers sent to the server keep the original.
export const capitalize = (text) =>
  typeof text === "string" ? text.replace(/\p{L}/u, (letter) => letter.toUpperCase()) : text;
