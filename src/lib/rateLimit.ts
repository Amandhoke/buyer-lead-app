// Simple in-memory rate limiting
// In production, you'd want to use Redis or a proper rate limiting service

interface RateLimitEntry {
  count: number
  resetTime: number
}

const store = new Map<string, RateLimitEntry>()

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of store) {
    if (now > entry.resetTime) {
      store.delete(key)
    }
  }
}, 5 * 60 * 1000)

export interface RateLimitOptions {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Maximum number of requests per window
  keyGenerator?: (identifier: string) => string
}

export function rateLimit(options: RateLimitOptions) {
  const { windowMs, maxRequests, keyGenerator = (id) => id } = options

  return function checkRateLimit(identifier: string): { 
    allowed: boolean 
    remaining: number 
    resetTime: number 
  } {
    const key = keyGenerator(identifier)
    const now = Date.now()
    const resetTime = now + windowMs

    const entry = store.get(key)
    
    if (!entry || now > entry.resetTime) {
      // First request or window expired
      store.set(key, { count: 1, resetTime })
      return {
        allowed: true,
        remaining: maxRequests - 1,
        resetTime
      }
    }

    if (entry.count >= maxRequests) {
      // Rate limit exceeded
      return {
        allowed: false,
        remaining: 0,
        resetTime: entry.resetTime
      }
    }

    // Increment count
    entry.count++
    store.set(key, entry)

    return {
      allowed: true,
      remaining: maxRequests - entry.count,
      resetTime: entry.resetTime
    }
  }
}

// Pre-configured rate limiters
export const createBuyerRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 10, // 10 creates per minute
})

export const updateBuyerRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute  
  maxRequests: 30, // 30 updates per minute
})

export const importRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 5, // 5 imports per hour
})