const PaymentMessages = require('@app/messages/payment');
const PaymentInstructionParser = require('./parser');

/**
 * Payment Validator
 * Validates parsed instruction data against business rules
 */
class PaymentValidator {
  constructor() {
    this.supportedCurrencies = ['NGN', 'USD', 'GBP', 'GHS'];
  }

  /**
   * Find account by ID in accounts array
   * @param {Array} accounts - Array of account objects
   * @param {string} accountId - Account ID to find
   * @returns {Object|null} - Account object or null if not found
   */
  static findAccount(accounts, accountId) {
    if (!accounts || !Array.isArray(accounts)) {
      return null;
    }
    return accounts.find((acc) => acc.id === accountId) || null;
  }

  /**
   * Validate parsed instruction data
   * @param {Object} parsedData - Parsed instruction data
   * @param {Array} accounts - Array of account objects from request
   * @returns {Object|null} - Validation error object or null if valid
   */
  validate(parsedData, accounts) {
    if (!parsedData) {
      return {
        statusCode: 'SY03',
        statusReason: PaymentMessages.SY03,
      };
    }

    // Validate amount
    if (!parsedData.amount || parsedData.amount <= 0 || !Number.isInteger(parsedData.amount)) {
      return {
        statusCode: 'AM01',
        statusReason: PaymentMessages.AM01,
      };
    }

    // Validate currency is supported
    if (!parsedData.currency || !this.supportedCurrencies.includes(parsedData.currency)) {
      return {
        statusCode: 'CU02',
        statusReason: PaymentMessages.CU02,
      };
    }

    // Validate account IDs format
    if (!PaymentInstructionParser.isValidAccountId(parsedData.debitAccountId)) {
      return {
        statusCode: 'AC04',
        statusReason: PaymentMessages.AC04,
      };
    }

    if (!PaymentInstructionParser.isValidAccountId(parsedData.creditAccountId)) {
      return {
        statusCode: 'AC04',
        statusReason: PaymentMessages.AC04,
      };
    }

    // Validate accounts are different
    if (parsedData.debitAccountId === parsedData.creditAccountId) {
      return {
        statusCode: 'AC02',
        statusReason: PaymentMessages.AC02,
      };
    }

    // Find accounts in the provided accounts array
    const debitAccount = PaymentValidator.findAccount(accounts, parsedData.debitAccountId);
    const creditAccount = PaymentValidator.findAccount(accounts, parsedData.creditAccountId);

    // Validate debit account exists
    if (!debitAccount) {
      return {
        statusCode: 'AC03',
        statusReason: `${PaymentMessages.AC03}: ${parsedData.debitAccountId}`,
      };
    }

    // Validate credit account exists
    if (!creditAccount) {
      return {
        statusCode: 'AC03',
        statusReason: `${PaymentMessages.AC03}: ${parsedData.creditAccountId}`,
      };
    }

    // Validate currency match between accounts
    const debitCurrency = debitAccount.currency ? debitAccount.currency.toUpperCase() : null;
    const creditCurrency = creditAccount.currency ? creditAccount.currency.toUpperCase() : null;

    if (debitCurrency !== creditCurrency) {
      return {
        statusCode: 'CU01',
        statusReason: PaymentMessages.CU01,
      };
    }

    // Validate instruction currency matches account currencies
    if (parsedData.currency !== debitCurrency || parsedData.currency !== creditCurrency) {
      return {
        statusCode: 'CU01',
        statusReason: PaymentMessages.CU01,
      };
    }

    // Validate sufficient funds in debit account
    if (!debitAccount.balance || debitAccount.balance < parsedData.amount) {
      return {
        statusCode: 'AC01',
        statusReason: `${PaymentMessages.AC01}: Account ${parsedData.debitAccountId} has ${debitAccount.balance || 0} ${debitCurrency}, needs ${parsedData.amount} ${parsedData.currency}`,
      };
    }

    // Validate date format if provided
    if (parsedData.executeBy !== null && parsedData.executeBy !== undefined) {
      const dateResult = PaymentInstructionParser.parseDate(parsedData.executeBy);
      if (!dateResult) {
        return {
          statusCode: 'DT01',
          statusReason: PaymentMessages.DT01,
        };
      }
    }

    // All validations passed
    return null;
  }
}

module.exports = PaymentValidator;

