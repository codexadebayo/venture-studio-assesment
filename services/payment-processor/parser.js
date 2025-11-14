const InstructionTokenizer = require('./tokenizer');
const PaymentMessages = require('@app/messages/payment');

/**
 * Payment Instruction Parser
 * Parses DEBIT and CREDIT instruction formats without using regex
 */
class PaymentInstructionParser {
  constructor() {
    this.supportedCurrencies = ['NGN', 'USD', 'GBP', 'GHS'];
  }

  /**
   * Check if a string is a valid keyword (case-insensitive)
   * @param {string} token - Token to check
   * @param {string} keyword - Keyword to match
   * @returns {boolean}
   */
  static isKeyword(token, keyword) {
    if (!token || !keyword) return false;
    return token.toLowerCase() === keyword.toLowerCase();
  }

  /**
   * Check if a string is a valid positive integer
   * @param {string} str - String to check
   * @returns {boolean}
   */
  static isValidPositiveInteger(str) {
    if (!str || typeof str !== 'string') return false;
    if (str.length === 0) return false;

    // Check if all characters are digits
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      if (char < '0' || char > '9') {
        return false;
      }
    }

    // Check if it's a valid positive integer (not starting with 0 unless it's just "0")
    if (str.length > 1 && str[0] === '0') {
      return false;
    }

