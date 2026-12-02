import { addFriendsPage } from '../../support/pages/AddFriendsPage'

// Suíte de testes da página de adicionar amigos (`/add-friends`).
// Etapa do onboarding pós-cadastro onde o usuário busca e segue amigos.
// Todas as chamadas de API são mockadas porque a suíte roda contra produção.
// Ver docs/dados-e-integracao.md.

describe('Página de Adicionar Amigos (/add-friends)', () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearAllSessionStorage()
    cy.clearCookies()

    // Mock das recomendações de usuários (GET /social/recommendations — rota real em users.ts)
    cy.fixture('api/user-recommendations-list').then(fixture => {
      cy.intercept('GET', /\/social\/recommendations(\?.*)?$/, fixture).as('getUserRecommendations')
    })

    // Mock de follow/unfollow
    cy.fixture('api/follow-success').then(fixture => {
      cy.intercept('POST', /\/follow(\?.*)?$/, fixture).as('followUser')
    })
  })

  it('CT-414-add-friends-load: página carrega e exibe lista de usuários recomendados', () => {
    // Arrange + Act
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')

    // Assert
    addFriendsPage.assertLoaded()
    addFriendsPage.assertUserListVisible()
    addFriendsPage.assertUserVisible('Ana Silva')
    addFriendsPage.assertUserVisible('Bruno Santos')
    addFriendsPage.assertUserVisible('Carla Oliveira')
  })

  it('CT-415-add-friends-follow: seguir um usuário atualiza o botão e exibe snackbar', () => {
    // Arrange
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')

    // Act
    addFriendsPage.clickFollowButton('Ana Silva')
    cy.wait('@followUser')

    // Assert
    addFriendsPage.assertFollowing('Ana Silva')
    cy.contains('.snackbar-message, [class*="snackbar"]', /seguir|Ana Silva/i).should('be.visible')
  })

  it('CT-416-add-friends-search: buscar filtra a lista de usuários', () => {
    // Arrange — carrega o fixture ANTES do intercept para evitar promise aninhada
    cy.fixture('api/user-recommendations-list').then(allUsers => {
      cy.intercept('GET', /\/social\/search(\?.*)?$/, (req) => {
        const query = new URL(req.url).searchParams.get('q')?.toLowerCase() ?? ''
        const filtered = allUsers.data.users.filter(u =>
          u.name.toLowerCase().includes(query) ||
          (u.username && u.username.toLowerCase().includes(query))
        )
        req.reply({ statusCode: 200, body: { success: true, data: { users: filtered } } })
      }).as('searchUsers')
    })
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')

    // Act
    addFriendsPage.searchUser('bruno')
    cy.wait('@searchUsers')

    // Assert
    addFriendsPage.assertUserVisible('Bruno Santos')
    cy.get('.user-item').should('have.length', 1)
  })

  it('CT-417-add-friends-empty: busca sem resultados exibe estado vazio', () => {
    // Arrange
    cy.intercept('GET', /\/social\/search(\?.*)?$/, {
      statusCode: 200,
      body: { success: true, data: { users: [] } },
    }).as('searchEmpty')
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')

    // Act
    addFriendsPage.searchUser('xyznaoexiste')
    cy.wait('@searchEmpty')

    // Assert
    addFriendsPage.assertEmptyState()
  })

  it('CT-418-add-friends-error: erro na API exibe estado de erro com botão de retry', () => {
    // Arrange
    cy.intercept('GET', /\/social\/recommendations(\?.*)?$/, {
      statusCode: 500,
      body: { success: false, message: 'Erro interno.' },
    }).as('getRecommendationsError')

    // Act
    addFriendsPage.visit()
    cy.wait('@getRecommendationsError')

    // Assert
    addFriendsPage.assertErrorState()
  })

  it('CT-419-add-friends-skip: link "Pular esta etapa" redireciona para /congratulations', () => {
    // Arrange + Act
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')
    addFriendsPage.clickSkip()

    // Assert
    addFriendsPage.assertRedirectedToCongratulations()
  })

  it('CT-420-add-friends-finish: botão Concluir redireciona para /congratulations', () => {
    // Arrange + Act
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')
    addFriendsPage.clickFinish()

    // Assert
    addFriendsPage.assertRedirectedToCongratulations()
  })

  it('CT-421-add-friends-unfollow: deixar de seguir um usuário já seguido atualiza o botão', () => {
    // Arrange — primeiro segue, depois deixa de seguir
    cy.fixture('api/follow-success').then(fixture => {
      cy.intercept('POST', /\/follow(\?.*)?$/, fixture).as('followUser')
    })
    cy.fixture('api/follow-success').then(fixture => {
      cy.intercept('DELETE', /\/follow(\?.*)?$/, fixture).as('unfollowUser')
    })
    addFriendsPage.visit()
    cy.wait('@getUserRecommendations')
    addFriendsPage.clickFollowButton('Ana Silva')
    cy.wait('@followUser')
    addFriendsPage.assertFollowing('Ana Silva')

    // Act — clica novamente para deixar de seguir
    addFriendsPage.clickFollowButton('Ana Silva')
    cy.wait('@unfollowUser')

    // Assert — botão volta ao estado original ("Seguir" ou " seguir")
    cy.contains('.user-item', 'Ana Silva')
      .find('button')
      .first()
      .invoke('text')
      .then(text => expect(text.trim().toLowerCase()).to.eq('seguir'))
  })
})