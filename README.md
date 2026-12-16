# Lambda parametros (Poseidon)

API HTTP de **parámetros de negocio por empresa, versionados por vigencia** (retenciones, tarifa de ICA, etc.). Función
`poseidon-parametros-prod`, handler `index.handler`, detrás de la API existente `poseidon-api-prod` con el autorizador
JWT de Cognito. **Autocontenida**. No publica en SQS.

## Endpoints
| Método y ruta | Rol | Notas |
|---|---|---|
| `GET /v1/parametros` | consulta | `pageSize` y `pageNumber` obligatorios; filtros `clave` (exacta) y `vigenteEn` (fecha) |
| `POST /v1/parametros` | **admin** | exige `Idempotency-Key`; `vigenteDesde` por defecto hoy (Colombia) |
| `GET /v1/parametros/{id}` | consulta | |
| `PUT /v1/parametros/{id}` | **admin** | solo `valor` y `vigenteHasta` (al menos uno) |
| `DELETE /v1/parametros/{id}` | **admin** | **no borra**: cierra la vigencia con la fecha de hoy |

Contrato completo en `swagger.yaml` (OpenAPI 3.0.3).

## Claves que el sistema necesita
Estas claves las leen otras lambdas; **sin las obligatorias fallan** las operaciones indicadas (las dos últimas son opcionales). Hay que cargarlas para cada empresa:
| Clave | Valor | Quién la usa |
|---|---|---|
| `retencion_fuente_pct` | número de 0 a 100 (porcentaje) | liquidación de **manifiestos** (y viajes) |
| `retencion_ica_por_mil` | número de 0 a 20, máximo dos decimales (por mil) | liquidación de **manifiestos** (y viajes) |
| `horas_pacto_cargue_default` | objeto `{"horas": n, "minutos": n}` | **remesas**, si la remesa no trae `pactoCargue` |
| `horas_pacto_descargue_default` | objeto `{"horas": n, "minutos": n}` | **remesas**, si la remesa no trae `pactoDescargue` |
| `nit_monitoreo_flota` | texto con el NIT | **manifiestos** (opcional): valor por defecto de `nitMonitoreoFlota` |
| `max_remesas_por_manifiesto` | entero positivo | **manifiestos** (opcional): tope de remesas por manifiesto |

Los valores oficiales los define la empresa/contabilidad: **no hay valores por defecto** en el sistema.
Ojo: la API no impide vigencias traslapadas de una misma clave, solo dos versiones con el mismo `vigenteDesde`.

## Estructura
```
parametros/
├── template.yaml        SAM: función, rol, logs, integración y 5 rutas en la API EXISTENTE
├── samconfig.toml       parámetros de despliegue
├── swagger.yaml         CONTRATO OpenAPI (mantener al día)
├── package.json  tsconfig.json
├── postman/             colección y environment de pruebas
└── src/
    ├── handler/         index.ts (rutas y handler) y controller.ts (controlador propio, sin CRUD genérico)
    ├── core/            parametros/ (schemas y service), shared/
    ├── db/              repositories/parametros.ts (repositorio propio con Kysely) y repos genéricos
    ├── aws/  api/shared/
```

## Despliegue
Requisitos: Node >= 20, **SAM CLI >= 1.175** (`nodejs22.x`), permisos de CloudFormation, Lambda, IAM, API Gateway,
Logs y S3.
```bash
cd lambdas-fuentes/parametros
npm install
sam validate --lint
sam build          # compila src/ con esbuild en cada despliegue
sam deploy         # muestra el changeset y pide confirmación
```

## Agregar un endpoint
1. Regla en `src/core/parametros/service.ts` (y validaciones zod en `schemas.ts`).
2. Método en `src/handler/controller.ts` y ruta en `routes` de `src/handler/index.ts`.
3. **Agregar la ruta en `template.yaml`** (recurso `AWS::ApiGatewayV2::Route`, explícita por método; no usar `ANY`:
   una ruta `ANY` con JWT atrapa el `OPTIONS` del preflight CORS y responde 401).
4. **Actualizar `swagger.yaml`**.
5. `npm run build`, luego `sam build && sam deploy`.

## Probar con Postman
Importar `postman/poseidon-parametros.postman_collection.json` y `postman/poseidon.postman_environment.json`. El token
(ID token de Cognito) se obtiene con <https://github.com/fernandoaguilar852/toool-token-poseidon>
(`node token.mjs <email> --refresh`); pegar el *refresh token* en `refreshToken`. Crear, editar y cerrar exigen un
usuario con rol **admin**. **Los tokens son credenciales: no compartirlos ni subirlos al repositorio.**

## Notas
- **Código recuperado** del source map del bundle entregado. El bundle compilado desde `src/` responde igual que el
  original (24 casos contra la BD real, sin escrituras). No venían los archivos de **tipos** (`model.ts`,
  `repository.ts`, `schema.ts`): `src/db/schema.ts` es un reemplazo mínimo y no hay chequeo con `tsc`.
- Cada lambda lleva su copia de `api/ core/ db/ aws/`; considerar un paquete compartido más adelante.
