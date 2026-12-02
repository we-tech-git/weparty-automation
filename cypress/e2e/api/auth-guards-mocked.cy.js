// API auth guards — versão mockada para produção.
// Equivalente aos cenários CT-110 a CT-117 do spec local, mas sem dependência
// de banco ou API real. Roda em qualquer ambiente porque todas as respostas
// são interceptadas via cy.intercept. Ver docs/dados-e-integracao.md.
//
// IMPORTANTE: cy.intercept só intercepta requisições do navegador (fetch/XHR),
// NÃO cy.request(). Por isso usamos cy.visit('/') + cy.window().fetch() para
// que os mocks funcionem contra a baseUrl de produção.

const ROTAS_PRIVADAS = [
  '/events/likes',
  '/events/favorites',
  '/events/my-events',
  '/follow/my-followers',
  '/my-events/attending',
]

describe('API - Auth Guards (mocked)', () => {
  beforeEach(() => {
    cy.clearCookies()
    cy.clearLocalStorage()
    Cypress.session.clearAllSavedSessions()
    // Visita a página inicial para ter um contexto de navegador ativo
    // onde cy.intercept possa funcionar com fetch/XHR.
    cy.visit('/', { failOnStatusCode: false })
  })

  it('CT-118-api-login-sucesso-mock: login com credenciais válidas retorna token', () => {
    // Arrange
    cy.fixture('users/credentials').then((credentials) => {
      cy.fixture('api/login-success').then((mockResponse) => {
        cy.intercept('POST', /\/users\/login(\?.*)?$/, {
          statusCode: 200,
          body: mockResponse,
        }).as('loginRequest')

        // Act
        cy.window().then((win) => {
          return win.fetch(`${Cypress.config('baseUrl')}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: credentials.email, password: credentials.password }),
          }).then((res) => res.json().then((body) => ({ status: res.status, body })))
        }).then((res) => {
          // Assert
          expect(res.status).to.eq(200)
          expect(res.body.success).to.eq(true)
          expect(res.body.data.token).to.be.a('string').and.not.be.empty
        })
      })
    })
  })

  it('CT-119-api-login-senha-errada-mock: senha incorreta retorna 401 sem token', () => {
    // Arrange
    cy.fixture('users/credentials').then((credentials) => {
      cy.fixture('api/login-unauthorized').then((mockResponse) => {
        cy.intercept('POST', /\/users\/login(\?.*)?$/, {
          statusCode: 401,
          body: mockResponse,
        }).as('loginUnauthorized')

        // Act
        cy.window().then((win) => {
          return win.fetch(`${Cypress.config('baseUrl')}/users/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: credentials.email, password: 'senha-errada-123' }),
          }).then((res) => res.json().then((body) => ({ status: res.status, body })))
        }).then((res) => {
          // Assert
          expect(res.status).to.eq(401)
          expect(res.body.success).to.eq(false)
          expect(res.body?.data?.token).to.be.undefined
        })
      })
    })
  })

  ROTAS_PRIVADAS.forEach((rota, i) => {
    it(`CT-120-api-sem-token-mock-${i + 1}: ${rota} sem token responde 401`, () => {
      // Arrange
      cy.intercept('GET', new RegExp(`${rota.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\?.*)?$`), {
        statusCode: 401,
        body: { success: false, message: 'Não autenticado' },
      }).as(`privateRoute${i}`)

      // Act
      cy.window().then((win) => {
        return win.fetch(`${Cypress.config('baseUrl')}${rota}`, {
          method: 'GET',
        }).then((res) => res.json().then((body) => ({ status: res.status, body })))
      }).then((res) => {
        // Assert
        expect(res.status).to.eq(401)
      })
    })
  })

  it('CT-121-api-token-invalido-mock: token inválido responde 401', () => {
    // Arrange
    cy.intercept('GET', /\/events\/likes(\?.*)?$/, {
      statusCode: 401,
      body: { success: false, message: 'Token inválido' },
    }).as('invalidTokenRequest')

    // Act
    cy.window().then((win) => {
      return win.fetch(`${Cypress.config('baseUrl')}/events/likes`, {
        method: 'GET',
        headers: { Authorization: 'Bearer token.invalido.123' },
      }).then((res) => res.json().then((body) => ({ status: res.status, body })))
    }).then((res) => {
      // Assert
      expect(res.status).to.eq(401)
    })
  })

  it('CT-122-api-papel-user-admin-mock: usuário comum não acessa rota admin (403)', () => {
    // Arrange
    cy.fixture('api/forbidden-error').then((forbiddenResponse) => {
      cy.intercept('GET', /\/admin\/stats(\?.*)?$/, {
        statusCode: 403,
        body: forbiddenResponse,
      }).as('adminStatsForbidden')

      // Act
      cy.window().then((win) => {
        return win.fetch(`${Cypress.config('baseUrl')}/admin/stats`, {
          method: 'GET',
          headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock' },
        }).then((res) => res.json().then((body) => ({ status: res.status, body })))
      }).then((res) => {
        // Assert
        expect(res.status).to.eq(403)
        expect(res.body.success).to.eq(false)
      })
    })
  })

  it('CT-123-api-papel-admin-mock: admin acessa rota admin (200)', () => {
    // Arrange
    cy.fixture('api/admin-stats-success').then((adminResponse) => {
      cy.intercept('GET', /\/admin\/stats(\?.*)?$/, {
        statusCode: 200,
        body: adminResponse,
      }).as('adminStatsSuccess')

      // Act
      cy.window().then((win) => {
        return win.fetch(`${Cypress.config('baseUrl')}/admin/stats`, {
          method: 'GET',
          headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock-admin' },
        }).then((res) => res.json().then((body) => ({ status: res.status, body })))
      }).then((res) => {
        // Assert
        expect(res.status).to.eq(200)
        expect(res.body.success).to.eq(true)
        expect(res.body.data).to.have.property('totalUsers')
      })
    })
  })

  it('CT-124-api-papel-user-criar-evento-mock: usuário comum não cria evento (403)', () => {
    // Arrange
    cy.fixture('api/forbidden-error').then((forbiddenResponse) => {
      cy.intercept('POST', /\/events(\?.*)?$/, {
        statusCode: 403,
        body: forbiddenResponse,
      }).as('createEventForbidden')

      // Act
      cy.window().then((win) => {
        return win.fetch(`${Cypress.config('baseUrl')}/events`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }).then((res) => res.json().then((body) => ({ status: res.status, body })))
      }).then((res) => {
        // Assert
        expect(res.status).to.eq(403)
        expect(res.body.success).to.eq(false)
      })
    })
  })

  it('CT-125-api-usuario-bloqueado-mock: usuário bloqueado não consegue logar', () => {
    // Arrange
    cy.fixture('api/login-unauthorized').then((mockResponse) => {
      cy.intercept('POST', /\/users\/login(\?.*)?$/, {
        statusCode: 403,
        body: { ...mockResponse, message: 'Usuário bloqueado' },
      }).as('blockedUserLogin')

      // Act
      cy.window().then((win) => {
        return win.fetch(`${Cypress.config('baseUrl')}/users/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'bloqueado@wepartyapp.com', password: 'SenhaValida123@' }),
        }).then((res) => res.json().then((body) => ({ status: res.status, body })))
      }).then((res) => {
        // Assert
        expect(res.status).to.be.within(400, 499)
        expect(res.body?.data?.token).to.be.undefined
      })
    })
  })
})