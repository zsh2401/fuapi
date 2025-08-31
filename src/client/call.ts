import { ArgAPI, RetAPI, SSEArgAPI, SSEStdAPI, StdAPI, SSERetAPI, PlainAPI } from "@/api-types";
import { IDriver, SSEChunk } from "./IDriver";
import { ZodBase } from "@/types";
import { AsyncQueue } from "./AsyncQueue";

// Generate comments for all the overloads

/**
 * Call an API with a DTO and return a VO
 * @param driver - The driver to use
 * @param api - The API to call
 * @param dto - The DTO to pass to the API
 * @returns The VO returned by the API
 */
export function call<DTO extends ZodBase, VO extends ZodBase>(driver: IDriver, api: StdAPI<DTO, VO>, dto: DTO): Promise<VO>;

/**
 * Call an API with a DTO and return void
 * @param driver - The driver to use
 * @param api - The API to call
 * @param dto - The DTO to pass to the API
 * @returns Void
 */
export function call<DTO extends ZodBase>(driver: IDriver, api: ArgAPI<DTO>, dto: DTO): Promise<void>;

/**
 * Call an API and return a VO
 * @param driver - The driver to use
 * @param api - The API to call
 * @returns The VO returned by the API
 */
export function call<VO extends ZodBase>(driver: IDriver, api: RetAPI<VO>): Promise<VO>;

/**
 * Call an API with a DTO and return a VO
 * @param driver - The driver to use
 * @param api - The API to call
 * @param dto - The DTO to pass to the API
 * @returns The VO returned by the API
 */
export function call<DTO extends ZodBase, VO extends ZodBase>(driver: IDriver, api: StdAPI<DTO, VO>, dto: DTO): Promise<VO>;

/**
 * Call a plain API and return void
 * @param driver - The driver to use
 * @param api - The API to call
 * @returns Void    
 */
export function call(driver: IDriver, api: PlainAPI): Promise<void>;

/**
 * Call an SSE API with a DTO and return a VO
 * @param driver - The driver to use
 * @param api - The API to call
 * @param dto - The DTO to pass to the API
 * @returns The VO returned by the API
 */
export function call<DTO extends ZodBase, VO extends ZodBase>(driver: IDriver, api: SSEStdAPI<DTO, VO>, dto: DTO): Promise<AsyncGenerator<VO>>;

/**
 * Call an SSE API with a DTO and return void
export function call<DTO extends ZodBase>(driver: IDriver, api: SSEArgAPI<DTO>, dto: DTO): Promise<AsyncGenerator<void>>;

/**
 * Call an SSE API and return a VO
 * @param driver - The driver to use
 * @param api - The API to call
 * @returns The VO returned by the API
 */
export function call<VO extends ZodBase>(driver: IDriver, api: SSERetAPI<VO>): Promise<AsyncGenerator<VO>>;
export async function call(driver: IDriver, api: any, dto?: any): Promise<any> {
    let requestBodyStr: string | undefined;
    if (api.dtoSchema) {
        if (!dto) {
            throw new Error('DTO is required')
        }
        const schema = api.dtoSchema
        const verifiedValue = await schema.parseAsync(dto)
        requestBodyStr = JSON.stringify(verifiedValue)
    } else {
        requestBodyStr = void 0
    }
    if (api.sse === false) {
        const respBody = await driver.request({
            path: api.path,
            requestBody: requestBodyStr,
        })
        if (!respBody.success) {
            throw new Error(respBody.msg ?? "Error")
        }
        if (api.voSchema) {
            if (!respBody.data) {
                throw new Error('Response body is empty')
            }
            const data = await api.voSchema.parseAsync(respBody.data)
            return data;
        } else {
            return void 0;
        }
    } else {
        async function* asGenerator() {
            const queue = new AsyncQueue<SSEChunk>()
            driver.sse({
                path: api.path,
                requestBody: requestBodyStr,
            }, (chunk) => {
                queue.push(chunk)
            })
            while (true) {
                const chunk = await queue.deque()
                if (chunk.done) {
                    break;
                }
                if (chunk.errorMsg) {
                    throw new Error(chunk.errorMsg)
                }
                if (api.voSchema) {
                    const value = await api.voSchema.parseAsync(chunk.value)
                    yield value
                } else {
                    yield void 0
                }
            }
        }
        return asGenerator() satisfies AsyncGenerator<unknown>
    }
}