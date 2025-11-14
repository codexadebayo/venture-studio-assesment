module.exports = {
  // Success codes
  AP00: 'Transaction executed successfully',
  AP02: 'Transaction scheduled for future execution',

  // Amount validation
  AM01: 'Amount must be a positive integer',

  // Currency validation
  CU01: 'Account currency mismatch',
  CU02: 'Unsupported currency. Only NGN, USD, GBP, and GHS are supported',

  // Account validation
  AC01: 'Insufficient funds in debit account',
  AC02: 'Debit and credit accounts cannot be the same',
  AC03: 'Account not found',
  AC04: 'Invalid account ID format',

  // Date validation
  DT01: 'Invalid date format. Date must be in YYYY-MM-DD format',

  // Syntax validation
  SY01: 'Missing required keyword',
  SY02: 'Invalid keyword order',
  SY03: 'Malformed instruction: unable to parse keywords',
};

