// The generated client's behavior on the wire, against a recorded fetch: headers, paths, query
// encoding, bodies, retries, errors and pagination. Synthetic data only.
import { describe, expect, test } from "bun:test";
import { Affinity, AffinityClient, AffinityEnvironment, AffinityError } from "../src";
import { affinityFileOperations } from "../src/client";

const contract = await Bun.file(new URL("../spec/affinity.openapi.json", import.meta.url)).json();

type Call = { method: string; url: URL; headers: Headers; body: unknown };

/** A client whose fetch answers from `replies` in order and records every request. */
function recorded(
  replies: (Response | ((call: Call) => Response))[],
  options: Partial<AffinityClient.Options> = {},
) {
  const calls: Call[] = [];
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    // Like the real fetch, an aborted signal rejects before anything is sent.
    if (init?.signal?.aborted) throw init.signal.reason;
    const request = new Request(input, init);
    const text = await request.text();
    const call = {
      method: request.method,
      url: new URL(request.url),
      headers: request.headers,
      body: text ? JSON.parse(text) : undefined,
    };
    calls.push(call);
    const reply = replies.shift();
    if (!reply) throw new Error(`Unexpected request ${call.method} ${call.url}`);
    return typeof reply === "function" ? reply(call) : reply;
  }) as typeof globalThis.fetch;
  const client = new AffinityClient({ token: "sk_test_synthetic", fetch, ...options });
  return { client, calls };
}
/** The error a call rejects with; fails the test if it resolves. */
const rejection = (call: PromiseLike<unknown>) =>
  Promise.resolve(call).then(
    () => {
      throw new Error("resolved");
    },
    (error: unknown) => error,
  );
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": status < 300 ? "application/json" : "application/problem+json",
      ...headers,
    },
  });
const problem = (status: number, code: string, issues?: unknown[]) =>
  json(
    {
      type: "https://docs.affinityrx.com/errors",
      title: code,
      status,
      code,
      detail: `${code} detail`,
      instance: "/v1",
      requestId: "req_synthetic",
      ...(issues ? { issues } : {}),
    },
    status,
  );

const id = (prefix: string, n = 1) => `${prefix}_${String(n).padStart(26, "0")}`;
const order: Affinity.OrderInput = {
  idempotencyKey: "order-key-saved-with-the-reviewed-order",
  patient: {
    externalId: "emr-patient-1",
    firstName: "Test",
    lastName: "Patient",
    dateOfBirth: "1990-01-01",
    sex: "female",
    email: "test.patient@example.test",
    phone: "+15125550101",
    allergies: [],
    address: { line1: "200 Example Ave", city: "Austin", state: "TX", postalCode: "78701" },
  },
  practiceId: id("prac"),
  prescriber: { npi: "1234567893", firstName: "Sam", lastName: "Lee" },
  prescriptions: [
    { medicationId: id("med"), quantity: 1, refills: 0, directions: "Use as directed." },
  ],
  shipping: { optionId: id("shp") },
  signatureAttestation: true,
};

