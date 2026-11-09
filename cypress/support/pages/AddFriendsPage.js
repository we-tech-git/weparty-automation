import { ROUTES } from '../constants/routes'

class AddFriendsPage {
  visit () {
    cy.visit(ROUTES.ADD_FRIENDS)
  }

  assertLoaded () {
    // O título vem de i18n (t('addFriends.title')); valida que qualquer h1 está visível
    cy.get('h1').should('be.visible')
  }

  assertUserListVisible () {
    cy.get('.user-list').should('be.visible')
  }

  assertUserVisible (userName) {
    cy.contains('.user-item .name', userName).should('be.visible')
  }

  searchUser (query) {
    // SearchInput usa <input> interno; digita e dispara Enter para emitir @search
    cy.get('input[type="text"], input[type="search"]')
      .first()
      .clear()
      .type(`${query}{enter}`)
  }

  clearSearch () {
    cy.get('input[type="text"], input[type="search"]').first().clear()
  }

  clickFollowButton (userName) {
    // FollowButton renderiza <button> dentro do .user-item; clica no primeiro botão encontrado
    cy.contains('.user-item', userName)
      .find('button')
      .first()
      .click()
  }

  assertFollowing (userName) {
    // Após seguir, o FollowButton muda o texto para t('addFriends.sent') ("Enviado")
    cy.contains('.user-item', userName)
      .find('button')
      .first()
      .should('be.visible')
      .and('not.contain.text', 'Seguir')
  }

  clickFinish () {
    cy.contains('button', /concluir|finalizar|próximo/i).click()
  }

  clickSkip () {
    cy.contains('a, button', /pular/i).click()
  }

  assertRedirectedToCongratulations () {
    cy.url({ timeout: 15000 }).should('include', '/congratulations')
  }

  assertLoadingState () {
    cy.get('.loading-state').should('be.visible')
  }

  assertEmptyState () {
    cy.get('.empty-state').should('be.visible')
  }

  assertErrorState () {
    cy.get('.error-state').should('be.visible')
  }

  clickRetry () {
    cy.get('.retry-btn').click()
  }
}

export const addFriendsPage = new AddFriendsPage()