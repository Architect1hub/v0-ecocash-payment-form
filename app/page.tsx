import { PaymentForm } from "@/components/payment-form"

export default function Home() {
  return (
    <main className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">EcoCash Payment</h1>
          <p className="text-muted-foreground">Complete your payment securely with EcoCash</p>
        </div>
        <PaymentForm />
      </div>
    </main>
  )
}