    const num = parseInt(str, 10);
    return !Number.isNaN(num) && num > 0;
  }

  /**
   * Check if a string is a valid currency code format (3 uppercase letters)
   * Used by parser to validate format, not supported currencies
   * @param {string} str - String to check
   * @returns {boolean}
   */
  static isValidCurrencyFormat(str) {
    if (!str || typeof str !== 'string') return false;
    if (str.length !== 3) return false;
    
    // Check if all characters are letters
    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      const isLetter = (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z');
      if (!isLetter) return false;
    }
    
    return true;
  }

  /**
   * Check if a string is a supported currency code
   * Used by validator to check if currency is in supported list
   * @param {string} str - String to check
   * @returns {boolean}
   */
  isValidCurrency(str) {
    if (!str || typeof str !== 'string') return false;
    const upper = str.toUpperCase();
    return this.supportedCurrencies.includes(upper);
  }

  /**
   * Check if a string is a valid account ID
   * Account ID can contain letters, numbers, hyphens, periods, and @ symbols
   * @param {string} str - String to check
   * @returns {boolean}
   */
  static isValidAccountId(str) {
    if (!str || typeof str !== 'string') return false;
    if (str.length === 0) return false;

    for (let i = 0; i < str.length; i++) {
      const char = str[i];
      const isLetter = (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z');
      const isDigit = char >= '0' && char <= '9';
      const isAllowed = char === '-' || char === '.' || char === '@';

      if (!isLetter && !isDigit && !isAllowed) {
        return false;
      }
    }

    return true;
  }

  /**
   * Parse date string in YYYY-MM-DD format
   * @param {string} dateStr - Date string to parse
   * @returns {Object|null} - {year, month, day} or null if invalid
   */
  static parseDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return null;

    const parts = dateStr.split('-');
    if (parts.length !== 3) return null;

    const [yearStr, monthStr, dayStr] = parts;

    // Check if all parts are numeric and correct length
    if (yearStr.length !== 4 || monthStr.length !== 2 || dayStr.length !== 2) {
      return null;
    }

    // Check if all characters are digits
    const allDigits = (str) => {
      for (let i = 0; i < str.length; i++) {
        if (str[i] < '0' || str[i] > '9') return false;
      }
      return true;
    };

    if (!allDigits(yearStr) || !allDigits(monthStr) || !allDigits(dayStr)) {
      return null;
    }

    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);

    if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
      return null;
    }

    // Basic validation
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }

    return { year, month, day, dateStr };
  }

  /**
   * Find keyword position in tokens array (case-insensitive)
   * @param {string[]} tokens - Array of tokens
   * @param {string} keyword - Keyword to find
   * @param {number} startIndex - Starting index
   * @returns {number} - Index of keyword or -1 if not found
   */
  static findKeyword(tokens, keyword, startIndex = 0) {
    for (let i = startIndex; i < tokens.length; i++) {
      if (this.isKeyword(tokens[i], keyword)) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Parse DEBIT format: DEBIT [amount] [currency] FROM ACCOUNT [id] FOR CREDIT TO ACCOUNT [id] [ON [date]]
   * @param {string[]} tokens - Tokenized instruction
   * @returns {Object|null} - Parsed data or null if invalid
   */
  parseDebitFormat(tokens) {
    let index = 0;

    // Check DEBIT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'DEBIT')) {
      return null;
    }
    index++;

    // Parse amount
    if (index >= tokens.length) return null;
    const amountStr = tokens[index];
    if (!PaymentInstructionParser.isValidPositiveInteger(amountStr)) {
      return null;
    }
    const amount = parseInt(amountStr, 10);
    index++;

    // Parse currency (check format only, not if supported)
    if (index >= tokens.length) return null;
    const currencyStr = tokens[index];
    if (!PaymentInstructionParser.isValidCurrencyFormat(currencyStr)) {
      return null;
    }
    const currency = currencyStr.toUpperCase();
    index++;

    // Check FROM keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'FROM')) {
      return null;
    }
    index++;

    // Check ACCOUNT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'ACCOUNT')) {
      return null;
    }
    index++;

    // Parse debit account ID
    if (index >= tokens.length) return null;
    const debitAccountId = tokens[index];
    if (!PaymentInstructionParser.isValidAccountId(debitAccountId)) {
      return null;
    }
    index++;

    // Check FOR keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'FOR')) {
      return null;
    }
    index++;

    // Check CREDIT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'CREDIT')) {
      return null;
    }
    index++;

    // Check TO keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'TO')) {
      return null;
    }
    index++;

    // Check ACCOUNT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'ACCOUNT')) {
      return null;
    }
    index++;

    // Parse credit account ID
    if (index >= tokens.length) return null;
    const creditAccountId = tokens[index];
    if (!PaymentInstructionParser.isValidAccountId(creditAccountId)) {
      return null;
    }
    index++;

    // Parse optional ON date
    let executeBy = null;
    if (index < tokens.length) {
      if (PaymentInstructionParser.isKeyword(tokens[index], 'ON')) {
        index++;
        if (index < tokens.length) {
          const dateResult = PaymentInstructionParser.parseDate(tokens[index]);
          if (dateResult) {
            executeBy = dateResult.dateStr;
            index++;
          } else {
            return null; // Invalid date format
          }
        } else {
          return null; // ON keyword without date
        }
      }
    }

    // Check if there are extra tokens
    if (index < tokens.length) {
      return null; // Extra tokens found
    }

    return {
      type: 'DEBIT',
      amount,
      currency,
      debitAccountId,
      creditAccountId,
      executeBy,
    };
  }

  /**
   * Parse CREDIT format: CREDIT [amount] [currency] TO ACCOUNT [id] FOR DEBIT FROM ACCOUNT [id] [ON [date]]
   * @param {string[]} tokens - Tokenized instruction
   * @returns {Object|null} - Parsed data or null if invalid
   */
  parseCreditFormat(tokens) {
    let index = 0;

    // Check CREDIT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'CREDIT')) {
      return null;
    }
    index++;

    // Parse amount
    if (index >= tokens.length) return null;
    const amountStr = tokens[index];
    if (!PaymentInstructionParser.isValidPositiveInteger(amountStr)) {
      return null;
    }
    const amount = parseInt(amountStr, 10);
    index++;

    // Parse currency (check format only, not if supported)
    if (index >= tokens.length) return null;
    const currencyStr = tokens[index];
    if (!PaymentInstructionParser.isValidCurrencyFormat(currencyStr)) {
      return null;
    }
    const currency = currencyStr.toUpperCase();
    index++;

    // Check TO keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'TO')) {
      return null;
    }
    index++;

    // Check ACCOUNT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'ACCOUNT')) {
      return null;
    }
    index++;

    // Parse credit account ID
    if (index >= tokens.length) return null;
    const creditAccountId = tokens[index];
    if (!PaymentInstructionParser.isValidAccountId(creditAccountId)) {
      return null;
    }
    index++;

    // Check FOR keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'FOR')) {
      return null;
    }
    index++;

    // Check DEBIT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'DEBIT')) {
      return null;
    }
    index++;

    // Check FROM keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'FROM')) {
      return null;
    }
    index++;

    // Check ACCOUNT keyword
    if (index >= tokens.length || !PaymentInstructionParser.isKeyword(tokens[index], 'ACCOUNT')) {
      return null;
    }
    index++;

    // Parse debit account ID
    if (index >= tokens.length) return null;
    const debitAccountId = tokens[index];
    if (!PaymentInstructionParser.isValidAccountId(debitAccountId)) {
      return null;
    }
    index++;

    // Parse optional ON date
    let executeBy = null;
    if (index < tokens.length) {
      if (PaymentInstructionParser.isKeyword(tokens[index], 'ON')) {
        index++;
        if (index < tokens.length) {
          const dateResult = PaymentInstructionParser.parseDate(tokens[index]);
          if (dateResult) {
            executeBy = dateResult.dateStr;
            index++;
          } else {
            return null; // Invalid date format
          }
        } else {
          return null; // ON keyword without date
        }
      }
    }

    // Check if there are extra tokens
    if (index < tokens.length) {
      return null; // Extra tokens found
    }

    return {
      type: 'CREDIT',
      amount,
      currency,
      debitAccountId,
      creditAccountId,
      executeBy,
    };
  }

  /**
   * Parse instruction string
   * @param {string} instruction - Instruction string
   * @returns {Object|null} - Parsed data or null if unparseable
   */
  parse(instruction) {
    if (!instruction || typeof instruction !== 'string') {
      return null;
    }

    const tokens = InstructionTokenizer.tokenize(instruction);
    if (tokens.length === 0) {
      return null;
    }

    // Try DEBIT format first
    const debitResult = this.parseDebitFormat(tokens);
    if (debitResult) {
      return debitResult;
    }

    // Try CREDIT format
    const creditResult = this.parseCreditFormat(tokens);
    if (creditResult) {
      return creditResult;
    }

    // Neither format matched
    return null;
  }
}

module.exports = PaymentInstructionParser;

