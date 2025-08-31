/* eslint-disable @typescript-eslint/no-unsafe-argument */
import type { Express, Request, Response } from 'express'
import { z } from 'zod'
import { go, ofError, ofSuccess, type Result } from '@/Result'
import { ZodBase } from '@/types'
import { ArgAPI, PlainAPI, RetAPI, StdAPI } from '@/api-types'
import { APIError } from '@/errors'

/**
 * Arguments passed to an Express handler for an API endpoint.
 */
export interface ExpressHandlerArgs<DTO extends ZodBase | void> {
    /** The Express request object. */
    request: Request
    /** The Express response object. */
    response: Response
    /** The parsed and validated Data Transfer Object (DTO) from the request body. */
    dto: DTO extends ZodBase ? z.output<DTO> : void
}

/**
 * The expected result from an API handler, which is a Promise resolving to the Value Object (VO) or void.
 */
export type ExpressHandlerResult<VO extends ZodBase | void> =
    VO extends ZodBase
    ? Promise<z.output<VO>>
    : Promise<void>

/**
 * A handler function that implements the logic for an API endpoint.
 * @param args The handler arguments, including request, response, and DTO.
 * @returns A Promise that resolves with the response data (VO) or void.
 */
export interface ExpressHandler<
    DTO extends ZodBase | void,
    VO extends ZodBase | void,
> {
    (args: ExpressHandlerArgs<DTO>): ExpressHandlerResult<VO>
}

export function expressImpl
    <DTO extends ZodBase, VO extends ZodBase>(impl: {
        express: Express
        api: StdAPI<DTO, VO>
        handler: ExpressHandler<DTO, VO>
        onError?: (err: Error) => void
    }): void;
export function expressImpl
    <DTO extends ZodBase>(impl: {
        express: Express
        api: ArgAPI<DTO>
        handler: ExpressHandler<DTO, void>
        onError?: (err: Error) => void
    }
    ): void
export function expressImpl
    <VO extends ZodBase>(impl: {
        express: Express
        api: RetAPI<VO>
        handler: ExpressHandler<void, VO>
        onError?: (err: Error) => void
    }): void
export function expressImpl(impl: {
    express: Express
    api: PlainAPI
    handler: ExpressHandler<void, void>
    onError?: (err: Error) => void
}): void

export function expressImpl(impl: any): void {
    _implApi(impl.express, impl.api, impl.handler, impl.onError ?? (() => { }))
}

/**
 * Internal implementation function that registers an API endpoint with Express.
 * This function handles the complete request lifecycle including:
 * - Request parsing and DTO validation
 * - Handler execution with typed arguments
 * - Error handling and response formatting
 * - Result wrapping in standardized format
 * 
 * @param express - The Express application instance
 * @param api - The API definition with path and optional schemas
 * @param handler - The user-provided handler function
 * @param onError - Callback for handling errors that occur during processing
 */
function _implApi(
    express: Express,
    api: any,
    handler: any,
    onError: (err: Error) => void
): void {
    // Ensure API paths are lowercase for consistency across the framework
    if (api.path.toLowerCase() !== api.path) {
        throw new Error('API path must be all lowercase')
    }
    // Register POST endpoint with Express (fuapi uses POST for all operations)
    express.post(api.path, async (request, response) => {
        // Initialize handler arguments with request context and placeholder DTO
        const args: ExpressHandlerArgs<z.output<any>> = {
            request,
            response,
            dto: {} as z.output<any>,
        }
        let result: Result<any>
        try {
            // Parse and validate request body if DTO schema is defined
            if (api.dtoSchema) {
                if (
                    request.headers['content-type'] ===
                    'application/json'
                ) {
                    // Read request body as string and parse JSON
                    const json: string =
                        await readRequestBodyAsString(
                            request
                        )
                    const obj = JSON.parse(json)
                    // Validate parsed data against the DTO schema using Zod
                    await (
                        api.dtoSchema as ZodBase
                    ).parseAsync(obj)
                    args.dto = obj
                }
            }
            // Execute user handler and wrap successful result
            result = ofSuccess(await handler(args))
            response.status(200)
        } catch (err: unknown) {

            // Handle any errors that occurred during processing
            if (err instanceof Error) {
                onError(err)
            } else {
                onError(new Error(`Unknown error ${err as any}`))
            }

            if (err instanceof APIError) {
                response.status(err.code)
            } else {
                response.status(500)
            }
            // Convert error to standardized Result format for consistent API responses
            result = ofError(err)
        }
        // Send standardized JSON response with Result wrapper
        const str = JSON.stringify(result)
        response.setHeader(
            'content-type',
            'application/json'
        )
        response.send(str)
    })
}

/**
 * Utility function to read the entire request body as a string.
 * Uses Node.js stream API to collect all data chunks from the request stream.
 * This is necessary because Express doesn't automatically parse the body for custom content handling.
 * 
 * @param request - The Express Request object
 * @returns Promise that resolves with the complete request body as a string
 */
async function readRequestBodyAsString(
    request: Request
): Promise<string> {
    return new Promise<string>((resolve) => {
        let data = ''
        // Read data chunks as they become available from the stream
        request.on('readable', () => {
            let chunk
            while ((chunk = request.read()) !== null) {
                data += chunk
            }
        })
        // Resolve with complete data when the stream ends
        request.on('end', () => {
            resolve(data)
        })
    })
}
