# Changelog

All notable changes to `@affinity-health/sdk` are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.4.0] - 2026-12-02

Generated from the API `2026-11-01` document that production serves (sha256 `15c977b3…`). Every
change is additive.

### Added

- Consult messages, for a platform that shows the clinician's conversation in its own app
  (`patientContact: "platform"`):
  - `consults.listMessages({ consultId })`: `GET /v1/consults/{consultId}/messages`, with the
    forward pager.
  - `consults.getMessage({ consultId, messageId })`: `GET /v1/consults/{consultId}/messages/{messageId}`.
  - `consults.createMessage({ consultId, idempotencyKey, body, attachments })`:
    `POST /v1/consults/{consultId}/messages` posts what the patient wrote in your app, as the
    patient.
  - `consults.createAttachment({ consultId, fileName, contentType, byteSize })` starts the upload
    of a patient's file (JPEG, PNG, GIF or PDF) and returns where to upload it;
    `consults.checkAttachment({ consultId, attachmentId })` checks the uploaded file before a
    message lists it.
- The `consult.message.created` and `consult.message.updated` webhook events
  (`Affinity.ConsultMessageEvent`), in `Affinity.WebhookEvent` and `affinityWebhookEventTypes`.
- `patientContact` on `Affinity.ConsultInput` and `Affinity.Consult`: `affinity` (the default:
  Affinity emails and texts the patient) or `platform` (your app shows the conversation).
- `updatedAfter` on `consults.list`: consults whose `updatedAt` is later than the timestamp, to
  catch up after missed events.
- `kit` on `Affinity.ConsultMedication`, and `compoundingReason` as a `field` of
  `Affinity.ConsultChange`.
- `Affinity.PrescriberInput.address` accepts null: the order then uses the practice address.

### Changed

- `intake` on `Affinity.ConsultInput` accepts an empty list. Affinity requires no intake question.
- `affinityWebhookApiVersion` is `2026-11-01`, the version of the events this SDK's types
  describe. It said `2026-10-28`.

## [2.3.0] - 2026-11-26

Generated from the API `2026-11-01` document that production serves (sha256 `c7d0c543…`). Every
change is additive.

### Added

- `client.consults`: file a consult for a network clinician and read it.
  - `consults.create(input)`: `POST /v1/consults` with `Affinity.ConsultInput` (patient,
    prescriptions with an optional titration `schedule`, shipping and intake answers). Only a
    platform key files consults.
  - `consults.list({ status, practiceId, externalConsultId })`: `GET /v1/consults`, newest first,
    with the forward pager.
  - `consults.get({ consultId })`: `GET /v1/consults/{consultId}`, with the intake answers.
  - `consults.prescription({ consultId })`: `GET /v1/consults/{consultId}/prescription` returns
    the approved prescription as a PDF (`core.BinaryResponse`).
- The `consult.approved` and `consult.declined` webhook events (`Affinity.ConsultEvent`), in
  `Affinity.WebhookEvent` and `affinityWebhookEventTypes`.
- `consultId` on `Affinity.Order`: the consult whose approval created the order, or null.
- On `Affinity.PatientInput`: `shippingUpdates`, which turns on the patient's shipping updates
  (on its way, out for delivery, delivered, a delivery problem), and `smsConsentAt`, when the
  patient agreed to get text messages. Both keep the current setting when omitted. The API named
  the first field `shippingEmails` before this release; no SDK release had that name.
- `consultId` in the `data` of a 409 problem: `consult_already_exists` names the consult that
  already has the `externalConsultId`.
- New error codes, described on the consult methods: `network_not_linked` (403),
  `consult_already_exists` (409) and `medication_not_visible` (422). `Problem.code` stays a
  string, so code that branches on it needs no change.

### Fixed

- A file response passes the SDK's JSON check: the check refused the prescription PDF as a proxy
  page. A success response that is not JSON still raises `AffinityError` on every other
  operation.

## [2.2.0] - 2026-11-19

Generated from the API `2026-11-01` document that production serves (sha256 `d960de21…`). Every
change is additive.

### Added

- `client.orders.search(filters)`: `POST /v1/orders/search` takes the same filters as
  `orders.list` (`Affinity.OrderSearch`) in a JSON body, so patient details in `query` stay out of
  URLs. It returns one page; send `startingAfter` with the previous page's `nextCursor` for the next.
