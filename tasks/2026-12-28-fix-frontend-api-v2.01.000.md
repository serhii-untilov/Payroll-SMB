# Frontend & API v2.01.000 Alignment Analysis and Fix Plan

> **Branch analyzed:** `v2.01.000` (HEAD `802a1afa`) vs `master`  
> **Scope:** Complete Old -> New API mapping, root-cause diagnosis of why `apps/web` is broken at runtime despite passing `tsc -b && vite build`, and a phased fix plan covering `apps/api`, `packages/openapi`, and `apps/web`.

---

## 1. Executive Summary

Although `npm --workspace @repo/web run build` (`tsc -b && vite build`) currently exits with code `0`, **the frontend is broken at runtime across almost every user flow**. Commit `eba32aba` ("Fix openAPI and Frontend") patched TypeScript compilation errors using `Record<string, unknown>` parameters and `as unknown as ...` casts without reconciling the actual runtime contracts changed on `v2.01.000`.

The breakage stems from **three interacting layers**:

1. **Backend API breaking changes & runtime bugs (`apps/api`)** introduced during the v2.01.000 refactoring:
   - Global `ValidationPipe({ whitelist: true, transform: true })` was added in `apps/api/src/main.ts`, silently stripping request bodies for ~30 DTOs (including `AuthDto`, `CreateUserDto`, and almost all `Find*` / `List*QueryDto` / entity-mapped DTOs) that lack `class-validator` decorators.
   - Primary keys migrated from `number` (`serial`/`identity`) to 64-bit Snowflake `bigint` strings (`SnowflakeBase`), but **10 controllers still use `@Param('id', ParseIntPipe)`** (or `companyId`), silently truncating 18–19 digit Snowflake IDs past `Number.MAX_SAFE_INTEGER`.
   - `CompanyService`, `DepartmentService`, `JobService`, and `PersonService` pass unbound `this.mapper.toListItemDto` into `rows.map(...)`, crashing with `TypeError: Cannot read properties of undefined (reading 'toReadDto')` whenever a list has ≥ 1 row.
   - Four `GET :id` endpoints declare `@Body()` (`positions`, `payment-positions`, `tasks`, `work-time-norm`), which browsers/Axios drop on `GET`; three others (`payments`, `pay-periods`, `position-history`) removed `FindOne*Dto` without loading needed relations.
   - `UserCompanies` was replaced by `UserRole`, but `GET /api/user-roles` accepts no query/body parameters and loads neither `company`/`role` relations nor soft-deleted rows.
   - `DepartmentService.findOne` joins `u.id = :userId` instead of `u.userId = :userId` (always 404); `PersonMapper.toReadDto` swaps `firstName`/`lastName`; `AuthService.register`/`UserService.register` saves `password` instead of `passwordHash` and `UserService.toPublic` omits `'password'` instead of `'passwordHash'`.
2. **Corrupted OpenAPI specification & generated client (`apps/api/swagger.json`, `packages/openapi/src/api.ts`)**:
   - Controllers annotate `@ApiCreatedResponse` / `@ApiOkResponse` with full entity classes (`CompanyEntity`, `DepartmentEntity`, `JobEntity`, `UserRole`, `MinWage`, `PayPeriod`, `PaymentPosition`, `PaymentType`, `WorkTimeNorm`, `Role`) when the actual runtime responses are `string` (ID), `void`, or `*ReadDto`.
   - 26 nullable `string | null` / `string | undefined` DTO properties lack `type: String` in `@ApiProperty*`, generating TypeScript `object` types (e.g. `middleName?: object`).
   - `ListCompaniesQueryDto`, `ListDepartmentsQueryDto`, and `ListJobsQueryDto` emit as empty `{}` schemas because `PaginatedQuery` lacks Swagger & `class-validator`/`class-transformer` decorators.
3. **Frontend mismatches & runtime regressions (`apps/web`)**:
   - Forms (`CompanyDetails.hooks.ts`, `DepartmentForm.hooks.ts`) expect full entities (`response.id`, `dispatch(setCompany(response))`) from `create`/`update` endpoints that now return `string` ID or `void`.
   - Query hooks (`useDepartment`, `useUserCompany`, `usePayment`, `usePayPeriod`, `useUser`) pass DTO/options objects into the Axios `options?: RawAxiosRequestConfig` parameter of generated methods, or send flat `{ companyId }` instead of `{ filters: { companyId: [companyId] } }`.
   - `DepartmentList` reads `parentDepartment?.name` instead of `parentDepartmentName`; `UserCompanyList` crashes on `params.row.role.name` and missing `company` fields.
   - Dropdowns (`SelectDepartment`, `SelectJob`, `SelectPaymentType`, `SelectLaw`, `SelectAccounting`) retain `valueType={'number'}` / `type="number"` from the numeric-ID era; `SelectPersonForm` has a selection bug opening the Create dialog on existing persons; paginated lists (`useGetJobList`, `useGetPersonList`, `useGetDepartmentList`) silently truncate at default `limit = 20`.
   - `PayPeriodList.hooks.ts` misses `dispatch(...)` on `setPayPeriod(prior)`; `apps/web` has 10 ESLint errors (`max-len`) and 14 formatting warnings.

---

## 2. Complete Old (`master`) -> New (`v2.01.000`) API Mapping

> **Global changes affecting all resources:**
> - **ID type:** `number` -> `string` (Snowflake 64-bit `bigint` string) for all `BaseEntity` resources (`Law` uses `@PrimaryGeneratedColumn('identity')` typed as `string` in TS/Swagger).
> - **Optimistic concurrency:** `version` moved from request body (checked via `checkVersionOrFail`) to route parameter `/:id/:version` (except `Person` which uses `@Query('version')`, and `Payments.process`/`withdraw` which still pass `{ version }` in body; `PayPeriod.close`/`open` require BOTH `:version` path param and `{ version }` body).
> - **Controller singularization:** Most operation IDs in `@repo/openapi` changed from plural to singular (e.g., `companiesFindOne` -> `companyFindOne`, `departmentsFindAll` -> `departmentFindAll`, `usersFindCurrent` -> `userFindCurrent`, `personsFindAll` -> `personFindAll`, `jobsFindAll` -> `jobFindAll`, `payPeriodsFindAll` -> `payPeriodFindAll`, `paymentPositionsFindAll` -> `paymentPositionFindAll`, `paymentTypesFindAll` -> `paymentTypeFindAll`, `workNormsFindAll` -> `workTimeNormFindAll`).
> - **Enum renames:** `ResourceType` -> `Resource`; `AccessType` -> `Action`; `Sex` -> `Gender`; `WorkNormType` -> `WorkTimeNormType`.
> - **Find routes:** Most `POST .../find` -> `POST .../list`; `POST .../find/:id` -> `GET .../:id`.

### 2.1 App, Auth & SSE

