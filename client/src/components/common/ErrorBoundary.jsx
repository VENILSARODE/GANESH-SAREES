import React from 'react';
import { Link } from 'react-router-dom';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto font-bold text-2xl">
            !
          </div>
          <h2 className="text-2xl font-bold font-playfair text-saree-charcoal">
            Something went wrong loading this product
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            {this.state.error?.message || 'An unexpected rendering error occurred.'}
          </p>
          <div className="pt-4 flex justify-center gap-4">
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null, errorInfo: null });
                window.location.reload();
              }}
              className="px-6 py-2.5 bg-saree-maroon text-white text-xs font-bold uppercase rounded shadow hover:bg-saree-gold hover:text-saree-charcoal transition"
            >
              Reload Page
            </button>
            <Link
              to="/shop"
              className="px-6 py-2.5 border border-saree-maroon text-saree-maroon text-xs font-bold uppercase rounded hover:bg-saree-maroon hover:text-white transition"
            >
              Back to Shop
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
