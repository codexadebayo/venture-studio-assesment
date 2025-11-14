const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const { appLogger } = require('@app-core/logger');
const { hash } = require('@app-core/security');
const { ulid } = require('@app-core/randomness');
const UserRepository = require('@app/repository/user');
const AuthenticationMessages = require('@app/messages/authentication');

// Validation spec for signup
const signupSpec = `root {
  email string<trim|lowercase>
  password string<minLength:6>
}`;

// Parse the spec outside the service function
const parsedSignupSpec = validator.parse(signupSpec);

/**
 * Signup service - Register a new user
 * @param {Object} serviceData - Request data containing email and password
 * @param {Object} options - Optional service options
 * @returns {Object} - Response object with user data (excluding password)
 */
async function signup(serviceData, options = {}) {
  let response;

  try {
    // Validate incoming data
    const data = validator.validate(serviceData, parsedSignupSpec);

    appLogger.info({ email: data.email }, 'signup-attempt');

    // Check if user with email already exists
    const existingUser = await UserRepository.findOne({
      query: { email: data.email },
      options: { projection: { _id: 1 } },
    });

    if (existingUser) {
      appLogger.warn({ email: data.email }, 'signup-duplicate-email');
      throwAppError(
        AuthenticationMessages.DUPLICATE_EMAIL,
        ERROR_CODE.DUPLRCRD
      );
    }

    // Hash the password
    const hashedPassword = await hash.createBHash(data.password);

    // Generate user ID
    const userId = ulid();

    // Create user record
    // Note: Repository factory will automatically set created and updated timestamps
    const userData = {
      _id: userId,
      email: data.email,
      password: hashedPassword,
    };

    const newUser = await UserRepository.create({
      data: userData,
    });

    appLogger.info({ userId: newUser._id, email: newUser.email }, 'signup-success');

    // Return user data without password
    response = {
      id: newUser._id,
      email: newUser.email,
      created: newUser.created,
    };

    return response;
  } catch (error) {
    if (error.isApplicationError) {
      throw error;
    }

    appLogger.error({ error, serviceData }, 'signup-error');
    throwAppError(
      AuthenticationMessages.SIGNUP_FAILED,
      ERROR_CODE.APPERR,
      { context: { originalError: error.message } }
    );
  }
}

module.exports = signup;

