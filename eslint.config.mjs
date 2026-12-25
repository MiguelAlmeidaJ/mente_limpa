import tseslint from 'typescript-eslint';
export default [{ignores:['**/node_modules/**','**/dist/**','**/.next/**','**/.expo/**']}, ...tseslint.configs.recommended];
