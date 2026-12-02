describe('Lançamentos', () => {

    // Uma vez, antes de todos os testes: começa com a lista sem dados de teste web
    before(() => {
        cy.login()
        cy.excluirLancamentosDeTeste()
    })

    // Dados dos abastecimentos dos CT08 e CT09
    // (o antigo às 00:01 de hoje; o novo no horário atual: se o teste rodar entre 00:00 e 00:01, os dois coincidem)
    const antigo = {
        tipo: 'Despesa',
        valor: '210.00',
        categoria: 'Combustível',
        descricao: 'Abastecimento antigo - Web Teste Cy',
    }
    const combustivelAntigo = {
        tipoCombustivel: 'Gasolina Comum',
        precoLitro: '6.00',
        litros: '35.00',
        odometro: '41000',
        tanqueCheio: true,
    }
    const novo = {
        tipo: 'Despesa',
        valor: '216.00',
        categoria: 'Combustível',
        descricao: 'Abastecimento novo - Web Teste Cy',
    }
    const combustivelNovo = {
        tipoCombustivel: 'Gasolina Comum',
        precoLitro: '6.00',
        litros: '36.00',
        odometro: '41350',
        tanqueCheio: true,
    }

    it('CT01 - Cria uma despesa de alimentação e mostra na lista', () => {
        const lancamento = {
            tipo: 'Despesa',
            valor: '42.50',
            categoria: 'Alimentação',
            descricao: 'Lançamento feito pela automação de testes - Web Teste Cy',
        }

        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')

        cy.preencherLancamento(lancamento)
        cy.salvarLancamento()

        cy.buscarLancamentoNaLista(lancamento.categoria, lancamento.descricao)
            .within(() => {
                cy.contains(`R$ ${lancamento.valor}`).should('be.visible')
            })
    })

    it('CT02 - Cria uma despesa de combustível e mostra na lista', () => {
        const lancamento = {
            tipo: 'Despesa',
            valor: '326.57',
            categoria: 'Combustível',
            descricao: 'Lançamento de combust feito pela automação de testes - Web Teste Cy',
        }

        const lancamentoCombustivel = {
            tipoCombustivel: 'Gasolina Aditivada',
            precoLitro: '6.99',
            litros: '46.72',
            odometro: '40047',
            tanqueCheio: true,
            postoNome: 'Posto Shell - Web Teste',
        }

        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')

        cy.preencherLancamento(lancamento)
        cy.preencherLancamentoCombustivel(lancamentoCombustivel)
        cy.salvarLancamento()

        cy.buscarLancamentoNaLista(lancamento.categoria, lancamento.descricao)
            .within(() => {
                cy.contains(`R$ ${lancamento.valor}`).should('be.visible')
            })


        // Limpeza: exclui o abastecimento criado (é o último, então a exclusão é permitida)
        cy.intercept('DELETE', '/api/transactions/*').as('limpeza')
        cy.abrirExclusaoLancamento(lancamento.categoria, lancamento.descricao)
        cy.responderExclusaoLancamento('Excluir')
        cy.wait('@limpeza').its('response.statusCode').should('eq', 200)
    })

    it('CT03 - Cria uma receita de Uber e mostra na lista', () => {
        const lancamento = {
            tipo: 'Receita',
            valor: '17.75',
            categoria: 'Uber',
            descricao: 'Lançamento de receita feito pela automação de testes - Web Teste Cy',
        }

        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')

        cy.preencherLancamento(lancamento)
        cy.salvarLancamento()

        cy.buscarLancamentoNaLista(lancamento.categoria, lancamento.descricao)
            .within(() => {
                cy.contains(`R$ ${lancamento.valor}`).should('be.visible')
            })
    })

    it('CT04 - Edita o valor e a descrição de uma despesa', () => {
        const original = {
            tipo: 'Despesa',
            valor: '44.50',
            categoria: 'Alimentação',
            descricao: 'Despesa para editar - Web Teste Cy',
        }
        const editado = {
            valor: '55.90',
            descricao: 'Despesa editada - Web Teste Cy',
        }

        // Prepara: cria o lançamento que este teste vai editar
        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')
        cy.preencherLancamento(original)
        cy.salvarLancamento()

        // Abre a edição e guarda o id do lançamento (servirá para a limpeza)
        cy.abrirEdicaoLancamento(original.categoria, original.descricao)
        cy.location('pathname')
            .should('match', /^\/lancamentos\/[a-z0-9]+$/)
            .and('not.eq', '/lancamentos/novo')
            .then((caminho) => caminho.split('/').pop())
            .as('idLancamento')

        // Edita valor e descrição
        cy.get('#valor').clear().type(editado.valor)
        cy.get('#descricao').clear().type(editado.descricao)
        cy.salvarEdicaoLancamento()

        // Confere: o cartão com a descrição nova mostra o valor novo
        cy.buscarLancamentoNaLista(original.categoria, editado.descricao)
            .within(() => {
                cy.contains(`R$ ${editado.valor}`).should('be.visible')
            })
        cy.contains('span', `${original.categoria} - ${original.descricao}`)
            .should('not.exist')
    })

    it('CT05 - Edita o valor e a descrição de uma receita de Uber', () => {
        const original = {
            tipo: 'Receita',
            valor: '17.75',
            categoria: 'Uber',
            descricao: 'Receita para editar - Web Teste Cy',
        }
        const editado = {
            valor: '23.40',
            descricao: 'Receita editada - Web Teste Cy',
        }

        // Prepara: cria a receita que este teste vai editar
        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')
        cy.preencherLancamento(original)
        cy.salvarLancamento()

        // Abre a edição e guarda o id do lançamento (servirá para a limpeza)
        cy.abrirEdicaoLancamento(original.categoria, original.descricao)
        cy.location('pathname')
            .should('match', /^\/lancamentos\/[a-z0-9]+$/)
            .and('not.eq', '/lancamentos/novo')
            .then((caminho) => caminho.split('/').pop())
            .as('idLancamento')

        // Edita valor e descrição
        cy.get('#valor').clear().type(editado.valor)
        cy.get('#descricao').clear().type(editado.descricao)
        cy.salvarEdicaoLancamento()

        // Confere: o cartão editado mostra os dados novos...
        cy.buscarLancamentoNaLista(original.categoria, editado.descricao)
            .within(() => {
                cy.contains(`R$ ${editado.valor}`).should('be.visible')
                cy.contains(`R$ ${original.valor}`).should('not.exist')
            })

        // ...e o lançamento original não existe mais (a edição não duplicou)
        cy.contains('span', `${original.categoria} - ${original.descricao}`)
            .should('not.exist')
    })

    it('CT06 - Exclui uma despesa pela tela', () => {
        const lancamento = {
            tipo: 'Despesa',
            valor: '31.20',
            categoria: 'Alimentação',
            descricao: 'Despesa para excluir - Web Teste Cy',
        }

        // Prepara: cria o lançamento que este teste vai excluir
        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')
        cy.preencherLancamento(lancamento)
        cy.salvarLancamento()

        // Abre a exclusão e confere que o diálogo mostra o lançamento certo
        cy.abrirExclusaoLancamento(lancamento.categoria, lancamento.descricao)
        cy.get('[role="alertdialog"]').within(() => {
            cy.contains(lancamento.categoria).should('be.visible')
            cy.contains(`R$ ${lancamento.valor}`).should('be.visible')
            cy.contains('Esta ação não pode ser desfeita.').should('be.visible')
        })

        // Confirma a exclusão e espera o app apagar
        cy.intercept('DELETE', '/api/transactions/*').as('excluir')
        cy.responderExclusaoLancamento('Excluir')
        cy.wait('@excluir').its('response.statusCode').should('eq', 200)
        cy.verificarToast('Despesa excluída com sucesso!')

        // Confere: o cartão sumiu da lista
        cy.contains('span', `${lancamento.categoria} - ${lancamento.descricao}`).should('not.exist')
    })

    it('CT07 - Cancela a exclusão e o lançamento continua na lista', () => {
        const lancamento = {
            tipo: 'Despesa',
            valor: '18.90',
            categoria: 'Manutenção',
            descricao: 'Despesa para cancelar exclusão - Web Teste Cy',
        }

        // Prepara: cria o lançamento deste teste
        cy.visit('/lancamentos/novo')
        cy.location('pathname').should('eq', '/lancamentos/novo')
        cy.preencherLancamento(lancamento)
        cy.salvarLancamento()

        // Abre a exclusão e desiste
        cy.intercept('DELETE', '/api/transactions/*').as('excluir')
        cy.abrirExclusaoLancamento(lancamento.categoria, lancamento.descricao)
        cy.responderExclusaoLancamento('Cancelar')

        // Confere: nenhuma exclusão foi enviada (precisa vir ANTES da limpeza,
        // que também é capturada por este intercept)
        cy.get('@excluir.all').should('have.length', 0)

        // ...e o lançamento continua na lista, com o mesmo valor
        cy.buscarLancamentoNaLista(lancamento.categoria, lancamento.descricao)
            .within(() => {
                cy.contains(`R$ ${lancamento.valor}`).should('be.visible')
            })

        // Limpeza: exclui pela tela o lançamento criado por este teste
        cy.intercept('DELETE', '/api/transactions/*').as('limpeza')
        cy.abrirExclusaoLancamento(lancamento.categoria, lancamento.descricao)
        cy.responderExclusaoLancamento('Excluir')
        cy.wait('@limpeza').its('response.statusCode').should('eq', 200)
        cy.contains('span', `${lancamento.categoria} - ${lancamento.descricao}`).should('not.exist')
    })

    it('CT08 - Só o último abastecimento pode ser excluído', () => {
        cy.criarAbastecimento(antigo, combustivelAntigo, '00:01')
        cy.criarAbastecimento(novo, combustivelNovo)

        // O antigo tem o cadeado desabilitado no lugar da lixeira
        cy.buscarLancamentoNaLista(antigo.categoria, antigo.descricao)
            .within(() => {
                cy.get('button[title="Apenas o último lançamento de combustível pode ser excluído"]')
                    .should('be.disabled')
                cy.get('button[title="Excluir"]').should('not.exist')
            })

        // O novo tem a lixeira habilitada
        cy.buscarLancamentoNaLista(novo.categoria, novo.descricao)
            .within(() => {
                cy.get('button[title="Excluir"]').should('be.enabled')
            })

        // Ao excluir o novo, o antigo vira o último e é liberado (a regra no sentido positivo)
        cy.excluirLancamentoPelaTela(novo.categoria, novo.descricao)
        cy.buscarLancamentoNaLista(antigo.categoria, antigo.descricao)
            .within(() => {
                cy.get('button[title="Excluir"]').should('be.enabled')
            })

        // Limpeza: agora o antigo pode ser excluído
        cy.excluirLancamentoPelaTela(antigo.categoria, antigo.descricao)
    })

    it('CT09 - Abastecimento que não é o último não pode ser editado', () => {
        cy.criarAbastecimento(antigo, combustivelAntigo, '00:01')
        cy.criarAbastecimento(novo, combustivelNovo)

        // Abre a edição do antigo: o odômetro aparece bloqueado
        cy.abrirEdicaoLancamento(antigo.categoria, antigo.descricao)
        cy.contains('Odômetro bloqueado').should('be.visible')

        // Tenta alterar o valor e atualizar
        cy.intercept('PATCH', '/api/transactions/*').as('editar')
        cy.get('#valor').clear().type('999.99')
        cy.contains('button', 'Atualizar').click()

        // O bloqueio é feito pela API: a tela envia a alteração e o servidor recusa
        cy.wait('@editar').its('response.statusCode').should('eq', 400)

        // O app recusa com o diálogo de validação
        cy.get('[role="alertdialog"]').within(() => {
            cy.contains('Validação de Lançamento').should('be.visible')
            cy.contains('Não é possível alterar o odômetro pois existem lançamentos posteriores.')
                .should('be.visible')
            cy.contains('button', 'OK, entendi').click()
        })
        cy.get('[role="alertdialog"]').should('not.exist')
        cy.get('@editar.all').then((requisicoes) => {
            cy.log(`PATCH enviados: ${requisicoes.length}`)   // descoberta: bloqueio na tela (0) ou na API (1)?
        })

        // Confere na lista: o antigo continua com o valor original
        cy.visit('/lancamentos')
        cy.buscarLancamentoNaLista(antigo.categoria, antigo.descricao)
            .within(() => {
                cy.contains(`R$ ${antigo.valor}`).should('be.visible')
                cy.contains('R$ 999.99').should('not.exist')
            })

        // Limpeza: do mais novo para o mais antigo
        cy.excluirLancamentoPelaTela(novo.categoria, novo.descricao)
        cy.excluirLancamentoPelaTela(antigo.categoria, antigo.descricao)
    })

})
