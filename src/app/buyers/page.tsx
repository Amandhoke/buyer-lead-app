import { Suspense } from 'react'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { buyerFilterSchema } from '@/lib/validations'
import BuyerFilters from '@/components/BuyerFilters'
import BuyerTable from '@/components/BuyerTable'
import Pagination from '@/components/Pagination'
import ImportExportButtons from '@/components/ImportExportButtons'
import { Prisma } from '@prisma/client'

interface SearchParams {
  search?: string
  city?: string
  propertyType?: string
  status?: string
  timeline?: string
  page?: string
  sortBy?: string
  sortOrder?: string
}

interface BuyersPageProps {
  searchParams: SearchParams
}

async function getBuyers(searchParams: SearchParams) {
  const filters = buyerFilterSchema.parse({
    search: searchParams.search || undefined,
    city: searchParams.city || undefined,
    propertyType: searchParams.propertyType || undefined,
    status: searchParams.status || undefined,
    timeline: searchParams.timeline || undefined,
    page: parseInt(searchParams.page || '1'),
    sortBy: searchParams.sortBy || 'updatedAt',
    sortOrder: searchParams.sortOrder || 'desc',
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

  const skip = (filters.page - 1) * filters.limit

  const [buyers, total] = await Promise.all([
    prisma.buyer.findMany({
      where,
      skip,
      take: filters.limit,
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
    }),
    prisma.buyer.count({ where }),
  ])

  return {
    buyers,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  }
}

export default async function BuyersPage({ searchParams }: BuyersPageProps) {
  const { buyers, pagination } = await getBuyers(searchParams)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">
          Buyer Leads ({pagination.total})
        </h1>
        <div className="flex space-x-4">
          <ImportExportButtons />
          <Link
            href="/buyers/new"
            className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors"
          >
            Add New Lead
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Suspense fallback={<div className="h-20 bg-gray-100 animate-pulse rounded-lg mb-6" />}>
        <BuyerFilters searchParams={searchParams} />
      </Suspense>

      {/* Table */}
      <div className="bg-white shadow-md rounded-lg overflow-hidden mb-6">
        {buyers.length > 0 ? (
          <BuyerTable buyers={buyers} searchParams={searchParams} />
        ) : (
          <div className="text-center py-12">
            <div className="text-gray-500 text-lg mb-4">
              No buyer leads found.
            </div>
            <Link
              href="/buyers/new"
              className="inline-block bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors"
            >
              Create your first lead
            </Link>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <Pagination pagination={pagination} searchParams={searchParams} />
      )}
    </div>
  )
}
