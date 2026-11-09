import { congratulationsPage } from '../../support/pages/CongratulationsPage'

// Suíte de testes da página de confirmação de cadastro (`/congratulations`).
// Tela final do fluxo de onboarding que exibe confetti e botão para continuar ao feed.
// Ver docs/dados-e-integracao.md.

describe('Página de Congratulations', () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()
  })

  it('CT-411-congratulations-load: página carrega com título e botão de continuar', () => {
    // Arrange + Act
    congratulationsPage.visit()

    // Assert
    congratulationsPage.assertLoaded()
    congratulationsPage.assertContinueButtonVisible()
  })

  it('CT-412-congratulations-continue: botão continuar redireciona para /explore (visitante) ou /feed (logado)', () => {
    // Arrange — sem login, o app redireciona para /explore em vez de /feed
    congratulationsPage.visit()

    // Act
    congratulationsPage.clickContinue()

    // Assert — aceita /feed (logado) ou /explore (visitante)
    cy.url({ timeout: 15000 }).should('match', /\/(feed|explore)$/)
  })

  it('CT-413-congratulations-confetti: canvas de confetti é renderizado ao carregar', () => {
    // Arrange + Act
    congratulationsPage.visit()

    // Assert — o canvas-confetti cria um elemento canvas no body
    cy.get('canvas', { timeout: 5000 }).should('exist')
  })
})