import { crearParametroSchema, editarParametroSchema, filtrosParametroSchema, ParametroService } from '@poseidon/core';
import { KyselyParametroRepository } from '@poseidon/db';
import { z } from 'zod';
import { HttpError } from '../api/shared/errors.js';
import type { RouteContext, RouteResult } from '../api/shared/handler.js';
import { jsonBody } from '../api/shared/http.js';

const service = ({ trx, auth }: RouteContext) => new ParametroService(new KyselyParametroRepository(trx, auth.tenantId));

/** Un id mal formado se responde igual que uno inexistente. */
function idParam({ params }: RouteContext): string {
  const id = z.uuid().safeParse(params.id);
  if (!id.success) throw new HttpError(404, 'Parámetro no encontrado');
  return id.data;
}

export const parametroController = {
  async listar(ctx: RouteContext): Promise<RouteResult> {
    const page = await service(ctx).listar(filtrosParametroSchema.parse(ctx.req.query));
    return { status: 200, body: page };
  },
  async obtener(ctx: RouteContext): Promise<RouteResult> {
    return { status: 200, body: { data: await service(ctx).obtener(idParam(ctx)) } };
  },
  async crear(ctx: RouteContext): Promise<RouteResult> {
    const data = crearParametroSchema.parse(jsonBody(ctx.req));
    return { status: 201, body: { data: await service(ctx).crear(data) } };
  },
  async editar(ctx: RouteContext): Promise<RouteResult> {
    const id = idParam(ctx);
    const cambios = editarParametroSchema.parse(jsonBody(ctx.req));
    return { status: 200, body: { data: await service(ctx).editar(id, cambios) } };
  },
  async cerrar(ctx: RouteContext): Promise<RouteResult> {
    return { status: 200, body: { data: await service(ctx).cerrar(idParam(ctx)) } };
  },
};
