#!/usr/bin/env node

/**
 * Endpoint Testing Script
 * Tests all API endpoints when server is running
 */

const axios = require('axios');

const BASE_URL = process.env.API_URL || 'http://localhost:3000';
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

let passedTests = 0;
let failedTests = 0;

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(name) {
  log(`\n🧪 Testing: ${name}`, 'cyan');
}

function logPass(message) {
  log(`  ✅ ${message}`, 'green');
  passedTests++;
}

function logFail(message, error) {
  log(`  ❌ ${message}`, 'red');
  if (error) {
    log(`     Error: ${error.message || error}`, 'red');
    if (error.response) {
      log(`     Status: ${error.response.status}`, 'red');
      log(`     Data: ${JSON.stringify(error.response.data, null, 2)}`, 'red');
    }
  }
  failedTests++;
}

async function testHomeEndpoint() {
  logTest('GET / - Home Endpoint');
  try {
    const response = await axios.get(`${BASE_URL}/`);
    if (response.status === 200 && response.data.data?.message === 'welcome to Payment API') {
      logPass('Home endpoint returns correct welcome message');
    } else {
      logFail('Home endpoint response format incorrect', {
        message: `Expected message: "welcome to Payment API", got: ${JSON.stringify(response.data)}`,
      });
    }
  } catch (error) {
    logFail('Home endpoint failed', error);
  }
}

async function testHealthEndpoint() {
  logTest('GET /health - Health Check');
  try {
    const response = await axios.get(`${BASE_URL}/health`);
    if (response.status === 200 && response.data.data?.status === 'ok') {
      logPass('Health endpoint returns correct status');
    } else {
      logFail('Health endpoint response format incorrect', {
        message: `Expected status: "ok", got: ${JSON.stringify(response.data)}`,
      });
    }
  } catch (error) {
    logFail('Health endpoint failed', error);
  }
}

async function testSignupEndpoint() {
  logTest('POST /signup - User Signup');
  
  // Test successful signup
  try {
    const testEmail = `test${Date.now()}@example.com`;
    const response = await axios.post(`${BASE_URL}/signup`, {
      email: testEmail,
      password: 'testpassword123',
    });
    
    if (response.status === 201 && response.data.data?.email === testEmail) {
      logPass('Signup endpoint creates user successfully');
      return response.data.data; // Return user data for potential cleanup
    } else {
      logFail('Signup endpoint response format incorrect', {
        message: `Expected email: ${testEmail}, got: ${JSON.stringify(response.data)}`,
      });
    }
  } catch (error) {
    logFail('Signup endpoint failed', error);
  }

  // Test duplicate email
  try {
    const duplicateEmail = `duplicate${Date.now()}@example.com`;
    await axios.post(`${BASE_URL}/signup`, {
      email: duplicateEmail,
      password: 'testpassword123',
    });
    
    // Try again with same email
    await axios.post(`${BASE_URL}/signup`, {
      email: duplicateEmail,
      password: 'testpassword123',
    });
    
    logFail('Duplicate email should be rejected', {
      message: 'Expected 409 error for duplicate email',
    });
  } catch (error) {
    if (error.response?.status === 409 || error.response?.status === 400) {
      logPass('Duplicate email correctly rejected');
    } else {
      logFail('Duplicate email test failed', error);
    }
  }

  // Test validation errors
  try {
    await axios.post(`${BASE_URL}/signup`, {
      email: 'invalid-email',
      password: '123', // Too short
    });
    logFail('Validation should reject invalid email and short password', {
      message: 'Expected validation error',
    });
  } catch (error) {
    if (error.response?.status === 400) {
      logPass('Validation correctly rejects invalid input');
    } else {
      logFail('Validation test failed', error);
    }
  }

  return null;
}

