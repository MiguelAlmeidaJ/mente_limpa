# Mente Limpa

Aplicação web responsiva, mobile-first. Não há aplicativo nativo.

## Desenvolvimento

Requisitos: Node.js 22, pnpm 10.12.4 e Docker Compose. Instale o pnpm uma única vez com `npm install -g pnpm@10.12.4`.

```sh
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Altere POSTGRES_PASSWORD e DATABASE_URL de forma consistente. Gere um JWT_SECRET exclusivo com pelo menos 32 caracteres (por exemplo, openssl rand -hex 32).

```sh
docker compose up -d
pnpm install
pnpm db:generate
pnpm db:deploy
pnpm dev
```

Web: http://localhost:3000
API: http://localhost:3001/api/v1

Para testar em celular na mesma rede, acesse o endereço IP do computador na porta 3000. O navegador acessa a API por meio do Next.js.

Para atualizar dependências use `pnpm install`. Versione `pnpm-lock.yaml` após a primeira instalação bem-sucedida. Não utilize npm install no projeto. Para desenvolvimento de novas migrações use `pnpm db:migrate`.

## Arquitetura

- apps/web: Next.js, Sass, React Icons; cookie HttpOnly e interface responsiva.
- apps/api: NestJS, Prisma, PostgreSQL, Redis, Zod, DTOs, guards, Argon2id e JWT.
- compose.yaml: PostgreSQL e Redis locais.
- ecosystem.config.cjs: processos PM2.

## Produção

Configure HTTPS, segredos exclusivos, banco e Redis protegidos e variáveis de ambiente. Execute as migrações versionadas com prisma migrate deploy antes de iniciar o PM2. A autenticação utiliza access token de 15 minutos e refresh rotativo com validade máxima de sete dias no Redis. Sessões antigas exigem novo login. Recuperação de senha e verificação de e-mail ainda não estão implementadas. Configure WEB_ORIGIN no ambiente web se houver proxy reverso. Não disponibilize a aplicação publicamente antes de validar segurança e testes.

## Git

Desenvolvimento em develop. Main reservada para releases.

## Status

Base inicial ainda requer instalação, geração de lockfile, build, testes de integração e revisão de segurança. Módulos de tarefas, agenda, grupos e pensamentos são marcadores visuais.

## E-mails locais

Execute `docker compose up -d` e abra http://localhost:8025. SMTP local: 127.0.0.1:1025. Configure SMTP_HOST, SMTP_PORT, SMTP_FROM, SMTP_SECURE, SMTP_USER e SMTP_PASSWORD no ambiente de produção. Confirme WEB_ORIGIN antes de enviar links reais. A confirmação de e-mail é informativa nesta fase, não bloqueia login. A migração account_security invalida sessões anteriores; faça login novamente.
