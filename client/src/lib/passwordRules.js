// Mirrors the server-side rules in server/src/middleware/validators.js
// `key`: the rule's text in client/src/i18n/messages.
export const PASSWORD_RULES = [
  { key: "password.length", test: (p) => p.length >= 8 },
  { key: "password.letter", test: (p) => /[a-zA-Z]/.test(p) },
  { key: "password.number", test: (p) => /\d/.test(p) },
];

export const meetsPasswordRules = (password) => PASSWORD_RULES.every((rule) => rule.test(password));
