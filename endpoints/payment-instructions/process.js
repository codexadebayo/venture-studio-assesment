const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
const processInstruction = require('@app/services/payment-processor/process-instruction');

module.exports = createHandler({
  path: '/payment-instructions',
  method: 'post',
  middlewares: [],
  async onResponseEnd(rc, rs) {
    appLogger.info({ requestContext: rc, response: rs }, 'payment-instruction-request-completed');
  },
  async handler(rc, helpers) {
    const payload = rc.body;

    const result = await processInstruction(payload);

    // Determine HTTP status code
    // HTTP 200 for successful and pending transactions
    // HTTP 400 for all validation errors and parsing failures
    const isSuccess = result.status === 'successful' || result.status === 'pending';
    const httpStatus = isSuccess
      ? helpers.http_statuses.HTTP_200_OK
      : helpers.http_statuses.HTTP_400_BAD_REQUEST;

    return {
      status: httpStatus,
      data: result,
    };
  },
});

