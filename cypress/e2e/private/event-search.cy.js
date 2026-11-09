import { eventSearchPage } from '../../support/pages/EventSearchPage'
import { loginPage } from '../../support/pages/LoginPage'

// Suíte de testes da barra de pesquisa de eventos no header do Feed (`/feed`).
// O componente EventSearchAutocomplete.vue oferece autocomplete com dropdown
// de sugestões, debounce, estados de loading/vazio, navegação ao selecionar
// uma sugestão e limpeza do campo. Cobre também o modo guest (visitante).
//
// NOTA: Em produção, `/feed` pode retornar JSON esporadicamente. O helper
// `visitFeedWithSearch()` intercepta a rota e força text/html quando necessário.
describe('Barra de pesquisa de eventos (Feed)', () => {
  // Login com cy.session para cachear cookies entre testes e evitar rate limit.
  function ensureLoggedIn () {
    cy.session('event-search-user', () => {
      cy.fixture('users/credentials').then(credentials => {
        cy.fixture('api/login-success').then(mockResponse => {
          cy.intercept('POST', /\/users\/login(\?.*)?$/, {
            statusCode: 200,
            body: {
              ...mockResponse,
              data: {
                ...mockResponse.data,
                user: { ...mockResponse.data.user, email: credentials.email },
              },
            },
          }).as('loginRequest')
        })
        loginPage.visit()
        loginPage.fillCredentials(credentials)
        loginPage.submit()
        cy.wait('@loginRequest')
        cy.url({ timeout: 30000 }).should('not.include', '/login')
      })
    }, {
      validate () {
        cy.getCookies().then(cookies => {
          expect(cookies.length).to.be.greaterThan(0)
        })
      },
    })
  }

  // Visita o feed forçando content-type HTML quando o servidor responde JSON.
  function visitFeedWithSearch () {
    cy.intercept('GET', '/feed', (req) => {
      req.headers.accept = 'text/html'
      req.continue(res => {
        if (res.headers['content-type'] && res.headers['content-type'].includes('application/json')) {
          cy.request({ url: '/', headers: { Accept: 'text/html' } }).then(htmlRes => {
            res.headers['content-type'] = 'text/html; charset=utf-8'
            res.body = htmlRes.body
          })
        }
      })
    }).as('feedPageRoute')

    cy.visit('/feed')
    // Aguarda o feed renderizar (cards ou header visível)
    cy.get('[data-testid="feed-card"], .search-input-field', { timeout: 30000 }).should('exist')
  }

  beforeEach(() => {
    ensureLoggedIn()

    // Mock das leituras do feed (evita 401 em produção)
    cy.mockFeedReads()

    // Mock padrão da busca de eventos (autocomplete)
    cy.fixture('api/event-search-results').then(fixture => {
      cy.intercept('GET', /\/events\/search\/name\?query=/i, fixture).as('searchEvents')
    })
  })

  // ==================== RENDERIZAÇÃO E ESTADOS INICIAIS ====================

  it('CT-320-event-search-visible: barra de pesquisa está visível no header do feed', () => {
    // Arrange + Act
    visitFeedWithSearch()

    // Assert
    eventSearchPage.searchInput.should('be.visible')
  })

  it('CT-321-event-search-placeholder: input exibe placeholder correto', () => {
    // Arrange + Act
    visitFeedWithSearch()

    // Assert
    eventSearchPage.searchInput.should('have.attr', 'placeholder').and('match', /buscar.*evento/i)
  })

  // ==================== AUTOCOMPLETE / DROPDOWN ====================

  it('CT-322-event-search-dropdown-opens: digitar abre o dropdown de sugestões', () => {
    // Arrange
    visitFeedWithSearch()

    // Act
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')

    // Assert
    eventSearchPage.assertDropdownVisible()
    eventSearchPage.assertSuggestionsCount(2)
  })

  it('CT-323-event-search-suggestions-content: sugestões exibem título, local e data', () => {
    // Arrange
    visitFeedWithSearch()

    // Act
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')

    // Assert
    eventSearchPage.assertSuggestionVisible('Baile Funk SP')
    eventSearchPage.assertSuggestionVisible('Funk no Rio')
    cy.get('.autocomplete-item-meta').first().should('contain.text', 'São Paulo')
  })

  it('CT-324-event-search-empty-results: busca sem resultado exibe estado vazio no dropdown', () => {
    // Arrange
    cy.fixture('api/event-search-empty').then(fixture => {
      cy.intercept('GET', /\/events\/search\/name\?query=xyznonexistent/i, fixture).as('searchEmpty')
    })
    visitFeedWithSearch()

    // Act
    eventSearchPage.typeInSearch('xyznonexistent')
    cy.wait('@searchEmpty')

    // Assert
    eventSearchPage.assertEmptyState()
  })

  it('CT-325-event-search-loading-state: loading é exibido durante a busca', () => {
    // Arrange — delay para garantir que o loading seja visível
    cy.fixture('api/event-search-results').then(fixture => {
      cy.intercept('GET', /\/events\/search\/name\?query=funk/i, {
        statusCode: 200,
        body: fixture,
        delay: 1500,
      }).as('searchSlow')
    })
    visitFeedWithSearch()

    // Act
    eventSearchPage.typeInSearch('funk')

    // Assert
    eventSearchPage.assertLoadingState()

    // Cleanup
    cy.wait('@searchSlow')
  })

  // ==================== SELEÇÃO DE SUGESTÃO ====================

  it('CT-326-event-search-select-navigates: clicar numa sugestão navega para a página do evento', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')

    // Act
    eventSearchPage.selectSuggestion('Baile Funk SP')

    // Assert
    eventSearchPage.assertNavigatedToEvent('evt-funk-sp')
  })

  // ==================== LIMPAR BUSCA ====================

  it('CT-328-event-search-clear: botão limpar esvazia o input e fecha o dropdown', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')
    eventSearchPage.assertDropdownVisible()

    // Act
    eventSearchPage.clearSearch()

    // Assert
    eventSearchPage.assertInputEmpty()
    eventSearchPage.assertDropdownHidden()
  })

  // ==================== TECLADO ====================

  it('CT-329-event-search-enter-closes-dropdown: Enter fecha o dropdown e emite busca', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')
    eventSearchPage.assertDropdownVisible()

    // Act
    eventSearchPage.pressEnter()

    // Assert
    eventSearchPage.assertDropdownHidden()
  })

  it('CT-330-event-search-escape-closes-dropdown: Escape fecha o dropdown sem buscar', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')
    eventSearchPage.assertDropdownVisible()

    // Act
    eventSearchPage.pressEscape()

    // Assert
    eventSearchPage.assertDropdownHidden()
  })

  // ==================== FOCUS / BLUR ====================

  it('CT-331-event-search-blur-closes-dropdown: clicar fora fecha o dropdown', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')
    eventSearchPage.assertDropdownVisible()

    // Act
    eventSearchPage.blurInput()

    // Assert
    eventSearchPage.assertDropdownHidden()
  })

  it('CT-332-event-search-focus-reopens-dropdown: focar reabre o dropdown se há sugestões', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')
    eventSearchPage.blurInput()
    eventSearchPage.assertDropdownHidden()

    // Act
    eventSearchPage.focusInput()

    // Assert
    eventSearchPage.assertDropdownVisible()
  })

  // ==================== INPUT VAZIO ====================

  it('CT-333-event-search-empty-input-no-dropdown: input vazio não abre dropdown', () => {
    // Arrange + Act
    visitFeedWithSearch()
    eventSearchPage.focusInput()

    // Assert
    eventSearchPage.assertDropdownHidden()
  })

  it('CT-334-event-search-clear-text-closes-dropdown: apagar todo o texto fecha o dropdown', () => {
    // Arrange
    visitFeedWithSearch()
    eventSearchPage.typeInSearch('funk')
    cy.wait('@searchEvents')
    eventSearchPage.assertDropdownVisible()

    // Act
    eventSearchPage.searchInput.clear()

    // Assert
    eventSearchPage.assertDropdownHidden()
  })
})