- `daysSupply` on `Affinity.PrescriptionInput` and `Affinity.Prescription`: the number of days the
  prescribed quantity lasts.
- On `Affinity.Medication`: `kit` (`Affinity.Kit`, the vials a kit holds and how many days it
  lasts, or null), `maxRefills`, `pharmacyRank`, `researchUseOnly` and `unsupportedFields`.

## [2.1.0] - 2026-11-04

Generated from the API `2026-11-01` document (sha256 `90dfa01c…`). It adds two optional request
fields; nothing else on the wire changed.

### Added

- `query` on `client.medications.list({ query })`: find medications by name. Every word must appear in the name, in any order, ignoring case
  and accents. The list pager keeps the query on every page.
- `id` on `Affinity.PatientInput`: the `pat_` ID of a saved patient of the order's practice. The order reuses that patient
  and updates it from the sent fields. An unknown ID, or one of another practice or mode, is a
  `404`.

## [2.0.0] - 2026-11-03

The first stable release of the 2.0 SDK, generated by Fern from the API `2026-11-01` document that
production serves (sha256 `6806fb50…`). It replaces `1.16.0`, which targets an API version the API
no longer accepts. The 2.0.0 betas list every change since 1.x. Changes since `2.0.0-beta.13`
follow; requests and responses on the wire are unchanged.

### Added

- `Affinity.PracticeAddressInput`, the type of the `address` you send to `practices.create`. It has
  the same fields as `Affinity.AddressInput`.

### Changed

- `practices.create` takes `Affinity.PracticeAddressInput` as its address (before:
  `Affinity.AddressInput`). Orders keep `Affinity.AddressInput`.
- A `413` answer to a get or list call raises `AffinityError` instead of
  `Affinity.ContentTooLargeError`. The API answers `413` only to a request with a body.
- The reference and type descriptions name the limits the API enforces: a practice name of 100
  characters or fewer, practice address lines 1 and 2 of 70 characters or fewer together,
  Windows-1252 characters without `<` or `>`, and US phone numbers of 10 digits. They also describe
  the wider no-allergy refusal and `restrictedStates`.

## [2.0.0-beta.13] - 2026-11-03

Generated from the corrected API `2026-11-01` document. Requests and responses on the wire are
unchanged.

### Removed

- `Affinity.MethodNotAllowedError`. The API does not answer `405` to an SDK call. A `405` from a
  proxy raises `AffinityError`.
- The `Affinity.ContentTooLargeErrorBody` and `Affinity.ServiceUnavailableErrorBody` types.
  `ContentTooLargeError.body` and `ServiceUnavailableError.body` are now `Affinity.Problem`, like
  the other errors (before, `ContentTooLargeError.body` was `unknown`). If you construct
  `Affinity.ContentTooLargeError` yourself, for example in a test, pass a `Problem`: its
  constructor now requires one.

### Changed

- Clearer descriptions in the types and reference, for example of `failureReason`, `trackingUrl`
  and `externalOrderId`. Every enum member keeps its name.

## [2.0.0-beta.12] - 2026-11-02

This beta is generated from the API `2026-11-01` contract that production serves. That contract
marks each response object and response value list as open: a later API version can add a field
or a value.

### Changed

- The SDK keeps typing response values as their known values, such as `Affinity.Order.Status`
  and `Affinity.Allergy.Category`. At runtime a response with an unknown value or an added field,
  at the root or nested, is returned unchanged and does not raise an error. Handle a value you do
  not know, such as an order status added later, as a default case.
- The webhook types `OrderEvent`, `PrescriptionEvent`, `WebhookEndpointTestEvent` and
  `WebhookOrder` no longer have a `[key: string]: any` index signature, like the other response
  types. Their added fields still arrive at runtime.
- `practices.update({ liveEnabled: null })` is allowed and leaves Live unchanged, the same as
  omitting it.

## [2.0.0-beta.11] - 2026-11-01

This beta targets API `2026-11-01`, which breaks `2026-10-28`.

### Changed

- Every request sends `Affinity-Version: 2026-11-01`.
- A descending sort is `<field>_desc`: `orders.list({ sort: "created_desc" })` and
  `"patient_desc"`, and `practices.list` with `"name_desc"`, `"location_desc"`, `"mode_desc"` and
  `"created_desc"`. The `-created` form is gone; the API refuses it.
