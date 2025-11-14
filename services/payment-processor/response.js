/**
 * Response Builder
 * Builds standardized response objects for payment instructions
 */
class ResponseBuilder {
  /**
   * Filter and order accounts based on transaction accounts
   * Maintains the order from the original accounts array
   * @param {Array} allAccounts - All accounts from request
   * @param {string} debitAccountId - Debit account ID
   * @param {string} creditAccountId - Credit account ID
   * @returns {Array} - Filtered and ordered accounts array
   */
  static getTransactionAccounts(allAccounts, debitAccountId, creditAccountId) {
    if (!allAccounts || !Array.isArray(allAccounts)) {
      return [];
    }

    const accountMap = new Map();
    allAccounts.forEach((account) => {
      accountMap.set(account.id, account);
    });

    const debitAccount = accountMap.get(debitAccountId);
    const creditAccount = accountMap.get(creditAccountId);

    const result = [];

    // Maintain order from original array
    allAccounts.forEach((account) => {
      if (account.id === debitAccountId || account.id === creditAccountId) {
        const accountToAdd = account.id === debitAccountId ? debitAccount : creditAccount;
        if (accountToAdd) {
          result.push({
            id: accountToAdd.id,
            balance: accountToAdd.balance,
            balance_before: accountToAdd.balance_before !== undefined
              ? accountToAdd.balance_before
              : accountToAdd.balance,
            currency: accountToAdd.currency ? accountToAdd.currency.toUpperCase() : null,
          });
        }
      }
    });

    return result;
  }

  /**
   * Build success/pending response
   * @param {Object} parsedData - Parsed instruction data
   * @param {Object} executionResult - Execution result from TransactionExecutor
   * @param {Array} originalAccounts - Original accounts from request
   * @returns {Object} - Formatted response
   */
  static buildSuccessResponse(parsedData, executionResult, originalAccounts) {
    const transactionAccounts = this.getTransactionAccounts(
      executionResult.accounts,
      parsedData.debitAccountId,
      parsedData.creditAccountId
    );

    return {
      type: parsedData.type,
      amount: parsedData.amount,
      currency: parsedData.currency,
      debit_account: parsedData.debitAccountId,
      credit_account: parsedData.creditAccountId,
      execute_by: parsedData.executeBy || null,
      status: executionResult.status,
      status_reason: executionResult.statusReason,
      status_code: executionResult.statusCode,
      accounts: transactionAccounts,
    };
  }

  /**
   * Build error response
   * @param {Object} parsedData - Parsed instruction data (may be null)
   * @param {Object} validationError - Validation error object
   * @param {Array} originalAccounts - Original accounts from request
   * @returns {Object} - Formatted error response
   */
  static buildErrorResponse(parsedData, validationError, originalAccounts) {
    // If instruction is completely unparseable
    if (!parsedData) {
      return {
        type: null,
        amount: null,
        currency: null,
        debit_account: null,
        credit_account: null,
        execute_by: null,
        status: 'failed',
        status_reason: validationError.statusReason,
        status_code: validationError.statusCode,
        accounts: [],
      };
    }

    // If parseable but validation failed
    const transactionAccounts = this.getTransactionAccounts(
      originalAccounts,
      parsedData.debitAccountId,
      parsedData.creditAccountId
    );

    // Ensure balance_before is set for error responses
    const accountsWithBalanceBefore = transactionAccounts.map((account) => ({
      ...account,
      balance_before: account.balance_before !== undefined
        ? account.balance_before
        : account.balance,
      balance: account.balance, // Keep original balance for failed transactions
    }));

    return {
      type: parsedData.type,
      amount: parsedData.amount,
      currency: parsedData.currency,
      debit_account: parsedData.debitAccountId,
      credit_account: parsedData.creditAccountId,
      execute_by: parsedData.executeBy || null,
      status: 'failed',
      status_reason: validationError.statusReason,
      status_code: validationError.statusCode,
      accounts: accountsWithBalanceBefore,
    };
  }
}

module.exports = ResponseBuilder;

