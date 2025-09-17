import * as React from 'react'
import './App.css'

function App(): JSX.Element {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            P2P File Share - Test
          </h1>
          <p className="text-lg text-gray-600">
            Testing basic React functionality
          </p>
        </header>
        
        <div className="bg-white rounded-lg shadow-lg p-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-4">App is Working!</h2>
            <p className="text-gray-600 mb-6">
              React, TypeScript, and TailwindCSS are functioning correctly.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App

