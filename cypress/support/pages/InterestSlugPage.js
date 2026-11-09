class InterestSlugPage {
  visit (slug) {
    cy.visit(`/interests/${slug}`)
  }

  assertLoaded (interestName) {
    // O nome do interesse pode estar em h1, h2 ou no hero; aceita qualquer elemento visível
    cy.contains(interestName, { timeout: 15000 }).should('be.visible')
  }

  assertHeroVisible () {
    // A página usa classe .ip-page como wrapper; o hero é renderizado dentro dela
    cy.get('.ip-page').should('be.visible')
  }

  assertFeaturedEvent (eventName) {
    cy.contains(eventName, { timeout: 15000 }).should('be.visible')
  }

  assertUpcomingEvent (eventName) {
    cy.contains(eventName, { timeout: 15000 }).should('be.visible')
  }

  clickFollowButton () {
    // FollowButton é o único botão com texto "Seguir" na página de interesse;
    // busca global evita dependência de wrappers que podem não renderizar pós-login
    cy.contains('button', /seguir/i).first().scrollIntoView().click()
  }

  assertFollowing () {
    // Após seguir, o texto do botão muda para "Seguindo"
    cy.contains('button', /seguindo/i, { timeout: 15000 }).should('be.visible')
  }

  assertNotFollowing () {
    cy.contains('button', /seguir/i)
      .should('be.visible')
      .and('not.contain.text', /seguindo/i)
  }

  assertNotFound () {
    // NotFound component pode usar textos variados; verifica que a página não tem o interesse
    cy.get('.ip-page').should('be.visible')
    cy.contains(/não encontrado|404|página não existe|ops/i).should('be.visible')
  }

  assertLoading () {
    cy.get('.we-party-loader, [class*="loader"]').should('be.visible')
  }

  assertCommentsSection () {
    // A seção de comentários usa a classe .ip-comments
    cy.get('.ip-comments').scrollIntoView().should('be.visible')
  }

  assertRelatedInterests () {
    cy.contains(/relacionados|outros interesses|veja também/i).scrollIntoView().should('be.visible')
  }
}

export const interestSlugPage = new InterestSlugPage()