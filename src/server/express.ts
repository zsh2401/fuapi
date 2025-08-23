/* eslint-disable @typescript-eslint/no-unsafe-argument */
import type { Express, Request, Response } from 'express'
import { z } from 'zod'
import type { API, ZodBase } from '@/def'
import { ofError, ofSuccess, type Result } from '@/Result'

/**
 * The args of express handler implementation
 */
export interface HandlerArgs<DTO extends ZodBase | void> {
    request: Request
    response: Response
    dto: DTO extends ZodBase ? z.output<DTO> : void
}
export type HandlerResult<VO extends ZodBase | void> =
    VO extends ZodBase
    ? Promise<z.output<VO>>
    : Promise<void>

export interface Handler<
    DTO extends ZodBase | void,
    VO extends ZodBase | void,
> {
    (args: HandlerArgs<DTO>): HandlerResult<VO>
}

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

export function implApi(...args: any[]) {
    if (args.length >= 3) {
        const [express, api, handler, onError] = args
        _implApi(express, api, handler, onError ?? (() => { }))
    } else {
        const { express, api, handler, onError } = args[0]
        _implApi(express, api, handler, onError ?? (() => { }))
    }
}
//
function _implApi(
    express: Express,
    api: any,
    handler: any,
    onError: (err: Error) => void
): void {
    if (api.path.toLowerCase() !== api.path) {
        throw new Error('API path must be all lowercase')
    }
    express.post(api.path, async (request, response) => {
        const args: HandlerArgs<z.output<any>> = {
            request,
            response,
            dto: {} as z.output<any>,
        }
        let result: Result<any>
        try {
            if (api.dtoSchema) {
                if (
                    request.headers['content-type'] ===
                    'application/json'
                ) {
                    const json: string =
                        await readRequestBodyAsString(
                            request
                        )
                    const obj = JSON.parse(json)
                    await (
                        api.dtoSchema as ZodBase
                    ).parseAsync(obj)
                    args.dto = obj
                }
            }
            result = ofSuccess(await handler(args))
        } catch (err: unknown) {

            if (err instanceof Error) {
                onError(err)
            } else {
                onError(new Error(`Unknown error ${err as any}`))
            }

            result = ofError(err)
        }
        const str = JSON.stringify(result)
        response.setHeader(
            'Content-Type',
            'application/json'
        )
        response.send(str)
    })
}

async function readRequestBodyAsString(
    request: Request
): Promise<string> {
    return new Promise<string>((resolve) => {
        let data = ''

        request.on('readable', () => {
            let chunk
            while ((chunk = request.read()) !== null) {
                data += chunk
            }
        })

        request.on('end', () => {
            resolve(data)
        })
    })
}
