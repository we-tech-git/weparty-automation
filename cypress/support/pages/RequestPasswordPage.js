import { ROUTES } from '../constants/routes'

class RequestPasswordPage {
  visit () {
    cy.visit(ROUTES.REQUEST_PASSWORD)
  }

  fillEmail (email) {
    cy.get('input[type="email"]').clear().type(email)
  }

  submit () {
    cy.get('form button[type="submit"]').click()
  }

  assertLoaded () {
    cy.contains('h1', /recuperar|esqueci/i).should('be.visible')
  }

  assertSuccessMessage (message) {
    cy.contains(message, { timeout: 10000 }).should('be.visible')
  }

  assertErrorMessage (message) {
    cy.contains('.error-message', message).should('be.visible')
  }

  assertRedirectedToVerifyPin () {
    cy.url({ timeout: 15000 }).should('include', '/verify-pin')
  }
}

export const requestPasswordPage = new RequestPasswordPage()