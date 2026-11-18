interface LoadingSpinnerProps {
  fullPage?: boolean;
  message?: string;
}

export function LoadingSpinner({ fullPage = true, message = "Loading..." }: LoadingSpinnerProps) {
  if (fullPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060606]">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#FE4747]"></div>
          <div className="text-white/60 text-lg">{message}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-8">
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#FE4747]"></div>
      <div className="text-white/60 text-lg">{message}</div>
    </div>
  );
}
