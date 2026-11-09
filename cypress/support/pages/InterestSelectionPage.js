import { ROUTES } from '../constants/routes'

// Page Object da página de seleção de interesses (`/interest`) — tela pós-cadastro/onboarding
// onde o usuário escolhe seus interesses iniciais. Diferente de InterestPage.js (página pública
// de um interesse `/interests/:slug`). Concentra seletores e ações; nenhum cy.get solto no spec.
class InterestSelectionPage {
  visit () {
    cy.visit(ROUTES.INTEREST)
  }

  // ==================== SELETORES ====================

  get title () {
    return cy.get('h1.title')
  }

  get subtitle () {
    return cy.get('p.subtitle')
  }

  get searchInput () {
    return cy.get('.search-input-field')
  }

  get chipsGrid () {
    return cy.get('.chips-grid')
  }

  chipByName (name) {
    return cy.get('.chips-grid .chip').contains(name)
  }

  get finishButton () {
    return cy.get('.btn-primary')
  }

  get skipLink () {
    return cy.get('.skip-link')
  }

  get backButton () {
    return cy.get('.btn-back')
  }

  get loadingState () {
    return cy.get('.loading-state')
  }

  get errorState () {
    return cy.get('.error-state')
  }

  get retryButton () {
    return cy.get('.retry-btn')
  }

  get noResultsContainer () {
    return cy.get('.no-results-container')
  }

  get requestInterestButton () {
    return cy.get('.btn-request-interest')
  }

  // Modal de solicitação de novo interesse
  get requestModal () {
    return cy.get('.modal-overlay')
  }

  get requestModalInput () {
    return cy.get('#newInterest')
  }

  get requestModalAddButton () {
    return cy.get('.add-btn')
  }

  get requestModalSubmitButton () {
    return cy.get('.modal-footer .finish-btn')
  }

  get requestModalCancelButton () {
    return cy.get('.modal-footer .btn-secondary')
  }

  pendingChip (name) {
    return cy.get('.pending-chip').contains(name)
  }

  removePendingButton (index) {
    return cy.get('.remove-pending-btn').eq(index)
  }

  // Snackbar
  snackbarMessage (message) {
    return cy.contains('.snackbar-message, [role="status"]', message)
  }

  // ==================== AÇÕES ====================

  typeInSearch (query) {
    this.searchInput.clear().type(query)
  }

  clearSearch () {
    cy.get('.search-input-clear').click()
  }

  selectChip (name) {
    this.chipByName(name).click()
  }

  clickFinish () {
    this.finishButton.click()
  }

  clickSkip () {
    this.skipLink.click()
  }

  clickBack () {
    this.backButton.click()
  }

  clickRetry () {
    this.retryButton.click()
  }

  openRequestModal () {
    this.requestInterestButton.click()
  }

  closeRequestModal () {
    this.requestModalCancelButton.click()
  }

  addPendingInterest (name) {
    this.requestModalInput.clear().type(name)
    this.requestModalAddButton.click()
  }

  submitRequest () {
    this.requestModalSubmitButton.click()
  }

  removePendingInterest (index) {
    this.removePendingButton(index).click()
  }

  // ==================== ASSERTS ====================

  assertVisible () {
    this.title.should('be.visible')
    this.subtitle.should('be.visible')
  }

  assertChipsVisible () {
    this.chipsGrid.should('be.visible')
    cy.get('.chips-grid .chip').should('have.length.at.least', 1)
  }

  assertChipSelected (name) {
    this.chipByName(name).should('have.class', 'selected')
  }

  assertChipNotSelected (name) {
    this.chipByName(name).should('not.have.class', 'selected')
  }

  assertLoading () {
    this.loadingState.should('be.visible')
  }

  assertError () {
    this.errorState.should('be.visible')
  }

  assertNoResults () {
    this.noResultsContainer.should('be.visible')
  }

  assertRedirectedToAddFriends () {
    cy.url().should('include', ROUTES.ADD_FRIENDS)
  }

  assertRequestModalVisible () {
    this.requestModal.should('be.visible')
    this.requestModalInput.should('be.visible')
  }

  assertRequestModalClosed () {
    this.requestModal.should('not.exist')
  }

  assertPendingInterestVisible (name) {
    this.pendingChip(name).should('be.visible')
  }

  assertSnackbar (message) {
    this.snackbarMessage(message).should('be.visible')
  }

  assertMaxChipsDisplayed (max) {
    cy.get('.chips-grid .chip').should('have.length.at.most', max)
  }
}

export const interestSelectionPage = new InterestSelectionPage()