- Shipping destinations are named types: `Affinity.ShippingDestinationPatient`,
  `ShippingDestinationPractice` and `ShippingDestinationAddress`, and their `Input` forms.

### Added

- The `awaiting_approval` order status, in `Order.status`, webhook orders and the
  `orders.list({ status })` filter.

## [2.0.0-beta.10] - 2026-11-01

### Fixed

- A success response with an empty body or a body that is not JSON, such as a proxy's HTML page,
  raises `AffinityError`. Before, the call resolved with a value that was not the record. This
  includes `client.fetch()`.

## [2.0.0-beta.9] - 2026-11-01

### Fixed

- The descending sorts are typed: `orders.list({ sort: "-created" })` and `"-patient"`, and `practices.list` with `"-name"`, `"-location"`, `"-mode"` and `"-created"`. Fern dropped each `-` value whose name matched its ascending value.
- `client.fetch()` (raw requests) uses production and a 60-second timeout by default, like every other method. It had no base URL unless `baseUrl` was set.
- Iterating a list never fails on page 2: lists read forward only.
- CommonJS callers get CommonJS declarations (`dist/cjs`), so `require()` type-checks under TypeScript's `node16` mode too (it reported TS1479).

### Removed

- `endingBefore` on `orders.list`, `practices.list` and `webhooks.list`. Iterating a page fetched with it added `startingAfter` and kept `endingBefore`, which the API refuses. To read again from the start, list again.
- The `X-Fern-Language` and `X-Fern-Runtime*` headers on every request.

## [2.0.0-beta.8] - 2026-10-31

This version is generated by Fern from API version `2026-10-28`. The client's shape changes; see the [SDK guide](docs/guide.md).

### Changed

- Create the client with `new AffinityClient({ token })`. Types and error classes are in the `Affinity` namespace, for example `Affinity.OrderInput` and `Affinity.UnprocessableEntityError`. `Affinity` is no longer a constructor.
- Methods take one request object: `orders.get({ orderId })`, `orders.cancel({ orderId, idempotencyKey })`.
- Every write requires `idempotencyKey` in its request; the SDK no longer generates one. Save the key with the reviewed request and reuse it to retry.
- `limit` is a number. List calls return a page that `for await` iterates across every page.
- Retries default to 2, for 408, 429 and 5xx responses, and wait for `Retry-After` up to 60 seconds. They reuse the request's idempotency key.

### Added

- A CommonJS build (`dist/index.cjs`) next to the ES module, so `require()` works on every Node.js 20 release. Tested on Node 20.9, 20 and 22, the AWS Lambda Node.js 20 image, esbuild and webpack.
- `prescription.failed` and `prescription.cancelled` webhook event types, and the event types generated from the contract. The SDK fails to compile if its list of event types drifts from them.
- `docs/reference.md`, the reference for every method.
- `bun run smoke`: every operation against a real API in Test mode, with each response checked against the contract.

### Removed

- The `query`, `name`, `names` and `pharmacyId` medication filters: API version `2026-10-28` lists the whole catalog.
- `OrderCreateParams` and the other parameter aliases; use the `Affinity` types.

## [2.0.0-beta.7] - 2026-10-25

### Fixed

- Compile strict webhook handlers with `isKnownAffinityWebhookEvent` before switching on the event type. Keep future event payloads unchanged.
- Generate a random per-call key for `orders.create` when options are omitted. Automatic retries reuse it. Caller-supplied keys still support retries across calls.
- Regenerate from the current frozen API contract. Remove the public `cancellation` object, keep `cancelRequestedAt`, and allow additive response fields.
- Derive method request options from the contract: reject `idempotencyKey` at compile time for webhook removal, reads, and their iterators. Continue accepting keys for supported writes.

## [2.0.0-beta.6] - 2026-10-23

### Changed

- Require a persisted `idempotencyKey` for `orders.create`. Reuse it with the saved order body across calls and process restarts; automatic retries keep the same key.
- Generate current API response and webhook types from staging API version `2026-10-20`, including medication categories, full names, cold-chain requirements, and webhook endpoint mode and update time.
- Document `@affinity-health/sdk@next` for MVP installs. Keep npm `latest` on `1.16.0`.