describe("requests", () => {
  test("every request sends the key, the pinned API version and JSON, to production by default", async () => {
    const { client, calls } = recorded([json({ id: id("plat"), type: "platform", mode: "test" })]);
    await client.account.get();
    const [call] = calls;
    expect(call!.url.href).toBe(`${AffinityEnvironment.Default}/v1/account`);
    expect(call!.headers.get("authorization")).toBe("Bearer sk_test_synthetic");
    expect(call!.headers.get("affinity-version")).toBe("2026-11-01");
  });

  test("baseUrl replaces the production URL", async () => {
    const { client, calls } = recorded([json({})], { baseUrl: "https://api-staging.example.test" });
    await client.account.get();
    expect(calls[0]!.url.origin).toBe("https://api-staging.example.test");
  });

  test("orders.create sends idempotencyKey as the Idempotency-Key header, not in the body", async () => {
    const { client, calls } = recorded([json({ id: id("ord"), status: "submitted" })]);
    await client.orders.create(order);
    const [call] = calls;
    expect(call!.method).toBe("POST");
    expect(call!.url.pathname).toBe("/v1/orders");
    expect(call!.headers.get("idempotency-key")).toBe(order.idempotencyKey);
    expect(call!.headers.get("content-type")).toContain("application/json");
    const { idempotencyKey: _, ...body } = order;
    expect(call!.body).toEqual(body);
  });

  test("path parameters are encoded and every write sends its key", async () => {
    const { client, calls } = recorded([
      json({}),
      json({}),
      json({}),
      json({ queued: 0 }),
      json({}),
    ]);
    await client.orders.cancel({ orderId: id("ord"), idempotencyKey: "cancel-1" });
    await client.practices.update({
      practiceId: id("prac"),
      idempotencyKey: "update-1",
      phone: null,
    });
    await client.webhooks.update({
      webhookEndpointId: id("whe"),
      idempotencyKey: "url-1",
      url: "https://example.test/hook",
    });
    await client.webhooks.resendFailed({
      webhookEndpointId: id("whe"),
      idempotencyKey: "resend-1",
    });
    await client.webhooks.remove({ webhookEndpointId: id("whe") });
    expect(
      calls.map((c) => `${c.method} ${c.url.pathname} ${c.headers.get("idempotency-key")}`),
    ).toEqual([
      `POST /v1/orders/${id("ord")}/cancel cancel-1`,
      `PATCH /v1/practices/${id("prac")} update-1`,
      `PATCH /v1/webhook-endpoints/${id("whe")} url-1`,
      `POST /v1/webhook-endpoints/${id("whe")}/resend-failed resend-1`,
      `DELETE /v1/webhook-endpoints/${id("whe")} null`,
    ]);
    // A PATCH sends only the fields given; null clears a field.
    expect(calls[1]!.body).toEqual({ phone: null });
  });

  test("query parameters keep their wire names and values", async () => {
    const page = { object: "list", url: "/v1/orders", data: [], hasMore: false, nextCursor: null };
    const { client, calls } = recorded([json(page), json({})]);
    await client.orders.list({
      limit: 5,
      practiceId: id("prac"),
      externalOrderId: "emr 42/a",
      updatedAfter: "2026-10-21T11:59:59.999999999Z",
      status: "shipped",
      cancelRequested: "true",
      sort: "created_desc",
    });
    await client.medications.get({
      medicationId: id("med"),
      practiceId: id("prac"),
      expand: "variants",
    });
    expect(Object.fromEntries(calls[0]!.url.searchParams)).toEqual({
      limit: "5",
      practiceId: id("prac"),
      externalOrderId: "emr 42/a",
      updatedAfter: "2026-10-21T11:59:59.999999999Z",
      status: "shipped",
      cancelRequested: "true",
      sort: "created_desc",
    });
    expect(calls[1]!.url.searchParams.get("expand")).toBe("variants");
    expect(calls[1]!.url.searchParams.get("practiceId")).toBe(id("prac"));
  });

  test("omitted optional query parameters are not sent", async () => {
    const page = {
      object: "list",
      url: "/v1/medications",
      data: [],
      hasMore: false,
      nextCursor: null,
    };
    const { client, calls } = recorded([json(page)]);
    await client.medications.list();
    expect([...calls[0]!.url.searchParams.keys()]).toEqual([]);
  });

  test("medications.list sends query, and the next page keeps it", async () => {
    const page = (n: number, nextCursor: string | null) => ({
      object: "list",
      url: "/v1/medications",
      data: [{ id: id("med", n), name: `Semaglutide ${n}` }],
      hasMore: nextCursor !== null,
      nextCursor,
    });
    const { client, calls } = recorded([json(page(1, "cursor-1")), json(page(2, null))]);
    const names: string[] = [];
    for await (const m of await client.medications.list({ query: "semaglutide inj", limit: 1 }))
      names.push(m.name);
    expect(names).toEqual(["Semaglutide 1", "Semaglutide 2"]);
    expect(calls.map((c) => Object.fromEntries(c.url.searchParams))).toEqual([
      { limit: "1", query: "semaglutide inj" },
      { limit: "1", query: "semaglutide inj", startingAfter: "cursor-1" },
    ]);
  });

  test("orders.create sends patient.id to reuse a saved patient", async () => {
    const { client, calls } = recorded([json({ id: id("ord"), patientId: id("pat") })]);
    const { externalId: _, ...patient } = order.patient;
    await client.orders.create({ ...order, patient: { ...patient, id: id("pat") } });
    expect((calls[0]!.body as { patient: Affinity.PatientInput }).patient).toEqual({
      ...patient,
      id: id("pat"),
    });
  });

  test("orders.search posts its filters as the JSON body, with no query string", async () => {
    const page = {
      object: "list",
      url: "/v1/orders/search",
      data: [],
      hasMore: false,
      nextCursor: null,
    };
    const { client, calls } = recorded([json(page)]);
    const filters: Affinity.OrderSearch = {
      query: "test patient",
      status: "shipped",
      practiceId: id("prac"),
      limit: 10,
      startingAfter: "cursor-1",
    };
    const result = await client.orders.search(filters);
    expect(result.data).toEqual([]);
    expect(calls[0]!.method).toBe("POST");
    expect(calls[0]!.url.pathname).toBe("/v1/orders/search");
    expect(calls[0]!.url.search).toBe("");
    expect(calls[0]!.body).toEqual(filters);
  });

  test("orders.create sends daysSupply on a prescription", async () => {
    const { client, calls } = recorded([json({ id: id("ord") })]);
    await client.orders.create({
      ...order,
      prescriptions: [{ ...order.prescriptions[0]!, daysSupply: 30 }],
    });
    const body = calls[0]!.body as { prescriptions: Affinity.PrescriptionInput[] };
    expect(body.prescriptions[0]!.daysSupply).toBe(30);
  });

  test("consults.create posts the consult with idempotencyKey as the header", async () => {
    const { client, calls } = recorded([json({ id: id("cns"), status: "waiting" })]);
    const consult: Affinity.ConsultInput = {
      idempotencyKey: "consult-key-1",
      externalConsultId: "intake-1",
      practiceId: id("prac"),
      patient: {
        ...order.patient,
        heightInches: 65,
        weightPounds: 180,
        shippingUpdates: true,
        smsConsentAt: "2026-11-26T12:00:00Z",
      },
      prescriptions: [{ ...order.prescriptions[0]!, notes: "test_consult_approve" }],
      shipping: { optionId: id("shp") },
      intake: [{ id: "allergies", question: "Any allergies?", answer: "No", critical: false }],
    };
    await client.consults.create(consult);
    const { idempotencyKey: _, ...body } = consult;
    expect(calls[0]!.method).toBe("POST");
    expect(calls[0]!.url.pathname).toBe("/v1/consults");
    expect(calls[0]!.headers.get("idempotency-key")).toBe("consult-key-1");
    expect(calls[0]!.body).toEqual(body);
  });

  test("consults.list sends its filters; get and prescription use the consult's path", async () => {
    const page = {
      object: "list",
      url: "/v1/consults",
      data: [],
      hasMore: false,
      nextCursor: null,
    };
    const pdf = new Response("%PDF-1.7", { headers: { "content-type": "application/pdf" } });
    const { client, calls } = recorded([json(page), json({ id: id("cns") }), pdf]);
    await client.consults.list({
      limit: 5,
      status: "approved",
      practiceId: id("prac"),
      externalConsultId: "intake 1/a",
    });
    await client.consults.get({ consultId: id("cns") });
    const file = await client.consults.prescription({ consultId: id("cns") });
    expect(await (await file.blob()).text()).toBe("%PDF-1.7");
    expect(Object.fromEntries(calls[0]!.url.searchParams)).toEqual({
      limit: "5",
      status: "approved",
      practiceId: id("prac"),
      externalConsultId: "intake 1/a",
    });
    expect(calls.slice(1).map((c) => `${c.method} ${c.url.pathname}`)).toEqual([
      `GET /v1/consults/${id("cns")}`,
      `GET /v1/consults/${id("cns")}/prescription`,
    ]);
  });

  test("consults.list sends updatedAfter as given", async () => {
    const page = {
      object: "list",
      url: "/v1/consults",
      data: [],
      hasMore: false,
      nextCursor: null,
    };
    const { client, calls } = recorded([json(page)]);
    await client.consults.list({ updatedAfter: "2026-12-01T11:59:59.999999999Z" });
    expect(Object.fromEntries(calls[0]!.url.searchParams)).toEqual({
      updatedAfter: "2026-12-01T11:59:59.999999999Z",
    });
  });

  test("consult messages and attachments use the consult's path; a message sends its key", async () => {
    const page = {
      object: "list",
      url: `/v1/consults/${id("cns")}/messages`,
      data: [],
      hasMore: false,
      nextCursor: null,
    };
    const { client, calls } = recorded([
      json({ id: id("csatt"), uploadUrl: "https://uploads.example.test/1" }),
      json({ id: id("csatt") }),
      json({ id: id("csmsg") }),
      json(page),
      json({ id: id("csmsg") }),
    ]);
    await client.consults.createAttachment({
      consultId: id("cns"),
      fileName: "label.pdf",
      contentType: "application/pdf",
      byteSize: 2048,
    });
    await client.consults.checkAttachment({ consultId: id("cns"), attachmentId: id("csatt") });
    await client.consults.createMessage({
      consultId: id("cns"),
      idempotencyKey: "message-1",
      body: "Your order is on its way.",
      attachments: [id("csatt")],
    });
    await client.consults.listMessages({ consultId: id("cns"), limit: 5 });
    await client.consults.getMessage({ consultId: id("cns"), messageId: id("csmsg") });
    expect(calls.map((c) => `${c.method} ${c.url.pathname}${c.url.search}`)).toEqual([
      `POST /v1/consults/${id("cns")}/attachments`,
      `POST /v1/consults/${id("cns")}/attachments/${id("csatt")}/check`,
      `POST /v1/consults/${id("cns")}/messages`,
      `GET /v1/consults/${id("cns")}/messages?limit=5`,
      `GET /v1/consults/${id("cns")}/messages/${id("csmsg")}`,
    ]);
    expect(calls[0]!.body).toEqual({
      fileName: "label.pdf",
      contentType: "application/pdf",
      byteSize: 2048,
    });
    expect(calls[2]!.headers.get("idempotency-key")).toBe("message-1");
    expect(calls[2]!.body).toEqual({
      body: "Your order is on its way.",
      attachments: [id("csatt")],
    });
  });
});

