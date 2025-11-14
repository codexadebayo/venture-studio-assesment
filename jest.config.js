module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/specs/**/*.spec.js'],
  collectCoverageFrom: [
    'services/**/*.js',
    'endpoints/**/*.js',
    '!**/node_modules/**',
  ],
  coverageDirectory: 'coverage',
  verbose: true,
};

