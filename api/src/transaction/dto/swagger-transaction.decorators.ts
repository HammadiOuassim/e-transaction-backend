import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  TransactionListResponseDto,
  TransactionMessageResponseDto,
} from './transaction-response.dto';

export const ApiTransactionIdParam = () =>
  ApiParam({
    name: 'id',
    type: Number,
    description: 'Transaction id',
    example: 1,
  });

export const ApiTransactionListResponses = () =>
  applyDecorators(
    ApiOkResponse({
      description: 'Paginated list of transactions',
      type: TransactionListResponseDto,
    }),
    ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' }),
    ApiForbiddenResponse({ description: 'Insufficient role' }),
  );

export const ApiTransactionCreateResponses = () =>
  applyDecorators(
    ApiCreatedResponse({
      description: 'Pending transaction created',
      type: TransactionMessageResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'Validation error, deleted/suspended customer, or withdrawal exceeds wallet balance',
    }),
    ApiConflictResponse({ description: 'Duplicate transaction reference' }),
    ApiNotFoundResponse({ description: 'Customer not found' }),
    ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' }),
    ApiForbiddenResponse({ description: 'Insufficient role' }),
  );

export const ApiTransactionGetResponses = () =>
  applyDecorators(
    ApiOkResponse({
      description: 'Transaction details',
      type: TransactionMessageResponseDto,
    }),
    ApiNotFoundResponse({ description: 'Transaction not found' }),
    ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' }),
    ApiForbiddenResponse({ description: 'Insufficient role' }),
  );

export const ApiTransactionApproveResponses = () =>
  applyDecorators(
    ApiOkResponse({
      description:
        'Transaction approved; deposit credits wallet (+), withdrawal debits wallet (−) with balance re-check',
      type: TransactionMessageResponseDto,
    }),
    ApiBadRequestResponse({
      description:
        'Customer deleted/suspended or insufficient balance on withdrawal approval',
    }),
    ApiConflictResponse({
      description: 'Transaction is already approved or rejected',
    }),
    ApiNotFoundResponse({ description: 'Transaction not found' }),
    ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' }),
    ApiForbiddenResponse({ description: 'Admin role required' }),
  );

export const ApiTransactionRejectResponses = () =>
  applyDecorators(
    ApiOkResponse({
      description: 'Transaction rejected; wallet balance unchanged',
      type: TransactionMessageResponseDto,
    }),
    ApiBadRequestResponse({ description: 'Customer deleted or suspended' }),
    ApiConflictResponse({
      description: 'Transaction is already approved or rejected',
    }),
    ApiNotFoundResponse({ description: 'Transaction not found' }),
    ApiUnauthorizedResponse({ description: 'Missing or invalid JWT' }),
    ApiForbiddenResponse({ description: 'Admin role required' }),
  );
