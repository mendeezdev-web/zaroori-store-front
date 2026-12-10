import { Skeleton } from "@/components/ui/skeleton";

export default function StoreLoading() {
  return (
    <div className="store-wrap py-10 md:py-16" aria-busy="true">
      <Skeleton className="h-3 w-20 rounded-full" />
      <Skeleton className="mt-4 h-10 w-3/4 max-w-md rounded-2xl md:h-14" />
      <Skeleton className="mt-5 h-4 w-full max-w-lg rounded-full" />
      <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 md:mt-14 md:grid-cols-3 lg:grid-cols-4 min-[2200px]:grid-cols-6">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index}>
            <Skeleton className="aspect-[4/5] rounded-[1.25rem]" />
            <Skeleton className="mt-4 h-3 w-16 rounded-full" />
            <Skeleton className="mt-2 h-4 w-4/5 rounded-full" />
            <Skeleton className="mt-2 h-4 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
