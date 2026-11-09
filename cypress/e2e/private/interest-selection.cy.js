import { interestSelectionPage } from '../../support/pages/InterestSelectionPage'
import { loginPage } from '../../support/pages/LoginPage'

// Suíte de testes da página de seleção de interesses (`/interest`) — tela de onboarding
// pós-cadastro onde o usuário escolhe seus interesses iniciais. Cobre: carregamento,
// busca, seleção/deseleção de chips, estados (loading/erro/vazio), modal de solicitação
// de novo interesse, navegação (concluir/pular/voltar) e persistência no localStorage.
//
// NOTA: Em produção, `/interest` retorna `application/json` (a API intercepta antes do
// SPA servir o HTML). O helper `visitInterestPage()` intercepta a rota e força o
// content-type `text/html` servindo o index.html do app, permitindo que o Cypress
// monte o DOM e o Vue Router renderize a página client-side.
describe('Página de seleção de interesses (/interest)', () => {
  // Login manual com cy.session para cachear cookies/storage entre testes.
  // Evita o custom command cy.login() cujo assertRedirectedToFeed() falha
  // intermitentemente em produção (rate limit após múltiplos logins rápidos).
  function ensureLoggedIn () {
    cy.session('interest-selection-user', () => {
      cy.fixture('users/credentials').then(credentials => {
        cy.fixture('api/login-success').then(mockResponse => {
          cy.intercept('POST', /\/users\/login(\?.*)?$/, {
            statusCode: 200,
            body: { ...mockResponse, data: { ...mockResponse.data, user: { ...mockResponse.data.user, email: credentials.email } } },
          }).as('loginRequest')
        })
        loginPage.visit()
        loginPage.fillCredentials(credentials)
        loginPage.submit()
        cy.wait('@loginRequest')
        // Aguarda qualquer redirecionamento pós-login sem exigir /feed especificamente
        cy.url({ timeout: 30000 }).should('not.include', '/login')
      })
    }, {
      validate () {
        // Validação leve: apenas confirma que cookies de sessão existem
        cy.getCookies().then(cookies => {
          expect(cookies.length).to.be.greaterThan(0)
        })
      },
    })
  }

  beforeEach(() => {
    ensureLoggedIn()

    // Mock padrão: recomendações de interesses (GET /interest?limit=9)
    cy.fixture('api/interest-recommendations-with-selection').then(fixture => {
      cy.intercept('GET', /\/interest(\?limit=.*)?$/, fixture).as('getInterests')
    })
  })

  // Helper: visita /interest forçando o content-type HTML quando o servidor responde JSON.
  // O SPA do Vue Router renderiza a página client-side; sem isso o Cypress falha antes
  // de montar o DOM. Busca o index.html da raiz (que sempre retorna text/html) e o serve
  // como resposta da rota /interest com o header correto.
  function visitInterestPage () {
    // Intercepta a navegação ao /interest ANTES de ela acontecer e substitui por HTML válido.
    cy.intercept('GET', '/interest', (req) => {
      req.headers.accept = 'text/html'
      req.continue(res => {
        if (res.headers['content-type'] && res.headers['content-type'].includes('application/json')) {
          // Busca o HTML da raiz e substitui a resposta
          cy.request({ url: '/', headers: { Accept: 'text/html' } }).then(htmlRes => {
            res.headers['content-type'] = 'text/html; charset=utf-8'
            res.body = htmlRes.body
          })
        }
      })
    }).as('interestPageRoute')

    cy.visit('/interest')

    // Aguarda o Vue Router renderizar a página (chips, loading ou erro aparecem).
    cy.get('.chips-grid, .loading-state, .error-state, h1', { timeout: 30000 }).should('exist')
  }

  // ==================== CARREGAMENTO E RENDERIZAÇÃO ====================

  it('CT-300-interest-load: carrega e exibe os interesses recomendados ao abrir a página', () => {
    // Arrange + Act
    visitInterestPage()
    cy.wait('@getInterests')

    // Assert
    interestSelectionPage.assertVisible()
    interestSelectionPage.assertChipsVisible()
    interestSelectionPage.assertMaxChipsDisplayed(9)
  })

  it('CT-301-interest-preselected: interesses com hasInterest=true aparecem pré-selecionados', () => {
    // Arrange + Act
    visitInterestPage()
    cy.wait('@getInterests')

    // Assert — "Pagode" tem hasInterest: true no fixture
    interestSelectionPage.assertChipSelected('Pagode')
    interestSelectionPage.assertChipNotSelected('Funk')
    interestSelectionPage.assertChipNotSelected('Hip Hop')
  })

  it('CT-302-interest-loading-state: exibe estado de loading durante o carregamento', () => {
    // Arrange — intercept com delay para garantir que o loading seja visível
    cy.fixture('api/interest-recommendations-with-selection').then(fixture => {
      cy.intercept('GET', /\/interest(\?limit=.*)?$/, {
        statusCode: 200,
        body: fixture,
        delay: 1500,
      }).as('getInterestsSlow')
    })

    // Act
    visitInterestPage()

    // Assert
    interestSelectionPage.assertLoading()

    // Cleanup — espera carregar para não quebrar o próximo teste
    cy.wait('@getInterestsSlow')
  })

  it('CT-303-interest-error-state: exibe estado de erro quando a API falha', () => {
    // Arrange
    cy.intercept('GET', /\/interest(\?limit=.*)?$/, {
      statusCode: 500,
      body: { success: false, message: 'Erro interno' },
    }).as('getInterestsError')

    // Act
    visitInterestPage()
    cy.wait('@getInterestsError')

    // Assert
    interestSelectionPage.assertError()
  })

  it('CT-304-interest-retry: botão "Tentar novamente" recarrega os interesses após erro', () => {
    // Arrange — primeira chamada falha, segunda succeeds
    let callCount = 0
    cy.fixture('api/interest-recommendations-with-selection').then(fixture => {
      cy.intercept('GET', /\/interest(\?limit=.*)?$/, req => {
        callCount++
        if (callCount === 1) {
          req.reply({ statusCode: 500, body: { success: false } })
        } else {
          req.reply({ statusCode: 200, body: fixture })
        }
      }).as('getInterestsRetry')
    })

    visitInterestPage()
    cy.wait('@getInterestsRetry')
    interestSelectionPage.assertError()

    // Act
    interestSelectionPage.clickRetry()
    cy.wait('@getInterestsRetry')

    // Assert
    interestSelectionPage.assertChipsVisible()
  })

  // ==================== BUSCA ====================

  it('CT-305-interest-search-results: busca por nome exibe resultados filtrados', () => {
    // Arrange
    cy.fixture('api/interest-search-funk').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=funk/i, fixture).as('searchFunk')
    })
    visitInterestPage()
    cy.wait('@getInterests')

    // Act
    interestSelectionPage.typeInSearch('funk')
    cy.wait('@searchFunk')

    // Assert
    interestSelectionPage.assertChipsVisible()
    interestSelectionPage.chipByName('Funk').should('be.visible')
  })

  it('CT-306-interest-search-no-results: busca sem resultado exibe estado "nenhum resultado"', () => {
    // Arrange
    cy.fixture('api/interest-search-empty').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=xyznonexistent/i, fixture).as('searchEmpty')
    })
    visitInterestPage()
    cy.wait('@getInterests')

    // Act
    interestSelectionPage.typeInSearch('xyznonexistent')
    cy.wait('@searchEmpty')

    // Assert
    interestSelectionPage.assertNoResults()
  })

  it('CT-307-interest-search-clear: limpar a busca restaura os interesses recomendados', () => {
    // Arrange
    cy.fixture('api/interest-search-funk').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=funk/i, fixture).as('searchFunk')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.typeInSearch('funk')
    cy.wait('@searchFunk')

    // Act
    interestSelectionPage.clearSearch()

    // Assert — volta a mostrar os chips originais (Funk, Pagode, Hip Hop)
    interestSelectionPage.chipByName('Pagode').should('be.visible')
    interestSelectionPage.chipByName('Hip Hop').should('be.visible')
  })

  // ==================== SELEÇÃO / DESELEÇÃO DE CHIPS ====================

  it('CT-308-interest-select-chip: clicar num chip não selecionado o marca como selecionado', () => {
    // Arrange
    cy.fixture('api/interest-add-success').then(fixture => {
      cy.intercept('POST', /\/users\/interest$/, fixture).as('addInterest')
    })
    visitInterestPage()
    cy.wait('@getInterests')

    // Act
    interestSelectionPage.selectChip('Funk')
    cy.wait('@addInterest')

    // Assert
    interestSelectionPage.assertChipSelected('Funk')
  })

  it('CT-309-interest-deselect-chip: clicar num chip selecionado o desmarca', () => {
    // Arrange — Pagode vem pré-selecionado (hasInterest: true)
    cy.fixture('api/interest-remove-success').then(fixture => {
      cy.intercept('DELETE', /\/users\/interest\//, fixture).as('removeInterest')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.assertChipSelected('Pagode')

    // Act
    interestSelectionPage.selectChip('Pagode')
    cy.wait('@removeInterest')

    // Assert
    interestSelectionPage.assertChipNotSelected('Pagode')
  })

  it('CT-310-interest-select-max-9: grid exibe no máximo 9 chips mesmo com mais dados', () => {
    // Arrange + Act
    visitInterestPage()
    cy.wait('@getInterests')

    // Assert
    interestSelectionPage.assertMaxChipsDisplayed(9)
  })

  // ==================== NAVEGAÇÃO ====================

  it('CT-311-interest-finish: botão Concluir salva e redireciona para /add-friends', () => {
    // Arrange + Act
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.clickFinish()

    // Assert
    interestSelectionPage.assertRedirectedToAddFriends()
  })

  it('CT-312-interest-skip: link "Pular esta etapa" redireciona para /add-friends', () => {
    // Arrange + Act
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.clickSkip()

    // Assert
    interestSelectionPage.assertRedirectedToAddFriends()
  })

  it('CT-313-interest-back: botão Voltar navega para a página anterior', () => {
    // Arrange + Act
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.clickBack()

    // Assert — deve sair da página /interest
    cy.url().should('not.include', '/interest')
  })

  // ==================== MODAL DE SOLICITAR NOVO INTERESSE ====================

  it('CT-314-interest-request-modal-open: botão de solicitar interesse abre o modal', () => {
    // Arrange
    cy.fixture('api/interest-search-empty').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=generoinexistente/i, fixture).as('searchEmpty')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.typeInSearch('generoinexistente')
    cy.wait('@searchEmpty')

    // Act
    interestSelectionPage.openRequestModal()

    // Assert
    interestSelectionPage.assertRequestModalVisible()
  })

  it('CT-315-interest-request-add-pending: adicionar interesse pendente exibe como chip no modal', () => {
    // Arrange
    cy.fixture('api/interest-search-empty').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=teste/i, fixture).as('searchEmpty')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.typeInSearch('teste')
    cy.wait('@searchEmpty')
    interestSelectionPage.openRequestModal()

    // Act
    interestSelectionPage.addPendingInterest('Forró Universitário')

    // Assert
    interestSelectionPage.assertPendingInterestVisible('Forró Universitário')
  })

  it('CT-316-interest-request-submit: enviar solicitação com interesses pendentes mostra sucesso', () => {
    // Arrange
    cy.fixture('api/interest-search-empty').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=teste/i, fixture).as('searchEmpty')
    })
    cy.fixture('api/interest-request-success').then(fixture => {
      cy.intercept('POST', /\/interest\/public-create/, fixture).as('requestInterest')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.typeInSearch('teste')
    cy.wait('@searchEmpty')
    interestSelectionPage.openRequestModal()
    interestSelectionPage.addPendingInterest('Axé Music')

    // Act
    interestSelectionPage.submitRequest()
    cy.wait('@requestInterest')

    // Assert
    interestSelectionPage.assertRequestModalClosed()
    interestSelectionPage.assertSnackbar(/sucesso|aprovação/i)
  })

  it('CT-317-interest-request-cancel: cancelar o modal fecha sem enviar', () => {
    // Arrange
    cy.fixture('api/interest-search-empty').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=teste/i, fixture).as('searchEmpty')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.typeInSearch('teste')
    cy.wait('@searchEmpty')
    interestSelectionPage.openRequestModal()

    // Act
    interestSelectionPage.closeRequestModal()

    // Assert
    interestSelectionPage.assertRequestModalClosed()
  })

  it('CT-318-interest-request-remove-pending: remover interesse pendente da lista funciona', () => {
    // Arrange
    cy.fixture('api/interest-search-empty').then(fixture => {
      cy.intercept('GET', /\/interest\/search-by-name\?q=teste/i, fixture).as('searchEmpty')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.typeInSearch('teste')
    cy.wait('@searchEmpty')
    interestSelectionPage.openRequestModal()
    interestSelectionPage.addPendingInterest('Sertanejo')
    interestSelectionPage.assertPendingInterestVisible('Sertanejo')

    // Act
    interestSelectionPage.removePendingInterest(0)

    // Assert
    cy.get('.pending-chip').should('have.length', 0)
  })

  // ==================== PERSISTÊNCIA LOCALSTORAGE ====================

  it('CT-319-interest-localstorage-save: concluir salva interesses selecionados no localStorage', () => {
    // Arrange
    cy.fixture('api/interest-add-success').then(fixture => {
      cy.intercept('POST', /\/users\/interest$/, fixture).as('addInterest')
    })
    visitInterestPage()
    cy.wait('@getInterests')
    interestSelectionPage.selectChip('Funk')
    cy.wait('@addInterest')

    // Act — verifica o localStorage ANTES do redirecionamento, pois router.push()
    // troca a página e o Cypress perde o contexto do localStorage da origem.
    interestSelectionPage.finishButton.should('be.visible').then(() => {
      // Simula o clique mas captura o localStorage antes da navegação completar
      cy.window().then(win => {
        win.document.querySelector('.btn-primary').click()
      })
    })

    // Assert — o localStorage é escrito sincronamente em finish(), antes do push
    cy.window().its('localStorage').then(storage => {
      const raw = storage.getItem('weparty_selected_interests')
      expect(raw).to.not.be.null
      const parsed = JSON.parse(raw)
      expect(parsed).to.be.an('array')
      const names = parsed.map(i => i.name)
      expect(names).to.include('Funk')
    })
  })
})