describe("pagination", () => {
  const list = (ids: number[], next: string | null) =>
    json({
      object: "list",
      url: "/v1/practices",
      data: ids.map((n) => ({ id: id("prac", n) })),
      hasMore: next !== null,
      nextCursor: next,
    });

  test("iterating a list reads every page with the previous page's nextCursor", async () => {
    const { client, calls } = recorded([
      list([1, 2], "cursor-a"),
      list([3], "cursor-b"),
      list([4], null),
    ]);
    const seen: string[] = [];
    for await (const practice of await client.practices.list({ limit: 2 })) seen.push(practice.id);
    expect(seen).toEqual([id("prac", 1), id("prac", 2), id("prac", 3), id("prac", 4)]);
    expect(calls.map((c) => c.url.searchParams.get("startingAfter"))).toEqual([
      null,
      "cursor-a",
      "cursor-b",
    ]);
    // Filters stay the same on every page.
    expect(calls.every((c) => c.url.searchParams.get("limit") === "2")).toBe(true);
  });

  test("a single page can be read without fetching the next one", async () => {
    const { client, calls } = recorded([list([1], "cursor-a")]);
    const page = await client.practices.list();
    expect(page.data.map((p) => p.id)).toEqual([id("prac", 1)]);
    expect(page.hasNextPage()).toBe(true);
    expect(calls).toHaveLength(1);
  });
});

