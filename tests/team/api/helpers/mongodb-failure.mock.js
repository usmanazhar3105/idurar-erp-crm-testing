/**
 * MongoDB Failure Mock Helper
 * Simulates transient database network errors (MongoNetworkError, MongoTimeoutError)
 * during critical Mongoose write transactions.
 */

class MongoFailureMock {
  constructor() {
    this.failNextWrites = 0;
    this.failureType = 'network'; // 'network' | 'timeout' | 'disconnect'
    this.callCount = 0;
  }

  /**
   * Arm the mock to fail the next N write operations
   * @param {number} count Number of consecutive failures to trigger
   * @param {'network'|'timeout'|'disconnect'} type Failure mode
   */
  arm(count = 1, type = 'network') {
    this.failNextWrites = count;
    this.failureType = type;
    this.callCount = 0;
  }

  /**
   * Reset mock back to healthy operational state
   */
  reset() {
    this.failNextWrites = 0;
    this.callCount = 0;
  }

  /**
   * Intercepts a write attempt. If armed, throws the simulated Mongo error.
   */
  interceptWrite(operationName = 'save') {
    this.callCount++;
    if (this.failNextWrites > 0) {
      this.failNextWrites--;
      if (this.failureType === 'network') {
        const err = new Error(`MongoNetworkError: connection 1 to cluster0-shard-00-00.mongodb.net:27017 timed out during ${operationName}`);
        err.name = 'MongoNetworkError';
        err.code = 10001;
        throw err;
      } else if (this.failureType === 'timeout') {
        const err = new Error(`MongoServerSelectionError: Server selection timed out after 30000 ms`);
        err.name = 'MongoServerSelectionError';
        throw err;
      } else {
        const err = new Error(`MongoError: topology was destroyed`);
        err.name = 'MongoError';
        throw err;
      }
    }
  }

  /**
   * Wraps an asynchronous business logic operation with atomic retry capability
   * @param {Function} operation Lambda performing the database update
   * @param {number} maxRetries Maximum retry attempts
   * @param {number} backoffMs Delay between retries
   */
  async executeWithRetry(operation, maxRetries = 2, backoffMs = 50) {
    let attempts = 0;
    while (attempts <= maxRetries) {
      try {
        attempts++;
        return await operation();
      } catch (err) {
        const isTransient = err.name === 'MongoNetworkError' || err.name === 'MongoServerSelectionError';
        if (isTransient && attempts <= maxRetries) {
          // Wait transient backoff before next attempt
          await new Promise((resolve) => setTimeout(resolve, backoffMs));
          continue;
        }
        throw err;
      }
    }
  }
}

const mongoFailureMock = new MongoFailureMock();
module.exports = { MongoFailureMock, mongoFailureMock };