| Resource | Old API (`master`) | New API (`v2.01.000`) | Breaking Changes & Frontend Impact |
|---|---|---|---|
| **App** | `GET /api`, `/api/ping`, `/api/title`, `/api/locales/:lang/:ns.json`, `POST /api/locales/add/:lng/:ns` | Unchanged (`appGetTitle`, etc.) | No breaking route change. |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/logout`, `GET /api/auth/refresh`, `POST /api/auth/demo` | Routes unchanged | **BROKEN at runtime:** `AuthDto` and `CreateUserDto` lack `class-validator` decorators -> stripped to `{}` by `ValidationPipe({ whitelist: true })`. `AuthService.register` passes `password` instead of `passwordHash` to `UserService.register`. |
| **SSE** | `SSE /api/server-events/company-stream/:companyId` (`ParseIntPipe`, `number`) | `SSE /api/server-events/company-stream/:companyId` (`ParseIntPipe`, `string`) | **BROKEN at runtime:** `ParseIntPipe` truncates 64-bit Snowflake `companyId`. `App.hooks.ts` also never closes `EventSource` on unmount/company change. |

### 2.2 Access Control & Audit

| Resource | Old API (`master`) | New API (`v2.01.000`) | Breaking Changes & Frontend Impact |
|---|---|---|---|
| **Access -> UserAccess** | `AccessController` (`/api/access`: CRUD + `POST available`, `available-user`, `available-user-company`) | **Removed.** Replaced by `UserAccessController`: `POST /api/user-access/can-user` (`userAccessCanUser`, body `AccessCheckDto`) | Frontend does not directly call `/access` or `/user-access` yet. |
| **Role** | `RolesController` (`/api/roles`: CRUD, `id: number`) | `RoleController` (`/api/roles`: `POST`, `GET`, `GET :id`, `PATCH :id/:version`, `DELETE :id/:version`, `POST :id/restore/:version`) | **Backend bugs:** `findOne`/`update`/`remove` still use `ParseIntPipe` on `id`; `update`/`remove`/`restore` return `void` while Swagger declares `Role`; `GET /roles` & `GET /roles/:id` miss `@UseGuards(AccessTokenGuard)`. |
| **AuditLog** | *(Did not exist)* | `AuditLogController` (`GET /api/audit-log`, `GET /api/audit-log/:id`) | New endpoint (not yet used by frontend; missing auth guard & uses `+id`). |

### 2.3 Users & User-Company / User-Role

| Resource | Old API (`master`) | New API (`v2.01.000`) | Breaking Changes & Frontend Impact |
|---|---|---|---|
| **Users -> User** | `POST /api/users` (`usersCreate`)<br>`GET /api/users?relations=` (`usersFindAll`)<br>`POST /api/users/current` + `FindOneUserDto` (`usersFindCurrent`)<br>`GET /api/users/:id?relations=` (`usersFindOne`)<br>`PATCH /api/users/:id` (`usersUpdate`)<br>`DELETE /api/users/:id` (`usersRemove`) | `POST /api/users` (`userCreate`)<br>`GET /api/users` (`userFindAll`, no `relations` query)<br>`POST /api/users/current` (`userFindCurrent`, **no body**)<br>`GET /api/users/:id` (`userFindOne`, no `relations` query)<br>`PATCH /api/users/:id` (`userUpdate`)<br>`DELETE /api/users/:id` (`userRemove`) | **BROKEN:**<br>1. `findOne`/`update`/`remove` use `ParseIntPipe` on Snowflake `id` -> corrupts ID.<br>2. `CreateUserDto` & `UpdateUserDto` have no `class-validator` decorators -> stripped by `whitelist: true`.<br>3. `userFindCurrent(params ?? {})` in `auth.service.ts` passes `{}` as `AxiosRequestConfig`.<br>4. Swagger declares `User` for `findCurrent`/`findOne`/`update`, while controller returns `PublicUserDataDto`.<br>5. `UserService.toPublic` omits `'password'` instead of `'passwordHash'`. |
| **UserCompanies -> UserRole** | `POST /api/user-companies` (`userCompaniesCreate`)<br>`POST /api/user-companies/find` + `FindAllUserCompanyDto { userId, relations, withDeleted }` -> `UserCompany[]`<br>`POST /api/user-companies/find/:id` + `FindOneUserCompanyDto`<br>`DELETE /api/user-companies/:id` -> `UserCompany`<br>`POST /api/user-companies/:id/restore` -> `UserCompany` | `POST /api/user-roles` (`userRoleCreate`) -> `string`<br>`GET /api/user-roles` (`userRoleFindAll`, **no params!**) -> `UserRole[]` (**no relations, no withDeleted**)<br>`GET /api/user-roles/:id` (`userRoleFindOne`) -> `UserRole`<br>`PATCH /api/user-roles/:id/:version` -> `void`<br>`DELETE /api/user-roles/:id/:version` -> `void`<br>`POST /api/user-roles/:id/restore/:version` -> `void`<br>`GET /api/user-roles/has-global-role/:roleType` (broken `@Param('userId')`) | **SEVERELY BROKEN:**<br>1. `useGetUserCompanyList` calls `api.userRoleFindAll(params)` where `params = { userId, relations: true, withDeleted: showDeleted }` is mistakenly passed as Axios config.<br>2. Backend `UserRoleService.findAll` does NOT load `company` or `role` relations and does NOT support `withDeleted` -> `UserCompanyList.hooks.ts` crashes on `params.row.role.name` and renders empty company name/payPeriod/dates.<br>3. `remove`/`restore` return `void` (Swagger says `UserRole`).<br>4. Unused DTOs (`ListUserRolesQueryDto`, `UserRoleFiltersDto`, `UserRoleReadDto`) exist in `apps/api/src/resources/user-role/dto/` but are not wired to the controller/service. |

### 2.4 Core Domain Resources (Refactored with Mappers & Paginated List DTOs)

| Resource | Old API (`master`) | New API (`v2.01.000`) | Breaking Changes & Frontend Impact |
|---|---|---|---|
| **Companies -> Company** | `POST /api/companies` -> `Company`<br>`GET /api/companies?relations=` -> `Company[]`<br>`GET /api/companies/last?relations=` -> `Company`<br>`GET /api/companies/:id?relations=` -> `Company`<br>`PATCH /api/companies/:id` -> `Company`<br>`DELETE /api/companies/:id` -> `Company`<br>`GET /api/companies/:id/calculate-payroll` -> `void` | `POST /api/companies` (`companyCreate`) -> **`string` (ID)**<br>`POST /api/companies/list` (`companyFindAll`, body `ListCompaniesQueryDto`) -> **`ListCompaniesDto { items, page }`**<br>`GET /api/companies/last` (`companyFindLast`) -> **`CompanyReadDto \| undefined`**<br>`GET /api/companies/:id` (`companyFindOne`) -> **`CompanyReadDto`**<br>`PATCH /api/companies/:id/:version` (`companyUpdate`) -> **`void`**<br>`DELETE /api/companies/:id/:version` (`companyRemove`) -> **`void`**<br>`POST /api/companies/:id/restore/:version` (`companyRestore`) -> **`void`**<br>`POST /api/companies/:id/calculate-payroll` (`companySalaryCalculate`) -> `void` | **SEVERELY BROKEN:**<br>1. Swagger declares `CompanyEntity` for `create`/`update`/`remove`/`restore`/`findOne`/`findLast`, hiding the actual `string`/`void`/`CompanyReadDto` returns.<br>2. `CompanyDetails.hooks.ts` reads `response.id` and runs `dispatch(setCompany(response))` on `create` (gets ID string) and `update` (gets `undefined`/empty string) -> crashes.<br>3. `CompanyService.findAll` crashes on `rows.map(this.mapper.toListItemDto)`.<br>4. `ListCompaniesQueryDto` is empty `{}` in Swagger & stripped by `whitelist: true`.<br>5. `CompanyReadDto` nullable strings emit as `object` in Swagger.<br>6. Frontend uses `CompanyEntity as Company` instead of `CompanyReadDto`. |
| **Departments -> Department** | `POST /api/departments` -> `Department`<br>`POST /api/departments/find` (`FindAllDepartmentDto { companyId, relations }`) -> `Department[]`<br>`POST /api/departments/find/:id` (`FindOneDepartmentDto`) -> `Department`<br>`PATCH /api/departments/:id` -> `Department`<br>`DELETE /api/departments/:id` -> `Department` | `POST /api/departments` (`departmentCreate`) -> **`string` (ID)**<br>`POST /api/departments/list` (`departmentFindAll`, body `ListDepartmentsQueryDto`) -> **`ListDepartmentsDto { items, page }`**<br>`GET /api/departments/:id` (`departmentFindOne`, **no body**) -> **`DepartmentReadDto`**<br>`PATCH /api/departments/:id/:version` (`departmentUpdate`) -> **`void`**<br>`DELETE /api/departments/:id/:version` (`departmentRemove`) -> **`void`**<br>`POST /api/departments/:id/restore/:version` (`departmentRestore`) -> **`void`** | **SEVERELY BROKEN:**<br>1. `DepartmentsTab` & `SelectDepartment` pass `{ companyId, relations }` instead of `{ filters: { companyId: [companyId] }, page: { page: 1, limit: 100 } }`.<br>2. `ListDepartmentsQueryDto` is empty `{}` in Swagger & stripped by `whitelist: true` -> filter never applied.<br>3. `DepartmentService.findAll` crashes on `rows.map(this.mapper.toListItemDto)`.<br>4. `DepartmentService.findOne` has `.andWhere('u.id = :userId')` instead of `u.userId = :userId` -> always 404.<br>5. `DepartmentList.hooks.tsx` reads `params.row.parentDepartment?.name` instead of `parentDepartmentName`.<br>6. `DepartmentForm.hooks.ts` expects `response.id` from `create` (returns `string`) and `update` (returns `void`).<br>7. `useGetDepartment(id, options)` passes `options` as Axios config.<br>8. `SelectDepartment` has `valueType={'number'}`; `CreateDepartmentDto.parentDepartmentId` & `DepartmentReadDto` fields emit as `object`. |
| **Jobs -> Job** | `POST /api/jobs` -> `Job`<br>`GET /api/jobs` -> `Job[]`<br>`GET /api/jobs/:id` -> `Job`<br>`PATCH /api/jobs/:id` -> `Job`<br>`DELETE /api/jobs/:id` -> `Job` | `POST /api/jobs` (`jobCreate`) -> **`string`**<br>`POST /api/jobs/list` (`jobFindAll`, body `ListJobsQueryDto`) -> **`ListJobsDto { items, page }`**<br>`GET /api/jobs/:id` (`jobFindOne`) -> **`JobReadDto`**<br>`PATCH /api/jobs/:id/:version` (`jobUpdate`) -> **`void`**<br>`DELETE /api/jobs/:id/:version` (`jobRemove`) -> **`void`**<br>`POST /api/jobs/:id/restore/:version` (`jobRestore`) -> **`void`** | **BROKEN:**<br>1. `JobService.findAll` crashes on `rows.map(this.mapper.toListItemDto)`.<br>2. `ListJobsQueryDto` is empty `{}` in Swagger & stripped by `whitelist: true`.<br>3. `useGetJobList` fetches default `limit = 20` (truncates jobs dropdown); `useGetJob` omits `id` from `queryKey`.<br>4. `SelectJob.tsx` uses `valueType={'number'}` and types items as `Job` instead of `JobListItemDto`.<br>5. Swagger declares `JobEntity` for `create`/`update`/`remove`/`restore`/`findOne`. |
| **Persons -> Person** | `POST /api/persons` -> `Person`<br>`GET /api/persons` -> `Person[]`<br>`GET /api/persons/:id` -> `Person`<br>`PATCH /api/persons/:id` -> `Person`<br>`DELETE /api/persons/:id` -> `Person` | `POST /api/persons` (`personCreate`) -> **`IdDto { id }`**<br>`GET /api/persons` (`personFindAll`, `@Query() ListPersonsQueryDto`) -> **`ListPersonsDto { items, page }`**<br>`GET /api/persons/:id` (`personFindOne`) -> **`PersonReadDto`**<br>`PATCH /api/persons/:id?version=` (`personUpdate`, **`@Query('version')`**) -> **`void`**<br>`DELETE /api/persons/:id?version=` (`personRemove`, **`@Query('version')`**) -> **`void`**<br>`POST /api/persons/:id/restore/:version` (`personRestore`) -> **`void`** | **BROKEN:**<br>1. `PersonService.findAll` crashes on `rows.map(this.mapper.toListItemDto)`.<br>2. `PersonMapper.toReadDto` swaps `firstName` and `lastName` in `buildFullName`.<br>3. `CreatePersonDto`, `UpdatePersonDto`, `PersonReadDto`, `PersonListItemDto` emit `middleName`/`taxId`/`phone`/`email` as `object` in Swagger (causing `as unknown as object` hacks in `SelectPerson`).<br>4. `SelectPersonForm.tsx` line 77 (`else if (option && !option.inputValue && option.label)`) triggers Create dialog when picking an existing person.<br>5. `useGetPersonList` truncates at default `limit = 20`; `GET /persons` query binding mismatches nested `ListPersonsQueryDto`.<br>6. `PATCH`/`DELETE` use `@Query('version')` inconsistently vs `@Param('version')` everywhere else. |

### 2.5 Payroll, Positions, Pay Periods, Payments & Tasks

| Resource | Old API (`master`) | New API (`v2.01.000`) | Breaking Changes & Frontend Impact |
|---|---|---|---|
| **PayPeriods -> PayPeriod** | `POST /api/pay-periods`<br>`POST /api/pay-periods/find` (`FindAllPayPeriodDto`)<br>`POST /api/pay-periods/current` (`FindCurrentPayPeriodDto`)<br>`POST /api/pay-periods/find/:id` (`FindOnePayPeriodDto`)<br>`PATCH /api/pay-periods/:id`<br>`DELETE /api/pay-periods/:id`<br>`POST /api/pay-periods/close/:id` (`ClosePayPeriodDto`)<br>`POST /api/pay-periods/open/:id` (`OpenPayPeriodDto`) | `POST /api/pay-periods` (`payPeriodCreate`)<br>`POST /api/pay-periods/list` (`payPeriodFindAll`)<br>`POST /api/pay-periods/current` (`payPeriodFindCurrent`)<br>`GET /api/pay-periods/:id` (`payPeriodFindOne`, **no body**)<br>`PATCH /api/pay-periods/:id/:version` (`payPeriodUpdate`) -> **`void`**<br>`DELETE /api/pay-periods/:id/:version` (`payPeriodRemove`) -> **`void`**<br>`POST /api/pay-periods/close/:id/:version` (`payPeriodClose`, body `ClosePayPeriodDto`)<br>`POST /api/pay-periods/open/:id/:version` (`payPeriodOpen`, body `OpenPayPeriodDto`) | **BROKEN:**<br>1. `FindAllPayPeriodDto`, `FindCurrentPayPeriodDto`, `ClosePayPeriodDto`, `OpenPayPeriodDto`, `CreatePayPeriodDto` lack `class-validator` decorators -> stripped by `whitelist: true`! (`findAll` falls back to fake period list; `findCurrent` returns fake period with `id: null`!)<br>2. `useGetPayPeriod(id, options)` passes `options` as Axios config.<br>3. `PayPeriodList.hooks.ts` `onOpen` calls `setPayPeriod(prior)` without `dispatch(...)`.<br>4. `update`/`remove` return `void` while Swagger declares `PayPeriod`. |
| **Positions** | `POST /api/positions`<br>`POST /api/positions/find` (`FindAllPositionDto`)<br>`POST /api/positions/find/:id` (`FindOnePositionDto`)<br>`PATCH /api/positions/:id`<br>`DELETE /api/positions/:id`<br>`POST /api/positions/balance`<br>`POST /api/positions/position-by-person` | `POST /api/positions` (`positionsCreate`)<br>`POST /api/positions/list` (`positionsFindAll`)<br>`GET /api/positions/:id` (`positionsFindOne`, **`@Body() FindOnePositionDto`!**)<br>`PATCH /api/positions/:id/:version` (`positionsUpdate`)<br>`DELETE /api/positions/:id/:version` (`positionsRemove`)<br>`POST /api/positions/balance` (`positionsFindBalance`)<br>`POST /api/positions/position-by-person` (`positionsFindFirstByPersonId`) | **SEVERELY BROKEN:**<br>1. `findOne`/`update`/`remove` use `@Param('id', ParseIntPipe)` -> corrupts Snowflake ID.<br>2. `GET /api/positions/:id` reads `@Body() params: FindOnePositionDto` -> Axios/browser drops body on GET, so `relations: true` & `onPayPeriodDate` are never received (`EditPosition` & `PositionHistoryPage` lose `person` & `history`).<br>3. `FindAllPositionDto`, `FindOnePositionDto`, `FindPositionByPersonDto`, `CreatePositionDto`, `UpdatePositionDto` lack `class-validator` decorators -> stripped by `whitelist: true`! |
| **PositionHistory** | `POST /api/position-history`<br>`POST /api/position-history/find/`<br>`POST /api/position-history/find/last`<br>`POST /api/position-history/find/:id` (`FindOnePositionHistoryDto`)<br>`PATCH /api/position-history/:id`<br>`DELETE /api/position-history/:id` | `POST /api/position-history` (`positionHistoryCreate`)<br>`POST /api/position-history/find/` (`positionHistoryFindAll` — kept `/find`)<br>`POST /api/position-history/find/last` (`positionHistoryFindLast`)<br>`GET /api/position-history/:id` (`positionHistoryFindOne`, **no params**)<br>`PATCH /api/position-history/:id/:version` (`positionHistoryUpdate`)<br>`DELETE /api/position-history/:id/:version` (`positionHistoryRemove`) | **BROKEN:**<br>1. `update`/`remove` use `@Param('id', ParseIntPipe)` -> corrupts Snowflake ID.<br>2. `CreatePositionHistoryDto`, `UpdatePositionHistoryDto`, `FindAllPositionHistoryDto` lack `class-validator` decorators -> stripped by `whitelist: true`! |
| **Payments** | `POST /api/payments`<br>`POST /api/payments/find` (`FindAllPaymentDto`)<br>`POST /api/payments/find/:id` (`FindOnePaymentDto`)<br>`PATCH /api/payments/:id`<br>`DELETE /api/payments/:id`<br>`POST /api/payments/restore/:id`<br>`POST /api/payments/process/:id`<br>`POST /api/payments/withdraw/:id` | `POST /api/payments` (`paymentsCreate`)<br>`POST /api/payments/list` (`paymentsFindAll`)<br>`GET /api/payments/:id` (`paymentsFindOne`, **no params!**)<br>`PATCH /api/payments/:id/:version` (`paymentsUpdate`)<br>`DELETE /api/payments/:id/:version` (`paymentsRemove`)<br>`POST /api/payments/:id/restore/:version` (`paymentsRestore`)<br>`POST /api/payments/process/:id` (`paymentsProcess`, body `{ version }`)<br>`POST /api/payments/withdraw/:id` (`paymentsWithdraw`, body `{ version }`) | **SEVERELY BROKEN:**<br>1. `update`/`remove`/`restore`/`process`/`withdraw` use `@Param('id', ParseIntPipe)` -> corrupts Snowflake ID.<br>2. `GET /api/payments/:id` calls `service.findOne(id)` without `relations` -> `payment.paymentType` and `payment.company` are missing on `EditPayment`; frontend `useGetPayment(id, { relations: true })` passes `{ relations: true }` as Axios config.<br>3. `FindAllPaymentDto`, `CreatePaymentDto`, `UpdatePaymentDto`, `ProcessPaymentDto`, `WithdrawPaymentDto` lack `class-validator` decorators -> stripped by `whitelist: true`! (`findAll` throws 400 `Should be defined companyId`!) |
| **PaymentPositions -> PaymentPosition** | `POST /api/payment-positions`<br>`POST /api/payment-positions/find`<br>`POST /api/payment-positions/find/:id`<br>`PATCH /api/payment-positions/:id`<br>`DELETE /api/payment-positions/:id` | `POST /api/payment-positions` (`paymentPositionCreate`)<br>`POST /api/payment-positions/list` (`paymentPositionFindAll`)<br>`GET /api/payment-positions/:id` (`paymentPositionFindOne`, **`@Body() FindOnePaymentPositionDto`!**)<br>`PATCH /api/payment-positions/:id/:version` (`paymentPositionUpdate`) -> **`void`**<br>`DELETE /api/payment-positions/:id/:version` (`paymentPositionRemove`) -> **`void`** | **BROKEN:**<br>1. `GET /api/payment-positions/:id` uses `@Body()` (dropped on GET).<br>2. `FindAllPaymentPositionDto`, `FindOnePaymentPositionDto`, `CreatePaymentPositionDto`, `UpdatePaymentPositionDto` lack `class-validator` decorators -> stripped by `whitelist: true` (`findAll` throws 400 `Should be defined paymentId`!).<br>3. `update`/`remove` return `void` while Swagger declares `PaymentPosition`. |
| **Tasks** | `POST /api/tasks`<br>`POST /api/tasks/find`<br>`POST /api/tasks/find/:id`<br>`PATCH /api/tasks/:id`<br>`DELETE /api/tasks/:id` | `POST /api/tasks` (`tasksCreate`)<br>`POST /api/tasks/list` (`tasksFindAll`)<br>`GET /api/tasks/:id` (`tasksFindOne`, **`@Body() FindOneTaskDto`!**)<br>`PATCH /api/tasks/:id/:version` (`tasksUpdate`)<br>`DELETE /api/tasks/:id/:version` (`tasksRemove`) | **BROKEN:**<br>1. `findOne`/`update`/`remove` use `@Param('id', ParseIntPipe)` -> corrupts Snowflake ID.<br>2. `GET /api/tasks/:id` uses `@Body()` (dropped on GET).<br>3. `FindAllTaskDto`, `FindOneTaskDto`, `CreateTaskDto`, `UpdateTaskDto` lack `class-validator` decorators -> stripped by `whitelist: true` (`tasksFindAll` sees empty `companyId` and always returns fake onboarding tasks!). |
| **Payrolls** | `POST /api/payroll`, `POST /api/payroll/find`, `GET /api/payroll/:id?relations=`, `PATCH /api/payroll/:id`, `DELETE /api/payroll/:id` | `POST /api/payroll`, `POST /api/payroll/list`, `GET /api/payroll/:id?relations=`, `PATCH /api/payroll/:id/:version`, `DELETE /api/payroll/:id/:version` | **Backend bugs:** `findOne`/`update`/`remove` use `ParseIntPipe` on Snowflake `id`; DTOs lack `class-validator` decorators. (Not currently called directly by `apps/web`; Payroll page uses `positions/balance`.) |

### 2.6 Reference & Calculation Resources

| Resource | Old API (`master`) | New API (`v2.01.000`) | Breaking Changes & Frontend Impact |
|---|---|---|---|
| **Accounting** | `GET /api/accounting`, `GET /api/accounting/:id` | Same routes (`accountingFindAll`, `accountingFindOne`) | **Broken:** `Accounting` extends `BaseEntity` (Snowflake `string`), so `findOne` `ParseIntPipe` corrupts ID; `SelectAccounting.tsx` passes `type="number"`. |
| **Laws** | `GET /api/laws`, `GET /api/laws/:id` | Same routes (`lawsFindAll`, `lawsFindOne`) | `Law.id` uses `@PrimaryGeneratedColumn('identity')` typed as `string` in TS/Swagger; `SelectLaw.tsx` passes `type="number"`. |
| **PaymentTypes -> PaymentType** | `Controller('payment-types')`: `POST`, `POST find`, `GET id`, `PATCH :id`, `DELETE :id` | **`Controller('payment-type')`** (singular!): `POST`, `POST list`, `GET :id`, `PATCH :id/:version` (-> `void`), `DELETE :id/:version` (-> `void`), `create` -> `string` | **Broken:**<br>1. `FindAllPaymentTypeDto` & `CreatePaymentTypeDto` lack `class-validator` decorators -> filter stripped by `whitelist: true` (payment type dropdowns return unfiltered list!).<br>2. `SelectPaymentType.tsx` uses `valueType={'number'}`.<br>3. Swagger declares `PaymentType` for `create`/`update`/`remove`. |
| **WorkNorms -> WorkTimeNorm** | `Controller('work-norms')`: `POST`, `POST find`, `POST find/:id`, `PATCH :id`, `DELETE :id` | **`Controller('work-time-norm')`** (singular!): `POST` (-> `string`), `POST list`, `GET :id` (**`@Body() FindWorkTimeNormDto`!**), `PATCH :id/:version` (-> `void`), `DELETE :id/:version` (-> `void`) | **Broken:**<br>1. `GET :id` uses `@Body()` (dropped on GET).<br>2. `FindWorkTimeNormDto`, `CreateWorkTimeNormDto`, `UpdateWorkTimeNormDto` lack `class-validator` decorators -> stripped.<br>3. `create`/`update`/`remove` return `string`/`void` while Swagger declares `WorkTimeNorm`. |
| **MinWage** | `POST`, `POST` (duplicate!), `GET :id`, `PATCH :id`, `DELETE :id` | `POST` (-> `string`), `GET`, `GET :id`, `PATCH :id/:version` (-> `void`), `DELETE :id/:version` (-> `void`) | Swagger declares `MinWage` for `create`/`update`/`remove`. Not yet called directly by `apps/web`. |
| **PayFundTypes** | `POST`, `GET`, `GET :id`, `PATCH :id`, `DELETE :id` | `POST`, `GET`, `GET :id`, `PATCH :id/:version`, `DELETE :id/:version` | Not yet called directly by `apps/web`. |
| **PayFunds -> PayFund** | `Controller('fund')`: `POST`, `GET :id`, `PATCH :id`, `DELETE :id`, `POST find` | `Controller('fund')`: `POST`, `GET :id`, `PATCH :id`, `DELETE :id`, `POST list` | `FindPayFundDto` lacks `class-validator`; `findOne` Swagger incorrectly says `array`. Not yet called directly by `apps/web`. |
| **PaymentDeductions / PaymentFunds** | Empty controllers | Empty controllers | No endpoints (calculation datasheets). |

---

## 3. Root-Cause Defect Inventory

### 3.1 Critical Backend & OpenAPI Blockers (`apps/api`)

| ID | Severity | Issue | Affected Files |
|---|---|---|---|
| **B1** | **P0 Blocker** | `ValidationPipe({ whitelist: true, transform: true })` strips properties on ~30 request DTOs that have no `class-validator` decorators (breaks login, registration, tasks, pay periods, positions, payments, payment positions, payment types, work time norms, paginated lists). | `apps/api/src/main.ts` and all request DTOs (see Phase 1.1) |
| **B2** | **P0 Blocker** | `@Param('id', ParseIntPipe)` / `@Param('companyId', ParseIntPipe)` corrupts 64-bit Snowflake `bigint` string IDs on 9–10 controllers. | `sse`, `accounting`, `payments`, `positions`, `position-history`, `payrolls`, `tasks`, `role`, `user` controllers |
| **B3** | **P0 Blocker** | Unbound `rows.map(this.mapper.toListItemDto)` throws `TypeError` (`this` is `undefined`) on every non-empty list query. | `company.service.ts`, `department.service.ts`, `job.service.ts`, `person.service.ts` |
| **B4** | **P0 Blocker** | `UserRoleController.findAll` (`GET /api/user-roles`) has no filter/options params, does not load `company`/`role` relations, and does not support `withDeleted` (required by User -> Companies tab). | `user-role.controller.ts`, `user-role.service.ts`, `user-role/dto/*` |
| **B5** | **P0 Blocker** | `GET :id` endpoints using `@Body()` fail in browsers/Axios (`positions`, `payment-positions`, `tasks`, `work-time-norm`); `GET /api/payments/:id` fails to load `paymentType`/`company` relations. | `positions.controller.ts`, `payment-position.controller.ts`, `tasks.controller.ts`, `work-time-norm.controller.ts`, `payments.controller.ts` |
| **B6** | **P0 Blocker** | `DepartmentService.findOne` queries `.andWhere('u.id = :userId')` instead of `u.userId = :userId` -> always returns 404. | `apps/api/src/resources/department/department.service.ts` |
| **B7** | **P1 High** | Swagger response decorators lie (`CompanyEntity`/`DepartmentEntity`/`JobEntity`/`UserRole`/etc. declared when controllers return `string`, `void`, or `*ReadDto`), causing `@repo/openapi` to generate false return types. | `company`, `department`, `job`, `user-role`, `user`, `min-wage`, `pay-period`, `payment-position`, `payment-type`, `work-time-norm`, `role` controllers |
| **B8** | **P1 High** | 26 nullable `string \| null` / `string \| undefined` DTO properties lack `{ type: String }` in `@ApiProperty*` -> generated as `object` in OpenAPI; `ListCompaniesQueryDto`, `ListDepartmentsQueryDto`, `ListJobsQueryDto` emit as empty `{}` in Swagger. | `company/dto/*`, `department/dto/*`, `job/dto/*`, `person/dto/*` |
| **B9** | **P1 High** | `AuthService.register` / `UserService.register` saves `password` instead of `passwordHash` (breaks newly registered user login); `UserService.toPublic` omits `'password'` instead of `'passwordHash'` (leaks `passwordHash`). | `apps/api/src/auth/auth.service.ts`, `apps/api/src/resources/user/user.service.ts` |
| **B10** | **P2 Medium** | `PersonMapper.toReadDto` passes `(entity.firstName, entity.lastName, ...)` to `buildFullName(lastName, firstName, ...)`; `PersonController` uses `@Query('version')` and `@Get() @Query() ListPersonsQueryDto` inconsistently vs other refactored controllers (`POST list`, `PATCH :id/:version`, `DELETE :id/:version`); `UserRoleController.hasGlobalRole` references missing `:userId` param. | `person.mapper.ts`, `person.controller.ts`, `user-role.controller.ts` |

### 3.2 Critical Frontend Defects (`apps/web`)

| ID | Severity | Issue | Affected Files |
|---|---|---|---|
| **F1** | **P0 Blocker** | Company create/update expects `CompanyEntity` response (`response.id`, `setCompany(response)`); actually gets `string` ID / `void` and `CompanyReadDto` from `findOne`/`findLast`. | `hooks/queries/useCompany.ts`, `pages/company/tabs/company/CompanyDetails.hooks.ts`, `store/slices/companySlice.ts`, `app/App.hooks.ts`, all `CompanyEntity as Company` imports |
| **F2** | **P0 Blocker** | Department list sends `{ companyId, relations: true }` instead of `ListDepartmentsQueryDto`; list column reads `parentDepartment?.name` instead of `parentDepartmentName`; form expects `response.id` from `create`/`update`; `useGetDepartment` passes `options` as Axios config. | `hooks/queries/useDepartment.ts`, `pages/company/tabs/departments/DepartmentsTab.tsx`, `DepartmentList.hooks.tsx`, `DepartmentForm.hooks.ts`, `components/SelectDepartment.tsx` |
| **F3** | **P0 Blocker** | User Companies tab passes `{ userId, relations, withDeleted }` as Axios config to `api.userRoleFindAll`; crashes on `params.row.role.name` and missing `company` fields/soft-deleted rows. | `hooks/queries/useUserCompany.ts`, `pages/user/tabs/companies/UserCompanyTab.tsx`, `UserCompanyList.hooks.ts` |
| **F4** | **P0 Blocker** | `EditPayment`, `EditPosition`, `PositionHistoryPage`, `useGetPayPeriod`, `useGetTask`, `useGetWorkTimeNorm`, `userFindCurrent` pass old `FindOne*` option objects to `GET` endpoints (either as Axios config or dropped `GET` body). | `hooks/queries/usePayment.ts`, `usePayPeriod.ts`, `usePosition.ts`, `usePaymentPosition.ts`, `useTask.ts`, `useWorkTimeNorm.ts`, `services/auth/auth.service.ts` |
| **F5** | **P1 High** | Leftover numeric ID settings in selectors (`valueType={'number'}` / `type="number"`) corrupt or mismatch string IDs. | `components/SelectDepartment.tsx`, `SelectJob.tsx`, `SelectPaymentType.tsx`, `SelectLaw.tsx`, `SelectAccounting.tsx` |
| **F6** | **P1 High** | `SelectPerson` has `as unknown as object` casts on `middleName` and a bug in `SelectPersonForm.tsx` (`!option.inputValue && option.label` without `!option.value`) that opens the Create Person dialog when selecting an existing person. | `components/SelectPerson/SelectPersonForm.tsx`, `SelectPersonForm.hooks.ts`, `CreatePerson.tsx` |
| **F7** | **P1 High** | Paginated list queries (`useGetJobList`, `useGetPersonList`, `useGetDepartmentList`) omit `page: { page: 1, limit: 100 }`, silently truncating dropdowns/tables at 20 rows. `useGetJob` omits `id` from `queryKey`. | `hooks/queries/useJob.ts`, `usePerson.ts`, `useDepartment.ts` |
| **F8** | **P2 Medium** | `PayPeriodList.hooks.ts` `onOpen` calls `setPayPeriod(prior)` without `dispatch(...)`. `App.hooks.ts` does not close `EventSource` in `useEffect` cleanup. | `pages/company/tabs/pay-periods/PayPeriodList.hooks.ts`, `app/App.hooks.ts` |
| **F9** | **P2 Medium** | 10 ESLint errors (`max-len`) and 14 Prettier warnings across `apps/web/src` from commit `eba32aba`. | `PayrollCalcDate.tsx`, `CreatePerson.tsx`, `usePayPeriod.ts`, `EmployeePaymentTab.tsx`, `PositionsTab.hooks.ts`, `App.hooks.ts`, `useDepartment.ts`, `usePerson.ts`, `EmployeePaymentList.tsx` |

---

## 4. Phased Fix Plan

### Phase 1: Fix Backend API Contracts & Runtime Blockers (`apps/api`)

> **Goal:** Make every backend endpoint consumed by `apps/web` function reliably with `ValidationPipe({ whitelist: true, transform: true })`, 64-bit Snowflake string IDs, accurate Swagger metadata, and consistent HTTP semantics.

1. **Add `class-validator` + `@ApiProperty*` + `@Type` decorators to all request DTOs (Fixes B1, B8):**
   - **Auth & User:**
     - `apps/api/src/auth/dto/auth.dto.ts`: `@IsEmail()` / `@IsString()` on `email`, `@IsString()` on `password`, `@IsOptional() @IsBoolean()` on `rememberMe`.
     - `apps/api/src/resources/user/dto/create-user.dto.ts`: `@IsString()` on `firstName`, `lastName`, `password`; `@IsEmail()` on `email`; `@IsOptional() @IsString()` on `roleId` (keep optional for public self-registration).
     - `apps/api/src/resources/user/dto/update-user.dto.ts`: explicit validated fields (`firstName`, `lastName`, `email`, `language`, `isActive`, `refreshToken`) instead of unvalidated `OmitType(User, ...)`.
   - **Paginated query DTOs (ensure `search`, `filters`, `sorting`, `page` survive `whitelist: true` and instantiate nested classes for `ApplyFiltersUtil`):**
     - `apps/api/src/resources/company/dto/list-companies-query.dto.ts`
     - `apps/api/src/resources/department/dto/list-departments-query.dto.ts`
     - `apps/api/src/resources/job/dto/list-jobs-query.dto.ts`
     - `apps/api/src/resources/user-role/dto/list-user-roles-query.dto.ts`
     - Follow `ListPersonsQueryDto` pattern: declare `@ApiPropertyOptional`, `@IsOptional()`, `@ValidateNested()`, `@Type(() => ...)` on `search`, `filters`, `sorting`, `page`.
   - **Find / Action / Create / Update DTOs for non-refactored resources:**
     - `pay-period/dto/`: `find-all-pay-period.dto.ts`, `find-current-pay-period.dto.ts`, `create-pay-period.dto.ts`, `close-pay-period.dto.ts`, `open-pay-period.dto.ts`
     - `positions/dto/`: `find-all-position.dto.ts`, `find-one-position.dto.ts`, `find-position-balance.dto.ts`, `find-position-by-person.dto.ts`, `create-position.dto.ts`
     - `position-history/dto/`: `find-all-position-history.dto.ts`, `find-one-position-history.dto.ts`, `create-position-history.dto.ts`
     - `payments/dto/`: `find-all-payment.dto.ts`, `find-one-payment.dto.ts`, `create-payment.dto.ts`, `process-payment.dto.ts`, `withdraw-payment.dto.ts`
     - `payment-position/dto/`: `find-all-payment-position.dto.ts`, `find-one-payment-position.dto.ts`, `create-payment-position.dto.ts`
     - `payment-type/dto/`: `find-all-payment-type.dto.ts`, `create-payment-type.dto.ts`
     - `tasks/dto/`: `find-all-task.dto.ts`, `find-one-task.dto.ts`, `create-task.dto.ts`
     - `work-time-norm/dto/`: `find-work-time-norm.dto.ts`, `create-work-time-norm.dto.ts`, `create-work-time-norm-period.dto.ts`
     - `payrolls/dto/`: `find-payroll.dto.ts`, `create-payroll.dto.ts`
     - `pay-fund/dto/`: `find-pay-fund.dto.ts`, `create-pay-fund.dto.ts`
     - `job/dto/create-job.dto.ts`, `role/dto/create-role.dto.ts`
   - Ensure every `Date` property has `@Type(() => Date) @IsDate()` and every nullable `string | null` / `string | undefined` property has `@ApiPropertyOptional({ type: String, nullable: true })` (fixing all 26 `type: object` Swagger properties across `CompanyReadDto`, `DepartmentReadDto`, `CreateDepartmentDto`, `CreatePersonDto`, `PersonReadDto`, etc.).

2. **Remove `ParseIntPipe` from all Snowflake `bigint` string ID route parameters (Fixes B2):**
   - Remove `ParseIntPipe` on `id` / `companyId` (keep `ParseIntPipe` ONLY on `version: number`!) in:
     - `apps/api/src/processor/server-sent-events/sse.controller.ts` (`companyId`)
     - `apps/api/src/resources/accounting/accounting.controller.ts` (`findOne`)
     - `apps/api/src/resources/payments/payments.controller.ts` (`update`, `remove`, `restore`, `process`, `withdraw`)
     - `apps/api/src/resources/positions/positions.controller.ts` (`findOne`, `update`, `remove`)
     - `apps/api/src/resources/position-history/position-history.controller.ts` (`update`, `remove`)
     - `apps/api/src/resources/payrolls/payrolls.controller.ts` (`findOne`, `update`, `remove`)
     - `apps/api/src/resources/tasks/tasks.controller.ts` (`findOne`, `update`, `remove`)
     - `apps/api/src/resources/role/role.controller.ts` (`findOne`, `update`, `remove`)
     - `apps/api/src/resources/user/user.controller.ts` (`findOne`, `update`, `remove`)

3. **Fix unbound mapper callbacks and service bugs (Fixes B3, B6, B9, B10):**
   - Change `rows.map(this.mapper.toListItemDto)` -> `rows.map((row) => this.mapper.toListItemDto(row))` in:
     - `apps/api/src/resources/company/company.service.ts`
     - `apps/api/src/resources/department/department.service.ts`
     - `apps/api/src/resources/job/job.service.ts`
     - `apps/api/src/resources/person/person.service.ts`
   - `apps/api/src/resources/department/department.service.ts`: in `findOne`, change `.andWhere('u.id = :userId', { userId })` -> `.andWhere('u.userId = :userId', { userId })`.
   - `apps/api/src/resources/person/mappers/person.mapper.ts`: fix argument order in `toReadDto`: `PersonMapper.buildFullName(entity.lastName, entity.firstName, entity.middleName)`.
   - `apps/api/src/auth/auth.service.ts` & `apps/api/src/resources/user/user.service.ts`:
     - Store hashed password in `passwordHash` during `register` (and generate Snowflake `id` or use `repository.create(...)` so `@BeforeInsert()` runs).
     - Fix `toPublic(user)` to `_.omit(user, ['passwordHash', 'refreshToken'])`.
   - `apps/api/src/resources/user-role/user-role.controller.ts`: fix `hasGlobalRole` route to use `getUserId(req)` with `@UseGuards(AccessTokenGuard)` (or add `:userId` param if admin-only).

4. **Fix `GET :id` endpoints with `@Body()` or missing relations (Fixes B4, B5):**
   - Replace `@Body()` on `GET :id` with `@Query()` (using `@Type(() => Boolean)` / `@Transform(...)` for booleans and `@Type(() => Date)` for dates) on:
     - `GET /api/positions/:id` (`relations`, `onDate`, `onPayPeriodDate`, `withDeleted`)
     - `GET /api/payment-positions/:id` (`relations`, `withDeleted`)
     - `GET /api/tasks/:id` (`relations`)
     - `GET /api/work-time-norm/:id` (`relations`)
   - Add optional `@Query()` (`relations`, `withDeleted`) or load default required relations on:
     - `GET /api/payments/:id` -> pass `relations`/`withDeleted` query to `PaymentsService.findOne(id, params)` (so `paymentType` & `company` load on `EditPayment`).
     - `GET /api/pay-periods/:id` -> accept optional `fullFieldList` / `relations` query if needed.
   - **UserRole (`GET /api/user-roles` or `POST /api/user-roles/list`) (Fixes B4):**
     - Support `relations?: boolean` and `withDeleted?: boolean` (via `@Query()` on `GET /api/user-roles`, or via `POST /api/user-roles/list` returning `UserRole[]` / `ListUserRolesDto`) and load `relations: { company: true, role: true }` when requested, scoped to authenticated `userId` (or filtered by `userId` if authorized).
   - **Standardize `PersonController` (optional but strongly recommended for consistency, Fixes B10):**
     - Either convert `findAll` to `POST /api/persons/list` (matching `company`, `department`, `job`) or flatten `ListPersonsQueryDto` for `GET` query strings so filtering/pagination actually works.
     - Align `update`/`remove` to `@Patch(':id/:version')` / `@Delete(':id/:version')` (or keep `@Query('version')` and document clearly).

5. **Align Swagger `@ApiCreatedResponse` / `@ApiOkResponse` decorators and return shapes with Option A (Fixes B7):**
   - **Standardized contract (Option A, matching `PersonController`):**
     - `create` returns `IdDto` (`{ id: string }`) with `@ApiCreatedResponse({ type: IdDto })` on refactored controllers (`CompanyController`, `DepartmentController`, `JobController`, `UserRoleController`, `MinWageController`, `PaymentTypeController`, `WorkTimeNormController`, `PersonController`).
     - `update` / `remove` / `restore` return `void` with `@ApiOkResponse({ description: '...' })` (no misleading entity `type:`) on all controllers whose services return `Promise<void>` (`Company`, `Department`, `Job`, `UserRole`, `Person`, `MinWage`, `PayPeriod`, `PaymentPosition`, `PaymentType`, `WorkTimeNorm`, `Role`).
     - `findOne` / `findLast` declare exact `*ReadDto` (`CompanyReadDto`, `DepartmentReadDto`, `JobReadDto`, `PublicUserDataDto`).

---

### Phase 2: Regenerate & Audit OpenAPI Client (`packages/openapi`)

1. Run `npm run codegen` (requires Docker Postgres running via `npm run db` and `@repo/api` build).
2. Verify `apps/api/swagger.json` with automated checks:
   - Zero empty request query schemas (`ListCompaniesQueryDto`, `ListDepartmentsQueryDto`, `ListJobsQueryDto` all have `search`, `filters`, `sorting`, `page`).
   - Zero accidental `type: "object"` on nullable string fields (`middleName`, `taxId`, `phone`, `email`, `lawId`, `lawName`, `accountingId`, `accountingName`, `companyName`, `parentDepartmentId`, `parentDepartmentName`).
   - Zero `GET` endpoints with a `requestBody`.
   - Every response schema matches its controller's actual TypeScript return type.
3. Verify `packages/openapi` builds cleanly (`npm --workspace @repo/openapi run build`).

---

### Phase 3: Fix Frontend Services, Store & Query Hooks (`apps/web/src/services`, `store`, `hooks/queries`)

1. **Auth & Current User (`services/auth/auth.service.ts`, `hooks/queries/useUser.ts`, `context/AuthContext.tsx`):**
   - Remove bogus `params ?? {}` argument passed to `api.userFindCurrent()` (do not pass empty `{}` as `AxiosRequestConfig`).
   - Standardize user type across `useUser.ts`, `UserPage.tsx`, `UserDetailsForm.hooks.ts`, `UserCompanyTab.tsx`, `GreetingUser.tsx`, `useUserName.ts` to `PublicUserDataDto` (matching backend return type).
2. **Company (`hooks/queries/useCompany.ts`, `store/slices/companySlice.ts`, `app/App.hooks.ts`):**
   - Switch type from `CompanyEntity as Company` -> `CompanyReadDto` across `useCompany.ts`, `companySlice.ts`, and all page/component prop types.
   - Update `useCreateCompany` return type to `IdDto` and `useUpdateCompany` / `useRemoveCompany` to `void`.
   - In `App.hooks.ts`:
     - Close `eventSource` in `useEffect` cleanup (`return () => eventSource.close()`).
     - Guard `initCompany` when `localStorage.getItem('companyId')` points to a deleted/inaccessible company (catch 404/403 and fall back to `api.companyFindLast()`).
3. **Department (`hooks/queries/useDepartment.ts`):**
   - Switch from `DepartmentEntity as Department` -> `DepartmentReadDto` / `DepartmentListItemDto`.
   - Update `useGetDepartment(id)` to call `api.departmentFindOne(id)` (no bogus `options` as Axios config).
   - Update `useGetDepartmentList(companyId: string)` to send proper `ListDepartmentsQueryDto`:
     ```ts
     api.departmentFindAll({
       filters: { companyId: [companyId] },
       page: { page: 1, limit: 100 },
     })
     ```
     Remove `as unknown as Department[]` cast.
   - Update `useCreateDepartment` return type to `IdDto` and `useUpdateDepartment` / `useRemoveDepartment` to `void`.
4. **User Companies / User Roles (`hooks/queries/useUserCompany.ts`):**
   - Update `useGetUserCompanyList` to pass typed query/body params (`relations: true`, `withDeleted`) matching the Phase 1.4 `user-roles` endpoint (NOT passing params as `AxiosRequestConfig`!).
   - Ensure sorting handles missing `company?.name` safely.
5. **Jobs & Persons (`hooks/queries/useJob.ts`, `hooks/queries/usePerson.ts`):**
   - `useGetJob(id)`: fix `queryKey` from `[Resource.Job]` -> `[Resource.Job, { id }]`, add `enabled: !!id`, type as `JobReadDto`.
   - `useGetJobList()`: pass `{ page: { page: 1, limit: 100 } }` (or support pagination/search).
   - `useGetPersonList()`: pass pagination params (`limit: 100`, or `POST /persons/list` if standardized in Phase 1.4) so dropdowns aren't truncated at 20.
6. **Pay Periods, Payments, Payment Positions, Positions, Tasks, WorkTimeNorm (`usePayPeriod.ts`, `usePayment.ts`, `usePaymentPosition.ts`, `usePosition.ts`, `useTask.ts`, `useWorkTimeNorm.ts`):**
   - Update all `findOne` hooks (`useGetPayPeriod`, `useGetPayment`, `useGetPaymentPosition`, `useGetPosition`, `useGetTask`, `useGetWorkTimeNorm`) to pass query parameters (matching Phase 1.4 `@Query()` signatures) instead of `GET` bodies or Axios config objects.
   - Update `useWorkTimeNorm` mutations (`create`/`update`/`remove`) to match actual return types.

---

### Phase 4: Fix Frontend Pages, Forms & Components (`apps/web/src/pages`, `components`)

1. **Company Details (`pages/company/tabs/company/CompanyDetails.hooks.ts`):**
   - Remove `as unknown as FormType` / `as unknown as CreateCompanyDto` casts once Swagger DTOs are fixed.
   - Fix `onSubmit`:
     - On **create**: get created `{ id }` (`IdDto`) from `createCompany.mutateAsync(...)`, fetch `const created = (await api.companyFindOne(id)).data`, call `setCompanyId(created.id)`, `reset(...)`, and `dispatch(setCompany(created))`.
     - On **update**: after `await updateCompany.mutateAsync(...)`, fetch `const updated = (await api.companyFindOne(company.id)).data`, reset form, and `if (!currentCompany || currentCompany.id === updated.id) dispatch(setCompany(updated))`.
2. **Departments (`pages/company/tabs/departments/`):**
   - `DepartmentsTab.tsx`: pass `company.id` to updated `useGetDepartmentList`.
   - `DepartmentList.hooks.tsx`: change `parentDepartment` column `valueGetter` from `params.row.parentDepartment?.name ?? ''` -> `params.row.parentDepartmentName ?? ''`.
   - `DepartmentForm.hooks.ts`: fix `onSubmit` to read `{ id }` (`IdDto`) on create (`setDepartmentId(id)`) and handle `void` on update (no `response.id` crash).
   - Update props/types from `DepartmentEntity` -> `DepartmentReadDto` / `DepartmentListItemDto`.
3. **Pay Periods (`pages/company/tabs/pay-periods/PayPeriodList.hooks.ts`):**
   - Fix `onOpen`: wrap `setPayPeriod(prior)` in `dispatch(setPayPeriod(prior))`!
4. **User Profile & Companies (`pages/user/tabs/companies/`):**
   - `UserCompanyTab.tsx` & `UserCompanyList.hooks.ts`: align with updated `useGetUserCompanyList` response; guard `params.row.role?.name` with optional chaining; verify Delete / Restore / Show Deleted flows work with `version` and soft-delete fields (`deletedDate`).
5. **Selectors & Form Controls (`apps/web/src/components/`):**
   - Change `valueType={'number'}` -> `valueType={'string'}` in:
     - `components/SelectDepartment.tsx` (also update `useGetDepartmentList(companyId)` call)
     - `components/SelectJob.tsx` (also change `o: Job` -> `o: JobListItemDto`)
     - `components/SelectPaymentType.tsx`
   - Remove `type="number"` from `FormInputDropdown` usage in:
     - `components/SelectLaw.tsx`
     - `components/SelectAccounting.tsx`
   - Fix `components/SelectPerson/`:
     - Remove all `as unknown as object` hacks on `middleName` in `SelectPersonForm.tsx`, `SelectPersonForm.hooks.ts`, `CreatePerson.tsx`.
     - Fix `SelectPersonForm.tsx` `onChange`: change `else if (option && !option.inputValue && option.label)` -> `else if (option && !option.inputValue && !option.value && option.label)` so selecting an existing person calls `onChange(option.value)` instead of opening the Create Person dialog!
6. **Person Form (`pages/position/tabs/person/PersonForm.hooks.ts`):**
   - Remove `as unknown as FormType` casts once `PersonReadDto` / `UpdatePersonDto` have proper `string` types.
7. **Fix ESLint & Prettier issues (`apps/web`):**
   - Run `npm --workspace @repo/web run lint` and fix all 10 `max-len` errors and 14 Prettier warnings.

---

### Phase 5: Verification & Regression Testing

1. **Automated builds, lint & unit tests:**
   - `npm run build` (must pass across `shared`, `openapi`, `api`, `web`).
   - `npm run lint` (0 errors, 0 warnings).
   - `npm run test` (all API & web unit tests passing; add/update controller & service specs for `ParseIntPipe` removal, `ValidationPipe` DTO validation, `DepartmentService.findOne`, `UserRoleService.findAll`, and mapper `toListItemDto`).
2. **End-to-end manual smoke test matrix (against running DB + API + Web via `npm run dev`):**
   - [ ] **Auth:** Demo login, email/password login, register new user -> login with new user, token refresh, logout.
   - [ ] **Dashboard:** Loads current company, current pay period, summary totals, tasks (todo / reminders / happy birthday / upcoming), toggle task status (optimistic lock `version` increments cleanly).
   - [ ] **User Profile:** Edit user details (first/last name, language), view Companies tab, switch active company, toggle "Show Deleted", delete & restore non-current company.
   - [ ] **Company:** Create new company (verify redirect/Redux state + auto-created pay periods), edit company details, verify Law & Accounting dropdowns preserve string IDs.
   - [ ] **Departments:** List departments (verify Parent Department column displays `parentDepartmentName`), create department, edit existing department (`GET /departments/:id` returns 200, not 404), delete department.
   - [ ] **Pay Periods:** List pay periods, trigger Calculate Payroll (verify SSE stream receives events for Snowflake `companyId` and refreshes UI), Close pay period, Open prior pay period (verify Redux `payPeriod` updates).
   - [ ] **People / Positions:** View all tabs (Positions, Employees, Vacancies, Dismissed, All), create new position + select existing person + create new person inline, edit position & job/department/workTimeNorm/paymentType dropdowns, view Position History page, delete position.
   - [ ] **Payroll:** View position balances, click through to position details.
   - [ ] **Payments:** View all tabs (To Pay, Paid, Company Payments, SCI Payments, All), create payment, edit payment (`paymentType` loaded), view employee payment positions, process & withdraw payment, delete & restore draft payment.