describe("retries", () => {
  test("a 503 is retried with the same Idempotency-Key and body", async () => {
    const { client, calls } = recorded(
      [problem(503, "service_unavailable"), json({ id: id("ord"), status: "submitted" })],
      { maxRetries: 1 },
    );
    const created = await client.orders.create(order);
    expect(created.id).toBe(id("ord"));
    expect(calls).toHaveLength(2);
    expect(calls[1]!.headers.get("idempotency-key")).toBe(order.idempotencyKey);
    expect(calls[1]!.body).toEqual(calls[0]!.body);
  });

  test("a 429 waits for Retry-After before retrying", async () => {
    const started = Date.now();
    const { client, calls } = recorded(
      [
        new Response("{}", {
          status: 429,
          headers: { "retry-after": "1", "content-type": "application/problem+json" },
        }),
        json({}),
      ],
      { maxRetries: 1 },
    );
    await client.account.get();
    expect(calls).toHaveLength(2);
    expect(Date.now() - started).toBeGreaterThanOrEqual(950);
  });

  test("4xx answers are never retried", async () => {
    for (const status of [400, 401, 403, 404, 409, 422]) {
      const { client, calls } = recorded([problem(status, "refused")], { maxRetries: 2 });
      expect(await rejection(client.orders.create(order))).toBeInstanceOf(AffinityError);
      expect(calls).toHaveLength(1);
    }
  });

  test("maxRetries: 0 sends one request", async () => {
    const { client, calls } = recorded([problem(500, "internal_error")], { maxRetries: 0 });
    expect(await rejection(client.account.get())).toBeInstanceOf(Affinity.InternalServerError);
    expect(calls).toHaveLength(1);
  });
});

