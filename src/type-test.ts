/**
 * TypeScript type safety tests for fuapi framework.
 * This file contains test functions to verify proper type inference and validation
 * across different API definition patterns. These tests ensure compile-time type safety
 * and demonstrate the correct usage of the framework's type system.
 * 
 * The tests cover four API patterns:
 * - PlainAPI: No input or output
 * - RetAPI: Output only (no input)
 * - ArgAPI: Input only (no output)
 * - StdAPI: Both input and output
 */

import { z } from 'zod'
import { defineAPI } from './def'
import { implApi } from './server'
import { clientOfAPI } from './client'

/**
 * Test PlainAPI: API with no input or output schemas.
 * This pattern is typically used for simple operations like health checks
 * where no data needs to be sent or received.
 */
async function plain() {
    const api = defineAPI({
        path: 'a',
    })
    // Server implementation expects no DTO and returns void
    implApi({
        express: null!,
        api,
        handler: async (req) => { },
    })
    // Client takes no arguments and returns void (Promise<void>)
    const client = clientOfAPI({
        api: api,
    })
    const result: void = await client()
}
/**
 * Test RetAPI: API with only output schema (no input).
 * This pattern is used for read operations that return data without requiring input parameters.
 */
async function noArg() {
    const api = defineAPI({
        path: 'a',
        voSchema: z.object({ a: z.string() }),
    })

    // Valid implementation returning data that matches the VO schema
    implApi({
        express: null!,
        api,
        handler: async (req) => {
            return { a: "a" }
        },
    })

    // Invalid implementation - should cause TypeScript error (testing type safety)
    implApi({
        express: null!,
        api,
        // @ts-expect-error - intentional type error for testing type safety
        handler: async (req) => {
            return { b: "2asdfa" }  // Wrong property name - doesn't match VO schema
        },
    })

    // Client takes no arguments, returns typed object matching VO schema
    const client = clientOfAPI({
        api: api,
    })
    const result: { a: string } = await client()
}
/**
 * Test ArgAPI: API with only input schema (no output).
 * This pattern is used for operations like create or update that accept input but don't return data.
 */
async function noRet() {
    const api = defineAPI({
        path: 'a',
        dtoSchema: z.object({ a: z.string() }),
    })
    // Server receives typed DTO matching the schema, returns void
    implApi({
        express: null!,
        api,
        handler: async (req) => {
            const a: string = req.dto.a  // Typed access to validated input data
            console.log(a)
            // No return value expected for ArgAPI
        },
    })
    // Client takes typed input matching DTO schema, returns void
    const client = clientOfAPI({
        api: api,
    })
    const result: void = await client({ a: 'a' })
}

/**
 * Test StdAPI: API with both input and output schemas.
 * This is the most common pattern for full CRUD operations that accept input and return data.
 */
async function full() {
    const api = defineAPI({
        path: 'a',
        dtoSchema: z.object({ a: z.string() }),
        voSchema: z.object({ a: z.string() }),
    })

    // Invalid implementation - should cause TypeScript error (testing type safety)
    implApi(null!, api,
        // @ts-expect-error - intentional type error for testing type safety
        async (req) => {
            return null  // Wrong return type - should match VO schema
        })

    // Valid implementation with correct input and output types
    implApi(null!, api, async (req) => {
        return req.dto  // Echo input as output (both have same schema in this test)
    })
    
    // Client takes typed input matching DTO, returns typed output matching VO
    const client = clientOfAPI({
        api,
    })
    const result: { a: string } = await client({
        a: 'test',
    })

    // Invalid client call - should cause TypeScript error (testing type safety)
    await client({
        // @ts-expect-error - intentional type error for testing type safety
        a: 2401,  // Wrong type (number instead of string) - doesn't match DTO schema
    })
}
