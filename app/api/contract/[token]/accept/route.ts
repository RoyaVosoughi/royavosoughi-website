import { NextResponse } from "next/server";
import { z } from "zod";

import { clientIp, jsonError, parseBody, requestOrigin } from "@/lib/admin/api";
import {
  acceptContract,
  claimAcceptedCopy,
  getContractByToken,
  logContactNote,
  releaseAcceptedCopy,
} from "@/lib/admin/crm-docs";
import { isEmailConfigured, sendAcceptedContractEmails } from "@/lib/email/crm";
import { allowPublicRequest } from "@/lib/public-rate-limit";
import { isSupabaseServiceConfigured } from "@/lib/supabase-admin";

const BodySchema = z.object({
  name: z.string().trim().min(2).max(200),
  agreed: z.literal(true),
  /** updatedAt of the contract as the client saw it. */
  version: z.string().min(1).max(40),
});

export const maxDuration = 60;

/**
 * Stamps name + server time + IP, then emails the signed copy, built from the
 * stored contract, to the client and to Roya.
 */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  if (!isSupabaseServiceConfigured()) return jsonError("not_configured", 503);
  if (!(await allowPublicRequest(request, "contract-accept", 10, 10))) return jsonError("rate_limited", 429);

  const body = await parseBody(request, BodySchema);
  if ("response" in body) return body.response;

  const { token } = await params;
  const current = await getContractByToken(token);
  if (current && current.updatedAt !== body.data.version) return jsonError("changed", 409);

  const contract = await acceptContract(token, body.data.version, body.data.name, clientIp(request));
  if (!contract) return jsonError("not_open", 409);

  await logContactNote(contract.contactId, contract.dealId, `Contract ${contract.contractNo} accepted online by ${contract.acceptedByName}`);

  // A failed email never undoes the acceptance; the admin panel shows it as not sent.
  let emailed = false;
  if (isEmailConfigured() && (await claimAcceptedCopy(token))) {
    const origin = requestOrigin(request);
    const result = await sendAcceptedContractEmails(
      {
        locale: contract.locale,
        contractNo: contract.contractNo,
        title: contract.title,
        bodyMd: contract.bodyMd,
        clientName: contract.clientName,
        clientEmail: contract.clientEmail,
        url: `${origin}/contract/${token}`,
        acceptedByName: contract.acceptedByName ?? contract.clientName,
        acceptedAt: contract.acceptedAt ?? new Date().toISOString(),
        acceptedIp: contract.acceptedIp,
      },
      `${origin}/admin/contracts/${contract.id}`,
    );
    emailed = result.ok;
    if (!result.ok) await releaseAcceptedCopy(contract.id);
  }

  return NextResponse.json({
    ok: true,
    emailed,
    acceptedAt: contract.acceptedAt,
    acceptedByName: contract.acceptedByName,
    acceptedIp: contract.acceptedIp,
  });
}
