import { Result } from "@/Result";
import { IDriver, JSONValue, RequestInfo, RespCallback } from "./IDriver";
import type { AxiosInstance, AxiosRequestConfig } from "axios";
import { APIError } from "@/errors";
import { z } from "zod";

import { fetchEventSource } from "@microsoft/fetch-event-source";

export class AxiosDriver implements IDriver {
    constructor(private readonly axios: AxiosInstance) { }
    async request(requestInfo: RequestInfo): Promise<Result<JSONValue>> {
        const requestConfig: AxiosRequestConfig = {
            url: requestInfo.path,
            method: 'post',
            headers: {
                'Content-Type': 'application/json'
            },
            data: requestInfo.requestBody
        }
        const resp = await this.axios.request(requestConfig)
        const result: Result<z.output<any>> = typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data
        return result
    }
    sse(requestInfo: RequestInfo, cb: RespCallback): void {
        throw new Error("Method not implemented.");
    }
}

export interface FetchDriverInit {
    headers?: Record<string, string>
    baseURL?: string
}
export class FetchDriver implements IDriver {
    constructor(private readonly init?: FetchDriverInit) {
        if (!init?.baseURL?.endsWith("/")) {
            throw new Error("baseURL must end with /")
        }
    }
    async request(requestInfo: RequestInfo): Promise<Result<JSONValue>> {
        const url = this.init?.baseURL ? `${this.init.baseURL}${requestInfo.path}` : requestInfo.path
        const resp = await fetch(url, {
            method: 'post',
            headers: {
                'Content-Type': 'application/json',
                ...this.init?.headers
            },
            body: requestInfo.requestBody
        })
        return await resp.json()
    }

    sse(requestInfo: RequestInfo, cb: RespCallback): void {
        const url = this.init?.baseURL ? `${this.init.baseURL}${requestInfo.path}` : requestInfo.path
        void fetchEventSource(url, {
            method: 'post',
            headers: {
                'Content-Type': 'application/json',
                ...this.init?.headers
            },
            body: requestInfo.requestBody,
            onmessage: (event) => {
                const a = event.data
                cb({
                    value: event.data,
                    done: false
                })
            }
        })
    }
}