const PaymentInstructionParser = require('./parser');
const PaymentMessages = require('@app/messages/payment');

/**
 * Transaction Executor
 * Handles transaction execution and date-based scheduling
 */
class TransactionExecutor {
  /**
   * Compare two dates (YYYY-MM-DD format) using UTC
   * Returns: -1 if date1 < date2, 0 if equal, 1 if date1 > date2
   * @param {string} date1Str - First date string
   * @param {string} date2Str - Second date string
   * @returns {number} - Comparison result
   */
  static compareDates(date1Str, date2Str) {
    const date1 = PaymentInstructionParser.parseDate(date1Str);
    const date2 = PaymentInstructionParser.parseDate(date2Str);

    if (!date1 || !date2) {
      return 0;
    }

    if (date1.year !== date2.year) {
      return date1.year < date2.year ? -1 : 1;
    }
    if (date1.month !== date2.month) {
      return date1.month < date2.month ? -1 : 1;
    }
    if (date1.day !== date2.day) {
      return date1.day < date2.day ? -1 : 1;
    }

    return 0;
  }

  /**
   * Get current UTC date as YYYY-MM-DD string
   * @returns {string} - Current date string
   */
  static getCurrentUTCDate() {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Check if transaction should execute immediately or be scheduled
   * @param {string|null} executeBy - Execution date or null
   * @returns {Object} - {shouldExecute: boolean, status: string, statusCode: string}
   */
  static determineExecutionStatus(executeBy) {
    // If no date provided, execute immediately
    if (!executeBy) {
      return {
        shouldExecute: true,
        status: 'successful',
        statusCode: 'AP00',
        statusReason: PaymentMessages.AP00,
      };
    }

    const currentDate = this.getCurrentUTCDate();
    const comparison = this.compareDates(executeBy, currentDate);

    // If executeBy <= current date, execute immediately
    if (comparison <= 0) {
      return {
        shouldExecute: true,
        status: 'successful',
        statusCode: 'AP00',
        statusReason: PaymentMessages.AP00,
      };
    }

    // If executeBy > current date, schedule for future
    return {
      shouldExecute: false,
      status: 'pending',
      statusCode: 'AP02',
      statusReason: PaymentMessages.AP02,
    };
  }

  /**
   * Execute transaction on accounts
   * Updates balances for debit and credit accounts
   * @param {Object} parsedData - Parsed instruction data
   * @param {Array} accounts - Array of account objects
   * @returns {Array} - Updated accounts array with balance_before preserved
   */
  static executeTransaction(parsedData, accounts) {
    const updatedAccounts = accounts.map((account) => {
      const accountCopy = { ...account };
      accountCopy.balance_before = account.balance;

      if (account.id === parsedData.debitAccountId) {
        accountCopy.balance = account.balance - parsedData.amount;
      } else if (account.id === parsedData.creditAccountId) {
        accountCopy.balance = account.balance + parsedData.amount;
      }

      return accountCopy;
    });

    return updatedAccounts;
  }

  /**
   * Process transaction execution
   * @param {Object} parsedData - Parsed instruction data
   * @param {Array} accounts - Array of account objects
   * @returns {Object} - Execution result with status and updated accounts
   */
  static process(parsedData, accounts) {
    const executionStatus = this.determineExecutionStatus(parsedData.executeBy);

    let updatedAccounts = accounts.map((account) => ({
      ...account,
      balance_before: account.balance,
    }));

    if (executionStatus.shouldExecute) {
      updatedAccounts = this.executeTransaction(parsedData, accounts);
    }

    return {
      ...executionStatus,
      accounts: updatedAccounts,
    };
  }
}

module.exports = TransactionExecutor;

