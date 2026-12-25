# Fase 2 — Consolidação

Escopo exclusivamente web responsivo.

- [x] Separar módulo de autenticação, guard, controller, serviço e sessões.
- [x] Versionar migração inicial PostgreSQL.
- [x] Criar teste de integração da autenticação e pipeline CI.
- [x] Migrar workspaces, scripts e CI para pnpm.
- [ ] Validar CI e versionar pnpm-lock.yaml.
- [x] Implementar recuperação, confirmação, alteração de senha e SMTP/Mailpit.
- [ ] Validar entrega de e-mails e fluxos de segurança.
- [x] Implementar refresh token rotativo, revogação e renovação no navegador.
- [ ] Validar concorrência entre abas, expiração e integração da nova sessão.
- [x] Implementar shell responsivo, navegação e tokens Sass.
- [ ] Validar interface em dispositivos e executar testes de acessibilidade.
- [x] Corrigir lint de arquivo gerado pelo Next.js.

A aprovação da fase depende de build, lint, testes e revisão de segurança. Não promover para main antes disso.

Correção: validar token de redefinição antes de mostrar formulário; consumo continua transacional. Testes de regressão pendentes de execução.
