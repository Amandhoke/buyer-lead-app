'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Prisma } from '@prisma/client'

// Use Prisma-generated types with owner relation
type BuyerWithOwner = Prisma.BuyerGetPayload<{
  include: {
    owner: {
      select: {
        email: true
      }
    }
  }
}>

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

interface BuyerTableProps {
  buyers: BuyerWithOwner[]
  searchParams: SearchParams
}

export default function BuyerTable({ buyers, searchParams }: BuyerTableProps) {
  const router = useRouter()
  const currentSearchParams = useSearchParams()

  const handleSort = (sortBy: string) => {
    const params = new URLSearchParams(currentSearchParams.toString())
    const currentSortBy = searchParams.sortBy || 'updatedAt'
    const currentSortOrder = searchParams.sortOrder || 'desc'
    
    const sortOrder = currentSortBy === sortBy && currentSortOrder === 'asc' ? 'desc' : 'asc'
    
    params.set('sortBy', sortBy)
    params.set('sortOrder', sortOrder)
    
    router.push(`/buyers?${params.toString()}`)
  }

  const formatBudget = (min?: number | null, max?: number | null) => {
    if (!min && !max) return '-'
    if (min && max) return `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`
    if (min) return `₹${min.toLocaleString()}+`
    return `Up to ₹${max?.toLocaleString()}`
  }

  const formatEnum = (value: string) => {
    return value.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ')
  }

  const getSortIcon = (column: string) => {
    const currentSortBy = searchParams.sortBy || 'updatedAt'
    const currentSortOrder = searchParams.sortOrder || 'desc'
    
    if (currentSortBy !== column) return ''
    return currentSortOrder === 'asc' ? ' ↑' : ' ↓'
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('fullName')}
            >
              Name{getSortIcon('fullName')}
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('phone')}
            >
              Phone{getSortIcon('phone')}
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('city')}
            >
              City{getSortIcon('city')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Property Type
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Budget
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('timeline')}
            >
              Timeline{getSortIcon('timeline')}
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('status')}
            >
              Status{getSortIcon('status')}
            </th>
            <th
              className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
              onClick={() => handleSort('updatedAt')}
            >
              Updated{getSortIcon('updatedAt')}
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {buyers.map((buyer) => (
            <tr key={buyer.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {buyer.fullName}
                  </div>
                  {buyer.email && (
                    <div className="text-sm text-gray-500">
                      {buyer.email}
                    </div>
                  )}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {buyer.phone}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {formatEnum(buyer.city)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                <div>
                  {formatEnum(buyer.propertyType)}
                  {buyer.bhk && (
                    <span className="text-gray-500 ml-1">
                      ({formatEnum(buyer.bhk)})
                    </span>
                  )}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {formatBudget(buyer.budgetMin, buyer.budgetMax)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {formatEnum(buyer.timeline)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  buyer.status === 'NEW' ? 'bg-blue-100 text-blue-800' :
                  buyer.status === 'QUALIFIED' ? 'bg-green-100 text-green-800' :
                  buyer.status === 'CONTACTED' ? 'bg-yellow-100 text-yellow-800' :
                  buyer.status === 'VISITED' ? 'bg-purple-100 text-purple-800' :
                  buyer.status === 'NEGOTIATION' ? 'bg-orange-100 text-orange-800' :
                  buyer.status === 'CONVERTED' ? 'bg-green-100 text-green-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {formatEnum(buyer.status)}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {new Date(buyer.updatedAt).toLocaleDateString()}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <Link
                  href={`/buyers/${buyer.id}`}
                  className="text-indigo-600 hover:text-indigo-900 transition-colors"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}