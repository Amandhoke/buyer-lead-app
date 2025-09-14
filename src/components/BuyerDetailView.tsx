'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/lib/auth'
import { Prisma } from '@prisma/client'

interface BuyerHistory {
  id: string
  changedAt: string
  diff: Record<string, unknown>
  changedByUser: {
    email: string
  }
}

// Use Prisma-generated types with relations
type BuyerWithRelations = Prisma.BuyerGetPayload<{
  include: {
    owner: {
      select: {
        email: true
      }
    }
  }
}> & {
  history: BuyerHistory[]
}

interface BuyerDetailViewProps {
  buyer: BuyerWithRelations
}

export default function BuyerDetailView({ buyer }: BuyerDetailViewProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [editData, setEditData] = useState({
    fullName: buyer.fullName,
    email: buyer.email || '',
    phone: buyer.phone,
    city: buyer.city,
    propertyType: buyer.propertyType,
    bhk: buyer.bhk || '',
    purpose: buyer.purpose,
    budgetMin: buyer.budgetMin || '',
    budgetMax: buyer.budgetMax || '',
    timeline: buyer.timeline,
    source: buyer.source,
    status: buyer.status,
    notes: buyer.notes || '',
    tags: buyer.tags
  })
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const isOwner = user?.email === buyer.owner.email

  const formatEnum = (value: string) => {
    return value.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ')
  }

  const formatBudget = (min?: number | null, max?: number | null) => {
    if (!min && !max) return 'Not specified'
    if (min && max) return `₹${min.toLocaleString()} - ₹${max.toLocaleString()}`
    if (min) return `₹${min.toLocaleString()}+`
    return `Up to ₹${max?.toLocaleString()}`
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (editData.fullName.length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters'
    }

    if (!/^\d{10,15}$/.test(editData.phone)) {
      newErrors.phone = 'Phone must be 10-15 digits'
    }

    if (editData.email && !/\S+@\S+\.\S+/.test(editData.email)) {
      newErrors.email = 'Invalid email format'
    }

    if (['APARTMENT', 'VILLA'].includes(editData.propertyType) && !editData.bhk) {
      newErrors.bhk = 'BHK is required for Apartment and Villa'
    }

    const budgetMin = editData.budgetMin ? Number(editData.budgetMin) : null
    const budgetMax = editData.budgetMax ? Number(editData.budgetMax) : null

    if (budgetMin && budgetMax && budgetMax < budgetMin) {
      newErrors.budgetMax = 'Budget maximum must be greater than or equal to budget minimum'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = async () => {
    if (!validateForm()) {
      return
    }

    try {
      const response = await fetch(`/api/buyers/${buyer.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...editData,
          budgetMin: editData.budgetMin ? Number(editData.budgetMin) : null,
          budgetMax: editData.budgetMax ? Number(editData.budgetMax) : null,
          updatedAt: buyer.updatedAt, // For concurrency control
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        if (response.status === 409) {
          alert('This record has been modified by someone else. Please refresh and try again.')
          return
        }
        throw new Error(error.message || 'Failed to update buyer')
      }

      setIsEditing(false)
      router.refresh()
    } catch (error) {
      console.error('Error updating buyer:', error)
      alert('Error updating buyer. Please try again.')
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this buyer lead? This action cannot be undone.')) {
      return
    }

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/buyers/${buyer.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete buyer')
      }

      router.push('/buyers')
    } catch (error) {
      console.error('Error deleting buyer:', error)
      alert('Error deleting buyer. Please try again.')
      setIsDeleting(false)
    }
  }

  const addTag = () => {
    if (tagInput.trim() && !editData.tags.includes(tagInput.trim())) {
      setEditData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }))
      setTagInput('')
    }
  }

  const removeTag = (tagToRemove: string) => {
    setEditData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }))
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setEditData(prev => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <Link href="/buyers" className="text-indigo-600 hover:text-indigo-800 text-sm mb-2 inline-block">
            ← Back to Buyers
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">
            {isEditing ? 'Edit' : 'View'} Buyer Lead
          </h1>
        </div>
        
        {isOwner && (
          <div className="flex space-x-2">
            {!isEditing ? (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={handleSave}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false)
                    setErrors({})
                  }}
                  className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Buyer Details */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Buyer Information</h2>
            
            {isEditing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Edit Form */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    value={editData.fullName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  {errors.fullName && <p className="text-red-600 text-sm mt-1">{errors.fullName}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={editData.email}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={editData.phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
                  <select
                    name="city"
                    value={editData.city}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="CHANDIGARH">Chandigarh</option>
                    <option value="MOHALI">Mohali</option>
                    <option value="ZIRAKPUR">Zirakpur</option>
                    <option value="PANCHKULA">Panchkula</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Property Type *</label>
                  <select
                    name="propertyType"
                    value={editData.propertyType}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="APARTMENT">Apartment</option>
                    <option value="VILLA">Villa</option>
                    <option value="PLOT">Plot</option>
                    <option value="OFFICE">Office</option>
                    <option value="RETAIL">Retail</option>
                  </select>
                </div>

                {['APARTMENT', 'VILLA'].includes(editData.propertyType) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">BHK *</label>
                    <select
                      name="bhk"
                      value={editData.bhk}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                    >
                      <option value="">Select BHK</option>
                      <option value="ONE">1 BHK</option>
                      <option value="TWO">2 BHK</option>
                      <option value="THREE">3 BHK</option>
                      <option value="FOUR">4 BHK</option>
                      <option value="STUDIO">Studio</option>
                    </select>
                    {errors.bhk && <p className="text-red-600 text-sm mt-1">{errors.bhk}</p>}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Purpose *</label>
                  <select
                    name="purpose"
                    value={editData.purpose}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="BUY">Buy</option>
                    <option value="RENT">Rent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Budget Min (INR)</label>
                  <input
                    type="number"
                    name="budgetMin"
                    value={editData.budgetMin}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Budget Max (INR)</label>
                  <input
                    type="number"
                    name="budgetMax"
                    value={editData.budgetMax}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  {errors.budgetMax && <p className="text-red-600 text-sm mt-1">{errors.budgetMax}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Timeline *</label>
                  <select
                    name="timeline"
                    value={editData.timeline}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="ZERO_TO_THREE_MONTHS">0-3 months</option>
                    <option value="THREE_TO_SIX_MONTHS">3-6 months</option>
                    <option value="MORE_THAN_SIX_MONTHS">&gt;6 months</option>
                    <option value="EXPLORING">Exploring</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Source *</label>
                  <select
                    name="source"
                    value={editData.source}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="WEBSITE">Website</option>
                    <option value="REFERRAL">Referral</option>
                    <option value="WALK_IN">Walk-in</option>
                    <option value="CALL">Call</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                  <select
                    name="status"
                    value={editData.status}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="NEW">New</option>
                    <option value="QUALIFIED">Qualified</option>
                    <option value="CONTACTED">Contacted</option>
                    <option value="VISITED">Visited</option>
                    <option value="NEGOTIATION">Negotiation</option>
                    <option value="CONVERTED">Converted</option>
                    <option value="DROPPED">Dropped</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea
                    name="notes"
                    value={editData.notes}
                    onChange={handleChange}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                {/* Tags */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="Add a tag"
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {editData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="ml-1 text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* View Mode */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Full Name</h3>
                  <p className="mt-1 text-sm text-gray-900">{buyer.fullName}</p>
                </div>
                {buyer.email && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Email</h3>
                    <p className="mt-1 text-sm text-gray-900">{buyer.email}</p>
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Phone</h3>
                  <p className="mt-1 text-sm text-gray-900">{buyer.phone}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">City</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatEnum(buyer.city)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Property Type</h3>
                  <p className="mt-1 text-sm text-gray-900">
                    {formatEnum(buyer.propertyType)}
                    {buyer.bhk && ` (${formatEnum(buyer.bhk)})`}
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Purpose</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatEnum(buyer.purpose)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Budget</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatBudget(buyer.budgetMin, buyer.budgetMax)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Timeline</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatEnum(buyer.timeline)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Source</h3>
                  <p className="mt-1 text-sm text-gray-900">{formatEnum(buyer.source)}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Status</h3>
                  <p className="mt-1">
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
                  </p>
                </div>
                {buyer.notes && (
                  <div className="md:col-span-2">
                    <h3 className="text-sm font-medium text-gray-500">Notes</h3>
                    <p className="mt-1 text-sm text-gray-900">{buyer.notes}</p>
                  </div>
                )}
                {buyer.tags.length > 0 && (
                  <div className="md:col-span-2">
                    <h3 className="text-sm font-medium text-gray-500">Tags</h3>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {buyer.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Owner Info */}
          <div className="bg-white shadow rounded-lg p-6">
            <h3 className="text-lg font-medium mb-4">Lead Owner</h3>
            <p className="text-sm text-gray-600">{buyer.owner.email}</p>
            <p className="text-xs text-gray-500 mt-1">
              Last updated: {new Date(buyer.updatedAt).toLocaleDateString()}
            </p>
          </div>

          {/* History */}
          {buyer.history.length > 0 && (
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-medium mb-4">Recent Changes</h3>
              <div className="space-y-3">
                {buyer.history.map((change) => (
                  <div key={change.id} className="border-l-2 border-gray-200 pl-3">
                    <div className="text-xs text-gray-500">
                      {new Date(change.changedAt).toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-600">
                      Changed by {change.changedByUser.email}
                    </div>
                    {change.diff && typeof change.diff === 'object' && (
                      <div className="text-xs text-gray-500 mt-1">
                        {JSON.stringify(change.diff, null, 2)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}