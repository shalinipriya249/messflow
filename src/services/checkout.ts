export interface CheckoutRequest {
  amountMinor: number
  currency: 'INR'
  description: string
  customerReference: string
}

export interface CheckoutSession {
  id: string
  status: 'simulated' | 'pending'
  provider: string
}

export interface CheckoutProvider {
  createSession(request: CheckoutRequest): Promise<CheckoutSession>
}

export class DemoCheckoutProvider implements CheckoutProvider {
  async createSession(request: CheckoutRequest): Promise<CheckoutSession> {
    if (!Number.isInteger(request.amountMinor) || request.amountMinor <= 0) {
      throw new Error('Checkout amount must be a positive integer in minor currency units.')
    }
    return {
      id: `DEMO-${Date.now()}`,
      status: 'simulated',
      provider: 'local-demo',
    }
  }
}

export const checkoutProvider: CheckoutProvider = new DemoCheckoutProvider()
