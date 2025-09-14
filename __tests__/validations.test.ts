// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buyerSchema, createBuyerSchema, csvBuyerSchema, mapCsvEnums } = require('../src/lib/validations')

describe('Buyer Validation', () => {
  describe('buyerSchema', () => {
    const validBuyer = {
      fullName: 'John Doe',
      email: 'john@example.com',
      phone: '1234567890',
      city: 'CHANDIGARH',
      propertyType: 'APARTMENT',
      bhk: 'TWO',
      purpose: 'BUY',
      budgetMin: 1000000,
      budgetMax: 2000000,
      timeline: 'ZERO_TO_THREE_MONTHS',
      source: 'WEBSITE',
      status: 'NEW',
      notes: 'Looking for a nice apartment',
      tags: ['urgent', 'premium']
    }

    it('should validate a complete valid buyer', () => {
      const result = buyerSchema.safeParse(validBuyer)
      expect(result.success).toBe(true)
    })

    it('should require fullName to be at least 2 characters', () => {
      const invalid = { ...validBuyer, fullName: 'J' }
      const result = buyerSchema.safeParse(invalid)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('at least 2 characters')
      }
    })

    it('should validate phone number format', () => {
      const invalidPhone = { ...validBuyer, phone: '123' }
      const result = buyerSchema.safeParse(invalidPhone)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('10-15 digits')
      }
    })

    it('should require BHK for apartment and villa', () => {
      const apartmentWithoutBhk = { 
        ...validBuyer, 
        propertyType: 'APARTMENT', 
        bhk: undefined 
      }
      const result = buyerSchema.safeParse(apartmentWithoutBhk)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('BHK is required')
      }
    })

    it('should allow BHK to be undefined for non-residential properties', () => {
      const office = { 
        ...validBuyer, 
        propertyType: 'OFFICE', 
        bhk: undefined 
      }
      const result = buyerSchema.safeParse(office)
      expect(result.success).toBe(true)
    })
  })

  describe('Budget validation', () => {
    const baseBuyer = {
      fullName: 'John Doe',
      phone: '1234567890',
      city: 'CHANDIGARH',
      propertyType: 'PLOT',
      purpose: 'BUY',
      timeline: 'ZERO_TO_THREE_MONTHS',
      source: 'WEBSITE',
      status: 'NEW',
      tags: []
    }

    it('should validate when budgetMax >= budgetMin', () => {
      const buyer = { 
        ...baseBuyer, 
        budgetMin: 1000000, 
        budgetMax: 2000000 
      }
      const result = buyerSchema.safeParse(buyer)
      expect(result.success).toBe(true)
    })

    it('should reject when budgetMax < budgetMin', () => {
      const buyer = { 
        ...baseBuyer, 
        budgetMin: 2000000, 
        budgetMax: 1000000 
      }
      const result = buyerSchema.safeParse(buyer)
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0].message).toContain('greater than or equal to budget minimum')
      }
    })

    it('should allow only budgetMin without budgetMax', () => {
      const buyer = { 
        ...baseBuyer, 
        budgetMin: 1000000 
      }
      const result = buyerSchema.safeParse(buyer)
      expect(result.success).toBe(true)
    })

    it('should allow only budgetMax without budgetMin', () => {
      const buyer = { 
        ...baseBuyer, 
        budgetMax: 2000000 
      }
      const result = buyerSchema.safeParse(buyer)
      expect(result.success).toBe(true)
    })
  })

  describe('CSV Enum Mapping', () => {
    it('should correctly map city enums', () => {
      expect(mapCsvEnums.city['Chandigarh']).toBe('CHANDIGARH')
      expect(mapCsvEnums.city['Mohali']).toBe('MOHALI')
      expect(mapCsvEnums.city['Other']).toBe('OTHER')
    })

    it('should correctly map property type enums', () => {
      expect(mapCsvEnums.propertyType['Apartment']).toBe('APARTMENT')
      expect(mapCsvEnums.propertyType['Villa']).toBe('VILLA')
      expect(mapCsvEnums.propertyType['Plot']).toBe('PLOT')
    })

    it('should correctly map BHK enums', () => {
      expect(mapCsvEnums.bhk['1']).toBe('ONE')
      expect(mapCsvEnums.bhk['2']).toBe('TWO')
      expect(mapCsvEnums.bhk['Studio']).toBe('STUDIO')
    })

    it('should correctly map timeline enums', () => {
      expect(mapCsvEnums.timeline['0-3m']).toBe('ZERO_TO_THREE_MONTHS')
      expect(mapCsvEnums.timeline['3-6m']).toBe('THREE_TO_SIX_MONTHS')
      expect(mapCsvEnums.timeline['>6m']).toBe('MORE_THAN_SIX_MONTHS')
      expect(mapCsvEnums.timeline['Exploring']).toBe('EXPLORING')
    })
  })

  describe('createBuyerSchema', () => {
    it('should omit status from create schema', () => {
      const buyerData = {
        fullName: 'John Doe',
        phone: '1234567890',
        city: 'CHANDIGARH',
        propertyType: 'PLOT',
        purpose: 'BUY',
        timeline: 'ZERO_TO_THREE_MONTHS',
        source: 'WEBSITE',
        tags: []
      }
      
      const result = createBuyerSchema.safeParse(buyerData)
      expect(result.success).toBe(true)
    })

    it('should reject status in create schema', () => {
      const buyerData = {
        fullName: 'John Doe',
        phone: '1234567890',
        city: 'CHANDIGARH',
        propertyType: 'PLOT',
        purpose: 'BUY',
        timeline: 'ZERO_TO_THREE_MONTHS',
        source: 'WEBSITE',
        status: 'NEW',
        tags: []
      }
      
      const result = createBuyerSchema.safeParse(buyerData)
      expect(result.success).toBe(false)
    })
  })
})