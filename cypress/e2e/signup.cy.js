import { LOCAL_SIGNUP_PASSWORD } from '../support/constants/local';
import { signupPage } from '../support/pages/SignupPage';

// Dados do cadastro NÃO ficam em fixture versionada (o repositório é público). A senha vem de
// CYPRESS_signupPassword; sem ela, usa uma senha descartável que só existe no ambiente local.

const VALID_PASSWORD = Cypress.env('signupPassword') || LOCAL_SIGNUP_PASSWORD;

describe('Cadastro', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.clearAllSessionStorage();
    cy.clearCookies();
    signupPage.visit();
  });

  // -----------------------------------------------------------------------
  // RENDERIZAÇÃO E FLUXO COMPLETO
  // -----------------------------------------------------------------------

  it('CT-062-cadastro-carregar-pagina: deve carregar a pagina de cadastro', () => {
    // Assert
    signupPage.assertOnSignup();
  });

  it('CT-063-cadastro-formulario-completo: deve exibir o formulario de cadastro com todos os campos', () => {
    // Assert
    signupPage.assertAllFieldsVisible();
  });

  it('CT-064-cadastro-fluxo-completo-sucesso: realizar cadastro completo com sucesso', () => {
    // Arrange
    cy.wrap({ name: 'Test User WeParty', password: VALID_PASSWORD }).then((signup) => {
      cy.task('getNextEmail').then(({ email, emailUser }) => {
        signupPage.fillFullName(signup.name);
        signupPage.fillEmail(email);
        signupPage.fillPassword(signup.password);
        signupPage.fillConfirmPassword(signup.password);
        signupPage.checkTerms();

        // Act
        signupPage.submit();

        // Assert
        signupPage.assertRedirectedToConfirmEmail();

        // Act - buscar PIN de verificacao no inbox sharklasers
        cy.getVerificationPin(emailUser);

        // Ambiente local: abrir /confirm-email reenvia o código (o anterior deixa de
        // valer), então relê o PIN mais novo. Em produção não revisitamos: o mount
        // da página também reenvia o código e invalidaria o PIN recém-lido.
        if (Cypress.env('local')) {
          cy.visit('/confirm-email');
          cy.getVerificationPin(emailUser, { minMessages: 2 });
        }
        cy.then(() => {
          const pin = Cypress.env('VERIFICATION_PIN');
          cy.get('.pin-input').each(($input, index) => {
            if (index < pin.length) {
              cy.wrap($input).type(pin[index]);
            }
          });
        });

        // Assert
        cy.url({ timeout: 15000 }).should('include', '/interest');

        // Act - pular interesses
        cy.contains('Pular esta etapa por enquanto').click();

        // Assert
        cy.url({ timeout: 10000 }).should('include', '/add-friends');

        // Act - pular amigos
        cy.contains('Pular esta etapa por enquanto').click();

        // Assert
        cy.url({ timeout: 10000 }).should('include', '/congratulations');

        // Act - continuar para o feed
        cy.get('button.continue-btn').click();

        // Assert
        cy.url({ timeout: 15000 }).should('include', '/feed');
      });
    });
  });

  // -----------------------------------------------------------------------
  // VALIDAÇÕES NEGATIVAS — CAMPOS OBRIGATÓRIOS
  // -----------------------------------------------------------------------

  it('CT-065-cadastro-campos-vazios: submeter sem preencher nada exibe snackbar de campos obrigatórios', () => {
    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('obrigatório');
    signupPage.assertStayedOnSignup();
  });

  it('CT-066-cadastro-apenas-nome: preencher só o nome exibe erro nos demais campos', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('obrigatório');
    signupPage.assertStayedOnSignup();
  });

  it('CT-067-cadastro-apenas-email: preencher só o email exibe erro nos demais campos', () => {
    // Arrange
    signupPage.fillEmail('teste@exemplo.com');

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('obrigatório');
    signupPage.assertStayedOnSignup();
  });

  // -----------------------------------------------------------------------
  // VALIDAÇÕES NEGATIVAS — SENHA
  // -----------------------------------------------------------------------

  it('CT-068-cadastro-senhas-divergentes: senhas diferentes exibe erro de confirmação', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('teste@exemplo.com');
    signupPage.fillPassword(VALID_PASSWORD);
    signupPage.fillConfirmPassword('SenhaDiferente@123');
    signupPage.checkTerms();

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('As senhas precisam ser iguais');
    signupPage.assertStayedOnSignup();
  });

  it('CT-069-cadastro-senha-fraca-sem-maiuscula: senha sem letra maiúscula não atende às regras', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('teste@exemplo.com');
    signupPage.fillPassword('somente-minusculas1!');
    signupPage.fillConfirmPassword('somente-minusculas1!');
    signupPage.checkTerms();

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('A senha precisa atender a todos os requisitos');
    signupPage.assertStayedOnSignup();
  });

  it('CT-070-cadastro-senha-curta: senha com menos de 10 caracteres não atende às regras', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('teste@exemplo.com');
    signupPage.fillPassword('Curta@1');
    signupPage.fillConfirmPassword('Curta@1');
    signupPage.checkTerms();

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('A senha precisa atender a todos os requisitos');
    signupPage.assertStayedOnSignup();
  });

  it('CT-071-cadastro-senha-sem-especial: senha sem caractere especial não atende às regras', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('teste@exemplo.com');
    signupPage.fillPassword('SemEspecial1234');
    signupPage.fillConfirmPassword('SemEspecial1234');
    signupPage.checkTerms();

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('A senha precisa atender a todos os requisitos');
    signupPage.assertStayedOnSignup();
  });

  it('CT-072-cadastro-senha-sem-numero: senha sem número não atende às regras', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('teste@exemplo.com');
    signupPage.fillPassword('SemNumero@Abc');
    signupPage.fillConfirmPassword('SemNumero@Abc');
    signupPage.checkTerms();

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('A senha precisa atender a todos os requisitos');
    signupPage.assertStayedOnSignup();
  });

  // -----------------------------------------------------------------------
  // VALIDAÇÕES NEGATIVAS — TERMOS
  // -----------------------------------------------------------------------

  it('CT-073-cadastro-termos-nao-aceitos: submeter sem aceitar os termos exibe snackbar', () => {
    // Arrange
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('teste@exemplo.com');
    signupPage.fillPassword(VALID_PASSWORD);
    signupPage.fillConfirmPassword(VALID_PASSWORD);

    // Act
    signupPage.submit();

    // Assert
    signupPage.assertSnackbar('Você precisa aceitar os Termos de Uso para continuar.');
    signupPage.assertStayedOnSignup();
  });

  // -----------------------------------------------------------------------
  // VALIDAÇÕES NEGATIVAS — API
  // -----------------------------------------------------------------------

  it('CT-074-cadastro-email-duplicado: email já cadastrado exibe erro da API', () => {
    // Arrange
    cy.fixture('api/signup-error').then((fixture) => {
      cy.intercept('POST', /\/users(\?.*)?$/, {
        statusCode: 409,
        body: fixture,
      }).as('signupDuplicate');
    });
    signupPage.fillFullName('Nome Teste');
    signupPage.fillEmail('duplicado@exemplo.com');
    signupPage.fillPassword(VALID_PASSWORD);
    signupPage.fillConfirmPassword(VALID_PASSWORD);
    signupPage.checkTerms();

    // Act
    signupPage.submit();

    // Assert
    cy.wait('@signupDuplicate');
    signupPage.assertSnackbar('E-mail já cadastrado');
    signupPage.assertStayedOnSignup();
  });

  // -----------------------------------------------------------------------
  // NAVEGAÇÃO
  // -----------------------------------------------------------------------

  it('CT-075-cadastro-link-login: link já tem conta leva para a tela de login', () => {
    // Act
    cy.contains('a', /entrar|login/i).click();

    // Assert
    cy.url().should('include', '/login');
  });

  // -----------------------------------------------------------------------
  // REGRAS DE SENHA VISUAIS
  // -----------------------------------------------------------------------

  it('CT-076-cadastro-regras-senha-visiveis: ao digitar a senha as regras aparecem e completam conforme a entrada', () => {
    // Arrange
    signupPage.fillPassword('ab');

    // Assert — regras visíveis, nenhuma completa ainda
    signupPage.assertPasswordRuleVisible('minúscula');
    signupPage.assertPasswordRuleCompleted('minúscula');
    signupPage.assertPasswordRuleNotCompleted('maiúscula');

    // Act — completar todas as regras
    signupPage.fillPassword('A1!bcdefghij');

    // Assert
    signupPage.assertPasswordRuleCompleted('maiúscula');
    signupPage.assertPasswordRuleCompleted('10');
    signupPage.assertPasswordRuleCompleted('especial');
    signupPage.assertPasswordRuleCompleted('número');
  });
});