const { appLogger } = require('@app-core/logger');
const PaymentInstructionParser = require('./parser');
const PaymentValidator = require('./validator');
const TransactionExecutor = require('./executor');
const ResponseBuilder = require('./response');
const PaymentMessages = require('@app/messages/payment');

/**
 * Process payment instruction
 * Orchestrates parsing, validation, and execution
 * @param {Object} serviceData - Request data containing accounts and instruction
 * @param {Object} options - Optional service options
 * @returns {Object} - Response object with transaction details
 */
async function processInstruction(serviceData, options = {}) {
  let response;

  try {
    const { accounts, instruction } = serviceData;

    // Validate input structure
    if (!accounts || !Array.isArray(accounts)) {
      appLogger.warn({ serviceData }, 'invalid-accounts-array');
      response = ResponseBuilder.buildErrorResponse(
        null,
        {
          statusCode: 'SY03',
          statusReason: PaymentMessages.SY03,
        },
        []
      );
      return response;
    }

    if (!instruction || typeof instruction !== 'string') {
      appLogger.warn({ serviceData }, 'invalid-instruction-string');
      response = ResponseBuilder.buildErrorResponse(
        null,
        {
          statusCode: 'SY03',
          statusReason: PaymentMessages.SY03,
        },
        accounts
      );
      return response;
    }

    appLogger.info({ instruction }, 'parsing-instruction-start');

    // Parse instruction
    const parser = new PaymentInstructionParser();
    const parsedData = parser.parse(instruction);

    if (!parsedData) {
      appLogger.warn({ instruction }, 'instruction-parse-failed');
      response = ResponseBuilder.buildErrorResponse(
        null,
        {
          statusCode: 'SY03',
          statusReason: PaymentMessages.SY03,
        },
        accounts
      );
      return response;
    }

    appLogger.info({ parsedData }, 'instruction-parsed-successfully');

    // Validate parsed data
    const validator = new PaymentValidator();
    const validationError = validator.validate(parsedData, accounts);

    if (validationError) {
      appLogger.warn({ parsedData, validationError }, 'validation-failed');
      response = ResponseBuilder.buildErrorResponse(
        parsedData,
        validationError,
        accounts
      );
      return response;
    }

    appLogger.info({ parsedData }, 'validation-passed');

    // Execute transaction
    const executionResult = TransactionExecutor.process(parsedData, accounts);

    appLogger.info(
      { parsedData, executionResult },
      `transaction-${executionResult.status}`
    );

    // Build success response
    response = ResponseBuilder.buildSuccessResponse(
      parsedData,
      executionResult,
      accounts
    );

    return response;
  } catch (error) {
    appLogger.error({ error, serviceData }, 'process-instruction-error');
    response = ResponseBuilder.buildErrorResponse(
      null,
      {
        statusCode: 'SY03',
        statusReason: PaymentMessages.SY03,
      },
      serviceData.accounts || []
    );
    return response;
  }
}

module.exports = processInstruction;

