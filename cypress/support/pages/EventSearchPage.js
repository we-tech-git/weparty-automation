import { ROUTES } from '../constants/routes'
import { FEED_CARD_VISIBLE_TIMEOUT } from '../constants/timeouts'

// Page Object do componente EventSearchAutocomplete usado no header do Feed (`/feed`).
// Cobre a barra de busca de eventos com autocomplete (sugestões em dropdown).
// Nenhum cy.get solto no spec — tudo centralizado aqui.
class EventSearchPage {
  visitFeed () {
    cy.visit(ROUTES.FEED)
    // Aguarda o feed carregar para garantir que o header com a busca está renderizado
    cy.getBySel('feed-card', { timeout: FEED_CARD_VISIBLE_TIMEOUT }).should('have.length.at.least', 1)
  }

  // ==================== SELETORES ====================

  get searchInput () {
    return cy.get('.search-input-field').first()
  }

  get clearButton () {
    return cy.get('.search-input-clear').first()
  }

  get loadingSpinner () {
    return cy.get('.search-input-loading, .autocomplete-spinner').first()
  }

  get dropdown () {
    return cy.get('.autocomplete-dropdown')
  }

  get dropdownItems () {
    return cy.get('.autocomplete-item')
  }

  dropdownItemByTitle (title) {
    return cy.get('.autocomplete-item').contains(title)
  }

  get emptyState () {
    return cy.get('.autocomplete-state--empty')
  }

  get loadingState () {
    return cy.get('.autocomplete-state--loading')
  }

  // ==================== AÇÕES ====================

  typeInSearch (query) {
    this.searchInput.clear().type(query)
  }

  clearSearch () {
    this.clearButton.click()
  }

  pressEnter () {
    this.searchInput.type('{enter}')
  }

  pressEscape () {
    this.searchInput.type('{esc}')
  }

  selectSuggestion (title) {
    this.dropdownItemByTitle(title).click()
  }

  focusInput () {
    this.searchInput.focus()
  }

  blurInput () {
    this.searchInput.blur()
  }

  // ==================== ASSERTS ====================

  assertDropdownVisible () {
    this.dropdown.should('be.visible')
  }

  assertDropdownHidden () {
    this.dropdown.should('not.exist')
  }

  assertSuggestionsCount (count) {
    this.dropdownItems.should('have.length', count)
  }

  assertSuggestionVisible (title) {
    this.dropdownItemByTitle(title).should('be.visible')
  }

  assertEmptyState () {
    this.emptyState.should('be.visible')
  }

  assertLoadingState () {
    this.loadingState.should('be.visible')
  }

  assertLoadingSpinner () {
    this.loadingSpinner.should('be.visible')
  }

  assertInputValue (value) {
    this.searchInput.should('have.value', value)
  }

  assertInputEmpty () {
    this.searchInput.should('have.value', '')
  }

  assertNavigatedToEvent (eventId) {
    cy.url().should('include', `/event/${eventId}`)
  }

  assertStayedOnFeed () {
    cy.url().should('include', ROUTES.FEED)
  }
}

export const eventSearchPage = new EventSearchPage()