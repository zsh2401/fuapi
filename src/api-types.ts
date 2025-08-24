import { ZodBase } from "./types"

export interface SSEStdAPI<DTO extends ZodBase,
    VO extends ZodBase,> extends StdAPI<DTO, VO> {
    sse: true
}

export interface SSEArgAPI<DTO extends ZodBase> extends ArgAPI<DTO> {
    sse: true
}

export interface SSERetAPI<VO extends ZodBase> extends RetAPI<VO> {
    sse: true
}

/**
 * Defines a standard API with both an input (DTO) and an output (VO) schema.
 */
export interface StdAPI<
    DTO extends ZodBase,
    VO extends ZodBase,
> {
    path: string
    dtoSchema: DTO
    voSchema: VO
}

/**
 * Defines an argument-only API that accepts input (DTO) but does not return data.
 */
export interface ArgAPI<DTO extends ZodBase> {
    path: string
    dtoSchema: DTO
}

/**
 * Defines a return-only API that does not accept input but returns data (VO).
 */
export interface RetAPI<VO extends ZodBase> {
    path: string
    voSchema: VO
}

/**
 * Defines a plain API that does not accept input or return data.
 */
export interface PlainAPI {
    path: string
}