### Fixed

- Send order recovery filters `externalOrderId` and `updatedAfter`, medication pricing `practiceId`, category filters, and medication detail `expand` parameters. Reject unknown query parameters and request options locally instead of discarding them.
- Verify webhook signatures and timestamps independently of payload shape. Accept opaque IDs, unknown event types and additive fields, and expose current event types with an unknown-event fallback.

## [2.0.0-beta.5] - 2026-10-21

### Changed

- Require `address` and `phone` alongside `name` when creating a practice.
- Allow practice keys to create orders without `practiceId`, and accept optional `prescriber.phone` and `prescriber.address` overrides.
- Filter medications by multiple exact `names`, filter orders by `cancelRequested`, and accept `patient.updatedAt` when creating an order.
- Return the practice snapshot and prescriber phone and address on order creation, listing, retrieval, and cancellation.

## [2.0.0-beta.4] - 2026-10-20

### Changed

- Pin the staging contract's per-key rate-limit responses on all 16 key-authenticated operations, including HTTP 429 problem responses.
- Include nullable `quantityUnit` in medication data returned on order creation, listing, retrieval and cancellation.
- Verify automatic rate-limit retries against a local HTTP server: honor `Retry-After` seconds, preserve the generated idempotency key, and throw `AffinityRateLimitError` after the configured retries. Existing retries remain opt-in, bounded to ten, with waits capped at 30 seconds.

## [2.0.0-beta.3] - 2026-10-20

### Changed

- Send the newly required `Idempotency-Key` on order cancellation, webhook endpoint creation and updates, practice updates, and feedback, matching the deployed API contract and its documented 400/409 responses.
- Generate a random idempotency key when omitted for any operation requiring one. Reuse it across automatic retries, generate a new key for each call, and preserve caller-supplied keys for retries across calls.

## [2.0.0-beta.2] - 2026-10-20

### Fixed

- Preserve local request serialization errors instead of reporting them as retryable connection failures.

## [2.0.0-beta.1] - 2026-10-20

### Changed

- Target MVP API `2026-10-20`. Expose account, feedback, medications, practices, orders and webhook endpoints from the pinned public contract.
- Create, sign and submit an order with `orders.create()`, embedded patient data, prescriber identity and a caller-persisted idempotency key.
- Remove retired catalog, patient CRUD, location, team, signing and submission methods, and the `/v1/auth/access` preflight. This prepared release changes the public interface; migrate older integrations before upgrading.
- Verify current camelCase webhook envelopes and test events, while retaining legacy envelope parsing and tolerance for newer versions, types and statuses.
- Keep typed connection and timeout errors, uppercase hex signature support, User-Agent and request-ID header fallback.
- Generate resources and inline request/response types directly from the pinned OpenAPI contract, without network access.

### Fixed

- Reject invalid webhook verification clocks instead of bypassing the replay window.
- Parse webhook events from the signed byte snapshot when callers mutate binary inputs during verification.

## [1.16.0] - 2026-10-07

### Added

- Read Affinity-managed medication purchase prices with `catalog.presentationPrices.get()`, including nullable defaults and billing bases.

### Changed

- Use `https://api.affinityrx.com` by default.
- Match the deployed API contract, including Test order simulation actions `ship` and `deliver`.
- Remove `catalog.sellingPrices.update()`. Purchase-price changes are restricted to Affinity administrators; practice-scoped catalog reads include manual practice overrides before platform prices and defaults.

## [1.15.0] - 2026-09-29

### Changed

- Use direct API-key constructors, short nested resource methods, and separate request options across all 73 API operations.
- Resolve practice keys automatically and support immutable scoped clients or per-request practice context.
- Generate keys for routine writes, including patient deletion; require persisted keys for consequential order actions.
- Add lazy pagination iterators and consistent API error metadata.
- Accept patient status `archived` as an alias for the API's `inactive` status.
- Default to API `2026-09-28`, a 60-second timeout, and no automatic retries.
- Verify the language guide examples against the implemented client.
- Replace the previous resource client and generated-client exports with one `Affinity` client; migrate the examples to it.
- Rename `retrieve` to `get`, move patients and team to root resources, and use `orders.preview` for previews.
- Move `practiceId` from request bodies and positional arguments to request options or `forPractice()`.
- Replace automatic list pagination helpers with explicit `iterate()` methods and throw `AffinityError` directly for API errors.

