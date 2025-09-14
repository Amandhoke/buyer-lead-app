'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'

// Type definitions for import result
interface ImportError {
  row: number
  field?: string
  message: string
  data: Record<string, string>
}

interface ImportResult {
  success: boolean
  imported: number
  total: number
  errors: ImportError[]
  validRows: number
}

export default function ImportExportButtons() {
  const [isImporting, setIsImporting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const searchParams = useSearchParams()

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const params = new URLSearchParams(searchParams.toString())
      const response = await fetch(`/api/buyers/export?${params}`)
      
      if (!response.ok) {
        throw new Error('Export failed')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `buyer-leads-export-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Export error:', error)
      alert('Export failed. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    setImportResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/buyers/import', {
        method: 'POST',
        body: formData,
      })

      const result = await response.json()
      setImportResult(result)

      if (result.success) {
        alert(`Successfully imported ${result.imported} of ${result.total} records.`)
        window.location.reload()
      }
    } catch (error) {
      console.error('Import error:', error)
      alert('Import failed. Please try again.')
    } finally {
      setIsImporting(false)
      // Reset file input
      event.target.value = ''
    }
  }

  return (
    <div className="flex space-x-2">
      {/* Export Button */}
      <button
        onClick={handleExport}
        disabled={isExporting}
        className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
      >
        {isExporting ? 'Exporting...' : 'Export CSV'}
      </button>

      {/* Import Button */}
      <label className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 cursor-pointer transition-colors">
        {isImporting ? 'Importing...' : 'Import CSV'}
        <input
          type="file"
          accept=".csv"
          onChange={handleImport}
          disabled={isImporting}
          className="hidden"
        />
      </label>

      {/* Import Results */}
      {importResult && !importResult.success && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl max-h-96 overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">Import Results</h3>
            <p className="mb-4">
              {importResult.validRows} valid rows, {importResult.errors.length} errors found.
            </p>
            {importResult.errors.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Errors:</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {importResult.errors.map((error: ImportError, index: number) => (
                    <div key={index} className="bg-red-50 border border-red-200 rounded p-3">
                      <p className="text-sm font-medium text-red-800">
                        Row {error.row}: {error.message}
                      </p>
                      {error.field && (
                        <p className="text-xs text-red-600 mt-1">
                          Field: {error.field}
                        </p>
                      )}
                      <pre className="text-xs text-gray-600 mt-1 overflow-x-auto">
                        {JSON.stringify(error.data, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <button
              onClick={() => setImportResult(null)}
              className="mt-4 bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}