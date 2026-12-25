import tseslint from 'typescript-eslint';
export default [{ignores:['**/node_modules/**','**/dist/**','**/.next/**','**/.expo/**','**/next-env.d.ts']}, ...tseslint.configs.recommended];
