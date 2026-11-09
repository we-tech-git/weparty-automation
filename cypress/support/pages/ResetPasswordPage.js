import { ROUTES } from '../constants/routes'

class ResetPasswordPage {
  visit (token = 'valid-token', email = 'test@example.com') {
    cy.visit(`${ROUTES.RESET_PASSWORD}?token=${token}&email=${encodeURIComponent(email)}`)
  }

  fillPassword (password) {
    cy.get('input[type="password"]').first().clear().type(password)
  }

  fillConfirmPassword (password) {
    cy.get('input[type="password"]').eq(1).clear().type(password)
  }

  submit () {
    cy.get('form button[type="submit"]').click()
  }

  assertLoaded () {
    // O título vem de i18n (t('resetPassword.title')); valida que qualquer h1 está visível
    cy.get('h1').should('be.visible')
  }

  assertPasswordRuleVisible (ruleText) {
    cy.contains('.password-rules-container li', ruleText).should('be.visible')
  }

  assertPasswordRuleMet (ruleText) {
    cy.contains('.password-rules-container li', ruleText).should('have.class', 'completed')
  }

  assertSuccessMessage (message) {
    // Mensagem de sucesso pode vir via snackbar ou div .success-message
    cy.contains(message, { timeout: 15000 }).should('be.visible')
  }

  assertErrorMessage (message) {
    // Mensagem de erro pode vir via .error-message ou snackbar
    cy.contains(message, { timeout: 10000 }).should('be.visible')
  }

  assertRedirectedToLogin () {
    cy.url({ timeout: 15000 }).should('match', /\/login$/)
  }
}

export const resetPasswordPage = new ResetPasswordPage()