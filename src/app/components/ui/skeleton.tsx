import { cn } from "../../lib/utils";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-gray-200/20", className)}
      {...props}
    />
  );
}

// Text skeleton - mimics a line of text
export function SkeletonText({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn("h-4 w-full", className)} {...props} />;
}

// Heading skeleton - mimics a heading
export function SkeletonHeading({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn("h-8 w-3/4", className)} {...props} />;
}

// Image skeleton - mimics an image
export function SkeletonImage({ className, ...props }: SkeletonProps) {
  return <Skeleton className={cn("w-full aspect-video", className)} {...props} />;
}

// Card skeleton - mimics a card
export function SkeletonCard({ className, ...props }: SkeletonProps) {
  return (
    <div className={cn("space-y-4", className)} {...props}>
      <SkeletonImage />
      <div className="space-y-2">
        <SkeletonHeading />
        <SkeletonText />
        <SkeletonText className="w-5/6" />
      </div>
    </div>
  );
}
