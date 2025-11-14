/**
 * Tokenizer for payment instructions
 * Normalizes whitespace and splits instruction into tokens
 * Uses only string methods - no regex
 */
class InstructionTokenizer {
  /**
   * Normalize whitespace in instruction string
   * Replaces multiple spaces/tabs with single space
   * @param {string} instruction - Raw instruction string
   * @returns {string} - Normalized instruction
   */
  static normalizeWhitespace(instruction) {
    if (!instruction || typeof instruction !== 'string') {
      return '';
    }

    let normalized = instruction.trim();
    let previousLength = 0;

    // Replace multiple spaces with single space iteratively
    while (normalized.length !== previousLength) {
      previousLength = normalized.length;
      normalized = normalized.replace('  ', ' ');
      normalized = normalized.replace('\t', ' ');
      normalized = normalized.replace('\n', ' ');
      normalized = normalized.replace('\r', ' ');
    }

    return normalized.trim();
  }

  /**
   * Tokenize instruction into array of words
   * @param {string} instruction - Normalized instruction string
   * @returns {string[]} - Array of tokens
   */
  static tokenize(instruction) {
    const normalized = this.normalizeWhitespace(instruction);
    if (!normalized) {
      return [];
    }

    return normalized.split(' ').filter((token) => token.length > 0);
  }

  /**
   * Join tokens back into string with single spaces
   * @param {string[]} tokens - Array of tokens
   * @returns {string} - Joined string
   */
  static join(tokens) {
    return tokens.join(' ');
  }
}

module.exports = InstructionTokenizer;

