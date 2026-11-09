class PublicProfilePage {
  visit (userId) {
    cy.visit(`/profile/${userId}`)
  }

  assertLoaded (userName) {
    cy.contains('h1, h2', userName, { timeout: 15000 }).should('be.visible')
  }

  assertBioVisible (bioText) {
    cy.contains(bioText).should('be.visible')
  }

  assertFollowStats ({ followers, following }) {
    if (followers != null) {
      cy.contains(/seguidores/i).parent().should('contain.text', String(followers))
    }
    if (following != null) {
      cy.contains(/seguindo/i).parent().should('contain.text', String(following))
    }
  }

  clickFollowButton () {
    cy.contains('button', /seguir/i).first().scrollIntoView().click()
  }

  assertFollowing () {
    cy.contains('button', /seguindo/i).should('be.visible')
  }

  assertNotFollowing () {
    cy.contains('button', /seguir/i)
      .should('be.visible')
      .and('not.contain.text', 'Seguindo')
  }

  clickTab (tabLabel) {
    cy.contains('button', new RegExp(tabLabel, 'i')).scrollIntoView().click()
  }

  assertEventCard (eventName) {
    cy.contains(eventName).should('be.visible')
  }

  assertNotFound () {
    cy.contains(/não encontrado|perfil não existe/i).should('be.visible')
  }

  assertLoading () {
    cy.get('.we-party-loader, [class*="loader"]').should('be.visible')
  }

  openFollowersModal () {
    cy.contains(/seguidores/i).closest('button, a, [role="button"]').click()
  }

  assertFollowModalVisible () {
    cy.contains(/seguidores/i).closest('[role="dialog"], .modal, .overlay').should('be.visible')
  }
}

export const publicProfilePage = new PublicProfilePage()