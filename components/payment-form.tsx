"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, CheckCircle2, AlertCircle, Smartphone, DollarSign, FileText, Banknote, Home } from "lucide-react"
import Image from "next/image"

interface PaymentFormData {
  customerMsisdn: string
  amount: string
  reason: string
  currency: string
}

interface PaymentResponse {
  success: boolean
  message?: string
  data?: any
  error?: string
  transactionId?: string
  customerMsisdn?: string
}

type PaymentState = "form" | "processing" | "success" | "failed" | "error"

export function PaymentForm() {
  const [formData, setFormData] = useState<PaymentFormData>({
    customerMsisdn: "",
    amount: "",
    reason: "",
    currency: "USD",
  })
  const [paymentState, setPaymentState] = useState<PaymentState>("form")
  const [response, setResponse] = useState<PaymentResponse | null>(null)
  const [transactionId, setTransactionId] = useState<string | null>(null)
  const [customerMsisdn, setCustomerMsisdn] = useState<string | null>(null)

  useEffect(() => {
    if (paymentState === "processing" && transactionId && customerMsisdn) {
      const pollInterval = setInterval(async () => {
        try {
          const res = await fetch(`/api/payment/status?transactionId=${transactionId}&customerMsisdn=${customerMsisdn}`)
          const data = await res.json()

          console.log("[v0] Status poll result:", data)

          if (data.status === "completed") {
            setPaymentState("success")
            setResponse({ success: true, message: "Payment completed successfully" })
            clearInterval(pollInterval)
          } else if (data.status === "failed") {
            setPaymentState("failed")
            setResponse({ success: false, error: data.error || "Payment failed" })
            clearInterval(pollInterval)
          }
        } catch (error) {
          console.error("[v0] Error polling payment status:", error)
        }
      }, 3000)

      const timeout = setTimeout(() => {
        clearInterval(pollInterval)
        if (paymentState === "processing") {
          setPaymentState("failed")
          setResponse({ success: false, error: "Payment timeout. Please check your phone and try again." })
        }
      }, 300000)

      return () => {
        clearInterval(pollInterval)
        clearTimeout(timeout)
      }
    }
  }, [paymentState, transactionId, customerMsisdn])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPaymentState("processing")
    setResponse(null)

    try {
      const res = await fetch("/api/payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customerMsisdn: formData.customerMsisdn,
          amount: Number.parseFloat(formData.amount),
          reason: formData.reason,
          currency: formData.currency,
        }),
      })

      const data = await res.json()

      if (data.success && data.transactionId) {
        setTransactionId(data.transactionId)
        setCustomerMsisdn(data.customerMsisdn || formData.customerMsisdn)
      } else {
        setResponse(data)
        setPaymentState("error")
      }
    } catch (error) {
      setResponse({
        success: false,
        error: "Failed to process payment. Please try again.",
      })
      setPaymentState("error")
    }
  }

  const handleChange = (field: keyof PaymentFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleReturnHome = () => {
    setPaymentState("form")
    setResponse(null)
    setTransactionId(null)
    setCustomerMsisdn(null)
    setFormData({
      customerMsisdn: "",
      amount: "",
      reason: "",
      currency: "USD",
    })
  }

  if (paymentState === "processing") {
    return (
      <Card className="border-2">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <Image src="/dontypeyi-logo.png" alt="dontypeyi" width={300} height={90} priority className="h-20 w-auto" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="h-16 w-16 animate-spin text-primary mb-6" />
          <h2 className="text-2xl font-bold mb-2 text-center">Processing Transaction</h2>
          <p className="text-muted-foreground mb-4 text-center">Please check your phone and enter your PIN...</p>
          <p className="text-sm text-muted-foreground mb-8 text-center">Waiting for payment confirmation</p>
          <Button onClick={handleReturnHome} variant="outline" size="lg" className="h-12 px-8 bg-transparent">
            <Home className="mr-2 h-5 w-5" />
            Return to Home
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (paymentState === "success") {
    return (
      <Card className="border-2">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <Image src="/dontypeyi-logo.png" alt="dontypeyi" width={300} height={90} priority className="h-20 w-auto" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="rounded-full bg-accent/10 p-4 mb-6">
            <CheckCircle2 className="h-16 w-16 text-accent" />
          </div>
          <h2 className="text-2xl font-bold mb-2 text-center">Transaction Successful</h2>
          <p className="text-muted-foreground text-center mb-8">Your payment has been processed successfully!</p>
          <Button onClick={handleReturnHome} size="lg" className="h-12 px-8">
            <Home className="mr-2 h-5 w-5" />
            Return to Home
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (paymentState === "failed") {
    return (
      <Card className="border-2">
        <CardHeader className="text-center pb-4">
          <div className="flex justify-center mb-4">
            <Image src="/dontypeyi-logo.png" alt="dontypeyi" width={300} height={90} priority className="h-20 w-auto" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <div className="rounded-full bg-destructive/10 p-4 mb-6">
            <AlertCircle className="h-16 w-16 text-destructive" />
          </div>
          <h2 className="text-2xl font-bold mb-2 text-center">Transaction Failed</h2>
          <p className="text-muted-foreground text-center mb-8">
            {response?.error || "Your payment could not be processed. Please try again."}
          </p>
          <Button onClick={handleReturnHome} size="lg" className="h-12 px-8">
            <Home className="mr-2 h-5 w-5" />
            Return to Home
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <div className="flex justify-center mb-6">
          <Image src="/dontypeyi-logo.png" alt="dontypeyi" width={400} height={120} priority className="h-24 w-auto" />
        </div>
        <CardDescription className="text-center text-base">meshe cache 😂</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-base font-medium flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-primary" />
              Phone Number
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder=""
              value={formData.customerMsisdn}
              onChange={(e) => handleChange("customerMsisdn", e.target.value)}
              required
              className="h-12 text-base"
              pattern="[0-9]{12}"
              title="Please enter a valid phone number (e.g., 263774222475)"
            />
            <p className="text-sm text-muted-foreground">Enter your EcoCash mobile number (e.g., 263774222475)</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-base font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-primary" />
              Amount
            </Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder=""
              value={formData.amount}
              onChange={(e) => handleChange("amount", e.target.value)}
              required
              className="h-12 text-base"
            />
            <p className="text-sm text-muted-foreground">Enter the payment amount</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason" className="text-base font-medium flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Payment Reason
            </Label>
            <Input
              id="reason"
              type="text"
              placeholder=""
              value={formData.reason}
              onChange={(e) => handleChange("reason", e.target.value)}
              required
              className="h-12 text-base"
            />
            <p className="text-sm text-muted-foreground">Brief description of the payment</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="currency" className="text-base font-medium flex items-center gap-2">
              <Banknote className="h-4 w-4 text-primary" />
              Currency
            </Label>
            <Select value={formData.currency} onValueChange={(value) => handleChange("currency", value)}>
              <SelectTrigger id="currency" className="h-12 text-base">
                <SelectValue placeholder="Select currency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD - US Dollar</SelectItem>
                <SelectItem value="ZiG">ZiG - Zimbabwe Gold</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">Select your payment currency</p>
          </div>

          {paymentState === "error" && response && (
            <Alert variant="destructive" className="border-2">
              <AlertCircle className="h-5 w-5" />
              <AlertDescription className="ml-2">
                {response.error || "Payment failed. Please try again."}
              </AlertDescription>
            </Alert>
          )}

          <Button type="submit" className="w-full h-12 text-base font-semibold" size="lg">
            Complete Payment
          </Button>
        </form>

        <div className="mt-6 p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground text-center">
            <span className="font-medium text-foreground">Secure Payment:</span> Your transaction is protected with
            industry-standard encryption
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
