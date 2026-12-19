import ts from "typescript-eslint";
export default [
  ...ts.configs.recommended,
  { ignores: ["dist/**", "src/api/generated.ts"] },
];
