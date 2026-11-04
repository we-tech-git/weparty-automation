import { ROUTES } from '../constants/routes'
import { LOGIN_FORM_VISIBLE_TIMEOUT, LOGIN_REDIRECT_TIMEOUT } from '../constants/timeouts'

// Page Object da tela de Login (`/login`). Concentra os seletores e
// ações da tela — nenhum cy.get de Login deve existir fora daqui.
// Ver docs/arquitetura-e-organizacao.md.
class LoginPage {
  visit () {
    cy.visit(`${ROUTES.LOGIN}?force=true`)
    cy.getBySel('login-email', { timeout: LOGIN_FORM_VISIBLE_TIMEOUT }).should('be.visible')
  }

  fillEmail (email) {
    cy.getBySel('login-email').type(email)
  }

  fillPassword (password) {
    cy.getBySel('login-password').type(password)
  }

  fillCredentials ({ email, password }) {
    if (email) this.fillEmail(email)
    if (password) this.fillPassword(password)
  }

  toggleRememberMe () {
    cy.getBySel('login-remember-me').check()
  }

  togglePasswordVisibility () {
    cy.getBySel('login-password-toggle').click()
  }

  submit () {
    cy.getBySel('login-submit').click()
  }

  assertPasswordVisible () {
    cy.getBySel('login-password').should('have.attr', 'type', 'text')
  }

  assertPasswordHidden () {
    cy.getBySel('login-password').should('have.attr', 'type', 'password')
  }

  assertSubmitDisabled () {
    cy.getBySel('login-submit').should('be.disabled').and('have.attr', 'aria-busy', 'true')
  }

  clickForgotPassword () {
    cy.contains('a', 'Esqueci minha senha').click()
  }

  clickSignupLink () {
    cy.contains('a', 'Cadastre-se').click()
  }

  assertSnackbar (message) {
    cy.contains('.snackbar-message', message).should('be.visible')
  }

  assertRedirectedToFeed () {
    cy.url({ timeout: LOGIN_REDIRECT_TIMEOUT }).should('include', ROUTES.FEED)
  }

/** Redirect de rota privada: `/login?next=<caminho original com query>` (WEPARTY-239). */
  assertOnLoginWithNext (nextPath) {
    cy.location({ timeout: LOGIN_REDIRECT_TIMEOUT }).should((loc) => {
      expect(loc.pathname).to.eq(ROUTES.LOGIN)
      expect(new URLSearchParams(loc.search).get('next')).to.eq(nextPath)
    })
    cy.getBySel('login-email', { timeout: LOGIN_FORM_VISIBLE_TIMEOUT }).should('be.visible')
  }

  assertRedirectedToConfirmEmail () {
    cy.url({ timeout: LOGIN_REDIRECT_TIMEOUT }).should('match', /confirm-email|ConfirmEmail/i)
  }

  assertOnForgotPassword () {
    cy.url({ timeout: LOGIN_REDIRECT_TIMEOUT }).should('match', /request-password|RequestPassword/i)
  }

  assertOnSignup () {
    cy.url({ timeout: LOGIN_REDIRECT_TIMEOUT }).should('match', /signup/i)
  }

  assertStayedOnLogin () {
    cy.url().should('include', ROUTES.LOGIN)
  }

  assertEmailFieldHasError () {
    cy.getBySel('login-email-error').should('be.visible')
  }

  assertPasswordFieldHasError () {
    cy.getBySel('login-password-error').should('be.visible')
  }
}

export const loginPage = new LoginPage()
