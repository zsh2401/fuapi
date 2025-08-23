/**
 * Main entry point for fuapi - a type-safe full-stack API framework for TypeScript.
 * 
 * fuapi provides end-to-end type safety for API communication between frontend and backend,
 * with automatic type inference, runtime validation using Zod schemas, and standardized
 * error handling. The framework supports four API patterns:
 * 
 * - **PlainAPI**: No input or output (e.g., health checks)
 * - **ArgAPI**: Input only (e.g., create operations)
 * - **RetAPI**: Output only (e.g., read operations)
 * - **StdAPI**: Both input and output (e.g., full CRUD operations)
 * 
 * @example
 * ```typescript
 * import { defineAPI, implApi, clientOfAPI, z } from 'fuapi'
 * 
 * // Define API
 * const getUserApi = defineAPI({
 *   path: '/users/get',
 *   dtoSchema: z.object({ id: z.string() }),
 *   voSchema: z.object({ id: z.string(), name: z.string() })
 * })
 * 
 * // Server implementation
 * implApi({
 *   express: app,
 *   api: getUserApi,
 *   handler: async ({ dto }) => ({ id: dto.id, name: 'John' })
 * })
 * 
 * // Client usage
 * const client = clientOfAPI({ api: getUserApi, axios: axiosInstance })
 * const user = await client({ id: '123' }) // Fully typed
 * ```
 */

export * from './def'             // API definition utilities (defineAPI, API types)
export * from './server'          // Server-side implementation utilities (implApi)
export * from './client'          // Client-side request utilities (clientOfAPI, callAPI)
export * from './Result'          // Result wrapper types and functions (Result, ofSuccess, ofError)
export * from 'zod'               // Re-export Zod for schema validation
export * from './InvalidDTOError' // DTO validation error class
export * from './InvalidVOError'  // VO validation error class
export * from './APIError'        // General API error class
export * from './types'           // Type utilities (ReturnType, ArgType)