## [1.14.0] - 2026-09-28

Versions 1.14.0 and earlier default to `https://api.joinaffinityai.com`, which now redirects. Fetch
drops `Authorization` on that cross-origin redirect, so every request fails with `401`. Upgrade to
1.16.0 or later, or pass `baseUrl: "https://api.affinityrx.com"`.

### Added

- Export `AffinityApiClient`, the Forge/Fern-generated client, with typed API operations and injectable Fetch transport.
- Share generation with the Python, Go, PHP, and Java SDK previews.

### Changed

- Target the first release contract, `2026-09-28`, for HTTP requests and new webhook events.
- Retain verification of immutable pre-release webhook snapshots.

## [1.13.0] - 2026-09-28

### Added

- Create a connected practice API key with `practices.apiKeys.create`, including scopes, expiry, IP restrictions, and an idempotency key.

## [1.12.4] - 2026-09-26

### Added

- Orders and draft updates return an opaque revision. Send it as `expectedRevision` when signing, signing and submitting, rejecting, or editing drafts.
- Signing and editing parameter types require either `expectedRevision` or the existing complete `expectedVersions` array.

### Changed

- EMR and TanStack Start examples retain the reviewed order revision and require new clinician review after a conflict.

## [1.12.3] - 2026-09-26

### Fixed

- Match webhook endpoint omission and clearing semantics without advertising unsupported null values.
- Return `ready` after signing, matching the order resource and new webhook snapshots.
- Preserve historical `accepted` webhook snapshots and normalize omitted pagination cursors.

### Added

- Set a prescriber's `practiceStatus` to deactivate or restore an existing practice association without editing the shared clinician profile.

## [1.12.2] - 2026-09-25

### Changed

- Match the deployed order-preview response contract, including nullable order input and named nested models that other language client generators can import.
- Accept partial clinician profile details in Team invitations and expose the accepted member's integration-scoped external ID.
- Remove unreleased embedded-component fields and scopes from generated public models.

## [1.12.1] - 2026-09-24

### Fixed

- Support status-only webhook endpoint updates, published webhook event names, and item-based catalog pricing.

- Expose cancellation status and per-fulfillment outcomes so a failed cancellation is distinguishable from confirmation or a pending request.

- Accept additive fields in signed order webhooks, including metadata and estimated delivery dates, while retaining signature and required-field validation.

## [1.12.0] - 2026-09-23

### Changed

- Breaking: SDK resources now follow the API URL hierarchy. IDs remain positional arguments and hyphenated segments use camelCase. See the README migration table.

### Removed

- Temporarily remove hosted-session and component-session creation from the SDK. Existing `sessions.createHosted` and `sessions.createComponent` calls must not upgrade until migrated or support returns. The server endpoints are unchanged.

## [1.11.0] - 2026-09-22

### Added

- Discover grouped medications with `catalog.list({ view: "medications" })`, including offer counts, pharmacy counts, and available strengths.
- Retrieve related offers for the same medication and route with the `relatedToCatalogItemId` catalog filter.

## [1.10.4] - 2026-09-22

### Added

- Generate medication and diagnosis review statuses, pharmacy requirements, and clinical preview issues from the updated API contract.
- Document requirement discovery, explicit none responses, draft completeness, and signing validation errors.

### Fixed

- Remove an outdated count of typed resource methods from the README.
- Synchronize the practice prescriber contract to allow empty license-state lists, matching optional state-license records in the API.

## [1.10.2] - 2026-09-21

### Fixed

- Regenerate catalog and webhook response types from the deployed `2026-08-11` API contract, including catalog details and webhook delivery identifiers.

## [1.10.0] - 2026-09-19

### Added

- Select an order prescriber by NPI, Affinity provider ID, or integration external ID. Draft attribution is optional; signing can select or inherit the prescriber without separate actor options. First-use registration requires `team:write`.
- Carry the reviewed customer shipping rate in prescription dispensing details. Refresh and review a draft after a shipping-price conflict.
- Expose prescription indexes on preview shipping groups and show group totals in the EMR example without double-counting per-prescription rates.
- Preview orders using inline patient details or an integration-scoped patient external ID without creating patient records.
- Add `orders.signAndSubmit` with exact-version attestation, idempotency, and per-prescription submission outcomes.
- Add a server-side EMR example covering previews, customization, drafts, signing, submission recovery, and verified webhooks.

