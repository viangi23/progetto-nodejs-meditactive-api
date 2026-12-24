import js from '@eslint/js';
import globals from 'globals';

export default [
  { linterOptions: { reportUnusedDisableDirectives: 'error' } }, // niente commenti "eslint-disable" inutili
  js.configs.recommended,
  {
    languageOptions: { globals: globals.node },
    rules: {
      // Un nome che inizia con "_" dice "ricevuto ma non usato" (es. _req nei middleware di Express).
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
