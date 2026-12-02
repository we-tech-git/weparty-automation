import { CMS_ROUTES } from '../constants/routes'

// Page Object de "Meus eventos" (`/cms/producer/my-events`).
class CmsMyEventsPage {
  visitLogged (options) {
    cy.cmsMockApi()
    cy.cmsVisitLogged(CMS_ROUTES.MY_EVENTS, options)
    cy.getBySel('events-toolbar').should('be.visible')
  }

  cards () { return cy.getBySel('event-card') }

  selectTab (key) { cy.getBySel(`tab-${key}`).hydrated().click() }

  search (text) { cy.getBySel('events-search').clear().type(text) }

  selectCard (index) { this.cards().eq(index).find('[data-testid="event-select"]').click() }

  openDeleteFromMenu (index) {
    this.cards().eq(index).find('[data-testid="event-menu"]').click()
    cy.getBySel('event-delete').click()
  }

  assertCardCount (count) { this.cards().should('have.length', count) }

  assertTabCount (key, count) { cy.getBySel(`tab-${key}`).should('contain.text', `· ${count}`) }

  assertBulkBarVisible (visible = true) {
    cy.getBySel('bulk-bar').should('have.attr', 'aria-hidden', visible ? 'false' : 'true')
  }

  // --- CRUD: exclusão individual e verificação de status ---

  /** Abre o menu de ações do card e clica em "Editar". */
  openEditFromMenu (index) {
    this.cards().eq(index).find('[data-testid="event-menu"]').click()
    cy.getBySel('event-edit').click()
  }

  /** Confirma a exclusão no modal (já aberto). */
  confirmDelete () {
    cy.getBySel('delete-confirm').click()
  }

  /** Verifica se um card com o título esperado existe na lista. */
  assertCardWithTitleExists (title) {
    cy.getBySel('event-title').should('contain.text', title)
  }

  /** Verifica se nenhum card contém o texto informado. */
  assertCardWithTitleNotExists (title) {
    cy.getBySel('event-title').should('not.contain', title)
  }

  /** Verifica o badge de status de um card pelo índice. */
  assertCardStatus (index, statusText) {
    this.cards().eq(index).find('[data-testid="event-status"]').should('contain.text', statusText)
  }
}

export const cmsMyEventsPage = new CmsMyEventsPage()
