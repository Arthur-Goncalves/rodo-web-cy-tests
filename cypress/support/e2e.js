// ***********************************************************
// This example support/e2e.js is processed and
// loaded automatically before your test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************


const { addClerkCommands } = require('@clerk/testing/cypress')

addClerkCommands({ Cypress, cy })

// Comandos do projeto: os comuns primeiro, depois um arquivo por assunto
require('./commands.js')
require('./commands/login')
require('./commands/lancamentos')