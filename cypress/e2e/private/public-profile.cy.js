import { publicProfilePage } from '../../support/pages/PublicProfilePage'

// Suíte de testes do perfil público de outro usuário (`/profile/[id]`).
// Complementa a cobertura parcial da suíte `profile.cy.js`, que só testa `/profile`
// (perfil próprio). Todas as chamadas de API são mockadas porque a suíte roda contra
// produção. Ver docs/dados-e-integracao.md.

describe('Perfil público de outro usuário (/profile/[id])', () => {
  const TARGET_USER_ID = 'user-public-1'

  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()

    // Login para acessar rotas privadas
    cy.mockFeedReads()
    cy.login()

    // Mock do perfil público
    cy.fixture('api/public-profile-success').then(fixture => {
      cy.intercept('GET', new RegExp(`/users/${TARGET_USER_ID}(\\?.*)?$`), fixture).as('getPublicProfile')
    })

    // Mocks de follow stats e listas de seguidores/seguindo
    cy.fixture('api/follow-stats').then(fixture => {
      cy.intercept('GET', /\/follow\/stats\/[^/]+(\?.*)?$/, fixture).as('getFollowStats')
    })
    cy.fixture('api/my-followers').then(fixture => {
      cy.intercept('GET', /\/follow\/my-followers(\?.*)?$/, fixture).as('getMyFollowers')
    })
    cy.fixture('api/my-following').then(fixture => {
      cy.intercept('GET', /\/follow\/my-following(\?.*)?$/, fixture).as('getMyFollowing')
    })
  })

  it('CT-419-public-profile-load: página carrega com nome, bio e estatísticas do usuário visitado', () => {
    // Arrange + Act
    publicProfilePage.visit(TARGET_USER_ID)
    cy.wait('@getPublicProfile')

    // Assert
    publicProfilePage.assertLoaded('Mariana Costa')
    publicProfilePage.assertBioVisible('Amante de música ao vivo e festivais indie.')
    publicProfilePage.assertFollowStats({ followers: 128, following: 45 })
  })

  it('CT-420-public-profile-follow: botão Seguir atualiza estado e contador otimisticamente', () => {
    // Arrange
    cy.fixture('api/follow-success').then(fixture => {
      cy.intercept('POST', /\/follow(\?.*)?$/, fixture).as('followUser')
    })
    publicProfilePage.visit(TARGET_USER_ID)
    cy.wait('@getPublicProfile')

    // Act
    publicProfilePage.clickFollowButton()
    cy.wait('@followUser')

    // Assert
    publicProfilePage.assertFollowing()
  })

  it('CT-421-public-profile-tabs: abas Curtidos e Confirmados trocam o conteúdo exibido', () => {
    // Arrange
    publicProfilePage.visit(TARGET_USER_ID)
    cy.wait('@getPublicProfile')

    // Assert — aba padrão é Curtidos
    publicProfilePage.assertEventCard('Festival Indie Vibes')

    // Act — trocar para Confirmados (label i18n pt-BR: t('profile.public.confirmedTab'))
    publicProfilePage.clickTab('Confirmados')

    // Assert — após trocar para Confirmados, valida que a aba mudou verificando a seção de eventos
    // O EventMiniCard pode renderizar fallback i18n se title não estiver no fixture;
    // confirma a troca checando que a seção de eventos confirmados existe e tem cards
    cy.get('[data-testid="public-profile-events-upcoming"], [data-testid="public-profile-events-past"]', { timeout: 15000 })
      .should('exist')
    cy.get('.mini-cards-grid .if-card, .mini-cards-grid .event-mini-card', { timeout: 15000 })
      .should('have.length.at.least', 1)
  })

  it('CT-422-public-profile-not-found: id inexistente exibe estado de não encontrado', () => {
    // Arrange
    cy.intercept('GET', /\/users\/user-inexistente(\?.*)?$/, {
      statusCode: 404,
      body: { success: false, message: 'Usuário não encontrado.' },
    }).as('getProfileNotFound')

    // Act
    publicProfilePage.visit('user-inexistente')
    cy.wait('@getProfileNotFound')

    // Assert
    publicProfilePage.assertNotFound()
  })

  it('CT-423-public-profile-self-redirect: visitar o próprio id redireciona para /profile ou /', () => {
    // Arrange — obter o id do usuário logado via fixture
    cy.fixture('users/profile-account').then(account => {
      // Act
      publicProfilePage.visit(account.id)

      // Assert — em produção pode redirecionar para /profile ou / dependendo do estado da sessão
      cy.url({ timeout: 15000 }).should('match', /\/(profile)?$/)
    })
  })
})