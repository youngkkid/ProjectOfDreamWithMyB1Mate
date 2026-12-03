import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";
import {
  accountFor,
  acceptInvitation,
  issueInvitation,
  logout,
  redeemLogin,
  requestLogin,
} from "../../../server/auth";
import { appOrigin, consent, serverEnabled } from "../../../server/config";
import {
  loginNoticeCookie,
  sessionCookie,
  sessionSeconds,
  validToken,
} from "../../../server/tokens";
import {
  email,
  professions,
  readService,
  readWorkingHours,
  stepPath,
  text,
  timezone,
  uuid,
  type Profession,
} from "../../../server/validation";
import {
  editService,
  findService,
  listServices,
  parseDrafts,
  saveDrafts,
  saveProfession,
  saveServices,
} from "../../../server/workspace";

import { saveWorkingHours } from "../../../server/working-hours";

import { readClient } from "../../../server/client-input";
import {
  createClientRecord,
  editClientRecord,
  findClient,
  listClients,
} from "../../../server/clients";

type Context = { params: Promise<{ operation: string[] }> };
const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

function response(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

const notFound = () => response({ error: "not_found" }, 404);
const unauthorized = () => response({ error: "unauthorized" }, 401);

function go(path: string) {
  const redirect = NextResponse.redirect(new URL(path, appOrigin()), 303);
  redirect.headers.set("Cache-Control", "no-store");
  return redirect;
}

function requestIp(request: NextRequest) {
  const header = process.env.UKLAD_TRUSTED_IP_HEADER;
  const ip = header ? request.headers.get(header) : null;
  return ip && isIP(ip) ? ip : "default";
}

async function parseForm(request: NextRequest) {
  try {
    return await request.formData();
  } catch {
    return null;
  }
}

async function parseJson(request: NextRequest): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest, { params }: Context) {
  const [resource, id, ...rest] = (await params).operation;
  if (
    !serverEnabled() ||
    !["services", "clients"].includes(resource) ||
    rest.length ||
    (id && !uuid(id))
  )
    return notFound();
  const account = await accountFor(
    request.cookies.get(sessionCookie)?.value ?? "",
  );
  if (!account) return unauthorized();
  if (resource === "clients") {
    if (!id) return response({ clients: await listClients(account.id) });
    const result = await findClient(account.id, id);
    return result ? response(result) : notFound();
  }
  if (!id) return response({ services: await listServices(account.id) });
  const result = await findService(account.id, id);
  return result ? response(result) : notFound();
}

export async function PATCH(request: NextRequest, { params }: Context) {
  const [resource, id, ...rest] = (await params).operation;
  if (
    !serverEnabled() ||
    !["services", "clients"].includes(resource) ||
    !uuid(id) ||
    rest.length
  )
    return notFound();
  if (request.headers.get("origin") !== appOrigin())
    return response({ error: "origin" }, 403);
  const account = await accountFor(
    request.cookies.get(sessionCookie)?.value ?? "",
  );
  if (!account) return unauthorized();
  if (resource === "clients") {
    if (!(await findClient(account.id, id))) return notFound();
    const result = readClient(await parseJson(request));
    if ("errors" in result) return response({ fields: result.errors }, 422);
    const record = await editClientRecord(account.id, id, result.data);
    return record ? response(record) : notFound();
  }
  const current = await findService(account.id, id);
  if (!current) return notFound();
  const data = readService(await parseJson(request));
  if (!data) return response({ error: "invalid_service" }, 422);
  const result = await editService(account.id, id, data);
  return result ? response(result) : notFound();
}

async function inviteResponse(request: NextRequest) {
  const form = await parseForm(request);
  const token = String(form?.get("token") ?? "");
  if (!validToken(token)) return go("/invite/invalid");
  const path = "/invite/" + token;
  const name = text(form?.get("name"), 1, 150);
  const versions = consent();
  const optedIn =
    form?.get("consent") === "yes" &&
    form.get("termsVersion") === versions.terms &&
    form.get("privacyVersion") === versions.privacy;
  if (!name || !optedIn)
    return go(
      path +
        "?error=" +
        (!name && !optedIn ? "both" : !name ? "name" : "consent"),
    );
  const value = await acceptInvitation(token, {
    name,
    timezone: timezone(form?.get("timezone")) ?? "UTC",
    terms: versions.terms,
    privacy: versions.privacy,
  });
  if (!value) return go(path);
  const redirect = go("/onboarding/profession");
  redirect.cookies.set(sessionCookie, value, {
    ...cookieOptions,
    maxAge: sessionSeconds,
  });
  return redirect;
}

