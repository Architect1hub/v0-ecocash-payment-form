import { type NextRequest, NextResponse } from "next/server"
import { randomUUID } from "crypto"

interface PaymentRequest {
  customerMsisdn: string
  amount: number
  reason: string
  currency: string
}

const paymentStatus = new Map<
  string,
  { status: "pending" | "completed" | "failed"; error?: string; customerMsisdn?: string }
>()

export async function POST(request: NextRequest) {
  try {
    const body: PaymentRequest = await request.json()

    // Validate required fields
    if (!body.customerMsisdn || !body.amount || !body.reason || !body.currency) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
        },
        { status: 400 },
      )
    }

    // Validate phone number format
    if (!/^[0-9]{12}$/.test(body.customerMsisdn)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid phone number format. Expected format: 263774222475",
        },
        { status: 400 },
      )
    }

    // Validate amount
    if (body.amount <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Amount must be greater than 0",
        },
        { status: 400 },
      )
    }

    // Generate UUID for sourceReference
    const sourceReference = randomUUID()

    paymentStatus.set(sourceReference, {
      status: "pending",
      customerMsisdn: body.customerMsisdn,
    })

    // Prepare EcoCash API request
    const ecocashPayload = {
      customerMsisdn: body.customerMsisdn,
      amount: body.amount,
      reason: body.reason,
      currency: body.currency,
      sourceReference: sourceReference,
      callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://dontypay.vercel.app"}/api/payment/callback`,
    }

    console.log("[v0] Payment request payload:", ecocashPayload)

    // Make request to EcoCash API
    const ecocashResponse = await fetch(
      "https://developers.ecocash.co.zw/api/ecocash_pay/api/v2/payment/instant/c2b/sandbox",
      {
        method: "POST",
        headers: {
          "X-API-KEY": process.env.ECOCASH_API_KEY || "1wddI46HBW3pK7pH32wgr3st9wIM7E4w",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(ecocashPayload),
      },
    )

    console.log("[v0] EcoCash API status:", ecocashResponse.status)

    if (ecocashResponse.ok) {
      let ecocashData
      try {
        const responseText = await ecocashResponse.text()
        console.log("[v0] EcoCash raw response:", responseText)

        if (responseText) {
          ecocashData = JSON.parse(responseText)
          console.log("[v0] EcoCash parsed response:", JSON.stringify(ecocashData, null, 2))
        }
      } catch (parseError) {
        console.log("[v0] Could not parse response as JSON, but status was OK")
      }

      console.log("[v0] Payment request accepted, waiting for user to enter PIN")
      return NextResponse.json({
        success: true,
        message: "Payment request sent. Please check your phone to enter PIN.",
        transactionId: sourceReference,
        customerMsisdn: body.customerMsisdn,
        data: ecocashData,
      })
    }

    paymentStatus.set(sourceReference, { status: "failed", error: "API request failed" })

    let errorData
    try {
      errorData = await ecocashResponse.json()
      console.error("[v0] EcoCash API error response:", errorData)
    } catch {
      console.error("[v0] Could not parse error response")
    }

    return NextResponse.json(
      {
        success: false,
        error: errorData?.message || errorData?.error || `Payment failed with status ${ecocashResponse.status}`,
        data: errorData,
      },
      { status: ecocashResponse.status },
    )
  } catch (error) {
    console.error("[v0] Payment error:", error instanceof Error ? error.message : String(error))

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unexpected error occurred. Please try again.",
      },
      { status: 500 },
    )
  }
}

export { paymentStatus }
