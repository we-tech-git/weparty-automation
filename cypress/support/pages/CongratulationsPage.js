import { ROUTES } from '../constants/routes'

class CongratulationsPage {
  visit () {
    cy.visit(ROUTES.CONGRATULATIONS)
  }

  assertLoaded () {
    cy.contains('h1', /parabéns|cadastro concluído|bem-vindo/i).should('be.visible')
  }

  assertContinueButtonVisible () {
    cy.contains('button', /continuar|começar|explorar/i).should('be.visible')
  }

  clickContinue () {
    cy.contains('button', /continuar|começar|explorar/i).click()
  }

  assertRedirectedToFeed () {
    cy.url({ timeout: 15000 }).should('include', '/feed')
  }
}

export const congratulationsPage = new CongratulationsPage()