describe("errors", () => {
  const cases = [
    [400, Affinity.BadRequestError],
    [401, Affinity.UnauthorizedError],
    [403, Affinity.ForbiddenError],
    [404, Affinity.NotFoundError],
    [409, Affinity.ConflictError],
    [422, Affinity.UnprocessableEntityError],
    [429, Affinity.TooManyRequestsError],
    [500, Affinity.InternalServerError],
    [503, Affinity.ServiceUnavailableError],
  ] as const;
  for (const [status, ErrorClass] of cases)
    test(`${status} raises ${ErrorClass.name} with the problem body`, async () => {
      const { client } = recorded([problem(status, `code_${status}`)], { maxRetries: 0 });
      const error = await client.orders.create(order).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ErrorClass);
      expect(error).toBeInstanceOf(AffinityError);
      const e = error as AffinityError;
      expect(e.statusCode).toBe(status);
      expect((e.body as { code: string }).code).toBe(`code_${status}`);
      expect(e.message).toContain(`code_${status} detail`);
    });

  test("a 422 keeps every issue with its field and path", async () => {
    const issues = [
      {
        code: "required",
        field: "prescriptions[0].compoundingReason",
        path: ["prescriptions", 0, "compoundingReason"],
        message: "This pharmacy requires a compounding reason.",
      },
    ];
    const { client } = recorded([problem(422, "invalid_order", issues)]);
    const error = (await client.orders
      .create(order)
      .catch((e: unknown) => e)) as Affinity.UnprocessableEntityError;
    expect(error).toBeInstanceOf(Affinity.UnprocessableEntityError);
    expect(error.body.issues).toEqual(issues);
  });

  test("the request ID is read from the response", async () => {
    const response = problem(404, "not_found");
    response.headers.set("request-id", "req_header");
    const { client } = recorded([response]);
    const error = (await client.orders
      .get({ orderId: id("ord") })
      .catch((e: unknown) => e)) as AffinityError;
    expect(error.requestId).toBe("req_header");
  });

  test("withRawResponse gives the response headers", async () => {
    const { client } = recorded([json({ id: id("plat") }, 200, { "request-id": "req_ok" })]);
    const { data, rawResponse } = await client.account.get().withRawResponse();
    expect(data.id).toBe(id("plat"));
    expect(rawResponse.headers.get("request-id")).toBe("req_ok");
  });

  test("an aborted request rejects without retrying", async () => {
    const controller = new AbortController();
    controller.abort();
    const { client, calls } = recorded([json({})]);
    expect(await rejection(client.account.get({ abortSignal: controller.signal }))).toBeInstanceOf(
      Error,
    );
    expect(calls).toHaveLength(0);
  });
});

test("the client has a method for every operation in the contract", async () => {
  const generation = (await Bun.file(new URL("../generation.json", import.meta.url)).json()) as {
    operations: Record<string, string>;
  };
  const client = new AffinityClient({ token: "sk_test_synthetic" }) as unknown as Record<
    string,
    Record<string, unknown>
  >;
  const missing = Object.keys(generation.operations).filter((operationId) => {
    const [resource, method] = operationId.split(".");
    return typeof client[resource!]?.[method!] !== "function";
  });
  expect(missing).toEqual([]);
  expect(Object.keys(generation.operations)).toHaveLength(27);
});