## [1.9.2] - 2026-09-19

### Changed

- Allow order responses to return `null` when a patient has no external ID.
- Clarify that state license records are optional for non-controlled prescribing.
- Document the complete API error responses for public resources.

## [1.9.1] - 2026-09-18

### Documentation

- Use stable installation instructions and remove outdated beta guidance.
- Link the complete compounding-reasons guide, including accepted categories and conditional patient context.
- Add a compiled example for reason selection, prescription preview, and unsigned order creation.

No API contract or runtime behavior changed.

## [1.9.0] - 2026-09-18

### Added

- Publish the 1.9 prescribing-options and order-preview APIs, including supply ordering and grouped shipping estimates.
- Export `CompoundingReason` for typed category selection and return medication-specific choices and context prompts.
- Include the practice Live controls, resource type aliases, pagination helpers, and retry configuration introduced in the 1.9 beta releases below.

### Fixed

- Accept category-only compounding reasons without an empty context string. The API still enforces pharmacy-required explanations.
- Preserve discriminated preview types and complete free-text prescription inputs.

## [1.9.0-beta.5] - 2026-09-18

### Added

- Export `CompoundingReason` as a runtime constant and string-union type for prescription reason autocomplete.
- Return accepted reason choices, labels, context requirements, and prompts from `catalog.retrievePrescribingOptions`.

### Fixed

- Allow category-only compounding reasons without a dummy context string in order creation, batches, and previews. Pharmacy-required patient explanations remain enforced by the API.

## [1.9.0-beta.4] - 2026-09-17

### Added

- Add `catalog.retrievePrescribingOptions` for default prescriptions, alternative directions, templates, and product constraints.
- Add `orders.preview` for default resolution, custom SIGs, quantities, days supply, shipping, and estimated prices. Complete previews provide a directly usable `orders.create` input.
- Add catalog kind filters, ordering requirements, and included supply information to the unified catalog.
- Accept `otcItems` in previews, orders, and batches; return purchased supplies in order responses.
- Return grouped shipping estimates and medication, supply, shipping, and order totals from previews.

### Fixed

- Preserve discriminated prescription input and preview response types during generation.
- Allow complete free-text prescriptions without invented structured fields.

## [1.9.0-beta.3] - 2026-09-17

### Added

- Support `liveEnabled` on practice creation, updates, and responses, with platform ownership enforced by the API.
- Export `Practice`, `Patient`, `Order`, `CreatedOrder`, `CatalogItem`, and `PracticeLocation` types.
- Add async iteration and bounded `autoPagingToArray` to cursor list methods.
- Add configurable request timeouts and bounded retries for reads and idempotent writes.

### Changed

- Replace the practice response's `productionAccess` enum with `liveEnabled`.
- Make request options and caller-supplied idempotency keys optional. Generate keys when required by the endpoint and reuse them across automatic retries.
- Correct generated nullability so resource IDs are strings while nullable fields remain nullable.
- Simplify examples and document retry, pagination, and Live access behavior.

## [1.9.0-beta.2] - 2026-09-17

### Added

- Added `pharmacyId` filtering to `catalog.listPharmacies(...)` and the `manage_practices`
  account permission value.

### Changed

- Regenerated the SDK from the latest committed `2026-08-11` OpenAPI contract.
- Practice and location timezone responses now allow `null`. Creating a location no longer
  requires a timezone, and create or update requests may use `null` to clear an override.

## [1.9.0-beta.1] - 2026-09-17

### Added

- Added Stripe-style `rawRequest(method, path, params?, options?)` for preview or newly released API
  paths that the installed SDK does not support yet.
- Added patient `externalId` to create, update, list, and response types. Affinity scopes it to the
  authenticated integration while retaining `externalIdentities` for explicit aliases.

### Changed

- The client now defaults to a system actor attributed to the authenticated service account.
  System actors may omit `id`; user actors still require their registered external user ID.

### Removed

- **Breaking:** Removed the generated clients under `affinity.raw`. Generated OpenAPI operation
  names and request envelopes are private implementation details again.

## [1.8.0] - 2026-09-16

### Added