async function testLoginEndpoint() {
  logTest('POST /login - User Login');
  try {
    const response = await axios.post(`${BASE_URL}/login`, {
      username: 'testuser',
    });
    
    // Login endpoint exists and accepts requests (even if it doesn't do much)
    if (response.status === 200) {
      logPass('Login endpoint is accessible');
    } else {
      logFail('Login endpoint returned unexpected status', {
        message: `Expected 200, got ${response.status}`,
      });
    }
  } catch (error) {
    if (error.response?.status === 400) {
      logPass('Login endpoint handles requests (validation may be expected)');
    } else {
      logFail('Login endpoint failed', error);
    }
  }
}

async function testPaymentInstructionsEndpoint() {
  logTest('POST /payment-instructions - Payment Processing');
  
  // Test successful DEBIT instruction
  try {
    const response = await axios.post(`${BASE_URL}/payment-instructions`, {
      accounts: [
        { id: 'a', balance: 500, currency: 'USD' },
        { id: 'b', balance: 200, currency: 'USD' },
      ],
      instruction: 'DEBIT 100 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
    });
    
    if (response.status === 200 && response.data.data?.status === 'successful') {
      logPass('Payment instructions endpoint processes DEBIT successfully');
    } else {
      logFail('Payment instructions response incorrect', {
        message: `Expected successful status, got: ${JSON.stringify(response.data)}`,
      });
    }
  } catch (error) {
    logFail('Payment instructions endpoint failed', error);
  }

  // Test CREDIT format
  try {
    const response = await axios.post(`${BASE_URL}/payment-instructions`, {
      accounts: [
        { id: 'x', balance: 1000, currency: 'NGN' },
        { id: 'y', balance: 500, currency: 'NGN' },
      ],
      instruction: 'CREDIT 200 NGN TO ACCOUNT y FOR DEBIT FROM ACCOUNT x',
    });
    
    if (response.status === 200 && response.data.data?.status === 'successful') {
      logPass('Payment instructions endpoint processes CREDIT successfully');
    } else {
      logFail('CREDIT format processing failed', {
        message: `Expected successful status, got: ${JSON.stringify(response.data)}`,
      });
    }
  } catch (error) {
    logFail('CREDIT format test failed', error);
  }

  // Test validation error (insufficient funds)
  try {
    await axios.post(`${BASE_URL}/payment-instructions`, {
      accounts: [
        { id: 'a', balance: 50, currency: 'USD' },
        { id: 'b', balance: 200, currency: 'USD' },
      ],
      instruction: 'DEBIT 100 USD FROM ACCOUNT a FOR CREDIT TO ACCOUNT b',
    });
    logFail('Should reject insufficient funds', {
      message: 'Expected validation error for insufficient funds',
    });
  } catch (error) {
    if (error.response?.status === 400) {
      logPass('Insufficient funds correctly rejected');
    } else {
      logFail('Insufficient funds test failed', error);
    }
  }
}

async function runAllTests() {
  log('\n🚀 Starting Endpoint Tests', 'blue');
  log(`📍 Base URL: ${BASE_URL}\n`, 'yellow');

  try {
    await testHomeEndpoint();
    await testHealthEndpoint();
    await testSignupEndpoint();
    await testLoginEndpoint();
    await testPaymentInstructionsEndpoint();

    // Summary
    log('\n' + '='.repeat(50), 'blue');
    log('📊 Test Summary', 'blue');
    log('='.repeat(50), 'blue');
    log(`✅ Passed: ${passedTests}`, 'green');
    log(`❌ Failed: ${failedTests}`, failedTests > 0 ? 'red' : 'green');
    log(`📈 Total: ${passedTests + failedTests}`, 'cyan');
    log('='.repeat(50) + '\n', 'blue');

    process.exit(failedTests > 0 ? 1 : 0);
  } catch (error) {
    log('\n💥 Fatal error running tests', 'red');
    log(error.message, 'red');
    process.exit(1);
  }
}

// Check if server is reachable first
axios.get(`${BASE_URL}/health`)
  .then(() => {
    log('✅ Server is reachable\n', 'green');
    runAllTests();
  })
  .catch((error) => {
    log('\n❌ Server is not reachable!', 'red');
    log(`   Make sure the server is running at ${BASE_URL}`, 'yellow');
    log(`   Error: ${error.message}\n`, 'red');
    process.exit(1);
  });