test("every enum value in the contract is in the generated code", async () => {
  // Fern drops a value whose generated name collides with another's; this catches any value lost
  // that way.
  const spec = await Bun.file(new URL("../spec/affinity.openapi.json", import.meta.url)).json();
  const values = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (typeof node !== "object" || node === null) return;
    const schema = node as Record<string, unknown>;
    // Response value lists are open in the contract (`x-extensible-enum`); the SDK types them too.
    for (const list of [schema.enum, schema["x-extensible-enum"]])
      if (Array.isArray(list))
        for (const value of list) if (typeof value === "string") values.add(value);
    Object.values(schema).forEach(walk);
  };
  walk(spec);
  let source = "";
  for await (const file of new Bun.Glob("**/*.ts").scan(
    new URL("../src/generated", import.meta.url).pathname,
  ))
    source += await Bun.file(new URL(`../src/generated/${file}`, import.meta.url)).text();
  expect([...values].filter((value) => !source.includes(`"${value}"`))).toEqual([]);
  expect(values.size).toBeGreaterThan(50);
});

describe("client.fetch (raw requests)", () => {
  test("uses production, the key and the API version by default", async () => {
    const seen: Request[] = [];
    const client = new AffinityClient({
      token: "sk_test_synthetic",
      fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
        seen.push(new Request(input, init));
        return new Response("{}", { headers: { "content-type": "application/json" } });
      }) as typeof fetch,
    });
    const response = await client.fetch("/v1/account");
    expect(response.status).toBe(200);
    expect(seen[0]!.url).toBe("https://api.affinityrx.com/v1/account");
    expect(seen[0]!.headers.get("authorization")).toBe("Bearer sk_test_synthetic");
  });

  test("uses baseUrl when it is set", async () => {
    const seen: string[] = [];
    const client = new AffinityClient({
      token: "sk_test_synthetic",
      baseUrl: "https://api-staging.example.test",
      fetch: (async (input: RequestInfo | URL) => {
        seen.push(String(input instanceof Request ? input.url : input));
        return new Response("{}");
      }) as typeof fetch,
    });
    await client.fetch("/v1/account");
    expect(seen[0]).toBe("https://api-staging.example.test/v1/account");
  });

  test("has the class's own name", () => {
    expect(new AffinityClient({ token: "x" }).constructor.name).toBe("AffinityClient");
  });
});

test("list requests never send endingBefore, so every page reads forward", async () => {
  const pages = [
    { object: "list", url: "/v1/orders", data: [{ id: "ord_1" }], hasMore: true, nextCursor: "c1" },
    {
      object: "list",
      url: "/v1/orders",
      data: [{ id: "ord_2" }],
      hasMore: false,
      nextCursor: null,
    },
  ];
  const { client, calls } = recorded(pages.map((page) => json(page)));
  const ids: string[] = [];
  for await (const order of await client.orders.list({ limit: 1 })) ids.push(order.id);
  expect(ids).toEqual(["ord_1", "ord_2"]);
  expect(
    calls.map((c) => [
      c.url.searchParams.get("startingAfter"),
      c.url.searchParams.has("endingBefore"),
    ]),
  ).toEqual([
    [null, false],
    ["c1", false],
  ]);
});

