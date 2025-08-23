import { API, ZodBase } from '@/def'
import type { Axios, AxiosRequestConfig } from 'axios'
import { z } from 'zod'
import { callAPI } from './request'

/**
 * A type-safe API client function.
 * If the API has a DTO, the client takes a `data` argument.
 * Otherwise, it takes no arguments.
 * @returns A Promise that resolves with the API's Value Object (VO) or void.
 */
export type ApiClient<DTO, VO> = (...args: DTO extends void ? [] : [data: DTO]) => Promise<VO>;

/**
 * Base configuration for an API client.
 */
export interface ClientInfoBase {
    /** An optional Axios instance to use for requests. */
    axios?: Axios
    /** Optional Axios request configuration. */
    requestConfig?: AxiosRequestConfig
    /** An optional callback to handle errors. */
    onError?: (err: unknown) => Promise<void>
}

/**
 * Configuration object for creating a typed API client.
 */
export interface ClientInfo<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
> extends ClientInfoBase {
    /** The API definition created by `defineAPI`. */
    api: API<DTO, VO>
}

/**
 * Creates a type-safe client function for a given API definition.
 * @param clientInfo The client configuration, including the API definition and optional request settings.
 * @returns A function that can be called to make requests to the specified API endpoint.
 */
export function clientOfAPI<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
>(
    clientInfo: ClientInfo<DTO, VO>
): ApiClient<
    DTO extends ZodBase ? z.output<DTO> : void,
    VO extends ZodBase ? z.output<VO> : void
> {
    return async (...args: any[]): Promise<any> => {
        const [data] = args
        try {
            return await callAPI({
                requestConfig: clientInfo.requestConfig,
                axios: clientInfo.axios,
                api: clientInfo.api as any,
                data,
            })
        } catch (err: unknown) {
            console.error('API client request failed:', err)
            // Allow user-provided error handler to process the error
            await clientInfo.onError?.(err)
            // Re-throw to allow caller to handle the error as needed
            throw err
        }
    }
}
