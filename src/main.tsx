import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import App from './App.tsx'

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean; error: Error | null}> {
  constructor(props: {children: React.ReactNode}) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('React ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return React.createElement(
        'div',
        {
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: '#141414',
            color: '#f2f0eb',
            fontFamily: 'system-ui, sans-serif',
            padding: '20px',
            zIndex: 9999,
            fontSize: 16,
            lineHeight: 1.5,
          },
        },
        React.createElement('div', {
          style: {
            backgroundColor: '#2b2a2e',
            padding: '20px',
            borderRadius: '8px',
            margin: 'auto',
            maxWidth: '600px',
          },
        },
        React.createElement('h2', { style: { color: '#f2f0eb', marginBottom: '10px' } }, 'Application Error'),
        React.createElement('p', null, 'Message: ', this.state.error?.message),
        React.createElement('button', {
          style: {
            marginTop: '20px',
            backgroundColor: '#4a4a4a',
            color: '#f2f0eb',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '4px',
            cursor: 'pointer',
          },
          onClick: () => window.location.reload(),
        }, 'Reload Application')
        )
      )
    }
    return this.props.children
  }
}

const root = ReactDOM.createRoot(
  document.getElementById('root')! as HTMLElement
)

root.render(
  React.createElement(ErrorBoundary, null,
    React.createElement(App, null)
  )
)