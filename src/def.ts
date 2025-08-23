import { z } from 'zod'

export type ZodBase = z.ZodObject<any, any, any, any>

// 使用更精确的类型区分
export interface StdAPI<
    DTO extends ZodBase,
    VO extends ZodBase,
> {
    path: string
    dtoSchema: DTO
    voSchema: VO
}

export interface ArgAPI<DTO extends ZodBase> {
    path: string
    dtoSchema: DTO
    voSchema?: never
}

export interface RetAPI<VO extends ZodBase> {
    path: string
    dtoSchema?: never
    voSchema: VO
}

export interface PlainAPI {
    path: string
    dtoSchema?: never
    voSchema?: never
}

export type API<DTO extends ZodBase = any, VO extends ZodBase = any> =
    | StdAPI<DTO, VO>
    | RetAPI<VO>
    | ArgAPI<DTO>
    | PlainAPI

// 使用条件类型来确保正确的类型推断
type DefineAPIResult<T> =
    T extends { dtoSchema: infer DTO; voSchema: infer VO }
    ? DTO extends ZodBase
    ? VO extends ZodBase
    ? StdAPI<DTO, VO>
    : never
    : never
    : T extends { dtoSchema: infer DTO; voSchema?: never }
    ? DTO extends ZodBase
    ? ArgAPI<DTO>
    : never
    : T extends { dtoSchema?: never; voSchema: infer VO }
    ? VO extends ZodBase
    ? RetAPI<VO>
    : never
    : T extends { dtoSchema?: never; voSchema?: never }
    ? PlainAPI
    : never

// 使用单一重载和条件类型
export function defineAPI<T extends { path: string; dtoSchema?: any; voSchema?: any }>(
    def: T
): DefineAPIResult<T>

export function defineAPI(def: any): any {
    return def
}
