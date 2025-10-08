import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const transactionId = searchParams.get("transactionId")
  const customerMsisdn = searchParams.get("customerMsisdn")

  if (!transactionId) {
    return NextResponse.json(
      {
        success: false,
        error: "Transaction ID is required",
      },
      { status: 400 },
    )
  }

  if (!customerMsisdn) {
    return NextResponse.json(
      {
        success: false,
        error: "Customer phone number is required",
      },
      { status: 400 },
    )
  }

  try {
    const statusResponse = await fetch(
      "https://developers.ecocash.co.zw/api/ecocash_pay/api/v1/transaction/c2b/status/sandbox",
      {
        method: "POST",
        headers: {
          "X-API-KEY": process.env.ECOCASH_API_KEY || "1wddI46HBW3pK7pH32wgr3st9wIM7E4w",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sourceMobileNumber: customerMsisdn,
          sourceReference: transactionId,
        }),
      },
    )

    console.log("[v0] Status lookup response status:", statusResponse.status)

    if (!statusResponse.ok) {
      // If status lookup fails, transaction is still pending
      return NextResponse.json({
        success: true,
        status: "pending",
      })
    }

    const statusData = await statusResponse.json()
    console.log("[v0] Status lookup data:", JSON.stringify(statusData, null, 2))

    if (statusData.status === "SUCCESS") {
      return NextResponse.json({
        success: true,
        status: "completed",
        data: statusData,
      })
    } else if (statusData.status === "FAILED") {
      return NextResponse.json({
        success: true,
        status: "failed",
        error: "Payment failed",
        data: statusData,
      })
    } else {
      // Any other status means still pending
      return NextResponse.json({
        success: true,
        status: "pending",
        data: statusData,
      })
    }
  } catch (error) {
    console.error("[v0] Status lookup error:", error)
    // If there's an error checking status, assume still pending
    return NextResponse.json({
      success: true,
      status: "pending",
    })
  }
}