- Added the generated clients under `affinity.raw` as an explicit lower-level escape hatch while
  keeping them out of the package root and package subpaths.

## [1.7.0] - 2026-09-16

### Changed

- **Breaking:** Resource methods now use `create`, `retrieve`, `list`, and other direct names with flattened request bodies and separate path identifiers. Generated operation names, clients, model exports, and the `raw` namespace are not public APIs.
- All 69 operations in the `2026-08-11` contract have typed public resource methods. Regeneration rejects missing or stale operation mappings.
- Client and request options consistently handle actor attribution, idempotency, API versions, organization selection, custom headers, and abort signals. Managed headers must use typed options.
- Order creation requires exactly one patient reference and 1–20 prescriptions, with the same checks for each order in a batch.

### Fixed

- Corrected public order input types and packaged declarations for NodeNext and bundler consumers.
- Preserved custom headers and abort signals on patient list requests.

## [1.6.0] - 2026-09-15

### Changed

- Regenerated the TypeScript SDK from the deployed `2026-08-11` OpenAPI contract.
- Replaced the previous resource facade with the generated API groups from the current contract.

### Added

- Added generated clients and models for locations, team management, patient addresses, order
  lifecycle operations, platform pricing, pharmacies, and webhook grants.

### Removed

- Removed generated operations no longer present in the deployed contract, including provider
  mappings, standalone users, roles, memberships, compounder listing, and order-signing sessions.

## [1.5.0] - 2026-08-13

### Added

- Added typed multi-patient checkout through `orders.create({ patientOrders, ... })`; each returned
  patient order remains independently reviewable and signable.

### Changed

- Regenerated the SDK from the current `2026-08-11` contract, including exact order-ID filtering.

### Deprecated

- Deprecated the former single-patient `orders.create({ patientId, prescriptions, ... })` input.
  The 1.x SDK continues to translate it to a one-patient batch and returns that patient order.

## [1.4.0] - 2026-08-11

### Added

- Added typed `patients.retrieveAllergies(...)` and `patients.replaceAllergies(...)` methods for
  explicit no-known-allergy acknowledgement and structured allergy records.
- Added practice-scoped catalog pricing through `catalog.list({ practiceId })`, including platform
  price inheritance and practice overrides.

### Changed

- Advanced the SDK's pinned `Affinity-Version` header and generated types to the forward-only
  `2026-08-11` API contract.
- New patients begin with `allergyReviewStatus: "not_reviewed"`; unsigned drafts remain available,
  while review, signing, and release require an explicit allergy review.
- Shipping choices now expose `amountCents` as the final customer price without an internal markup
  or service-fee breakdown.
- Catalog pricing exposes the medication price without presenting it as a complete order total
  before a shipping option has been selected.

### Removed

- Removed the public Stripe payment-profile and `billing` resource from the current API contract.
  Commercial billing is managed outside the platform integration API.

## [1.3.1] - 2026-08-10

### Changed

- Advanced the SDK's pinned `Affinity-Version` header and generated types to the forward-only
  `2026-08-10` API contract.

## [1.3.0] - 2026-08-10

### Added

- Added dependency-free typed API, authentication, permission, validation, idempotency, rate-limit,
  connection, and server errors with parsed RFC 9457 details and safe serialization.
- Added Stripe-style automatic pagination to cursor-backed resource lists. Await a list call for
  one typed page, use it as an async iterable, or call `autoPagingEach(...)`.
- Added cursor parameters to compounder, role, membership, order-event, and webhook-endpoint
  resource methods.

### Changed

- Standardized public list parameters to `limit`, `startingAfter`, and `endingBefore` with a
  default limit of 25 and a maximum of 100.
- Changed eligible shipping options to a direct, typed array with a documented maximum of 50
  choices instead of a non-advancing list envelope.
- Regenerated catalog filters, prescription requirements, compounder shipping options, metadata,
  order fulfillment tracking status, and collection models from the canonical OpenAPI contract.

## [1.2.1] - 2026-08-05

### Fixed

- Updated the packaged README to identify the current `1.2` SDK release.

## [1.2.0] - 2026-08-05

### Changed

- Regenerated the complete SDK from Pier's canonical `2026-07-29` OpenAPI contract.
- Centralized API-version and actor headers in the shared client configuration instead of exposing
  transport-only headers in every generated method signature.
