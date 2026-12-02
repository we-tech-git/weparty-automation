import { CMS_ROUTES } from '../constants/routes'

// Page Object da edição de evento no CMS (`/cms/producer/edit-event/:id`).
class CmsEditEventPage {
  visitLogged (eventId, options) {
    cy.cmsMockApi()
    // Mock do GET do evento individual para popular o formulário de edição.
    cy.fixture('cms/my-events').then((fixture) => {
      const event = fixture.events.find((e) => e.id === eventId) || fixture.events[0]
      cy.intercept('GET', `/events/${eventId}`, { statusCode: 200, body: event }).as('getEvent')
    })
    cy.cmsVisitLogged(`${CMS_ROUTES.EDIT_EVENT}/${eventId}`, options)
    cy.getBySel('panel-details').should('be.visible')
  }

  typeTitle (text) { cy.getBySel('event-title-input').clear().type(text) }

  typeDescription (text) { cy.get('textarea[maxlength="600"]').clear().type(text) }

  submit () { cy.getBySel('event-submit').click() }

  assertTitleValue (expected) {
    cy.getBySel('event-title-input').should('have.value', expected)
  }

  assertSnackbarSuccess () {
    cy.getBySel('toast-success').should('be.visible')
  }

  assertValidationError () {
    cy.getBySel('toast-warning').should('be.visible')
  }
}

export const cmsEditEventPage = new CmsEditEventPage()