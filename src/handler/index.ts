import { getDb } from '../api/shared/db.js';
import { createHandler, type Route } from '../api/shared/handler.js';
import { parametroController as c } from './controller.js';

export const routes: Route[] = [
  { method: 'GET', path: '/v1/parametros', rol: 'consulta', handle: c.listar },
  { method: 'POST', path: '/v1/parametros', rol: 'admin', idempotent: true, handle: c.crear },
  { method: 'GET', path: '/v1/parametros/{id}', rol: 'consulta', handle: c.obtener },
  { method: 'PUT', path: '/v1/parametros/{id}', rol: 'admin', handle: c.editar },
  { method: 'DELETE', path: '/v1/parametros/{id}', rol: 'admin', handle: c.cerrar },
];

export const handler = createHandler(routes, getDb);
