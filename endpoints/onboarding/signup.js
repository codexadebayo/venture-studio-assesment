const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
const signupService = require('@app/services/onboarding/signup');

module.exports = createHandler({
  path: '/signup',
  method: 'post',
  middlewares: [],
  async onResponseEnd(rc, rs) {
    appLogger.info({ requestContext: rc, response: rs }, 'signup-request-completed');
  },
  async handler(rc, helpers) {
    const payload = rc.body;

    const response = await signupService(payload);
    return {
      status: helpers.http_statuses.HTTP_201_CREATED,
      data: response,
    };
  },
});

