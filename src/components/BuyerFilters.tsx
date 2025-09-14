'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useEffect } from 'react'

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

interface BuyerFiltersProps {
  searchParams: SearchParams
}

export default function BuyerFilters({ searchParams }: BuyerFiltersProps) {
  const router = useRouter()
  const currentSearchParams = useSearchParams()
  
  const [filters, setFilters] = useState({
    search: searchParams.search || '',
    city: searchParams.city || '',
    propertyType: searchParams.propertyType || '',
    status: searchParams.status || '',
    timeline: searchParams.timeline || ''
  })

  // Debounced search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      updateURL()
    }, 300)

    return () => clearTimeout(timeoutId)
  }, [filters])

  const updateURL = () => {
    const params = new URLSearchParams(currentSearchParams.toString())
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value)
      } else {
        params.delete(key)
      }
    })
    
    // Reset to first page when filters change
    params.delete('page')
    
    router.push(`/buyers?${params.toString()}`)
  }

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      city: '',
      propertyType: '',
      status: '',
      timeline: ''
    })
  }

  return (
    <div className="bg-white p-4 rounded-lg shadow mb-6">
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        {/* Search */}
        <div className="md:col-span-2">
          <input
            type="text"
            placeholder="Search name, email, phone..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        {/* City Filter */}
        <div>
          <select
            value={filters.city}
            onChange={(e) => handleFilterChange('city', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Cities</option>
            <option value="CHANDIGARH">Chandigarh</option>
            <option value="MOHALI">Mohali</option>
            <option value="ZIRAKPUR">Zirakpur</option>
            <option value="PANCHKULA">Panchkula</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        {/* Property Type Filter */}
        <div>
          <select
            value={filters.propertyType}
            onChange={(e) => handleFilterChange('propertyType', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Property Types</option>
            <option value="APARTMENT">Apartment</option>
            <option value="VILLA">Villa</option>
            <option value="PLOT">Plot</option>
            <option value="OFFICE">Office</option>
            <option value="RETAIL">Retail</option>
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="CONTACTED">Contacted</option>
            <option value="VISITED">Visited</option>
            <option value="NEGOTIATION">Negotiation</option>
            <option value="CONVERTED">Converted</option>
            <option value="DROPPED">Dropped</option>
          </select>
        </div>

        {/* Timeline Filter */}
        <div>
          <select
            value={filters.timeline}
            onChange={(e) => handleFilterChange('timeline', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Timelines</option>
            <option value="ZERO_TO_THREE_MONTHS">0-3 months</option>
            <option value="THREE_TO_SIX_MONTHS">3-6 months</option>
            <option value="MORE_THAN_SIX_MONTHS">&gt;6 months</option>
            <option value="EXPLORING">Exploring</option>
          </select>
        </div>
      </div>
      
      {/* Clear Filters Button */}
      {Object.values(filters).some(value => value) && (
        <div className="mt-4">
          <button
            onClick={clearFilters}
            className="text-sm text-gray-600 hover:text-gray-800 underline"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  )
}