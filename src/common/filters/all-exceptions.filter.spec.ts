import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  HttpStatus,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

const GENERIC_500 = {
  statusCode: 500,
  error: 'Internal Server Error',
  message: 'An unexpected error occurred',
};

function setup() {
  const reply = vi.fn();
  const response = { id: 'response-object' };
  const adapterHost = { httpAdapter: { reply } } as unknown as HttpAdapterHost;
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  const filter = new AllExceptionsFilter(adapterHost);
  return { filter, host, reply, response };
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('HttpException', () => {
    it('replies with the exception status and object body', () => {
      const { filter, host, reply, response } = setup();
      const body = {
        statusCode: 400,
        error: 'Bad Request',
        message: 'Validation failed',
        errors: [{ path: 'comment', message: 'Required' }],
      };

      filter.catch(new BadRequestException(body), host);

      expect(reply).toHaveBeenCalledTimes(1);
      expect(reply).toHaveBeenCalledWith(response, body, 400);
    });

    it('keeps the default Nest body for built-in exceptions', () => {
      const { filter, host, reply, response } = setup();

      filter.catch(new NotFoundException(), host);

      expect(reply).toHaveBeenCalledWith(
        response,
        { statusCode: 404, message: 'Not Found' },
        404,
      );
    });

    it('wraps a string response as { statusCode, message }', () => {
      const { filter, host, reply, response } = setup();

      filter.catch(new HttpException('Teapot time', 418), host);

      expect(reply).toHaveBeenCalledWith(
        response,
        { statusCode: 418, message: 'Teapot time' },
        418,
      );
    });
  });

  describe('non-HTTP errors', () => {
    it('replies with a generic 500 for an Error', () => {
      const { filter, host, reply, response } = setup();

      filter.catch(new Error('boom'), host);

      expect(reply).toHaveBeenCalledWith(
        response,
        GENERIC_500,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    });

    it('does not leak the original message or stack', () => {
      const { filter, host, reply } = setup();
      const error = new Error('relation "secret_table" does not exist');

      filter.catch(error, host);

      const serialized = JSON.stringify(reply.mock.calls);
      expect(serialized).not.toContain('secret_table');
      expect(serialized).not.toContain(error.stack ?? 'no-stack');
    });

    it.each([
      ['string', 'db password is hunter2'],
      ['null', null],
      ['undefined', undefined],
      ['plain object', { sql: 'select * from users' }],
    ])('replies with a generic 500 for a thrown %s', (_name, thrown) => {
      const { filter, host, reply, response } = setup();

      filter.catch(thrown, host);

      expect(reply).toHaveBeenCalledWith(response, GENERIC_500, 500);
      const serialized = JSON.stringify(reply.mock.calls);
      expect(serialized).not.toContain('hunter2');
      expect(serialized).not.toContain('select * from users');
    });
  });
});
