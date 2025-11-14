# Testing Guide

This guide explains how to run tests for the Payment API.

## Prerequisites

1. **Server must be running** for endpoint tests
2. **Dependencies installed**: `npm install`

## Test Types

### 1. Jest Unit Tests

Tests the payment instruction processing logic in isolation.

**Run Jest tests:**
```bash
npm run test:jest
```

**What it tests:**
- Payment instruction parsing (DEBIT/CREDIT formats)
- Validation logic
- Transaction execution
- Error handling
- All 12 test cases from requirements

**Test file:** `specs/payment-instructions.spec.js`

### 2. Endpoint Integration Tests

Tests all API endpoints when the server is running.

**Start the server first:**
```bash
# In one terminal
npm run dev
# or
node bootstrap.js
# or
docker compose up
```

**Run endpoint tests:**
```bash
npm run test:endpoints
```

**Or with custom API URL:**
```bash
API_URL=http://localhost:3000 node scripts/test-endpoints.js
```

**What it tests:**
- `GET /` - Home endpoint
- `GET /health` - Health check
- `POST /signup` - User registration
- `POST /login` - User login
- `POST /payment-instructions` - Payment processing

**Test file:** `scripts/test-endpoints.js`

### 3. Run All Tests

Run both Jest and endpoint tests:

```bash
npm run test:all
```

**Note:** Server must be running for this command to complete successfully.

## Test Scripts Summary

| Script | Command | Description |
|--------|---------|-------------|
| Jest tests | `npm run test:jest` | Unit tests for payment processor |
| Endpoint tests | `npm run test:endpoints` | Integration tests for all endpoints |
| All tests | `npm run test:all` | Runs both Jest and endpoint tests |
| Mocha tests | `npm test` | Legacy Mocha tests (if any) |

## Endpoint Test Details

The endpoint test script (`scripts/test-endpoints.js`) performs:

### Home Endpoint (`GET /`)
- ✅ Returns welcome message

### Health Endpoint (`GET /health`)
- ✅ Returns status "ok"

### Signup Endpoint (`POST /signup`)
- ✅ Creates new user successfully
- ✅ Rejects duplicate emails
- ✅ Validates input (email format, password length)

### Login Endpoint (`POST /login`)
- ✅ Endpoint is accessible

### Payment Instructions (`POST /payment-instructions`)
- ✅ Processes DEBIT format successfully
- ✅ Processes CREDIT format successfully
- ✅ Rejects insufficient funds
- ✅ Validates account balances

## Troubleshooting

### Jest Tests Fail

1. Check Node.js version (requires Node 12+)
2. Ensure dependencies are installed: `npm install`
3. Check test file syntax: `specs/payment-instructions.spec.js`

### Endpoint Tests Fail

1. **Server not running:**
   ```bash
   # Check if server is running
   curl http://localhost:3000/health
   ```

2. **Wrong port:**
   ```bash
   # Use custom URL
   API_URL=http://localhost:3000 node scripts/test-endpoints.js
   ```

3. **Connection refused:**
   - Ensure server is started before running tests
   - Check firewall settings
   - Verify PORT environment variable

### Tests Timeout

- Increase Jest timeout in `jest.config.js`:
  ```javascript
  module.exports = {
    testTimeout: 30000, // 30 seconds
  };
  ```

## Continuous Integration

For CI/CD pipelines:

```bash
# Install dependencies
npm ci

# Run Jest tests (no server needed)
npm run test:jest

# For endpoint tests, start server in background
npm run dev &
sleep 5
npm run test:endpoints
```

## Test Coverage

View coverage report after running Jest:

```bash
npm run test:jest -- --coverage
```

Coverage reports are generated in `coverage/` directory.

