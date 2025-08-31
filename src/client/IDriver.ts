import { Result } from "@/Result"

export interface RequestInfo {
    path: string
    requestBody?: string
}
export type JSONValue = any
export type SSEChunk = {
    done: true
} | {
    done: false
    value: JSONValue
} | {
    done: false
    errorMsg: string
}
export interface RespCallback {
    (chunk: SSEChunk): void
}
/**
 * Provide impl for fetch or axios to make they can use.
 */
export interface IDriver {
    request(requestInfo: RequestInfo): Promise<Result<JSONValue>>
    sse(requestInfo: RequestInfo, cb: RespCallback): void
}