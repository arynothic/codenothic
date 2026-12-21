import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default [
  { ignores: [".next/**", "src/generated/**", "coverage/**", "playwright-report/**", "next-env.d.ts"] },
  ...next,
  ...typescript,
];
