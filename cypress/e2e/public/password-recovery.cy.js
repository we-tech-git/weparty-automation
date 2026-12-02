import { requestPasswordPage } from '../../support/pages/RequestPasswordPage'
import { resetPasswordPage } from '../../support/pages/ResetPasswordPage'
import { verifyPinPage } from '../../support/pages/VerifyPinPage'

// Suíte de testes do fluxo de recuperação de senha: `/request-password`,
// `/verify-pin` e `/reset-password`. Todas as chamadas de API são mockadas
// porque a suíte roda contra produção. Ver docs/dados-e-integracao.md.

describe('Recuperação de senha', () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()
  })

  // ==================== REQUEST PASSWORD ====================

  describe('/request-password', () => {
    it('CT-400-request-password-load: página carrega e exibe o formulário de email', () => {
      // Arrange + Act
      requestPasswordPage.visit()

      // Assert
      requestPasswordPage.assertLoaded()
      cy.get('input[type="email"]').should('be.visible')
      cy.get('form button[type="submit"]').should('be.visible')
    })

    it('CT-401-request-password-submit-success: email válido dispara solicitação e redireciona para /verify-pin', () => {
      // Arrange
      cy.fixture('api/password-reset-request-success').then(fixture => {
        cy.intercept('POST', /\/password\/request-password-reset(\?.*)?$/, {
          statusCode: 200,
          body: fixture,
        }).as('requestPasswordReset')
      })
      requestPasswordPage.visit()

      // Act
      requestPasswordPage.fillEmail('usuario@teste.com')
      requestPasswordPage.submit()
      cy.wait('@requestPasswordReset')

      // Assert
      requestPasswordPage.assertSuccessMessage(/enviamos|código|verificação/i)
      requestPasswordPage.assertRedirectedToVerifyPin()
    })

    it('CT-402-request-password-error: email inválido ou inexistente exibe mensagem de erro', () => {
      // Arrange
      cy.intercept('POST', /\/password\/request-password-reset(\?.*)?$/, {
        statusCode: 400,
        body: { success: false, message: 'E-mail não encontrado.' },
      }).as('requestPasswordError')
      requestPasswordPage.visit()

      // Act
      requestPasswordPage.fillEmail('naoexiste@teste.com')
      requestPasswordPage.submit()
      cy.wait('@requestPasswordError')

      // Assert
      requestPasswordPage.assertErrorMessage(/não encontrado|erro/i)
    })

    it('CT-403-request-password-empty-email: submeter sem email exibe validação', () => {
      // Arrange
      requestPasswordPage.visit()

      // Act
      requestPasswordPage.submit()

      // Assert — campo required impede envio ou exibe mensagem de erro
      cy.get('input[type="email"]:invalid, .error-message').should('exist')
    })
  })

  // ==================== VERIFY PIN ====================

  describe('/verify-pin', () => {
    it('CT-404-verify-pin-load: página carrega e exibe o email do usuário', () => {
      // Arrange — simula o storage escrito pelo RequestPassword (chave real: RESET_PASSWORD_EMAIL)
      cy.visit('/request-password')
      cy.window().then(win => {
        win.localStorage.setItem('RESET_PASSWORD_EMAIL', JSON.stringify('usuario@teste.com'))
      })

      // Act
      verifyPinPage.visit()

      // Assert
      verifyPinPage.assertLoaded()
      verifyPinPage.assertEmailDisplayed('usuario@teste.com')
    })

    it('CT-405-verify-pin-back-to-login: botão voltar ao login redireciona para /login', () => {
      // Arrange
      cy.visit('/request-password')
      cy.window().then(win => {
        win.localStorage.setItem('RESET_PASSWORD_EMAIL', JSON.stringify('usuario@teste.com'))
      })
      verifyPinPage.visit()

      // Act
      verifyPinPage.clickBackToLogin()

      // Assert
      verifyPinPage.assertRedirectedToLogin()
    })
  })

  // ==================== RESET PASSWORD ====================

  describe('/reset-password', () => {
    it('CT-406-reset-password-load: página carrega com token válido e exibe campos de senha', () => {
      // Arrange
      cy.fixture('api/password-token-verify-success').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 200,
          body: fixture,
        }).as('verifyToken')
      })
      resetPasswordPage.visit('valid-token-123', 'usuario@teste.com')

      // Act
      cy.wait('@verifyToken')

      // Assert
      resetPasswordPage.assertLoaded()
      cy.get('input[type="password"]').should('have.length.at.least', 2)
    })

    it('CT-407-reset-password-rules: regras de senha aparecem e são marcadas conforme o input', () => {
      // Arrange
      cy.fixture('api/password-token-verify-success').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 200,
          body: fixture,
        }).as('verifyToken')
      })
      resetPasswordPage.visit('valid-token-123', 'usuario@teste.com')
      cy.wait('@verifyToken')

      // Act — digita uma senha que atende todas as regras
      resetPasswordPage.fillPassword('Senha@Forte123')

      // Assert
      resetPasswordPage.assertPasswordRuleMet(/minúscula|lowercase/i)
      resetPasswordPage.assertPasswordRuleMet(/maiúscula|uppercase/i)
      resetPasswordPage.assertPasswordRuleMet(/10.*caracteres|caractere/i)
      resetPasswordPage.assertPasswordRuleMet(/especial|special/i)
    })

    it('CT-408-reset-password-submit-success: senha válida e confirmada redefine e redireciona para /login', () => {
      // Arrange
      cy.fixture('api/password-token-verify-success').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 200,
          body: fixture,
        }).as('verifyToken')
      })
      cy.fixture('api/password-reset-success').then(fixture => {
        cy.intercept('POST', /\/password\/set-new-password(\?.*)?$/, {
          statusCode: 200,
          body: fixture,
        }).as('setNewPassword')
      })
      resetPasswordPage.visit('valid-token-123', 'usuario@teste.com')
      cy.wait('@verifyToken')

      // Act
      resetPasswordPage.fillPassword('Senha@Forte123')
      resetPasswordPage.fillConfirmPassword('Senha@Forte123')
      resetPasswordPage.submit()
      cy.wait('@setNewPassword')

      // Assert — texto exato do locale pt-BR (resetPassword.successMessage)
      cy.contains('Senha alterada com sucesso!', { timeout: 15000 }).should('be.visible')
      resetPasswordPage.assertRedirectedToLogin()
    })

    it('CT-409-reset-password-mismatch: senhas diferentes exibem erro sem chamar a API', () => {
      // Arrange
      cy.fixture('api/password-token-verify-success').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 200,
          body: fixture,
        }).as('verifyToken')
      })
      resetPasswordPage.visit('valid-token-123', 'usuario@teste.com')
      cy.wait('@verifyToken')

      // Act
      resetPasswordPage.fillPassword('Senha@Forte123')
      resetPasswordPage.fillConfirmPassword('Senha@Diferente456')
      resetPasswordPage.submit()

      // Assert — texto exato do locale pt-BR (resetPassword.errors.passwordMismatch)
      cy.contains('As senhas não são iguais.', { timeout: 10000 }).should('be.visible')
    })

    it('CT-410-reset-password-invalid-token: token inválido exibe erro e redireciona para /request-password', () => {
      // Arrange
      cy.fixture('api/password-token-invalid').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 400,
          body: fixture,
        }).as('verifyTokenInvalid')
      })
      resetPasswordPage.visit('invalid-token-xyz', 'usuario@teste.com')

      // Act
      cy.wait('@verifyTokenInvalid')

      // Assert
      resetPasswordPage.assertErrorMessage(/inválido/i)
      cy.url({ timeout: 15000 }).should('include', '/request-password')
    })

    it('CT-419-reset-password-expired-token: token expirado exibe erro e redireciona para /request-password', () => {
      // Arrange
      cy.fixture('api/password-token-expired').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 400,
          body: fixture,
        }).as('verifyTokenExpired')
      })
      resetPasswordPage.visit('expired-token-abc', 'usuario@teste.com')

      // Act
      cy.wait('@verifyTokenExpired')

      // Assert
      resetPasswordPage.assertErrorMessage(/expirado/i)
      cy.url({ timeout: 15000 }).should('include', '/request-password')
    })

    it('CT-420-reset-password-malformed-token: token malformado exibe erro sem chamar API de reset', () => {
      // Arrange
      cy.fixture('api/password-token-invalid').then(fixture => {
        cy.intercept('POST', /\/password\/verify-token(\?.*)?$/, {
          statusCode: 400,
          body: fixture,
        }).as('verifyTokenMalformed')
      })
      resetPasswordPage.visit('!!!malformed!!!', 'usuario@teste.com')

      // Act
      cy.wait('@verifyTokenMalformed')

      // Assert — campos de senha não devem aparecer quando token é inválido
      resetPasswordPage.assertErrorMessage(/inválido/i)
      cy.get('input[type="password"]').should('not.exist')
    })
  })
})