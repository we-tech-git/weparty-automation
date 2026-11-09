import { interestSlugPage } from '../../support/pages/InterestSlugPage'

// Suíte de testes da página de interesse por slug (`/interests/[slug]`).
// Complementa a cobertura parcial: a constante INTEREST_PREFIX existia em routes.js
// mas nenhuma suíte navegava para `/interests/rock` ou similar.
// Todas as chamadas de API são mockadas porque a suíte roda contra produção.
// Ver docs/dados-e-integracao.md.

describe('Página de Interesse por Slug (/interests/[slug])', () => {
  const SLUG = 'rock'

  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()

    // Mock da página de interesse — rota real: GET /interest/:id/page (interestPage.ts linha 14)
    cy.fixture('api/interest-page-rock').then(fixture => {
      cy.intercept('GET', new RegExp(`/interest/${SLUG}/page(\\?.*)?$`), fixture).as('getInterestPage')
    })

    // Mock de comentários — rota real: GET /interest/:id/comments (interestPage.ts linha 54)
    cy.fixture('api/event-comments-empty').then(fixture => {
      cy.intercept('GET', new RegExp(`/interest/${SLUG}/comments(\\?.*)?$`), fixture).as('getComments')
    })
  })

  it('CT-424-interest-slug-load: página carrega com nome do interesse e hero visível', () => {
    // Arrange + Act
    interestSlugPage.visit(SLUG)
    cy.wait('@getInterestPage')

    // Assert
    interestSlugPage.assertLoaded('Rock')
    interestSlugPage.assertHeroVisible()
  })

  it('CT-425-interest-slug-events: eventos em destaque e próximos são exibidos', () => {
    // Arrange + Act
    interestSlugPage.visit(SLUG)
    cy.wait('@getInterestPage')

    // Assert
    interestSlugPage.assertFeaturedEvent('Noite do Rock Clássico')
    interestSlugPage.assertUpcomingEvent('Festival Alternativo')
  })

  it('CT-426-interest-slug-follow: botão Seguir funciona para visitante logado', () => {
    // Arrange — login para poder seguir
    cy.mockFeedReads()
    cy.login()
    cy.fixture('api/follow-success').then(fixture => {
      cy.intercept('POST', /\/interest\/[^/]+\/follow(\?.*)?$/, fixture).as('followInterest')
    })
    interestSlugPage.visit(SLUG)
    cy.wait('@getInterestPage')

    // Aguarda o hero renderizar antes de interagir (login pode causar delay na renderização)
    cy.get('.ih-hero', { timeout: 15000 }).should('be.visible')

    // Act
    interestSlugPage.clickFollowButton()
    cy.wait('@followInterest')

    // Assert
    interestSlugPage.assertFollowing()
  })

  it('CT-427-interest-slug-comments: seção de comentários é renderizada', () => {
    // Arrange + Act
    interestSlugPage.visit(SLUG)
    cy.wait('@getInterestPage')

    // Assert
    interestSlugPage.assertCommentsSection()
  })

  it('CT-428-interest-slug-not-found: slug inexistente exibe estado de não encontrado', () => {
    // Arrange
    // Rota real: GET /interest/:id/page (interestPage.ts linha 14)
    cy.intercept('GET', /\/interest\/slug-inexistente\/page(\?.*)?$/, {
      statusCode: 404,
      body: { success: false, message: 'Interesse não encontrado.' },
    }).as('getInterestNotFound')

    // Act
    interestSlugPage.visit('slug-inexistente')
    cy.wait('@getInterestNotFound')

    // Assert
    interestSlugPage.assertNotFound()
  })

  it('CT-429-interest-slug-guest: visitante sem login vê a página pública sem ser redirecionado', () => {
    // Arrange + Act
    interestSlugPage.visit(SLUG)
    cy.wait('@getInterestPage')

    // Assert — página carrega normalmente sem exigir login
    interestSlugPage.assertLoaded('Rock')
    cy.url().should('include', `/interests/${SLUG}`)
  })
})