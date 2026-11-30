import { Body, Query } from '@nestjs/common';
import { ApiBody, ApiQuery, ApiResponse, type SchemaObject } from '@nestjs/swagger';
import { z } from 'zod';

type JsonSchemaDirection = 'input' | 'output';

function toOpenApiSchema(schema: z.ZodType, direction: JsonSchemaDirection): SchemaObject {
  const openApiSchema = z.toJSONSchema(schema, {
    io: direction,
    reused: 'inline',
    target: 'openapi-3.0',
    unrepresentable: 'any',
  });
  delete openApiSchema.$schema;
  return openApiSchema as SchemaObject;
}

function applyMethodDecorator(
  target: object,
  propertyKey: string | symbol,
  decorator: MethodDecorator,
): void {
  const descriptor = Object.getOwnPropertyDescriptor(target, propertyKey);
  if (!descriptor) {
    throw new Error(`Could not document API method ${String(propertyKey)}`);
  }
  decorator(target, propertyKey, descriptor);
}

export function ApiValidatedBody(schema: z.ZodType): ParameterDecorator {
  const bodyDecorator = Body({ schema });
  const swaggerDecorator = ApiBody({ schema: toOpenApiSchema(schema, 'input') });

  return (target, propertyKey, parameterIndex) => {
    if (propertyKey === undefined) {
      throw new Error('Validated body schemas can only be used on API methods');
    }
    bodyDecorator(target, propertyKey, parameterIndex);
    applyMethodDecorator(target, propertyKey, swaggerDecorator);
  };
}

export function ApiValidatedQuery(schema: z.ZodType): ParameterDecorator {
  const queryDecorator = Query({ schema });
  const querySchema = toOpenApiSchema(schema, 'output');
  const queryInputSchema = toOpenApiSchema(schema, 'input');
  if (!querySchema.properties || !queryInputSchema.properties) {
    throw new TypeError('Validated query schemas must be object schemas');
  }
  const requiredProperties = new Set(queryInputSchema.required ?? []);

  return (target, propertyKey, parameterIndex) => {
    if (propertyKey === undefined) {
      throw new Error('Validated query schemas can only be used on API methods');
    }
    queryDecorator(target, propertyKey, parameterIndex);
    for (const [name, propertySchema] of Object.entries(querySchema.properties ?? {})) {
      applyMethodDecorator(
        target,
        propertyKey,
        ApiQuery({
          name,
          required: requiredProperties.has(name),
          schema: propertySchema as SchemaObject,
          style: 'form',
          explode: true,
        }),
      );
    }
  };
}

export function ApiZodResponse(
  schema: z.ZodType,
  status = 200,
  description = 'Successful response',
): MethodDecorator {
  return ApiResponse({
    status,
    description,
    schema: toOpenApiSchema(schema, 'output'),
  });
}

export function ApiNoContentResponse(description = 'No content'): MethodDecorator {
  return ApiResponse({ status: 204, description });
}
