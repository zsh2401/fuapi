/**
 * Server-side utilities for implementing type-safe API endpoints.
 * 
 * This module provides the core functionality for implementing fuapi endpoints on Express servers,
 * including request parsing, validation, handler execution, and response formatting.
 * 
 * @example
 * ```typescript
 * import { implApi } from 'fuapi/server'
 * 
 * implApi({
 *   express: app,
 *   api: myApiDefinition,
 *   handler: async ({ dto }) => {
 *     // Implementation logic here
 *     return responseData
 *   }
 * })
 * ```
 */
export * from './express'
