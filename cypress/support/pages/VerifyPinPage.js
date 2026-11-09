import { ROUTES } from '../constants/routes'

class VerifyPinPage {
  visit () {
    cy.visit(ROUTES.VERIFY_PIN)
  }

  assertLoaded () {
    // O título vem de i18n (t('confirmEmail.title')); valida que qualquer h1 está visível
    cy.get('h1').should('be.visible')
  }

  assertEmailDisplayed (email) {
    cy.contains(email).should('be.visible')
  }

  clickBackToLogin () {
    cy.contains('button', /voltar.*login|back.*login/i).click()
  }

  assertRedirectedToLogin () {
    cy.url({ timeout: 15000 }).should('match', /\/login$/)
  }
}

export const verifyPinPage = new VerifyPinPage()