- Replaced legacy generated model shapes with the canonical request and response schemas while
  preserving the resource-oriented `Affinity` client.

### Removed

- Removed obsolete generated webhook union wrappers and nested problem-error models.

### Security

- Added a clean packed-package consumer check to every CI and release build.

## [1.1.2] - 2026-08-02

### Changed

- Replaced each prescription's single `clinical.diagnosis` object with a bounded
  `clinical.diagnoses` array. The first diagnosis is primary.
- Updated the headless multi-prescription example to send an ICD-10-CM diagnosis for each
  prescription.
- Replaced location-specific patient fixtures with generic synthetic California data.

## [1.1.1] - 2026-08-01

### Fixed

- Updated the package documentation for the patient-order API and current package version.
- Removed non-runnable placeholder examples from generated model reference pages.

## [1.1.0] - 2026-08-01

### Added

- Added `orders.create(...)` for one-patient orders containing one or more unsigned prescription
  drafts, with required actor attribution and idempotency.
- Added `orderSigningSessions.create(...)` for one-time, provider-bound review and PIN-signing of
  every prescription in an order.
- Removed the unreleased single-prescription creation and signing-session resources.

## [1.0.1] - 2026-07-31

### Fixed

- Added immutable request-scoped actor attribution for patient and order operations through
  `affinity.withActor(...)`, matching the API's PHI audit requirement.
- Regenerated patient and order transports from the canonical contract's required
  `Affinity-Actor-Id` and `Affinity-Actor-Type` headers.

## [1.0.0] - 2026-07-31

### Changed

- Promoted the verified `2026-07-29` forward-only API surface to stable after npm registry and
  Production-hosted Test integration checks.

## [0.3.0] - 2026-07-31

### Added

- Added practice-scoped Patients resources for list, create, retrieve, and update operations.
- Added Billing resources for payment-profile retrieval and Stripe SetupIntent setup completion.
- Added GitHub CI and npm trusted-publishing release automation with provenance.

### Changed

- Regenerated the SDK from the deployed `2026-07-29` canonical OpenAPI document.
- Limited Orders to list, retrieve, eligible cancellation, and fulfillment event history.

### Removed

- Removed public order creation, editing, routing, and submission without compatibility aliases.

## [0.2.0] - 2026-07-29

### Added

- Added the exhaustive dated `AffinityWebhookEvent` union, event/status constants, strict payload
  parser, and raw-body HMAC signature verifier with signing-secret rotation support.
- Added provider-mapping list support with external identity, practice, and verification filters.

### Changed

- Cut the SDK forward to the `2026-07-29` API contract.
- Replaced legacy portal sessions with typed provider mappings, origin-bound component sessions,
  and named hosted workflow sessions.
- Removed the `portalSessions` resource without a backwards-compatibility alias.

## [0.1.1] - 2026-07-28

### Fixed

- Bundled the published ESM runtime entry so Node.js can resolve every internal SDK module.
- Added a Node.js package import gate to the release checks.

## [0.1.0] - 2026-07-28

### Added

- Typed resources for account access, catalog items, available compounders, practices, users,
  roles, memberships, hosted portal sessions, orders, and webhooks.
- Dated `2026-07-28` API contract headers by default.
- Bounded retries for safe reads and idempotent mutations.
- Typed RFC 9457 problem responses, including validation, dependency, and internal failures.
- A compile-checked Test-mode quickstart.

[Unreleased]: https://github.com/affinity-health/affinity-typescript/compare/v2.0.0-beta.0...HEAD
[2.0.0-beta.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.16.0...v2.0.0-beta.0
[1.9.0-beta.1]: https://github.com/affinity-health/affinity-typescript/compare/v1.8.0...v1.9.0-beta.1
[1.8.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/affinity-health/affinity-typescript/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/affinity-health/affinity-typescript/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/affinity-health/affinity-typescript/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/affinity-health/affinity-typescript/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/affinity-health/affinity-typescript/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/affinity-health/affinity-typescript/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/affinity-health/affinity-typescript/compare/v0.3.0...v1.0.0
[0.3.0]: https://github.com/affinity-health/affinity-typescript/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/affinity-health/affinity-typescript/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/affinity-health/affinity-typescript/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/affinity-health/affinity-typescript/releases/tag/v0.1.0
