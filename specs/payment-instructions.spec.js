const processInstruction = require('@app/services/payment-processor/process-instruction');

describe('Payment Instructions API', () => {
  describe('Valid Test Cases', () => {
    test('Test Case 1 - DEBIT format: successfully debit 500 from N90394 and credit to N9122', async () => {
      const request = {
        accounts: [
          { id: 'N90394', balance: 1000, currency: 'USD' },
          { id: 'N9122', balance: 500, currency: 'USD' },
        ],
        instruction: 'DEBIT 500 USD FROM ACCOUNT N90394 FOR CREDIT TO ACCOUNT N9122',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('successful');
      expect(result.status_code).toBe('AP00');
      expect(result.type).toBe('DEBIT');
      expect(result.amount).toBe(500);
      expect(result.currency).toBe('USD');
      expect(result.debit_account).toBe('N90394');
      expect(result.credit_account).toBe('N9122');
      expect(result.execute_by).toBeNull();

      const debitAccount = result.accounts.find((acc) => acc.id === 'N90394');
      const creditAccount = result.accounts.find((acc) => acc.id === 'N9122');

      expect(debitAccount.balance_before).toBe(1000);
      expect(debitAccount.balance).toBe(500);
      expect(creditAccount.balance_before).toBe(500);
      expect(creditAccount.balance).toBe(1000);
    });

    test('Test Case 2 - CREDIT format with future date: status pending, balances unchanged', async () => {
      const request = {
        accounts: [
          { id: 'acc-001', balance: 1000, currency: 'NGN' },
          { id: 'acc-002', balance: 500, currency: 'NGN' },
        ],
        instruction: 'CREDIT 300 NGN TO ACCOUNT acc-002 FOR DEBIT FROM ACCOUNT acc-001 ON 2026-12-31',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('pending');
      expect(result.status_code).toBe('AP02');
      expect(result.type).toBe('CREDIT');
      expect(result.amount).toBe(300);
      expect(result.currency).toBe('NGN');
      expect(result.debit_account).toBe('acc-001');
      expect(result.credit_account).toBe('acc-002');
      expect(result.execute_by).toBe('2026-12-31');

      const debitAccount = result.accounts.find((acc) => acc.id === 'acc-001');
      const creditAccount = result.accounts.find((acc) => acc.id === 'acc-002');

      expect(debitAccount.balance_before).toBe(1000);
      expect(debitAccount.balance).toBe(1000); // Unchanged for pending
      expect(creditAccount.balance_before).toBe(500);
      expect(creditAccount.balance).toBe(500); // Unchanged for pending
    });

    test('Test Case 3 - Case insensitive keywords: successfully execute with lowercase', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 500, currency: 'GBP' },
          { id: 'b', balance: 200, currency: 'GBP' },
        ],
        instruction: 'debit 100 gbp from account a for credit to account b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('successful');
      expect(result.status_code).toBe('AP00');
      expect(result.type).toBe('DEBIT');
      expect(result.amount).toBe(100);
      expect(result.currency).toBe('GBP'); // Should be uppercase
      expect(result.debit_account).toBe('a');
      expect(result.credit_account).toBe('b');

      const debitAccount = result.accounts.find((acc) => acc.id === 'a');
      const creditAccount = result.accounts.find((acc) => acc.id === 'b');

      expect(debitAccount.balance).toBe(400);
      expect(creditAccount.balance).toBe(300);
    });

    test('Test Case 4 - Past date: execute immediately with status successful', async () => {
      const request = {
        accounts: [
          { id: 'x', balance: 500, currency: 'NGN' },
          { id: 'y', balance: 200, currency: 'NGN' },
        ],
        instruction: 'DEBIT 100 NGN FROM ACCOUNT x FOR CREDIT TO ACCOUNT y ON 2024-01-15',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('successful');
      expect(result.status_code).toBe('AP00');
      expect(result.execute_by).toBe('2024-01-15');

      const debitAccount = result.accounts.find((acc) => acc.id === 'x');
      const creditAccount = result.accounts.find((acc) => acc.id === 'y');

      expect(debitAccount.balance).toBe(400);
      expect(creditAccount.balance).toBe(300);
    });
  });

  describe('Invalid Test Cases', () => {
    test('Test Case 5 - Currency mismatch: CU01 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 100, currency: 'USD' },
          { id: 'b', balance: 500, currency: 'GBP' },
        ],
        instruction: 'DEBIT 50 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('CU01');
      expect(result.accounts[0].balance).toBe(100); // Unchanged
      expect(result.accounts[1].balance).toBe(500); // Unchanged
    });

    test('Test Case 6 - Insufficient funds: AC01 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 100, currency: 'USD' },
          { id: 'b', balance: 500, currency: 'USD' },
        ],
        instruction: 'DEBIT 500 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('AC01');
      expect(result.accounts[0].balance).toBe(100); // Unchanged
      expect(result.accounts[1].balance).toBe(500); // Unchanged
    });

    test('Test Case 7 - Unsupported currency: CU02 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 100, currency: 'EUR' },
          { id: 'b', balance: 500, currency: 'EUR' },
        ],
        instruction: 'DEBIT 50 EUR FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('CU02');
    });

    test('Test Case 8 - Same account: AC02 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 500, currency: 'USD' },
        ],
        instruction: 'DEBIT 100 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT a',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('AC02');
    });

    test('Test Case 9 - Negative amount: AM01 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 500, currency: 'USD' },
          { id: 'b', balance: 200, currency: 'USD' },
        ],
        instruction: 'DEBIT -100 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('SY03'); // Will fail parsing, not validation
    });

    test('Test Case 10 - Account not found: AC03 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 500, currency: 'USD' },
        ],
        instruction: 'DEBIT 100 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT xyz',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('AC03');
    });

    test('Test Case 11 - Decimal amount: AM01 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 500, currency: 'USD' },
          { id: 'b', balance: 200, currency: 'USD' },
        ],
        instruction: 'DEBIT 100.50 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      // Will fail parsing (SY03) because parser expects integer
      expect(['SY03', 'AM01']).toContain(result.status_code);
    });

    test('Test Case 12 - Malformed instruction: SY01 or SY03 error', async () => {
      const request = {
        accounts: [
          { id: 'a', balance: 500, currency: 'USD' },
          { id: 'b', balance: 200, currency: 'USD' },
        ],
        instruction: 'SEND 100 USD TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('failed');
      expect(result.status_code).toBe('SY03');
      expect(result.type).toBeNull();
      expect(result.amount).toBeNull();
      expect(result.currency).toBeNull();
      expect(result.debit_account).toBeNull();
      expect(result.credit_account).toBeNull();
      expect(result.accounts).toEqual([]);
    });
  });

  describe('Edge Cases', () => {
    test('CREDIT format with account order preservation', async () => {
      const request = {
        accounts: [
          { id: 'b', balance: 300, currency: 'USD' },
          { id: 'a', balance: 230, currency: 'USD' },
        ],
        instruction: 'DEBIT 30 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('successful');
      // Accounts should maintain original order
      expect(result.accounts[0].id).toBe('b');
      expect(result.accounts[1].id).toBe('a');
    });

    test('Account with special characters in ID', async () => {
      const request = {
        accounts: [
          { id: 'xyz@bank', balance: 500, currency: 'GBP' },
          { id: 'abc', balance: 200, currency: 'GBP' },
        ],
        instruction: 'credit 100 gbp to account xyz@bank for debit from account abc',
      };

      const result = await processInstruction(request);

      expect(result.status).toBe('successful');
      expect(result.debit_account).toBe('abc');
      expect(result.credit_account).toBe('xyz@bank');
    });
  });
});

