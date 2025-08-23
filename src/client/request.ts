import { z, ZodError } from 'zod'
import _axios, { Axios, AxiosRequestConfig } from 'axios'
import type { Result } from '@/Result'
import { InvalidDTOError } from '@/InvalidDTOError'
import { InvalidVOError } from '@/InvalidVOError'
import { APIError } from '@/APIError'
import { API, ZodBase } from '@/def'

export interface RequestInfo<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
> {
    api: API<DTO, VO>
    data: DTO extends ZodBase ? z.output<DTO> : void
    axios?: Axios
    requestConfig?: AxiosRequestConfig
}

export async function callAPI<
    DTO extends ZodBase | undefined,
    VO extends ZodBase | undefined,
>(
    req: RequestInfo<DTO, VO>
): Promise<VO extends ZodBase ? z.output<VO> : void> {
    const axios = req.axios ?? _axios
    const requestConfig = req.requestConfig ?? {}
    requestConfig.url = req.api.path
    requestConfig.method = 'post'
    requestConfig.headers ??= {}
    requestConfig.headers['Content-Type'] =
        'application/json'
    if (typeof req.api.dtoSchema === 'object') {
        try {
            await (req.api.dtoSchema as ZodBase).parseAsync(
                req.data
            )
        } catch (err: unknown) {
            if (err instanceof ZodError) {
                throw new InvalidDTOError(err)
            } else {
                throw new InvalidDTOError()
            }
        }
    }
    requestConfig.data = JSON.stringify(req.data)
    requestConfig.responseType = 'json'
    // requestConfig.

    const resp = await axios.request(requestConfig)

    if (resp.status !== 200) {
        throw new APIError(resp.status, 'Unknown error')
    }

    const result: Result<z.output<any>> = JSON.parse(
        resp.data as string
    )
    console.log('Direct response data', result)
    // console.log(resp.data)
    if (typeof result.success !== 'boolean') {
        throw new APIError(
            500,
            'Invalid response data format'
        )
    }

    if (result.success) {
        if (req.api.voSchema) {
            try {
                await (
                    req.api.voSchema as ZodBase
                ).parseAsync(result.data)
            } catch (err: unknown) {
                console.error(
                    'Server result is not valid',
                    req.api.voSchema,
                    result.data,
                    err
                )
                if (err instanceof ZodError) {
                    throw new InvalidVOError(err)
                } else {
                    throw new InvalidVOError()
                }
            }
        }

        return result.data
    } else {
        console.warn(
            `Invalid response code=${result.code},msg=${result.msg}`
        )
        throw new APIError(
            result.code,
            result.msg ?? 'Unknown error'
        )
    }
}
