import { API, ZodBase } from '@/def'
import type { Axios, AxiosRequestConfig } from 'axios'
import { z } from 'zod'
import { callAPI } from './request'

export type ApiClient<DTO, VO> = (...args: DTO extends void ? [] : [data: DTO]) => Promise<VO>;

export interface ClientInfoBase {
    axios?: Axios
    requestConfig?: AxiosRequestConfig
    onError?: (err: unknown) => Promise<void>
}

export interface ClientInfo<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
> extends ClientInfoBase {
    api: API<DTO, VO>
}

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
            console.error('Client error', err)
            await clientInfo.onError?.(err)
            throw err
        }
    }
}
