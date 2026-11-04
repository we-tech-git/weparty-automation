import { ROUTES } from '../constants/routes'
import { LOGIN_FORM_VISIBLE_TIMEOUT, LOGIN_REDIRECT_TIMEOUT } from '../constants/timeouts'

// Page Object da tela de Cadastro (`/signup`). Concentra os seletores e
// ações da tela — nenhum cy.get de Signup deve existir fora daqui.
// Ver docs/arquitetura-e-organizacao.md.
class SignupPage {
  visit () {
    cy.visit(ROUTES.SIGNUP)
    cy.get('#fullName', { timeout: LOGIN_FORM_VISIBLE_TIMEOUT }).should('be.visible')
  }

  fillFullName (name) {
    cy.get('#fullName').type(name)
  }

  fillEmail (email) {
    cy.get('#email').type(email)
  }

  fillPassword (password) {
    cy.get('#password').type(password)
  }

  fillConfirmPassword (password) {
    cy.get('#confirmPassword').type(password)
  }

  checkTerms () {
    cy.get('.terms-checkbox').check({ force: true })
  }

  submit () {
    cy.get('button[type="submit"]').click()
  }

  assertOnSignup () {
    cy.url().should('include', '/signup')
  }

  assertRedirectedToConfirmEmail () {
    cy.url({ timeout: LOGIN_REDIRECT_TIMEOUT }).should('include', '/confirm-email')
  }

  assertSnackbar (message) {
    cy.contains(message, { timeout: 5000 }).should('be.visible')
  }

  assertNameError (message) {
    cy.get('#fullName').parent().siblings('.error-message').should('contain', message)
  }

  assertEmailError (message) {
    cy.get('#email').parent().siblings('.error-message').should('contain', message)
  }

  assertPasswordError (message) {
    cy.get('#password').parent().siblings('.error-message').should('contain', message)
  }

  assertConfirmPasswordError (message) {
    cy.get('#confirmPassword').parent().siblings('.error-message').should('contain', message)
  }

  assertPasswordRuleVisible (ruleText) {
    cy.get('.password-rules-container li').contains(ruleText).should('be.visible')
  }

  assertPasswordRuleCompleted (ruleText) {
    cy.get('.password-rules-container li.completed').contains(ruleText).should('exist')
  }

  assertPasswordRuleNotCompleted (ruleText) {
    cy.get('.password-rules-container li:not(.completed)').contains(ruleText).should('exist')
  }

  assertSubmitDisabled () {
    cy.get('button[type="submit"]').should('be.disabled')
  }

  assertAllFieldsVisible () {
    cy.get('#fullName').should('be.visible')
    cy.get('#email').should('be.visible')
    cy.get('#password').should('be.visible')
    cy.get('#confirmPassword').should('be.visible')
    cy.get('.terms-checkbox').should('exist')
    cy.get('button[type="submit"]').should('be.visible')
  }

  assertStayedOnSignup () {
    cy.url().should('include', '/signup')
  }
}

export const signupPage = new SignupPage()