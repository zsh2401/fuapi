import { z } from 'zod'

export type ZodBase = z.ZodObject<any, any, any, any>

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

export type API<
  DTO extends ZodBase | undefined,
  VO extends ZodBase | undefined,
> = (DTO extends ZodBase
  ? VO extends ZodBase
    ? StdAPI<DTO, VO>
    : ArgAPI<DTO>
  : VO extends ZodBase
  ? RetAPI<VO>
  : PlainAPI) & {
  path: string
  dtoSchema?: DTO
  voSchema?: VO
}

export function defineAPI<
  DTO extends ZodBase | undefined,
  VO extends ZodBase | undefined,
>(
  def: {
    path: string
    dtoSchema?: DTO
    voSchema?: VO
  } & (DTO extends ZodBase
    ? VO extends ZodBase
      ? { dtoSchema: DTO; voSchema: VO }
      : { dtoSchema: DTO; voSchema?: never }
    : VO extends ZodBase
    ? { dtoSchema?: never; voSchema: VO }
    : { dtoSchema?: never; voSchema?: never }),
): API<DTO, VO> {
  return def as any
}
