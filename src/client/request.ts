import { z, ZodError } from 'zod'
import _axios, { Axios, AxiosRequestConfig } from 'axios'
import type { Result } from '@/Result'
import { InvalidDTOError } from '@/InvalidDTOError'
import { InvalidVOError } from '@/InvalidVOError'
import { APIError } from '@/errors/APIError'
import { API, ZodBase } from '@/def'

/**
 * Contains all the information needed to make a single API request.
 */
export interface RequestInfo<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
> {
    /** The API definition created by `defineAPI`. */
    api: API<DTO, VO>
    /** The input data for the request, matching the API's DTO schema. */
    data: DTO extends ZodBase ? z.output<DTO> : void
    /** An optional Axios instance to use for the request. */
    axios?: Axios
    /** Optional Axios request configuration to customize the request. */
    requestConfig?: AxiosRequestConfig
}

/**
 * The core function for making a type-safe API call.
 * It handles DTO validation, making the HTTP request, and VO validation.
 * @param req The request information object.
 * @returns A Promise that resolves with the validated response data (VO) or void.
 */
export async function callAPI<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
>(
    req: RequestInfo<DTO, VO>
): Promise<VO extends ZodBase ? z.output<VO> : void> {
    // Use provided Axios instance or fall back to default instance
    const axios = req.axios ?? _axios
    const requestConfig = req.requestConfig ?? {}

    // Configure request according to fuapi standards
    requestConfig.url = req.api.path
    requestConfig.method = 'post'  // fuapi uses POST for all API operations
    requestConfig.headers ??= {}
    requestConfig.headers['Content-Type'] = 'application/json'
    // Validate input data against DTO schema if the API defines one
    if (typeof req.api.dtoSchema === 'object') {
        try {
            await (req.api.dtoSchema).parseAsync(
                req.data
            )
        } catch (err: unknown) {
            // Convert Zod validation errors to framework-specific error types
            if (err instanceof ZodError) {
                throw new InvalidDTOError(err)
            } else {
                throw new InvalidDTOError()
            }
        }
    }
    // Serialize request data and configure response handling
    requestConfig.data = JSON.stringify(req.data)
    requestConfig.responseType = 'json'

    const resp = await axios.request(requestConfig)

    // Ensure HTTP request was successful (200 OK)
    if (resp.status !== 200) {
        throw new APIError(resp.status, 'Unknown error')
    }

    // Parse response data as standardized Result object
    const result: Result<z.output<any>> = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data
    console.log('Direct response data', result) // Debug logging for development
    // Validate that response follows the Result format
    if (typeof result.success !== 'boolean') {
        throw new APIError(
            500,
            'Invalid response data format'
        )
    }

    if (result.success) {
        // Validate response data against VO schema if the API defines one
        if (req.api.voSchema) {
            try {
                await (
                    req.api.voSchema
                ).parseAsync(result.data)
            } catch (err: unknown) {
                console.error(
                    'Server result validation failed',
                    req.api.voSchema,
                    result.data,
                    err
                )
                // Convert Zod validation errors to framework-specific error types
                if (err instanceof ZodError) {
                    throw new InvalidVOError(err)
                } else {
                    throw new InvalidVOError()
                }
            }
        }
        // Return validated response data (typed according to VO schema)
        return result.data
    } else {
        // Handle API error responses by converting to APIError
        console.warn(
            `API request failed: code=${result.code}, msg=${result.msg}`
        )
        throw new APIError(
            result.code,
            result.msg ?? 'Unknown error'
        )
    }
}
