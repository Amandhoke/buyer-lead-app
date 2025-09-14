'use client'

import { useRouter, useSearchParams } from 'next/navigation'

interface PaginationData {
  page: number
  limit: number
  total: number
  totalPages: number
}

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

interface PaginationProps {
  pagination: PaginationData
  searchParams: SearchParams
}

export default function Pagination({ pagination, searchParams }: PaginationProps) {
  const router = useRouter()
  const currentSearchParams = useSearchParams()

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(currentSearchParams.toString())
    params.set('page', page.toString())
    router.push(`/buyers?${params.toString()}`)
  }

  const renderPageNumbers = () => {
    const pages = []
    const { page, totalPages } = pagination

    // Always show first page
    if (totalPages > 0) {
      pages.push(1)
    }

    // Show ellipsis if there's a gap
    if (page > 4) {
      pages.push('...')
    }

    // Show pages around current page
    for (let i = Math.max(2, page - 2); i <= Math.min(totalPages - 1, page + 2); i++) {
      if (!pages.includes(i)) {
        pages.push(i)
      }
    }

    // Show ellipsis if there's a gap
    if (page < totalPages - 3) {
      if (!pages.includes('...')) {
        pages.push('...')
      }
    }

    // Always show last page
    if (totalPages > 1 && !pages.includes(totalPages)) {
      pages.push(totalPages)
    }

    return pages
  }

  return (
    <div className="flex items-center justify-between">
      <div className="text-sm text-gray-700">
        Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
        {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
        {pagination.total} results
      </div>
      
      <div className="flex space-x-2">
        <button
          onClick={() => handlePageChange(pagination.page - 1)}
          disabled={pagination.page === 1}
          className="px-3 py-2 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Previous
        </button>
        
        {renderPageNumbers().map((pageNum, index) => {
          if (pageNum === '...') {
            return (
              <span key={`ellipsis-${index}`} className="px-3 py-2 text-sm text-gray-500">
                ...
              </span>
            )
          }
          
          const pageNumber = pageNum as number
          return (
            <button
              key={pageNumber}
              onClick={() => handlePageChange(pageNumber)}
              className={`px-3 py-2 text-sm border rounded-md transition-colors ${
                pageNumber === pagination.page
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white border-gray-300 hover:bg-gray-50'
              }`}
            >
              {pageNumber}
            </button>
          )
        })}
        
        <button
          onClick={() => handlePageChange(pagination.page + 1)}
          disabled={pagination.page === pagination.totalPages}
          className="px-3 py-2 text-sm bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  )
}