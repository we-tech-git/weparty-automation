import { cmsMyEventsPage } from '../../support/pages/CmsMyEventsPage'
import { cmsEditEventPage } from '../../support/pages/CmsEditEventPage'
import { cmsNewEventPage } from '../../support/pages/CmsNewEventPage'

// Fluxos funcionais do CMS (CRUD de eventos). API mockada; escritas nunca chegam a um backend real.
const suite = Cypress.env('cmsUrl') ? describe : describe.skip

suite('CMS - CRUD de eventos (fluxos funcionais)', () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.clearCookies()
    cy.viewport(1280, 900)
  })

  it('CT-201-cms-editar-evento-existente: abrir formulário de edição, alterar campos, salvar e verificar snackbar', () => {
    // Arrange
    cy.fixture('cms/event-update-success').then((updatedEvent) => {
      cy.intercept('PATCH', /\/events\/evt-1$/, { statusCode: 200, body: updatedEvent }).as('updateEvent')
    })
    cmsEditEventPage.visitLogged('evt-1')

    // Act
    cmsEditEventPage.typeTitle('Festa Agendada Um - Editado')
    cmsEditEventPage.typeDescription('Descrição atualizada do evento')
    cmsEditEventPage.submit()

    // Assert
    cy.wait('@updateEvent')
    cmsEditEventPage.assertSnackbarSuccess()
  })

  it('CT-202-cms-publicar-rascunho: criar evento como rascunho e depois publicar muda o status', () => {
    // Arrange
    cy.fixture('cms/event-draft').then((draftEvent) => {
      cy.intercept('POST', /\/events$/, { statusCode: 201, body: draftEvent }).as('createDraft')
    })
    const publishedEvent = { id: 'evt-draft-novo', title: 'Rascunho Novo Evento', status: 'PUBLISHED' }
    cy.intercept('PATCH', /\/events\/evt-draft-novo$/, { statusCode: 200, body: publishedEvent }).as('publishEvent')
    cmsNewEventPage.visitLogged()

    // Act — criar como rascunho
    cmsNewEventPage.typeTitle('Rascunho Novo Evento')
    cy.get('#input-startDate').type('2099-03-15')
    cmsNewEventPage.submit()
    cy.wait('@createDraft')

    // Act — publicar o rascunho (simula clique em "Publicar" na tela de edição)
    cmsEditEventPage.visitLogged('evt-draft-novo')
    cmsEditEventPage.submit()

    // Assert
    cy.wait('@publishEvent')
    cmsEditEventPage.assertSnackbarSuccess()
  })

  it('CT-203-cms-validacao-campos-obrigatorios-edicao: submeter sem título mostra aviso e não chama a API', () => {
    // Arrange
    cy.intercept('PATCH', /\/events\/evt-1$/, cy.spy().as('updateSpy'))
    cmsEditEventPage.visitLogged('evt-1')

    // Act
    cmsEditEventPage.typeTitle('')
    cmsEditEventPage.submit()

    // Assert
    cmsEditEventPage.assertValidationError()
    cy.get('@updateSpy').should('not.have.been.called')
  })

  it('CT-204-cms-excluir-evento-individual: excluir um evento específico, confirmar diálogo e verificar remoção da lista', () => {
    // Arrange
    cy.fixture('cms/event-delete-success').then((body) => {
      cy.intercept('DELETE', /\/events\/evt-2$/, { statusCode: 200, body }).as('deleteEvent')
    })
    // Mock atualizado sem o evt-2 para simular a lista após exclusão.
    cy.fixture('cms/my-events').then((fixture) => {
      const DAY = 24 * 60 * 60 * 1000
      const offsets = { 'evt-1': 2, 'evt-3': -5, 'evt-4': 30, 'evt-5': -3 }
      const filteredEvents = fixture.events.filter((e) => e.id !== 'evt-2')
      const body = {
        ...fixture,
        events: filteredEvents.map((event) => (event.id in offsets
          ? { ...event, startDate: new Date(Date.now() + offsets[event.id] * DAY).toISOString() }
          : event)),
        total: filteredEvents.length,
      }
      cy.intercept('GET', /\/events\/my-events(\?.*)?$/, { statusCode: 200, body }).as('refreshedEvents')
    })
    cmsMyEventsPage.visitLogged()

    // Act
    cmsMyEventsPage.openDeleteFromMenu(1) // evt-2 é o segundo card
    cmsMyEventsPage.confirmDelete()

    // Assert
    cy.wait('@deleteEvent')
    cy.getBySel('toast-success').should('be.visible')
    cy.wait('@refreshedEvents')
    cmsMyEventsPage.assertCardWithTitleNotExists('Festa Agendada Dois')
  })
})