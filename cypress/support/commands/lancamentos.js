// Preenche o formulário de Novo Lançamento (a tela já precisa estar aberta)
Cypress.Commands.add('preencherLancamento', ({ tipo, valor, categoria, descricao }) => {
    cy.contains('[role="tab"]', tipo)
        .click()
        .should('have.attr', 'aria-selected', 'true')

    cy.get('#valor').type(valor)

    cy.get('#categoria').click()
    cy.contains('[role="option"]', categoria).click()
    cy.get('#categoria').should('contain', categoria)

    if (descricao) {
        cy.get('#descricao').type(descricao)
    }

    cy.contains('button', 'Usar agora').click()
})

// Preenche o formulário de Novo Lançamento de combustível (a tela já precisa estar aberta)
Cypress.Commands.add('preencherLancamentoCombustivel', ({ tipoCombustivel, precoLitro, litros, odometro, tanqueCheio, postoNome }) => {
    cy.get('#subcategoria').click()
    cy.contains('[role="option"]', tipoCombustivel).click()
    cy.get('#subcategoria').should('contain', tipoCombustivel)

    cy.get('#precoLitro').type(precoLitro)
    cy.get('#litros').type(litros)
    cy.get('#odometro').type(odometro)

    if (tanqueCheio) {
        cy.get('#tanqueCheio')
            .should('have.attr', 'aria-checked', 'false')
            .click()
            .should('have.attr', 'aria-checked', 'true')
    }

    if (postoNome) {
        cy.get('#postoNome').type(postoNome)
    }
})

// Salva e espera a confirmação do app
Cypress.Commands.add('salvarLancamento', () => {
    cy.contains('button', 'Salvar').click()
    cy.verificarToast('Lançamento criado com sucesso!')
})

// Acha o cartão de um lançamento na lista e o entrega ao próximo comando
Cypress.Commands.add('buscarLancamentoNaLista', (categoria, descricao) => {
    return cy.contains('span', `${categoria} - ${descricao}`)
        .should('be.visible')
        .closest(':has(button)')
})

// Abre a edição de um lançamento da lista
Cypress.Commands.add('abrirEdicaoLancamento', (categoria, descricao) => {
    cy.buscarLancamentoNaLista(categoria, descricao)
        .within(() => {
            // O botão de editar é o único do cartão sem title (achado de acessibilidade):
            // o outro botão tem title="Excluir" ou, se bloqueado, title="Apenas o último lançamento..."
            cy.get('button:not([title])').click()
        })
})

// Confirma a edição (tela de edição aberta) e espera o app gravar
Cypress.Commands.add('salvarEdicaoLancamento', () => {
    cy.intercept('PATCH', '/api/transactions/*').as('salvarEdicao')
    cy.contains('button', 'Atualizar').click()
    cy.wait('@salvarEdicao').its('response.statusCode').should('eq', 200)
    cy.verificarToast('Lançamento atualizado com sucesso!')
})

// Clica na lixeira de um lançamento da lista e espera o diálogo de confirmação
Cypress.Commands.add('abrirExclusaoLancamento', (categoria, descricao) => {
    cy.buscarLancamentoNaLista(categoria, descricao)
        .within(() => {
            cy.get('button[title="Excluir"]').click()
        })
    cy.get('[role="alertdialog"]')
        .should('be.visible')
        .and('contain', 'Excluir Lançamento?')
})

// Responde ao diálogo de exclusão: 'Excluir' ou 'Cancelar'
Cypress.Commands.add('responderExclusaoLancamento', (resposta) => {
    cy.get('[role="alertdialog"]').within(() => {
        cy.contains('button', resposta).click()
    })
    cy.get('[role="alertdialog"]').should('not.exist')
})

// Cria um abastecimento completo; hora opcional (sem ela, fica o horário atual)
Cypress.Commands.add('criarAbastecimento', (lancamento, combustivel, hora) => {
    cy.visit('/lancamentos/novo')
    cy.location('pathname').should('eq', '/lancamentos/novo')
    cy.preencherLancamento(lancamento)          // clica em "Usar agora"
    if (hora) {
        cy.get('#hora').clear().type(hora)      // sobrescreve o horário
    }
    cy.preencherLancamentoCombustivel(combustivel)
    cy.salvarLancamento()
})

// Exclui um lançamento pela tela e espera o app apagar (usado na limpeza)
Cypress.Commands.add('excluirLancamentoPelaTela', (categoria, descricao) => {
    cy.intercept('DELETE', '/api/transactions/*').as('limpeza')
    cy.abrirExclusaoLancamento(categoria, descricao)
    cy.responderExclusaoLancamento('Excluir')
    cy.wait('@limpeza').its('response.statusCode').should('eq', 200)
})

// Clica em excluir num lançamento da lista
Cypress.Commands.add('excluirLancamento', (categoria, descricao) => {
    cy.buscarLancamentoNaLista(categoria, descricao)
        .within(() => {
            cy.get('button[title="Excluir"]').click()
        })
})

// Limpeza: exclui pela tela todos os lançamentos de teste web (- Web Teste Cy) que podem ser excluídos.
// Combustíveis bloqueados são pulados; ao excluir o mais novo, o seguinte é liberado na próxima volta.
const SUFIXO_TESTE = '- Web Teste Cy'

const titulosDeTeste = ($body) =>
    $body.find('span').filter((_, el) =>
        el.children.length === 0 && el.textContent.trim().endsWith(SUFIXO_TESTE))

const titulosExcluiveis = ($body) =>
    titulosDeTeste($body).filter((_, el) =>
        Cypress.$(el).closest(':has(button)').find('button[title="Excluir"]').length > 0)

Cypress.Commands.add('excluirLancamentosDeTeste', () => {
    cy.intercept('GET', '/api/transactions').as('lista')
    cy.visit('/lancamentos')
    cy.wait('@lista')
    cy.get('button[title]').should('have.length.greaterThan', 0)   // espera a lista ser desenhada

    const excluirProximo = (limite = 50) => {
        cy.get('body').then(($body) => {
            const alvo = titulosExcluiveis($body).first()

            if (alvo.length === 0) {
                const bloqueados = titulosDeTeste($body).length
                cy.log(bloqueados
                    ? `Limpeza: ${bloqueados} lançamento(s) de teste bloqueado(s), não excluído(s)`
                    : 'Limpeza: nenhum lançamento de teste restante')
                return
            }
            if (limite === 0) {
                throw new Error('Limpeza: limite de 50 exclusões atingido; verifique a lista.')
            }

            const titulo = alvo.text().trim()
            const quantidadeAntes = titulosDeTeste($body).length
            const [categoria, ...resto] = titulo.split(' - ')

            cy.excluirLancamentoPelaTela(categoria, resto.join(' - '))

            // Espera a lista ter um lançamento de teste a menos antes da próxima volta
            cy.get('body').should(($b) => {
                expect(titulosDeTeste($b).length).to.eq(quantidadeAntes - 1)
            })

            excluirProximo(limite - 1)
        })
    }

    excluirProximo()
})

