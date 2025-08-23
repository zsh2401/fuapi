/* eslint-disable @typescript-eslint/no-unsafe-argument */
import type { Express, Request, Response } from 'express'
import { z } from 'zod'
import type { API, ZodBase } from '@/def'
import { ofError, ofSuccess, type Result } from '@/Result'

/**
 * Arguments passed to an Express handler for an API endpoint.
 */
export interface HandlerArgs<DTO extends ZodBase | void> {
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
export type HandlerResult<VO extends ZodBase | void> =
    VO extends ZodBase
    ? Promise<z.output<VO>>
    : Promise<void>

/**
 * A handler function that implements the logic for an API endpoint.
 * @param args The handler arguments, including request, response, and DTO.
 * @returns A Promise that resolves with the response data (VO) or void.
 */
export interface Handler<
    DTO extends ZodBase | void,
    VO extends ZodBase | void,
> {
    (args: HandlerArgs<DTO>): HandlerResult<VO>
}

/**
 * Implements a type-safe API endpoint on an Express instance.
 * @param express The Express application instance.
 * @param api The API definition created by `defineAPI`.
 * @param handler The handler function that implements the API logic.
 * @param onError An optional callback for handling errors.
 */
export function implApi<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
>(
    express: Express,
    api: API<DTO, VO>,
    handler: Handler<
        DTO extends ZodBase ? DTO : void,
        VO extends ZodBase ? VO : void
    >,
    onError?: (err: Error) => void
): void
/**
 * Implements a type-safe API endpoint on an Express instance using a configuration object.
 * @param impl An object containing the Express instance, API definition, handler, and optional error callback.
 */
export function implApi<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
>(
    impl: {
        express: Express
        api: API<DTO, VO>
        handler: Handler<
            DTO extends ZodBase ? DTO : void,
            VO extends ZodBase ? VO : void
        >
        onError?: (err: Error) => void
    }
): void

/**
 * Implementation function that handles both overloads of implApi.
 * Normalizes the different parameter formats and delegates to the internal _implApi function.
 * This allows for both direct parameter passing and object-based configuration.
 */
export function implApi(...args: any[]) {
    if (args.length >= 3) {
        // Direct parameter version: implApi(express, api, handler, onError?)
        const [express, api, handler, onError] = args
        _implApi(express, api, handler, onError ?? (() => { }))
    } else {
        // Object parameter version: implApi({ express, api, handler, onError? })
        const { express, api, handler, onError } = args[0]
        _implApi(express, api, handler, onError ?? (() => { }))
    }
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
        const args: HandlerArgs<z.output<any>> = {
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
        } catch (err: unknown) {
            // Handle any errors that occurred during processing
            if (err instanceof Error) {
                onError(err)
            } else {
                onError(new Error(`Unknown error ${err as any}`))
            }
            // Convert error to standardized Result format for consistent API responses
            result = ofError(err)
        }
        // Send standardized JSON response with Result wrapper
        const str = JSON.stringify(result)
        response.setHeader(
            'Content-Type',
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
