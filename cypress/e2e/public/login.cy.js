import { loginPage } from '../../support/pages/LoginPage'

// Mocka a resposta de sucesso do login, injetando o e-mail realmente
// digitado no cenário (a fixture guarda apenas o formato/shape da resposta).
// Ver docs/dados-e-integracao.md — toda chamada de API que altera estado é
// mockada, já que a suíte roda contra produção.
function mockLoginSuccess (email) {
  cy.fixture('api/login-success').then(mockResponse => {
    cy.intercept('POST', /\/users\/login(\?.*)?$/, {
      statusCode: 200,
      body: {
        ...mockResponse,
        data: {
          ...mockResponse.data,
          user: { ...mockResponse.data.user, email },
        },
      },
    }).as('loginRequest')
  })
}

describe('Login', () => {
  let credentials

  before(() => {
    cy.fixture('users/credentials').then(fixture => {
      credentials = fixture
    })
  })

  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()

    // Apos o login com sucesso o app redireciona para o feed, que dispara
    // leituras reais com o token mockado; sem os mocks elas respondem 401 e
    // o callApi desloga o usuario, derrubando o teste antes do assert de URL.
    cy.mockFeedReads()
  })

  it('CT-001-login-sucesso-lembrar-me: login com sucesso marcando lembrar-me', () => {
    // Arrange
    mockLoginSuccess(credentials.email)
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.toggleRememberMe()
    loginPage.submit()

    // Assert
    cy.wait('@loginRequest')
    loginPage.assertRedirectedToFeed()
  })

  it('CT-002-login-sucesso-sem-lembrar-me: login com sucesso sem marcar lembrar-me', () => {
    // Arrange
    mockLoginSuccess(credentials.email)
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.submit()

    // Assert
    cy.wait('@loginRequest')
    loginPage.assertRedirectedToFeed()
  })

  it('CT-003-login-falha-campos-vazios: login falha sem preencher nenhum campo', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.submit()

    // Assert
    loginPage.assertEmailFieldHasError()
    loginPage.assertPasswordFieldHasError()
    loginPage.assertStayedOnLogin()
  })

  it('CT-004-login-falha-apenas-email: login falha preenchendo apenas o email', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.fillEmail(credentials.email)
    loginPage.submit()

    // Assert
    loginPage.assertPasswordFieldHasError()
    loginPage.assertStayedOnLogin()
  })

  it('CT-005-login-falha-apenas-senha-lembrar-me: login falha preenchendo apenas a senha com lembrar-me', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.fillPassword(credentials.password)
    loginPage.toggleRememberMe()
    loginPage.submit()

    // Assert
    loginPage.assertEmailFieldHasError()
    loginPage.assertStayedOnLogin()
  })

  it('CT-006-login-sucesso-lembrar-me-mostrar-senha: login com sucesso + lembrar-me + mostrar senha', () => {
    // Arrange
    mockLoginSuccess(credentials.email)
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.togglePasswordVisibility()
    loginPage.toggleRememberMe()
    loginPage.submit()

    // Assert
    loginPage.assertPasswordVisible()
    cy.wait('@loginRequest')
    loginPage.assertRedirectedToFeed()
  })

  it('CT-007-login-sucesso-mostrar-senha: login com sucesso + mostrar senha (sem lembrar-me)', () => {
    // Arrange
    mockLoginSuccess(credentials.email)
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.togglePasswordVisibility()
    loginPage.submit()

    // Assert
    loginPage.assertPasswordVisible()
    cy.wait('@loginRequest')
    loginPage.assertRedirectedToFeed()
  })

  it('CT-008-login-falha-campos-vazios-mostrar-senha: login falha sem campos + mostrar senha', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.togglePasswordVisibility()
    loginPage.submit()

    // Assert
    loginPage.assertPasswordVisible()
    loginPage.assertEmailFieldHasError()
    loginPage.assertPasswordFieldHasError()
    loginPage.assertStayedOnLogin()
  })

  it('CT-009-login-falha-apenas-email-mostrar-senha: login falha preenchendo apenas email + mostrar senha', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.fillEmail(credentials.email)
    loginPage.togglePasswordVisibility()
    loginPage.submit()

    // Assert
    loginPage.assertPasswordVisible()
    loginPage.assertPasswordFieldHasError()
    loginPage.assertStayedOnLogin()
  })

  it('CT-052-login-email-invalido: e-mail em formato inválido bloqueia o envio e exibe snackbar', () => {
    // Arrange
    cy.intercept('POST', /\/users\/login(\?.*)?$/).as('loginRequestSpy')
    loginPage.visit()

    // Act - sem ponto no domínio: passa na validação nativa do input, mas não na regra do app
    loginPage.fillEmail('usuario@dominio')
    loginPage.fillPassword(credentials.password)
    loginPage.submit()

    // Assert
    loginPage.assertEmailFieldHasError()
    loginPage.assertSnackbar('Por favor, insira um email válido')
    loginPage.assertStayedOnLogin()
    cy.get('@loginRequestSpy.all').should('have.length', 0)
  })

  it('CT-053-login-lembrar-me-salva-email: lembrar-me guarda o e-mail no localStorage', () => {
    // Arrange
    mockLoginSuccess(credentials.email)
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.toggleRememberMe()
    loginPage.submit()

    // Assert
    cy.wait('@loginRequest')
    cy.window().then((win) => {
      expect(win.localStorage.getItem('REMEMBERED_EMAIL')).to.eq(credentials.email)
    })
  })

  it('CT-054-login-sem-lembrar-me-nao-salva-email: sem lembrar-me o e-mail não fica no localStorage', () => {
    // Arrange
    mockLoginSuccess(credentials.email)
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.submit()

    // Assert
    cy.wait('@loginRequest')
    cy.window().then((win) => {
      expect(win.localStorage.getItem('REMEMBERED_EMAIL')).to.be.null
    })
  })

  it('CT-055-login-credenciais-invalidas: resposta 401 exibe a mensagem e mantém no login', () => {
    // Arrange
    cy.fixture('api/login-unauthorized').then((fixture) => {
      cy.intercept('POST', /\/users\/login(\?.*)?$/, {
        statusCode: 401,
        body: fixture,
      }).as('loginUnauthorized')
    })
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.submit()

    // Assert
    cy.wait('@loginUnauthorized')
    loginPage.assertSnackbar('Credenciais inválidas')
    loginPage.assertStayedOnLogin()
  })

  it('CT-056-login-erro-logico: HTTP 200 com success falso exibe a mensagem do backend', () => {
    // Arrange
    cy.fixture('api/login-logical-error').then((fixture) => {
      cy.intercept('POST', /\/users\/login(\?.*)?$/, {
        statusCode: 200,
        body: fixture,
      }).as('loginLogicalError')
    })
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.submit()

    // Assert
    cy.wait('@loginLogicalError')
    loginPage.assertSnackbar('Usuário bloqueado')
    loginPage.assertStayedOnLogin()
  })

  it('CT-057-login-email-nao-verificado: e-mail não verificado redireciona para confirmar e-mail', () => {
    // Arrange
    cy.fixture('api/login-unverified').then((fixture) => {
      cy.intercept('POST', /\/users\/login(\?.*)?$/, {
        statusCode: 200,
        body: fixture,
      }).as('loginUnverified')
    })
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.submit()

    // Assert
    cy.wait('@loginUnverified')
    loginPage.assertRedirectedToConfirmEmail()
  })

  it('CT-058-login-esqueci-senha: link esqueci minha senha abre a recuperação de senha', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.clickForgotPassword()

    // Assert
    loginPage.assertOnForgotPassword()
  })

  it('CT-059-login-cadastre-se: link cadastre-se abre a tela de cadastro', () => {
    // Arrange
    loginPage.visit()

    // Act
    loginPage.clickSignupLink()

    // Assert
    loginPage.assertOnSignup()
  })

  it('CT-060-login-ocultar-senha: alternar a visibilidade duas vezes volta a ocultar a senha', () => {
    // Arrange
    loginPage.visit()
    loginPage.fillPassword(credentials.password)

    // Act
    loginPage.togglePasswordVisibility()
    loginPage.togglePasswordVisibility()

    // Assert
    loginPage.assertPasswordHidden()
  })

  it('CT-061-login-envio-em-andamento: botão fica desabilitado enquanto o login está em andamento', () => {
    // Arrange
    cy.fixture('api/login-success').then((fixture) => {
      cy.intercept('POST', /\/users\/login(\?.*)?$/, {
        statusCode: 200,
        delay: 1200,
        body: {
          ...fixture,
          data: {
            ...fixture.data,
            user: { ...fixture.data.user, email: credentials.email },
          },
        },
      }).as('loginSlow')
    })
    loginPage.visit()

    // Act
    loginPage.fillCredentials(credentials)
    loginPage.submit()

    // Assert
    loginPage.assertSubmitDisabled()
    cy.wait('@loginSlow')
    loginPage.assertRedirectedToFeed()
  })
})