describe("a success response that is not JSON", () => {
  // A proxy or gateway can answer 200 with an HTML page or nothing. Every Affinity operation
  // answers JSON, so the SDK must raise instead of resolving with a value that is not the record.
  const page = () =>
    new Response("<html>maintenance</html>", { headers: { "content-type": "text/html" } });
  test("an HTML page raises AffinityError", async () => {
    const { client } = recorded([page()], { maxRetries: 0 });
    const error = await rejection(client.account.get());
    expect(error).toBeInstanceOf(AffinityError);
    expect(String((error as Error).message)).toContain(
      "200 (text/html) with a body that is not JSON",
    );
  });
  test("an empty JSON body raises AffinityError", async () => {
    const { client } = recorded(
      [new Response("", { headers: { "content-type": "application/json" } })],
      { maxRetries: 0 },
    );
    expect(await rejection(client.orders.get({ orderId: "ord_synthetic" }))).toBeInstanceOf(
      AffinityError,
    );
  });
  test("a write raises too, and is sent once", async () => {
    const { client, calls } = recorded([page()]);
    const error = await rejection(
      client.orders.cancel({ orderId: "ord_synthetic", idempotencyKey: "k1" }),
    );
    expect(error).toBeInstanceOf(AffinityError);
    expect(calls).toHaveLength(1);
  });
  test("client.fetch raises too", async () => {
    const { client } = recorded([page()], { maxRetries: 0 });
    expect(await rejection(client.fetch("/v1/account"))).toBeInstanceOf(Error);
  });
  test("a consult's prescription PDF passes through; an HTML page in its place raises", async () => {
    const pdf = new Response("%PDF-1.7", { headers: { "content-type": "application/pdf" } });
    const { client } = recorded([pdf, page()], { maxRetries: 0 });
    const file = await client.consults.prescription({ consultId: "cns_synthetic" });
    expect(await (await file.blob()).text()).toBe("%PDF-1.7");
    expect(
      await rejection(client.consults.prescription({ consultId: "cns_synthetic" })),
    ).toBeInstanceOf(AffinityError);
  });
  test("a PDF answering a JSON operation raises", async () => {
    const pdf = new Response("%PDF-1.7", { headers: { "content-type": "application/pdf" } });
    const { client } = recorded([pdf], { maxRetries: 0 });
    expect(await rejection(client.account.get())).toBeInstanceOf(AffinityError);
  });
  test("the file operations are the contract's non-JSON success responses", () => {
    type Operation = { responses?: Record<string, { content?: object }> };
    const declared = Object.entries(contract.paths as Record<string, Record<string, Operation>>)
      .flatMap(([path, operations]) =>
        Object.entries(operations).flatMap(([method, operation]) =>
          Object.entries(operation.responses ?? {})
            .filter(([status]) => status.startsWith("2"))
            .flatMap(([, response]) => Object.keys(response.content ?? {}))
            .filter((type) => type !== "application/json")
            .map((mediaType) => `${method.toUpperCase()} ${path} ${mediaType}`),
        ),
      )
      .sort();
    expect(declared).toEqual(
      affinityFileOperations.map((o) => `${o.method} ${o.path} ${o.mediaType}`).sort(),
    );
  });
  test("a JSON success response passes through unchanged", async () => {
    const { client } = recorded([json({ id: "plat_x", type: "platform", mode: "test" })]);
    expect((await client.account.get()).id).toBe("plat_x");
  });
});

describe("a response with a value or field this SDK does not know", () => {
  // The contract keeps response objects and value lists open: a later API version can add a status,
  // a category or a field. The fixture has an unknown order, prescription and history status, an
  // unknown allergy category and an added field at the root and in nested objects.
  const fixture = () =>
    Bun.file(new URL("./fixtures/order-unknown-values.json", import.meta.url)).json();

  test("orders.get returns it unchanged, without an error", async () => {
    const body = await fixture();
    const { client } = recorded([json(body)]);
    const order = await client.orders.get({ orderId: body.id });
    expect(order).toEqual(body);
    expect(order.status as string).toBe("on_hold");
    expect(order.prescriptions[0]!.status as string).toBe("on_hold");
    expect(order.statusHistory.map((entry) => entry.status as string)).toEqual([
      "submitted",
      "on_hold",
    ]);
    expect(order.patient.allergies.map((allergy) => allergy.category as string)).toEqual([
      "drug",
      "dust",
    ]);
    expect((order as unknown as Record<string, unknown>).addedField).toEqual({ nested: true });
    expect(
      (order.prescriptions[0]!.medication as unknown as Record<string, unknown>).addedField,
    ).toBe("medication");
  });

  test("a list page and its iterator return it too", async () => {
    const body = await fixture();
    const envelope = (cursor: string | null) => ({
      object: "list",
      url: "/v1/orders",
      data: [body],
      hasMore: cursor !== null,
      nextCursor: cursor,
      addedField: "list",
    });
    const { client } = recorded([json(envelope("cursor-a")), json(envelope(null))]);
    const first = await client.orders.list();
    expect(first.response).toEqual(envelope("cursor-a"));
    const second = await first.getNextPage();
    expect(second.response).toEqual(envelope(null));

    const iterated = recorded([json(envelope("cursor-a")), json(envelope(null))]);
    const seen: unknown[] = [];
    for await (const order of await iterated.client.orders.list()) seen.push(order);
    expect(seen).toEqual([body, body]);
  });
});
