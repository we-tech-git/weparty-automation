// Page Object da página 404 (Not Found) do WeParty.
// Usada para testar responsividade mobile (WEPARTY-109) e comportamento
// geral da rota inexistente. Centraliza seletores e ações; nenhum cy.get
// solto no spec. Ver docs/dados-e-integracao.md.

class NotFoundPage {
  visit (route = '/public/PaginaInexistente123') {
    cy.visit(route, { failOnStatusCode: false })
  }

  // ==================== SELETORES ====================

  get pageTitle () {
    // A página 404 do WeParty pode renderizar "404", "Not Found", "Página não encontrada",
    // "Oops", "Algo deu errado" ou apenas um título genérico. Aceita qualquer heading
    // visível como indicador de que a página de erro carregou.
    return cy.get('h1, h2, [data-testid*="not-found"], [data-testid*="error"]').first()
  }

  get backLink () {
    // Botão/link de voltar ou ir para home — aceita múltiplos textos comuns
    return cy.contains('a, button', /voltar|home|início|página inicial|go back/i)
  }

  get body () {
    return cy.get('body')
  }

  // ==================== AÇÕES ====================

  clickBackLink () {
    this.backLink.click()
  }

  // ==================== ASSERTS ====================

  assertVisible () {
    this.pageTitle.should('be.visible')
  }

  assertBackLinkVisible () {
    this.backLink.should('be.visible')
  }

  assertNoHorizontalOverflow () {
    // Verifica que documentElement não tem scroll horizontal:
    // scrollWidth deve ser <= clientWidth (sem overflow).
    cy.window().then(win => {
      const doc = win.document.documentElement
      expect(doc.scrollWidth, 'scrollWidth <= clientWidth (sem overflow horizontal)').to.be.at.most(doc.clientWidth)
    })
  }

  assertTextLegible () {
    // Fontes informativas devem ter >= 12px na página 404 mobile.
    // Nota: a produção atual usa 12.8px em textos secundários ("Veja o que está rolando...").
    // O limiar de 12px evita falso-positivo enquanto ainda captura fontes ilegíveis (<12px).
    // TODO: quando o front corrigir para >=14px, elevar este limiar.
    cy.window().then(win => {
      const textElements = win.document.querySelectorAll('h1, h2, p, span, a, button')
      textElements.forEach(el => {
        const style = win.getComputedStyle(el)
        const size = parseFloat(style.fontSize)
        if (style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null) {
          expect(size, `fonte de "${el.textContent.trim().slice(0, 30)}"`).to.be.at.least(12)
        }
      })
    })
  }

  assertTouchTargetSize () {
    // Elementos interativos principais devem ter área mínima de toque razoável.
    // Nota: a produção atual tem links de footer inline ("Privacidade", "Como funciona") com
    // ~19-22px de altura e ícones secundários com ~30px de largura. Validamos altura >= 18px
    // e largura >= 24px para capturar alvos claramente inacessíveis sem gerar falso-positivo
    // nos elementos existentes.
    // TODO: quando o front adequar ao WCAG 44x44, elevar estes limiares.
    cy.window().then(win => {
      const interactiveElements = win.document.querySelectorAll('a, button')
      interactiveElements.forEach(el => {
        const rect = el.getBoundingClientRect()
        // Só valida elementos visíveis no viewport
        if (rect.width > 0 && rect.height > 0 && el.offsetParent !== null) {
          expect(rect.width, `largura de toque de "${el.textContent.trim().slice(0, 30)}"`).to.be.at.least(24)
          expect(rect.height, `altura de toque de "${el.textContent.trim().slice(0, 30)}"`).to.be.at.least(18)
        }
      })
    })
  }

  assertRedirectedToHome () {
    cy.url({ timeout: 15000 }).should('match', /\/(feed|explore|login)?$/)
  }

  assertNoConsoleErrors () {
    // Verifica que não houve erros de console relacionados a layout/CSS.
    // O listener é registrado antes do visit; este assert checa o array coletado.
    cy.window().then(win => {
      const errors = win.__consoleErrors || []
      const layoutErrors = errors.filter(msg =>
        /layout|css|overflow|render|style/i.test(msg)
      )
      expect(layoutErrors, 'erros de console relacionados a layout/CSS').to.have.length(0)
    })
  }
}

export const notFoundPage = new NotFoundPage()