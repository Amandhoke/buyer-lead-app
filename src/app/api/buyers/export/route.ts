import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { buyerFilterSchema } from '@/lib/validations'
import { Prisma } from '@prisma/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const filters = buyerFilterSchema.parse({
      search: searchParams.get('search') || undefined,
      city: searchParams.get('city') || undefined,
      propertyType: searchParams.get('propertyType') || undefined,
      status: searchParams.get('status') || undefined,
      timeline: searchParams.get('timeline') || undefined,
      page: 1, // Export all matching records
      limit: 10000, // Large limit for export
      sortBy: searchParams.get('sortBy') || 'updatedAt',
      sortOrder: searchParams.get('sortOrder') || 'desc',
    })

    const where: Prisma.BuyerWhereInput = {}

    // Apply filters
    if (filters.search) {
      where.OR = [
        { fullName: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { phone: { contains: filters.search } },
      ]
    }

    if (filters.city) where.city = filters.city
    if (filters.propertyType) where.propertyType = filters.propertyType
    if (filters.status) where.status = filters.status
    if (filters.timeline) where.timeline = filters.timeline

    const buyers = await prisma.buyer.findMany({
      where,
      orderBy: {
        [filters.sortBy]: filters.sortOrder,
      },
      include: {
        owner: {
          select: {
            email: true,
          },
        },
      },
    })

    // Convert enum values to human-readable format for CSV
    const formatEnum = (value: string) => {
      return value.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      ).join(' ')
    }

    const mapEnumForCsv = {
      city: {
        'CHANDIGARH': 'Chandigarh',
        'MOHALI': 'Mohali',
        'ZIRAKPUR': 'Zirakpur',
        'PANCHKULA': 'Panchkula',
        'OTHER': 'Other',
      },
      propertyType: {
        'APARTMENT': 'Apartment',
        'VILLA': 'Villa',
        'PLOT': 'Plot',
        'OFFICE': 'Office',
        'RETAIL': 'Retail',
      },
      bhk: {
        'ONE': '1',
        'TWO': '2',
        'THREE': '3',
        'FOUR': '4',
        'STUDIO': 'Studio',
      },
      purpose: {
        'BUY': 'Buy',
        'RENT': 'Rent',
      },
      timeline: {
        'ZERO_TO_THREE_MONTHS': '0-3m',
        'THREE_TO_SIX_MONTHS': '3-6m',
        'MORE_THAN_SIX_MONTHS': '>6m',
        'EXPLORING': 'Exploring',
      },
      source: {
        'WEBSITE': 'Website',
        'REFERRAL': 'Referral',
        'WALK_IN': 'Walk-in',
        'CALL': 'Call',
        'OTHER': 'Other',
      },
      status: {
        'NEW': 'New',
        'QUALIFIED': 'Qualified',
        'CONTACTED': 'Contacted',
        'VISITED': 'Visited',
        'NEGOTIATION': 'Negotiation',
        'CONVERTED': 'Converted',
        'DROPPED': 'Dropped',
      },
    }

    // Generate CSV content
    const headers = [
      'fullName',
      'email',
      'phone',
      'city',
      'propertyType',
      'bhk',
      'purpose',
      'budgetMin',
      'budgetMax',
      'timeline',
      'source',
      'notes',
      'tags',
      'status',
      'owner',
      'updatedAt',
    ]

    const csvRows = [
      headers.join(','),
      ...buyers.map((buyer: {
        id: string
        fullName: string
        email: string | null
        phone: string
        city: string
        propertyType: string
        bhk: string | null
        purpose: string
        budgetMin: number | null
        budgetMax: number | null
        timeline: string
        source: string
        notes: string | null
        tags: string[]
        status: string
        updatedAt: Date
        owner: {
          email: string
        }
      }) => {
        const row = [
          `"${buyer.fullName.replace(/"/g, '""')}"`,
          buyer.email ? `"${buyer.email.replace(/"/g, '""')}"` : '',
          buyer.phone,
          mapEnumForCsv.city[buyer.city as keyof typeof mapEnumForCsv.city] || buyer.city,
          mapEnumForCsv.propertyType[buyer.propertyType as keyof typeof mapEnumForCsv.propertyType] || buyer.propertyType,
          buyer.bhk ? (mapEnumForCsv.bhk[buyer.bhk as keyof typeof mapEnumForCsv.bhk] || buyer.bhk) : '',
          mapEnumForCsv.purpose[buyer.purpose as keyof typeof mapEnumForCsv.purpose] || buyer.purpose,
          buyer.budgetMin || '',
          buyer.budgetMax || '',
          mapEnumForCsv.timeline[buyer.timeline as keyof typeof mapEnumForCsv.timeline] || buyer.timeline,
          mapEnumForCsv.source[buyer.source as keyof typeof mapEnumForCsv.source] || buyer.source,
          buyer.notes ? `"${buyer.notes.replace(/"/g, '""')}"` : '',
          buyer.tags.length > 0 ? `"${buyer.tags.join(', ').replace(/"/g, '""')}"` : '',
          mapEnumForCsv.status[buyer.status as keyof typeof mapEnumForCsv.status] || buyer.status,
          buyer.owner.email,
          new Date(buyer.updatedAt).toISOString(),
        ]
        return row.join(',')
      })
    ]

    const csvContent = csvRows.join('\n')

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-')
    const filename = `buyer-leads-export-${timestamp}.csv`

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    console.error('Error exporting buyers:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}