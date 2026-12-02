// Login sem a tela, com ticket. Usado pelos dois comandos abaixo.
const loginComTicket = () => {
  cy.visit('/sign-in') // página pública que carrega o Clerk
  cy.task('criarSignInToken', null, { log: false }).then((ticket) => {
    cy.clerkSignIn({ strategy: 'ticket', ticket })
  })
  cy.window().its('Clerk.user.id').should('match', /^user_/)
}

// Login guardado pelo cy.session: para os testes de lançamentos, metas, jornadas...
Cypress.Commands.add('login', () => {
  cy.session('usuario-de-testes', loginComTicket, {
    validate() {
      // Confere se a sessão restaurada ainda vale; se falhar, o Cypress refaz o login
      cy.visit('/sign-in')
      cy.window().its('Clerk.user.id').should('match', /^user_/)
    },
    cacheAcrossSpecs: true,
  })
})

// Login descartável, fora do cy.session: para testes que encerram a sessão (logout)
Cypress.Commands.add('loginSemSessao', loginComTicket)