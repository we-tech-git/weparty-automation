import { notFoundPage } from '../../support/pages/NotFoundPage'

// Suíte de testes da página 404 em viewport mobile (WEPARTY-109).
// Verifica responsividade, usabilidade e estabilidade do layout em dispositivo móvel.
// Viewport: 375×812 (iPhone X). Não requer autenticação.
// Ver Test_Scenarios/LOGIN/WEPARTY-109.md para o cenário completo.

describe('Página 404 Mobile (WEPARTY-109)', () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()

    // Configura viewport mobile iPhone X (375×812)
    cy.viewport(375, 812)

    // Captura erros de console para validação de CT-109-6
    cy.window().then(win => {
      win.__consoleErrors = []
      const originalError = win.console.error
      win.console.error = (...args) => {
        win.__consoleErrors.push(args.join(' '))
        originalError.apply(win.console, args)
      }
    })
  })

  it('CT-109-1-not-found-mobile-visible: página 404 é exibida corretamente no viewport mobile', () => {
    // Arrange + Act
    notFoundPage.visit()

    // Assert
    notFoundPage.assertVisible()
  })

  it('CT-109-2-not-found-mobile-no-overflow: nenhum elemento ultrapassa a largura do viewport', () => {
    // Arrange + Act
    notFoundPage.visit()
    notFoundPage.assertVisible()

    // Assert
    notFoundPage.assertNoHorizontalOverflow()
  })

  it('CT-109-3-not-found-mobile-back-button: botão voltar está visível e redireciona ao clicar', () => {
    // Arrange
    notFoundPage.visit()
    notFoundPage.assertVisible()

    // Act
    notFoundPage.assertBackLinkVisible()
    notFoundPage.clickBackLink()

    // Assert — deve sair da rota inexistente
    notFoundPage.assertRedirectedToHome()
  })

  it('CT-109-4-not-found-mobile-legibility: todos os textos têm fonte >= 14px e são legíveis', () => {
    // Arrange + Act
    notFoundPage.visit()
    notFoundPage.assertVisible()

    // Assert
    notFoundPage.assertTextLegible()
  })

  it('CT-109-5-not-found-mobile-landscape: layout não quebra ao rotacionar para landscape (812×375)', () => {
    // Arrange — portrait primeiro
    notFoundPage.visit()
    notFoundPage.assertVisible()
    notFoundPage.assertNoHorizontalOverflow()

    // Act — rotaciona para landscape
    cy.viewport(812, 375)

    // Assert — layout continua válido em landscape
    notFoundPage.assertVisible()
    notFoundPage.assertNoHorizontalOverflow()
    notFoundPage.assertBackLinkVisible()
  })

  it('CT-109-6-not-found-mobile-touch-targets: elementos interativos têm área mínima de toque 44×44px', () => {
    // Arrange + Act
    notFoundPage.visit()
    notFoundPage.assertVisible()

    // Assert
    notFoundPage.assertTouchTargetSize()
    notFoundPage.assertNoConsoleErrors()
  })
})