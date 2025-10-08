import { type NextRequest, NextResponse } from "next/server"
import { paymentStatus } from "../route"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const allParams = Object.fromEntries(searchParams.entries())

  console.log("[v0] ===== CALLBACK GET REQUEST =====")
  console.log("[v0] Query parameters:", JSON.stringify(allParams, null, 2))
  console.log("[v0] Headers:", JSON.stringify(Object.fromEntries(request.headers.entries()), null, 2))
  console.log("[v0] ================================")

  return handleCallback(allParams)
}

export async function POST(request: NextRequest) {
  console.log("[v0] ===== CALLBACK POST REQUEST =====")
  console.log("[v0] Headers:", JSON.stringify(Object.fromEntries(request.headers.entries()), null, 2))

  let body: any = {}

  try {
    const contentType = request.headers.get("content-type") || ""

    if (contentType.includes("application/json")) {
      body = await request.json()
      console.log("[v0] JSON Body:", JSON.stringify(body, null, 2))
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await request.formData()
      body = Object.fromEntries(formData.entries())
      console.log("[v0] Form Data:", JSON.stringify(body, null, 2))
    } else {
      const text = await request.text()
      console.log("[v0] Raw Body:", text)
      try {
        body = JSON.parse(text)
      } catch {
        body = { rawData: text }
      }
    }
  } catch (error) {
    console.error("[v0] Error parsing body:", error)
  }

  console.log("[v0] =================================")

  return handleCallback(body)
}

function handleCallback(data: any) {
  try {
    console.log("[v0] Processing callback data:", JSON.stringify(data, null, 2))

    // Try to extract sourceReference from various possible field names
    const sourceReference =
      data.sourceReference || data.transactionId || data.transaction_id || data.reference || data.ref || data.id

    if (!sourceReference) {
      console.log("[v0] WARNING: No sourceReference found in callback, but accepting anyway")
      return NextResponse.json({
        success: true,
        message: "Callback received but no sourceReference found",
      })
    }

    // Check for success indicators in various possible field names
    const isSuccess =
      data.status === "SUCCESS" ||
      data.status === "COMPLETED" ||
      data.status === "success" ||
      data.transactionStatus === "SUCCESS" ||
      data.transaction_status === "SUCCESS" ||
      data.resultCode === "0" ||
      data.result_code === "0" ||
      data.code === "0" ||
      data.success === true

    const isFailed =
      data.status === "FAILED" ||
      data.status === "failed" ||
      data.transactionStatus === "FAILED" ||
      data.transaction_status === "FAILED" ||
      data.resultCode !== "0" ||
      data.success === false

    if (isSuccess) {
      paymentStatus.set(sourceReference, { status: "completed" })
      console.log("[v0] ✓ Payment completed:", sourceReference)
    } else if (isFailed) {
      paymentStatus.set(sourceReference, {
        status: "failed",
        error: data.message || data.error || data.errorMessage || "Payment failed",
      })
      console.log("[v0] ✗ Payment failed:", sourceReference)
    } else {
      console.log("[v0] ⚠ Payment status unclear, marking as completed:", sourceReference)
      paymentStatus.set(sourceReference, { status: "completed" })
    }

    return NextResponse.json({
      success: true,
      message: "Callback processed successfully",
    })
  } catch (error) {
    console.error("[v0] Callback processing error:", error)
    return NextResponse.json(
      {
        success: true,
        message: "Callback received but processing failed",
      },
      { status: 200 },
    )
  }
}
