# Mente Limpa

Aplicação web responsiva, mobile-first. Não há aplicativo nativo.

## Desenvolvimento

Requisitos: Node.js 22, npm e Docker Compose.

```sh
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Altere POSTGRES_PASSWORD e DATABASE_URL de forma consistente. Gere um JWT_SECRET exclusivo com pelo menos 32 caracteres (por exemplo, openssl rand -hex 32).

```sh
docker compose up -d
npm install
npm run db:migrate -w @mente/api -- --name init
npm run dev
```

Web: http://localhost:3000
API: http://localhost:3001/api/v1

Para testar em celular na mesma rede, acesse o endereço IP do computador na porta 3000. O navegador acessa a API por meio do Next.js.

## Arquitetura

- apps/web: Next.js, Sass, React Icons; cookie HttpOnly e interface responsiva.
- apps/api: NestJS, Prisma, PostgreSQL, Redis, Zod, DTOs, guards, Argon2id e JWT.
- compose.yaml: PostgreSQL e Redis locais.
- ecosystem.config.cjs: processos PM2.

## Produção

Configure HTTPS, segredos exclusivos, banco e Redis protegidos e variáveis de ambiente. Execute as migrações versionadas com prisma migrate deploy antes de iniciar o PM2. A configuração inicial de autenticação possui sessões de uma hora; não inclui recuperação de senha, verificação de e-mail ou renovação de sessão. Não disponibilize a aplicação publicamente antes de validar segurança e testes.

## Git

Desenvolvimento em develop. Main reservada para releases.

## Status

Base inicial ainda requer instalação, geração de lockfile, build, testes de integração e revisão de segurança. Módulos de tarefas, agenda, grupos e pensamentos são marcadores visuais.
