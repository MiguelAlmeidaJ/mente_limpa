# Consolidação 0.8 — primeira entrega

Menu de conta com logout direto, identidade, configurações, perfil social e tema. Fechamento externo e Escape; atalhos Ctrl/Cmd+K em diálogo nativo. Navegação preservada na URL (view), painel inicial com dados reais e criação direta de tarefas/compromissos. Ordenação e filtro de atrasadas em tarefas. Logout serializado com refresh via Web Locks quando disponível, aviso entre abas e bloqueio de clique duplicado. Favicon e noindex para workspace privado. Sem novas dependências ou migrações.

Validação pendente: compilação, navegador real, acessibilidade por teclado, logout concorrente sem Web Locks, telas pequenas. Contadores usam a listagem de tarefas existente (500), agenda de hoje usa limite da API. Atalhos buscam ações, não conteúdo. Próximas entregas: paginação, moderação, confirmações consistentes, testes E2E, auditoria de segurança e produção.