export async function POST(request: NextRequest, { params }: Context) {
  if (!serverEnabled()) return notFound();
  if (request.headers.get("origin") !== appOrigin())
    return response({ error: "origin" }, 403);
  const operation = (await params).operation.join("/");
  const token = request.cookies.get(sessionCookie)?.value ?? "";

  switch (operation) {
    case "auth/accept":
      return inviteResponse(request);
    case "auth/request": {
      const form = await parseForm(request);
      const address = email(form?.get("email"));
      if (!address) return go("/login?error=email");
      await requestLogin(address, requestIp(request));
      const redirect = go("/login/sent");
      redirect.cookies.set(
        loginNoticeCookie,
        JSON.stringify({ address, resendAt: Date.now() + 60_000 }),
        { ...cookieOptions, maxAge: 15 * 60 },
      );
      return redirect;
    }
    case "auth/verify": {
      const form = await parseForm(request);
      const emailLink = String(form?.get("token") ?? "");
      const result = await redeemLogin(emailLink);
      if (!result)
        return go(
          "/auth/verify?token=" +
            encodeURIComponent(validToken(emailLink) ? emailLink : ""),
        );
      const redirect = go(stepPath(result.step));
      redirect.cookies.set(sessionCookie, result.token, {
        ...cookieOptions,
        maxAge: sessionSeconds,
      });
      redirect.cookies.set(loginNoticeCookie, "", {
        ...cookieOptions,
        maxAge: 0,
      });
      return redirect;
    }
    case "auth/logout": {
      await logout(token);
      const redirect = go("/login");
      redirect.cookies.set(sessionCookie, "", { ...cookieOptions, maxAge: 0 });
      return redirect;
    }
  }

  const account = await accountFor(token);
  if (operation === "operator/invitations") {
    if (!account?.is_admin) return notFound();
    const form = await parseForm(request);
    const first = text(form?.get("first"), 1, 75);
    const last = text(form?.get("last"), 1, 75);
    const address = email(form?.get("email"));
    if (!first || !last || !address)
      return go("/operator/invitations?error=fields");
    const result = await issueInvitation(account.id, {
      email: address,
      first,
      last,
      resend: form?.get("resend") === "yes",
    });
    if (result.status === "forbidden") return notFound();
    return result.status === "queued"
      ? go("/operator/invitations?message=" + result.message)
      : go("/operator/invitations?error=existing");
  }
  if (!account) return unauthorized();

  switch (operation) {
    case "clients": {
      const key = request.headers.get("idempotency-key");
      if (!uuid(key)) return response({ error: "idempotency_key" }, 422);
      const input = readClient(await parseJson(request));
      if ("errors" in input) return response({ fields: input.errors }, 422);
      const { record, created } = await createClientRecord(
        account.id,
        key,
        input.data,
      );
      return response(record, created ? 201 : 200);
    }
    case "onboarding/profession": {
      const data = (await parseJson(request)) as {
        profession?: Profession;
        other?: string;
      } | null;
      const profession = data?.profession;
      if (!profession || !professions.includes(profession))
        return response({ error: "profession" }, 422);
      const other = profession === "other" ? text(data?.other, 1, 60) : null;
      if (profession === "other" && !other)
        return response({ error: "other" }, 422);
      await saveProfession(account.id, profession, other);
      return response({ next: "/onboarding/services" });
    }
    case "onboarding/drafts": {
      const drafts = parseDrafts(await parseJson(request));
      if (!drafts) return response({ error: "invalid_service" }, 422);
      await saveDrafts(account.id, drafts);
      return response({ next: "/onboarding/profession" });
    }
    case "onboarding/services": {
      const data = await parseJson(request);
      if (!Array.isArray(data) || !data.length)
        return response({ error: "invalid_service" }, 422);
      const services = [];
      for (const item of data) {
        const service = readService(item);
        if (!service) return response({ error: "invalid_service" }, 422);
        services.push(service);
      }
      const result = await saveServices(account.id, services);
      if (result === "not_found") return notFound();
      if (result === "profession_required")
        return response({ error: result }, 409);
      return response({ next: "/onboarding/hours" });
    }
    case "onboarding/hours": {
      const input = readWorkingHours(await parseJson(request));
      if (!input) return response({ error: "invalid_hours" }, 422);
      if (!(await saveWorkingHours(account.id, input)))
        return response({ error: "services_required" }, 409);
      return response({ next: "/onboarding/telegram" });
    }
    default:
      return notFound();
  }
}
