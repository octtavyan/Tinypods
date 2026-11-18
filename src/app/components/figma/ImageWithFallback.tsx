import React, { useState, useEffect } from 'react'

const ERROR_IMG_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg=='

// Generate a tiny blur placeholder from a color
const generateBlurPlaceholder = (color: string = '#1a1a1a') => {
  return `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Cfilter id='b' color-interpolation-filters='sRGB'%3E%3CfeGaussianBlur stdDeviation='20'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' fill='${encodeURIComponent(color)}' filter='url(%23b)'/%3E%3C/svg%3E`
}

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  hideUntilLoaded?: boolean; // For sliders - don't show any placeholder, just wait
  blurColor?: string; // Custom blur color for progressive loading
}

export function ImageWithFallback(props: ImageWithFallbackProps) {
  const [didError, setDidError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [shouldRender, setShouldRender] = useState(false)

  const { 
    src, 
    alt, 
    style, 
    className, 
    loading = "lazy", 
    fetchpriority, 
    hideUntilLoaded = false,
    blurColor,
    ...rest 
  } = props

  const handleError = () => {
    setDidError(true)
    setIsLoading(false)
  }

  const handleLoad = () => {
    setIsLoading(false)
  }

  // ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS
  // For hideUntilLoaded mode, preload image and only show when ready
  useEffect(() => {
    if (hideUntilLoaded && src && src !== '') {
      const img = new Image()
      img.src = src
      img.onload = () => {
        setShouldRender(true)
        setIsLoading(false)
      }
      img.onerror = () => {
        setDidError(true)
        setIsLoading(false)
      }
    } else {
      setShouldRender(true)
    }
  }, [src, hideUntilLoaded])

  // NOW we can do conditional returns after all hooks are called
  
  // Don't load images with empty src
  if (!src || src === '') {
    if (hideUntilLoaded) {
      return null; // Don't show anything for sliders with no src
    }
    return (
      <div
        className={`inline-flex items-center justify-center bg-gray-200 ${className ?? ''}`}
        style={style}
      >
        <div className="text-gray-400 text-sm">No image</div>
      </div>
    )
  }

  if (didError) {
    if (hideUntilLoaded) {
      return null; // Don't show error for sliders
    }
    return (
      <div
        className={`inline-flex items-center justify-center bg-gray-200 ${className ?? ''}`}
        style={style}
      >
        <img src={ERROR_IMG_SRC} alt="Error loading image" className="w-16 h-16" data-original-url={src} />
      </div>
    )
  }

  // For hideUntilLoaded mode, don't render until image is loaded
  if (hideUntilLoaded && !shouldRender) {
    return null;
  }

  // Use blur placeholder for progressive loading (non-slider images)
  const showBlurPlaceholder = !hideUntilLoaded && isLoading && blurColor;

  // For slider mode, render just the image without wrapper
  if (hideUntilLoaded) {
    return (
      <img 
        src={src} 
        alt={alt} 
        className={className}
        style={style}
        loading={loading} 
        fetchpriority={fetchpriority}
        {...rest} 
        onError={handleError}
        onLoad={handleLoad}
      />
    );
  }

  // For normal mode, render with wrapper for blur placeholder support
  return (
    <>
      {/* Blur placeholder */}
      {showBlurPlaceholder && (
        <img 
          src={generateBlurPlaceholder(blurColor)}
          alt=""
          className={`absolute inset-0 ${className ?? ''}`}
          style={{ 
            ...style,
            filter: 'blur(20px)', 
            transform: 'scale(1.1)',
            zIndex: 0
          }}
        />
      )}
      
      {/* Actual image */}
      <img 
        src={src} 
        alt={alt} 
        className={`${className ?? ''} ${
          // Only hide with opacity-0 if NOT using blur placeholder
          !blurColor && isLoading ? 'opacity-0' : 'opacity-100'
        }`}
        style={{
          ...style,
          transition: 'opacity 0.5s ease-in-out',
          position: 'relative'
        }}
        loading={loading} 
        fetchpriority={fetchpriority}
        {...rest} 
        onError={handleError}
        onLoad={handleLoad}
      />
    </>
  )
}